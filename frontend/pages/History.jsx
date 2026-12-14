import LoadFailure from '../components/LoadFailure.jsx';
import React, { useRef, useState } from 'react';
import EmployeeAvatar from '../components/EmployeeAvatar.jsx';
import Icon from '../components/Icon.jsx';
import OperationIcon from '../components/OperationIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import { calendarDate, calendarDayFormatter, counted } from '../format.js';
import { describeMovement, describeOperation, operationLabels } from '../operations.js';
import './workspace.css';
import './history.css';

function BatchNumber({ id }) {
  return <span>Партия <span className="identifier">№ {id}</span></span>;
}

function authorId(operation) {
  return operation.employeeId ?? operation.employee?.id ?? null;
}

function HistoryFilters({ filters, onChange, authors, count }) {
  const employeeSelect = useRef(null);
  const filtered = filters.employee !== '' || filters.type !== '';
  return (
    <div className="history-filters" role="group" aria-label="Фильтры истории">
      <label>
        Сотрудник
        <select ref={employeeSelect} value={filters.employee}
          onChange={event => onChange({ ...filters, employee: event.currentTarget.value })}>
          <option value="">Все</option>
          {authors.map(author => (
            <option key={author.id} value={author.id}>
              {author.name}{author.isActive === false ? ' (неактивен)' : ''}
            </option>
          ))}
        </select>
      </label>
      <label>
        Тип операции
        <select value={filters.type} onChange={event => onChange({ ...filters, type: event.currentTarget.value })}>
          <option value="">Все операции</option>
          {Object.entries(operationLabels).map(([type, name]) => <option key={type} value={type}>{name}</option>)}
        </select>
      </label>
      {filtered && (
        <button className="history-reset" type="button" onClick={() => {
          onChange({ employee: '', type: '' });
          employeeSelect.current?.focus();
        }}>
          Сбросить фильтры
        </button>
      )}
      <span className="history-filter-count" role="status">
        {filtered && count > 0 ? counted(count, 'операция', 'операции', 'операций') : ''}
      </span>
    </div>
  );
}

function MovementDetails({ movements, products }) {
  return (
    <details className="history-movements">
      <summary><Icon name="chevron" size={14} />Движения партий</summary>
      <ul role="list">
        {movements.map((movement, index) => {
          const { subject, amount } = describeMovement(movement, products);
          return (
            <li key={movement.batchId + '-' + index}>
              <span><strong>{subject}</strong><small><BatchNumber id={movement.batchId} /></small></span>
              <strong className="data-value">{amount}</strong>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function OperationRow({ operation, products, dishes, clock, author }) {
  const { subject, amount, batchId } = describeOperation(operation, products, dishes);
  return (
    <li className="history-entry" data-type={operation.type}>
      <time className="history-time" dateTime={operation.createdAt}>{clock.format(new Date(operation.createdAt))}</time>
      <OperationIcon type={operation.type} />
      <div className="history-subject">
        <strong>{subject}</strong>
        <div className="history-meta">
          <span>{operationLabels[operation.type]}</span>
          {batchId != null && <BatchNumber id={batchId} />}
        </div>
        {operation.reason && <p className="history-reason">{operation.reason}</p>}
      </div>
      <div className="history-author" data-missing={author ? undefined : ''}>
        {author && <EmployeeAvatar name={author.name} avatarKey={author.avatarKey} />}
        <span>{author?.name ?? 'Не указан'}</span>
      </div>
      <strong className="history-amount data-value">{amount}</strong>
      {batchId == null && operation.movements.length > 0 && (
        <MovementDetails movements={operation.movements} products={products} />
      )}
    </li>
  );
}

function OperationLog({ operations, products, dishes, timeZone, authors }) {
  const productById = new Map(products.map(product => [product.id, product]));
  const dishById = new Map(dishes.map(dish => [dish.id, dish]));
  const dayOf = calendarDayFormatter(timeZone);
  const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone });
  const days = new Map();
  for (const operation of operations) {
    const day = dayOf(new Date(operation.createdAt));
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(operation);
  }

  return [...days].map(([day, entries]) => (
    <section className="history-day" aria-labelledby={'history-' + day} key={day}>
      <h2 className="history-day-title" id={'history-' + day}>
        <Icon name="calendar" size={16} /><time dateTime={day}>{calendarDate(day, true)}</time>
      </h2>
      <ul className="history-entries" role="list">
        {entries.map(operation => (
          <OperationRow key={operation.id} operation={operation} products={productById} dishes={dishById} clock={clock}
            author={authors.get(authorId(operation))} />
        ))}
      </ul>
    </section>
  ));
}

export default function History({ model: { data, demo, loadError, refreshing, refreshFailed, retrying, retry } }) {
  const { employees } = useCurrentEmployee();
  const [filters, setFilters] = useState({ employee: '', type: '' });
  const operations = data?.operations ?? [];
  const authors = new Map(employees.map(person => [person.id, person]));
  for (const operation of operations) {
    const id = authorId(operation);
    if (id != null && !authors.has(id)) {
      authors.set(id, operation.employee ?? { id, name: 'Сотрудник № ' + id });
    }
  }
  const matches = operations.filter(operation =>
    (!filters.employee || authorId(operation) === Number(filters.employee))
    && (!filters.type || operation.type === filters.type));

  return (
    <div className="workspace-page history-page">
      <PageHeading title="История" action={data && !demo && !refreshFailed && (
        <button type="button" className="action-link" disabled={refreshing} onClick={() => retry()}>
          {refreshing ? 'Обновляем…' : 'Обновить историю'}
        </button>
      )} />
      <div className="workspace-surface history-log">
        {loadError ? (
          <LoadFailure error={loadError} retrying={retrying} message="Не удалось загрузить историю." retry={retry} />
        ) : !data ? (
          <p className="history-state" role="status">Загружаем историю…</p>
        ) : (
          <>
            <HistoryFilters filters={filters} onChange={setFilters} authors={[...authors.values()]} count={matches.length} />
            {data.dishNamesUnavailable && matches.some(entry => entry.type === 'cook') && (
              <p role="status">Названия блюд временно недоступны. Показаны номера блюд.</p>
            )}
            {operations.length === 0 ? (
              <div className="history-state">
                <h2>Операций пока нет</h2>
                <a className="action-link" href="#/deliveries"><Icon name="plus" />Новая поставка</a>
              </div>
            ) : matches.length === 0 ? (
              <p className="history-state" role="status">По выбранным фильтрам операций нет.</p>
            ) : <OperationLog {...data} operations={matches} authors={authors} />}
          </>
        )}
      </div>
    </div>
  );
}
