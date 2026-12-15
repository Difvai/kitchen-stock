import React from 'react';
import { dishIcons } from '../../shared/dishIcons.js';
import Icon from './Icon.jsx';
import './dish-icon.css';

export default function DishIcon({ iconKey }) {
  const index = dishIcons.findIndex(icon => icon.key === iconKey);
  const tile = index === -1 ? dishIcons.length - 1 : index;
  const x = (tile % 4) * 100 / 3;
  // The drawings sit a little below the centre of the first three rows.
  const y = [2, 35, 68, 100][Math.floor(tile / 4)];
  return <span className="dish-icon" aria-hidden="true" style={{ maskPosition: x + '% ' + y + '%' }} />;
}

export function DishPreview({ name, iconKey, onChange, disabled }) {
  return (
    <aside className="dish-preview">
      <DishIcon iconKey={iconKey} />
      <h2>{name.trim() || 'Новое блюдо'}</h2>
      <details className="dish-icon-picker">
        <summary>
          {iconKey ? 'Сменить иконку' : 'Выбрать иконку'}
          <Icon name="chevron" />
        </summary>
        <fieldset disabled={disabled} aria-label="Иконка блюда">
          {dishIcons.map(({ key, label }) => (
            <label key={key ?? 'default'} title={label}>
              <input type="radio" name="dish-icon" aria-label={label} value={key ?? ''}
                checked={key === iconKey} onChange={() => onChange(key)} />
              <DishIcon iconKey={key} />
            </label>
          ))}
        </fieldset>
      </details>
    </aside>
  );
}
