import React from 'react';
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
              <path className="tray-ticket" d="M2 91 8 47q.4-3 3.5-3h62l8 7-5 40Z" />
              {depth === 0 && <>
                <path d="m73 45-1 7h8" fill="none" stroke="var(--ticket-edge)" />
                <circle cx="23" cy="61" r="7" fill="none" stroke="var(--ticket-ink)" />
                <path d={marks[status]} transform="translate(19 61)" fill="none"
                  stroke="var(--ticket-ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <text x="33" y="64" fill="var(--ticket-ink)" fontSize="8.5" fontWeight="650">
                  до {calendarDate(nearestExpiry)}
                </text>
                <path d="M14 74h50m-50 4h29" fill="none" stroke="var(--ticket-edge)" />
              </>}
            </g>
          );
        })}
      </g>
    </g>
  );
}

export default function BatchTray({ batches }) {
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
          <linearGradient id="tray-floor" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#383f36" /><stop offset="1" stopColor="#1f241f" />
          </linearGradient>
          <linearGradient id="tray-front" x2=".12" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#84907d" /><stop offset=".18" stopColor="#626e5e" />
            <stop offset="1" stopColor="#495345" />
          </linearGradient>
        </defs>
        <path d="M9 85 48 39h287L302 85Z" fill="url(#tray-floor)" stroke="#879180" strokeWidth="2" />
        <path d="m10 85 4-1 36-40-2-5Z" fill="#667060" />
        <path d="M106 86 144 42m62 44 38-44" fill="none" stroke="#737d6d" strokeWidth="2" />
        {groups.map((group, index) => <Pocket key={group.status} {...group} index={index} scale={scale} />)}
        <path d="M302 85 335 39v19l-33 47Z" fill="#424c40" stroke="#747e6e" strokeLinejoin="round" />
        <path d="M9 85h293v18q0 3-3 3H13q-4 0-4-4Z" fill="url(#tray-front)" />
        <path d="M10 85h291" fill="none" stroke="#b3bbaa" strokeWidth="1.5" />
        {[57, 157, 257].map(x => <rect key={x} x={x - 11} y="93" width="22" height="3" rx="1.5" fill="#343e33" />)}
      </svg>
      <dl className="tray-legend">{groups.map(group => (
        <div key={group.status} className={'tray-' + group.status}>
          <dt>{group.name}</dt>
          <dd className="data-value">
            {group.count.toLocaleString('ru-RU')}
            {group.nearestExpiry && <span className="tray-date-description">. Ближайший срок годности {group.nearestExpiry}</span>}
          </dd>
        </div>
      ))}</dl>
      {scale > 1 && <p className="tray-scale">В полной группе {counted(scale, 'партия', 'партии', 'партий')} на этикетку.</p>}
    </>
  );
}
