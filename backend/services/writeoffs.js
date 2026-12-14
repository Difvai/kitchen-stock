import { ApiError } from '../app.js';
import { prisma } from '../db/client.js';
import { requireActiveEmployee } from './active-employee.js';
import { operationDetails } from './operations.js';

export function createWriteoff({ batchId, quantity, reason, employeeId }) {
  return prisma.$transaction(async tx => {
    await requireActiveEmployee(tx, employeeId);

    const { count } = await tx.batch.updateMany({
      where: {
        id: batchId,
        quantityRemaining: { gte: quantity }
      },
      data: {
        quantityRemaining: { decrement: quantity }
      }
    });

    if (count === 0) {
      const batch = await tx.batch.findUnique({
        where: { id: batchId },
        select: { id: true }
      });

      if (!batch) {
        throw new ApiError(404, 'NOT_FOUND', 'Партия не найдена');
      }

      throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Недостаточный остаток в партии');
    }

    return tx.operation.create({
      data: {
        type: 'writeoff',
        reason,
        employeeId,
        movements: {
          create: {
            batchId,
            quantityChange: -quantity
          }
        }
      },
      include: operationDetails
    });
  });
}