import { isPositiveInteger } from './warehouseInput.js';
import { counted } from './format.js';

// Same upper bound as the server's requirePositiveInt.
const maxQuantity = 2_147_483_647;

export function portionError(value, available) {
  if (!value) return 'Укажите количество порций.';
  const count = Number(value);
  if (!isPositiveInteger(count)) return 'Введите целое число от 1.';
  if (count > available) return 'Можно приготовить только ' + counted(available, 'порцию', 'порции', 'порций') + '.';
  return '';
}

export function recipeErrors(name, ingredients) {
  const errors = {};
  if (!name.trim()) errors.name = 'Введите название блюда.';
  for (const { key, productId, quantityPerPortion } of ingredients) {
    if (!productId) errors['product-' + key] = 'Выберите продукт.';
    const quantity = Number(quantityPerPortion);
    if (quantityPerPortion === '') errors['quantity-' + key] = 'Укажите количество.';
    else if (quantity < 1) errors['quantity-' + key] = 'Минимум 1.';
    else if (!isPositiveInteger(quantity)) errors['quantity-' + key] = 'Только целые числа.';
    else if (quantity > maxQuantity) errors['quantity-' + key] = 'Максимум 2 147 483 647.';
  }
  return errors;
}

export function hasRecipeChanges(dish, draft) {
  if (draft.name !== (dish.name ?? '') ||
      draft.description !== (dish.description ?? '') ||
      draft.illustrationKey !== (dish.illustrationKey ?? null)) return true;

  const original = dish.ingredients ?? [];
  if (draft.ingredients.length !== original.length) return true;
  // The API orders rows by product. Form controls return string IDs and quantities.
  const amounts = new Map(original.map(row => [row.productId, row.quantityPerPortion]));
  return draft.ingredients.some(row =>
    amounts.get(Number(row.productId)) !== Number(row.quantityPerPortion)
  );
}
