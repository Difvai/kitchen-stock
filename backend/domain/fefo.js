function compareBatches(first, second) {
  return first.expiryDate.localeCompare(second.expiryDate) ||
    first.receivedDate.localeCompare(second.receivedDate) ||
    first.id - second.id;
}

/**
 * Build a stock movement plan for one recipe on a calendar date (YYYY-MM-DD).
 * The recipe has one positive quantity per product. Returns null when stock
 * is insufficient for the entire dish.
 */
export function planFefo(ingredients, batches, portions, today) {
  if (!Number.isSafeInteger(portions) || portions < 1) {
    throw new RangeError('Количество порций должно быть положительным целым числом');
  }
  if (ingredients.length === 0) {
    throw new RangeError('Для приготовления нужна непустая рецептура');
  }

  const batchesByProduct = new Map();
  for (const batch of batches) {
    if (batch.expiryDate < today || batch.quantityRemaining <= 0) {
      continue;
    }
    const productBatches = batchesByProduct.get(batch.productId) ?? [];
    productBatches.push(batch);
    batchesByProduct.set(batch.productId, productBatches);
  }

  const movements = [];
  for (const { productId, quantityPerPortion } of ingredients) {
    let required = quantityPerPortion * portions;
    const productBatches = batchesByProduct.get(productId) ?? [];
    for (const batch of productBatches.sort(compareBatches)) {
      const quantity = Math.min(required, batch.quantityRemaining);
      movements.push({ batchId: batch.id, quantityChange: -quantity });
      required -= quantity;
      if (required === 0) {
        break;
      }
    }
    if (required > 0) {
      return null;
    }
  }

  return movements;
}
