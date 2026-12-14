import { useCallback, useEffect, useRef, useState } from 'react';
import { readList, sendJson } from './http.js';

const demoEmployees = [
  { id: 1, name: 'Анна Волкова', avatarKey: null, isActive: true },
  { id: 2, name: 'Борис Орлов', avatarKey: null, isActive: true },
  { id: 3, name: 'Вера Летова', avatarKey: null, isActive: false }
];

export default function useEmployees(demo) {
  const [employees, setEmployees] = useState(null);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const directory = useRef(null);
  const reader = useRef(null);
  const inFlight = useRef(false);

  const reload = useCallback(async ({ feedback } = {}) => {
    if (inFlight.current) return;
    reader.current?.abort();
    const controller = new AbortController();
    reader.current = controller;
    setStatus('loading');
    try {
      const rows = demo ? directory.current ?? demoEmployees : await readList('employees', controller.signal);
      await feedback;
      if (controller.signal.aborted) return;
      setLoadError(null);
      directory.current = rows;
      setEmployees(rows);
      setStatus('ready');
    } catch (error) {
      await feedback;
      if (controller.signal.aborted) return;
      setLoadError(error);
      setStatus('failed');
    }
  }, [demo]);

  useEffect(() => {
    reload();
    return () => reader.current?.abort();
  }, [reload]);

  const findEmployee = useCallback(id => directory.current?.find(row => row.id === id), []);

  async function save(id, changes) {
    if (inFlight.current || status !== 'ready') return null;
    inFlight.current = true;
    setSaving(true);
    try {
      const rows = directory.current;
      let employee;
      if (demo) {
        employee = id == null
          ? { id: rows.reduce((last, row) => Math.max(last, row.id), 0) + 1,
              avatarKey: null, isActive: true, ...changes }
          : { ...findEmployee(id), ...changes };
      } else {
        employee = id == null
          ? await sendJson('employees', 'POST', changes)
          : await sendJson('employees/' + id, 'PATCH', changes);
      }
      const next = id == null
        ? [...rows, employee]
        : rows.map(row => row.id === id ? employee : row);
      directory.current = next;
      setEmployees(next);
      return employee;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { demo, employees, status, loadError, retry: reload, saving, save, findEmployee };
}
