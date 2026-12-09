import React from 'react';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { calendarDate, counted, quantity } from '../format.js';
import { demoImages } from '../mocks/productImages.js';
import useDemoSnapshot from '../mocks/useDemoSnapshot.js';
import './stock.css';

const batchStatus = { valid: 'Годна', expiring: 'Истекает срок', expired: 'Просрочена' };
const measures = [
  { field: 'totalQuantity', label: 'Всего' },
  { field: 'availableQuantity', label: 'Доступно' },
  { field: 'expiredQuantity', label: 'Просрочено' }
];

function BatchDate({ value }) {
  const [year, month, day] = value.split('-');
  return <time dateTime={value}>{day}.{month}.{year}</time>;
}

function BatchCard({ batch, unit }) {
  return (
    <li className="batch-card">
      <header>
        <strong>Партия № {batch.id}</strong>
        <span className={'batch-status status-' + batch.status}>{batchStatus[batch.status]}</span>
      </header>
      <dl>
        <div><dt>Поступила</dt><dd><BatchDate value={batch.receivedDate} /></dd></div>
        <div><dt>Годна до</dt><dd><BatchDate value={batch.expiryDate} /></dd></div>
        <div className="batch-remaining"><dt>Остаток</dt><dd>{quantity(batch.quantityRemaining, unit)}</dd></div>
      </dl>
    </li>
  );
}

function ProductRow({ product, batches }) {
  const image = demoImages[product.productId];
  return (
    <details className="stock-item">
      <summary className="stock-columns">
        <span className="stock-product">
          {image ? <img src={image} alt="" width="42" height="42" /> :
            <span className="stock-placeholder"><Icon name="box" size={20} /></span>}
          <span>
            <strong>{product.name}</strong>
            <small>{counted(batches.length, 'партия', 'партии', 'партий')}</small>
          </span>
        </span>
        {measures.map(({ field, label }) => (
          <span className={'stock-amount ' + field} key={field}>
            <small>{label}</small>
            <span className={field === 'expiredQuantity' && product[field] > 0 ? 'status-expired' : undefined}>
              {quantity(product[field], product.unit)}
            </span>
          </span>
        ))}
        <span className="stock-chevron"><Icon name="chevron" /></span>
      </summary>
      {batches.length > 0 ? (
        <ul className="batch-cards" aria-label={'Партии продукта «' + product.name + '»'}>
          {batches.map(batch => <BatchCard key={batch.id} batch={batch} unit={product.unit} />)}
        </ul>
      ) : <p className="stock-no-batches">У этого продукта пока нет партий.</p>}
    </details>
  );
}

function StockList({ stock, batches }) {
  const batchesByProduct = new Map();
  for (const batch of batches) {
    if (!batchesByProduct.has(batch.productId)) batchesByProduct.set(batch.productId, []);
    batchesByProduct.get(batch.productId).push(batch);
  }
  for (const group of batchesByProduct.values()) {
    group.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);
  }

  return (
    <section className="stock-list" aria-labelledby="stock-heading">
      <h2 id="stock-heading">Остатки по продуктам <span className="count">{stock.length}</span></h2>
      {stock.length === 0 ? <p className="empty-note">На складе пока нет продуктов.</p> : (
        <>
          <div className="stock-columns stock-labels" aria-hidden="true">
            <span>Продукт</span>
            {measures.map(({ field, label }) => <span key={field}>{label}</span>)}
          </div>
          {stock.map(product => (
            <ProductRow key={product.productId} product={product} batches={batchesByProduct.get(product.productId) ?? []} />
          ))}
        </>
      )}
    </section>
  );
}

export default function Stock() {
  const { data, failed, retry } = useDemoSnapshot();
  return (
    <>
      <PageHeading title="Склад">
        {data && <p className="snapshot-date"><Icon name="calendar" size={15} />
          <time dateTime={data.snapshotDate}>{calendarDate(data.snapshotDate, true)}</time>
        </p>}
      </PageHeading>
      {failed ? (
        <div className="load-error">
          <p role="alert">Не удалось загрузить остатки.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      ) : data ? <StockList stock={data.stock} batches={data.batches} /> : <p role="status">Загружаем остатки…</p>}
    </>
  );
}
