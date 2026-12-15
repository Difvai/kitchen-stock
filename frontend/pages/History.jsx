import LoadFailure from '../components/LoadFailure.jsx';
import React, { useRef, useState } from 'react';
import EmployeeAvatar from '../components/EmployeeAvatar.jsx';
import Icon from '../components/Icon.jsx';
import OperationIcon from '../components/OperationIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import { calendarDate, calendarDayFormatter, counted, quantity } from '../format.js';
import Ingredient from '../components/Ingredient.jsx';
import { batchTimeline, findOperations } from '../ledger.js';
import { authorId, historyAuthors } from '../historyAuthors.js';
import { describeMovement, describeOperation, operationLabels } from '../operations.js';
import './workspace.css';
import './history.css';

function BatchNumber({ id }) {
  return <a className="batch-link" href={'#/history?batch=' + id}>Партия <span className="identifier">№ {id}</span></a>;
}

function HistoryFilters({ filters, onChange, authors, count }) {
  const employeeSelect = useRef(null);
  const filtered = Object.values(filters).some(Boolean);
  return (
    <div className="history-filters" role="group" aria-label="Фильтры истории">
      <label className="log-search">Поиск
        <span className="catalog-search">
          <Icon name="search" size={18} />
          <input type="search" value={filters.search} placeholder="Продукт, блюдо, № партии"
            onChange={event => onChange({ ...filters, search: event.target.value })} />
        </span>
      </label>
      <label>
        Сотрудник
        <select ref={employeeSelect} value={filters.employee}
          onChange={event => onChange({ ...filters, employee: event.currentTarget.value })}>
          <option value="">Все</option>
          <option value="missing">Не указан</option>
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
          onChange({ employee: '', type: '', search: '' });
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

function MovementDetails({ operation, products, author, subject, expanded, clock }) {
  const date = new Date(operation.createdAt);
  return (
    <details className="history-movements" open={expanded}>
      <summary><Icon name="receipt" size={16} />Чек № {operation.id}<Icon name="chevron" size={14} /></summary>
      <section className="order-slip" aria-label={'Чек № ' + operation.id}>
        <div className="slip-meta"><b>KitchenStock</b><span className="identifier">№ {operation.id}</span></div>
        <h3>{subject}</h3>
        <div className="slip-meta">
          <span>{operationLabels[operation.type]}{operation.type === 'cook' && ' · ' + counted(operation.portions, 'порция', 'порции', 'порций')}</span>
          <time dateTime={operation.createdAt}>{date.toLocaleDateString('ru-RU', { timeZone: clock.resolvedOptions().timeZone })} · {clock.format(date)}</time>
        </div>
        <ul role="list">
          {operation.movements.map((movement, index) => {
            const line = describeMovement(movement, products);
            return (
              <li key={movement.batchId + '-' + index} style={{ '--print-line': Math.min(index, 9) }}>
                <Ingredient name={line.subject}>
                  <strong>{line.subject}</strong><small><BatchNumber id={movement.batchId} /></small>
                </Ingredient>
                <strong className="data-value">{line.amount}</strong>
              </li>
            );
          })}
        </ul>
        {operation.reason && <p className="history-reason">{operation.reason}</p>}
        <div className="slip-sign" style={{ '--print-line': Math.min(operation.movements.length, 10) }}>
          {author && <EmployeeAvatar name={author.name} avatarKey={author.avatarKey} />}
          <span>{author?.name ?? 'Сотрудник не указан'}</span>
          <i className="label-bars" aria-hidden="true" />
        </div>
      </section>
    </details>
  );
}

function Trace({ data, id }) {
  const batch = data.batches.find(b => b.id === id);
  const product = data.products.find(p => p.id === batch?.productId);
  const events = batchTimeline(data, id);
  const date = new Intl.DateTimeFormat('ru-RU', { timeZone: data.timeZone, day: 'numeric', month: 'short' });
  return (
    <section className="trace">
      <div>
        <h2><Ingredient name={product?.name} size={38}>{product?.name} · Партия № {id}</Ingredient></h2>
        {batch && <p>Остаток {quantity(batch.quantityRemaining, product?.unit)} · Годна до {calendarDate(batch.expiryDate)}</p>}
      </div>
      <ol aria-label="Путь партии">
        {events.map(row => (
          <li key={row.id}>
            <a href={'#/history?operation=' + row.id}>
              <small>{date.format(new Date(row.createdAt))} · Чек № {row.id}</small>
              <span>{row.label}</span>
              <strong>{row.change > 0 ? '+' : '−'}{quantity(Math.abs(row.change), product?.unit)}</strong>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function OperationRow({ operation, products, dishes, clock, author, expanded }) {
  const { subject, amount, batchId, illustrationKey } = describeOperation(operation, products, dishes);
  return (
    <li className="history-entry" data-type={operation.type}>
      <time className="history-time" dateTime={operation.createdAt}>{clock.format(new Date(operation.createdAt))}</time>
      <OperationIcon type={operation.type} illustrationKey={illustrationKey} />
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
      {operation.movements.length > 0 && (
        <MovementDetails operation={operation} products={products} author={author}
          subject={subject} expanded={expanded} clock={clock} />
      )}
    </li>
  );
}

function OperationLog({ operations, products, dishes, timeZone, authors, expandedId }) {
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
            author={authors.get(authorId(operation))} expanded={operation.id === expandedId} />
        ))}
      </ul>
    </section>
  ));
}

export default function History({ model: { data, demo, loadError, refreshing, refreshFailed, retrying, retry }, params }) {
  const { employees } = useCurrentEmployee();
  const [filters, setFilters] = useState(() => ({
    employee: params.get('employee') ?? '', type: '', search: '',
    batch: Number(params.get('batch')), product: Number(params.get('product')), id: Number(params.get('operation'))
  }));
  const [limit, setLimit] = useState(20);
  const operations = data?.operations ?? [];
  const authors = historyAuthors(employees, operations);
  const matches = data ? findOperations(data, filters, authors) : [];
  function changeFilters(next) {
    setFilters(next);
    setLimit(20);
    if ((filters.id || filters.product || filters.batch || params.get('employee')) && !Object.values(next).some(Boolean)) {
      window.location.hash = '#/history';
    }
  }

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
            {Boolean(filters.batch) && <Trace data={data} id={filters.batch} />}
            {Boolean(filters.product) && <h2 className="history-day-title">
              {data.products.find(p => p.id === filters.product)?.name ?? 'Продукт № ' + filters.product}
            </h2>}
            <HistoryFilters filters={filters} onChange={changeFilters} authors={[...authors.values()]} count={matches.length} />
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
            ) : <OperationLog {...data} operations={matches.slice(0, limit)} authors={authors} expandedId={filters.id} />}
            {matches.length > limit && <button className="lot-clear log-more" type="button" onClick={() => setLimit(limit + 20)}>
              Показать ещё · {matches.length - limit}
            </button>}
          </>
        )}
      </div>
    </div>
  );
}
