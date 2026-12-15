import test from 'node:test';
import assert from 'node:assert/strict';
import { hasRecipeChanges, portionError, recipeErrors } from './dishValidation.js';

test('Название из пробелов не проходит, пустой состав разрешён', () => {
  assert.ok(recipeErrors('  ', []).name);
  assert.deepEqual(recipeErrors('Салат', []), {});
});

test('Ошибки остаются у своего ингредиента после удаления другой строки', () => {
  const valid = { key: 0, productId: '4', quantityPerPortion: 100 };
  const invalid = { key: 3, productId: '', quantityPerPortion: '0' };
  const errors = recipeErrors('Салат', [valid, invalid]);
  assert.deepEqual(Object.keys(errors), ['product-3', 'quantity-3']);
  assert.deepEqual(recipeErrors('Салат', [invalid]), errors);
});

test('Количество ингредиента должно быть целым в пределах поля базы', () => {
  function check(quantityPerPortion) {
    return recipeErrors('Суп', [{ key: 1, productId: 7, quantityPerPortion }]);
  }
  for (const value of ['', -1, 0, 1.5, 2_147_483_648]) assert.ok(check(value)['quantity-1']);
  for (const value of ['1', 42, 2_147_483_647]) assert.deepEqual(check(value), {});
});

test('Приготовление ограничено доступными порциями', () => {
  for (const value of ['', '0', '-1', '1.5', '12']) assert.ok(portionError(value, 11));
  assert.equal(portionError('11', 11), '');
  assert.match(portionError('22', 21), /21\sпорцию/);
});

test('Новая форма чистая до первого изменения, даже после удаления добавленной строки', () => {
  const draft = { name: '', description: '', illustrationKey: null, ingredients: [] };
  assert.equal(hasRecipeChanges({}, draft), false);
  draft.ingredients.push({ productId: '', quantityPerPortion: 1 });
  assert.equal(hasRecipeChanges({}, draft), true);
  draft.ingredients.pop();
  assert.equal(hasRecipeChanges({}, draft), false);
});

test('Черновик учитывает текст, иконку, состав и количество без привязки к ключам формы', () => {
  const dish = {
    name: 'Суп', description: 'На обед', illustrationKey: 'borscht',
    ingredients: [{ productId: 7, quantityPerPortion: 20 }]
  };
  const draft = { ...dish, ingredients: [{ key: 12, productId: '7', quantityPerPortion: '20' }] };
  assert.equal(hasRecipeChanges(dish, draft), false);
  for (const change of [
    { name: 'Борщ' }, { description: '' }, { illustrationKey: null }, { ingredients: [] },
    { ingredients: [{ productId: '8', quantityPerPortion: 20 }] },
    { ingredients: [{ productId: '7', quantityPerPortion: '21' }] }
  ]) assert.equal(hasRecipeChanges(dish, { ...draft, ...change }), true);
});
