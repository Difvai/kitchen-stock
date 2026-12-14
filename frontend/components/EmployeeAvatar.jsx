import React, { useState } from 'react';
import './employee-avatar.css';

const files = import.meta.glob('../assets/avatars/avatar-*.{avif,jpg,jpeg,png,webp}', {
  eager: true, import: 'default', query: '?url&no-inline'
});
const portraits = new Map(Object.entries(files).sort().flatMap(([path, url]) => {
  const key = path.match(/\/(avatar-[a-z0-9-]+)\.[^.]+$/)?.[1];
  return key ? [[key, url]] : [];
}));
export const avatarKeys = [...portraits.keys()];

export default function EmployeeAvatar({ name = '', avatarKey }) {
  const [failed, setFailed] = useState(null);
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map(word => [...word][0]).join('').toLocaleUpperCase('ru');
  const tone = (initials.codePointAt(0) ?? 0) % 3;
  const url = portraits.get(avatarKey);

  return (
    <span className="employee-avatar" data-tone={tone} aria-hidden="true">
      {url && url !== failed ? <img src={url} alt="" onError={() => setFailed(url)} /> : initials || '–'}
    </span>
  );
}
