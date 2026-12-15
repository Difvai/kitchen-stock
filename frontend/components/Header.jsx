import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sections } from '../navigation.js';
import Icon from './Icon.jsx';
import QuickSearch from './QuickSearch.jsx';
import { MotionSwitch } from './PhysicalMotion.jsx';
import { motionAllowed } from '../motion.js';
import ThemeSwitch from './ThemeSwitch.jsx';
import EmployeePicker from './EmployeePicker.jsx';
import SectionIcon from './SectionIcon.jsx';
import './section-nav.css';

export default function Header({ activeId, demo, model }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const nav = useRef(null);
  const line = useRef(null);

  useLayoutEffect(() => {
    setOpen(false);
    const menu = nav.current;
    const bar = line.current;
    const active = menu.querySelector('[aria-current="page"]');
    function align(animate) {
      const before = bar.getBoundingClientRect();
      bar.getAnimations().forEach(animation => animation.cancel());
      bar.hidden = !active;
      if (!active || !bar.offsetHeight) return;
      const width = active.offsetWidth;
      bar.style.left = active.offsetLeft + 'px';
      bar.style.width = width + 'px';
      if (!animate || !before.width || !motionAllowed()) return;
      const dx = before.left - bar.getBoundingClientRect().left;
      const stretch = Math.min(42, Math.abs(dx) * .32);
      bar.animate([
        { transform: `translateX(${dx}px) scaleX(${before.width / width})` },
        { transform: `translateX(${dx / 2 - stretch / 2}px) scaleX(${1 + stretch / width})`, offset: .36 },
        { transform: 'translateX(0) scaleX(1)' }
      ], { duration: 310, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    }
    align(true);
    const observer = new ResizeObserver(() => {
      if (active && (bar.offsetLeft !== active.offsetLeft || bar.offsetWidth !== active.offsetWidth)) align(false);
    });
    observer.observe(menu);
    menu.querySelectorAll('a').forEach(link => observer.observe(link));
    return () => observer.disconnect();
  }, [activeId]);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current.focus();
      }
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <header className="top" onBlur={event => {
      if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <div className="container top-inner">
        <a className="brand" href="#/overview" onClick={() => setOpen(false)}>
          <img src="/brand.svg" alt="" width="32" height="32" />KitchenStock
        </a>
        <div className="top-tools" onFocus={() => setOpen(false)}>
          <QuickSearch model={model} activeId={activeId} />
          <ThemeSwitch />
          <MotionSwitch />
          <EmployeePicker />
          {demo && <span className="demo-label">Демоданные</span>}
        </div>
        <button ref={toggle} type="button" className="menu-toggle" aria-controls="sections"
          aria-expanded={open} aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={21} />
        </button>
        <nav ref={nav} id="sections" aria-label="Разделы" className={open ? 'is-open' : ''}>
          {sections.map(({ id, label }) => (
            <a key={id} href={'#/' + id} aria-current={id === activeId ? 'page' : undefined}
              onClick={() => {
                if (open && id === activeId) toggle.current.focus();
                setOpen(false);
              }}>
              <SectionIcon id={id} />{label}
            </a>
          ))}
          <span ref={line} className="section-line" aria-hidden="true" />
        </nav>
      </div>
    </header>
  );
}
