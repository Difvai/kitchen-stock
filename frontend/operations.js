import { counted, quantity } from './format.js';
import { dishIcons } from '../shared/dishIcons.js';

export const operationLabels = {
  delivery: 'Поставка',
  writeoff: 'Списание',
  cook: 'Приготовление'
};

export function newestFirst(operations) {
  return [...operations].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id);
}

export function describeMovement(movement, products) {
  const product = products.get(movement.productId);
  const sign = movement.quantityChange < 0 ? '−' : '+';
  return {
    subject: product?.name ?? ('Продукт № ' + movement.productId),
    amount: sign + quantity(Math.abs(movement.quantityChange), product?.unit)
  };
}

export function describeOperation(operation, products, dishes) {
  if (operation.type === 'cook') {
    const dish = dishes.get(operation.dishId);
    return {
      subject: dish?.name ?? ('Блюдо № ' + operation.dishId),
      illustrationKey: dishIcons.find(icon => icon.key === dish?.illustrationKey)?.key ?? null,
      amount: counted(operation.portions, 'порция', 'порции', 'порций')
    };
  }
  if (operation.movements.length === 1) {
    const [movement] = operation.movements;
    return { ...describeMovement(movement, products), batchId: movement.batchId };
  }
  return {
    subject: counted(operation.movements.length, 'движение', 'движения', 'движений'),
    amount: '—'
  };
}
