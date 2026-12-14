import LoadFailure from '../components/LoadFailure.jsx';
import React, { useEffect, useId, useRef, useState } from 'react';
import EmployeeAvatar, { avatarKeys } from '../components/EmployeeAvatar.jsx';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { profileChanges } from '../employeeProfile.js';
import './workspace.css';
import './employees.css';

const byName = new Intl.Collator('ru');

function AvatarField({ name, avatarKey, choose, group, disabled }) {
  const missing = avatarKey && !avatarKeys.includes(avatarKey);
  return (
    <fieldset className="employee-choices" disabled={disabled}>
      <legend>Аватар</legend>
      {(missing || avatarKeys.length === 0) && (
        <div className="employee-preview">
          <EmployeeAvatar name={name} />
          <small>{missing ? 'Портрет недоступен. Показываем инициалы.' : 'Инициалы'}</small>
          {missing && avatarKeys.length === 0 && (
            <button className="employee-button" type="button" onClick={() => choose(null)}>Сбросить аватар</button>
          )}
        </div>
      )}
      {avatarKeys.length > 0 && <div className="employee-choice-list">
        {[null, ...avatarKeys].map(key => (
          <label key={key ?? 'initials'}>
            <input type="radio" name={group} checked={avatarKey === key} onChange={() => choose(key)} />
            <span className="employee-choice">
              <EmployeeAvatar name={name} avatarKey={key} />
              <small>{key ? 'Портрет ' + key.slice(7) : 'Инициалы'}</small>
            </span>
          </label>
        ))}
      </div>}
    </fieldset>
  );
}

function EmployeeEditor({ employee, saving, onSave, onClose }) {
  const [name, setName] = useState(employee?.name ?? '');
  const [avatarKey, setAvatarKey] = useState(employee?.avatarKey ?? null);
  const [invalidName, setInvalidName] = useState(false);
  const [error, setError] = useState(null);
  const input = useRef(null);
  const id = useId();

  useEffect(() => { input.current?.focus(); }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setInvalidName(true);
      input.current?.focus();
      return;
    }

    const changes = profileChanges(employee, cleanName, avatarKey);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setError(null);
    try {
      await onSave(employee?.id, changes);
    } catch (failure) {
      setError(failure?.error?.message ?? 'Не удалось сохранить данные сотрудника. Повторите попытку.');
    }
  }

  return (
    <section className="employee-editor" aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'}>{employee ? 'Редактировать сотрудника' : 'Новый сотрудник'}</h2>
      <form className="employee-form" noValidate onSubmit={submit} onKeyDown={event => {
        if (event.key === 'Escape' && !saving) onClose();
      }}>
        <div className="warehouse-field">
          <label htmlFor={id + '-name'}>Имя сотрудника</label>
          <input id={id + '-name'} ref={input} value={name} required disabled={saving}
            autoComplete="off" aria-invalid={invalidName}
            aria-describedby={invalidName ? id + '-error' : undefined}
            onChange={event => {
              const value = event.currentTarget.value;
              setName(value);
              if (value.trim()) setInvalidName(false);
              setError(null);
            }} />
          {invalidName && <p className="warehouse-error" id={id + '-error'} role="alert">Введите имя сотрудника.</p>}
        </div>
        <AvatarField name={name} avatarKey={avatarKey} choose={setAvatarKey} group={id} disabled={saving} />
        {error && <p className="warehouse-error" role="alert">{error}</p>}
        <div className="employee-editor-actions">
          <button className="action-link" type="submit" disabled={saving}>
            {saving ? 'Сохраняем…' : employee ? 'Сохранить' : 'Добавить'}
          </button>
          <button className="employee-button" type="button" disabled={saving} onClick={onClose}>Отмена</button>
        </div>
      </form>
    </section>
  );
}

