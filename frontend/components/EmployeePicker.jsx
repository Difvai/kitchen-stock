import React from 'react';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import Icon from './Icon.jsx';
import './employee-picker.css';

export default function EmployeePicker() {
  const { activeEmployees, employee, employeeId, status, control, choose } = useCurrentEmployee();
  const ready = status === 'ready' && activeEmployees.length > 0;
  const placeholder = {
    loading: 'Загружаем сотрудников…',
    failed: 'Список недоступен',
    ready: ready ? 'Выбрать сотрудника' : 'Нет активных сотрудников'
  };
  return (
    <div className="employee-picker" data-selected={employee ? '' : undefined}>
      {employee && <EmployeeAvatar name={employee.name} avatarKey={employee.avatarKey} />}
      <select aria-label="Сотрудник для операций" ref={control} disabled={!ready}
        title={employee?.name} value={employeeId ?? ''} onChange={event => choose(Number(event.currentTarget.value))}>
        <option value="">{placeholder[status]}</option>
        {activeEmployees.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select>
      <Icon name="chevron" size={14} />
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
