import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateDishAvailability } from './domain/availability.js';
import { planFefo } from './domain/fefo.js';

const salad = [
  { productId: 1, quantityPerPortion: 100 },
  { productId: 2, quantityPerPortion: 80 },
];

function batch(id, productId, quantityRemaining, expiryDate) {
  return { id, productId, quantityRemaining, expiryDate, receivedDate: '2026-12-09' };
}

test('the advertised number of portions can be planned, but one more cannot', () => {
  const today = '2026-12-11';
  const batches = [
    batch(1, 1, 1000, '2026-12-10'),
    batch(2, 1, 1800, today),
    batch(3, 1, 5000, '2026-12-18'),
    batch(4, 2, 3840, '2026-12-18'),
  ];

  const availability = calculateDishAvailability(salad, batches, today);
  assert.deepEqual(availability, { portions: 48, limitingProductIds: [2] });
  assert.deepEqual(planFefo(salad, batches, availability.portions, today), [
    { batchId: 2, quantityChange: -1800 },
    { batchId: 3, quantityChange: -3000 },
    { batchId: 4, quantityChange: -3840 },
  ]);
  assert.equal(planFefo(salad, batches, availability.portions + 1, today), null);
});

test('both calculations stop using a batch on the day after expiry', () => {
  const expiryDate = '2026-12-11';
  const batches = [batch(1, 1, 100, expiryDate), batch(2, 2, 80, '2026-12-12')];

  assert.deepEqual(calculateDishAvailability(salad, batches, expiryDate), {
    portions: 1, limitingProductIds: [1, 2],
  });
  assert.deepEqual(planFefo(salad, batches, 1, expiryDate), [
    { batchId: 1, quantityChange: -100 },
    { batchId: 2, quantityChange: -80 },
  ]);

  const nextDay = '2026-12-12';
  assert.deepEqual(calculateDishAvailability(salad, batches, nextDay), {
    portions: 0, limitingProductIds: [1],
  });
  assert.equal(planFefo(salad, batches, 1, nextDay), null);
});
