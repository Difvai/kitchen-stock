import React from 'react';

const paths = {
  menu: 'M3 7h18M3 12h18M3 17h18',
  close: 'M5 5l14 14M19 5 5 19',
  chevron: 'm6 9 6 6 6-6',
  box: 'm3 7 9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  plus: 'M12 5v14M5 12h14',
  calendar: 'M4 6h16v15H4z M8 3v6m8-6v6M4 11h16',
  delivery: 'M4 13v6h16v-6 M12 3v11m-4-4 4 4 4-4',
  writeoff: 'M4 13v6h16v-6 M12 14V3m-4 4 4-4 4 4',
  cook: 'M3 17a9 9 0 1 1 18 0 M2 20h20 M11 5h2'
};

export default function Icon({ name, size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
