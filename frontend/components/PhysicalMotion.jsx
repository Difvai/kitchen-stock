import React, { useEffect, useRef, useState } from 'react';
import { glide, motionAllowed, motionEvent, motionKey, motionMedia } from '../motion.js';
import { quantity } from '../format.js';
import ProductPhoto from './ProductPhoto.jsx';
import DishIcon from './DishIcon.jsx';
import Icon from './Icon.jsx';

export function MotionSwitch() {
  const media = useRef(window.matchMedia(motionMedia));
  const [systemReduced, setSystemReduced] = useState(media.current.matches);
  const [off, setOff] = useState(document.documentElement.dataset.motion === 'off');
  useEffect(() => {
    const query = media.current;
    const change = () => setSystemReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const enabled = !off && !systemReduced;
  return <button type="button" className="motion-switch" role="switch" aria-label="Анимации"
    aria-checked={enabled} disabled={systemReduced}
    title={systemReduced ? 'Анимации отключены в настройках устройства' : enabled ? 'Отключить анимации' : 'Включить анимации'}
    onClick={() => {
      const next = !off;
      document.documentElement.dataset.motion = next ? 'off' : 'on';
      setOff(next);
      try { localStorage.setItem(motionKey, next ? 'off' : 'on'); } catch { /* Optional storage. */ }
      window.dispatchEvent(new Event(motionEvent));
    }}>
    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 5v14l11-7zM3 9h3m-4 3h4m-3 3h3"/>
      {!enabled && <path d="m3 3 18 18"/>}
    </svg>
  </button>;
}

const Paper = ({ label, stamp }) => <span className="motion-paper">
  <small>KitchenStock</small><b>{label}</b><i/><em>{stamp}</em>
</span>;

export function DeliveryMotion({ label }) {
  return <span className="motion-scene motion-delivery" aria-hidden="true">
    <span className="motion-tray-back"/><Paper label={label} stamp="ПРИНЯТО"/><span className="motion-tray-front"/>
  </span>;
}

export function WriteoffMotion({ label }) {
  return <span className="motion-scene motion-writeoff" aria-hidden="true">
    <Paper label={label} stamp="СПИСАНО"/>
    <svg className="motion-bin" viewBox="0 0 76 74" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M15 23l7 46h32l7-46M31 31l2 28m12-28-2 28" strokeLinejoin="round"/>
      <path className="motion-bin-lid" d="M10 22h56m-38-1 3-8h14l4 8" strokeLinecap="round"/>
    </svg>
  </span>;
}

export function CookMotion({ names, iconKey }) {
  return <span className="motion-scene motion-cook" aria-hidden="true">
    <span className="motion-ingredients">{names.slice(0, 5).map((name, index, list) =>
      <span className="motion-ingredient" key={index} style={{ '--i': index, '--n': list.length,
        '--origin': (index - (list.length - 1) / 2) * 32 + 'px' }}>
        <ProductPhoto name={name} size={29}><Icon name="box" size={21}/></ProductPhoto>
      </span>)}</span>
    <svg className="motion-pot" viewBox="0 0 128 72" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M23 27h82v19c0 12-10 20-23 20H46c-13 0-23-8-23-20zm0 9H12a4 4 0 0 0 0 8h11m82-8h11a4 4 0 0 1 0 8h-11"/>
      <path className="motion-pot-lid" d="M19 26h90M56 19q8-11 16 0"/>
    </svg>
    <span className="motion-steam"><i/><i/><i/></span>
    <span className="motion-finished-dish"><DishIcon iconKey={iconKey}/></span>
  </span>;
}

const digits = '0123456789';
// Keep the last displayed snapshot when navigating away to a receipt or writeoff.
const viewedAmounts = new Map();
export function StockAmount({ value, unit, expired, amountKey }) {
  const host = useRef(null);
  const text = quantity(value, unit);
  useEffect(() => {
    const previous = viewedAmounts.get(amountKey) ?? value;
    const from = quantity(previous, unit);
    const forward = value >= previous;
    viewedAmounts.set(amountKey, value);
    if (from === text || !motionAllowed()) return;
    const old = [...from.replace(/[^0-9]/g, '')].reverse();
    const nodes = [...host.current.querySelectorAll('.motion-digit')].reverse();
    const active = [];
    nodes.forEach((node, i) => {
      const end = Number(node.textContent);
      const start = Number(old[i] ?? end);
      if (start === end) return;
      const step = forward ? 1 : -1;
      const steps = (10 + (end - start) * step) % 10;
      const reel = document.createElement('span');
      reel.className = 'motion-reel';
      for (let k = 0; k <= steps; k++) {
        const cell = document.createElement('span');
        cell.textContent = digits[(start + k * step + 10) % 10];
        reel.append(cell);
      }
      node.append(reel);
      node.dataset.rolling = '';
      const animation = reel.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${steps}em)` }],
        { duration: 340 + Math.min(i, 3) * 34, easing: glide, fill: 'both' });
      function remove() {
        reel.remove();
        if (!node.querySelector('.motion-reel')) delete node.dataset.rolling;
      }
      animation.finished.then(remove, remove);
      active.push(() => { remove(); animation.cancel(); });
    });
    const cancel = () => active.forEach(callback => callback());
    const media = window.matchMedia(motionMedia);
    media.addEventListener('change', cancel);
    window.addEventListener(motionEvent, cancel);
    return () => {
      cancel();
      media.removeEventListener('change', cancel);
      window.removeEventListener(motionEvent, cancel);
    };
  }, [text, unit, value, amountKey]);
  return <span className={'data-value stock-counter' + (expired ? ' status-expired' : '')} ref={host}>
    <span className="motion-sr">{text}</span>
    <span aria-hidden="true">{Array.from(text).map((character, index) =>
      /[0-9]/.test(character) ? <span className="motion-digit" key={index}><span>{character}</span></span> : character)}</span>
  </span>;
}
