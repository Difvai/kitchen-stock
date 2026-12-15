import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { demoProducts } from '../backend/prisma/demo-data.js';
import overview from './mocks/overview.json' with { type: 'json' };
import { productPhotoKey } from './productPhotos.js';

const files = new Set(readdirSync(new URL('./assets/products/', import.meta.url)));

test('У каждого продукта из базы есть своё фото, соответствующее ключу демоданных', () => {
  for (const [key, [name]] of Object.entries(demoProducts)) {
    assert.equal(productPhotoKey(name), key, name);
    assert.ok(files.has(key + '.webp'), name);
  }
});

test('Исходный демонабор тоже получает фотографии независимо от ID', () => {
  for (const { name } of overview.products) {
    assert.ok(files.has(productPhotoKey(name) + '.webp'), name);
  }
  assert.equal(productPhotoKey('Молоко цельное'), 'milk');
  assert.equal(productPhotoKey('Томаты'), 'tomatoes');
  assert.equal(productPhotoKey('Рис для проверки'), 'rice');
});

test('Регистр, пробелы и ё не мешают поиску, частичных совпадений нет', () => {
  assert.equal(productPhotoKey(' ТвЕРДЫЙ   сЫр '), 'cheese');
  assert.equal(productPhotoKey('свекла'), 'beetroot');
  for (const name of [undefined, null, '', 'Рисовая мука', 'Сырный соус', 'Без фото']) {
    assert.equal(productPhotoKey(name), undefined);
  }
});
