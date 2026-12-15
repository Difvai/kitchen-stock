import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { coversShift, demoCooks, routes, warehouseDate } from '../../shared/planning.js';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import { readJson, sendJson } from '../http.js';
import PageHeading from '../components/PageHeading.jsx';
import { DeliveryMotion } from '../components/PhysicalMotion.jsx';
import { flyBetween, motionAllowed } from '../motion.js';
import DishIcon from '../components/DishIcon.jsx';
import ProductPhoto from '../components/ProductPhoto.jsx';
import './planning.css';

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const arrivalFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow'
});
const hourLabel = hour => String(hour).padStart(2, '0') + ':00';

function useRead(path, active = true) {
  const [revision, retry] = useState(0);
  const [state, set] = useState({ value: null, error: null, key: null });
  const key = path + ':' + revision;
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    readJson(path, controller.signal).then(value => {
      if (!controller.signal.aborted) set({ value, error: null, key });
    }).catch(error => {
      if (!controller.signal.aborted) set({ value: null, error, key });
    });
    return () => controller.abort();
  }, [path, key, active]);
  return { ...state, value: state.key === key ? state.value : null, error: state.key === key ? state.error : null,
    retry: () => retry(previous => previous + 1) };
}

function useAction() {
  const lock = useRef(false);
  const [state, set] = useState({ busy: false, error: null, note: null });
  async function run(action, note) {
    if (lock.current) return false;
    lock.current = true;
    set({ busy: true, error: null, note: null });
    try {
      await action();
      set({ busy: false, error: null, note });
      return true;
    } catch (error) {
      set({ busy: false, error, note: null });
      return false;
    } finally { lock.current = false; }
  }
  return { ...state, run };
}

function Status({ query, empty }) {
  if (query.error) return <p role="alert">{query.error.message}{' '}
    <button type="button" className="planning-button" onClick={query.retry}>Повторить</button></p>;
  if (!query.value) return <p role="status">Загружаем…</p>;
  return empty;
}

function ActionStatus({ action }) {
  return <div aria-live="polite">
    {action.error && <p className="planning-error" role="alert">{action.error.message}</p>}
    {action.note && <p className="planning-stamp" role="status">{action.note}</p>}
  </div>;
}

export function PlanningLinks({ section, current = '' }) {
  const entries = section === 'deliveries'
    ? [['', 'Разовая приёмка'], ['expected', 'Ожидаемые поставки']]
    : [['', 'Моя команда'], ['cooks', 'Найти повара'], ['invitations', 'Приглашения']];
  return <nav className="planning-tabs" aria-label={section === 'deliveries' ? 'Поставки' : 'Команда'}>
    {entries.map(([key, title]) => <a key={key} href={'#/' + section + (key ? '?view=' + key : '')}
      aria-current={current === key ? 'page' : undefined}>{title}</a>)}
  </nav>;
}

function RouteMap({ route, replay }) {
  return <div className="route-map">
    <svg viewBox="0 0 400 190" role="img" aria-label={route ? 'Демонстрационный маршрут: ' + route.name : 'Схема маршрутов'}>
      <path className="map-river" d="M 75 -10 Q 100 80 37 120 T 75 210" />
      <path className="map-streets" d="M 20 24 H 390 M 0 61 H 395 M 0 96 H 400 M 0 135 H 395 M 0 170 H 400 M 132 0 V 190 M 179 0 V 190 M 215 0 V 190 M 285 0 V 190 M 350 0 V 190" />
      {Object.values(routes).map(item => <path key={item.name} className={route === item ? 'map-route active' : 'map-route'} d={item.path}/>)}
      <circle cx="215" cy="96" r="7" className="map-pin" />
      <text x="226" y="118">Кухня</text>
      {route && replay > 0 && motionAllowed() && <g key={replay} className="map-vehicle">
        <g transform="translate(-13 -10)" className="motion-truck">
          <path d="M1 1h16v13H1zm16 4h6l4 4v5H17z" />
          <circle cx="7" cy="15" r="3"/><circle cx="21" cy="15" r="3"/>
        </g>
        <animateMotion dur="2.1s" repeatCount="1" fill="freeze" path={route.path}
          calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".23 .06 .24 1"/>
      </g>}
    </svg>
    <p>Демонстрационная схема. Не GPS и не данные перевозчика.</p>
    {route && replay > 0 && <p className="map-demo-arrival" role="status">Конечная точка маршрута: кухня.</p>}
  </div>;
}

