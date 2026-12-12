import React, { useState } from 'react';
import { Cable, Clock, Crates, Machine } from './FailureScenes.jsx';
import './load-failure.css';

function sceneFor(error) {
  if (error.network) return { Scene: Cable, title: 'Нет связи со складом', action: 'Соединить кабель и повторить загрузку' };
  if (error.status === 504) return { Scene: Clock, title: 'Сервер не ответил вовремя', action: 'Завести будильник' };
  if (error.status === 503) return { Scene: Machine, title: 'Сервис временно недоступен', action: 'Запустить механизм' };
  return {
    Scene: Crates,
    title: error.status >= 500 ? 'Ошибка сервера' : 'Не удалось получить данные',
    action: 'Поймать помидор'
  };
}

export default function LoadFailure({ error, message, retry, retrying }) {
  const [take, setTake] = useState(0);
  const [attempted, setAttempted] = useState(false);
  const { Scene, title, action } = sceneFor(error);

  function reload() {
    if (retrying) return;
    setAttempted(Boolean(error.network));
    // Start the request immediately. Even a cached response should leave time to see the plug click in.
    const feedback = error.network ? new Promise(resolve => setTimeout(resolve, 850)) : undefined;
    retry({ feedback });
  }

  function play() {
    if (error.network) reload();
    else setTake(take + 1);
  }

  const heading = retrying && error.network ? 'Восстанавливаем связь' : title;
  let detail = message + ' Попробуйте ещё раз чуть позже.';
  if (error.network) {
    detail = attempted ? 'Связь не восстановилась. Проверьте подключение и попробуйте ещё раз.'
      : message + ' Нажмите на провод, чтобы подключиться снова.';
  }
  if (retrying) detail = error.network ? 'Проверяем соединение и загружаем данные…' : 'Загружаем данные…';

  return (
    <div className="load-failure" data-retrying={retrying}>
      <button className="failure-scene" type="button" aria-label={action}
        aria-disabled={retrying} onClick={retrying ? undefined : play}>
        <svg key={take} viewBox="0 0 500 254" aria-hidden="true">
          <ellipse cx="250" cy="222" rx="230" ry="14" fill="#121e18" opacity=".55" />
          <path d="M8 225H492V243H8Z" fill="#47554d" />
          <path d="M8 225H492" stroke="#a9b8aa" strokeWidth="4" />
          <path d="M8 243H492" stroke="#131d18" strokeWidth="4" />
          <path d="M25 235h1m28 0h1m390 0h1m28 0h1" stroke="#25342b" strokeWidth="6" strokeLinecap="round" />
          <Scene />
        </svg>
      </button>
      <div>
        <h2 role="alert">{error.status && <span className="identifier">{error.status} · </span>}{heading}</h2>
        <p role="status" aria-atomic="true">{detail}</p>
      </div>
      <button className="action-link" type="button" aria-disabled={retrying} onClick={reload}>
        {retrying && <span className="retry-spinner" aria-hidden="true" />}
        {retrying ? 'Загрузка…' : 'Повторить'}
      </button>
    </div>
  );
}
