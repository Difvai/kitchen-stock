import { ApiError } from '../app.js';
import { prisma } from '../db/client.js';
import { requireActiveEmployee } from './active-employee.js';

export function createDelivery({ productId, quantity, receivedDate, expiryDate, employeeId }) {
  return prisma.$transaction(async tx => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true }
    });
    if (!product) throw new ApiError(404, 'NOT_FOUND', 'Продукт не найден');

    const [batch] = await recordReceipt(tx, [{ productId, quantity, expiryDate }], receivedDate, employeeId);
    return batch;
  });
}

// One receipt can contain several batches, but its stock and journal change together.
export async function recordReceipt(tx, items, receivedDate, employeeId) {
  await requireActiveEmployee(tx, employeeId);
  const batches = [];
  for (const { productId, quantity, expiryDate } of items) {
    batches.push(await tx.batch.create({
      data: { productId, receivedDate, expiryDate, quantityRemaining: quantity }
    }));
  }
  await tx.operation.create({
    data: {
      type: 'delivery', employeeId,
      movements: { create: batches.map(batch => ({ batchId: batch.id, quantityChange: batch.quantityRemaining })) }
    }
  });
  return batches;
}