const newLine = () => ({ productId: '', quantity: '', expiryDate: '' });
function PlanEditor({ products, action, saved }) {
  const [items, setItems] = useState(() => [newLine()]);
  const setLine = (index, key, value) => setItems(lines => lines.map((row, i) => index === i ? { ...row, [key]: value } : row));
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const arrival = new Date(String(values.get('arrival')) + ':00+03:00');
    action.run(async () => {
      if (!Number.isFinite(+arrival)) throw new Error('Проверьте время поставки');
      const plan = await sendJson('planned-deliveries', 'POST', {
        supplier: values.get('supplier'), routeKey: values.get('route'), arrivesAt: arrival.toISOString(),
        items: items.map(row => ({ ...row, productId: Number(row.productId), quantity: Number(row.quantity) }))
      });
      form.reset();
      setItems([newLine()]);
      saved(plan);
    }, 'Поставка запланирована. Остатки не изменились.');
  }
  return <form className="planning-editor" onSubmit={submit}>
    <h3>Запланировать рейс</h3>
    <fieldset disabled={action.busy}>
      <div className="planning-fields">
        <label>Поставщик<input name="supplier" required maxLength={100} placeholder="Название поставщика"/></label>
        <label>Маршрут<select name="route">{Object.entries(routes).map(([key, route]) =>
          <option value={key} key={key}>{route.name}</option>)}</select></label>
        <label>Прибытие (МСК)<input type="datetime-local" name="arrival" required/></label>
      </div>
      {items.map((row, index) => <div key={index} className="planning-fields manifest-row">
        <label>Продукт<select required value={row.productId} onChange={event => setLine(index, 'productId', event.target.value)}>
          <option value="">Выбрать продукт</option>
          {products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.unit}</option>)}
        </select></label>
        <label>Количество<input required type="number" min="1" max="2147483647" value={row.quantity}
          onChange={event => setLine(index, 'quantity', event.target.value)}/></label>
        <label>Годен до<input required type="date" value={row.expiryDate} onChange={event => setLine(index, 'expiryDate', event.target.value)}/></label>
        {items.length > 1 && <button className="planning-button" type="button" aria-label={'Удалить позицию ' + (index + 1)}
          onClick={() => setItems(lines => lines.filter((_, n) => n !== index))}>×</button>}
      </div>)}
      <div className="planning-actions">
        <button className="planning-button" type="button" disabled={items.length >= 30}
          onClick={() => setItems(lines => [...lines, newLine()])}>+ Позиция</button>
        <button className="action-link" type="submit">Запланировать</button>
      </div>
    </fieldset>
  </form>;
}

