import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Header from './components/Header.jsx';
import Overview from './pages/Overview.jsx';
import Stock from './pages/Stock.jsx';
import PageHeading from './components/PageHeading.jsx';
import ServerStatus from './components/ServerStatus.jsx';
import { currentSectionId, sections } from './navigation.js';
import './style.css';

function App() {
  const [sectionId, setSectionId] = useState(currentSectionId);
  const main = useRef(null);
  const section = sections.find(item => item.id === sectionId);
  const title = section?.title ?? section?.label ?? 'Раздел не найден';

  useEffect(() => {
    function onNavigate() {
      setSectionId(currentSectionId());
      window.scrollTo(0, 0);
      main.current.focus({ preventScroll: true });
    }
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    document.title = title + ' · KitchenStock';
  }, [title]);

  return (
    <>
      <a className="skip-link" href="#content" onClick={event => {
        event.preventDefault();
        main.current.focus();
      }}>К содержимому</a>
      <Header key={sectionId} activeId={sectionId} />
      <main className="container" ref={main} id="content" tabIndex={-1}>
        {sectionId === 'overview' ? <Overview /> : sectionId === 'stock' ? <Stock /> : (
          <>
            <PageHeading title={title} />
            {section?.description && <p>{section.description}</p>}
            <a className="text-link" href="#/overview">К обзору склада</a>
          </>
        )}
      </main>
      <footer className="container server-status"><ServerStatus /></footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
