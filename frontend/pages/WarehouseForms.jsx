import React from 'react';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import WarehouseForm, { WarehouseField } from '../components/WarehouseForm.jsx';
import { calendarDate, quantity, unitLabel } from '../format.js';
import { batchStatus, isCalendarDate, isPositiveInteger, unitNames } from '../warehouseInput.js';
import './workspace.css';
import './warehouse-forms.css';

function FormPage({ model, title, children }) {
  const { data, failed, retry } = model;
  return (
    <div className="workspace-page">
      <PageHeading title={title} action={
        <a className="text-link warehouse-stock-link" href="#/stock">На склад<Icon name="arrow" size={14} /></a>
      } />
      {failed ? (
        <div className="load-error">
          <p role="alert">Не удалось загрузить данные склада.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      ) : !data ? <p role="status">Загружаем данные склада…</p> : (
        <div className="workspace-surface warehouse-surface">{children(data)}</div>
      )}
    </div>
  );
}

function validateProduct({ name, unit }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Введите название продукта.';
  if (!Object.hasOwn(unitNames, unit)) errors.unit = 'Выберите единицу измерения.';
  return errors;
}

function numberOfUnits(value) {
  return isPositiveInteger(Number(value));
}

export function NewProduct({ model, title }) {
  return (
    <FormPage model={model} title={title}>
      {() => (
        <WarehouseForm initialValues={{ name: '', unit: '' }} validate={validateProduct}
          save={values => model.save('createProduct', { name: values.name.trim(), unit: values.unit })}
          submitLabel="Добавить продукт" pendingLabel="Добавляем продукт…"
          success={product => (
            <>
              <p>Продукт «{product.name}» добавлен.</p>
              <a className="text-link" href={'#/deliveries?product=' + product.id}>
                Оформить поставку<Icon name="arrow" size={14} />
              </a>
            </>
          )}>
          {(_values, field) => (
            <>
              <WarehouseField field={field('name')} label="Название">
                <input type="text" />
              </WarehouseField>
              <WarehouseField field={field('unit')} label="Единица измерения"
                hint="В этой единице будут учитываться поставки и списания продукта.">
                <select>
                  <option value="">Выберите единицу</option>
                  {Object.entries(unitNames).map(([unit, label]) => <option key={unit} value={unit}>{label}</option>)}
                </select>
              </WarehouseField>
            </>
          )}
        </WarehouseForm>
      )}
    </FormPage>
  );
}

function DeliveryForm({ model, data, productId }) {
  const products = [...data.products].sort((a, b) => a.name.localeCompare(b.name, 'ru') || a.id - b.id);

  function validate(values) {
    const errors = {};
    if (!products.some(product => product.id === Number(values.productId))) errors.productId = 'Выберите продукт.';
    if (!numberOfUnits(values.quantity)) errors.quantity = 'Введите целое количество больше нуля.';
    if (!isCalendarDate(values.receivedDate)) errors.receivedDate = 'Укажите дату поступления.';
    if (!isCalendarDate(values.expiryDate)) errors.expiryDate = 'Укажите срок годности.';
    else if (!errors.receivedDate && values.expiryDate < values.receivedDate) {
      errors.expiryDate = 'Срок годности должен совпадать с датой поступления или быть позже.';
    }
    return errors;
  }

  return (
    <WarehouseForm initialValues={{
      productId: products.some(product => product.id === productId) ? String(productId) : '',
      quantity: '',
      receivedDate: data.snapshotDate,
      expiryDate: ''
    }} validate={validate}
      save={values => model.save('createDelivery', {
        ...values, productId: Number(values.productId), quantity: Number(values.quantity)
      })}
      complete={values => ({ ...values, quantity: '', expiryDate: '' })}
      submitLabel="Зарегистрировать поставку" pendingLabel="Регистрируем поставку…"
      empty={products.length === 0 && (
        <div className="warehouse-empty">
          <p>Чтобы зарегистрировать поставку, добавьте продукт.</p>
          <a className="action-link" href="#/stock/new">Добавить продукт</a>
        </div>
      )}
      success={batch => (
        <p>Поставка зарегистрирована. Добавлена партия <span className="identifier">№ {batch.id}</span>.</p>
      )}>
      {(values, field) => {
        const product = products.find(row => row.id === Number(values.productId));
        return (
          <>
            <div className="warehouse-product">
              <WarehouseField field={field('productId')} label="Продукт">
                <select>
                  <option value="">Выберите продукт</option>
                  {products.map(row => (
                    <option key={row.id} value={row.id}>{row.name} ({unitLabel(row.unit)})</option>
                  ))}
                </select>
              </WarehouseField>
              <a className="text-link" href="#/stock/new"><Icon name="plus" size={14} />Добавить продукт</a>
            </div>
            <div className="warehouse-amount">
              <WarehouseField field={field('quantity')} label={product ? 'Количество, ' + unitLabel(product.unit) : 'Количество'}>
                <input className="data-value" type="number" inputMode="numeric" min="1" step="1" />
              </WarehouseField>
            </div>
            <div className="warehouse-dates">
              <WarehouseField field={field('receivedDate')} label="Дата поступления">
                <input className="data-value" type="date" />
              </WarehouseField>
              <WarehouseField field={field('expiryDate')} label="Годна до">
                <input className="data-value" type="date" min={values.receivedDate || undefined} />
              </WarehouseField>
            </div>
          </>
        );
      }}
    </WarehouseForm>
  );
}

