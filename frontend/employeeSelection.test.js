import assert from 'node:assert/strict';
import test from 'node:test';
import { employeeStorageKey, parseEmployeeId, selectedEmployee } from './employeeSelection.js';

test('Сохранённый выбор из деморежима не переносится в API', () => {
  assert.notEqual(employeeStorageKey(false), employeeStorageKey(true));
  assert.equal(parseEmployeeId('17'), 17);
  for (const value of [null, '', '0', '-1', '1.1', '1e2', '0x10', '9007199254740992']) {
    assert.equal(parseEmployeeId(value), null);
  }
});

test('После перезагрузки выбор доступен только для подтверждённого активного сотрудника', () => {
  const person = { id: 17, isActive: true };
  const id = parseEmployeeId('17');
  assert.equal(selectedEmployee('loading', [person], id), null);
  assert.equal(selectedEmployee('failed', [person], id), null);
  assert.equal(selectedEmployee('ready', [person], id), person);
  assert.equal(selectedEmployee('ready', [{ ...person, isActive: false }], id), null);
  assert.equal(selectedEmployee('ready', [], id), null);
});
