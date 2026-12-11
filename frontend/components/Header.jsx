import React, { useEffect, useRef, useState } from 'react';
import { sections } from '../navigation.js';
import Icon from './Icon.jsx';
import EmployeePicker from './EmployeePicker.jsx';

export default function Header({ activeId, demo }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);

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
        <div className="top-tools">
          <EmployeePicker />
          {demo && <span className="demo-label">Демоданные</span>}
        </div>
        <button ref={toggle} type="button" className="menu-toggle" aria-controls="sections"
          aria-expanded={open} aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={21} />
        </button>
        <nav id="sections" aria-label="Разделы" className={open ? 'is-open' : ''}>
          {sections.map(({ id, label }) => (
            <a key={id} href={'#/' + id} aria-current={id === activeId ? 'page' : undefined}
              onClick={() => {
                if (open && id === activeId) toggle.current.focus();
                setOpen(false);
              }}>{label}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}