function EmployeeList({ employees, editingId, disabled, edit, toggle }) {
  const sorted = [...employees].sort((a, b) => byName.compare(a.name, b.name) || a.id - b.id);
  return (
    <ul className="employee-list" role="list">
      {sorted.map(employee => (
        <li className="employee-row" key={employee.id} data-active={employee.isActive}
          data-editing={editingId === employee.id ? '' : undefined}>
          <div className="employee-identity">
            <EmployeeAvatar name={employee.name} avatarKey={employee.avatarKey} />
            <div className="employee-name">
              <strong>{employee.name}</strong>
              <span className="employee-tag">{employee.isActive ? 'Активен' : 'Неактивен'}</span>
            </div>
          </div>
          <div className="employee-row-actions">
            <button type="button" className="employee-button" disabled={disabled}
              aria-label={'Редактировать ' + employee.name}
              onClick={event => edit(employee, event)}>Редактировать</button>
            <button type="button" className="employee-button" disabled={disabled}
              aria-label={(employee.isActive ? 'Деактивировать ' : 'Активировать ') + employee.name}
              onClick={() => toggle(employee)}>{employee.isActive ? 'Деактивировать' : 'Активировать'}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Employees({ model: { demo, employees, status: loadStatus, loadError, retry, saving, save } }) {
  const [editor, setEditor] = useState(null);
  const [status, setStatus] = useState(null);
  const trigger = useRef(null);
  const addButton = useRef(null);

  function edit(employee, event) {
    trigger.current = event.currentTarget;
    setStatus(null);
    setEditor({ employee });
  }

  function closeEditor() {
    setEditor(null);
    requestAnimationFrame(() => (trigger.current?.isConnected ? trigger.current : addButton.current)?.focus());
  }

  async function saveEditor(id, changes) {
    const updated = await save(id, changes);
    if (!updated) return;
    setStatus({ text: id == null ? 'Сотрудник добавлен.' : 'Изменения сохранены.' });
    closeEditor();
  }

  async function toggle(employee) {
    setStatus(null);
    try {
      const updated = await save(employee.id, { isActive: !employee.isActive });
      if (updated) setStatus({ text: updated.isActive ? 'Сотрудник активирован.' : 'Сотрудник деактивирован.' });
    } catch (error) {
      setStatus({ error: error?.error?.message ?? 'Не удалось изменить статус. Повторите попытку.' });
    }
  }

  return (
    <div className="workspace-page employees-page">
      <PageHeading title="Сотрудники" action={
        <div className="employee-directory-actions">
          {!demo && !loadError && (
            <button type="button" className="employee-button" disabled={loadStatus !== 'ready' || saving || !!editor}
              onClick={() => { setStatus(null); retry(); }}>
              Обновить список
            </button>
          )}
          <button ref={addButton} className="action-link employee-add" type="button"
            disabled={loadStatus !== 'ready' || saving || !!editor} onClick={event => edit(null, event)}>
            <Icon name="plus" />Добавить сотрудника
          </button>
        </div>
      } />
      <div className="workspace-surface employee-surface">
        {loadError ? (
          <LoadFailure error={loadError} retrying={loadStatus === 'loading'} message="Не удалось загрузить список сотрудников." retry={retry} />
        ) : loadStatus !== 'ready' ? (
          <p className="employee-state" role="status">Загружаем сотрудников…</p>
        ) : (
          <div className={editor ? 'employee-content employee-content-editing' : 'employee-content'}>
            {editor && (
              <EmployeeEditor key={editor.employee?.id ?? 'new'} employee={editor.employee} saving={saving}
                onSave={saveEditor} onClose={closeEditor} />
            )}
            <section className="employee-directory" aria-label="Список сотрудников">
              <p className="employee-notice" role="status">{status?.text ?? (saving && !editor ? 'Сохраняем…' : '')}</p>
              {status?.error && <p className="employee-notice warehouse-error" role="alert">{status.error}</p>}
              {employees.length === 0
                ? <h2 className="employee-state">Сотрудников пока нет</h2>
                : <EmployeeList employees={employees} editingId={editor?.employee?.id}
                    disabled={saving || !!editor} edit={edit} toggle={toggle} />}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
