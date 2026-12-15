import React, { useId, useLayoutEffect, useRef } from 'react';
import { calendarDate, counted } from '../format.js';
import { motionAllowed, motionEvent } from '../motion.js';
import { ticketFrame, traySequence } from './trayMotion.js';

const pocketCapacity = 20;
const statusNames = { valid: 'В норме', expiring: 'Истекают', expired: 'Просрочены' };
const marks = {
  valid: 'm0 0 2.5 2.5 5-6',
  expiring: 'M4-4v4l3 2',
  expired: 'm1-3 6 6m0-6-6 6'
};

function useTrayEntry(tray, legend, counts, scale, memory) {
  const [valid, expiring, expired] = counts;
  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const previous = memory.current;
    const totals = [valid, expiring, expired];
    memory.current = totals;
    if (!motionAllowed()) return;
    if (previous) {
      const animations = [];
      const stacks = tray.current.querySelectorAll('.tray-stack');
      totals.forEach((value, i) => {
        if (value === previous[i]) return;
        const adding = value > previous[i];
        const node = adding ? stacks[i].querySelector('g:last-child .tray-card') : stacks[i].nextElementSibling;
        if (!node) return;
        const frames = adding
          ? [{ transform: 'translateY(-76px)' }, { transform: 'translateY(3px)', offset: .78 }, { transform: 'none' }]
          : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-44px) rotate(5deg)', opacity: 0 }];
        animations.push(node.animate(frames, { duration: 460, easing: 'ease-out' }));
      });
      return () => animations.forEach(a => a.cancel());
    }
    const cards = tray.current.querySelectorAll('.tray-card');
    if (!cards.length) return;
    const counters = legend.current.querySelectorAll('.tray-progress');
    const sequence = traySequence(totals, scale);
    let observer, frame, origin;
    let first = 0;

    function finish() {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', finish);
      window.removeEventListener(motionEvent, finish);
      cards.forEach(card => card.removeAttribute('transform'));
      counters.forEach(counter => { counter.textContent = ''; });
    }

    function tick(now) {
      origin ??= now;
      for (let i = first; i < sequence.length; i++) {
        const ticket = sequence[i];
        const elapsed = now - origin - ticket.start;
        if (elapsed < 0) break;
        const { y, landed, done } = ticketFrame(elapsed, ticket.depth);
        if (done) first = i + 1;
        cards[i].setAttribute('transform', 'translate(0 ' + y + ')');
        if (landed && !ticket.counted) {
          counters[ticket.pocket].textContent = ticket.count.toLocaleString('ru-RU');
          ticket.counted = true;
        }
      }
      if (first === sequence.length) finish();
      else frame = requestAnimationFrame(tick);
    }

    function start() {
      observer?.disconnect();
      frame = requestAnimationFrame(tick);
    }

    cards.forEach(card => card.setAttribute('transform', 'translate(0 -100)'));
    counters.forEach(counter => { counter.textContent = '0'; });
    motion.addEventListener('change', finish);
    window.addEventListener(motionEvent, finish);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio >= 0.35) start();
      }, { threshold: 0.35 });
      observer.observe(tray.current);
    } else start();
    return finish;
  }, [tray, legend, valid, expiring, expired, scale, memory]);
}

function Pocket({ status, index, count, nearestExpiry, scale }) {
  const tickets = Math.ceil(count / scale);
  return (
    <g transform={`translate(${19 + index * 100} 0)`} className={'tray-' + status}>
      <g className="tray-stack">
        {Array.from({ length: tickets }, (_, i) => {
          const depth = tickets - i - 1;
          return (
            <g key={depth} transform={`translate(${depth * 1.65} ${-depth * 1.9})`}>
              <g className="tray-card">
                <path className={depth === 0 ? 'tray-ticket tray-ticket-front' : 'tray-ticket'}
                  d="M2 91 8 47q.4-3 3.5-3h62l8 7-5 40Z" />
                <path className="tray-ticket-fold" d="m73.5 44-1 8h9Z" />
                <g className="tray-ticket-mark" fill="none">
                  <circle cx="21" cy="61" r="6.5" />
                  <path d={marks[status]} transform="translate(17 61)"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                {depth === 0 && <text className="tray-ticket-date" x="30" y="64">
                  до {calendarDate(nearestExpiry)}
                </text>}
                <path className="tray-ticket-rule" d="M14 75h55m-55 4h29" fill="none" />
              </g>
            </g>
          );
        })}
      </g>
      <path className="tray-ticket tray-ticket-front" opacity="0" d="M2 91 8 47q.4-3 3.5-3h62l8 7-5 40Z" />
    </g>
  );
}

export default function BatchTray({ batches, memory }) {
  const id = useId();
  const tray = useRef(null);
  const legend = useRef(null);
  const groups = Object.entries(statusNames).map(([status, name]) => {
    const matching = batches.filter(batch => batch.status === status);
    const nearestExpiry = matching.reduce((first, { expiryDate }) =>
      !first || expiryDate < first ? expiryDate : first, null);
    return { status, name, count: matching.length, nearestExpiry };
  });
  const scale = Math.max(1, ...groups.map(group => Math.ceil(group.count / pocketCapacity)));
  useTrayEntry(tray, legend, groups.map(group => group.count), scale, memory);
  return (
    <div className="tray-interactive">
      <svg ref={tray} className="batch-tray" viewBox="0 0 346 119" aria-hidden="true">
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
      <dl ref={legend} className="tray-legend">{groups.map(group => (
        <div key={group.status} className={'tray-' + group.status}>
          <dt>{group.name}</dt>
          <dd className="data-value">
            <span className="tray-progress" aria-hidden="true" />
            <span className="tray-total">{group.count.toLocaleString('ru-RU')}</span>
            {group.nearestExpiry && <span className="tray-date-description">. Ближайший срок годности {calendarDate(group.nearestExpiry, true)}</span>}
          </dd>
        </div>
      ))}</dl>
      <div className="tray-links">
        {groups.map(group => (
          <a key={group.status} href={'#/stock?status=' + group.status} data-status={group.status}
            aria-label={group.name + ' · ' + counted(group.count, 'партия', 'партии', 'партий')} />
        ))}
      </div>
      {scale > 1 && <p className="tray-scale">В полной группе {counted(scale, 'партия', 'партии', 'партий')} на этикетку.</p>}
    </div>
  );
}
