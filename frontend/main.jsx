import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const [status, setStatus] = useState('Проверяем подключение…');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('API недоступен');
        return response.json();
      })
      .then(data => setStatus(data.status === 'ok' ? 'Сервер подключён' : 'Неизвестный статус'))
      .catch(error => {
        if (error.name !== 'AbortError') setStatus('Сервер недоступен');
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <p className="eyebrow">Учёт продуктовых запасов</p>
      <h1>KitchenStock</h1>
      <p>Стартовый каркас. Здесь появятся склад, поставки, блюда и история операций.</p>
      <p className="status" role="status">{status}</p>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
