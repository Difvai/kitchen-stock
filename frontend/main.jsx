import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Header from './components/Header.jsx';
import Overview from './pages/Overview.jsx';
import NotFound from './pages/NotFound.jsx';
import Stock from './pages/Stock.jsx';
import History from './pages/History.jsx';
import Employees from './pages/Employees.jsx';
import { DemoStaff, ExpectedDeliveries, PlanningLinks } from './pages/Planning.jsx';
import { Deliveries, Writeoffs } from './pages/WarehouseForms.jsx';
import PageHeading from './components/PageHeading.jsx';
import ServerStatus from './components/ServerStatus.jsx';
import { currentRoute, newProductHash, sections } from './navigation.js';
import { CurrentEmployeeProvider } from './CurrentEmployee.jsx';
import useWarehouse, { demoMode } from './useWarehouse.js';
import useEmployees from './useEmployees.js';
import './style.css';
import Dishes from './pages/Dishes.jsx';
import './theme.css';
import './motion.css';

function App() {
  const [{ pageId, query, hash, animateProductEntry }, setRoute] = useState(currentRoute);
  const main = useRef(null);
  const productEntryClick = useRef(false);
  const leaveGuard = useRef(null);
  const trayMemory = useRef(null);
  const staff = useEmployees(demoMode);
  const warehouse = useWarehouse(staff.findEmployee, staff.retry, demoMode || pageId !== 'dishes');

  // A single outage can take down both initial reads. Retry only the missing data.
  function reconnect(options) {
    if (staff.status === 'failed') staff.retry(options);
    if (!warehouse.retrying) warehouse.retry(options);
  }

  const bothOffline = warehouse.loadError?.network && staff.loadError?.network;
  const model = bothOffline ? { ...warehouse, retry: reconnect } : warehouse;
  const employees = bothOffline ? { ...staff, retry: reconnect } : staff;
  const section = sections.find(item => item.id === pageId);
  const title = section?.title ?? section?.label ?? '404 · Страница не найдена';

  useEffect(() => {
    let activeHash = window.location.hash;
    let activeIndex = window.navigation?.currentEntry?.index;

    function onNavigate() {
      const next = currentRoute();
      const nextIndex = window.navigation?.currentEntry?.index;
      if (next.hash === activeHash) {
        leaveGuard.current?.(null);
        return;
      }

      function leave() {
        activeHash = next.hash;
        activeIndex = nextIndex;
        const animateProductEntry = productEntryClick.current && next.hash === newProductHash;
        productEntryClick.current = false;
        setRoute({ ...next, animateProductEntry });
        window.scrollTo(0, 0);
        main.current.focus({ preventScroll: true });
      }

      // hashchange runs after the browser has moved. Undo that move on cancel.
      function stay() {
        const delta = activeIndex - nextIndex;
        if (delta) window.history.go(delta);
        else window.history.pushState(null, '', activeHash);
      }

      if (leaveGuard.current) leaveGuard.current({ leave, stay });
      else leave();
    }
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    document.title = title + ' · KitchenStock';
  }, [title]);

  function rememberProductEntry(event) {
    productEntryClick.current = event.button === 0 && event.detail > 0
      && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  const params = new URLSearchParams(query);
  let content;
  switch (pageId) {
    case 'overview':
      content = <Overview trayMemory={trayMemory} key={hash} model={model} batchId={Number(params.get('batch'))} />;
      break;
    case 'stock':
      content = <Stock key={hash} params={params} model={model} onAddProduct={rememberProductEntry} />;
      break;
    case 'deliveries': {
      content = params.get('view') === 'expected' ? <ExpectedDeliveries key={hash} model={model}/> : <><PlanningLinks section="deliveries"/><Deliveries model={model} title={title} key={hash}
        productId={Number(params.get('product'))} startWithProduct={params.get('form') === 'product'}
        animateProductEntry={animateProductEntry} /></>;
      break;
    }
    case 'writeoffs':
      content = <Writeoffs key={hash} batchId={Number(params.get('batch'))} model={model} title={title} />;
      break;
    case 'dishes':
      content = <Dishes key={hash} params={params} model={model} leaveGuard={leaveGuard} />;
      break;
    case 'history':
      content = <History model={model} params={params} key={hash} />;
      break;
    case 'employees':
      content = ['cooks', 'invitations'].includes(params.get('view'))
        ? <DemoStaff key={hash} mode={params.get('view')} demo={model.demo}/>
        : <><PlanningLinks section="employees"/><Employees model={employees} warehouse={model} /></>;
      break;
    default:
      content = section ? (
        <>
          <PageHeading title={title} />
          {section.description && <p>{section.description}</p>}
          <a className="text-link" href="#/overview">К обзору склада</a>
        </>
      ) : <NotFound />;
  }

  return (
    <CurrentEmployeeProvider staff={employees} demo={model.demo}>
      <a className="skip-link" href="#content" onClick={event => {
        event.preventDefault();
        main.current.focus();
      }}>К содержимому</a>
      <Header model={model} activeId={pageId} demo={model.demo} />
      <main className="container" ref={main} id="content" tabIndex={-1}>
        {model.refreshFailed && (
          <div className="load-error warehouse-refresh">
            <p role="alert">Не удалось обновить данные склада.</p>
            <button type="button" aria-disabled={model.refreshing} onClick={model.refreshing ? undefined : model.retry}>
              {model.refreshing ? 'Обновляем данные…' : 'Обновить данные'}
            </button>
          </div>
        )}
        {content}
      </main>
      {!model.loadError?.network && !employees.loadError?.network && (
        <footer className="container server-status"><ServerStatus /></footer>
      )}
    </CurrentEmployeeProvider>
  );
}

createRoot(document.getElementById('root')).render(<App />);
