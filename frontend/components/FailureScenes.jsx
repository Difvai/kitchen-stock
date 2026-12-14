import React from 'react';
import Keeper from './Keeper.jsx';

function Arm({ angle = 0 }) {
  return (
    <g transform={`rotate(${angle} 9 -34)`} strokeLinecap="round">
      <path d="M9 -34Q32 -17 54 -44" stroke="#252921" strokeWidth="18" fill="none" />
      <path d="M9 -34Q32 -17 54 -44" stroke="#c6c3b9" strokeWidth="12" fill="none" />
      <circle cx="55" cy="-45" r="10" fill="#f3aa99" stroke="#302e25" strokeWidth="3" />
      <path d="M55 -48l6 1m-7 3 6 1" stroke="#b56658" strokeWidth="2" />
    </g>
  );
}

function Rays({ x, y, angle = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} stroke="#ffdb85" strokeLinecap="round" strokeWidth="5">
      <path className="scene-rays" d="M-14 -7l-12 -13M0 -13v-24M14 -7l12 -13" />
    </g>
  );
}

function Tomato({ color = '#f4674d' }) {
  return (
    <g strokeLinejoin="round">
      <path d="M-1 -14C-29 -24 -30 16 -5 19C21 24 31 -12 12 -16Q5 -19 -1 -14" fill={color} stroke="#4b3027" strokeWidth="3" />
      <path d="M-19 4Q1 23 19 -3Q15 19 -4 17Q-14 16 -19 4" fill="#922e24" opacity=".38" />
      <path d="M-2 -13L-6 -23L1 -17L11 -22L7 -15L16 -11L4 -11L-3 -5L-4 -11L-16 -12Z" fill="#75ad61" stroke="#334d30" strokeWidth="1.8" />
      <path d="M-13 0q1 -4 5 -5" fill="none" stroke="#ffe0bf" strokeLinecap="round" strokeWidth="4" />
    </g>
  );
}

