import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Header from './components/Header.jsx';
import Overview from './pages/Overview.jsx';
import Stock from './pages/Stock.jsx';
import { Deliveries, NewProduct, Writeoffs } from './pages/WarehouseForms.jsx';
import PageHeading from './components/PageHeading.jsx';
import ServerStatus from './components/ServerStatus.jsx';
import { currentRoute, sections } from './navigation.js';
import useDemoSnapshot from './mocks/useDemoSnapshot.js';
import './style.css';

function App() {
  const [{ pageId, query }, setRoute] = useState(currentRoute);
  const main = useRef(null);
  const model = useDemoSnapshot();
  const sectionId = pageId === 'stock/new' ? 'stock' : pageId;
  const section = sections.find(item => item.id === sectionId);
  const title = pageId === 'stock/new' ? 'Новый продукт' : section?.title ?? section?.label ?? 'Раздел не найден';

  useEffect(() => {
    function onNavigate() {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
      main.current.focus({ preventScroll: true });
    }
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    document.title = title + ' · KitchenStock';
  }, [title]);

  let content;
  switch (pageId) {
    case 'overview':
      content = <Overview model={model} />;
      break;
    case 'stock':
      content = <Stock model={model} />;
      break;
    case 'stock/new':
      content = <NewProduct model={model} title={title} />;
      break;
    case 'deliveries':
      content = <Deliveries model={model} title={title} key={query}
        productId={Number(new URLSearchParams(query).get('product'))} />;
      break;
    case 'writeoffs':
      content = <Writeoffs model={model} title={title} />;
      break;
    default:
      content = (
        <>
          <PageHeading title={title} />
          {section?.description && <p>{section.description}</p>}
          <a className="text-link" href="#/overview">К обзору склада</a>
        </>
      );
  }

  return (
    <>
      <a className="skip-link" href="#content" onClick={event => {
        event.preventDefault();
        main.current.focus();
      }}>К содержимому</a>
      <Header key={sectionId} activeId={sectionId} />
      <main className="container" ref={main} id="content" tabIndex={-1}>
        {content}
      </main>
      <footer className="container server-status"><ServerStatus /></footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
