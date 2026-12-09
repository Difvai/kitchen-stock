import React, { useEffect, useState } from 'react';

export default function ServerStatus() {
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

  return <p role="status">{status}</p>;
}
