/**
 * Calculate availability for one recipe on a calendar date (YYYY-MM-DD).
 * Both quantities use the product's fixed unit. Returns null for an empty recipe.
 */
export function calculateDishAvailability(ingredients, batches, today) {
  if (ingredients.length === 0) {
    return null;
  }

  const availableByProduct = new Map();
  for (const { productId, expiryDate, quantityRemaining } of batches) {
    if (expiryDate < today) {
      continue;
    }
    const available = availableByProduct.get(productId) ?? 0;
    availableByProduct.set(productId, available + quantityRemaining);
  }

  const portionsByIngredient = ingredients.map(({ productId, quantityPerPortion }) => ({
    productId,
    portions: Math.floor((availableByProduct.get(productId) ?? 0) / quantityPerPortion),
  }));
  const portions = portionsByIngredient.reduce(
    (minimum, ingredient) => Math.min(minimum, ingredient.portions),
    Infinity,
  );

  return {
    portions,
    limitingProductIds: portionsByIngredient
      .filter((ingredient) => ingredient.portions === portions)
      .map((ingredient) => ingredient.productId),
  };
}
