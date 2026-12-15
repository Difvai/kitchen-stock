import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { sendJson } from '../http.js';
import { DishPreview } from '../components/DishIcon.jsx';
import Icon from '../components/Icon.jsx';
import { unitLabel } from '../format.js';
import DishError from './DishError.jsx';
import DishExitGuard from './DishExitGuard.jsx';
import { hasRecipeChanges, recipeErrors } from '../dishValidation.js';
import './warehouse-forms.css';

export default function DishForm({ dish, products, saving, setSaving, onSaved, onCancel, leaveGuard }) {
  const [name, setName] = useState(dish.name ?? '');
  const [illustrationKey, setIllustrationKey] = useState(dish.illustrationKey ?? null);
  const [description, setDescription] = useState(dish.description ?? '');
  const [ingredients, setIngredients] = useState(() =>
    (dish.ingredients ?? []).map((item, index) => ({ ...item, key: index }))
  );
  const nextKey = useRef(ingredients.length);
  const id = useId();
  const [error, setError] = useState(null);
  const [checked, setChecked] = useState(null);
  const errors = recipeErrors(name, ingredients);
  const dirty = hasRecipeChanges(dish, { name, description, illustrationKey, ingredients });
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
        illustrationKey,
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
      {(dirty || saving) && (
        <DishExitGuard guard={leaveGuard} saving={saving} isNew={!dish.id} />
      )}
      <DishPreview name={name} iconKey={illustrationKey} onChange={setIllustrationKey} disabled={saving} />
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
