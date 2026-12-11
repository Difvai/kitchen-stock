import { isCalendarDate, isPositiveInteger, unitNames } from '../warehouseInput.js';

class DemoRequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.error = { code, message };
  }
}

function invalidInput(message) {
  return new DemoRequestError(400, 'VALIDATION_ERROR', message);
}

function nextId(rows) {
  return rows.reduce((largest, row) => Math.max(largest, row.id), 0) + 1;
}

function waitForDemoResponse() {
  return new Promise(resolve => setTimeout(resolve, 220));
}

function stockRow(product, batches) {
  const row = {
    productId: product.id,
    name: product.name,
    unit: product.unit,
    totalQuantity: 0,
    availableQuantity: 0,
    expiredQuantity: 0
  };

  for (const batch of batches) {
    if (batch.productId !== product.id) continue;
    row.totalQuantity += batch.quantityRemaining;
    const field = batch.status === 'expired' ? 'expiredQuantity' : 'availableQuantity';
    row[field] += batch.quantityRemaining;
  }
  return row;
}

function demoStatus(expiryDate, snapshotDate) {
  // The fixture uses an inclusive expiry date and a three-day warning.
  const daysUntilExpiry = (Date.parse(expiryDate) - Date.parse(snapshotDate)) / 86_400_000;
  if (daysUntilExpiry < 0) return 'expired';
  return daysUntilExpiry <= 3 ? 'expiring' : 'valid';
}

export function createDemoWarehouse(snapshot, findEmployee) {
  let data = snapshot;

  function operationEmployee(employeeId) {
    if (!findEmployee) return null;
    if (!isPositiveInteger(employeeId)) {
      throw new DemoRequestError(400, 'INVALID_INPUT', 'Выберите сотрудника в шапке.');
    }
    const employee = findEmployee(employeeId);
    if (!employee) throw new DemoRequestError(404, 'NOT_FOUND', 'Сотрудник не найден. Выберите другого.');
    if (!employee.isActive) throw new DemoRequestError(409, 'EMPLOYEE_INACTIVE', 'Сотрудник уже неактивен. Выберите другого.');
    return employee;
  }

  function recordMovement(product, batches, batch, quantityChange, type, employee, reason = null) {
    const currentStock = stockRow(product, batches);
    if (!Number.isSafeInteger(currentStock.totalQuantity)) {
      throw invalidInput('Уменьшите количество. Такой остаток нельзя сохранить.');
    }

    const lastOperation = Date.parse(data.operations[0]?.createdAt ?? data.snapshotDate);
    const operation = {
      id: nextId(data.operations),
      type,
      createdAt: new Date(lastOperation + 60_000).toISOString(),
      dishId: null,
      portions: null,
      reason,
      employeeId: employee?.id ?? null,
      employee,
      movements: [{ batchId: batch.id, productId: product.id, quantityChange }]
    };
    const stock = [...data.stock];
    const index = stock.findIndex(row => row.productId === product.id);
    if (index === -1) stock.push(currentStock);
    else stock[index] = currentStock;
    data = {
      ...data,
      stock,
      batches,
      operations: [operation, ...data.operations]
    };
    return operation;
  }

  return {
    read: () => data,

    async createProduct({ name, unit }) {
      await waitForDemoResponse();
      const cleanName = typeof name === 'string' && name.trim();
      if (!cleanName || !Object.hasOwn(unitNames, unit)) {
        throw invalidInput('Введите название продукта и выберите единицу измерения.');
      }

      const product = { id: nextId(data.products), name: cleanName, unit };
      data = {
        ...data,
        products: [...data.products, product],
        stock: [...data.stock, stockRow(product, [])]
      };
      return product;
    },

    async createDelivery({ productId, quantity, receivedDate, expiryDate, employeeId }) {
      await waitForDemoResponse();
      if (!isPositiveInteger(quantity) || !isCalendarDate(receivedDate)
          || !isCalendarDate(expiryDate) || expiryDate < receivedDate) {
        throw invalidInput('Проверьте количество и даты поставки.');
      }
      const product = data.products.find(row => row.id === productId);
      if (!product) throw new DemoRequestError(404, 'NOT_FOUND', 'Выберите продукт из списка.');
      const employee = operationEmployee(employeeId);

      const batch = {
        id: nextId(data.batches),
        productId,
        receivedDate,
        expiryDate,
        quantityRemaining: quantity,
        status: demoStatus(expiryDate, data.snapshotDate)
      };
      recordMovement(product, [...data.batches, batch], batch, quantity, 'delivery', employee);
      return batch;
    },

    async createWriteoff({ batchId, quantity, reason, employeeId }) {
      await waitForDemoResponse();
      const cleanReason = typeof reason === 'string' && reason.trim();
      if (!cleanReason || !isPositiveInteger(quantity)) {
        throw invalidInput('Проверьте количество и причину списания.');
      }
      const batch = data.batches.find(row => row.id === batchId);
      if (!batch) throw new DemoRequestError(404, 'NOT_FOUND', 'Выберите партию из списка.');
      if (quantity > batch.quantityRemaining) {
        throw new DemoRequestError(409, 'INSUFFICIENT_STOCK', 'Остаток партии изменился. Проверьте количество и повторите списание.');
      }

      const product = data.products.find(row => row.id === batch.productId);
      const employee = operationEmployee(employeeId);
      const updatedBatch = { ...batch, quantityRemaining: batch.quantityRemaining - quantity };
      const batches = data.batches.map(row => row.id === batchId ? updatedBatch : row);
      return recordMovement(product, batches, batch, -quantity, 'writeoff', employee, cleanReason);
    }
  };
}
