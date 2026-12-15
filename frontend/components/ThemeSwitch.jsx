import React, { useLayoutEffect, useState } from 'react';

export default function ThemeSwitch() {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light');

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = light ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(root).getPropertyValue('--bg').trim();
  }, [light]);

  function toggle() {
    setLight(!light);
    try {
      localStorage.setItem('kitchen-stock.theme', light ? 'dark' : 'light');
    } catch { /* Keep switching available when browser storage is blocked. */ }
  }

  return (
    <button className="theme-switch" type="button" role="switch" aria-label="Светлая тема"
      aria-checked={light} title={light ? 'Включить тёмную тему' : 'Включить светлую тему'}
      onClick={toggle}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.9 14.2A9.2 9.2 0 0 1 9.8 3.1a9.2 9.2 0 1 0 11.1 11.1Z" />
      </svg>
    </button>
  );
}
