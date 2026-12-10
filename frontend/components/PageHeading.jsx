import React from 'react';

export default function PageHeading({ title, children, action, titleRef }) {
  return (
    <header className="page-heading">
      <div>
        <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined}>{title}</h1>
        {children}
      </div>
      {action}
    </header>
  );
}