export function ExpectedDeliveries({ model }) {
  const query = useRead('planned-deliveries', !model.demo);
  const editor = useAction();
  const action = useAction();
  const { employeeId } = useCurrentEmployee();
  const [selectedId, select] = useState(null);
  const [replay, setReplay] = useState(0);
  const [confirmId, confirm] = useState(null);
  const [arrivedId, setArrivedId] = useState(null);
  const all = [...(query.value ?? [])].sort((a, b) => Number(Boolean(a.acceptedAt)) - Number(Boolean(b.acceptedAt)));
  const selected = all.find(plan => plan.id === selectedId) ?? all[0];
  const products = model.data?.products ?? [];
  const status = plan => plan.acceptedAt ? 'Принята' : (plan.delayed || new Date(plan.arrivesAt) <= new Date()) ? 'Задерживается' : 'Ожидается';

  function accept(id) {
    action.run(async () => {
      try {
        await sendJson('planned-deliveries/' + id + '/accept', 'POST', { employeeId });
      } catch (error) {
        if (error.status === 409) query.retry();
        throw error;
      }
      confirm(null);
      setArrivedId(id);
      setReplay(0);
      query.retry();
      await model.retry();
    }, 'Принято. Партии и запись в истории сохранены.');
  }
  function toggleDelay(plan) {
    action.run(async () => {
      await sendJson('planned-deliveries/' + plan.id, 'PATCH', { delayed: !plan.delayed });
      query.retry();
    }, plan.delayed ? 'Задержка снята.' : 'Задержка отмечена.');
  }
  return <div className="workspace-page planning-page">
    <PageHeading title="Поставки"><p>От плана рейса до записи в журнале.</p></PageHeading>
    <PlanningLinks section="deliveries" current="expected"/>
    {model.demo ? <p>Планы поставок доступны при подключении к API.</p> : <section className="planning-surface">
      <div className="planning-banner"><span>Диспетчерская · МСК</span><h2>Ожидаемые поставки</h2>
        <p>Рейс не меняет остатки до подтверждения приёмки.</p></div>
      <ActionStatus action={action}/>
      {arrivedId && <div className="motion-completion" key={arrivedId}>
        <DeliveryMotion label={'Рейс № ' + arrivedId}/>
        <a className="text-link" href="#/overview">Открыть лоток партий →</a>
      </div>}
      {!query.value ? <Status query={query}/> : <div className="planning-split">
        <div className="planning-list" aria-label="Рейсы">
          {!all.length && <p>Рейсов пока нет. Создайте первый ниже.</p>}
          {all.map(plan => <button type="button" className="planning-trip" key={plan.id} disabled={action.busy}
            aria-pressed={selected?.id === plan.id} onClick={() => { select(plan.id); setReplay(0); confirm(null); }}>
            <strong>{plan.supplier}</strong><span>{arrivalFormat.format(new Date(plan.arrivesAt))}</span>
            <small>{status(plan)} · позиций: {plan.items.length}</small>
          </button>)}
        </div>
        <div>
          <RouteMap route={routes[selected?.routeKey]} replay={replay}/>
          {selected && <>
            <h3>{selected.supplier} <small className="planning-tag">{status(selected)}</small></h3>
            <ul className="planning-manifest">{selected.items.map(item => <li key={item.id}>
              <ProductPhoto name={item.product.name} size={32}/><span><strong>{item.product.name}</strong><small>До {item.expiryDate}</small></span>
              <span>{item.quantity} {item.product.unit}</span>
            </li>)}</ul>
            {!selected.acceptedAt && <>
              <div className="planning-actions">
                <button className="planning-button" type="button" onClick={() => setReplay(n => n + 1)}>Показать прибытие</button>
                <button className="planning-button" type="button" disabled={action.busy}
                  onClick={() => toggleDelay(selected)}>{selected.delayed ? 'Снять задержку' : 'Отметить задержку'}</button>
                {confirmId !== selected.id && <button className="action-link" type="button" disabled={!employeeId || action.busy}
                  onClick={() => confirm(selected.id)}>Принять поставку</button>}
              </div>
              {!employeeId && <p>Выберите сотрудника в шапке для приёмки.</p>}
              {confirmId === selected.id && <div className="planning-confirm">
                <p>Добавить все позиции этой поставки на склад?</p>
                <button className="action-link" type="button" disabled={!employeeId || action.busy}
                  onClick={() => accept(selected.id)}>Подтвердить приёмку</button>{' '}
                <button className="planning-button" type="button" disabled={action.busy} onClick={() => confirm(null)}>Отмена</button>
              </div>}
            </>}
          </>}
        </div>
      </div>}
      <ActionStatus action={editor}/>
      {products.length > 0 ? <PlanEditor products={products} action={editor} saved={plan => {
        select(plan.id); setReplay(0); query.retry();
      }}/> : <p>Чтобы запланировать рейс, нужен хотя бы один продукт в каталоге.</p>}
    </section>}
  </div>;
}

export function KitchenForecast({ demo, revision }) {
  const today = warehouseDate();
  const [date, setDate] = useState(today);
  const [expanded, setExpanded] = useState(false);
  const query = useRead('kitchen-forecast?date=' + encodeURIComponent(date || today), expanded && !demo);
  const retry = useRef(query.retry);
  retry.current = query.retry;
  useEffect(() => { if (expanded) retry.current(); }, [revision, expanded]);
  const rows = [...(query.value?.dishes ?? [])].sort((a, b) => (b.projected - b.current) - (a.projected - a.current));
  if (demo) return null;
  return <details className="planning-surface forecast-sheet" onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary><span className="planning-tag">План кухни</span> <strong>Прогноз порций</strong></summary>
    {expanded && <div className="planning-forecast-body">
      <p>Сколько можно приготовить сейчас и к выбранной дате, если ожидаемые поставки будут приняты.</p>
      <label>Дата прогноза <input type="date" min={today} value={date} onChange={event => setDate(event.target.value)}/></label>
      {!query.value ? <Status query={query}/> : <>
        <p>Ожидаемых рейсов: {query.value.deliveryCount}. Блюда рассчитаны независимо. Остатки не резервируются.</p>
        <ul className="planning-manifest forecast-list">{rows.map(dish => <li key={dish.id}>
          <DishIcon iconKey={dish.illustrationKey}/><strong>{dish.name}</strong>
          <span><small>Сейчас → прогноз</small>{dish.current} → <b>{dish.projected}</b></span>
        </li>)}</ul>
        {!rows.length && <p>Нет рецептов с ингредиентами.</p>}
      </>}
      <a className="text-link" href="#/deliveries?view=expected">К ожидаемым поставкам →</a>
    </div>}
  </details>;
}

