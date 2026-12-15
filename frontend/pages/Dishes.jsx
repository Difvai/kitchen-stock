import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Ingredient from '../components/Ingredient.jsx';
import { UsageList } from '../components/KitchenPlan.jsx';
import { preview } from '../kitchenPlan.js';
import DishIcon from '../components/DishIcon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import Icon from '../components/Icon.jsx';
import { counted, quantity, calendarDayFormatter } from '../format.js';
import { readList } from '../http.js';
import './workspace.css';
import './dishes.css';
import DishForm from './DishForm.jsx';
import DishError from './DishError.jsx';
import CookForm from './CookForm.jsx';

export default function Dishes({ model, leaveGuard, params }) {
    const [attempt, setAttempt] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);

    const [query, setQuery] = useState('');
    const requested = Number(params.get('dish'));
    const [selected, setSelected] = useState(requested);
    const [followUp, setFollowUp] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const returnToAdd = useRef(false);
    const stage = useRef(null);
    const list = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const [dishes, products, batches] = await Promise.all([
                    readList('dishes?include=availability', signal),
                    readList('products', signal),
                    readList('batches', signal).catch(error => {
                        if (error.name === 'AbortError') throw error;
                        return null;
                    })
                ]);

                if (dishes.some(dish => dish.ingredients.length && !dish.availability)) {
                    throw new Error('Не удалось проверить наличие продуктов для блюд.');
                }

                if (!signal.aborted) {
                    setData({
                        dishes, batches,
                        today: calendarDayFormatter('Europe/Moscow')(new Date()),
                        productsById: new Map(products.map(product => [product.id, product]))
                    });
                }
            } catch (error) {
                if (!signal.aborted) setError(error);
            } finally {
                if (!signal.aborted) setRefreshing(false);
            }
        }

        load();

        return () => controller.abort();
    }, [attempt]);

    function retry() {
        setRefreshing(true);
        setError(null);
        setAttempt(value => value + 1);
    }

    const matches = data?.dishes.filter(item =>
        item.name.toLowerCase().includes(query.trim().toLowerCase())
    ) ?? [];
    const dish = matches.find(item => item.id === selected) ?? matches[0];

    function afterCook(id, count) {
        const next = data.dishes.find(item => item.id === Number(params.get('next')));
        const then = Number(params.get('then'));
        setFollowUp(id === requested && count === Number(params.get('portions')) && next &&
            Number.isSafeInteger(then) && then > 0 ? { next, then } : null);
        retry();
    }

    function edit(item) {
        returnToAdd.current = !item.id;
        setEditing(item);
    }

    useLayoutEffect(() => {
        if (editing) stage.current?.querySelector('.page-heading')?.scrollIntoView({ block: 'nearest' });
    }, [editing]);

    function cancel() {
        if (leaveGuard.current) leaveGuard.current({ leave: () => close() });
        else close();
    }

    function close(saved) {
        setEditing(null);
        if (saved) {
            model.onDishSaved(saved);
            setQuery('');
            setSelected(saved.id);
            retry();
        }
        requestAnimationFrame(() => {
            const target = stage.current?.querySelector(returnToAdd.current ? '.page-heading button' : '.dish-detail header button');
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ block: 'nearest' });
        });
    }

    useEffect(() => {
        if (!editing && list.current) {
            const row = list.current.querySelector('[aria-current="true"]');
            if (row) list.current.scrollTop = row.offsetTop - list.current.clientHeight / 3;
        }
    }, [data, editing, query]);

    return (
        <div className="workspace-page dishes" ref={stage}>
            <PageHeading title="Блюда" action={data && (
                <button type="button" className="action-link dish-navigation" data-back={Boolean(editing)} disabled={saving}
                    onClick={() => editing ? cancel() : edit({})}>
                    {editing ? <><Icon name="arrow" size={19} /> К списку блюд</>
                        : <><Icon name="plus" size={19} /> Добавить блюдо</>}
                </button>
            )} />
            {followUp && (
                <a className="text-link prep-next" href={'#/dishes?dish=' + followUp.next.id + '&portions=' + followUp.then}>
                    Следующее блюдо · {followUp.next.name} · {portionsLabel(followUp.then)} <Icon name="arrow" />
                </a>
            )}
            {data && requested && !data.dishes.some(item => item.id === requested) ?
                <p role="status">Блюдо больше недоступно. Выберите другое из списка.</p> : null}
            {error && (
                <DishError>
                    {error.message}
                    <button className="dish-link" onClick={retry}>Повторить</button>
                </DishError>
            )}
            {!data && !error && <p role="status">Загружаем блюда…</p>}
            {data && (
                <div className="workspace-surface dish-stage" data-editing={Boolean(editing)}>
                    <div className="dish-glass" aria-hidden="true" />
                    {editing ? (
                        <DishForm dish={editing} products={[...data.productsById.values()]}
                            saving={saving} setSaving={setSaving} onSaved={close} onCancel={cancel} leaveGuard={leaveGuard} />
                    ) : (
                        <>
                            <aside className="dish-menu" aria-label="Список блюд">
                                <label className="dish-search">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                        <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
                                    </svg>
                                    <input type="search" aria-label="Найти блюдо" placeholder="Найти блюдо"
                                        value={query} onChange={event => setQuery(event.target.value)} />
                                </label>
                                <div className="dish-list" ref={list}>
                                    {matches.map(item => {
                                        const stock = item.availability;
                                        return (
                                            <button key={item.id} aria-current={item.id === dish.id}
                                                onClick={() => setSelected(item.id)}>
                                                <DishIcon iconKey={item.illustrationKey} />
                                                <span className="dish-label">{item.name}
                                                    <small data-warning={stock?.portions === 0}>{stockLabel(stock)}</small>
                                                </span>
                                                {item.id === dish.id && <Icon name="chevron" size={20} />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </aside>
                            {dish ? (
                                <Recipe key={dish.id} dish={dish} products={data.productsById}
                                    batches={data.batches} today={data.today} initialCount={requested === dish.id ? Number(params.get('portions')) : 1}
                                    stock={dish.availability} model={model} retry={retry} afterCook={afterCook} blocked={refreshing || Boolean(error)}
                                    edit={() => edit(dish)} />
                            ) : (
                                <div className="dish-detail">
                                    <h2>{data.dishes.length ? 'Блюдо не найдено' : 'Добавьте первое блюдо'}</h2>
                                    {query && <button className="dish-link" onClick={() => setQuery('')}>Очистить поиск</button>}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

function stockLabel(stock) {
    if (!stock) return 'Нет ингредиентов';
    return stock.portions ? portionsLabel(stock.portions) : 'Не хватает продуктов';
}

function portionsLabel(value) {
    return counted(value, 'порция', 'порции', 'порций');
}

function Recipe({ dish, stock, products, edit, model, retry, blocked, batches, today, initialCount, afterCook }) {
    const [portions, setPortions] = useState(Number.isSafeInteger(initialCount) && initialCount > 0 ? String(initialCount) : '1');
    const count = Number(portions);
    const valid = Number.isSafeInteger(count) && count > 0;
    const rows = batches && valid && count <= stock?.portions ? preview(dish, count, batches, today) : null;
    const missing = stock?.portions === 0
        ? stock.limitingProductIds.map(id => products.get(id)?.name).join(', ')
        : null;

    return (
        <article className="dish-detail">
            <header>
                <h2>{dish.name}</h2>
                <button className="dish-link" onClick={edit}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                        <path d="m4 15 13-13 5 5-13 13-6 1z M14 5l5 5" />
                    </svg>
                    Редактировать
                </button>
            </header>
            {dish.description && <p className="dish-description">{dish.description}</p>}
            {dish.ingredients.length > 0 && (
                <table>
                    <thead><tr><th>Ингредиент</th><th>На порцию</th><th>{valid && count > 1 ? 'На ' + counted(count, 'порцию', 'порции', 'порций') : 'Итого'}</th></tr></thead>
                    <tbody>{dish.ingredients.map(item => {
                        const product = products.get(item.productId);
                        return (
                            <tr key={item.productId}>
                                <td><Ingredient name={product?.name ?? ('Продукт № ' + item.productId)} /></td>
                                <td>{quantity(item.quantityPerPortion, product?.unit)}</td>
                                <td><span key={count}>{valid ? quantity(item.quantityPerPortion * count, product?.unit) : '—'}</span></td>
                            </tr>
                        );
                    })}</tbody>
                </table>
            )}
            {rows && <details className="prep-sheet dish-plan">
                <summary><Icon name="receipt" size={18} />Расход по партиям<Icon name="chevron" /></summary>
                <UsageList rows={rows} products={products} />
                <small>При подтверждении сервер проверит остатки ещё раз.</small>
            </details>}
            {!batches && <p role="status">Не удалось загрузить предварительный расход по партиям.</p>}
            {missing && stock.limitingProductIds.map(id => (
                <a className="text-link" key={id} href={'#/deliveries?product=' + id}>
                    Новая поставка · {products.get(id)?.name} <Icon name="arrow" />
                </a>
            ))}
            <div className="dish-stock" data-warning={!stock?.portions}>
                {missing ? 'Не хватает продуктов: ' + missing : stock?.portions ? 'Доступно ' + stockLabel(stock) : stockLabel(stock)}
            </div>
            {!model.demo && Number.isInteger(stock?.portions) && (
                <CookForm dishId={dish.id} available={stock.portions} save={model.save}
                    onRefresh={retry} afterCook={afterCook} portions={portions} setPortions={setPortions} blocked={blocked}
                    label={valid ? 'Приготовить ' + counted(count, 'порцию', 'порции', 'порций') : 'Приготовить'} />
            )}
        </article>
    );
}
