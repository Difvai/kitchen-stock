import { DeliveryMotion, WriteoffMotion } from '../components/PhysicalMotion.jsx';
import { motionAllowed } from '../motion.js';
import LotLabel from '../components/LotLabel.jsx';
import LoadFailure from '../components/LoadFailure.jsx';
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import WarehouseForm, { WarehouseDemoNote, WarehouseField } from '../components/WarehouseForm.jsx';
import { EmployeePrompt } from '../components/EmployeePicker.jsx';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import { calendarDate, quantity, unitLabel } from '../format.js';
import { batchStatus, isCalendarDate, isPositiveInteger, unitNames } from '../warehouseInput.js';
import './workspace.css';
import './warehouse-forms.css';
import './delivery-workspace.css';

function showForm(element) {
  element?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function FormPage({ model, title, surfaceClass = 'workspace-surface warehouse-surface', children }) {
  const { data, loadError, retrying, retry } = model;
  return (
    <div className="workspace-page">
      <PageHeading title={title} action={
        <a className="text-link warehouse-stock-link" href="#/stock">На склад<Icon name="arrow" size={14} /></a>
      } />
      {loadError ? (
        <LoadFailure error={loadError} retrying={retrying} message="Не удалось загрузить данные склада." retry={retry} />
      ) : !data ? <p role="status">Загружаем данные склада…</p> : (
        <div className="warehouse-form-entry" ref={model.refreshFailed ? null : showForm}>
          <div className={surfaceClass}>{children(data)}</div>
        </div>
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

function ProductForm({ model, onCreated, onPendingChange }) {
  async function save(values) {
    const product = await model.save('createProduct', { name: values.name.trim(), unit: values.unit });
    onCreated(product);
    return product;
  }

  return (
    <WarehouseForm initialValues={{ name: '', unit: '' }} validate={validateProduct} save={save}
      submitLabel="Добавить продукт" pendingLabel="Добавляем продукт…"
      blocked={!model.canSave} showDemoNote={false} onPendingChange={onPendingChange}
      success={product => <p>Продукт «{product.name}» добавлен.</p>}>
      {(_values, field) => (
        <>
          <WarehouseField field={field('name')} label="Название" icon="tag">
            <input type="text" />
          </WarehouseField>
          <WarehouseField field={field('unit')} label="Единица измерения" icon="ruler"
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

function DeliveryForm({ model, data, initialValues, draft, onPendingChange }) {
  const { employeeId } = useCurrentEmployee();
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
        ...values, productId: Number(values.productId), quantity: Number(values.quantity), employeeId
      })}
      complete={values => ({ ...values, quantity: '', expiryDate: '' })}
      submitLabel="Зарегистрировать поставку" pendingLabel="Регистрируем поставку…"
      blocked={!model.canSave || employeeId == null} showDemoNote={false} onPendingChange={onPendingChange}
      notice={products.length > 0 && <EmployeePrompt />}
      empty={products.length === 0 && <p>Чтобы зарегистрировать поставку, добавьте продукт.</p>}
      success={batch => (
        <React.Fragment key={batch.id}>
          <DeliveryMotion label={'Партия № ' + batch.id}/>
          <p>Поставка зарегистрирована. Добавлена партия <span className="identifier">№ {batch.id}</span>.</p>
        </React.Fragment>
      )}>
      {(values, field) => {
        const product = products.find(row => row.id === Number(values.productId));
        return (
          <>
            <WarehouseField field={field('productId')} label="Продукт" icon="box">
              <select>
                <option value="">Выберите продукт</option>
                {products.map(row => (
                  <option key={row.id} value={row.id}>{row.name} ({unitLabel(row.unit)})</option>
                ))}
              </select>
            </WarehouseField>
            <div className="warehouse-amount">
              <WarehouseField field={field('quantity')} icon="scales" label={product ? 'Количество, ' + unitLabel(product.unit) : 'Количество'}>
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
            <LotLabel product={product} values={values} today={data.snapshotDate} />
          </>
        );
      }}
    </WarehouseForm>
  );
}

function DeliveryForms({ model, data, productId, startWithProduct, animateProductEntry = false }) {
  const initialValues = {
    productId: data.products.some(product => product.id === productId) ? String(productId) : '',
    quantity: '',
    receivedDate: data.snapshotDate,
    expiryDate: ''
  };
  const draft = useState(initialValues);
  const [, setDraft] = draft;
  const [selection, setSelection] = useState(() => startWithProduct
    ? { form: 'product', animate: animateProductEntry, opening: true }
    : null);
  const [completedSwitch, setCompletedSwitch] = useState(null);
  const [pending, setPending] = useState(false);
  const activeForm = selection?.form ?? 'delivery';
  const addingProduct = activeForm === 'product';
  const sliding = selection?.animate && selection !== completedSwitch;
  const id = useId();
  const formsRef = useRef(null);
  const glassRef = useRef(null);
  const deliveryHeading = useRef(null);
  const productHeading = useRef(null);

  useEffect(() => {
    if (!selection || selection.animate || selection.opening) return;
    (addingProduct ? productHeading : deliveryHeading).current?.focus();
  }, [selection, addingProduct]);

  useLayoutEffect(() => {
    if (!selection?.animate) return;
    const slide = formsRef.current?.getAnimations?.().find(animation => animation.transitionProperty === 'transform');
    const transition = slide ?? (selection.opening
      ? glassRef.current?.getAnimations?.().find(animation => animation.transitionProperty === 'clip-path')
      : undefined);
    if (!transition) {
      setCompletedSwitch(selection);
      return;
    }

    let current = true;
    function finish() {
      if (current) setCompletedSwitch(selection);
    }

    transition.finished.then(finish, finish);
    return () => { current = false; };
  }, [selection]);

  function switchForm(event) {
    const animate = event.detail > 0 && motionAllowed();
    setSelection(previous => ({
      form: previous?.form === 'product' ? 'delivery' : 'product',
      animate
    }));
  }

  return (
    <>
      <div className="delivery-stage" data-form={activeForm}
        data-animated={selection?.animate ? '' : undefined} data-sliding={sliding ? '' : undefined}
        data-entering={sliding && selection.opening ? '' : undefined}>
        <div className="delivery-glass" aria-hidden="true">
          <div className="delivery-glass-start"><div className="delivery-glass-end" ref={glassRef} /></div>
        </div>

        <div className="delivery-switch">
          <button className="delivery-switch-button" type="button" onClick={switchForm} disabled={pending}
            aria-label={addingProduct ? 'Добавить поставку' : 'Добавить продукт'}
            aria-controls={id + (addingProduct ? '-delivery' : '-product')}
            aria-describedby={id + (addingProduct ? '-return-note' : '-product-note')}>
            <span className="delivery-switch-label" aria-hidden="true">
              <span data-for="delivery">Добавить продукт</span>
              <span data-for="product">Добавить поставку</span>
            </span>
            <Icon name="arrow" size={18} />
          </button>
          <p className="delivery-switch-note">
            <span data-for="delivery" id={id + '-product-note'} aria-hidden={addingProduct}>
              Новый продукт будет выбран в этой поставке.
            </span>
            <span data-for="product" id={id + '-return-note'} aria-hidden={!addingProduct}>
              Количество и даты останутся в черновике.
            </span>
          </p>
          <LotLabel product={data.products.find(row => row.id === Number(draft[0].productId))}
            values={draft[0]} today={data.snapshotDate} />
        </div>

        <div className="delivery-forms" ref={formsRef}>
          <section className="delivery-pane" id={id + '-delivery'} aria-labelledby={id + '-delivery-title'}
            inert={addingProduct} aria-hidden={addingProduct || undefined}>
            <h2 id={id + '-delivery-title'} ref={deliveryHeading} tabIndex={-1}>Новая поставка</h2>
            <DeliveryForm model={model} data={data} initialValues={initialValues} draft={draft}
              onPendingChange={setPending} />
          </section>
          <section className="delivery-pane" id={id + '-product'} aria-labelledby={id + '-product-title'}
            inert={!addingProduct} aria-hidden={!addingProduct || undefined}>
            <h2 id={id + '-product-title'} ref={productHeading} tabIndex={-1}>Новый продукт</h2>
            <ProductForm model={model} onPendingChange={setPending}
              onCreated={product => setDraft(values => ({ ...values, productId: String(product.id) }))} />
          </section>
        </div>
      </div>
      {model.demo && <WarehouseDemoNote className="warehouse-hint delivery-footer" />}
    </>
  );
}

export function Deliveries({ model, title, productId, startWithProduct, animateProductEntry }) {
  return (
    <FormPage model={model} title={title} surfaceClass="workspace-surface delivery-workspace">
      {data => <DeliveryForms model={model} data={data} productId={productId}
        startWithProduct={startWithProduct} animateProductEntry={animateProductEntry} />}
    </FormPage>
  );
}

function WriteoffForm({ model, data, batchId }) {
  const initialValues = { batchId: '', quantity: '', reason: '' };
  const draft = useState(() => ({ ...initialValues, batchId:
    data.batches.some(b => b.id === batchId && b.quantityRemaining > 0) ? String(batchId) : '' }));
  const selected = data.batches.find(b => b.id === Number(draft[0].batchId));
  const { employeeId } = useCurrentEmployee();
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
    <div className="writeoff-layout">
    <WarehouseForm initialValues={initialValues} draft={draft} validate={validate}
      save={values => model.save('createWriteoff', {
        batchId: Number(values.batchId), quantity: Number(values.quantity), reason: values.reason.trim(), employeeId
      })}
      submitLabel="Списать из партии" pendingLabel="Списываем из партии…"
      blocked={!model.canSave || employeeId == null} showDemoNote={model.demo}
      notice={batches.length > 0 && <EmployeePrompt />}
      empty={batches.length === 0 && (
        <div className="warehouse-empty">
          <p>Партий с остатком пока нет.</p>
          <a className="action-link" href="#/deliveries">Новая поставка</a>
        </div>
      )}
      success={operation => {
        const [movement] = operation.movements;
        return (
          <React.Fragment key={operation.id}>
            <WriteoffMotion label={'Партия № ' + movement.batchId}/>
            <p>Списано <strong className="data-value">{quantity(-movement.quantityChange, products.get(movement.productId).unit)}</strong>{' '}
              из партии <span className="identifier">№ {movement.batchId}</span>.</p>
          </React.Fragment>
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
    <LotLabel product={products.get(selected?.productId)} values={draft[0]} batch={selected} writeoff />
    </div>
  );
}

export function Writeoffs({ model, title, batchId }) {
  return (
    <FormPage model={model} title={title} surfaceClass="workspace-surface writeoff-surface">
      {data => <WriteoffForm model={model} data={data} batchId={batchId} />}
    </FormPage>
  );
}
