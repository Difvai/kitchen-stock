import React, { useLayoutEffect, useRef } from 'react';
import { animateProductArrival } from '../motion.js';
import { getBatchStatus } from '../../backend/services/batch-status.js';
import { isCalendarDate, isPositiveInteger, batchStatus } from '../warehouseInput.js';
import { calendarDate, quantity } from '../format.js';
import Ingredient from './Ingredient.jsx';
import './lot-label.css';

export default function LotLabel({ product, values, batch, today, writeoff = false }) {
  const photo = useRef(null);
  useLayoutEffect(() => {
    if (!product) return;
    let cleanup;
    const frame = requestAnimationFrame(() => { cleanup = animateProductArrival(photo.current?.querySelector('img'), product.id); });
    return () => { cancelAnimationFrame(frame); cleanup?.(); };
  }, [product?.id]);
  const expiry = writeoff ? batch?.expiryDate : values.expiryDate;
  const received = writeoff ? batch?.receivedDate : values.receivedDate;
  const valid = isCalendarDate(expiry) && isCalendarDate(received) && expiry >= received;
  const status = batch?.status ?? (valid ? getBatchStatus(expiry, today) : '');
  const amount = Number(values.quantity);
  const known = product && isPositiveInteger(amount);
  const format = n => quantity(n, product?.unit);
  const left = known && batch ? batch.quantityRemaining - amount : null;
  return (
    <div className="label-stage" data-empty={!product}>
      <section className="lot-label" data-status={status} key={batch?.id ?? product?.id ?? 'new'}
        aria-label={writeoff ? 'Предпросмотр списания' : 'Этикетка поставки'}>
        <div className="label-head">
          <span>{batch ? 'Партия № ' + batch.id : writeoff ? 'Списание' : 'Новая партия'}</span>
          <span>KitchenStock</span>
        </div>
        <div className="label-product" ref={photo}>
          <Ingredient name={product?.name} size={48}>
            {product?.name ?? (writeoff ? 'Выберите партию' : 'Выберите продукт')}
          </Ingredient>
        </div>
        <div className="label-facts">
          <span>{writeoff ? 'На складе' : 'Количество'}
            <strong>{writeoff ? batch ? format(batch.quantityRemaining) : '—' : known ? format(amount) : '—'}</strong>
          </span>
          <span>Годна до<strong>{valid ? calendarDate(expiry) : '—'}</strong></span>
        </div>
        {writeoff && <div className="label-balance" role="status">
          {left == null ? 'После списания · —' : left < 0 ? 'Недостаточно в партии' :
            left === 0 ? 'Партия закончится' : 'Останется ' + format(left)}
        </div>}
        <div className="label-bottom">
          <i className="label-bars" aria-hidden="true" />
          <span>{batchStatus[status] ?? (writeoff ? 'Остаток партии' : 'Черновик')}</span>
        </div>
      </section>
    </div>
  );
}
