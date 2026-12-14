import React, { useEffect, useRef } from 'react';
import Keeper from '../components/Keeper.jsx';
import Icon from '../components/Icon.jsx';
import './workspace.css';
import './not-found.css';

function Shelf() {
  return (
    <>
      <defs>
        <linearGradient id="digit-face" x2="0" y2="1">
          <stop stopColor="#bbd0af" />
          <stop offset="1" stopColor="#7f9c82" />
        </linearGradient>
        <path id="four" fillRule="evenodd" d="M0 148L86 0H151V139H178V184H151V228H98V184H0ZM54 139H98V60Z" />
        <g id="number">
          <use href="#four" x="101" />
          <path fillRule="evenodd" d="M400 -4Q490 -4 490 114T400 232T310 114T400 -4M400 43Q365 43 365 114T400 185T435 114T400 43" />
          <use href="#four" x="520" />
        </g>
        <g id="crate">
          <rect width="100" height="76" rx="5" fill="#99714d" />
          <path d="M2 5H98V25H2ZM2 29H98V48H2ZM2 52H98V72H2Z" fill="#c19869" />
          <rect x="31" y="10" width="38" height="8" rx="4" fill="#463f33" />
          <path d="M10 4V73M90 4V73" stroke="#a27a55" strokeWidth="7" />
          <path d="M10 11H11M90 11H91M10 66H11M90 66H91" stroke="#574d3c" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g id="shelf-art">
          <use href="#number" y="39" fill="#506c59" />
          <use href="#number" y="30" fill="url(#digit-face)" stroke="#d1dfc2" strokeWidth="2" />
          <use href="#crate" x="-14" y="191" />
          <use href="#crate" x="713" y="191" />
          <use href="#crate" transform="translate(735 130) scale(.8)" />
          <path d="M0 267H800V294H0Z" fill="#46524a" />
          <path d="M0 268H800" stroke="#99a79b" strokeWidth="5" />
          <path d="M0 293H800" stroke="#18221c" strokeWidth="5" />
          {[35, 155, 645, 765].map(x => <circle key={x} cx={x} cy="281" r="4" fill="#222b24" />)}
          <rect x="353" y="271" width="94" height="20" rx="2" fill="#ede5cf" />
          <path d="M362 275v12m4 0v-12m7 0v12m3 0v-12m8 0v12m6 0v-12m4 0v12m4 0v-12m9 0v12m3 0v-12m6 0v12m7 0v-12m4 0v12m8 0v-12" stroke="#373a30" strokeWidth="2" />
        </g>
        <marker id="paw" markerUnits="userSpaceOnUse" markerWidth="24" markerHeight="24" refX="12" refY="12">
          <circle cx="12" cy="12" r="9" fill="#efab95" stroke="#302e25" strokeWidth="2.5" />
          <path d="M12 9l6 1m-7 3 6 1" stroke="#a56150" strokeLinecap="round" />
        </marker>
        <clipPath id="glass"><circle r="49" /></clipPath>
      </defs>
      <use href="#shelf-art" />
    </>
  );
}

function SearchScene() {
  const scene = useRef(null);
  const keeper = useRef(null);
  const handle = useRef(null);
  const lens = useRef(null);
  const enlarged = useRef(null);

  useEffect(() => {
    const svg = scene.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let lastTime = 0;
    let x = 245;
    let y = 131;
    let mouseX = 120;
    let facing = 1;
    let targetX = x;
    let targetY = y;

    function draw(time) {
      // Keep the lens ahead of the keeper, with a little slack before turning.
      if (targetX < 240 || (targetX < mouseX - 30 && targetX < 560)) facing = -1;
      if (targetX > 560 || (targetX > mouseX + 30 && targetX > 240)) facing = 1;
      const goal = targetX - facing * 125;
      const elapsed = Math.min(64, time - lastTime);
      lastTime = time;
      const approach = (from, to, speed) => {
        if (reduced.matches || Math.abs(to - from) < 0.3) return to;
        return to + (from - to) * Math.exp(-elapsed / speed);
      };
      x = approach(x, targetX, 65);
      y = approach(y, targetY, 65);
      mouseX = approach(mouseX, goal, 125);
      keeper.current.setAttribute('transform', `translate(${mouseX} 265) scale(${facing} 1)`);
      keeper.current.classList.toggle('walking', Math.abs(goal - mouseX) > 3 && !reduced.matches);
      handle.current.setAttribute('d', `M${mouseX + facing * 19} 227L${x} ${y}`);
      lens.current.setAttribute('transform', `translate(${x} ${y})`);
      enlarged.current.setAttribute('transform', `scale(1.65) translate(${-x} ${-y})`);
      frame = x === targetX && y === targetY && mouseX === goal ? null : requestAnimationFrame(draw);
    }

    function aim(left, top) {
      targetX = Math.max(56, Math.min(744, left));
      targetY = Math.max(56, Math.min(247, top));
      if (frame == null) {
        lastTime = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }

    function follow(event) {
      const bounds = svg.getBoundingClientRect();
      aim((event.clientX - bounds.left) * 800 / bounds.width,
        (event.clientY - bounds.top) * 310 / bounds.height);
    }

    function reveal(event) {
      if (event.detail === 0 || (Math.abs(targetX - 400) < 40 && Math.abs(targetY - 144) < 60)) {
        aim(400, 144);
      }
    }

    const button = svg.parentElement;
    draw(0);
    button.addEventListener('pointermove', follow);
    button.addEventListener('pointerdown', follow);
    button.addEventListener('click', reveal);
    return () => {
      cancelAnimationFrame(frame);
      button.removeEventListener('pointermove', follow);
      button.removeEventListener('pointerdown', follow);
      button.removeEventListener('click', reveal);
    };
  }, []);

  return (
    <button className="search-shelf" type="button" aria-label="Найти сыр в нуле">
      <svg ref={scene} viewBox="0 0 800 310" aria-hidden="true">
        <Shelf />
        <g ref={keeper}>
          <ellipse cy="-2" rx="43" ry="5" fill="#121c16" opacity=".45" />
          <Keeper />
        </g>
        <path ref={handle} markerStart="url(#paw)" stroke="#372e24" strokeWidth="12" strokeLinecap="round" />
        <g ref={lens}>
          <g clipPath="url(#glass)">
            <circle r="49" fill="#28352e" />
            <g ref={enlarged}>
              <use href="#shelf-art" />
              <g transform="translate(400 144)">
                <path d="M-19 -3L8 -14Q18 -11 19 -3V13H-19Z" fill="#ffb632" />
                <path d="M-19 -3L8 -14Q18 -11 19 -3Z" fill="#ffe18b" />
                <path d="M-10 5h.1M4 9h.1M12 2h.1" stroke="#bc6c1a" strokeWidth="6" strokeLinecap="round" />
              </g>
            </g>
          </g>
          <circle r="50" fill="#dcffef" fillOpacity=".08" stroke="#29271e" strokeWidth="10" />
          <circle r="50" fill="none" stroke="#edbe6b" strokeWidth="5" />
          <path d="M-37 -11Q-32 -31 -12 -37" fill="none" stroke="white" opacity=".8" strokeWidth="5" strokeLinecap="round" />
        </g>
      </svg>
    </button>
  );
}

export default function NotFound() {
  return (
    <div className="workspace-page not-found">
      <div className="workspace-surface">
        <h1>Страница не найдена</h1>
        <p>Проверили все полки. По этому адресу ничего нет.</p>
        <a className="action-link" href="#/overview">К обзору склада <Icon name="arrow" size={19} /></a>
        <SearchScene />
      </div>
    </div>
  );
}
