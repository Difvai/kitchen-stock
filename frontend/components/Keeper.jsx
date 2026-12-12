import React from 'react';
import './keeper.css';

export default function Keeper() {
  return (
    <g stroke="#252921" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path className="keeper-tail" d="M-21 -23C-69 -8 -84 -53 -104 -31S-95 -6 -91 -16" fill="none" stroke="#ed9e8b" strokeWidth="5" />
      <g fill="#efa894">
        <path className="keeper-foot" d="M-19 -15Q-27 2 -19 0H-3Q0 -7 -12 -8L-10 -16Z" />
        <path className="keeper-foot" d="M6 -14L5 0H24Q27 -7 16 -9L15 -16Z" />
      </g>
      <g className="keeper-body">
        <path fill="#aaa99e" d="M-7 -67Q-37 -45 -26 -15Q-5 -3 23 -16L15 -60Z" />
        <path fill="#559774" d="M-16 -57L-12 -43L21 -47L27 -14Q1 -6 -25 -15L-28 -39L-22 -40L-23 -54Z" />
        <path fill="#316650" strokeWidth="1.5" d="M-4 -34L17 -36L17 -23Q6 -16 -3 -22Z" />
        <circle cx="-10" cy="-39" r="3" fill="#ffda86" stroke="none" />
        <circle cx="18" cy="-97" r="21" fill="#aea99e" />
        <circle cx="18" cy="-97" r="14" fill="#f3aa99" stroke="none" />
        <path fill="#c6c3b9" d="M-30 -74C-28 -113 18 -115 31 -88Q35 -79 49 -78C53 -47 1 -42 -20 -56Q-32 -62 -30 -74Z" />
        <path fill="#fff1d7" stroke="none" d="M-10 -60Q-2 -76 17 -70L45 -76Q42 -52 10 -53Q-5 -53 -10 -60" />
        <g className="keeper-ear">
          <circle cx="-26" cy="-93" r="26" fill="#b9b7ac" />
          <circle cx="-26" cy="-93" r="18" fill="#f4aa97" stroke="none" />
          <path d="M-38 -93Q-34 -107 -22 -103" fill="none" stroke="#ffcebd" />
        </g>
        <ellipse cx="0" cy="-69" rx="8" ry="4" fill="#e99c88" stroke="none" />
        <g className="keeper-eye">
          <ellipse cx="15" cy="-83" rx="6" ry="8" fill="#22251f" />
          <circle cx="17" cy="-86" r="2.5" fill="white" stroke="none" />
        </g>
        <path d="M6 -96Q12 -100 17 -97M25 -63Q30 -60 34 -65" fill="none" />
        <path d="M40 -78Q46 -86 54 -80Q56 -74 48 -70Z" fill="#392f30" />
        <path d="M27 -72L3 -76M26 -69L6 -65" strokeWidth="1.5" />
      </g>
    </g>
  );
}
