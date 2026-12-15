import assert from 'node:assert/strict';
import test from 'node:test';
import { describeOperation } from './operations.js';
import { warehouseApi, withSavedDish } from './warehouseApi.js';

const cook = { id: 2, type: 'cook', dishId: 7, portions: 2, createdAt: '2026-12-14T08:00:00Z' };

function serve(t, routes) {
  t.mock.method(globalThis, 'fetch', async url => {
    const body = routes[url] ?? [];
    return body instanceof Response ? body : Response.json(body);
  });
}

test('История сортируется по времени и ID, без приготовлений и истекающих партий не запрашиваем блюда', async t => {
  serve(t, { '/api/operations': [
    { id: 4, type: 'delivery', createdAt: '2026-12-13T23:00:00Z' },
    { id: 1, type: 'delivery', createdAt: cook.createdAt },
    { id: 3, type: 'writeoff', createdAt: cook.createdAt }
  ] });
  const { operations } = await warehouseApi.read();
  assert.deepEqual(operations.map(row => row.id), [3, 1, 4]);
  assert.ok(!fetch.mock.calls.some(call => call.arguments[0] === '/api/dishes'));
});

test('При сбое рецептов сохраняем операции, после повтора возвращаем названия без дублей', async t => {
  const routes = { '/api/operations': [cook], '/api/dishes': new Response(null, { status: 503 }) };
  serve(t, routes);
  const first = await warehouseApi.read();
  assert.equal(first.dishNamesUnavailable, true);
  assert.equal(describeOperation(first.operations[0], new Map(), new Map()).subject, 'Блюдо № 7');

  routes['/api/dishes'] = [{ id: 7, name: 'Салат' }];
  const next = await warehouseApi.read();
  assert.equal(next.dishNamesUnavailable, false);
  assert.deepEqual(next.operations, [cook]);
  const dishes = new Map(next.dishes.map(row => [row.id, row]));
  assert.equal(describeOperation(next.operations[0], new Map(), dishes).subject, 'Салат');
});

test('Ошибка основного журнала не выглядит как пустая история', async t => {
  serve(t, { '/api/operations': new Response(null, { status: 503 }) });
  await assert.rejects(warehouseApi.read(), { status: 503 });
});

test('После сохранения блюда журнал и обзор сразу используют новое имя без изменения операций', () => {
  const before = { dishes: [{ id: 7, name: 'Салат' }], operations: [cook] };
  const renamed = withSavedDish(before, { id: 7, name: 'Летний салат' });
  const next = withSavedDish(renamed, { id: 9, name: 'Суп' });
  assert.equal(before.dishes[0].name, 'Салат');
  assert.equal(next.operations, before.operations);
  assert.deepEqual(next.dishes.map(dish => dish.id), [7, 9]);
  const dishes = new Map(next.dishes.map(row => [row.id, row]));
  assert.equal(describeOperation(cook, new Map(), dishes).subject, 'Летний салат');
});

test('Иконка приготовления зависит от блюда, при отсутствии рисунка остаётся кастрюля', () => {
  const dishes = new Map([
    [7, { name: 'Салат', illustrationKey: 'salad' }],
    [9, { name: 'Борщ', illustrationKey: 'borscht' }],
    [10, { name: 'Суп', illustrationKey: null }],
    [11, { name: 'Рагу', illustrationKey: 'unknown' }]
  ]);
  const icon = dishId => describeOperation({ ...cook, dishId }, new Map(), dishes).illustrationKey;
  assert.equal(icon(7), 'salad');
  assert.equal(icon(9), 'borscht');
  for (const id of [10, 11, 12]) assert.equal(icon(id), null);
  dishes.get(7).illustrationKey = 'cabbage';
  assert.equal(icon(7), 'cabbage');
});


test('Для рекомендаций по истекающим остаткам нужен один запрос рецептов даже без истории', async t => {
  serve(t, {
    '/api/batches': [{ id: 1, status: 'expiring', quantityRemaining: 3 }],
    '/api/dishes': [{ id: 5, name: 'Гренки' }]
  });
  const result = await warehouseApi.read();
  assert.equal(result.dishes[0].name, 'Гренки');
  assert.equal(fetch.mock.calls.filter(call => call.arguments[0] === '/api/dishes').length, 1);
});
