import assert from 'node:assert/strict';
import test from 'node:test';
import { batchTimeline, employeeActivity, findOperations } from './ledger.js';
import { catalogResults, stockRows } from './catalog.js';

const products = [{ id: 2, name: 'Свёкла' }, { id: 1, name: 'Молоко' }];
const dishes = [{ id: 3, name: 'Борщ' }];
const op = (id, type, batchId, quantityChange) =>
  ({ id, type, movements: [{ productId: 2, batchId, quantityChange }] });
const operations = [
  { ...op(3, 'cook', 24, -120), dishId: 3, portions: 3, employee: { id: 7 } },
  { ...op(2, 'writeoff', 2, -10), employeeId: 7 }, op(1, 'delivery', 24, 200)
];
const data = { products, dishes, operations };
const search = (filters) => findOperations(data, filters, new Map()).map(o => o.id);

test('Поиск по продукту включает приготовления и учитывает другие фильтры', () => {
  assert.deepEqual(search({ search: ' свекла ', employee: '7' }), [3, 2]);
  assert.deepEqual(search({ search: 'БОРЩ' }), [3]);
  assert.deepEqual(search({ search: '№ 2' }), [2]);
  assert.deepEqual(search({ batch: 24 }), [3, 1]);
  assert.deepEqual(search({ product: 1 }), []);
});

test('Путь партии показывает фактические движения, карточка объединяет два формата авторства', () => {
  assert.deepEqual(batchTimeline(data, 24).map(x => x.change), [200, -120]);
  assert.deepEqual(employeeActivity(operations, 7), { delivery: 0, writeoff: 1, cook: 1, portions: 3, last: operations[0] });
  assert.equal(employeeActivity(operations, 1).portions, 0);
});

test('Фильтры лотка показывают только нужные партии с остатком, сохраняя итоги продукта', () => {
  const stock = products.map(p => ({ name: p.name, productId: p.id, totalQuantity: 200 }));
  const lots = [
    { id: 2, productId: 2, expiryDate: '2026-03-08', status: 'valid', quantityRemaining: 150 },
    { id: 24, productId: 2, expiryDate: '2026-02-10', status: 'expired', quantityRemaining: 50 },
    { id: 20, productId: 2, expiryDate: '2026-02-09', status: 'expired', quantityRemaining: 0 }
  ];
  const rows = stockRows(stock, lots, { status: 'expired' });
  assert.equal(rows[0].product.totalQuantity, 200);
  assert.deepEqual(rows[0].lots.map(b => b.id), [24]);
  assert.deepEqual(stockRows(stock, lots, { query: '№ 2' })[0].lots.map(b => b.id), [2]);
  assert.equal(stockRows(stock, lots, { sort: 'name' })[0].product.name, 'Молоко');
});

test('Палитра ищет архивную партию по точному номеру, подбирает рецепты и сотрудников', () => {
  const db = { ...data, dishes: [{ ...dishes[0], ingredients: [{ productId: 2 }] }],
    stock: [], batches: [{ id: 24, productId: 2, quantityRemaining: 0 }] };
  assert.equal(catalogResults(db, [], '№ 24')[0].batches[0].id, 24);
  assert.equal(catalogResults(db, [], '#24')[0].batchId, 24);
  assert.equal(catalogResults(db, [], '№ 2').length, 0);
  assert.equal(catalogResults(db, [], 'СВЕКЛА')[0].dishes[0].name, 'Борщ');
  assert.equal(catalogResults(db, [{ id: 3, name: 'Илья' }], 'иль')[0].employee.id, 3);
});


test('Точное название блюда выше частичного совпадения с названием продукта', () => {
  const db = { products: [{ id: 1, name: 'Салат айсберг' }], batches: [], stock: [],
    dishes: [{ id: 1, name: 'Салат', ingredients: [] }] };
  assert.equal(catalogResults(db, [], 'Салат')[0].dish.id, 1);
});
