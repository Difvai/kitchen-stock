import assert from 'node:assert/strict';
import test from 'node:test';
import { suggestions, preview, pairWith } from './kitchenPlan.js';

const today = '2026-12-15';
const batch = (id, productId, quantityRemaining, expiryDate = today, status = 'expiring') =>
  ({ id, productId, quantityRemaining, receivedDate: '2026-12-11', expiryDate, status });
const recipe = (id, ...rates) => ({ id, ingredients: rates.flatMap((quantityPerPortion, productId) =>
  quantityPerPortion ? [{ productId, quantityPerPortion }] : []) });
const salad = recipe(1, 100, 80);
const wrap = recipe(2, 50, 40, 1);
const stock = [batch(1, 0, 5000, '2026-12-22', 'valid'), batch(2, 1, 4000, '2026-12-22', 'valid'),
  batch(38, 0, 850), batch(39, 1, 1240), batch(46, 2, 4), batch(37, 0, 800, '2026-12-13', 'expired')];

test('Девятая порция добирает 50 г из другой партии, просроченные томаты исключены', () => {
  const plan = n => preview(salad, n, stock, today).filter(x => x.productId === 0);
  assert.equal(plan(8)[0].left, 50);
  assert.deepEqual(plan(9).map(x => [x.id, x.used]), [[38, 850], [1, 50]]);
  assert.equal(preview(salad, 59, stock, today), null);
  assert.equal(preview(salad, 0, stock, today), null);
});

test('Для следующего блюда пересчитываем остатки, исходные партии не меняются', () => {
  const copy = structuredClone(stock);
  const plan = preview(wrap, 4, stock, today);
  const pair = pairWith([wrap, salad], stock, today, wrap.id, plan);
  assert.equal(pair.count, 14);
  assert.deepEqual(pair.finished.map(b => b.id), [38, 39]);
  assert.equal(pair.rows.find(x => x.id === 2).used, 40);
  assert.deepEqual(stock, copy);
  assert.equal(pairWith([wrap, salad], stock.slice(2), today, wrap.id, plan), null);
});

test('Предлагаем только достижимые партии и достижимые порции, включая последний день', () => {
  const lots = [batch(5, 0, 110), batch(2, 0, 110), batch(4, 1, 160), batch(8, 0, 0)];
  const options = suggestions([salad, wrap, recipe(3)], lots, today);
  const later = options.find(x => x.batch.id === 5);
  assert.equal(later.matches.length, 1);
  assert.equal(later.matches[0].minimum, 2);
  assert.equal(later.matches[0].finishes, false);
  assert.equal(suggestions([wrap], lots, today).length, 0);
  assert.equal(suggestions([salad], lots, '2026-12-16').length, 0);
});
