import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateDishAvailability, withDishAvailability } from './domain/availability.js';

const today = '2026-12-11';
const recipe = [
  { productId: 1, quantityPerPortion: 100 },
  { productId: 2, quantityPerPortion: 80 },
];

function batch(productId, quantityRemaining, expiryDate = today) {
  return { productId, quantityRemaining, expiryDate };
}

test('availability sums batches and uses the ingredient with the fewest portions', () => {
  const batches = [batch(1, 1800), batch(1, 5000), batch(2, 3840)];
  assert.deepEqual(calculateDishAvailability(recipe, batches, today), {
    portions: 48,
    limitingProductIds: [2],
  });
});

test('availability includes the expiry date and excludes expired batches', () => {
  const batches = [batch(1, 299), batch(1, 100, '2026-12-10'), batch(2, 800)];
  assert.deepEqual(calculateDishAvailability(recipe, batches, today), {
    portions: 2,
    limitingProductIds: [1],
  });
});

test('availability includes all ingredients tied at the minimum', () => {
  const batches = [batch(1, 299), batch(2, 162)];
  assert.deepEqual(calculateDishAvailability(recipe, batches, today), {
    portions: 2,
    limitingProductIds: [1, 2],
  });
});

test('missing stock limits availability to zero', () => {
  const batches = [batch(1, 150), batch(3, 5000)];
  assert.deepEqual(calculateDishAvailability(recipe, batches, today), {
    portions: 0,
    limitingProductIds: [2],
  });
});

test('empty recipes have no availability calculation', () => {
  assert.equal(calculateDishAvailability([], [], today), null);
});

test('Каталог и отдельные рецепты дают одинаковые порции без взаимного резервирования', () => {
  const batches = [batch(1, 200), batch(1, 100), batch(1, 900, '2026-12-10'), batch(2, 240)];
  const dishes = [recipe, [recipe[0]], [], [{ productId: 3, quantityPerPortion: 10 }]]
    .map((ingredients, id) => ({ id, ingredients }));
  const catalog = withDishAvailability(dishes, batches, today);
  assert.deepEqual(catalog.map(d => d.availability?.portions ?? null), [3, 3, null, 0]);
  for (const dish of dishes) {
    assert.deepEqual(catalog[dish.id], {
      ...dish, availability: calculateDishAvailability(dish.ingredients, batches, today)
    });
  }
});
