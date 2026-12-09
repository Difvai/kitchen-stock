import React, { useEffect, useState } from 'react';
import { loadDemoOverview } from '../mocks/loadOverview.js';
import { calendarDate, counted, quantity } from '../format.js';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import milk from '../assets/products/milk.webp';
import spinach from '../assets/products/spinach.webp';
import cream from '../assets/products/cream.webp';
import tomatoes from '../assets/products/tomatoes.webp';
import basil from '../assets/products/basil.webp';
import './overview.css';

const demoImages = { 1: milk, 2: spinach, 3: cream, 4: tomatoes, 5: basil };
const statusLabels = {
  valid: 'Без предупреждений',
  expiring: 'Истекают',
  expired: 'Просрочены'
};
const operationLabels = { delivery: 'Поставка', writeoff: 'Списание', cook: 'Приготовление' };

function SectionHeading({ title, count, href, link }) {
  return (
    <header className="section-heading">
      <h2>{title} {count != null && <span className="count">{count}</span>}</h2>
      <a className="text-link" href={href}>{link}<Icon name="arrow" size={14} /></a>
    </header>
  );
}

function AttentionBatches({ batches, products }) {
  const attention = batches
    .filter(batch => batch.status === 'expired' || batch.status === 'expiring')
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);

  return (
    <section className="attention">
      <SectionHeading title="Партии на контроле" count={attention.length} href="#/stock" link="На склад" />
      {attention.length === 0 ? <p className="empty-note">Партий с предупреждениями нет.</p> : (
        <table aria-label="Партии на контроле">
          <thead><tr><th scope="col">Продукт</th><th scope="col">Остаток</th><th scope="col">Годен до</th></tr></thead>
          <tbody>{attention.map(batch => {
            const product = products.get(batch.productId);
            const image = demoImages[batch.productId];
            return (
              <tr key={batch.id}>
                <td><div className="product">
                  {image && <img src={image} alt="" width="47" height="47" />}
                  <div><strong>{product?.name ?? ('Продукт № ' + batch.productId)}</strong><small>Партия № {batch.id}</small></div>
                </div></td>
                <td>{quantity(batch.quantityRemaining, product?.unit)}</td>
                <td><time dateTime={batch.expiryDate}>{calendarDate(batch.expiryDate)}</time>
                  <small className={'status-' + batch.status}>{batch.status === 'expired' ? 'Просрочена' : 'Истекает'}</small>
                </td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
    </section>
  );
}

function StockSummary({ productCount, batches }) {
  const counts = { valid: 0, expiring: 0, expired: 0 };
  for (const batch of batches) counts[batch.status] += 1;

  return (
    <section className="stock-summary">
      <h2>Состояние склада</h2>
      <p>{counted(productCount, 'продукт', 'продукта', 'продуктов')} / {counted(batches.length, 'партия', 'партии', 'партий')}</p>
      {batches.length > 0 && <div className="stock-bar" aria-hidden="true">
        {Object.keys(counts).filter(key => counts[key] > 0).map(key => (
          <span key={key} className={'tone-' + key} style={{
            flexGrow: counts[key],
            backgroundSize: batches.length <= 48 ? (100 / counts[key]) + '% 100%' : '100% 100%'
          }} />
        ))}
      </div>}
      <dl>{Object.entries(statusLabels).map(([key, label]) => (
        <div key={key}><dt><i className={'tone-' + key} />{label}</dt><dd>{counts[key]}</dd></div>
      ))}</dl>
    </section>
  );
}

function RecentOperations({ operations, products, dishes, timeZone }) {
  const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone });
  return (
    <section className="recent">
      <SectionHeading title="Последние операции" href="#/history" link="Вся история" />
      {operations.length === 0 && <p className="empty-note">Операций пока нет.</p>}
      <ul>{operations.slice(0, 3).map(operation => {
        let subject;
        let amount;
        if (operation.type === 'cook') {
          subject = dishes.find(dish => dish.id === operation.dishId)?.name ?? ('Блюдо № ' + operation.dishId);
          amount = counted(operation.portions, 'порция', 'порции', 'порций');
        } else if (operation.movements.length === 1) {
          const [movement] = operation.movements;
          const product = products.get(movement.productId);
          subject = product?.name ?? ('Продукт № ' + movement.productId);
          const sign = movement.quantityChange < 0 ? '−' : '+';
          amount = sign + quantity(Math.abs(movement.quantityChange), product?.unit);
        } else {
          subject = counted(operation.movements.length, 'движение', 'движения', 'движений');
          amount = '—';
        }
        return (
          <li key={operation.id}>
            <span className="operation-icon"><Icon name={operation.type} /></span>
            <div className="operation-subject"><strong>{operationLabels[operation.type]}</strong><small>{subject}</small></div>
            <div className="operation-amount"><strong>{amount}</strong><time dateTime={operation.createdAt}>{clock.format(new Date(operation.createdAt))}</time></div>
          </li>
        );
      })}</ul>
    </section>
  );
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadDemoOverview(controller.signal)
      .then(snapshot => { if (!controller.signal.aborted) setData(snapshot); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const products = new Map(data?.products.map(product => [product.id, product]));
  const batches = data?.batches.filter(batch => batch.quantityRemaining > 0);

  return (
    <>
      <PageHeading title="Обзор склада" action={<a className="action-link" href="#/deliveries"><Icon name="plus" />Новая поставка</a>}>
        {data && <p className="snapshot-date"><Icon name="calendar" size={15} /><time dateTime={data.snapshotDate}>{calendarDate(data.snapshotDate, true)}</time></p>}
      </PageHeading>
      {failed ? (
        <div className="load-error">
          <p role="alert">Не удалось загрузить демоданные.</p>
          <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Повторить</button>
        </div>
      ) : !data ? <p role="status">Загружаем обзор…</p> : (
        <div className="overview-grid">
          <AttentionBatches batches={batches} products={products} />
          <aside>
            <StockSummary productCount={products.size} batches={batches} />
            <RecentOperations operations={data.operations} products={products} dishes={data.dishes} timeZone={data.timeZone} />
          </aside>
        </div>
      )}
    </>
  );
}
