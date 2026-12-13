import React from 'react';

const icons = {
  overview: <>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </>,
  stock: <>
    <path d="M3 7v10l9 4 9-4V7m-18 0 9 4 9-4m-9 4v10" />
    <path className="box-lid" d="M3 7l9-4 9 4-9 4z" />
  </>,
  deliveries: <>
    <path d="M4 17H2V5h12v12H8m6-9h4l4 5v4h-2m-6 0h2m1-4h5" />
    <circle cx="6" cy="17" r="2" /><circle cx="18" cy="17" r="2" />
  </>,
  writeoffs: <>
    <circle cx="12" cy="12" r="9" /><path d="M8 12h8" />
  </>,
  dishes: <>
    <path d="M2 19h20" /><path className="dish-lid" d="M3 16a9 9 0 0 1 18 0zM12 7V4m-1 0h2" />
  </>,
  history: <>
    <path d="M3 4v5h5M3.5 9A9 9 0 1 1 4 16" />
    <path className="hands" d="M12 7v5l3 2" />
  </>,
  employees: <>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1" />
    <path className="colleague" d="M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1" />
  </>
};

export default function SectionIcon({ id }) {
  return (
    <svg className={'section-icon nav-' + id} width="19" height="19" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[id]}
    </svg>
  );
}
