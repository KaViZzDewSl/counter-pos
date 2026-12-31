/* ===================== Counter POS — core ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CUR = { sym: 'Rs', dec: 0 };
const rsn = n => CUR.dec ? (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(n || 0).toLocaleString('en-US');
const rs = n => CUR.sym + (CUR.sym.length > 1 ? ' ' : '') + rsn(n);
const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const pad2 = n => String(n).padStart(2, '0');
const isApp = !!(window.tillpos && window.tillpos.raw);
/* benign media/print aborts must never surface as errors */
addEventListener('unhandledrejection', e => { const r = e.reason; if (r && (r.name === 'AbortError' || r.name === 'NotAllowedError')) e.preventDefault(); });

/* ---------------- icons (SF-symbol-like strokes) ---------------- */
const IP = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10', cashier: 'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h6M9 16h3',
  tables: 'M3 9h18M5 9l-1.5 9M19 9l1.5 9M8 9v-3h8v3M7 13h10', live: 'M4 5h16v14H4zM4 9h16M8 13h4M8 16h7',
  history: 'M12 7v5l3 2M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3 4v4.5h4.5', customers: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1.5a4 4 0 0 0-3-3.9M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  reports: 'M4 20V11M10 20V5M16 20v-6M22 20H2', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 10 17l9-10',
  back: 'M15 5l-7 7 7 7', chevron: 'M9 5l7 7-7 7', trash: 'M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13', note: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8h.01', pct: 'M19 5 5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', cash: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01',
  card: 'M3 5h18v14H3zM3 10h18M7 15h4', split: 'M8 3v6l-5 5M16 3v6l5 5M12 9v12', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z', drawer: 'M3 7h18v12H3zM3 12h18M10 15h4M6 7l2-3h8l2 3',
  save: 'M5 3h11l3 3v15H5zM8 3v5h7M8 21v-7h8v7', clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', fire: 'M12 21c4 0 7-3 7-7 0-5-5-7-5-11-2 2-3 4-3 6-1-1-2-2-2-4-3 3-4 6-4 9 0 4 3 7 7 7z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 18l10 5 10-5', move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  palette: 'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-3 3-5c0-4-4-7-9-7zM7.5 11h.01M10 7h.01M15 7h.01', wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  cloud: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 9a4.5 4.5 0 0 1-1 8.9z', download: 'M12 3v12M7 10l5 5 5-5M4 21h16', refresh: 'M20 12a8 8 0 1 1-2.3-5.7L20 8M20 3v5h-5',
  hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v7c0 4-3 8-7 8s-5-2-7-6l-1.5-3a1.5 1.5 0 0 1 2.6-1.5L8 14',
  utensils: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10', bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', bike: 'M5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 15l4-7h5l3 7M9 8h-2M14 8l2-3h2',
  play: 'M7 4l13 8-13 8z', stop: 'M6 6h12v12H6z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', swap: 'M4 7h13l-3-3M20 17H7l3 3',
  phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4', ticket: 'M3 7a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-3a2 2 0 0 0 0-4z',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10'
};
/* New UI uses its own solid icon set (completely different look) */
const IPS = {
  home: 'M12 2.5 1.5 11.2l1.3 1.6L4 11.8V21h6.2v-6.2h3.6V21H20v-9.2l1.2 1 1.3-1.6z',
  cashier: 'M4.5 2h15v20.5l-3.75-2.2L12 22.5l-3.75-2.2-3.75 2.2zM8 6.5V8.5h8V6.5zm0 4.2v2h8v-2zm0 4.2v2h5v-2z',
  tables: 'M1.5 7.5h21V11H20l-1.6 10.5h-2.6L17 11H7l1.2 10.5H5.6L4 11H1.5zM7 13.8h10v2H7z',
  live: 'M8 1.5h8v3.5H8zM4.5 3.5H6.5V7h11V3.5h2V22.5h-15zM8 11v2h8v-2zm0 4.2v2h5.5v-2z',
  history: 'M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21zM10.8 6v7.1l5.3 3.2 1.1-1.8-4.2-2.5V6z',
  customers: 'M9 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zM1 21.5C1 17 4.6 13.5 9 13.5s8 3.5 8 8zM16 11.3a4 4 0 0 0 0-8.3 4.2 4.2 0 0 1 0 8.3zM18.5 21.5h4.5c0-3.6-2.2-6.6-5.4-7.6 1.7 1.9 2.9 4.6 2.9 7.6z',
  reports: 'M2 21h20v1.8H2zM3.5 12h4.2v8H3.5zm6.4-9h4.2v17H9.9zm6.4 6h4.2v11h-4.2z',
  settings: 'M10.2 1.5h3.6l.6 2.8 1.9.8 2.4-1.6 2.6 2.6-1.6 2.4.8 1.9 2.8.6v3.6l-2.8.6-.8 1.9 1.6 2.4-2.6 2.6-2.4-1.6-1.9.8-.6 2.8h-3.6l-.6-2.8-1.9-.8-2.4 1.6-2.6-2.6 1.6-2.4-.8-1.9-2.8-.6v-3.6l2.8-.6.8-1.9-1.6-2.4 2.6-2.6 2.4 1.6 1.9-.8zM12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4z',
  lock: 'M5.5 10V7.5a6.5 6.5 0 0 1 13 0V10h1.5v12.5H4V10zm3 0h7V7.5a3.5 3.5 0 0 0-7 0zm2 4v4.5h3V14z',
  cash: 'M1.5 5.5h21v13h-21zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM4 8v2.2A2.5 2.5 0 0 0 6.2 8zm16 8v-2.2a2.5 2.5 0 0 0-2.2 2.2z',
  card: 'M1.5 4.5h21v15h-21zm0 4v3h21v-3zM5 14.5v2h5v-2z',
  print: 'M6 2h12v5H6zM2 8.5h20v9h-4v4.5H6V17.5H2zm6 6.5v5h8v-5z',
  fire: 'M12 1.5c1 3.5 7.5 6.5 7.5 13A7.5 7.5 0 0 1 4.5 14.5c0-3.3 1.8-5.6 3.6-7.5.2 2.1 1 3.5 2.4 4.3-.4-3.8.3-7 1.5-9.8z',
  user: 'M12 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM3 22.5c0-5 4-8.5 9-8.5s9 3.5 9 8.5z',
  palette: 'M12 1.5C6 1.5 1.5 6 1.5 12s4.5 10.5 10 10.5c1.8 0 2.5-1.2 2.5-2.3 0-1.4-1.2-1.8-.5-3 .7-1.1 2.4-.9 4.2-.9 3 0 4.8-2 4.8-4.6 0-5.4-4.7-10.2-10.5-10.2zM7 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm3-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  star: 'M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7L12 17.8l-6.2 3.3 1.2-7L1.9 9.2l7-1z', bell: 'M12 1.5a7 7 0 0 1 7 7v6l2.5 3.5h-19L5 14.5v-6a7 7 0 0 1 7-7zM9 20h6a3 3 0 0 1-6 0z'
};
let ICONSET = 'line';
const ic = (n, z = 22, sw = 1.8) => ICONSET === 'solid' && IPS[n] ? `<svg class="i is" width="${z}" height="${z}" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="${IPS[n]}"/></svg>`
  : `<svg class="i" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${ICONSET === 'solid' ? sw * 1.25 : sw}" stroke-linecap="${ICONSET === 'solid' ? 'square' : 'round'}" stroke-linejoin="${ICONSET === 'solid' ? 'miter' : 'round'}"><path d="${IP[n] || ''}"/></svg>`;

