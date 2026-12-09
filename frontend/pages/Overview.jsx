import React, { useMemo, useRef, useState } from 'react';
import useDemoSnapshot from '../mocks/useDemoSnapshot.js';
import { demoImages } from '../mocks/productImages.js';
import { calendarDate, counted, quantity } from '../format.js';
import Icon from '../components/Icon.jsx';
import BatchTray from '../components/BatchTray.jsx';
import OperationIcon from '../components/OperationIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import './overview.css';

const operationLabels = { delivery: 'Поставка', writeoff: 'Списание', cook: 'Приготовление' };

function SectionHeading({ title, count, href, link }) {
  return (
    <header className="section-heading">
      <h2>{title} {count != null && <span className="count data-value">{count}</span>}</h2>
      <a className="text-link" href={href}>{link}<Icon name="arrow" size={14} /></a>
    </header>
  );
}

const alertStatuses = [
  { status: 'expired', title: 'Просрочены' },
  { status: 'expiring', title: 'Истекают' }
];

function Receipt({ groups, count, activeId, highlightedGroup, onSelect, onHover }) {
  return (
    <section className="attention">
      <SectionHeading title="Партии на контроле" count={count} href="#/stock" link="На склад" />
      {count === 0 && <p className="empty-note">Партий с предупреждениями нет.</p>}
      {groups.filter(group => group.rows.length > 0).map(group => (
        <section key={group.status} className={'receipt-group receipt-' + group.status}
          aria-labelledby={'heading-' + group.status} data-highlighted={group.status === highlightedGroup}>
          <h3 id={'heading-' + group.status}>{group.title}</h3>
          <ul>{group.rows.map(row => (
            <li key={row.id}>
              <button type="button" className="receipt-row" id={row.rowId}
                aria-pressed={row.id === activeId}
                onPointerMove={event => onHover(row, event)} onFocus={() => onSelect(row)} onClick={() => onSelect(row)}>
                <span className="receipt-product">
                  {demoImages[row.productId] && <img src={demoImages[row.productId]} alt="" width="34" height="34" />}
                  <span><strong>{row.name}</strong><small>Партия <span className="identifier">№ {row.id}</span></small></span>
                </span>
                <time dateTime={row.expiryDate} aria-label={'Годна до ' + calendarDate(row.expiryDate, true)}>{calendarDate(row.expiryDate)}</time>
                <span className="data-value">{quantity(row.quantityRemaining, row.unit)}</span>
              </button>
            </li>
          ))}</ul>
        </section>
      ))}
    </section>
  );
}

function OverviewContent({ data }) {
  const [activeId, setActiveId] = useState(null);
  const [highlightedGroup, setHighlightedGroup] = useState(null);
  const jumpPointer = useRef(null);
  const { products, batches, groups } = useMemo(() => {
    const products = new Map(data.products.map(product => [product.id, product]));
    const batches = data.batches.filter(batch => batch.quantityRemaining > 0);
    const groups = alertStatuses.map(group => ({
      ...group,
      rows: batches.filter(batch => batch.status === group.status)
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id)
        .map(batch => {
          const product = products.get(batch.productId);
          return { ...batch, name: product?.name ?? ('Продукт № ' + batch.productId), unit: product?.unit,
            rowId: 'receipt-batch-' + batch.id };
        })
    }));
    return { products, batches, groups };
  }, [data]);
  const alertCount = groups.reduce((sum, group) => sum + group.rows.length, 0);

  function select(row) {
    setActiveId(row.id);
    setHighlightedGroup(null);
  }

  function hover(row, event) {
    if (event.pointerType !== 'mouse') return;
    if (jumpPointer.current?.x === event.clientX && jumpPointer.current?.y === event.clientY) return;
    jumpPointer.current = null;
    select(row);
  }

  function jumpTo(row, event) {
    const target = document.getElementById(row.rowId);
    if (!target) return;
    jumpPointer.current = { x: event.clientX, y: event.clientY };
    select(row);
    target.focus({ preventScroll: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'center', inline: 'nearest' });
  }

  return (
    <div className="overview-grid">
      <aside className="overview-aside">
        <section className="stock-summary">
          <h2>Состояние склада</h2>
          <p>{counted(products.size, 'продукт', 'продукта', 'продуктов')} · {counted(batches.length, 'партия', 'партии', 'партий')}</p>
          <BatchTray groups={groups} validCount={batches.filter(batch => batch.status === 'valid').length}
            activeId={activeId} onJump={jumpTo} onGroup={setHighlightedGroup} />
          {alertCount > 0 && <p className="tray-guide">Выберите строку в чеке, чтобы поднять этикетку. Нажмите на этикетку, чтобы перейти к этой партии.</p>}
        </section>
        <RecentOperations operations={data.operations} products={products} dishes={data.dishes} timeZone={data.timeZone} />
      </aside>
      <Receipt groups={groups} count={alertCount} activeId={activeId} highlightedGroup={highlightedGroup} onSelect={select} onHover={hover} />
    </div>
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
            <OperationIcon type={operation.type} />
            <div className="operation-subject"><strong>{operationLabels[operation.type]}</strong><small>{subject}</small></div>
            <div className="operation-amount"><strong className="data-value">{amount}</strong><time dateTime={operation.createdAt}>{clock.format(new Date(operation.createdAt))}</time></div>
          </li>
        );
      })}</ul>
    </section>
  );
}

export default function Overview() {
  const { data, failed, retry } = useDemoSnapshot();

  return (
    <div className="overview-page">
      <PageHeading title="Обзор склада" action={<a className="action-link" href="#/deliveries"><Icon name="plus" />Новая поставка</a>}>
        {data && <p className="snapshot-date"><Icon name="calendar" size={15} /><time dateTime={data.snapshotDate}>{calendarDate(data.snapshotDate, true)}</time></p>}
      </PageHeading>
      {failed ? (
        <div className="load-error">
          <p role="alert">Не удалось загрузить демоданные.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      ) : !data ? <p role="status">Загружаем обзор…</p> : (
        <OverviewContent data={data} />
      )}
    </div>
  );
}
