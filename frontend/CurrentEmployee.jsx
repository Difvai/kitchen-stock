import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isPositiveInteger } from './warehouseInput.js';

const CurrentEmployee = createContext(null);
const storageKey = 'kitchenstock.employeeId';
const employeeOrder = new Intl.Collator('ru');

function readEmployeeId() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return null;
    const id = Number(saved);
    return isPositiveInteger(id) ? id : null;
  } catch {
    return null;
  }
}

export function CurrentEmployeeProvider({ staff, children }) {
  const [selectedId, setSelectedId] = useState(readEmployeeId);
  const control = useRef(null);
  const employees = [...(staff.employees ?? [])].sort((a, b) => employeeOrder.compare(a.name, b.name) || a.id - b.id);
  const activeEmployees = employees.filter(employee => employee.isActive);
  const employee = staff.status === 'ready'
    ? activeEmployees.find(person => person.id === selectedId) ?? null
    : null;
  const remember = useCallback(id => {
    setSelectedId(id);
    try {
      if (id == null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, String(id));
    } catch {
      // The selection still works in this session when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (staff.status === 'ready' && selectedId != null && !employee) remember(null);
  }, [staff.status, selectedId, employee, remember]);

  const value = {
    employee, employeeId: employee?.id ?? null, employees, activeEmployees,
    status: staff.status, control,
    choose(id) {
      const next = activeEmployees.find(person => person.id === id);
      remember(next?.id ?? null);
    }
  };
  return <CurrentEmployee.Provider value={value}>{children}</CurrentEmployee.Provider>;
}

export function useCurrentEmployee() {
  return useContext(CurrentEmployee);
}