/* ---------------- data (saved automatically on this PC) ---------------- */
const APPS = {
  cashier: { n: 'Cashier', i: 'cashier', g: ['#4aa3ff', '#1b5fe0'] }, tables: { n: 'Tables', i: 'tables', g: ['#ffb35c', '#f0701a'] },
  live: { n: 'Live Orders', i: 'live', g: ['#4fe0a4', '#119a68'] }, history: { n: 'History', i: 'history', g: ['#ff7aa8', '#c23a6e'] },
  customers: { n: 'Customers', i: 'customers', g: ['#5fd8f2', '#1688ad'] }, reports: { n: 'Reports', i: 'reports', g: ['#a98bff', '#6a43e0'] },
  settings: { n: 'Settings', i: 'settings', g: ['#aab7c8', '#5d6b80'] }
};
const ALL_APPS = Object.keys(APPS);
const DEF_MENU = [['Popular', 'Rice & Curry', 850], ['Popular', 'Chicken Kottu', 1100], ['Popular', 'Hoppers (2)', 240], ['Mains', 'Lamprais', 1400], ['Mains', 'Devilled Chicken', 1250], ['Mains', 'Prawn Curry', 1600], ['Mains', 'Fried Noodles', 950], ['Mains', 'Seafood Fried Rice', 1350], ['Short Eats', 'Fish Cutlet', 120], ['Short Eats', 'Veg Roti', 150], ['Short Eats', 'Chicken Roll', 180], ['Drinks', 'Iced Coffee', 480], ['Drinks', 'King Coconut', 250], ['Drinks', 'Ceylon Tea', 200], ['Drinks', 'Fresh Lime', 320], ['Desserts', 'Watalappan', 420], ['Desserts', 'Curd & Treacle', 380], ['Desserts', 'Chocolate Biscuit Pudding', 450]];
function defaults() {
  const tables = [];
  const g = [[14, 20, 'round', 2], [34, 20, 'round', 2], [54, 20, 'rect', 4], [76, 20, 'rect', 4], [14, 52, 'rect', 4], [36, 52, 'rect', 6], [62, 54, 'round', 4], [84, 54, 'round', 4], [24, 82, 'rect', 2], [52, 82, 'rect', 8]];
  g.forEach(([x, y, shape, seats], i) => tables.push({ id: 'T' + (i + 1), name: 'T' + (i + 1), floor: 'G', x, y, shape, seats, st: i === 1 || i === 2 ? 'Reserved' : 'Available', oid: null, since: 0 }));
  [[20, 30, 'round', 2], [45, 30, 'round', 2], [70, 30, 'round', 4], [25, 70, 'rect', 4], [55, 70, 'rect', 6], [82, 70, 'round', 2]].forEach(([x, y, shape, seats], i) =>
    tables.push({ id: 'R' + (i + 1), name: 'R' + (i + 1), floor: 'R', x, y, shape, seats, st: 'Available', oid: null, since: 0 }));
  return {
    v: 1,
    s: { theme: 'vision', mode: 'auto', layout: 'standard', hand: 'right', accent: '#2f7cf6', wall: 'aurora', clock: 'classic', perf: 'auto', autoLite: false,
      anim: 'full', saverMin: 3, lockMin: 10, sound: true, vol: .6, widgets: true, kbd: 'on',
      svc: 10, margin: 30, name: 'Sample Restaurant', addr: '12 Sample Street, Colombo', phone: '011 000 0000', footer: 'Thank you! Come again.',
      pr: { receipt: 'POS Receipt', kitchen: 'POS Receipt', guest: '', guestUse: 'copy', bar: '', barCats: ['Drinks'], cols: 48, cut: true, kot: 'compact', kotCopies: 1, auto: true, logo: true, drawerCash: true, drawerPin: 0, raw: true, kotOnPlace: true, billOnPay: true },
      opts: { live: 1, skip: 0, itemDisc: 0, retail: 0 }, platforms: { Webshop: 1, 'Uber Eats': 1, PickMe: 1, 'Table Order': 1, Till: 1 },
      homeApps: null },
    users: [
      { id: 'ADM', name: 'Admin', role: 'Outlet Admin', pin: '1234', color: '#2f7cf6', apps: ALL_APPS },
      { id: 'CSH', name: 'Cashier', role: 'Cashier', pin: '1234', color: '#1e9e6a', apps: ['cashier', 'tables', 'live', 'history', 'customers'] },
      { id: 'WTR', name: 'Waiter', role: 'Steward', pin: '1234', color: '#e0701a', apps: ['cashier', 'tables', 'live'] },
      { id: 'SUP', name: 'Support', role: 'Support', pin: '1234', color: '#8b46d6', apps: ['live', 'history', 'customers', 'reports', 'settings'] }
    ],
    menu: DEF_MENU.map(([cat, name, price], i) => ({ id: 'M' + (i + 1), cat, name, price, fav: cat === 'Popular' })),
    catColors: { Popular: '#2f7cf6', Mains: '#e0701a', 'Short Eats': '#1e9e6a', Drinks: '#1688ad', Desserts: '#b83a6c' },
    floors: [{ id: 'G', name: 'Ground floor' }, { id: 'R', name: 'Rooftop terrace' }],
    tables, orders: [], drafts: [], seq: 1000,
    customers: [{ id: 'C1', name: 'Guest Customer', phone: '' }, { id: 'C2', name: 'Nimali S.', phone: '070 000 0001' }, { id: 'C3', name: 'Kasun P.', phone: '070 000 0002' }],
    shift: { id: 221, open: false, in: 0, out: 0, start: 0, by: '', float: 5000 }, shiftH: [], cashlog: [], drawerLog: [], cards: [{ name: 'Card Machine 1', st: 'Online' }],
    coupons: { SAVE10: ['%', 10], WELCOME: ['Rs', 200] }, rest: { logo: null, code: '', cloud: '' }
  };
}
function mergeDeep(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) mergeDeep(a[k], b[k]); else a[k] = b[k]; } return a; }
let DB;
try { const raw = localStorage.getItem('tillpos.v2'); DB = raw ? mergeDeep(defaults(), JSON.parse(raw)) : defaults(); } catch (e) { DB = defaults(); }
if ((DB.v || 1) < 2) { DB.s.kbd = 'on'; DB.v = 2; }
if (DB.v < 3) { if (/^tillpos$/i.test(DB.s.pr.receipt)) DB.s.pr.receipt = 'POS Receipt'; if (/^tillpos$/i.test(DB.s.pr.kitchen)) DB.s.pr.kitchen = 'POS Receipt'; DB.v = 3; }
DB.drawerLog = DB.drawerLog || [];
const ST = () => DB.s;
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('tillpos.v2', JSON.stringify(DB)); } catch (e) {} }, 250); }
addEventListener('beforeunload', () => { try { localStorage.setItem('tillpos.v2', JSON.stringify(DB)); } catch (e) {} });