export function Deliveries({ model, title, productId }) {
  return (
    <FormPage model={model} title={title}>
      {data => <DeliveryForm model={model} data={data} productId={productId} />}
    </FormPage>
  );
}

function WriteoffForm({ model, data }) {
  const products = new Map(data.products.map(product => [product.id, product]));
  const batches = data.batches.filter(batch => batch.quantityRemaining > 0 && products.has(batch.productId));
  batches.sort((a, b) => products.get(a.productId).name.localeCompare(products.get(b.productId).name, 'ru')
    || a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);

  function validate(values) {
    const errors = {};
    const batch = batches.find(row => row.id === Number(values.batchId));
    if (!batch) errors.batchId = 'Выберите партию.';
    if (!numberOfUnits(values.quantity)) errors.quantity = 'Введите целое количество больше нуля.';
    else if (batch && Number(values.quantity) > batch.quantityRemaining) {
      errors.quantity = 'Можно списать не больше ' + quantity(batch.quantityRemaining, products.get(batch.productId).unit) + '.';
    }
    if (!values.reason.trim()) errors.reason = 'Укажите причину списания.';
    return errors;
  }

  return (
    <WarehouseForm initialValues={{ batchId: '', quantity: '', reason: '' }} validate={validate}
      save={values => model.save('createWriteoff', {
        batchId: Number(values.batchId), quantity: Number(values.quantity), reason: values.reason.trim()
      })}
      submitLabel="Списать из партии" pendingLabel="Списываем из партии…"
      empty={batches.length === 0 && (
        <div className="warehouse-empty">
          <p>Партий с остатком пока нет.</p>
          <a className="action-link" href="#/deliveries">Новая поставка</a>
        </div>
      )}
      success={operation => {
        const [movement] = operation.movements;
        return (
          <p>Списано <strong className="data-value">{quantity(-movement.quantityChange, products.get(movement.productId).unit)}</strong>{' '}
            из партии <span className="identifier">№ {movement.batchId}</span>.</p>
        );
      }}>
      {(values, field) => {
        const batch = batches.find(row => row.id === Number(values.batchId));
        const unit = products.get(batch?.productId)?.unit;
        return (
          <>
            <WarehouseField field={field('batchId')} label="Партия" hint={batch && (
              <span className="warehouse-batch" data-status={batch.status}>
                <strong>{batchStatus[batch.status]}</strong>
                <span>Годна до <time dateTime={batch.expiryDate}>{calendarDate(batch.expiryDate)}</time></span>
                <span>Остаток <b className="data-value">{quantity(batch.quantityRemaining, unit)}</b></span>
              </span>
            )}>
              <select>
                <option value="">Выберите партию</option>
                {batches.map(row => (
                  <option key={row.id} value={row.id}>{products.get(row.productId).name} · № {row.id}</option>
                ))}
              </select>
            </WarehouseField>
            <div className="warehouse-amount">
              <WarehouseField field={field('quantity')} label={unit ? 'Количество, ' + unitLabel(unit) : 'Количество'}>
                <input className="data-value" type="number" inputMode="numeric" min="1" step="1" max={batch?.quantityRemaining} />
              </WarehouseField>
            </div>
            <WarehouseField field={field('reason')} label="Причина списания">
              <textarea rows="2" />
            </WarehouseField>
          </>
        );
      }}
    </WarehouseForm>
  );
}

export function Writeoffs({ model, title }) {
  return (
    <FormPage model={model} title={title}>
      {data => <WriteoffForm model={model} data={data} />}
    </FormPage>
  );
}
