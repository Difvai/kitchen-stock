import React, { useRef, useState } from 'react';
import { sendJson } from '../http.js';
import '../pages/warehouse-forms.css';

export default function DishForm({ dish, products, onSaved, onCancel }) {
  const [name, setName] = useState(dish.name ?? '');
  const [description, setDescription] = useState(dish.description ?? '');
  const [ingredients, setIngredients] = useState(() =>
    (dish.ingredients ?? []).map((item, index) => ({ ...item, key: index }))
  );
  const nextKey = useRef(ingredients.length);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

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

    setSaving(true);
    setError(null);
    try {
      const values = {
        name,
        description,
        ingredients: ingredients.map(({ productId, quantityPerPortion }) => ({
          productId: Number(productId),
          quantityPerPortion: Number(quantityPerPortion)
        }))
      };

      if (dish.id) {
        await sendJson(`dishes/${dish.id}`, 'PATCH', values);
      } else {
        await sendJson('dishes', 'POST', values);
      }
      onSaved();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="workspace-surface">
      <h2>{dish.id ? 'Редактировать блюдо' : 'Новое блюдо'}</h2>
      <form className="warehouse-form" onSubmit={submit}>
        <fieldset className="warehouse-fields" disabled={saving}>
          <label className="warehouse-field">
            Название
            <input required value={name} onChange={event => setName(event.target.value)} />
          </label>
          <label className="warehouse-field">
            Описание
            <textarea value={description} onChange={event => setDescription(event.target.value)} />
          </label>

          {ingredients.map((row, index) => (
            <fieldset key={row.key} className="warehouse-fields">
              <legend>Ингредиент {index + 1}</legend>
              <label className="warehouse-field">
                Продукт
                <select required value={row.productId}
                  onChange={event => updateIngredient(row.key, 'productId', event.target.value)}>
                  <option value="">Выберите продукт</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </label>
              <label className="warehouse-field">
                Количество на порцию
                <input type="number" min="1" step="1" required value={row.quantityPerPortion}
                  onChange={event => updateIngredient(row.key, 'quantityPerPortion', event.target.value)} />
              </label>
              <button type="button" className="action-link"
                onClick={() => setIngredients(rows => rows.filter(item => item.key !== row.key))}>
                Удалить ингредиент
              </button>
            </fieldset>
          ))}

          <button type="button" className="action-link" onClick={addIngredient} disabled={!products.length}>
            Добавить ингредиент
          </button>
        </fieldset>

        {error && <p className="warehouse-error" role="alert">{error}</p>}
        <button type="submit" className="action-link" disabled={saving}>
          {saving ? 'Сохраняем…' : 'Сохранить блюдо'}
        </button>
        <button type="button" className="action-link" disabled={saving} onClick={onCancel}>
          Отмена
        </button>
      </form>
    </section>
  );
}