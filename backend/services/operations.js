import { prisma } from '../db/client.js';

export const operationDetails = {
  employee: true,
  movements: {
    include: { batch: { select: { productId: true } } }
  }
};

export function listOperations(where) {
  return prisma.operation.findMany({
    where,
    include: operationDetails,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]
  });
}