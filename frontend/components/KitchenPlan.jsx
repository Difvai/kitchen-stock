import React, { useMemo, useState } from 'react';
import { calendarDate, counted, quantity } from '../format.js';
import { suggestions, preview, pairWith } from '../kitchenPlan.js';
import DishIcon from './DishIcon.jsx';
import Ingredient from './Ingredient.jsx';
import Icon from './Icon.jsx';
import './kitchen-plan.css';

const portions = n => counted(n, 'порция', 'порции', 'порций');
const dishLink = (dish, n) => '#/dishes?dish=' + dish.id + '&portions=' + n;

export function UsageList({ rows, products }) {
  return (
    <ul className="usage-list">
      {rows.map(row => {
        const product = products.get(row.productId);
        return (
          <li key={row.id}>
            <Ingredient name={product?.name} size={26}>
              {product?.name} <small>№ {row.id} · до {calendarDate(row.expiryDate)}</small>
            </Ingredient>
            <b className="data-value">{quantity(row.used, product?.unit)}</b>
          </li>
        );
      })}
    </ul>
  );
}

function PortionPlan({ match, batch, data, products, demo }) {
  const { dish, maximum, minimum, rate } = match;
  const [selected, setSelected] = useState(match.count);
  const count = Math.min(maximum, Math.max(minimum, selected));
  const usage = useMemo(() => preview(dish, count, data.batches, data.snapshotDate), [dish, count, data]);
  const pair = useMemo(() => usage && pairWith(data.dishes, data.batches, data.snapshotDate, dish.id, usage),
    [data, dish, usage]);
  const current = usage?.find(r => r.id === batch.id);
  if (!current) return null;
  const product = products.get(batch.productId);
  const amount = value => quantity(value, product.unit);
  const finished = usage.filter(row => row.status === 'expiring' && !row.left);
  const focus = usage.filter(row => row.productId === batch.productId);
  const combined = pair && [...finished, ...pair.finished];
  const link = dishLink(dish, count);

  return (
    <>
      <div className="prep-body">
        <div className="prep-stack">
          <div className="prep-ticket">
            <div><b>Партия № {batch.id}</b><Icon name="clock" /></div>
            <strong>{amount(batch.quantityRemaining)}</strong>
            <span>{product.name}</span>
            <div className="prep-meter" aria-hidden="true">
              <i style={{ width: current.used / batch.quantityRemaining * 100 + '%' }} />
            </div>
            <b aria-live="polite">{current.left ? 'Останется ' + amount(current.left) : 'Уйдёт вся партия'}</b>
            <div><i className="label-bars" aria-hidden="true" />до {calendarDate(batch.expiryDate)}</div>
          </div>
        </div>
        <div className="prep-options">
          <div className="prep-title">
            <DishIcon iconKey={dish.illustrationKey} />
            <div><h3>{dish.name}</h3><small>{amount(rate)} на порцию</small></div>
          </div>
          <div className="prep-count">
            Порции
            <div>
              <button type="button" aria-label="На порцию меньше" disabled={count <= minimum}
                onClick={() => setSelected(count - 1)}>−</button>
              <output aria-label="Порций в плане">{count}</output>
              <button type="button" aria-label="На порцию больше" disabled={count >= maximum}
                onClick={() => setSelected(count + 1)}>+</button>
            </div>
          </div>
          <div className="prep-lots" aria-live="polite">
            {focus.map(row => <div key={row.id} data-status={row.status}>
              Из партии № {row.id}<b>{amount(row.used)}</b>
            </div>)}
          </div>
          {!demo && <a className="action-link" href={link}>К приготовлению <Icon name="arrow" /></a>}
        </div>
      </div>
      <details className="prep-sheet">
        <summary><Icon name="receipt" size={18} />Лист приготовления<Icon name="chevron" /></summary>
        <UsageList rows={usage} products={products} />
        <small>Предварительный расход. Остатки изменятся после подтверждения.</small>
      </details>
      {pair && (
        <details className="prep-pair">
          <summary><Icon name="plus" />Ещё одно блюдо · {portions(pair.count)}<Icon name="chevron" /></summary>
          <div className="prep-title">
            <DishIcon iconKey={pair.dish.illustrationKey} />
            <div><h3>{pair.dish.name}</h3><small>Из остатка после первого блюда</small></div>
          </div>
          <UsageList rows={pair.rows} products={products} />
          <p>Оба блюда полностью израсходуют {counted(combined.length, 'партию', 'партии', 'партий')} с истекающим сроком
            {' '}({combined.map(row => '№ ' + row.id).join(', ')}).</p>
          {!demo && <a className="text-link" href={link + '&next=' + pair.dish.id + '&then=' + pair.count}>
            Готовить по очереди <Icon name="arrow" />
          </a>}
        </details>
      )}
    </>
  );
}

export default function KitchenPlan({ data, products, demo, batchId }) {
  const options = useMemo(() => suggestions(data.dishes, data.batches, data.snapshotDate), [data]);
  const [picked, pick] = useState(batchId);
  const [recipe, setRecipe] = useState(null);
  const option = options.find(o => o.batch.id === picked) ?? options[0];
  if (batchId && picked === batchId && option?.batch.id !== batchId) {
    return (
      <section className="prep" aria-label="Что приготовить сегодня">
        <h2>Что приготовить сегодня</h2>
        <p role="status">Для партии № {batchId} больше нет доступных рецептов.</p>
        <a className="text-link" href="#/overview">К обзору склада <Icon name="arrow" /></a>
      </section>
    );
  }
  if (!option) return null;
  const { batch, matches } = option;
  const match = matches.find(m => m.dish.id === recipe) ?? matches[0];
  const page = Math.floor(options.indexOf(option) / 3) * 3;
  function choose(id) {
    pick(id);
    setRecipe(null);
  }
  return (
    <section className="prep" aria-label="Что приготовить сегодня">
      <div className="prep-heading">
        <h2>Что приготовить сегодня</h2>
        {options.length > 3 && <select aria-label="Все партии с подходящими рецептами"
          value="" onChange={event => choose(Number(event.target.value))}>
          <option value="" disabled>Все · {options.length}</option>
          {options.map(({ batch: b }) => <option key={b.id} value={b.id}>
            {products.get(b.productId)?.name} · № {b.id} · до {calendarDate(b.expiryDate)}
          </option>)}
        </select>}
      </div>
      <div className="prep-tabs" role="group" aria-label="Скоро истекает срок">
        {options.slice(page, page + 3).map(({ batch: b }) => (
          <button type="button" key={b.id} aria-pressed={batch.id === b.id} onClick={() => choose(b.id)}>
            <Ingredient name={products.get(b.productId).name} size={40}>
              {products.get(b.productId).name}<small>до {calendarDate(b.expiryDate)}</small>
            </Ingredient>
          </button>
        ))}
      </div>
      {matches.length > 1 && <label className="prep-alternatives">Рецепт
        <select value={match.dish.id} onChange={e => setRecipe(Number(e.target.value))}>
          {matches.map(({ dish }) => <option key={dish.id} value={dish.id}>{dish.name}</option>)}
        </select>
      </label>}
      <PortionPlan key={batch.id + '-' + match.dish.id} match={match} batch={batch}
        data={data} products={products} demo={demo} />
    </section>
  );
}
