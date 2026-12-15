import LoadFailure from '../components/LoadFailure.jsx';
import React, { useMemo, useState } from 'react';
import { suggestions } from '../kitchenPlan.js';
import { stockRows, batchNumber } from '../catalog.js';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { newProductHash } from '../navigation.js';
import { calendarDate, counted, quantity } from '../format.js';
import { StockAmount } from '../components/PhysicalMotion.jsx';
import { rememberProductMotion } from '../motion.js';
import ProductPhoto from '../components/ProductPhoto.jsx';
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

function BatchCard({ batch, product, canPlan }) {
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
        <span>Остаток <b className="data-value">{quantity(batch.quantityRemaining, product.unit)}</b></span>
        <small>Поступила <BatchDate value={batch.receivedDate} /></small>
      </div>
      <div className="lot-actions">
        <a href={'#/history?batch=' + batch.id}>История</a>
        {canPlan && <a href={'#/overview?batch=' + batch.id}>Рецепты</a>}
        <a href={'#/writeoffs?batch=' + batch.id} onClick={event => rememberProductMotion(event, product.productId)}>Списать</a>
      </div>
    </li>
  );
}

function ProductRow({ product, batches, expand, planned }) {
  return (
    <details className="stock-item" open={expand}>
      <summary className="stock-columns">
        <span className="stock-product">
          <ProductPhoto name={product.name} size={44}>
            <span className="stock-placeholder"><Icon name="box" size={20} /></span>
          </ProductPhoto>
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
            <StockAmount amountKey={product.productId + ':' + field} value={product[field]} unit={product.unit} expired={field === 'expiredQuantity' && product[field] > 0}/>
          </span>
        ))}
      </summary>
      <div className="stock-item-actions"><a className="text-link" href={'#/deliveries?product=' + product.productId}
        onClick={event => rememberProductMotion(event, product.productId)}>Принять поставку продукта →</a></div>
      {batches.length > 0 ? (
        <ul className="batch-cards" aria-label={'Партии продукта «' + product.name + '»'}>
          {batches.map(batch => <BatchCard key={batch.id} batch={batch} product={product} canPlan={planned.has(batch.id)} />)}
        </ul>
      ) : <p className="stock-no-batches">У этого продукта пока нет партий.</p>}
    </details>
  );
}

function StockList({ data, params }) {
  const [query, setQuery] = useState(params.get('batch') ? '№ ' + params.get('batch') : '');
  const [status, setStatus] = useState(Object.hasOwn(batchStatus, params.get('status')) ? params.get('status') : '');
  const [sort, setSort] = useState(status ? 'date' : '');
  const [productId, setProductId] = useState(Number(params.get('product')));
  const rows = stockRows(data.stock, data.batches, { status, query, sort, productId });
  const expand = Boolean(status || productId || batchNumber(query) != null);
  const planned = useMemo(() =>
    new Set(suggestions(data.dishes, data.batches, data.snapshotDate).map(o => o.batch.id)), [data]);
  const filtered = Boolean(query || status || productId);
  return (
    <section className="workspace-surface stock-list" aria-labelledby="stock-heading">
      <h2 id="stock-heading">Остатки по продуктам <span className="count data-value">{rows.length}</span></h2>
      <div className="lot-tools">
        <label className="catalog-search">
          <Icon name="search" size={19} />
          <input type="search" aria-label="Поиск по складу" placeholder="Продукт или № партии"
            value={query} onChange={event => { setProductId(0); setQuery(event.target.value); }} />
        </label>
        <select aria-label="Статус партии" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">Все партии</option>
          <option value="valid">В норме</option>
          <option value="expiring">Истекают</option>
          <option value="expired">Просрочены</option>
        </select>
        <select aria-label="Порядок продуктов" value={sort} onChange={event => setSort(event.target.value)}>
          <option value="">По умолчанию</option>
          <option value="date">По сроку годности</option>
          <option value="name">По алфавиту</option>
        </select>
        {filtered && <button type="button" className="lot-clear" onClick={() => {
          setQuery(''); setStatus(''); setProductId(0); setSort('');
        }}>Сбросить</button>}
      </div>
      {expand && <p className="lot-note">Итоги по всему продукту. В раскрытых строках показаны только выбранные партии.</p>}
      {!rows.length ? <p role="status" className="empty-note">{filtered ? 'По запросу ничего не найдено.' : 'На складе пока нет продуктов.'}</p> : (
        <>
          <div className="stock-columns stock-labels" aria-hidden="true">
            <span>Продукт</span>
            {measures.map(({ field, label }) => <span key={field}>{label}</span>)}
          </div>
          {rows.map(({ product, lots }) => (
            <ProductRow key={product.productId + status + expand} product={product}
              batches={lots} expand={expand} planned={planned} />
          ))}
        </>
      )}
    </section>
  );
}

export default function Stock({ model: { data, loadError, retrying, retry }, onAddProduct, params }) {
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
        <StockList data={data} params={params} />
      ) : <p role="status">Загружаем остатки…</p>}
    </div>
  );
}
