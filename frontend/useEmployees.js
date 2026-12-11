import { useEffect, useRef, useState } from 'react';
import { readList, sendJson } from './http.js';

const demoEmployees = [
  { id: 1, name: 'Анна Волкова', avatarKey: null, isActive: true },
  { id: 2, name: 'Борис Орлов', avatarKey: null, isActive: true },
  { id: 3, name: 'Вера Летова', avatarKey: null, isActive: false }
];

export default function useEmployees(enabled, demo) {
  const [employees, setEmployees] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!enabled || employees) return;
    const controller = new AbortController();
    setFailed(false);
    const request = demo ? Promise.resolve(demoEmployees) : readList('employees', controller.signal);
    request
      .then(rows => { if (!controller.signal.aborted) setEmployees(rows); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [enabled, demo, employees, attempt]);

  async function save(id, changes) {
    if (inFlight.current) return null;
    inFlight.current = true;
    setSaving(true);
    try {
      let employee;
      if (demo) {
        employee = id == null
          ? { id: employees.reduce((last, row) => Math.max(last, row.id), 0) + 1,
              avatarKey: null, isActive: true, ...changes }
          : { ...employees.find(row => row.id === id), ...changes };
      } else {
        employee = id == null
          ? await sendJson('employees', 'POST', changes)
          : await sendJson('employees/' + id, 'PATCH', changes);
      }
      setEmployees(rows => id == null
        ? [...rows, employee]
        : rows.map(row => row.id === id ? employee : row));
      return employee;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { employees, failed, retry: () => setAttempt(value => value + 1), saving, save };
}
