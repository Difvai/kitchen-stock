import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { sendJson } from '../http.js';
import Icon from '../components/Icon.jsx';
import { unitLabel } from '../format.js';
import DishError from './DishError.jsx';
import { recipeErrors } from '../dishValidation.js';
import './warehouse-forms.css';

export default function DishForm({ dish, products, saving, setSaving, onSaved, onCancel }) {
  const [name, setName] = useState(dish.name ?? '');
  const [description, setDescription] = useState(dish.description ?? '');
  const [ingredients, setIngredients] = useState(() =>
    (dish.ingredients ?? []).map((item, index) => ({ ...item, key: index }))
  );
  const nextKey = useRef(ingredients.length);
  const id = useId();
  const [error, setError] = useState(null);
  const [checked, setChecked] = useState(null);
  const errors = recipeErrors(name, ingredients);
  const title = useRef(null);

  useLayoutEffect(() => {
    title.current.focus({ preventScroll: true });
  }, []);

  function field(key) {
    const invalid = Boolean(checked?.has(key) && errors[key]);
    return {
      name: key,
      'aria-invalid': invalid,
      'aria-describedby': invalid ? id + key : undefined
    };
  }

  function feedback(key) {
    return checked?.has(key) && <DishError id={id + key}>{errors[key]}</DishError>;
  }

  function addIngredient() {
    const key = nextKey.current++;
    setIngredients(rows => [...rows, { key, productId: '', quantityPerPortion: 1 }]);
  }

  function updateIngredient(key, field, value) {
    setIngredients(rows => rows.map(row =>
      row.key === key ? { ...row, [field]: value } : row
    ));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    setError(null);
    const invalid = Object.keys(errors);
    if (invalid.length) {
      setChecked(new Set(invalid));
      const first = event.currentTarget.elements.namedItem(invalid[0]);
      requestAnimationFrame(() => first?.focus());
      return;
    }
    setSaving(true);
    try {
      const values = {
        name,
        description,
        ingredients: ingredients.map(({ productId, quantityPerPortion }) => ({
          productId: Number(productId),
          quantityPerPortion: Number(quantityPerPortion)
        }))
      };

      const saved = dish.id
        ? await sendJson(`dishes/${dish.id}`, 'PATCH', values)
        : await sendJson('dishes', 'POST', values);
      onSaved(saved);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <aside className="dish-preview">
        <svg viewBox="0 0 160 110" width="154" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M10 80h140l-8 7H18zM20 75a60 54 0 0 1 120 0zM30 65q8-30 39-36M72 20v-6a8 7 0 0 1 16 0v6M31 94h98M51 100h58" />
        </svg>
        <h2>{name.trim() || 'Новое блюдо'}</h2>
      </aside>
      <section className="dish-detail delivery-pane">
        <h2 id="recipe-title" ref={title} tabIndex={-1}>
          {dish.id ? 'Редактировать блюдо' : 'Новое блюдо'}
        </h2>
        <form className="warehouse-form" noValidate onSubmit={submit} onChange={() => setError(null)}>
          <fieldset className="warehouse-fields" disabled={saving}>
            <div className="warehouse-field">
              <label htmlFor={id + '-name'}>Название</label>
              <span className="warehouse-control">
                <Icon name="tag" size={20} />
                <input id={id + '-name'} {...field('name')} required value={name} onChange={event => setName(event.target.value)} />
              </span>
              {feedback('name')}
            </div>
            <label className="warehouse-field">
              Описание
              <textarea rows={2} value={description} onChange={event => setDescription(event.target.value)} />
            </label>
            <strong>Ингредиенты на одну порцию</strong>
            {ingredients.map((row, index) => {
              const selected = products.find(product => product.id === Number(row.productId));
              const productField = field('product-' + row.key);
              const quantityField = field('quantity-' + row.key);
              return (
                <div className="recipe-row" key={row.key}>
                  <div className="warehouse-field">
                    <span className="warehouse-control">
                      <Icon name="box" size={20} />
                      <select {...productField} aria-label={'Продукт ' + (index + 1)} required value={row.productId}
                        onChange={event => updateIngredient(row.key, 'productId', event.target.value)}>
                        <option value="">Выберите продукт</option>
                        {products.map(product => (
                          <option key={product.id} value={product.id} disabled={ingredients.some(other => other !== row && Number(other.productId) === product.id)}>{product.name}</option>
                        ))}
                      </select>
                      <span className="warehouse-chevron"><Icon name="chevron" /></span>
                    </span>
                    {feedback(productField.name)}
                  </div>
                  <div className="warehouse-field">
                    <span className="warehouse-control">
                      <input {...quantityField} aria-label={'Количество на порцию ' + (unitLabel(selected?.unit) ?? '')}
                        type="number" min="1" step="1" required value={row.quantityPerPortion}
                        onChange={event => updateIngredient(row.key, 'quantityPerPortion', event.target.value)} />
                      <span className="recipe-unit">{unitLabel(selected?.unit)}</span>
                    </span>
                    {feedback(quantityField.name)}
                  </div>
                  <button type="button" className="recipe-secondary" aria-label={'Удалить ингредиент ' + (index + 1)}
                    onClick={() => setIngredients(rows => rows.filter(item => item.key !== row.key))}>
                    <Icon name="close" />
                  </button>
                </div>
              );
            })}
            <button type="button" className="recipe-secondary" onClick={addIngredient} disabled={ingredients.length >= products.length}>
              <Icon name="plus" /> Добавить ингредиент
            </button>
          </fieldset>
          <DishError>{error}</DishError>
          <footer>
            <button type="button" className="dish-link" disabled={saving} onClick={onCancel}>Отмена</button>
            <button type="submit" className="action-link" disabled={saving}>
              {saving ? 'Сохраняем…' : dish.id ? 'Сохранить изменения' : 'Сохранить блюдо'}
            </button>
          </footer>
        </form>
      </section>
    </>
  );
}