function Crate() {
  return (
    <g strokeLinejoin="round">
      <rect x="-56" y="-36" width="112" height="72" rx="5" fill="#764c32" stroke="#352a20" strokeWidth="3" />
      {[-33, -10, 13].map(y => (
        <g key={y} transform={`translate(0 ${y})`}>
          <rect x="-55" width="110" height="20" rx="2" fill="#dca46a" />
          <path d="M-53 2H53" stroke="#f8ca8b" strokeWidth="2" />
          <path d="M-34 14h15m-4 -6h12m34 5h10" stroke="#c78b50" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {[-45, 45].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="-7" y="-35" width="14" height="70" rx="2" fill="#b77945" stroke="#845634" strokeWidth="1.5" />
          <path d="M0 -27v1M0 26v1" stroke="#493f32" strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
      <rect x="-18" y="-28" width="36" height="9" rx="4" fill="#583722" />
      <g transform="translate(0 11) rotate(-5)">
        <rect x="-24" y="-16" width="48" height="31" rx="3" fill="#fff1cd" />
        <g transform="scale(.56)"><Tomato /></g>
      </g>
    </g>
  );
}

export function Crates() {
  return (
    <g className="spill">
      <g transform="translate(370 186)"><Crate /></g>
      <g className="spill-crate"><Crate /></g>
      <g transform="translate(130 222)">
        <g className="spill-keeper">
          <Keeper />
          <g transform="scale(1.38 1)"><Arm /></g>
        </g>
      </g>
      <g className="spill-roll"><Tomato /></g>
      <g className="spill-catch"><Tomato /></g>
      <g className="spill-hat"><Tomato color="#ffc145" /></g>
      <Rays x={81} y={109} angle={-45} />
      <g className="spill-dust" fill="#e8cf9e">
        <circle cx="234" cy="214" r="8" /><circle cx="221" cy="217" r="5" />
        <circle cx="247" cy="205" r="4" /><circle cx="224" cy="196" r="3" />
      </g>
    </g>
  );
}

function Gear({ teeth, radius, color }) {
  return (
    <g fill={color}>
      {Array.from({ length: teeth }, (_, i) =>
        <rect key={i} x="-5" y={-radius - 5} width="10" height="14" rx="2" transform={`rotate(${i * 360 / teeth})`} />)}
      <circle r={radius - 4} />
      <circle r={radius - 12} fill="#21332e" />
      <path d={`M-${radius - 8} 0H${radius - 8}M0 -${radius - 8}V${radius - 8}`} stroke={color} strokeWidth="7" />
      <circle r="8" fill="#22332f" stroke="#f7eaca" strokeWidth="4" />
    </g>
  );
}

function Steam() {
  return (
    <g className="steam-puff" fill="#d6e5d7">
      <circle r="17" /><circle cx="-16" cy="4" r="10" /><circle cx="18" cy="5" r="13" />
    </g>
  );
}

export function Machine() {
  return (
    <g className="repair">
      <g transform="translate(387 80)">
        <Steam /><Steam /><Steam />
      </g>
      <g className="boiler" stroke="#192921" strokeWidth="3" strokeLinejoin="round">
        <path d="M376 128V84H399V128" fill="#a5b6aa" />
        <rect x="368" y="80" width="39" height="13" rx="4" fill="#dfaa60" />
        <rect x="221" y="104" width="212" height="117" rx="17" fill="#568474" />
        <path d="M239 111H411" stroke="#a9cbb0" strokeLinecap="round" />
        <rect x="238" y="119" width="141" height="89" rx="13" fill="#283f37" />
        <g transform="translate(287 164)"><g className="drive"><Gear teeth={12} radius={37} color="#ffc471" /></g></g>
        <g transform="translate(349 164) rotate(22.5)"><g className="driven"><Gear teeth={8} radius={25} color="#abceba" /></g></g>
        <path d="M394 159H415M394 171H415M394 183H415M394 195H415" strokeWidth="6" strokeLinecap="round" />
        <path d="M238 113h1m180 0h1m-182 99h1m180 0h1" stroke="#1f392f" strokeWidth="5" strokeLinecap="round" />
        <circle className="warning-halo" cx="404" cy="132" r="18" fill="#ffb355" stroke="none" />
        <circle cx="404" cy="132" r="11" fill="#eb8759" />
        <circle className="pilot" cx="404" cy="132" r="9" fill="#a9f6ad" stroke="none" />
        <g transform="translate(271 81)">
          <circle r="40" fill="#d6a05a" />
          <circle r="33" fill="#fff0cc" />
          <path d="M-24 0A24 24 0 0 1 11 -21" stroke="#659c7e" strokeWidth="7" fill="none" />
          <path d="M14 -19A24 24 0 0 1 24 0" stroke="#e46340" strokeWidth="7" fill="none" />
          <path className="needle" d="M0 12L-3 6L0 -22L3 6Z" fill="#463126" strokeWidth="1" />
          <circle cy="6" r="5" fill="#dc7744" />
        </g>
      </g>
      <g transform="translate(147 222)">
        <g className="mechanic">
          <Keeper />
          <g className="hard-hat">
            <path d="M-44 -106Q-39 -140 -6 -139Q24 -138 31 -113L48 -109L47 -101H-44Z" fill="#edac48" stroke="#332c20" strokeWidth="3" />
            <path d="M-14 -135Q5 -134 9 -113M-40 -109H30" fill="none" stroke="#ffda85" strokeWidth="5" />
          </g>
        </g>
        <g className="lever">
          <path d="M74 -72L54 -45" stroke="#28342e" strokeWidth="16" strokeLinecap="round" />
          <path d="M74 -72L54 -45" stroke="#ccdbd6" strokeWidth="9" strokeLinecap="round" />
          <circle cx="74" cy="-72" r="12" fill="#e5c992" stroke="#28342e" strokeWidth="4" />
        </g>
        <g className="crank-arm"><Arm /></g>
      </g>
    </g>
  );
}

function Bell({ side }) {
  return (
    <g transform={`scale(${side} 1) translate(49 -68) rotate(34)`}>
      <g className="alarm-bell">
        <path d="M0 -22V21" stroke="#ebbf76" strokeWidth="9" />
        <path d="M-31 6Q-30 -17 0 -18Q30 -17 31 6Z" fill="#ec795e" stroke="#3a2b23" strokeWidth="3" />
        <path d="M-18 -3Q-14 -10 -4 -10" fill="none" stroke="#ffb797" strokeWidth="4" strokeLinecap="round" />
        <path d="M-31 6H31" stroke="#ffbe88" strokeWidth="5" strokeLinecap="round" />
      </g>
    </g>
  );
}

export function Clock() {
  return (
    <g className="timeout">
      <g transform="translate(331 134)">
        <g className="alarm">
          <path d="M-37 52L-53 84M37 52L53 84" stroke="#eab168" strokeWidth="10" strokeLinecap="round" />
          <Bell side={-1} /><Bell side={1} />
          <g className="clapper" stroke="#ebbf76" strokeLinecap="round">
            <path d="M0 -60V-88" strokeWidth="6" /><path d="M-9 -88H9" strokeWidth="14" />
          </g>
          <circle r="75" fill="#c94c36" stroke="#312b22" strokeWidth="4" />
          <circle cy="-3" r="72" fill="#f7805b" />
          <circle r="62" fill="#fff1d2" stroke="#784434" strokeWidth="4" />
          <path d="M-57 0A57 57 0 0 1 57 0Q41 -47 0 -48Q-41 -47 -57 0" fill="#ecd7ad" />
          {Array.from({ length: 12 }, (_, i) =>
            <path key={i} d={i % 3 ? 'M0 -53v4' : 'M0 -53v9'} stroke="#493a29" strokeWidth={i % 3 ? 3 : 5}
              strokeLinecap="round" transform={`rotate(${i * 30})`} />)}
          <g strokeLinecap="round">
            <path className="alarm-hour" d="M0 0L-25 -14" stroke="#36473f" strokeWidth="9" />
            <path className="alarm-minute" d="M0 0L34 -22" stroke="#36473f" strokeWidth="6" />
            <path className="alarm-second" d="M0 10V-48" stroke="#d64e37" strokeWidth="3" />
          </g>
          <circle r="7" fill="#e96143" stroke="#8d4228" strokeWidth="2" />
        </g>
      </g>
      <Rays x={247} y={55} angle={-54} />
      <Rays x={415} y={55} angle={54} />
      <g transform="translate(163 222)">
        <g className="sleeper">
          <Keeper />
          <g className="sleepy-arm"><Arm angle={22} /></g>
          <g className="nightcap">
            <path d="M29 -101Q17 -135 -20 -134Q-53 -134 -62 -99Q-42 -117 -27 -106Z" fill="#679d8f" stroke="#21392f" strokeWidth="3" />
            <path d="M-27 -110L26 -104" stroke="#ffedc8" strokeWidth="12" strokeLinecap="round" />
            <path d="M-20 -130L-14 -115M2 -126L9 -112" stroke="#baddbd" strokeWidth="5" />
            <circle cx="-62" cy="-98" r="9" fill="#fff0cb" />
          </g>
        </g>
      </g>
      <g className="ringing" stroke="#f7be76" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M247 74q0 -22 27 -36M415 74q0 -22 -27 -36" />
        <path d="M232 72q0 -30 37 -48M430 72q0 -30 -37 -48" />
      </g>
      <g className="snores" stroke="#d0e6d6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M185 103h9l-9 10h10" />
        <path d="M196 82h13l-13 13h14" />
        <path d="M205 54h18l-18 17h19" />
      </g>
    </g>
  );
}

export function Cable() {
  return (
    <g className="connection">
      <path d="M346 161C406 161 385 216 490 196" fill="none" stroke="#101c19" strokeWidth="16" />
      <path d="M346 157C406 157 385 212 490 192" fill="none" stroke="#445549" strokeWidth="3" />
      <g className="connector">
        <path d="M-48 200C76 173 116 238 204 162" fill="none" stroke="#101c19" strokeWidth="16" />
        <path d="M-48 196C76 169 116 234 204 158" fill="none" stroke="#445549" strokeWidth="3" />
        <g transform="translate(144 222)">
          <g className="wire-keeper"><Keeper /></g>
          <path d="M50 -62h19" stroke="#101c19" strokeWidth="24" />
          <path d="M107 -73H133M107 -51H133" stroke="#ffdb90" strokeWidth="8" strokeLinecap="round" />
          <rect x="60" y="-89" width="57" height="54" rx="9" fill="#dc9542" stroke="#422d21" strokeWidth="3" />
          <path d="M73 -78V-46M85 -78V-46M97 -78V-46" stroke="#ffce80" strokeWidth="6" strokeLinecap="round" />
          <Arm angle={-16} />
        </g>
      </g>
      <rect x="316" y="130" width="63" height="60" rx="10" fill="#73a98e" stroke="#172c20" strokeWidth="4" />
      <path d="M329 140V180M341 140V180" stroke="#b6dbbb" strokeWidth="5" strokeLinecap="round" />
      <circle cx="360" cy="160" r="8" fill="#263930" />
      <circle className="signal-light" cx="360" cy="160" r="5" fill="#d2ff90" />
      <Rays x={292} y={122} />
      <g className="signal" fill="none" stroke="#bcebd2" strokeWidth="6" strokeLinecap="round">
        <path d="M349 108Q360 98 371 108" />
        <path d="M337 96Q360 76 383 96" />
        <path d="M325 84Q360 54 395 84" />
      </g>
    </g>
  );
}
