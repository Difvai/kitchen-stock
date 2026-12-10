import React, { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import WarehouseForm, { WarehouseField } from '../components/WarehouseForm.jsx';
import { calendarDate, quantity, unitLabel } from '../format.js';
import { batchStatus, isCalendarDate, isPositiveInteger, unitNames } from '../warehouseInput.js';
import './workspace.css';
import './warehouse-forms.css';

function FormPage({ model, title, titleRef, surfaceClass = 'workspace-surface warehouse-surface', children }) {
  const { data, failed, retry } = model;
  return (
    <div className="workspace-page">
      <PageHeading title={title} titleRef={titleRef} action={
        <a className="text-link warehouse-stock-link" href="#/stock">На склад<Icon name="arrow" size={14} /></a>
      } />
      {failed ? (
        <div className="load-error">
          <p role="alert">Не удалось загрузить данные склада.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      ) : !data ? <p role="status">Загружаем данные склада…</p> : (
        <div className={surfaceClass}>{children(data)}</div>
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

function ProductForm({ model, onCreated, onAddDelivery }) {
  async function save(values) {
    const product = await model.save('createProduct', { name: values.name.trim(), unit: values.unit });
    onCreated?.(product);
    return product;
  }

  return (
    <WarehouseForm initialValues={{ name: '', unit: '' }} validate={validateProduct} save={save}
      submitLabel="Добавить продукт" pendingLabel="Добавляем продукт…"
      secondaryAction={onAddDelivery && (pending => (
        <button className="text-link warehouse-form-switch warehouse-back-to-delivery"
          type="button" onClick={onAddDelivery} disabled={pending}>
          <Icon name="arrow" size={14} />Добавить поставку
        </button>
      ))}
      success={product => (
        <>
          <p>Продукт «{product.name}» добавлен.</p>
          {!onAddDelivery && (
            <a className="text-link" href={'#/deliveries?product=' + product.id}>
              Оформить поставку<Icon name="arrow" size={14} />
            </a>
          )}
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
  );
}

export function NewProduct({ model, title }) {
  return (
    <FormPage model={model} title={title}>
      {() => <ProductForm model={model} />}
    </FormPage>
  );
}

function DeliveryForm({ model, data, initialValues, draft, onAddProduct }) {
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
    <WarehouseForm initialValues={initialValues} draft={draft} validate={validate}
      save={values => model.save('createDelivery', {
        ...values, productId: Number(values.productId), quantity: Number(values.quantity)
      })}
      complete={values => ({ ...values, quantity: '', expiryDate: '' })}
      submitLabel="Зарегистрировать поставку" pendingLabel="Регистрируем поставку…"
      empty={products.length === 0 && (
        <div className="warehouse-empty">
          <p>Чтобы зарегистрировать поставку, добавьте продукт.</p>
          <button className="action-link warehouse-submit" type="button" onClick={onAddProduct}>
            <Icon name="plus" />Добавить продукт
          </button>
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
              <button className="text-link warehouse-form-switch" type="button" onClick={onAddProduct}>
                <Icon name="plus" size={14} />Добавить продукт
              </button>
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

function DeliveryForms({ model, data, productId, activeForm, animate, onAddProduct, onAddDelivery }) {
  const initialValues = {
    productId: data.products.some(product => product.id === productId) ? String(productId) : '',
    quantity: '',
    receivedDate: data.snapshotDate,
    expiryDate: ''
  };
  const draft = useState(initialValues);
  const [, setDraft] = draft;

  return (
    <div className="workspace-surface warehouse-surface delivery-surface" data-form={activeForm}
      data-animated={animate ? '' : undefined}>
      <div className="delivery-pane" hidden={activeForm !== 'delivery'}>
        <DeliveryForm model={model} data={data} initialValues={initialValues} draft={draft} onAddProduct={onAddProduct} />
      </div>
      <div className="delivery-pane" hidden={activeForm !== 'product'}>
        <ProductForm model={model} onAddDelivery={onAddDelivery}
          onCreated={product => setDraft(values => ({ ...values, productId: String(product.id) }))} />
      </div>
    </div>
  );
}

export function Deliveries({ model, title, productId }) {
  const [selection, setSelection] = useState(null);
  const titleRef = useRef(null);
  const activeForm = selection?.form ?? 'delivery';
  const heading = activeForm === 'product' ? 'Новый продукт' : title;

  useEffect(() => {
    if (!selection) return;
    document.title = heading + ' · KitchenStock';
    titleRef.current?.focus();
  }, [selection, heading]);

  function switchForm(form, event) {
    setSelection({ form, animate: event.detail > 0 });
  }

  return (
    <FormPage model={model} title={heading} titleRef={titleRef} surfaceClass="delivery-track">
      {data => (
        <DeliveryForms model={model} data={data} productId={productId} activeForm={activeForm}
          animate={selection?.animate}
          onAddProduct={event => switchForm('product', event)}
          onAddDelivery={event => switchForm('delivery', event)} />
      )}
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
