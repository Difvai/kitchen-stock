import assert from 'node:assert/strict';
import test from 'node:test';
import { employeeInitials, profileChanges } from './employeeProfile.js';

test('Для аватара берём первые буквы двух слов или запасной знак', () => {
  assert.equal(employeeInitials('  анна   ёлкина  '), 'АЁ');
  assert.equal(employeeInitials('Лев'), 'Л');
  assert.equal(employeeInitials('   '), '–');
});

test('Новый сотрудник без портрета создаётся только с именем', () => {
  assert.deepEqual(profileChanges(null, '  Анна  ', null), { name: 'Анна' });
});

test('Переименование сохраняет недоступный портрет, сброс отправляет null', () => {
  const employee = { name: 'Анна', avatarKey: 'avatar-01', isActive: false };
  assert.deepEqual(profileChanges(employee, 'Анна', 'avatar-01'), {});
  assert.deepEqual(profileChanges(employee, 'Аня', 'avatar-01'), { name: 'Аня' });
  assert.deepEqual(profileChanges(employee, 'Анна', 'avatar-02'), { avatarKey: 'avatar-02' });
  assert.deepEqual(profileChanges(employee, 'Анна', null), { avatarKey: null });
});