/* ---------------- sound (all synthesised, no files) ---------------- */
const SFX = {
  ctx: null, out: null, rev: null,
  init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.out = c.createGain(); this.out.gain.value = ST().vol; this.out.connect(c.destination);
    const n = c.sampleRate * 1.6 | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    this.rev = c.createConvolver(); this.rev.buffer = b; const rg = c.createGain(); rg.gain.value = .3; this.rev.connect(rg); rg.connect(this.out);
  },
  ok() { return this.ctx && this.ctx.state === 'running' && ST().sound; },
  o(type, f, t, d, v, f2, rev = 0) {
    const c = this.ctx, os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(f, t); if (f2) os.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); os.connect(g); g.connect(this.out);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.rev); } os.start(t); os.stop(t + d + .05);
  },
  n(t, d, v, f, f2, q = 1) {
    const c = this.ctx, len = Math.max(1, c.sampleRate * d | 0), b = c.createBuffer(1, len, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t); s.stop(t + d);
  },
  play(k) {
    if (!this.ok()) return; const t = this.ctx.currentTime;
    switch (k) {
      case 'tap': this.o('sine', 1400, t, .05, .1, 900); break;
      case 'key': this.o('triangle', 1700, t, .03, .07); break;
      case 'add': this.o('sine', 880, t, .09, .12, 1320); this.o('sine', 1320, t + .05, .12, .08, 1760, .2); break;
      case 'remove': this.o('sine', 700, t, .1, .1, 400); break;
      case 'open': this.n(t, .28, .08, 500, 2600, .8); this.o('sine', 380, t, .2, .05, 700); break;
      case 'close': this.n(t, .22, .07, 2600, 500, .8); break;
      case 'nav': this.n(t, .18, .06, 900, 2400, .9); break;
      case 'ok': [659, 831, 988, 1319].forEach((f, i) => this.o('sine', f, t + i * .075, .35, .07, 0, .4)); break;
      case 'bad': this.o('square', 220, t, .12, .05); this.o('square', 196, t + .14, .14, .05); break;
      case 'unlock': this.o('sine', 523, t, .5, .08, 0, .5); this.o('sine', 784, t + .08, .5, .07, 0, .5); this.o('sine', 1046, t + .16, .6, .07, 0, .6); this.n(t, .6, .05, 800, 4000, .7); break;
      case 'brand': { // short Counter chime: airy whoosh, soft low hit, rising glass chord
        this.n(t, .7, .07, 300, 3800, 1.2); this.o('sine', 70, t + .22, .9, .32, 40);
        [523.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => this.o('sine', f, t + .24 + i * .06, 1.6, .05, 0, .6));
        this.o('triangle', 2093, t + .55, .5, .025, 0, .6); break;
      }
      case 'lock': this.o('sine', 900, t, .08, .1, 500); this.n(t, .05, .08, 3000, 3000, 3); break;
      case 'drawer': this.n(t, .05, .2, 1800, 1800, 2); this.n(t + .06, .5, .1, 300, 160, .7); this.o('sine', 120, t + .05, .35, .12, 80); break;
      case 'print': for (let i = 0; i < 18; i++) this.n(t + i * .045, .035, .05, 2400 + Math.random() * 800, 0, 3); break;
      case 'intro': {
        this.n(t, 1.6, .12, 220, 4800, 1.4); this.o('sine', 110, t, 1.7, .05, 440);
        const L = t + 1.6; this.o('sine', 80, L, 1.3, .4, 38); [523.3, 659.3, 784, 987.8].forEach((f, i) => this.o('sine', f, L + .02 + i * .07, 2.4, .045, 0, .6));
        [1046, 1318, 1568, 2093].forEach((f, i) => this.o('sine', f, t + 2.2 + i * .06, .5, .03, 0, .5)); break;
      }
    }
  }
};
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { SFX.init(); if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume(); }, { capture: true }));
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-s]') || e.target.closest('button,.tap'); if (!b) return;
  const k = b.dataset.s || 'tap'; if (k !== 'none') setTimeout(() => SFX.play(k), 0);
}, true);

