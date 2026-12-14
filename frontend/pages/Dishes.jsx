import React, { useEffect, useState } from 'react';
import PageHeading from '../components/PageHeading.jsx';
import { quantity } from '../format.js';
import { readJson, readList } from '../http.js';
import './workspace.css';
import DishForm from './DishForm.jsx';
import CookForm from './CookForm.jsx';

export default function Dishes({ model }) {
    const [attempt, setAttempt] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const [dishes, products] = await Promise.all([
                    readList('dishes', signal),
                    readList('products', signal)
                ]);

                const availability = await Promise.all(
                    dishes.filter(dish => dish.ingredients.length > 0).map(async dish => {
                        try {
                            const result = await readJson(`dishes/${dish.id}/availability`, signal);
                            return [dish.id, result];
                        } catch (error) {
                            return [dish.id, { error: error.message }];
                        }
                    })
                );

                if (!signal.aborted) {
                    setData({
                        dishes,
                        productsById: new Map(products.map(product => [product.id, product])),
                        availabilityByDish: new Map(availability)
                    });
                }
            } catch (error) {
                if (!signal.aborted) setError(error);
            }
        }

        load();

        return () => controller.abort();
    }, [attempt]);

    function retry() {
        setError(null);
        setAttempt(value => value + 1);
    }

    return (
        <div className="workspace-page">
            <PageHeading title="Блюда" action={data && (
                <button type="button" className="action-link" onClick={() => setEditing({})}>
                    Добавить блюдо
                </button>
            )} />
            {data && editing && (
                <DishForm
                    key={editing.id ?? 'new'}
                    dish={editing}
                    products={[...data.productsById.values()]}
                    onCancel={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        retry();
                    }}
                />
            )}
            {error ? (
                <div className="workspace-surface">
                    <p role="alert">{error.message}</p>
                    <button type="button" className="action-link" onClick={retry}>Повторить</button>
                </div>
            ) : !data ? (
                <p role="status">Загружаем блюда…</p>
            ) : data.dishes.length === 0 ? (
                <p>Пока нет блюд.</p>
            ) : (
                <section className="workspace-surface" aria-label="Рецептуры">
                    {data.dishes.map(dish => (
                        <article key={dish.id}>
                            <h2>{dish.name}</h2>
                            <button type="button" className="action-link" onClick={() => setEditing(dish)}>
                                Редактировать
                            </button>
                            {dish.ingredients.length > 0 && (
                                data.availabilityByDish.get(dish.id)?.error ? (
                                    <p role="status">Не удалось загрузить доступность.</p>
                                ) : (
                                    <p>Доступно порций: <strong>{data.availabilityByDish.get(dish.id)?.portions}</strong></p>
                                )
                            )}
                            {dish.description && <p>{dish.description}</p>}
                            {dish.ingredients.length === 0 ? <p>Рецептура пока пуста.</p> : (
                                <ul aria-label="Ингредиенты на порцию">
                                    {dish.ingredients.map(ingredient => {
                                        const product = data.productsById.get(ingredient.productId);
                                        return (
                                            <li key={ingredient.productId}>
                                                {product?.name ?? `Продукт № ${ingredient.productId}`}
                                                {' — '}
                                                {quantity(ingredient.quantityPerPortion, product?.unit)}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            {!model.demo && Number.isInteger(data.availabilityByDish.get(dish.id)?.portions) && (
                                <CookForm
                                    dishId={dish.id}
                                    available={data.availabilityByDish.get(dish.id).portions}
                                    save={model.save}
                                    onRefresh={retry}
                                />
                            )}
                        </article>
                    ))}
                </section>
            )}
        </div>
    );
}