import assert from 'node:assert/strict';
import test from 'node:test';
import { authorId, filterHistory, historyAuthors } from './historyAuthors.js';

const anna = { id: 1, name: 'Анна', isActive: true };
const boris = { id: 2, name: 'Борис', isActive: true };
const entries = [
  { id: 4, employeeId: 1, employee: anna, type: 'writeoff' },
  { id: 3, employeeId: 2, employee: boris, type: 'cook' },
  { id: 2, employeeId: 1, employee: anna, type: 'delivery' },
  { id: 1, employeeId: null, employee: null, type: 'delivery' }
];

test('После деактивации имя берётся из справочника, сотрудник остаётся в истории', () => {
  const renamed = { ...anna, name: 'Анна В.', isActive: false };
  const authors = historyAuthors([renamed, boris], entries);
  assert.equal(authors.get(authorId(entries[0])), renamed);
  assert.equal(authors.get(authorId(entries[1])), boris);
  assert.equal(authors.get(authorId(entries[2])), renamed);
  assert.equal(authors.has(authorId(entries[3])), false);
  assert.equal(historyAuthors([], entries).get(1), anna);
});

test('Фильтры пересекаются и сохраняют порядок без дублирования записей', () => {
  const ids = (employee, type) => filterHistory(entries, { employee, type }).map(row => row.id);
  assert.deepEqual(ids('1', ''), [4, 2]);
  assert.deepEqual(ids('1', 'delivery'), [2]);
  assert.deepEqual(ids('2', 'cook'), [3]);
  assert.deepEqual(ids('', 'delivery'), [2, 1]);
  assert.deepEqual(ids('missing', ''), [1]);
  assert.deepEqual(ids('missing', 'cook'), []);
  assert.deepEqual(ids('', ''), [4, 3, 2, 1]);
});