export function DemoStaff({ mode, demo }) {
  const query = useRead('demo-shift-invitations', !demo);
  const action = useAction();
  const today = warehouseDate();
  const [date, setDate] = useState(today);
  const [startHour, setStart] = useState(12);
  const [endHour, setEnd] = useState(16);
  const [pending, setPending] = useState(null);
  const [last, setLast] = useState(null);
  const shiftLanding = useRef(null);
  useLayoutEffect(() => {
    if (!last || !shiftLanding.current) return;
    const destination = shiftLanding.current;
    if (motionAllowed() && last.from?.width) destination.closest('a').scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return flyBetween(last.from, destination, ghost => {
      const photo = document.createElement('img');
      photo.src = import.meta.env.BASE_URL + 'shift/' + last.cook.key + '.webp';
      photo.alt = '';
      ghost.append(photo);
    });
  }, [last]);
  const records = query.value ?? [];
  const candidates = date && date >= today ? demoCooks.filter(cook => coversShift(cook, startHour, endHour) &&
    !records.some(item => item.cookKey === cook.key && item.workDate === date
      && item.startHour < endHour && item.endHour > startHour)) : [];
  const selected = candidates.find(cook => cook.key === pending);
  const label = mode === 'invitations' ? 'Приглашения' : 'Найти повара на смену';
  function invite(event) {
    if (!selected) return;
    const from = event.currentTarget.closest('.planning-person')?.querySelector('.planning-portrait img')?.getBoundingClientRect();
    action.run(async () => {
      try {
        const record = await sendJson('demo-shift-invitations', 'POST', { cookKey: selected.key, workDate: date, startHour, endHour });
        setLast({ record, cook: selected, from });
      } catch (error) {
        if (error.status === 409) query.retry();
        throw error;
      }
      setPending(null);
      query.retry();
    }, 'Демоприглашение сохранено. Никому ничего не отправлено.');
  }
  return <div className="workspace-page planning-page">
    <PageHeading title="Сотрудники"/>
    <PlanningLinks section="employees" current={mode}/>
    <section className="planning-surface">
      <div className="planning-banner"><span>Демо · Смены</span><h2>{label}</h2>
        <p>Вымышленные профили и ставки. Без реального найма, сообщений и платежей.</p></div>
      <ActionStatus action={action}/>
      {last && mode === 'cooks' && <a className="motion-shift-slot" href="#/employees?view=invitations">
        <img ref={shiftLanding} src={import.meta.env.BASE_URL + 'shift/' + last.cook.key + '.webp'} alt="" width="44" height="44"/>
        <span><small>В расписании демосмен</small><strong>{last.cook.name}</strong>
          <span>{last.record.workDate} · {hourLabel(last.record.startHour)}–{hourLabel(last.record.endHour)}</span></span>
      </a>}
      {demo ? <p>Демоприглашения сохраняются только в режиме API.</p> : !query.value ? <Status query={query}/> : mode === 'invitations'
        ? <ul className="planning-invitations">{records.length === 0 && <li>Демоприглашений пока нет.</li>}
          {records.map(item => <li key={item.id}><strong>{demoCooks.find(cook => cook.key === item.cookKey)?.name}</strong>
            <span>{item.workDate} · {hourLabel(item.startHour)}–{hourLabel(item.endHour)}</span>
            <b>{money.format(item.cost)}</b></li>)}</ul>
        : <>
          <div className="planning-fields shift-filter">
            <label>Дата<input type="date" min={today} value={date} onChange={event => { setDate(event.target.value); setPending(null); }}/></label>
            <label>Начало<select value={startHour} onChange={event => { setStart(Number(event.target.value)); setPending(null); }}>
              {Array.from({ length: 17 }, (_, n) => n + 7).map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
            </select></label>
            <label>Конец<select value={endHour} onChange={event => { setEnd(Number(event.target.value)); setPending(null); }}>
              {Array.from({ length: 17 }, (_, n) => n + 8).map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
            </select></label>
          </div>
          <div className="planning-people">
            {candidates.map(cook => <article className="planning-person" key={cook.key}>
              <div className="planning-portrait"><img src={import.meta.env.BASE_URL + 'shift/' + cook.key + '.webp'} alt="" loading="lazy" width="420" height="420"/></div>
              <div><h3>{cook.name}</h3><span>{cook.role} · {hourLabel(cook.from)}–{hourLabel(cook.to)}</span>
                <p>{money.format(cook.rate)}/ч · <strong>{money.format((endHour - startHour) * cook.rate)} за смену</strong></p>
                {selected?.key === cook.key ? <div className="planning-actions">
                  <button className="action-link" type="button" disabled={action.busy} onClick={invite}>Подтвердить демо</button>
                  <button className="planning-button" type="button" disabled={action.busy} onClick={() => setPending(null)}>Отмена</button>
                </div> : <button className="planning-button" type="button" disabled={action.busy} onClick={() => setPending(cook.key)}>Пригласить в демо</button>}
              </div>
            </article>)}
          </div>
          {!candidates.length && <p>На выбранное время свободных демоповаров нет.</p>}
        </>}
    </section>
  </div>;
}
