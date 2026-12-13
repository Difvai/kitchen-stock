import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import Icon from './Icon.jsx';
import './employee-picker.css';

export default function EmployeePicker() {
  const { activeEmployees, employee, employeeId, status, control, choose } = useCurrentEmployee();
  const ready = status === 'ready' && activeEmployees.length > 0;
  const listId = useId();
  const picker = useRef(null);
  const highlighted = useRef(null);
  const [cursor, setCursor] = useState(null);
  const open = ready && cursor !== null;
  const options = employee ? [...activeEmployees, { id: null, name: 'Снять выбор' }] : activeEmployees;
  const index = Math.min(cursor ?? 0, options.length - 1);
  const selected = Math.max(0, activeEmployees.findIndex(person => person.id === employeeId));

  useLayoutEffect(() => {
    if (!ready) setCursor(null);
    if (open) highlighted.current?.scrollIntoView({ block: 'nearest', container: 'nearest' });
  }, [open, index, ready]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!picker.current?.contains(event.target)) setCursor(null);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  function select(id) {
    choose(id);
    setCursor(null);
    control.current.focus({ preventScroll: true });
  }

  function navigate(event) {
    if (event.ctrlKey || event.metaKey) return;
    const last = options.length - 1;
    switch (event.key) {
      case 'ArrowDown': setCursor(open ? Math.min(last, index + 1) : selected); break;
      case 'ArrowUp': setCursor(open ? Math.max(0, index - 1) : employee ? selected : last); break;
      case 'Home': setCursor(0); break;
      case 'End': setCursor(last); break;
      case 'Escape': setCursor(null); break;
      case 'Enter':
      case ' ':
        if (!open) return;
        select(options[index].id);
        break;
      default: {
        if (event.key.length !== 1) return;
        const start = open ? index + 1 : 0;
        const match = activeEmployees.findIndex((_, i) =>
          activeEmployees[(start + i) % activeEmployees.length].name.toLowerCase().startsWith(event.key.toLowerCase()));
        if (match >= 0) setCursor((start + match) % activeEmployees.length);
        break;
      }
    }
    event.preventDefault();
  }
  const placeholder = {
    loading: 'Загружаем сотрудников…',
    failed: 'Список недоступен',
    ready: ready ? 'Выбрать сотрудника' : 'Нет активных сотрудников'
  };
  return (
    <div className="employee-picker" ref={picker}>
      <button type="button" ref={control} role="combobox" disabled={!ready}
        aria-label="Сотрудник для операций" aria-expanded={open} aria-controls={listId}
        aria-activedescendant={open ? listId + '-' + index : undefined}
        title={employee?.name ?? placeholder[status]} onKeyDown={navigate}
        onBlur={() => setCursor(null)} onClick={() => setCursor(open ? null : selected)}>
        <span className="picker-identity" key={employeeId}>
          {employee && <EmployeeAvatar name={employee.name} avatarKey={employee.avatarKey} />}
          <span>{employee?.name ?? placeholder[status]}</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
      <div role="listbox" aria-label="Сотрудники" id={listId} hidden={!open}
        onMouseDown={event => event.preventDefault()}>
        {open && options.map((person, i) => (
          <div key={person.id ?? 'clear'} role="option" aria-selected={person.id === employeeId}
            id={listId + '-' + i} ref={i === index ? highlighted : null}
            data-cursor={i === index || undefined} onClick={() => select(person.id)}>
            {person.id && <EmployeeAvatar name={person.name} avatarKey={person.avatarKey} />}
            <span>{person.name}</span>
            {person.id === employeeId && <Icon name="check" size={18} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmployeePrompt() {
  const { employee, activeEmployees, status, control } = useCurrentEmployee();
  if (employee) return null;
  if (status === 'loading') return <p className="employee-prompt" role="status">Загружаем список сотрудников…</p>;
  if (status === 'failed' || activeEmployees.length === 0) {
    return (
      <div className="employee-prompt">
        <p>{status === 'failed' ? 'Не удалось загрузить список сотрудников.' : 'Для операции нужен активный сотрудник.'}</p>
        <a className="text-link" href="#/employees">К сотрудникам<Icon name="arrow" size={14} /></a>
      </div>
    );
  }
  return (
    <div className="employee-prompt">
      <p>Выберите сотрудника, чтобы подтвердить операцию.</p>
      <button className="text-link" type="button" onClick={() => control.current?.focus()}>
        К выбору сотрудника<Icon name="arrow" size={14} />
      </button>
    </div>
  );
}
