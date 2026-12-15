import React, { useEffect, useRef, useState } from 'react';
import { quantity } from '../format.js';
import Icon from './Icon.jsx';
import ProductPhoto from './ProductPhoto.jsx';
import './batch-calendar.css';

const previewSize = 20;
const calendarDate = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
});
const captions = { expired: 'Просрочены', expiring: 'Срок скоро истечёт' };

function groupByDay(batches) {
  const days = new Map();
  for (const batch of batches) {
    if (!days.has(batch.expiryDate)) days.set(batch.expiryDate, { expired: [], expiring: [] });
    days.get(batch.expiryDate)[batch.status].push(batch);
  }
  return days;
}

function BatchRow({ batch, product, firstRevealed }) {
  return (
    <li className="calendar-batch" ref={firstRevealed} tabIndex={firstRevealed ? -1 : undefined}>
      <a className="calendar-product" href={'#/stock?batch=' + batch.id}>
        <ProductPhoto name={product?.name} size={34}>
          <span className="calendar-placeholder"><Icon name="box" size={17} /></span>
        </ProductPhoto>
        <div>
          <strong>{product?.name ?? ('Продукт № ' + batch.productId)}</strong>
          <small>Партия <span className="identifier">№ {batch.id}</span></small>
        </div>
      </a>
      <dl className="calendar-quantity">
        <dt>Остаток</dt>
        <dd className="data-value">{quantity(batch.quantityRemaining, product?.unit)}</dd>
      </dl>
      {batch.status === 'expired' && <a className="calendar-writeoff"
        href={'#/writeoffs?batch=' + batch.id} aria-label={'Списать из партии № ' + batch.id}>Списать</a>}
    </li>
  );
}

function CalendarDay({ isoDate, groups, currentYear, products, revealId, firstRevealed }) {
  const parts = calendarDate.formatToParts(new Date(isoDate + 'T00:00:00Z'));
  const day = parts.find(part => part.type === 'day').value;
  const month = parts.find(part => part.type === 'month').value;
  const year = isoDate.slice(0, 4);
  return (
    <li className={'calendar-day calendar-' + (groups.expired.length ? 'expired' : 'expiring')}>
      <h3 className="calendar-date">
        <time dateTime={isoDate} aria-label={'Годны до ' + calendarDate.format(new Date(isoDate + 'T00:00:00Z'))}>
          <span className="calendar-day-number">{day}</span>
          <span className="calendar-month">{month}</span>
          {year !== currentYear && <span className="calendar-year">{year}</span>}
        </time>
      </h3>
      <div className="calendar-day-panel">
        {Object.entries(groups).filter(([, batches]) => batches.length > 0).map(([status, batches]) => (
          <section className={'calendar-status calendar-' + status} key={status}>
            <h4><Icon name={status === 'expired' ? 'close' : 'clock'} size={15} />{captions[status]}</h4>
            <ul>{batches.map(batch => <BatchRow key={batch.id} batch={batch} product={products.get(batch.productId)}
              firstRevealed={batch.id === revealId ? firstRevealed : undefined} />)}</ul>
          </section>
        ))}
      </div>
    </li>
  );
}

export default function BatchCalendar({ batches, products, snapshotDate }) {
  const [showAll, setShowAll] = useState(false);
  const firstRevealed = useRef(null);
  const visible = showAll ? batches : batches.slice(0, previewSize);
  const days = groupByDay(visible);

  useEffect(() => {
    if (showAll) firstRevealed.current?.focus();
  }, [showAll]);

  return (
    <>
      <ol className="batch-calendar" aria-label="Партии по датам годности">
        {[...days].map(([isoDate, groups]) => <CalendarDay key={isoDate} isoDate={isoDate} groups={groups}
          currentYear={snapshotDate.slice(0, 4)} products={products} revealId={batches[previewSize]?.id}
          firstRevealed={firstRevealed} />)}
      </ol>
      {!showAll && batches.length > previewSize && (
        <div className="calendar-more">
          <span className="data-value">Показано {visible.length} из {batches.length}</span>
          <button type="button" onClick={() => setShowAll(true)}>Показать все партии</button>
        </div>
      )}
    </>
  );
}
