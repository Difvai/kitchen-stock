import LoadFailure from '../components/LoadFailure.jsx';
import React from 'react';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { newProductHash } from '../navigation.js';
import { calendarDate, counted, quantity } from '../format.js';
import { demoImages } from '../mocks/productImages.js';
import { batchStatus } from '../warehouseInput.js';
import './workspace.css';
import './stock.css';

const expiryDate = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
});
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
    <li className={'batch-card batch-' + batch.status}>
      <strong className="batch-id">Партия <span className="identifier">№ {batch.id}</span></strong>
      <div className="batch-expiry">
        <small>Годна до</small>
        <time dateTime={batch.expiryDate}>
          {expiryDate.formatToParts(new Date(batch.expiryDate)).map(part =>
            part.type === 'day' ? <b key="day">{part.value}</b> : part.value)}
        </time>
      </div>
      <span className="batch-status">{batchStatus[batch.status]}</span>
      <div className="batch-foot">
        <span>Остаток <b className="data-value">{quantity(batch.quantityRemaining, unit)}</b></span>
        <small>Поступила <BatchDate value={batch.receivedDate} /></small>
      </div>
    </li>
  );
}

function ProductRow({ product, batches, image }) {
  return (
    <details className="stock-item">
      <summary className="stock-columns">
        <span className="stock-product">
          {image ? <img src={image} alt="" width="42" height="42" /> :
            <span className="stock-placeholder"><Icon name="box" size={20} /></span>}
          <span>
            <strong>{product.name}</strong>
            <small className="stock-tab">
              {counted(batches.length, 'партия', 'партии', 'партий')} <Icon name="chevron" size={13} />
            </small>
          </span>
        </span>
        {measures.map(({ field, label }) => (
          <span className={'stock-amount ' + field} key={field}>
            <small>{label}</small>
            <span className={field === 'expiredQuantity' && product[field] > 0 ? 'data-value status-expired' : 'data-value'}>
              {quantity(product[field], product.unit)}
            </span>
          </span>
        ))}
      </summary>
      {batches.length > 0 ? (
        <ul className="batch-cards" aria-label={'Партии продукта «' + product.name + '»'}>
          {batches.map(batch => <BatchCard key={batch.id} batch={batch} unit={product.unit} />)}
        </ul>
      ) : <p className="stock-no-batches">У этого продукта пока нет партий.</p>}
    </details>
  );
}

function StockList({ stock, batches, images }) {
  const batchesByProduct = new Map();
  for (const batch of batches) {
    if (!batchesByProduct.has(batch.productId)) batchesByProduct.set(batch.productId, []);
    batchesByProduct.get(batch.productId).push(batch);
  }
  for (const group of batchesByProduct.values()) {
    group.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);
  }

  return (
    <section className="workspace-surface stock-list" aria-labelledby="stock-heading">
      <h2 id="stock-heading">Остатки по продуктам <span className="count data-value">{stock.length}</span></h2>
      {stock.length === 0 ? <p className="empty-note">На складе пока нет продуктов.</p> : (
        <>
          <div className="stock-columns stock-labels" aria-hidden="true">
            <span>Продукт</span>
            {measures.map(({ field, label }) => <span key={field}>{label}</span>)}
          </div>
          {stock.map(product => (
            <ProductRow key={product.productId} product={product} image={images?.[product.productId]}
              batches={batchesByProduct.get(product.productId) ?? []} />
          ))}
        </>
      )}
    </section>
  );
}

export default function Stock({ model: { data, demo, loadError, retrying, retry }, onAddProduct }) {
  return (
    <div className="workspace-page stock-page">
      <PageHeading title="Склад" action={
        <a className="action-link" href={newProductHash} onClick={onAddProduct}>
          <Icon name="plus" />Добавить продукт
        </a>
      }>
        {data && <p className="snapshot-date"><Icon name="calendar" size={15} />
          <time dateTime={data.snapshotDate}>{calendarDate(data.snapshotDate, true)}</time>
        </p>}
      </PageHeading>
      {loadError ? (
        <LoadFailure error={loadError} retrying={retrying} message="Не удалось загрузить остатки." retry={retry} />
      ) : data ? (
        <StockList stock={data.stock} batches={data.batches} images={demo ? demoImages : undefined} />
      ) : <p role="status">Загружаем остатки…</p>}
    </div>
  );
}
