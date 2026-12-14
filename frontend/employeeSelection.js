import { isPositiveInteger } from './warehouseInput.js';

// The same ID can belong to different people in the demo data and in SQLite.
export function employeeStorageKey(demo) {
  return demo ? 'kitchenstock.demo.employeeId' : 'kitchenstock.api.employeeId';
}

export function parseEmployeeId(saved) {
  if (!saved || !/^[1-9]\d*$/.test(saved)) return null;
  const id = Number(saved);
  return isPositiveInteger(id) ? id : null;
}

export function selectedEmployee(status, employees, id) {
  if (status !== 'ready') return null;
  return employees.find(person => person.isActive && person.id === id) ?? null;
}
