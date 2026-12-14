export function toOperationResponse({ movements, ...operation }) {
  return {
    ...operation,
    movements: movements.map(({ batchId, quantityChange, batch }) => ({
      batchId,
      productId: batch.productId,
      quantityChange
    }))
  };
}