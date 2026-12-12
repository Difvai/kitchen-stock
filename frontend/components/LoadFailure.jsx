import React, { useState } from 'react';
import Keeper from './Keeper.jsx';
import './load-failure.css';

function Box({ x, y, falling }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={falling ? 'falling-box' : undefined}>
        <rect width="85" height="62" rx="5" fill="#ad7c50" stroke="#382f25" strokeWidth="3" />
        <path d="M3 4H82V20H3ZM3 24H82V40H3ZM3 44H82V58H3Z" fill="#d2a573" />
        <rect x="26" y="7" width="33" height="8" rx="4" fill="#594632" />
        <path d="M11 4V58M74 4V58" stroke="#946844" strokeWidth="8" />
        <path d="M35 32V52M50 32V52M30 37L35 32L40 37M45 37L50 32L55 37" stroke="#68482f" fill="none" strokeWidth="3" />
      </g>
    </g>
  );
}

function Gear({ x, y, small }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${small ? .7 : 1})`}>
      <g className={small ? 'gear gear-small' : 'gear'} fill={small ? '#eaba69' : '#b3cdb3'}>
        {Array.from({ length: 10 }, (_, i) =>
          <rect key={i} x="-8" y="-58" width="16" height="24" rx="3" transform={`rotate(${i * 36})`} />)}
        <circle r="46" />
        <circle r="30" fill="#35443b" />
        <path d="M-32 0H32M0 -32V32" stroke="currentColor" strokeWidth="9" />
        <circle r="13" fill="#213329" stroke="#f0ead4" strokeWidth="5" />
      </g>
    </g>
  );
}

function Props({ kind }) {
  if (kind === 'network') return (
    <>
      <g className="plug">
        <path d="M203 161H267" stroke="#edd2a1" strokeWidth="7" />
        <path d="M250 150H271M250 171H271" stroke="#edd2a1" strokeWidth="6" />
        <rect x="201" y="138" width="54" height="45" rx="9" fill="#dc9d52" stroke="#422d21" strokeWidth="3" />
        <path d="M216 148V173M227 148V173" stroke="#ffe0a2" strokeWidth="5" />
      </g>
      <path d="M340 161Q379 213 480 185" stroke="#171e1c" strokeWidth="12" fill="none" />
      <rect x="302" y="135" width="58" height="51" rx="10" fill="#8fbb9f" stroke="#203227" strokeWidth="4" />
      <path d="M315 143V178M326 143V178" stroke="#d7e8ce" strokeWidth="5" />
      <path className="spark" d="M269 125L259 110M287 122L291 101M305 126L319 111" stroke="#ffe49a" strokeWidth="5" strokeLinecap="round" />
    </>
  );
  if (kind === 'service') return (
    <>
      <Gear x={299} y={142} />
      <Gear x={376} y={101} small />
      <g className="spanner">
        <path d="M189 169L232 123" stroke="#d9e3da" strokeWidth="13" strokeLinecap="round" />
        <path d="M238 103A19 19 0 1 0 251 117L236 123L229 115Z" fill="#d9e3da" />
      </g>
    </>
  );
  return (
    <>
      <Box x={298} y={140} />
      <Box x={307} y={77} />
      <Box x={201} y={140} falling />
    </>
  );
}

const scenes = {
  network: ['Нет связи со складом', 'Соединить кабель'],
  service: ['Сервис временно недоступен', 'Повернуть шестерёнки'],
  server: ['Ошибка сервера', 'Поймать ящик'],
  other: ['Не удалось получить данные', 'Поймать ящик']
};

function sceneFor(error) {
  if (error.network) return 'network';
  if (error.status === 503) return 'service';
  return error.status >= 500 ? 'server' : 'other';
}

export default function LoadFailure({ error, message, retry }) {
  const [take, setTake] = useState(0);
  const kind = sceneFor(error);
  const [title, action] = scenes[kind];

  return (
    <div className="load-failure">
      <button className="failure-scene" data-active={take % 2 === 1} type="button" aria-label={action} onClick={() => setTake(take + 1)}>
        <svg key={take} viewBox="0 0 480 226" aria-hidden="true">
          <ellipse cx="240" cy="199" rx="210" ry="15" fill="#162019" opacity=".5" />
          <path d="M0 202H480V220H0Z" fill="#48574d" />
          <path d="M0 203H480" stroke="#a9b8aa" strokeWidth="4" />
          {kind === 'network' && (
            <path className="cable" d="M-50 192Q46 178 107 190T207 160" fill="none" stroke="#171e1c" strokeWidth="12" />
          )}
          <g transform="translate(145 201)">
            <g className={kind === 'network' ? 'pushing' : 'catching'}><Keeper /></g>
          </g>
          <Props kind={kind} />
          <g className={kind === 'network' ? 'pushing' : undefined}>
            <path d="M151 167Q175 182 199 160" stroke="#bdbbb2" strokeWidth="14" strokeLinecap="round" fill="none" />
            <circle cx="200" cy="160" r="10" fill="#f3aa99" stroke="#302e25" strokeWidth="3" />
          </g>
        </svg>
      </button>
      <div role="alert">
        <h2>{error.status && <span className="identifier">{error.status} · </span>}{title}</h2>
        <p>{message} {kind === 'network' ? 'Проверьте подключение.' : 'Попробуйте ещё раз чуть позже.'}</p>
      </div>
      <button className="action-link" type="button" onClick={retry}>Повторить</button>
    </div>
  );
}
