import React from 'react';

export default function DishError({ id, children }) {
  if (!children) return null;
  return (
    <span id={id} role="alert" className={id ? 'dish-error' : 'dish-error dish-notice'}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5M12 16.5h.01" />
      </svg>
      {children}
    </span>
  );
}