/* ---------------- appearance: theme · mode · layout · hand · performance ---------------- */
const THEMES = {
  vision: { n: 'Vision', d: 'Glass, depth and motion — inspired by visionOS' },
  pro: { n: 'Professional', d: 'Clean, calm and dense — for busy service' },
  espresso: { n: 'Espresso', d: 'Warm restaurant tones with soft light' },
  midnight: { n: 'Midnight', d: 'True black, high contrast, easy on the eyes' },
  classic: { n: 'Classic', d: 'Old-school simple boxes — just works, no effects' },
  ocean: { n: 'Ocean', d: 'Cool teal glass over a calm lagoon' },
  sunset: { n: 'Sunset', d: 'Warm coral glass for evening service' },
  mint: { n: 'Mint', d: 'Fresh, light and airy — cafés and juice bars' },
  mono: { n: 'Mono', d: 'Black and white, sharp and minimal' }
};
const THEME_WALL = { espresso: 'espresso', ocean: 'lagoon', sunset: 'sunset' }, THEME_ACC = { espresso: '#d9893c', ocean: '#14b8c8', sunset: '#ff6a55', mint: '#12a37a' };
const NOWALL = ['pro', 'classic', 'midnight', 'mint', 'mono'];
const HOMES = { auto: 'Auto', orbs: 'visionOS', squircle: 'iOS', cards: 'Cards', tiles: 'Tiles', dock: 'Dock', minimal: 'Minimal', neon: 'Neon', desktop: 'Desktop' };
function homeStyleEff() { const s = ST(); if (s.homeStyle && s.homeStyle !== 'auto') return s.homeStyle; if (s.layout === 'work') return 'tiles';
  return { espresso: 'squircle', pro: 'cards', mint: 'cards', midnight: 'neon', mono: 'neon', classic: 'desktop' }[s.theme] || 'orbs'; }
