import React from 'react';
import { calendarDate, counted, quantity } from '../format.js';
import './batch-tray.css';

function TrayPocket({ group, index, activeId, onJump, onGroup }) {
  const active = group.rows.find(row => row.id === activeId);
  const front = active ?? group.rows[0];
  const edges = Math.min(4, group.rows.length - 1);

  return (
    <div className={'tray-pocket tray-' + group.status} style={{ '--column': index }}>
      {front && <button type="button" className="tray-jump" aria-controls={front.rowId}
        aria-label={`Перейти к строке «${front.name}», партия № ${front.id}, ${group.title.toLowerCase()}`}
        onPointerEnter={event => { if (event.pointerType === 'mouse') onGroup(group.status); }}
        onPointerLeave={() => onGroup(null)}
        onFocus={() => onGroup(group.status)} onBlur={() => onGroup(null)}
        onClick={event => onJump(front, event)}>
        <span className="tray-leaves" aria-hidden="true">
          {Array.from({ length: edges }, (_, i) => <i key={i} style={{ '--depth': edges - i }} />)}
          <span key={front.id} className={'tray-face' + (active ? ' lifted' : '')}>
            <strong>{front.name}</strong>
            <span>до {calendarDate(front.expiryDate)} · <span className="identifier">№ {front.id}</span></span>
            {active && <b className="data-value">{quantity(front.quantityRemaining, front.unit)}</b>}
          </span>
        </span>
      </button>}
      <span className="tray-caption">{group.title} · {group.rows.length.toLocaleString('ru-RU')}</span>
    </div>
  );
}

export default function BatchTray({ groups, validCount, activeId, onJump, onGroup }) {
  return (
    <>
      <div className="batch-tray">
        <svg className="tray-frame" viewBox="0 0 326 108" aria-hidden="true">
          <defs><linearGradient id="tray-metal" x2=".1" y2="1">
            <stop stopColor="#8c9884" /><stop offset=".18" stopColor="#65725f" /><stop offset="1" stopColor="#45523f" />
          </linearGradient></defs>
          <path d="M5 77 37 37h278l-29 40Z" fill="#222820" stroke="#85927d" strokeWidth="2" />
          <path d="m143 78 30-40" stroke="#7b8776" strokeWidth="2" />
          <path d="m286 77 29-40v24l-29 39Z" fill="#434f40" stroke="#73806d" />
          <path d="M5 77h281v20q0 3-4 3H9q-4 0-4-4Z" fill="url(#tray-metal)" />
          <path d="M6 77h280" stroke="#b4c0aa" />
        </svg>
        {groups.map((group, index) => <TrayPocket key={group.status} group={group} index={index}
          activeId={activeId} onJump={onJump} onGroup={onGroup} />)}
      </div>
      <p className="tray-good">{counted(validCount, 'партия', 'партии', 'партий')} в норме</p>
    </>
  );
}
