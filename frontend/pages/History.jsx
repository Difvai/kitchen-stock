import React from 'react';
import Icon from '../components/Icon.jsx';
import OperationIcon from '../components/OperationIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { calendarDate, calendarDayFormatter } from '../format.js';
import { describeMovement, describeOperation, operationLabels } from '../operations.js';
import './workspace.css';
import './history.css';

function BatchNumber({ id }) {
  return <span>Партия <span className="identifier">№ {id}</span></span>;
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

function OperationRow({ operation, products, dishes, clock }) {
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
      <strong className="history-amount data-value">{amount}</strong>
      {batchId == null && operation.movements.length > 0 && (
        <MovementDetails movements={operation.movements} products={products} />
      )}
    </li>
  );
}

function OperationLog({ operations, products, dishes, timeZone }) {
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
          <OperationRow key={operation.id} operation={operation} products={productById} dishes={dishById} clock={clock} />
        ))}
      </ul>
    </section>
  ));
}

export default function History({ model: { data, failed, retry } }) {
  return (
    <div className="workspace-page history-page">
      <PageHeading title="История" />
      <div className="workspace-surface history-log">
        {failed ? (
          <div className="load-error history-state">
            <p role="alert">Не удалось загрузить историю.</p>
            <button type="button" onClick={retry}>Повторить</button>
          </div>
        ) : !data ? (
          <p className="history-state" role="status">Загружаем историю…</p>
        ) : data.operations.length === 0 ? (
          <div className="history-state">
            <h2>Операций пока нет</h2>
            <a className="action-link" href="#/deliveries"><Icon name="plus" />Новая поставка</a>
          </div>
        ) : <OperationLog {...data} />}
      </div>
    </div>
  );
}