const WALLS = { aurora: 'Aurora', city: 'City lights', espresso: 'Espresso', dusk: 'Dusk', ocean: 'Ocean', lagoon: 'Lagoon', sunset: 'Sunset', forest: 'Forest', night: 'Night', graphite: 'Graphite', mist: 'Mist', rose: 'Rose', sand: 'Sand' };
const CLOCKS = { classic: 'Classic', stacked: 'Stacked', analog: 'Analog', digital: 'Digital', minimal: 'Minimal', flip: 'Flip', ring: 'Rings', word: 'Words', neon: 'Neon', bold: 'Bold' };
function isDark() {
  const m = ST().mode; if (m === 'dark') return true; if (m === 'light') return false;
  const h = new Date().getHours(); return h >= 18 || h < 6;
}
function applyLook() {
  const s = ST(), r = document.documentElement;
  r.dataset.theme = s.theme; r.dataset.mode = s.theme === 'midnight' ? 'dark' : isDark() ? 'dark' : 'light'; r.dataset.layout = s.layout; r.dataset.hand = s.hand;
  ICONSET = s.layout === 'work' ? 'solid' : 'line'; CUR.sym = s.currency || 'Rs'; CUR.dec = /^(rs|lkr|රු)/i.test(CUR.sym) ? 0 : 2; r.style.setProperty('--logo', `url(${DB.rest.logo || ASSET.logo})`);
  r.style.setProperty('--acc', s.accent === '#2f7cf6' && THEME_ACC[s.theme] ? THEME_ACC[s.theme] : s.theme === 'mono' && s.accent === '#2f7cf6' ? (isDark() ? '#f2f2f2' : '#111111') : s.accent);
  const lite = s.perf === 'lite' || (s.perf === 'auto' && s.autoLite) || s.theme === 'classic';
  document.body.classList.toggle('lite', lite);
  document.body.classList.toggle('noanim', s.anim === 'off' || s.theme === 'classic');
  document.body.classList.toggle('blur', s.perf === 'max');
  let w = NOWALL.includes(s.theme) ? '' : (!s.wallSet && THEME_WALL[s.theme] ? THEME_WALL[s.theme] : s.wall);
  if (w && !s.wallSet && s.theme === 'vision' && (w === 'aurora')) w = isDark() ? 'aurora' : 'mist';
  if (!ASSET['w_' + w]) w = 'aurora';
  r.dataset.walltone = ['mist', 'rose', 'sand'].includes(w) ? 'light' : 'dark';
  r.style.setProperty('--wall', w ? `url(${ASSET['w_' + w]})` : 'none'); r.style.setProperty('--wallb', w ? `url(${ASSET['w_' + w + '_b']})` : 'none');
  const H = document.getElementById('home'); if (H) H.dataset.hs = homeStyleEff();
  if (SFX.out) SFX.out.gain.value = s.vol;
}
setInterval(() => { if (ST().mode === 'auto') applyLook(); }, 60000);
/* auto performance: measure real frame times once; slow PC -> Lite */
const PERF = {
  run() {
    if (ST().perf !== 'auto' || ST().autoLite || this.done) return; this.done = true;
    const d = []; let last = 0; const t0 = performance.now();
    const f = now => { if (last) d.push(now - last); last = now; if (now - t0 < 4000) return requestAnimationFrame(f);
      d.sort((a, b) => a - b); const p50 = d[d.length >> 1] || 16, p90 = d[(d.length * .9) | 0] || 16;
      if (p50 > 22 || p90 > 45) { ST().autoLite = true; save(); applyLook(); toast('Smooth mode on — effects simplified for this PC'); } };
    requestAnimationFrame(f);
  }
};
/* animation helper: respects “animations off” */
function anim(el, kf, o) { if (!el || document.body.classList.contains('noanim')) return { finished: Promise.resolve(), onfinish: null, cancel() {} }; return el.animate(kf, o); }
const SPRING = 'cubic-bezier(.2,1.25,.35,1)', EASE = 'cubic-bezier(.32,.72,0,1)';

