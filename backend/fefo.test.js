import assert from 'node:assert/strict';
import test from 'node:test';
import { planFefo } from './domain/fefo.js';

const today = '2026-12-11';
const tomatoRecipe = [{ productId: 1, quantityPerPortion: 100 }];

function batch(id, quantityRemaining, expiryDate, overrides = {}) {
  return {
    id,
    productId: 1,
    quantityRemaining,
    expiryDate,
    receivedDate: '2026-12-09',
    ...overrides,
  };
}

test('FEFO consumes the earliest expiry first and preserves the input batches', () => {
  const batches = [
    batch(2, 5000, '2026-12-15'),
    batch(1, 2000, '2026-12-11'),
  ];
  const originalBatches = structuredClone(batches);
  assert.deepEqual(planFefo(tomatoRecipe, batches, 30, today), [
    { batchId: 1, quantityChange: -2000 },
    { batchId: 2, quantityChange: -1000 },
  ]);
  assert.deepEqual(batches, originalBatches);
});

test('FEFO ignores expired and empty batches', () => {
  const batches = [
    batch(1, 1000, '2026-12-10'),
    batch(2, 0, '2026-12-11'),
    batch(3, 5000, '2026-12-15'),
  ];
  assert.deepEqual(planFefo(tomatoRecipe, batches, 1, today), [
    { batchId: 3, quantityChange: -100 },
  ]);
});

test('FEFO breaks expiry ties by receipt date and then by ID', () => {
  const batches = [
    batch(1, 100, '2026-12-15'),
    batch(3, 100, '2026-12-15', { receivedDate: '2026-12-08' }),
    batch(2, 100, '2026-12-15', { receivedDate: '2026-12-08' }),
  ];
  assert.deepEqual(planFefo(tomatoRecipe, batches, 3, today).map(({ batchId }) => batchId), [2, 3, 1]);
});

test('FEFO finds movements for each product in the recipe', () => {
  const recipe = [...tomatoRecipe, { productId: 2, quantityPerPortion: 80 }];
  const batches = [
    batch(1, 100, '2026-12-15'),
    batch(2, 80, '2026-12-12', { productId: 2 }),
  ];
  assert.deepEqual(planFefo(recipe, batches, 1, today), [
    { batchId: 1, quantityChange: -100 },
    { batchId: 2, quantityChange: -80 },
  ]);
});

test('FEFO returns no partial plan when a second ingredient is short', () => {
  const recipe = [...tomatoRecipe, { productId: 2, quantityPerPortion: 80 }];
  const batches = [
    batch(1, 100, '2026-12-15'),
    batch(2, 79, '2026-12-15', { productId: 2 }),
  ];
  const originalBatches = structuredClone(batches);
  assert.equal(planFefo(recipe, batches, 1, today), null);
  assert.deepEqual(batches, originalBatches);
});

test('FEFO rejects empty recipes and invalid portions', () => {
  assert.throws(() => planFefo([], [], 1, today), RangeError);
  for (const portions of [0, -1, 1.5, '2', Infinity]) {
    assert.throws(() => planFefo(tomatoRecipe, [], portions, today), RangeError);
  }
});
