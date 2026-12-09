/* Icons: a few drawn for the default categories (IC) plus the Lucide set from icons.js (LUCIDE). */
const IC={
  food:'<path d="M6 3v6a2 2 0 0 0 4 0V3M8 3v18M18 21V3c-2 1-3 4-3 8h3"/>',
  clothing:'<path d="M9 4L4 6.5l1.5 4.5L8 10.2V20h8v-9.8l2.5.8L20 6.5 15 4c-.4 1.5-1.6 2.5-3 2.5S9.4 5.5 9 4z"/>',
  transit:'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3M16 18v3"/><path stroke-width="2.6" d="M8.5 14.5h.01M15.5 14.5h.01"/>',
  sub:'<path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  telecom:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  shop:'<path d="M5 8h14l-1.2 12H6.2zM9 10V7a3 3 0 0 1 6 0v3"/>',
  game:'<path d="M7.5 7h9a4.5 4.5 0 0 1 4.5 4.5v1a4.5 4.5 0 0 1-8.2 2.6h-1.6A4.5 4.5 0 0 1 3 12.5v-1A4.5 4.5 0 0 1 7.5 7zM7.5 10v4M5.5 12h4"/><path stroke-width="2.6" d="M15.5 11h.01M17.5 13h.01"/>',
  leisure:'<path d="M3 8h18v2.5a1.5 1.5 0 0 0 0 3V16H3v-2.5a1.5 1.5 0 0 0 0-3zM14 8v1.5M14 11.25v1.5M14 14.5V16"/>',
  edu:'<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
  living:'<path d="M4 11.5l8-7 8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5"/>',
  health:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  etc:'<path stroke-width="2.8" d="M6.5 12h.01M12 12h.01M17.5 12h.01"/>'
};
const LUC=typeof LUCIDE==='object'?LUCIDE:{};
const ICON_KEYS=[...Object.keys(IC),...Object.keys(LUC)];
const svgOf=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||LUC[k]||IC.etc}</svg>`;

/* UI glyphs used in generated markup */
const line=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CHEV=line('<path d="M9 5l7 7-7 7"/>');
const UP=line('<path d="M6 15l6-6 6 6"/>',2.2);
const DOWN=line('<path d="M6 9l6 6 6-6"/>',2.2);
const GEAR=line('<path d="M4 7.5h9M19 7.5h1M4 16.5h3M13 16.5h7"/><circle cx="16" cy="7.5" r="2.5"/><circle cx="10" cy="16.5" r="2.5"/>',1.8);
const BACKSPACE=line('<path d="M9 6h11v12H9l-6-6z"/><path d="M12.5 10l4 4M16.5 10l-4 4"/>',1.8);
