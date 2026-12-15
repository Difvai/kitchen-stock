import React from 'react';
import DishIcon from './DishIcon.jsx';

const symbols = {
  delivery: <>
    <path d="m4 15 18-9 19 8-18 10Z" fill="#d2c19c" />
    <path d="m4 15 19 9v17L5 32Z" fill="#b09a75" />
    <path d="m23 24 18-10-1 18-17 9Z" fill="#816e53" />
    <path d="m12 11 19 9 5-3-19-9Z" fill="#f3e5c4" />
    <path d="m31 20 5-3-.3 7-5 2.6Z" fill="#d2c09b" />
    <path d="m8 23 10 5v6L8 29Z" fill="#e2e8d8" />
    <path d="m10 26 5 2.4" stroke="#545c4d" strokeWidth="1.4" />
  </>,
  writeoff: <>
    <path d="m9 15 7-8 9-2 13 8-5 12-5-3-3 3-3-5-5 2Z" fill="#e6b29a" />
    <path d="m9 15 8 7 5-2 3 5 3-3 5 3-1 3-5-3-3 3-3-5-5 2-8-7Z" fill="#ad7964" />
    <circle cx="23" cy="11" r="2.2" fill="#634a3c" />
    <path d="m19 15 8 4" stroke="#906651" strokeWidth="1.5" />
    <path d="m6 22 7 6 5-2 3 5 3-3 6 3-5 10-19-9Z" fill="#ce957e" />
    <path d="m8 32 16 8m-11-9 6 3" stroke="#9e6754" strokeWidth="1.5" />
  </>,
  cook: <>
    <path d="M18 10c-3-4 3-4 1-8m6 8c-2-3 3-4 2-7" fill="none" stroke="#c5c6ad" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M9 22 3 20v4l7 3m24-6 7-3v4l-7 3" fill="#9fa79b" />
    <path d="M8 19h27l-1 12c-1 8-23 10-25 1Z" fill="#879789" />
    <path d="M27 21h8l-1 10q-.6 4-7 6Z" fill="#607367" />
    <ellipse cx="21.5" cy="19" rx="15" ry="5.6" fill="#d5dacb" />
    <path d="M8 18c4-8 21-10 26 0-7 5-20 5-26 0Z" fill="#b1bdae" />
    <path d="M18 13v-2q3-2 6 0v2q-3 2-6 0Z" fill="#555f56" />
    <path d="m12 25 .6 5" stroke="#b8c5b5" strokeWidth="2" strokeLinecap="round" />
  </>
};

export default function OperationIcon({ type, illustrationKey }) {
  if (type === 'cook' && illustrationKey) {
    return <span className="operation-icon"><DishIcon iconKey={illustrationKey} /></span>;
  }
  return <svg className="operation-icon" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">{symbols[type]}</svg>;
}
