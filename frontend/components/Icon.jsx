import React from 'react';

const paths = {
  receipt: 'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM8 8h8M8 12h6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  menu: 'M3 7h18M3 12h18M3 17h18',
  close: 'M5 5l14 14M19 5 5 19',
  chevron: 'm6 9 6 6 6-6',
  check: 'm5 12 4 4L19 6',
  box: 'm3 7 9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  scales: 'M12 3v18m-5 0h10M4 6h16M5 6l-4 9h8L5 6m14 0-4 9h8l-4-9M1 15q4 5 8 0m6 0q4 5 8 0',
  tag: 'M3 12 12 3h9v9l-9 9z M17.5 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  ruler: 'M2 16 16 2l6 6L8 22z M6 12l3 3m0-6 2 2m1-5 3 3',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  plus: 'M12 5v14M5 12h14',
  calendar: 'M4 6h16v15H4z M8 3v6m8-6v6M4 11h16',
  datePicker: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1m3.9 0h.1',
  clock: 'M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z'
};

export default function Icon({ name, size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
