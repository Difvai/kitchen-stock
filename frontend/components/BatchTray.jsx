import React, { useId } from 'react';
import { calendarDate, counted } from '../format.js';

const pocketCapacity = 20;
const statusNames = { valid: 'В норме', expiring: 'Истекают', expired: 'Просрочены' };
const marks = {
  valid: 'm0 0 2.5 2.5 5-6',
  expiring: 'M4-4v4l3 2',
  expired: 'm1-3 6 6m0-6-6 6'
};

function Pocket({ status, index, count, nearestExpiry, scale }) {
  const tickets = Math.ceil(count / scale);
  return (
    <g transform={`translate(${19 + index * 100} 0)`} className={'tray-' + status}>
      <g className="tray-stack" style={{ '--settle-delay': index * 45 + 'ms' }}>
        {Array.from({ length: tickets }, (_, i) => {
          const depth = tickets - i - 1;
          return (
            <g key={depth} transform={`translate(${depth * 1.65} ${-depth * 1.9})`}>
              <path className={depth === 0 ? 'tray-ticket tray-ticket-front' : 'tray-ticket'}
                d="M2 91 8 47q.4-3 3.5-3h62l8 7-5 40Z" />
              {depth === 0 && <>
                <path className="tray-ticket-fold" d="m73.5 44-1 8h9Z" />
                <g className="tray-ticket-mark" fill="none">
                  <circle cx="21" cy="61" r="6.5" />
                  <path d={marks[status]} transform="translate(17 61)"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <text className="tray-ticket-date" x="30" y="64">
                  до {calendarDate(nearestExpiry)}
                </text>
                <path className="tray-ticket-rule" d="M14 75h55m-55 4h29" fill="none" />
              </>}
            </g>
          );
        })}
      </g>
    </g>
  );
}

export default function BatchTray({ batches }) {
  const id = useId();
  const groups = Object.entries(statusNames).map(([status, name]) => {
    const matching = batches.filter(batch => batch.status === status);
    const nearestExpiry = matching.reduce((first, { expiryDate }) =>
      !first || expiryDate < first ? expiryDate : first, null);
    return { status, name, count: matching.length, nearestExpiry };
  });
  const scale = Math.max(1, ...groups.map(group => Math.ceil(group.count / pocketCapacity)));
  return (
    <>
      <svg className="batch-tray" viewBox="0 0 346 119" aria-hidden="true">
        <defs>
          <linearGradient id={id + '-floor'} x2="0" y2="1">
            <stop stopColor="#303a33" /><stop offset="1" stopColor="#131b17" />
          </linearGradient>
          <linearGradient id={id + '-front'} x2="0" y2="1">
            <stop stopColor="#697669" /><stop offset=".16" stopColor="#49564c" />
            <stop offset="1" stopColor="#303b34" />
          </linearGradient>
          <linearGradient id={id + '-side'} x2=".85" y2="1">
            <stop stopColor="#555f55" /><stop offset="1" stopColor="#27332c" />
          </linearGradient>
        </defs>
        <path className="tray-frame" d="M9 85 48 39h287L302 85Z" fill={`url(#${id}-floor)`} />
        <path className="tray-rim" d="M14 84 50 42h280M106 85l37-43m63 43 37-43" fill="none" />
        {groups.map((group, index) => <Pocket key={group.status} {...group} index={index} scale={scale} />)}
        <path className="tray-frame" d="M302 85 335 39v19l-33 47Z" fill={`url(#${id}-side)`} />
        <path className="tray-frame" d="M9 85h293v18q0 3-3 3H13q-4 0-4-4Z" fill={`url(#${id}-front)`} />
        <path className="tray-rim" d="M11 86h289m4-1 29-41" fill="none" />
        <path className="tray-seam" d="M17 102h276M109 87v17m97-17v17" fill="none" />
        {groups.map(({ status }, i) => <rect key={status} className={`tray-slot tray-${status}`}
          x={48 + i * 100} y="94" width="19" height="3" rx="1.5" />)}
      </svg>
      <dl className="tray-legend">{groups.map(group => (
        <div key={group.status} className={'tray-' + group.status}>
          <dt>{group.name}</dt>
          <dd className="data-value">
            {group.count.toLocaleString('ru-RU')}
            {group.nearestExpiry && <span className="tray-date-description">. Ближайший срок годности {calendarDate(group.nearestExpiry, true)}</span>}
          </dd>
        </div>
      ))}</dl>
      {scale > 1 && <p className="tray-scale">В полной группе {counted(scale, 'партия', 'партии', 'партий')} на этикетку.</p>}
    </>
  );
}
