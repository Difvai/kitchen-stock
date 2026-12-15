import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { catalogResults, normalized } from '../catalog.js';
import { useCurrentEmployee } from '../CurrentEmployee.jsx';
import { calendarDate, quantity } from '../format.js';
import { batchStatus } from '../warehouseInput.js';
import { sections } from '../navigation.js';
import { warehouseApi } from '../warehouseApi.js';
import { readList } from '../http.js';
import Ingredient from './Ingredient.jsx';
import Icon from './Icon.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import DishIcon from './DishIcon.jsx';
import SectionIcon from './SectionIcon.jsx';
import './quick-search.css';

function ProductHit({ hit, order }) {
  const { product, stock, batches, dishes } = hit;
  const amount = n => quantity(n, product.unit);
  return (
    <section className="quick-product motion-search-hit" style={{ '--hit': order }}>
      <a className="quick-item" href={hit.batchId ? '#/history?batch=' + hit.batchId : '#/stock?product=' + product.id}>
        <Ingredient name={product.name} size={38}>{product.name}
          {hit.batchId ? <small>Путь партии № {hit.batchId}</small> :
            stock && <small>Доступно {amount(stock.availableQuantity)}</small>}
        </Ingredient>
        <Icon name="arrow" />
      </a>
      <div className="quick-actions">
        <a href={'#/deliveries?product=' + product.id}><Icon name="plus" />Поставка</a>
        <a href={'#/history?product=' + product.id}><Icon name="receipt" />История</a>
      </div>
      {batches.map(batch => (
        <div className="quick-lot" key={batch.id} data-status={batch.status}>
          <a href={'#/history?batch=' + batch.id}>
            <span>№ {batch.id} · {amount(batch.quantityRemaining)}</span>
            <small>{batchStatus[batch.status]} · до {calendarDate(batch.expiryDate)}</small>
          </a>
          {batch.quantityRemaining > 0 && <a href={'#/writeoffs?batch=' + batch.id}
            aria-label={'Списать из партии № ' + batch.id}>Списать</a>}
        </div>
      ))}
      {dishes.length > 0 && <div className="quick-recipes">
        {dishes.map(dish => <a key={dish.id} href={'#/dishes?dish=' + dish.id}>
          <DishIcon iconKey={dish.illustrationKey} />{dish.name}
        </a>)}
      </div>}
    </section>
  );
}

function SearchDialog({ model, activeId, dismiss }) {
  const dialog = useRef(null);
  const field = useRef(null);
  const { employees } = useCurrentEmployee();
  const [query, setQuery] = useState('');
  const [fresh, setFresh] = useState(null);
  const [failed, setFailed] = useState(false);
  const data = fresh ?? (activeId === 'dishes' && !model.demo && !failed ? null : model.data);
  const needRefresh = !model.demo && (activeId === 'dishes' || !model.data || model.refreshFailed);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    field.current.focus();
    const close = () => node.close();
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('hashchange', close);
      node.close();
    };
  }, []);

  useEffect(() => {
    if (model.demo) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const result = needRefresh ? await warehouseApi.read(signal) : model.data;
      if (result.dishNamesUnavailable || !result.dishes.length) {
        const dishes = await readList('dishes', signal);
        if (!signal.aborted) setFresh({ ...result, dishes });
      } else if (!signal.aborted) setFresh(result);
    }
    load().catch(() => { if (!signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [needRefresh, model.data, model.demo]);

  const search = normalized(query);
  const matches = data ? catalogResults(data, employees, query) : [];
  const pages = sections.filter(item => normalized(item.label).includes(search));

  function keyboard(event) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const links = Array.from(dialog.current.querySelectorAll('a'));
    if (!links.length) return;
    if (event.key === 'Enter' && event.target === field.current && !(needRefresh && !fresh && !failed)) {
      event.preventDefault();
      links[0].click();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const index = links.indexOf(event.target);
    if (event.key === 'ArrowUp') (index === -1 ? links.at(-1) : links[index - 1] ?? field.current).focus();
    else (links[index + 1] ?? field.current).focus();
  }

  return createPortal(
    <dialog className="quick" ref={dialog} onClose={dismiss} aria-label="Быстрый поиск"
      closedby="any" onKeyDown={keyboard}
      onClick={event => { if (event.target.closest('a')) dialog.current.close(); }}>
      <div className="quick-head">
        <Icon name="search" size={22} />
        <input ref={field} aria-label="Поиск по сайту" placeholder="Продукт, блюдо, сотрудник или № партии"
          value={query} onChange={event => setQuery(event.target.value)} />
        <button type="button" aria-label="Закрыть поиск" onClick={() => dialog.current.close()}><Icon name="close" size={21} /></button>
      </div>
      <div className="quick-body" key={search}>
        {failed && <p role="status">Не удалось обновить справочник. Доступны разделы и ранее загруженные данные.</p>}
        {!failed && !model.demo && !fresh && <p role="status">Обновляем справочник…</p>}
        {matches.map((hit, index) => {
          const order = Math.min(index, 7);
          if (hit.product) return <ProductHit key={'p' + hit.product.id} hit={hit} order={order} />;
          if (hit.dish) return (
            <a className="quick-item motion-search-hit" style={{ '--hit': order }} key={'d' + hit.dish.id} href={'#/dishes?dish=' + hit.dish.id}>
              <DishIcon iconKey={hit.dish.illustrationKey} />{hit.dish.name}<small>Блюдо</small>
            </a>
          );
          return (
            <a className="quick-item motion-search-hit" style={{ '--hit': order }} key={'e' + hit.employee.id} href={'#/history?employee=' + hit.employee.id}>
              <EmployeeAvatar name={hit.employee.name} avatarKey={hit.employee.avatarKey} />
              {hit.employee.name}<small>История сотрудника</small>
            </a>
          );
        })}
        {pages.length > 0 && <p>Разделы</p>}
        {pages.map((page, index) => <a className="quick-item motion-search-hit" style={{ '--hit': Math.min(matches.length + index, 7) }} key={page.id} href={'#/' + page.id}>
          <SectionIcon id={page.id} />{page.label}<Icon name="arrow" />
        </a>)}
        {!pages.length && !matches.length && (fresh || model.demo) && <p role="status">Ничего не найдено</p>}
      </div>
      <div className="quick-foot">↑ ↓ Выбор <span>Enter Открыть</span><span>Esc Закрыть</span></div>
    </dialog>, document.body);
}

export default function QuickSearch({ model, activeId }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function handle(event) {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyK' || event.altKey || event.shiftKey) return;
      if (open) {
        event.preventDefault();
        return;
      }
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [open]);
  return (
    <>
      <button type="button" className="quick-trigger" aria-label="Быстрый поиск" title="Поиск · Ctrl / ⌘ K"
        aria-keyshortcuts="Control+k Meta+k" onClick={() => setOpen(true)}>
        <Icon name="search" size={20} /><kbd>Ctrl K</kbd>
      </button>
      {open && <SearchDialog model={model} activeId={activeId} dismiss={() => setOpen(false)} />}
    </>
  );
}