/* ---------------- toast / modal / sheet ---------------- */
let toastT;
function toast(msg, kind = '') {
  const t = $('#toast'); t.className = 'toast ' + kind; t.innerHTML = (kind === 'bad' ? ic('x', 18) : kind === 'ok' ? ic('check', 18) : '') + `<span>${esc(msg)}</span>`;
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
}
const MODAL = { stack: [] };
function modal(html, { cls = '', onClose = null, wide = false } = {}) {
  const host = $('#modals'), wrap = document.createElement('div');
  wrap.className = 'mwrap'; wrap.innerHTML = `<div class="mback"></div><div class="mcard surface ${wide ? 'wide' : ''} ${cls}">${html}</div>`;
  host.appendChild(wrap); MODAL.stack.push({ wrap, onClose });
  wrap.querySelector('.mback').addEventListener('click', () => closeModal());
  const card = wrap.querySelector('.mcard');
  anim(wrap.querySelector('.mback'), [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  anim(card, [{ opacity: 0, transform: 'translateY(40px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: SPRING });
  SFX.play('open'); kbAttach(card);
  return card;
}
function closeModal(all) {
  const m = MODAL.stack.pop(); if (!m) return; kbHide();
  const card = m.wrap.querySelector('.mcard');
  anim(m.wrap.querySelector('.mback'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  const a = anim(card, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px) scale(.96)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
  a.finished.then(() => m.wrap.remove()); if (m.onClose) m.onClose();
  if (all && MODAL.stack.length) closeModal(true);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && MODAL.stack.length) closeModal(); });
function confirmBox(title, text, okLabel, fn, danger = true) {
  const c = modal(`<div class="mhead"><h3>${esc(title)}</h3></div><p class="muted">${esc(text)}</p><div class="mrow"><button class="b" onclick="closeModal()">Cancel</button><button class="b ${danger ? 'danger' : 'pri'}" id="cfOk">${esc(okLabel)}</button></div>`);
  c.querySelector('#cfOk').onclick = () => { closeModal(); fn(); };
}

/* ---------------- on-screen keyboard: modern, springy, and the UI lifts above it ---------------- */
const KB = { el: null, input: null, shift: 0, layer: 'abc', num: false, lastTouch: 0, lift: null, rep: 0 };
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') KB.lastTouch = Date.now(); }, true);
function kbAttach(root) { $$('input:not([type=color]):not([type=range]):not([type=checkbox]):not([type=file]),textarea', root || document).forEach(i => { if (!i._kb) { i._kb = 1; i.addEventListener('focus', () => kbShow(i)); } }); }
const KBL = {
  abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'], ['123', '@', 'space', '.', '⏎']],
  sym: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', 'Rs', '&', '@', '"'], ['#+=', '.', ',', '?', '!', "'", '%', '+', '⌫'], ['ABC', '_', 'space', '*', '⏎']],
  num: [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', '⌫']]
};
function kbShow(input) {
  const m = ST().kbd; if (m === 'off' || (m === 'auto' && Date.now() - KB.lastTouch > 900)) return;
  const was = KB.el.classList.contains('on'); KB.input = input;
  KB.num = input.inputMode === 'decimal' || input.inputMode === 'numeric' || input.type === 'number'; KB.layer = KB.num ? 'num' : 'abc';
  KB.shift = !KB.num && !input.value ? 1 : 0; kbRender();
  KB.el.classList.toggle('numpad', KB.num); KB.el.classList.add('on'); document.body.classList.add('kbon');
  if (!was) anim(KB.el, [{ transform: 'translate(-50%,105%)' }, { transform: 'translate(-50%,0)' }], { duration: 520, easing: SPRING });
  requestAnimationFrame(() => kbLift(input));
}
/* move the screen (or the dialog) up just enough that the field sits above the keyboard */
function kbLift(input) {
  const kh = KB.el.offsetHeight + 24, r = input.getBoundingClientRect(), limit = innerHeight - kh;
  const box = input.closest('.mcard') || input.closest('.scr') || document.body;
  if (box.id === 'shell') { // screens: shrink to the space above the keyboard so nothing is hidden behind it
    document.documentElement.style.setProperty('--kbh', (KB.el.offsetHeight + 8) + 'px'); document.body.classList.add('kbfit');
    setTimeout(() => { if (typeof moveInd === 'function') moveInd(true); if (UI.app === 'tables' && typeof setCam === 'function') { fitStage(); setCam(); } input.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); return;
  }
  if (KB.lift && KB.lift !== box) kbDrop();
  const cur = box._lift || 0, need = r.bottom + 12 - limit + cur;
  const target = Math.max(0, Math.min(need, r.top + cur - 70));
  if (Math.abs(target - cur) < 2) return;
  box.style.transition = 'transform .5s cubic-bezier(.2,1.1,.35,1)'; box.style.transform = target ? `translateY(${-target}px)` : ''; box._lift = target; KB.lift = target ? box : null;
}
function kbDrop() { if (document.body.classList.contains('kbfit')) { document.body.classList.remove('kbfit'); setTimeout(() => typeof moveInd === 'function' && moveInd(true), 30); } const b = KB.lift; if (!b) return; b.style.transform = ''; b._lift = 0; KB.lift = null; setTimeout(() => { if (!b._lift) b.style.transition = ''; }, 520); }
function kbHide() {
  if (!KB.el || !KB.el.classList.contains('on')) return; kbDrop(); KB.input = null; document.body.classList.remove('kbon');
  const a = anim(KB.el, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,110%)' }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)' });
  a.finished.then(() => { if (!KB.input) KB.el.classList.remove('on'); }); if (document.body.classList.contains('noanim')) KB.el.classList.remove('on');
}
function kbRender() {
  const L = KBL[KB.layer], up = KB.shift && KB.layer === 'abc';
  const lab = k => k === 'space' ? 'space' : k === '⏎' ? (KB.input && KB.input.tagName === 'TEXTAREA' ? 'return' : 'done') : k === '⇧' ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="${KB.shift ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4 4 12h4v7h8v-7h4z"/></svg>${KB.shift === 2 ? '<i class="caps"></i>' : ''}`
    : k === '⌫' ? `<svg width="24" height="22" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M8 5h14v14H8l-6-7zM12 9l6 6M18 9l-6 6"/></svg>` : up ? k.toUpperCase() : k;
  KB.el.innerHTML = `<div class="kbar"><span class="kpv">${KB.input && KB.input.placeholder ? esc(KB.input.placeholder) : ''}</span><button class="kx" data-k="hide" aria-label="Hide keyboard"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></div>`
    + L.map(r => `<div class="kr">${r.map(k => `<button class="key ${k.length > 1 && k !== 'Rs' || '⇧⌫⏎'.includes(k) ? 'fn' : ''} ${k === 'space' ? 'space' : ''} ${k === '⏎' ? 'done' : ''} ${KB.shift && k === '⇧' ? 'lit' : ''}" data-k="${esc(k)}">${lab(k)}</button>`).join('')}</div>`).join('') + '<i class="kpop"></i>';
}
function kbType(k) {
  const inp = KB.input; if (!inp) return;
  if (k === 'hide') { inp.blur(); kbHide(); return; }
  if (k === '⇧') { const now = Date.now(); KB.shift = KB.shift ? (now - (KB.lastShift || 0) < 350 ? 2 : 0) : 1; KB.lastShift = now; kbRender(); return; }
  if (k === '123' || k === 'ABC' || k === '#+=') { KB.layer = k === 'ABC' ? 'abc' : 'sym'; kbRender(); return; }
  if (k === '⏎') { if (inp.tagName === 'TEXTAREA') k = '\n'; else { inp.dispatchEvent(new Event('change', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); inp.blur(); kbHide(); return; } }
  let v = inp.value, s = inp.selectionStart ?? v.length, e = inp.selectionEnd ?? v.length;
  if (k === '⌫') { if (s === e && s > 0) s--; v = v.slice(0, s) + v.slice(e); }
  else { let ch = k === 'space' ? ' ' : (KB.shift && KB.layer === 'abc' ? k.toUpperCase() : k); if (KB.num && ch === '.' && v.includes('.')) return; v = v.slice(0, s) + ch + v.slice(e); s += ch.length; if (KB.shift === 1) { KB.shift = 0; kbRender(); } }
  if (inp.maxLength > 0 && v.length > inp.maxLength) return;
  inp.value = v; try { inp.setSelectionRange(s, s); } catch (x) {}
  if (KB.layer === 'abc' && !KB.shift && /[.!?]\s$/.test(v)) { KB.shift = 1; kbRender(); }
  inp.dispatchEvent(new Event('input', { bubbles: true }));
}
function kbInit() {
  KB.el = $('#kbd');
  KB.el.addEventListener('pointerdown', e => {
    const b = e.target.closest('.key,.kx'); e.preventDefault(); if (!b) return; const k = b.dataset.k;
    b.classList.add('dn'); SFX.play('key');
    if (b.classList.contains('key') && !b.classList.contains('fn') && !b.classList.contains('space')) { const p = KB.el.querySelector('.kpop'), r = b.getBoundingClientRect(), kr = KB.el.getBoundingClientRect();
      p.textContent = b.textContent; p.style.left = (r.left - kr.left + r.width / 2) + 'px'; p.style.top = (r.top - kr.top) + 'px'; p.classList.add('on'); }
    kbType(k);
    if (k === '⌫') { clearTimeout(KB.rep); KB.rep = setTimeout(function rp() { kbType('⌫'); KB.rep = setTimeout(rp, 70); }, 420); }
  });
  const up = () => { clearTimeout(KB.rep); $$('.key.dn,.kx.dn', KB.el).forEach(x => x.classList.remove('dn')); const p = KB.el.querySelector('.kpop'); if (p) p.classList.remove('on'); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => KB.el.addEventListener(ev, up));
  document.addEventListener('pointerdown', e => { if (KB.input && !e.target.closest('#kbd,input,textarea')) kbHide(); }, true);
  document.addEventListener('focusin', e => { if (KB.input && e.target.matches('input,textarea') && e.target !== KB.input && KB.el.classList.contains('on')) kbShow(e.target); });
  addEventListener('resize', () => { if (KB.input) kbLift(KB.input); });
}

/* ---------------- idle: screensaver + auto-lock ---------------- */
const IDLE = { last: Date.now(), saver: false };
['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, () => { IDLE.last = Date.now(); if (IDLE.saver) Saver.stop(); }, { capture: true, passive: true }));
setInterval(() => {
  const s = ST(), idle = (Date.now() - IDLE.last) / 60000;
  if (IS_CD || UI.screen === 'splash' || UI.busy) return;
  if (UI.user && s.lockMin && idle >= s.lockMin && UI.screen !== 'lock' && !MODAL.stack.length) { Saver.stop(); lockNow(); return; }
  if (s.saverMin && idle >= s.saverMin && !IDLE.saver && !MODAL.stack.length) Saver.start();
}, 5000);

/* ---------------- totals ---------------- */
function totals(o) {
  const st = o.cart.reduce((a, c) => a + c.price * c.q, 0);
  const f = d => d ? (d[0] === '%' ? st * d[1] / 100 : d[1]) : 0;
  const dv = Math.min(st, f(o.disc) + f(o.cp));
  const svp = o.type === 'Dine In' ? ST().svc : 0, sv = (st - dv) * svp / 100;
  return { st, dv, svp, sv, total: st - dv + sv };
}
