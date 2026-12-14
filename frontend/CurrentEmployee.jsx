import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { employeeStorageKey, parseEmployeeId, selectedEmployee } from './employeeSelection.js';

const CurrentEmployee = createContext(null);
const employeeOrder = new Intl.Collator('ru');

function readEmployeeId(storageKey) {
  try {
    return parseEmployeeId(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

export function CurrentEmployeeProvider({ staff, demo, children }) {
  const storageKey = employeeStorageKey(demo);
  const [selectedId, setSelectedId] = useState(() => readEmployeeId(storageKey));
  const control = useRef(null);
  const employees = [...(staff.employees ?? [])].sort((a, b) => employeeOrder.compare(a.name, b.name) || a.id - b.id);
  const activeEmployees = employees.filter(employee => employee.isActive);
  const employee = selectedEmployee(staff.status, employees, selectedId);
  const remember = useCallback(id => {
    setSelectedId(id);
    try {
      if (id == null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, String(id));
    } catch {
      // The selection still works in this session when storage is unavailable.
    }
  }, [storageKey]);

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
