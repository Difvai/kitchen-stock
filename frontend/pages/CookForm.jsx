import React, { useRef, useState } from 'react';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import './warehouse-forms.css';

export default function CookForm({ dishId, available, save, onRefresh }) {
  const { employeeId, status } = useCurrentEmployee();
  const [portions, setPortions] = useState('1');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const canCook = Boolean(employeeId) && available > 0;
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
      setMessage({ text: `Приготовлено порций: ${operation.portions}` });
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
    <form className="warehouse-form" onSubmit={submit}>
      {!employeeId && <p className="warehouse-hint">{employeeHint}</p>}
      <label className="warehouse-field">
        Количество порций
        <input type="number" min="1" max={available} step="1" required
          value={portions} disabled={!canCook || saving}
          onChange={event => setPortions(event.target.value)} />
      </label>
      <button type="submit" className="action-link" disabled={!canCook || saving}>
        {saving ? 'Готовим…' : 'Приготовить'}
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