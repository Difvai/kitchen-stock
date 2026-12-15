import React, { useRef, useState } from 'react';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import './warehouse-forms.css';

export default function CookForm({ dishId, available, save, onRefresh, portions, setPortions, blocked, label }) {
  const { employeeId, status } = useCurrentEmployee();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const canCook = Boolean(employeeId) && available > 0 && !blocked;
  const employeeHint = status === 'failed'
    ? 'Не удалось загрузить сотрудников.'
    : 'Выберите сотрудника в шапке.';

  async function submit(event) {
    event.preventDefault();
    if (!canCook || inFlight.current) return;

    inFlight.current = true;
    setSaving(true);
    setMessage(null);

    try {
      const operation = await save('cook', {
        dishId,
        portions: Number(portions),
        employeeId
      });
      setPortions('1');
      setMessage({ text: `✓ Приготовлено порций: ${operation.portions}` });
      onRefresh();
    } catch (error) {
      setMessage({ text: error.message, error: true });
      if (error.status === 409) onRefresh();
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="recipe-cook" onSubmit={submit}>
      {!employeeId && <p className="warehouse-hint">{employeeHint}</p>}
      <div className="recipe-step">
        <button type="button" aria-label="Уменьшить количество порций"
          disabled={!available || saving || Number(portions) <= 1}
          onClick={() => setPortions(String(Math.max(1, Number(portions) - 1)))}>−</button>
        <input aria-label="Количество порций" type="number" min="1" max={available} step="1" required
          value={portions} disabled={!available || saving}
          onChange={event => setPortions(event.target.value)} />
        <button type="button" aria-label="Увеличить количество порций"
          disabled={!available || saving || Number(portions) >= available}
          onClick={() => setPortions(String(Math.min(available, Number(portions) + 1)))}>+</button>
      </div>
      <button type="submit" className="action-link" disabled={!canCook || saving}>
        {saving ? 'Готовим…' : label}
      </button>
      {message && (
        <p role={message.error ? 'alert' : 'status'}
          className={message.error ? 'warehouse-error' : 'warehouse-success'}>
          {message.text}
        </p>
      )}
    </form>
  );
}
