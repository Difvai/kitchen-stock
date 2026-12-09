import React, { useEffect, useMemo, useRef, useState } from 'react';
import { calendarDate, quantity } from '../format.js';
import { demoImages } from '../mocks/productImages.js';
import Icon from './Icon.jsx';
import './batch-tray.css';

const pageSize = 3;
const statusNames = { valid: 'В норме', expiring: 'Истекают', expired: 'Просрочены' };
const ticketStatus = { valid: 'Годна', expiring: 'Истекает срок', expired: 'Просрочена' };
const expiryFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });

function TrayFrame({ front = false }) {
  return (
    <svg className={front ? 'tray-rim' : 'tray-floor'} viewBox="0 0 346 164" aria-hidden="true">
      {front ? <>
        <defs>
          <linearGradient id="tray-front" x2=".12" y2="1">
            <stop stopColor="#84907d" /><stop offset=".18" stopColor="#626e5e" />
            <stop offset="1" stopColor="#495345" />
          </linearGradient>
        </defs>
        <path d="m302 136 33-86v20l-33 86Z" fill="#424c40" stroke="#747e6e" strokeLinejoin="round" />
        <path d="M9 136h293v18q0 3-3 3H13q-4 0-4-4Z" fill="url(#tray-front)" />
        <path d="M10 136h291" fill="none" stroke="#b3bbaa" strokeWidth="1.5" />
        {[57, 157, 257].map(x => <rect key={x} x={x - 11} y="144" width="22" height="3" rx="1.5" fill="#343e33" />)}
      </> : <>
        <path d="m9 136 39-86h287l-33 86Z" fill="#232922" stroke="#879180" strokeWidth="2" />
        <path d="m10 136 4-1 36-80-2-5Z" fill="#667060" />
        <path d="m106 136 38-83m62 83 38-83" fill="none" stroke="#737d6d" strokeWidth="2" />
      </>}
    </svg>
  );
}

function TrayDetail({ batch, product, onClose }) {
  const image = demoImages[batch.productId];
  return (
    <section className={'tray-detail tray-' + batch.status} aria-label="Карточка партии" id="tray-detail">
      <div className="tray-receipt">
        <header><span>Партия <span className="identifier">№ {batch.id}</span></span>
          <button type="button" aria-label="Закрыть карточку" onClick={onClose}><Icon name="close" /></button>
        </header>
        <div className="tray-receipt-product">
          {image && <img src={image} alt="" width="44" height="44" />}
          <div><h3>{product?.name ?? ('Продукт № ' + batch.productId)}</h3>
            <span className="tray-stamp">{ticketStatus[batch.status]}</span></div>
        </div>
        <dl id="tray-detail-facts">
          <div><dt>{batch.status === 'expired' ? 'Срок истёк' : 'Годна до'}</dt>
            <dd><time dateTime={batch.expiryDate}>{expiryFormat.format(new Date(batch.expiryDate + 'T00:00:00Z'))}</time></dd></div>
          <div><dt>Остаток</dt><dd className="data-value">{quantity(batch.quantityRemaining, product?.unit)}</dd></div>
        </dl>
      </div>
    </section>
  );
}

function PocketPager({ name, page, total, onPage }) {
  if (total <= pageSize) return null;
  const start = page * pageSize;
  const end = Math.min(start + pageSize, total);
  return (
    <div className="tray-pages">
      <button type="button" disabled={page === 0} aria-label={'Предыдущие партии: ' + name} onClick={() => onPage(page - 1)}>
        <Icon name="chevron" size={14} />
      </button>
      <span className="data-value" aria-live="polite">{end === start + 1 ? end : `${start + 1}–${end}`}</span>
      <button type="button" disabled={start + pageSize >= total} aria-label={'Следующие партии: ' + name} onClick={() => onPage(page + 1)}>
        <Icon name="chevron" size={14} />
      </button>
    </div>
  );
}

export default function BatchTray({ batches, products }) {
  const tray = useRef(null);
  const trigger = useRef(null);
  const [pages, setPages] = useState({});
  const [selected, setSelected] = useState(null);
  const grouped = useMemo(() => Object.entries(statusNames).map(([status, name]) => ({
    status, name, items: batches.filter(batch => batch.status === status)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id)
  })), [batches]);
  const pockets = grouped.map(group => {
    const page = Math.min(pages[group.status] ?? 0, Math.max(0, Math.ceil(group.items.length / pageSize) - 1));
    return { ...group, page, visible: group.items.slice(page * pageSize, (page + 1) * pageSize) };
  });
  const active = selected && pockets.flatMap(group => group.visible).find(batch => batch.id === selected.id);

  function close() {
    if (tray.current?.querySelector('.tray-detail')?.contains(document.activeElement)) {
      trigger.current?.focus({ preventScroll: true });
    }
    setSelected(null);
  }

  useEffect(() => {
    if (!active) return;
    function outside(event) {
      if (!tray.current.contains(event.target)) setSelected(null);
    }
    function escape(event) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [active]);

  useEffect(() => {
    if (active && selected?.pinned && window.matchMedia('(pointer: coarse)').matches) {
      tray.current.querySelector('.tray-detail')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [active, selected?.pinned]);

  function preview(batch, button, keyboard = false) {
    if (selected?.pinned && !keyboard) return;
    trigger.current = button;
    setSelected(current => current?.id === batch.id ? current : { id: batch.id, pinned: false });
  }

  return (
    <div className="tray-widget" ref={tray}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !tray.current.querySelector(':focus-visible')) {
          setSelected(current => current?.pinned ? current : null);
        }
      }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSelected(null); }}>
      <div className="tray-surface">
        <TrayFrame />
        {pockets.map(({ status, visible }, column) => visible.map((batch, depth) => {
          const name = products.get(batch.productId)?.name ?? ('Продукт № ' + batch.productId);
          const expanded = active?.id === batch.id;
          return (
            <button type="button" key={batch.id} className={'tray-ticket tray-' + status}
              style={{ left: (16 + 99 * column + 11 * depth) / 346 * 100 + '%',
                top: (84 - 34 * depth) / 164 * 100 + '%', zIndex: pageSize - depth }}
              aria-label={name + ', партия № ' + batch.id + ', ' + ticketStatus[status]}
              aria-expanded={expanded} aria-controls={expanded ? 'tray-detail' : undefined}
              aria-describedby={expanded ? 'tray-detail-facts' : undefined}
              onPointerEnter={event => { if (event.pointerType === 'mouse') preview(batch, event.currentTarget); }}
              onFocus={event => { if (event.target.matches(':focus-visible')) preview(batch, event.currentTarget, true); }}
              onClick={event => {
                trigger.current = event.currentTarget;
                setSelected(current => current?.id === batch.id && current.pinned ? null : { id: batch.id, pinned: true });
              }}>
              <span className="tray-paper">
                <strong>{name}</strong><span>до {calendarDate(batch.expiryDate)}</span>
                <span className="tray-paper-id identifier">№ {batch.id}</span>
              </span>
            </button>
          );
        }))}
        <TrayFrame front />
      </div>
      <div className="tray-legend">{pockets.map(({ status, name, items, page }) => (
        <div key={status} className={'tray-' + status}>
          <dl><dt>{name}</dt><dd className="data-value">{items.length.toLocaleString('ru-RU')}</dd></dl>
          <PocketPager name={name} total={items.length} page={page} onPage={next => {
            setPages(current => ({ ...current, [status]: next }));
            setSelected(null);
          }} />
        </div>
      ))}</div>
      {active && <TrayDetail batch={active} product={products.get(active.productId)} onClose={close} />}
    </div>
  );
}
