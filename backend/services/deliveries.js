import { ApiError } from '../app.js';
import { prisma } from '../db/client.js';
import { requireActiveEmployee } from './active-employee.js';

export function createDelivery({ productId, quantity, receivedDate, expiryDate, employeeId }) {
  return prisma.$transaction(async tx => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true }
    });

    if (!product) {
      throw new ApiError(404, 'NOT_FOUND', 'Продукт не найден');
    }

    await requireActiveEmployee(tx, employeeId);

    if (!employee.isActive) {
      throw new ApiError(409, 'EMPLOYEE_INACTIVE', 'Сотрудник неактивен');
    }

    const batch = await tx.batch.create({
      data: {
        productId,
        receivedDate,
        expiryDate,
        quantityRemaining: quantity
      }
    });

    await tx.operation.create({
      data: {
        type: 'delivery',
        employeeId,
        movements: {
          create: {
            batchId: batch.id,
            quantityChange: quantity
          }
        }
      }
    });

    return batch;
  });
}