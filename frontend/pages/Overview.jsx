import { KitchenForecast } from './Planning.jsx';
import LoadFailure from '../components/LoadFailure.jsx';
import React from 'react';
import { calendarDate, counted } from '../format.js';
import { describeOperation, operationLabels } from '../operations.js';
import Icon from '../components/Icon.jsx';
import BatchTray from '../components/BatchTray.jsx';
import KitchenPlan from '../components/KitchenPlan.jsx';
import BatchCalendar from '../components/BatchCalendar.jsx';
import OperationIcon from '../components/OperationIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import './workspace.css';
import './overview.css';

function SectionHeading({ title, count, href, link }) {
  return (
    <header className="section-heading">
      <h2>{title} {count != null && <span className="count data-value">{count}</span>}</h2>
      <a className="text-link" href={href}>{link}<Icon name="arrow" size={14} /></a>
    </header>
  );
}

function AttentionBatches({ batches, products, snapshotDate }) {
  const attention = batches
    .filter(batch => batch.status === 'expired' || batch.status === 'expiring')
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.status.localeCompare(b.status) || a.id - b.id);

  return (
    <section className="attention">
      <SectionHeading title="Партии на контроле" count={attention.length} href="#/stock" link="На склад" />
      {attention.length === 0 ? <p className="empty-note">Партий с предупреждениями нет.</p> : (
        <BatchCalendar batches={attention} products={products} snapshotDate={snapshotDate} />
      )}
    </section>
  );
}

function StockSummary({ productCount, batches, trayMemory }) {
  return (
    <section className="stock-summary">
      <h2>Состояние склада</h2>
      <p>{counted(productCount, 'продукт', 'продукта', 'продуктов')} · {counted(batches.length, 'партия', 'партии', 'партий')}</p>
      <BatchTray batches={batches} memory={trayMemory} />
    </section>
  );
}

function RecentOperations({ operations, products, dishes, timeZone }) {
  const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone });
  const dishById = new Map(dishes.map(dish => [dish.id, dish]));
  return (
    <section className="recent">
      <SectionHeading title="Последние операции" href="#/history" link="Вся история" />
      {operations.length === 0 && <p className="empty-note">Операций пока нет.</p>}
      <ul>{operations.slice(0, 6).map(operation => {
        const { subject, amount, illustrationKey } = describeOperation(operation, products, dishById);
        return (
          <li key={operation.id}>
            <OperationIcon type={operation.type} illustrationKey={illustrationKey} />
            <div className="operation-subject"><strong><a className="recent-link" href={'#/history?operation=' + operation.id}>{operationLabels[operation.type]}</a></strong><small>{subject}</small></div>
            <div className="operation-amount"><strong className="data-value">{amount}</strong><time dateTime={operation.createdAt}>{clock.format(new Date(operation.createdAt))}</time></div>
          </li>
        );
      })}</ul>
    </section>
  );
}

export default function Overview({ model: { data, demo, loadError, retrying, retry }, batchId, trayMemory }) {

  const products = new Map(data?.products.map(product => [product.id, product]));
  const batches = data?.batches.filter(batch => batch.quantityRemaining > 0);

  return (
    <div className="workspace-page">
      <PageHeading title="Обзор склада" action={<a className="action-link" href="#/deliveries"><Icon name="plus" />Новая поставка</a>}>
        {data && <p className="snapshot-date"><Icon name="calendar" size={15} /><time dateTime={data.snapshotDate}>{calendarDate(data.snapshotDate, true)}</time></p>}
      </PageHeading>
      {loadError ? (
        <LoadFailure error={loadError} retrying={retrying} message="Не удалось загрузить обзор." retry={retry} />
      ) : !data ? <p role="status">Загружаем обзор…</p> : (
        <div className="workspace-surface overview-grid">
          <div className="overview-primary">
            <KitchenPlan data={data} products={products} demo={demo} batchId={batchId} />
            <KitchenForecast demo={demo} revision={data}/>
            <AttentionBatches batches={batches} products={products} snapshotDate={data.snapshotDate} />
          </div>
          <aside>
            <StockSummary trayMemory={trayMemory} productCount={products.size} batches={batches} />
            <RecentOperations operations={data.operations} products={products} dishes={data.dishes} timeZone={data.timeZone} />
          </aside>
        </div>
      )}
    </div>
  );
}
