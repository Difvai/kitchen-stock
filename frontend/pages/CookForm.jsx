import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import EmployeeAvatar from '../components/EmployeeAvatar.jsx';
import { EmployeePrompt } from '../components/EmployeePicker.jsx';
import ProductPhoto from '../components/ProductPhoto.jsx';
import Icon from '../components/Icon.jsx';
import DishError from './DishError.jsx';
import { portionError } from '../dishValidation.js';
import './warehouse-forms.css';

export default function CookForm({ ingredientNames = [], dishId, available, save, onRefresh, afterCook, portions, setPortions, blocked, label }) {
  const { employee, activeEmployees, status, choose } = useCurrentEmployee();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [checked, setChecked] = useState(false);
  const inFlight = useRef(false);
  const amount = useRef(null);
  const action = useRef(null);
  const picker = useRef(null);
  const nextDish = useRef(null);
  useLayoutEffect(() => {
    if (!blocked && message?.next) {
      nextDish.current?.focus({ preventScroll: true });
      nextDish.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [message, blocked]);
  const id = useId();
  const ready = status === 'ready' && activeEmployees.length > 0;
  const open = choosing && !employee && ready && available > 0;
  const error = checked && available > 0 ? portionError(portions, available) : '';

  useLayoutEffect(() => {
    if (!open) {
      setChoosing(false);
      return;
    }
    picker.current.querySelector('button').focus({ preventScroll: true });
    picker.current.scrollIntoView({ block: 'nearest' });
  }, [open]);

  function closePicker() {
    setChoosing(false);
    action.current.focus({ preventScroll: true });
    action.current.scrollIntoView({ block: 'nearest' });
  }

  function change(value) {
    setMessage(null);
    setPortions(value);
  }

  function step(delta) {
    const next = Math.trunc(Number(portions)) + delta;
    change(String(Math.max(1, Math.min(available, next))));
  }

  async function submit(event) {
    event.preventDefault();
    if (blocked || !available || inFlight.current) return;
    setMessage(null);
    if (portionError(portions, available)) {
      setChecked(true);
      requestAnimationFrame(() => amount.current?.focus());
      return;
    }
    if (!employee) {
      setChoosing(!open);
      return;
    }

    inFlight.current = true;
    setSaving(true);
    setChecked(false);
    try {
      const operation = await save('cook', {
        dishId,
        portions: Number(portions),
        employeeId: employee.id
      });
      setPortions('1');
      const next = afterCook(dishId, operation.portions);
      setMessage({ text: `Приготовлено порций: ${operation.portions}`, next });
    } catch (failure) {
      setMessage({ text: failure.message, error: true });
      if (failure.status === 409) onRefresh();
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="recipe-cook" noValidate onSubmit={submit}>
      {available > 0 && (!ready ? <EmployeePrompt /> : (
        <>
          <div className="recipe-step">
            <button type="button" aria-label="Уменьшить количество порций"
              disabled={saving || Number(portions) <= 1} onClick={() => step(-1)}>−</button>
            <input ref={amount} aria-label="Количество порций" type="number" min="1" max={available} step="1" required
              aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}
              value={portions} disabled={saving} onChange={event => change(event.target.value)} />
            <button type="button" aria-label="Увеличить количество порций"
              disabled={saving || Number(portions) >= available} onClick={() => step(1)}>+</button>
          </div>
          <button type="submit" className="action-link" ref={action} disabled={blocked || saving}
            aria-expanded={employee ? undefined : open} aria-controls={open ? id : undefined}>
            {employee && <EmployeeAvatar name={employee.name} avatarKey={employee.avatarKey} />}
            {saving ? 'Готовим…' : label}
            {!employee && <Icon name="chevron" size={18} />}
          </button>
          <DishError id={id + '-error'}>{error}</DishError>
          {open && (
            <section className="dish-team" id={id} ref={picker} aria-labelledby={id + '-title'}
              onKeyDown={event => { if (event.key === 'Escape') closePicker(); }}>
              <h3 id={id + '-title'}>Кто готовит?</h3>
              <p>Выберите сотрудника, затем подтвердите приготовление.</p>
              <div>
                {activeEmployees.map(person => (
                  <button type="button" key={person.id} onClick={() => {
                    choose(person.id);
                    closePicker();
                  }}>
                    <EmployeeAvatar name={person.name} avatarKey={person.avatarKey} />
                    <span>{person.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      ))}
      {message && (message.error ? <DishError>{message.text}</DishError> : (
        <div className="cook-confirmation">
          {ingredientNames.length > 0 && <div className="cook-motion" aria-hidden="true">
            {ingredientNames.slice(0, 4).map((name, index) => <span key={index} style={{ '--ingredient-order': index }}>
              <ProductPhoto name={name} size={24}><Icon name="box" size={16}/></ProductPhoto>
            </span>)}
            <Icon name="check" size={24}/>
          </div>}
          <p role="status" className="warehouse-success">{message.text}</p>
        </div>
      ))}
      {message?.next && (
        <a ref={nextDish} className="text-link prep-next" href={message.next.href}>
          {message.next.label} <Icon name="arrow" />
        </a>
      )}
    </form>
  );
}
