import React, { useState } from 'react';
import { employeeInitials } from '../employeeProfile.js';
import { employeePortraits } from '../../shared/employeePortraits.js';
import './employee-avatar.css';

const files = import.meta.glob('../assets/avatars/avatar-*.webp', {
  eager: true, import: 'default', query: '?url&no-inline'
});
const portraits = new Map(employeePortraits.map(({ avatarKey }) => [
  avatarKey, files['../assets/avatars/' + avatarKey + '.webp']
]));
export const availablePortraits = employeePortraits.filter(person => portraits.get(person.avatarKey));

export default function EmployeeAvatar({ name = '', avatarKey }) {
  const [failed, setFailed] = useState(null);
  const initials = employeeInitials(name);
  const tone = initials.codePointAt(0) % 3;
  const url = portraits.get(avatarKey);

  return (
    <span className="employee-avatar" data-tone={tone} aria-hidden="true">
      {url && url !== failed ? <img src={url} alt="" onError={() => setFailed(url)} /> : initials}
    </span>
  );
}
