import React from 'react';

export default function PageHeading({ title, children, action }) {
  return (
    <header className="page-heading">
      <div><h1>{title}</h1>{children}</div>
      {action}
    </header>
  );
}
