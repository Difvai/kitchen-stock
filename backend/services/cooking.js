import { ApiError } from '../app.js';
import { prisma } from '../db/client.js';
import { planFefo } from '../domain/fefo.js';
import { requireActiveEmployee } from './active-employee.js';
import { getWarehouseToday } from './batch-status.js';
import { operationDetails } from './operations.js';

export function cookDish({ dishId, portions, employeeId }) {
  return prisma.$transaction(async tx => {
    await requireActiveEmployee(tx, employeeId);

    const dish = await tx.dish.findUnique({
      where: { id: dishId },
      include: { ingredients: true }
    });

    if (!dish) {
      throw new ApiError(404, 'NOT_FOUND', 'Блюдо не найдено');
    }

    if (dish.ingredients.length === 0) {
      throw new ApiError(400, 'INVALID_INPUT', 'У блюда нет ингредиентов');
    }

    const today = getWarehouseToday();
    const batches = await tx.batch.findMany({
      where: { productId: { in: dish.ingredients.map(item => item.productId) } }
    });

    const movements = planFefo(dish.ingredients, batches, portions, today);

    if (movements === null) {
      throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Недостаточно продуктов для приготовления');
    }

    for (const { batchId, quantityChange } of movements) {
      const quantity = -quantityChange;
      const { count } = await tx.batch.updateMany({
        where: {
          id: batchId,
          expiryDate: { gte: today },
          quantityRemaining: { gte: quantity }
        },
        data: { quantityRemaining: { decrement: quantity } }
      });

      if (count === 0) {
        throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Остатки изменились, повторите расчёт');
      }
    }

    return tx.operation.create({
      data: {
        type: 'cook',
        dishId,
        portions,
        employeeId,
        movements: { create: movements }
      },
      include: operationDetails
    });
  });
}