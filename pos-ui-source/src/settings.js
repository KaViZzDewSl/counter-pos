/* ===================== Settings (split view) ===================== */
const SET = { sec: 'look', printers: null };
const SECS = [
  ['General', [['look', 'Appearance', 'palette', '#2f7cf6'], ['home', 'Home & Lock', 'home', '#8b46d6'], ['perf', 'Performance', 'fire', '#e0701a']]],
  ['Store', [['printers', 'Printers & Drawer', 'print', '#1e9e6a'], ['dual', 'Dual screen', 'swap', '#0aa5b5'], ['platforms', 'Uber & PickMe', 'bike', '#111827'], ['menu', 'Menu', 'utensils', '#c23a6e'], ['floor', 'Floor plan', 'map', '#d68a12'], ['orders', 'Orders & Charges', 'receipt', '#1688ad']]],
  ['Business', [['rest', 'Restaurant', 'star', '#b8860b'], ['users', 'Users & Passcodes', 'user', '#5d6b80'], ['cloud', 'Cloud sync', 'cloud', '#2f7cf6'], ['data', 'Backup & Data', 'save', '#4a5568'], ['about', 'About', 'bell', '#1b5fe0']]]
];
const ACCENTS = ['#2f7cf6', '#1e9e6a', '#e0701a', '#d6336c', '#8b46d6', '#0aa5b5', '#d9893c', '#e5484d', '#111827'];
const opt = (t, s, ctl) => `<div class="opt"><div class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>${ctl}</div>`;
const sw = (k, v) => `<div class="sw ${v ? 'on' : ''}" data-sw="${k}"></div>`;
const getP = k => k.split('.').reduce((a, x) => a && a[x], ST());
const setP = (k, v) => { const ks = k.split('.'), last = ks.pop(); ks.reduce((a, x) => a[x], ST())[last] = v; };
VIEWS.settings = pg => {
  pg.innerHTML = `<div class="ph"><h1>Settings</h1></div><div class="set"><nav class="snav surface">${SECS.map(([g, l]) => `<h5>${g}</h5>${l.map(([k, n, i, c]) => `<button data-sec="${k}" class="${SET.sec === k ? 'on' : ''}"><span class="si" style="background:${c}">${ic(i, 17, 2)}</span>${n}</button>`).join('')}`).join('')}</nav><div class="spane surface scroll" id="spane"></div></div>`;
  $('.snav', pg).onclick = e => { const b = e.target.closest('[data-sec]'); if (!b) return; SET.sec = b.dataset.sec; $$('.snav button', pg).forEach(x => x.classList.toggle('on', x === b)); paneRender(true); };
  paneRender();
};
function paneRender(animate) {
  const p = $('#spane'); if (!p) return; p.innerHTML = PANES[SET.sec](); p.scrollTop = 0; kbAttach(p); $$('.ckm[data-ck]', p).forEach(e => mountClock(e, e.dataset.ck));
  const gs = $('#gfxS', p); if (gs) window.tillpos.gfx().then(m => { gs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === m)); segInit(gs, v => window.tillpos.gfx(v).then(() => confirmBox('Restart the POS?', 'The graphics engine changes after a restart.', 'Restart now', () => window.tillpos.relaunch(), false))); });
  $$('.seg[data-k]', p).forEach(s => segInit(s, v => { setP(s.dataset.k, isNaN(v) || v === '' ? v : +v); save(); afterSet(s.dataset.k); }));
  if (animate) { anim(p, [{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EASE }); staggerIn(p, 12); }
  p.onclick = e => {
    const s = e.target.closest('[data-sw]'); if (s) { const k = s.dataset.sw; setP(k, !getP(k)); s.classList.toggle('on', !!getP(k)); save(); afterSet(k); return; }
    const a = e.target.closest('[data-act]'); if (a) ACTS[a.dataset.act](a);
  };
  p.onchange = e => { const i = e.target.closest('[data-in]'); if (!i) return; let v = i.value; if (i.type === 'number' || i.inputMode === 'decimal') v = parseFloat(v) || 0; setP(i.dataset.in, v); save(); afterSet(i.dataset.in); };
}
function afterSet(k) {
  if (/^(theme|mode|accent|layout|hand|wall|perf|anim)$/.test(k)) { if (k === 'perf') { ST().autoLite = false; PERF.done = false; } themeFade(); if (k === 'layout' || k === 'hand') { renderRail(); setTimeout(() => moveInd(true), 50); } const sec = SET.sec; setTimeout(() => { if (UI.app === 'settings' && (k === 'layout' || k === 'theme')) { refresh(); } }, 30); }
  if (k === 'vol' || k === 'currency') applyLook();
  if (k === 'cloudOn') { if (ST().cloudOn) Sync.start(); else { Sync.stop(); Sync.st = 'off'; } setTimeout(() => SET.sec === 'cloud' && paneRender(), 800); }
  if (k === 'dual') { if (ST().dual) Dual.open(); else Dual.close(); }
  if (k === 'pr.barCatsTx') ST().pr.barCats = String(ST().pr.barCatsTx).split(',').map(x => x.trim()).filter(Boolean);
}
const segK = (k, opts) => `<div class="seg" data-k="${k}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(getP(k)) === String(v) ? 'on' : ''}">${l}</button>`).join('')}<i class="pill"></i></div>`;
const PANES = {
  look() {
    const s = ST(), W = k => `background:url(${ASSET['w_' + k]}) center/cover`;
    const pv = { vision: W('aurora'), pro: 'background:#eef0f3', espresso: W('espresso'), midnight: 'background:#000', classic: 'background:#d8d8d2', ocean: W('lagoon'), sunset: W('sunset'), mint: 'background:#eef6f2', mono: 'background:#f7f7f7' };
    const card = { vision: 'rgba(255,255,255,.28)', pro: '#fff', espresso: 'rgba(60,40,26,.6)', midnight: '#1a1a1e', classic: '#f4f4f0', dg: '#fff', ocean: 'rgba(10,40,54,.55)', sunset: 'rgba(48,24,44,.5)', mint: '#fff', mono: '#fff' };
    const acc = { vision: '#2f7cf6', pro: '#2f7cf6', espresso: '#d9893c', midnight: '#2f7cf6', classic: '#1d5cc0', dg: '#1e74d8', ocean: '#14b8c8', sunset: '#ff6a55', mint: '#12a37a', mono: '#111' };
    return `<h2>Appearance</h2><p>Make the till look the way your restaurant feels.</p>
      <label class="lb">Theme</label><div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button class="th ${s.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}"><div class="pv" style="${pv[k]}"><i style="left:8px;top:8px;bottom:8px;width:16px;background:${card[k]};border-radius:${k === 'classic' ? 2 : 10}px"></i><i style="left:30px;top:8px;right:60px;height:20px;background:${card[k]}${k === 'mono' || k === 'dg' || k === 'mint' ? ';box-shadow:0 0 0 1px rgba(0,0,0,.08)' : ''}"></i><i style="right:14px;bottom:14px;width:30px;height:9px;border-radius:5px;background:${acc[k]};z-index:2"></i><i style="left:30px;top:34px;right:60px;bottom:8px;background:${card[k]};opacity:.8"></i><i style="right:8px;top:8px;bottom:8px;width:46px;background:${card[k]}"></i></div><b>${t.n}</b><small>${t.d}</small></button>`).join('')}</div>
      <div class="grp">${opt('Light / dark', 'Auto switches to dark after 6 PM', segK('mode', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]))}
        ${opt('Accent colour', '', `<div class="sws">${ACCENTS.map(c => `<button data-act="acc" data-v="${c}" class="${s.accent === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>`)}</div>
      <label class="lb">Layout</label><div class="grp">${opt('Interface', 'Standard = floating visionOS style · New UI = workbench with top bar and paper receipt', segK('layout', [['standard', 'Standard'], ['work', 'New UI']]))}
        ${opt('Hand', 'Right moves the cart, search and menu bar to the right side; Left mirrors everything', segK('hand', [['right', 'Right hand'], ['left', 'Left hand']]))}</div>
      <label class="lb">Sound</label><div class="grp">${opt('Sound effects', 'Taps, payments, printing', sw('sound', s.sound))}${opt('Volume', '', `<input type="range" min="0" max="1" step=".05" value="${s.vol}" data-in="vol" style="width:220px">`)}${opt('Intro voice', 'Says “Counter” when the app opens', sw('introVoice', s.introVoice !== false))}</div>`;
  },
  home() {
    const s = ST();
    return `<h2>Home & Lock screen</h2><p>Customise Home like a phone — long-press any app on Home to rearrange or hide it.</p>
      <label class="lb">Clock style</label><div class="cks">${Object.entries(CLOCKS).map(([k, n]) => `<button class="ckc ${s.clock === k ? 'on' : ''}" data-act="clock" data-v="${k}"><div class="ckm" data-ck="${k}"></div><span>${n}</span></button>`).join('')}</div>
      <label class="lb">Home style</label><div class="hss">${Object.entries(HOMES).map(([k, n]) => `<button class="hsc ${(s.homeStyle || 'auto') === k ? 'on' : ''}" data-act="hstyle" data-v="${k}"><i class="hsp hs-${k}"><b></b><b></b><b></b><b></b></i><span>${n}</span></button>`).join('')}</div>
      <label class="lb">Wallpaper <span class="muted">(glass themes — inside apps it is blurred automatically)</span></label><div class="walls">${Object.entries(WALLS).map(([k, n]) => `<button class="wl ${s.wall === k ? 'on' : ''}" data-act="wall" data-v="${k}" style="background-image:url(${ASSET['w_' + k]})"><span>${n}</span></button>`).join('')}</div>
      <div class="grp">${opt('Widgets on Home', "Today's sales, open orders, tables", sw('widgets', s.widgets))}${opt('Restore hidden apps', (s.hiddenApps || []).length + ' hidden', `<button class="b sm" data-act="unhide">Show all</button>`)}${opt('Reset app order', '', `<button class="b sm" data-act="resetOrder">Reset</button>`)}</div>
      <label class="lb">Idle</label><div class="grp">${opt('Screensaver after', 'Counter logo animation when the till is idle', segK('saverMin', [[0, 'Off'], [1, '1 min'], [3, '3 min'], [5, '5 min'], [10, '10 min']]))}
        ${opt('Auto-lock after', 'Passcode needed again', segK('lockMin', [[0, 'Never'], [5, '5 min'], [10, '10 min'], [30, '30 min']]))}${opt('Preview', '', `<button class="b sm" data-act="saver">Screensaver</button> <button class="b sm" data-act="lock">Lock now</button>`)}</div>`;
  },
  perf() {
    const s = ST(); return `<h2>Performance</h2><p>The POS measures this PC on first start and switches to Smooth mode automatically on slow hardware.</p>
      <div class="grp">${opt('Graphics', `Auto = decides by itself${s.autoLite ? ' (currently using Smooth)' : ''} · Smooth = lightest, for old POS terminals · Max = adds live glass blur`, segK('perf', [['auto', 'Auto'], ['lite', 'Smooth'], ['full', 'Full'], ['max', 'Max']]))}
        ${opt('Animations', 'Off = instant screens (Classic theme always uses off)', segK('anim', [['full', 'On'], ['off', 'Off']]))}
        ${opt('On-screen keyboard', 'Auto shows it when you tap a field with a finger', segK('kbd', [['auto', 'Auto'], ['on', 'Always'], ['off', 'Off']]))}
        ${opt('Re-test this PC', '', `<button class="b sm" data-act="retest">Run test</button>`)}${isApp && window.tillpos.gfx ? opt('Graphics engine (Windows app)', 'Safe fixes coloured stripes near the taskbar on some PCs · Fast forces the GPU · CPU for very old drivers — restarts the app', `<div class="seg" id="gfxS">${[['safe', 'Safe'], ['fast', 'Fast'], ['cpu', 'CPU']].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}<i class="pill"></i></div>`) : ''}</div>`;
  },
  printers() {
    const p = ST().pr, list = SET.printers || [], names = list.map(x => x.name);
    const sel = (k, none) => `<select class="inp" data-in="pr.${k}">${none ? `<option value="" ${!p[k] ? 'selected' : ''}>— none —</option>` : ''}${[...new Set([...names, p[k]].filter(Boolean))].map(n => `<option ${n === p[k] ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    if (!SET.printers && isApp) detectPrinters(true).then(() => { if (SET.sec === 'printers') paneRender(); });
    const has = n => names.some(x => pnorm(x) === pnorm(n)), card = (n, role, d) => `<div class="prc ${has(n) ? 'on' : ''}"><span class="prd">${ic('print', 22)}</span><b>${n}</b><small>${role}</small><span class="badge ${has(n) ? 'ok' : ''}">${isApp ? (has(n) ? 'Connected' : 'Not found') : 'Windows app'}</span><em>${d}</em></div>`;
    return `<h2>Printers & Cash drawer</h2><p>The till's built-in 80 mm printer is <b>POS Receipt</b> — it prints receipts and, if there is no kitchen printer, kitchen tickets too. Add a LAN / Wi-Fi / Bluetooth kitchen printer in Windows and name it <b>POS Kitchen</b>; an extra printer is <b>POS Guest</b>. The POS finds them automatically.</p>
      <div class="prcs">${card(PN.pos, 'Built-in · receipts', 'Cash drawer is plugged in here')}${card(PN.kot, 'Kitchen · KOT', 'LAN · Wi-Fi · Bluetooth')}${card(PN.guest, 'Extra printer', 'Guest copy or bar tickets')}</div>
      ${isApp ? `<button class="b pri" data-act="scan">${ic('refresh', 18)}Find printers automatically</button> <span class="muted" style="margin-left:8px">${list.length} printers in Windows</span>` : `<div class="grp" style="padding:12px 16px;background:color-mix(in srgb,var(--warn) 14%,transparent)"><b>Browser mode</b><br><small class="muted">Automatic printer finding, silent printing and the cash drawer work in the Windows app. Here, tickets open the print dialog.</small></div>`}
      <label class="lb">Assigned printers</label>
      <div class="grp">${opt('Receipt printer', 'Customer bill, reports, cash drawer', isApp ? sel('receipt') : `<input class="inp" data-in="pr.receipt" value="${esc(p.receipt)}">`)}
        ${opt('Kitchen printer', 'Kitchen order tickets — POS Kitchen if connected, otherwise POS Receipt', isApp ? sel('kitchen') : `<input class="inp" data-in="pr.kitchen" value="${esc(p.kitchen)}">`)}
        ${opt('Guest printer', 'POS Guest', isApp ? sel('guest', true) : `<input class="inp" data-in="pr.guest" value="${esc(p.guest || '')}" placeholder="none">`)}
        ${opt('Guest printer prints', '', segK('pr.guestUse', [['copy', 'Bill copy'], ['bar', 'Bar tickets'], ['off', 'Nothing']]))}
        ${opt('Bar / drinks categories', 'Sent to the guest printer when “Bar tickets” is on', `<input class="inp" data-in="pr.barCatsTx" value="${esc((p.barCats || ['Drinks']).join(', '))}">`)}
        ${opt('Paper width', '', segK('pr.cols', [[48, '80 mm'], [32, '58 mm']]))}</div>
      <label class="lb">Kitchen ticket</label><div class="grp">${opt('Ticket size', 'Compact uses about half the paper of a normal ticket', segK('pr.kot', [['compact', 'Compact'], ['normal', 'Large']]))}
        ${opt('Copies', '', segK('pr.kotCopies', [[1, '1'], [2, '2'], [3, '3']]))}${opt('Print when order is sent', '', sw('pr.kotOnPlace', p.kotOnPlace))}</div>
      <label class="lb">Receipt</label><div class="grp">${opt('Print receipt after payment', '', sw('pr.billOnPay', p.billOnPay))}${opt('Logo on receipt', '', sw('pr.logo', p.logo))}${opt('Direct (raw) printing', 'ESC/POS — exact length, auto cut. Turn off only if a printer prints garbage', sw('pr.raw', p.raw))}</div>
      <label class="lb">Cash drawer</label><div class="grp">${opt('Open on cash payment', 'Kick pulse through the receipt printer · every opening is logged', sw('pr.drawerCash', p.drawerCash))}${opt('Drawer connector', 'Try pin 5 if pin 2 does not open', segK('pr.drawerPin', [[0, 'Pin 2'], [1, 'Pin 5']]))}
        ${isAdmin() ? opt('Drawer history', 'Who opened it, when, and the balance', `<button class="b sm" data-act="dLog">Open</button>`) : ''}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="b" data-act="tBill">${ic('receipt', 18)}Test receipt</button><button class="b" data-act="tKot">${ic('fire', 18)}Test kitchen</button>${p.guest ? `<button class="b" data-act="tGst">${ic('print', 18)}Test guest</button>` : ''}<button class="b pri" data-act="tDrw" data-s="drawer">${ic('drawer', 18)}Open drawer</button></div>`;
  },
  menu() {
    return `<h2>Menu</h2><p>${DB.menu.length} items in ${cats().length - 1} categories. Long-press an item in Cashier to mark it sold out.</p>
      <div style="display:flex;gap:10px;margin-bottom:10px"><button class="b pri" data-act="mAdd">${ic('plus', 18)}Add item</button><button class="b" data-act="cAdd">${ic('tag', 18)}Category colours</button></div>
      ${cats().slice(1).map(c => `<label class="lb">${esc(c)}</label><div class="grp">${DB.menu.filter(m => m.cat === c).map(m => `<div class="mi"><span class="sq" style="background:${catColor(c)}">${glyph(m.name)}</span><span class="t"><b>${esc(m.name)}${m.out ? ' <span class="badge bad">Sold out</span>' : ''}</b><small>${rs(m.price)}</small></span><button class="b sm" data-act="mEd" data-id="${m.id}">${ic('edit', 16)}</button></div>`).join('')}</div>`).join('')}`;
  },
  floor() {
    return `<h2>Floor plan</h2><p>${DB.floors.length} floors · ${DB.tables.length} tables. Drag tables on the plan to match your restaurant.</p>
      <button class="b pri" data-act="plan">${ic('map', 18)}Open floor plan editor</button>
      <label class="lb">Floors</label><div class="grp">${DB.floors.map((f, i) => `<div class="mi"><span class="sq" style="background:#5d6b80">${i + 1}</span><span class="t"><b>${esc(f.name)}</b><small>${DB.tables.filter(t => t.floor === f.id).length} tables</small></span><button class="b sm" data-act="fRen" data-id="${f.id}">${ic('edit', 16)}</button>${DB.floors.length > 1 ? `<button class="b sm" data-act="fDel" data-id="${f.id}">${ic('trash', 16)}</button>` : ''}</div>`).join('')}</div>
      <button class="b" data-act="fAdd">${ic('plus', 18)}Add floor</button>`;
  },
  orders() {
    const s = ST(); return `<h2>Orders & Charges</h2><p>How orders work on this till.</p>
      <div class="grp">${opt('Service charge (dine-in)', '%', `<input class="inp" style="width:120px" inputmode="decimal" data-in="svc" value="${s.svc}">`)}${opt('Profit margin for reports', '%', `<input class="inp" style="width:120px" inputmode="decimal" data-in="margin" value="${s.margin}">`)}
        ${opt('Table required for dine-in', 'Ask for a table before sending', sw('opts.needTable', s.opts.needTable))}${opt('Live orders board', '', sw('opts.live', s.opts.live))}</div>
      <label class="lb">Coupons</label><div class="grp">${Object.entries(DB.coupons).map(([k, [t, v]]) => `<div class="mi"><span class="sq" style="background:#1e9e6a">${ic('tag', 16)}</span><span class="t"><b>${esc(k)}</b><small>${t === '%' ? v + '% off' : rs(v) + ' off'}</small></span><button class="b sm" data-act="cpDel" data-id="${esc(k)}">${ic('trash', 16)}</button></div>`).join('')}</div>
      <button class="b" data-act="cpAdd">${ic('plus', 18)}Add coupon</button>
      <label class="lb">Order platforms</label><div class="grp">${Object.keys(s.platforms).map(k => opt(esc(k), '', sw('platforms.' + k, s.platforms[k]))).join('')}</div>`;
  },
  rest() {
    const s = ST(); return `<h2>Restaurant</h2><p>Shown on Home, the lock screen and printed receipts.</p>
      <div class="grp">${opt('Name', '', `<input class="inp" data-in="name" value="${esc(s.name)}">`)}${opt('Address', '', `<input class="inp" data-in="addr" value="${esc(s.addr)}">`)}${opt('Phone', '', `<input class="inp" data-in="phone" value="${esc(s.phone)}">`)}${opt('Receipt footer', '', `<input class="inp" data-in="footer" value="${esc(s.footer)}">`)}${opt('Currency', 'Rs, £, $, € … (Rs = no decimals)', `<input class="inp" style="width:120px" data-in="currency" value="${esc(s.currency || 'Rs')}">`)}</div>
      <label class="lb">Card machines</label><div class="grp">${DB.cards.map(c => opt(esc(c.name), '', `<span class="badge ok">${c.st}</span>`)).join('')}</div>`;
  },
  users() {
    return `<h2>Users & Passcodes</h2><p>Each person signs in with a 4-digit passcode. Apps decide what they can open.</p>
      <div class="grp">${DB.users.map(u => `<div class="mi">${avatar(u)}<span class="t"><b>${esc(u.name)}</b><small>${esc(u.role)} · ${u.apps.map(a => APPS[a].n).join(', ')}</small></span><button class="b sm" data-act="uEd" data-id="${u.id}">${ic('edit', 16)}Edit</button></div>`).join('')}</div>
      <button class="b pri" data-act="uAdd">${ic('plus', 18)}Add user</button>`;
  },
  cloud() {
    const st = { off: ['Off', ''], connecting: ['Connecting…', 'warn'], online: ['Online', 'ok'], error: ['Error: ' + Sync.err, 'bad'] }[Sync.st] || ['Off', ''];
    return `<h2>Cloud sync</h2><p>Connects this till to the cloud (your own Firebase project): the <b>waiter mobile app</b> sends orders here (KOT + bill print automatically), the <b>admin panel</b> pushes restaurant name, logo, theme and menu updates, and <b>Uber / PickMe</b> menus are published.</p>
      <div class="grp">${opt('Cloud sync', 'Status', `<span class="badge ${st[1]}">${esc(st[0])}</span>`)}${opt('Use cloud', '', sw('cloudOn', !!ST().cloudOn))}
        ${opt('Restaurant code', 'Created in the admin panel, e.g. flamecrust-hounslow', `<input class="inp" id="fbC" value="${esc(DB.rest.code || '')}" placeholder="restaurant-code">`)}
        ${opt('Print bill for waiter orders', 'Kitchen ticket always prints', sw('pr.waiterBill', ST().pr.waiterBill !== false))}</div>
      <button class="b pri" data-act="fbGo">${ic('cloud', 18)}Save & connect</button> <span class="muted" style="margin-left:10px">${DB.rest.cloud ? 'Last admin update: v' + esc(DB.rest.cloud) : ''}</span>
      <label class="lb">Google Sheet (all sales data)</label><div class="grp">${opt('Apps Script web app URL', 'Orders, items, shifts, cash and drawer are added to the sheet automatically — see the setup guide', `<input class="inp" id="gsU" value="${esc(ST().sheetUrl || '')}" placeholder="https://script.google.com/macros/s/…/exec">`)}
        ${opt('Waiting to upload', (DB.sheetQ || []).length + ' rows', `<button class="b sm" data-act="gsGo">Save & send now</button>`)}</div>
      <label class="lb">Advanced</label><div class="grp">${opt('Use another Firebase project', 'Leave empty for the built-in one', `<input class="inp" id="fbK" value="${esc(fbCfg().apiKey || '')}" placeholder="Web API key"> <input class="inp" id="fbP" style="margin-top:6px" value="${esc(fbCfg().projectId || '')}" placeholder="Project ID">`)}</div>`;
  },
  data() {
    return `<h2>Backup & Data</h2><p>Everything is saved on this PC automatically. Keep a backup file now and then.</p>
      <div class="grp">${opt('Export backup', 'Menu, tables, orders, users and settings as one file', `<button class="b sm" data-act="exp">${ic('download', 16)}Export</button>`)}
        ${opt('Import backup', 'Replaces everything on this till', `<button class="b sm" data-act="imp">Import</button>`)}
        ${opt('Clear order history', DB.orders.length + ' orders stored', `<button class="b sm danger" data-act="clrO">Clear</button>`)}
        ${opt('Factory reset', 'Back to the demo data', `<button class="b sm danger" data-act="reset">Reset</button>`)}</div>`;
  },
  dual() {
    const on = !!ST().dual; return `<h2>Dual screen (customer display)</h2><p>For POS terminals with a second screen facing the customer. It shows a Counter intro while idle, a welcome animation when an order starts, the order and total live, lets the customer choose their table, and plays a thank-you animation after payment.</p>
      <div class="grp">${opt('Customer display', on ? 'On' : 'Off', sw('dual', on))}${opt('Open the customer screen now', isApp ? 'Opens full screen on the second monitor' : 'Opens a window — drag it to the second screen', `<button class="b sm pri" data-act="dualOpen">Open</button>`)}${opt('Close customer screen', '', `<button class="b sm" data-act="dualClose">Close</button>`)}</div>
      <div class="grp" style="padding:14px 16px"><b>Let the customer pick a table</b><br><small class="muted">In Cashier, tap Table › “Customer chooses”. The free tables appear on the customer screen; their choice comes straight back to the order.</small></div>`;
  },
  about() {
    return `<div style="text-align:center;padding:30px 0"><img src="${ASSET.logo}" style="width:120px;height:120px"><h2 style="margin-top:14px">Counter POS</h2><p class="muted">Version 2.0 · ${isApp ? 'Windows app' : 'Browser'}</p>
      <p class="muted" style="max-width:520px;margin:10px auto">Keyboard: F2 search · F8 pay · F9 send to kitchen · Ctrl+H home · Ctrl+L lock · F11 full screen.<br>Touch: swipe up from the bottom edge to go Home · swipe a cart line left to delete · long-press an item to mark it sold out.</p>
      <button class="b pri" data-act="tour">${ic('play', 18)}Replay the guided tour</button><p class="muted">Made by Yuwan Kavindu</p></div>`;
  }
};
const ACTS = {
  theme: b => { ST().theme = b.dataset.v; save(); themeFade(); paneRender(); },
  acc: b => { ST().accent = b.dataset.v; save(); applyLook(); $$('.sws button').forEach(x => x.classList.toggle('on', x === b)); },
  hstyle: b => { ST().homeStyle = b.dataset.v; save(); applyLook(); $$('.hsc').forEach(x => x.classList.toggle('on', x === b)); toast('Home style: ' + HOMES[b.dataset.v], 'ok'); },
  clock: b => { ST().clock = b.dataset.v; save(); $$('.ckc').forEach(x => x.classList.toggle('on', x === b)); },
  wall: b => { const s = ST(); s.wall = b.dataset.v; s.wallSet = true; if (s.theme !== 'vision' && s.theme !== 'espresso') s.theme = 'vision'; save(); applyLook(); $$('.wl').forEach(x => x.classList.toggle('on', x === b)); },
  unhide: () => { ST().hiddenApps = []; save(); renderRail(); toast('All apps visible', 'ok'); paneRender(); },
  resetOrder: () => { ST().homeApps = null; save(); toast('App order reset', 'ok'); },
  saver: () => setTimeout(() => Saver.start(), 200), lock: () => lockNow(),
  retest: () => { ST().autoLite = false; PERF.done = false; ST().perf = 'auto'; save(); applyLook(); PERF.run(); toast('Testing for 4 seconds…'); setTimeout(() => { if (SET.sec === 'perf') paneRender(); if (!ST().autoLite) toast('This PC runs full graphics smoothly', 'ok'); }, 4300); },
  tour: () => { ST().tour = 0; Tour.start(); }, dualOpen: () => { Dual.open(); paneRender(); }, dualClose: () => { Dual.close(); paneRender(); },
  scan: () => detectPrinters(false).then(() => paneRender()), dLog: () => drawerLogView(),
  tGst: () => { const p = ST().pr; sendJob(p.guest, (() => { const t = new Ticket(p.cols); t.center('POS Guest', 0x11, 1); t.center('Test print OK'); t.center(fmtDate(Date.now()) + ' ' + fmtTime(Date.now())); return t.end(); })(), '<div class="t"><div class="c big"><b>POS Guest</b></div><div class="c">Test print OK</div></div>', 'Guest test'); toast('Test sent to ' + p.guest, 'ok'); },
  tBill: () => testPrint('bill'), tKot: () => testPrint('kot'), tDrw: () => openDrawer(true, 'Test from settings'),
  mAdd: () => editMenu(null), mEd: b => editMenu(b.dataset.id),
  cAdd: () => { const m = modal(`<div class="mhead"><h3>Category colours</h3></div>${cats().slice(1).map(c => `<div class="opt" style="padding:8px 0"><div class="t"><b>${esc(c)}</b></div><input type="color" value="${catColor(c)}" data-c="${esc(c)}" style="width:54px;height:36px;border:0;background:none"></div>`).join('')}<div class="mrow"><button class="b pri" onclick="closeModal()">Done</button></div>`);
    m.oninput = e => { const i = e.target.closest('[data-c]'); if (i) { DB.catColors[i.dataset.c] = i.value; save(); } }; },
  plan: () => { TB.edit = true; route('tables'); },
  fAdd: () => { DB.floors.push({ id: 'F' + uid(), name: 'Floor ' + (DB.floors.length + 1) }); save(); paneRender(); },
  fRen: b => { const f = DB.floors.find(x => x.id === b.dataset.id); const m = modal(`<div class="mhead"><h3>Rename floor</h3></div><input class="inp" id="frN" value="${esc(f.name)}"><div class="mrow"><button class="b pri" id="frOk">Save</button></div>`); m.querySelector('#frOk').onclick = () => { f.name = m.querySelector('#frN').value.trim() || f.name; save(); closeModal(); paneRender(); }; },
  fDel: b => { if (DB.tables.some(t => t.floor === b.dataset.id && t.oid)) return toast('Floor has running orders', 'bad'); confirmBox('Delete floor?', 'Its tables are removed too.', 'Delete', () => { DB.tables = DB.tables.filter(t => t.floor !== b.dataset.id); DB.floors = DB.floors.filter(f => f.id !== b.dataset.id); save(); paneRender(); }); },
  cpAdd: () => { const m = modal(`<div class="mhead"><h3>New coupon</h3></div><label class="lb">Code</label><input class="inp" id="cpC" placeholder="SUMMER15"><label class="lb">Type</label>${segHTML('cpT', [['%', 'Percent'], ['Rs', 'Amount']], '%')}<label class="lb">Value</label><input class="inp" id="cpV" inputmode="decimal"><div class="mrow"><button class="b pri" id="cpOk">Add</button></div>`);
    let t = '%'; segInit(m.querySelector('#cpT'), v => t = v); m.querySelector('#cpOk').onclick = () => { const c = m.querySelector('#cpC').value.trim().toUpperCase(), v = parseFloat(m.querySelector('#cpV').value); if (!c || !v) return toast('Fill code and value'); DB.coupons[c] = [t, v]; save(); closeModal(); paneRender(); }; },
  cpDel: b => { delete DB.coupons[b.dataset.id]; save(); paneRender(); },
  uEd: b => editUser(b.dataset.id), uAdd: () => editUser(null),
  fbGo: () => { const k = $('#fbK').value.trim(), p = $('#fbP').value.trim(), c = $('#fbC').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'); if (!c) return toast('Enter the restaurant code', 'bad');
    try { localStorage.setItem('tillfb', JSON.stringify(k && p ? { apiKey: k, projectId: p, code: c } : { code: c })); } catch (e) {} DB.rest.code = c; ST().cloudOn = true; save(); Sync.start().then(() => setTimeout(() => SET.sec === 'cloud' && paneRender(), 1500)); toast('Connecting to cloud…'); },
  gsGo: () => { const u = $('#gsU').value.trim(); if (u && !/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) return toast('Paste the Apps Script “web app” URL', 'bad'); ST().sheetUrl = u; save(); Sync.flush(); toast(u ? 'Google Sheet connected' : 'Google Sheet off', 'ok'); paneRender(); },
  exp: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 1)], { type: 'application/json' })); a.download = `tillpos-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Backup exported', 'ok'); },
  imp: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); if (!d.s || !d.menu) throw 0; DB = mergeDeep(defaults(), d); localStorage.setItem('tillpos.v2', JSON.stringify(DB)); toast('Backup restored', 'ok'); setTimeout(() => location.reload(), 600); } catch (e) { toast('Not a valid backup file', 'bad'); } }; i.click(); },
  clrO: () => confirmBox('Clear all orders?', 'History, reports and running orders will be deleted.', 'Clear', () => { DB.orders = []; DB.drafts = []; DB.tables.forEach(t => { if (t.st === 'Occupied') { t.st = 'Available'; t.oid = null; } }); save(); paneRender(); toast('Orders cleared'); }),
  reset: () => confirmBox('Factory reset?', 'Everything on this till goes back to the demo data.', 'Reset', () => { localStorage.removeItem('tillpos.v2'); location.reload(); })
};
function editMenu(id) {
  const m0 = id ? DB.menu.find(x => x.id === id) : { name: '', price: '', cat: cats()[1] || 'Mains', fav: false };
  const m = modal(`<div class="mhead"><h3>${id ? 'Edit item' : 'New item'}</h3></div><label class="lb">Name</label><input class="inp" id="emN" value="${esc(m0.name)}"><label class="lb">Price (Rs)</label><input class="inp" id="emP" inputmode="decimal" value="${m0.price}">
    <label class="lb">Category</label><input class="inp" id="emC" value="${esc(m0.cat)}" list="emCl"><datalist id="emCl">${cats().slice(1).map(c => `<option>${esc(c)}</option>`).join('')}</datalist>
    <div class="mrow">${id ? `<button class="b danger" id="emD">${ic('trash', 18)}</button>` : ''}<button class="b" onclick="closeModal()">Cancel</button><button class="b pri" id="emOk">Save</button></div>`);
  if (id) m.querySelector('#emD').onclick = () => { DB.menu.splice(DB.menu.indexOf(m0), 1); save(); closeModal(); paneRender(); };
  m.querySelector('#emOk').onclick = () => { const n = m.querySelector('#emN').value.trim(), p = parseFloat(m.querySelector('#emP').value), c = m.querySelector('#emC').value.trim() || 'Other'; if (!n || !(p >= 0)) return toast('Enter name and price', 'bad');
    Object.assign(m0, { name: n, price: p, cat: c }); if (!id) { m0.id = 'M' + uid(); DB.menu.push(m0); } if (!DB.catColors[c]) DB.catColors[c] = ACCENTS[Object.keys(DB.catColors).length % ACCENTS.length]; save(); closeModal(); paneRender(); };
}
function editUser(id) {
  const u = id ? DB.users.find(x => x.id === id) : { name: '', role: 'Cashier', pin: '', color: ACCENTS[DB.users.length % ACCENTS.length], apps: ['cashier', 'tables', 'live'] }; const apps = new Set(u.apps);
  const m = modal(`<div class="mhead"><h3>${id ? 'Edit user' : 'New user'}</h3></div><label class="lb">Name</label><input class="inp" id="euN" value="${esc(u.name)}"><label class="lb">Role</label><input class="inp" id="euR" value="${esc(u.role)}">
    <label class="lb">Passcode (4 digits)</label><input class="inp" id="euP" inputmode="decimal" maxlength="4" value="" placeholder="${id ? 'Leave empty to keep' : '0000'}">
    <label class="lb">Can open</label><div style="display:flex;flex-wrap:wrap;gap:8px" id="euA">${ALL_APPS.map(a => `<button class="b sm ${apps.has(a) ? 'pri' : ''}" data-a="${a}">${APPS[a].n}</button>`).join('')}</div>
    <div class="mrow">${id && DB.users.length > 1 ? `<button class="b danger" id="euD">${ic('trash', 18)}</button>` : ''}<button class="b" onclick="closeModal()">Cancel</button><button class="b pri" id="euOk">Save</button></div>`);
  m.querySelector('#euA').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; apps.has(b.dataset.a) ? apps.delete(b.dataset.a) : apps.add(b.dataset.a); b.classList.toggle('pri'); };
  if (m.querySelector('#euD')) m.querySelector('#euD').onclick = () => { if (u.id === UI.user.id) return toast('You cannot delete yourself', 'bad'); DB.users.splice(DB.users.indexOf(u), 1); save(); closeModal(); paneRender(); };
  m.querySelector('#euOk').onclick = () => { const n = m.querySelector('#euN').value.trim(), p = m.querySelector('#euP').value.trim(); if (!n) return toast('Enter a name');
    if (p && !/^\d{4}$/.test(p)) return toast('Passcode must be 4 digits', 'bad'); if (!id && !p) return toast('Set a passcode', 'bad');
    if (apps.has('settings') === false && u.id === UI.user.id && UI.user.apps.includes('settings')) return toast('Keep Settings for yourself', 'bad');
    Object.assign(u, { name: n, role: m.querySelector('#euR').value.trim() || 'Staff', apps: ALL_APPS.filter(a => apps.has(a)) }); if (p) u.pin = p; if (!id) { u.id = 'U' + uid(); DB.users.push(u); } save(); closeModal(); paneRender(); renderRail(); };
}
/* ---------------- cloud (Firebase, same as the previous app) ---------------- */
function fbCfg() { try { return JSON.parse(localStorage.getItem('tillfb')) || {}; } catch (e) { return {}; } }
function loadJS(u) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function cloudConnect(code) {
  const c = fbCfg(); if (!c.apiKey || !code) return;
  try {
    if (!window.firebase) { const b = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-'; await loadJS(b + 'app-compat.js'); await loadJS(b + 'firestore-compat.js'); }
    if (!firebase.apps.length) firebase.initializeApp({ apiKey: c.apiKey, authDomain: c.projectId + '.firebaseapp.com', projectId: c.projectId });
    firebase.firestore().doc('published/' + code).onSnapshot(d => { if (!d.exists) { SFX.play('bad'); return toast('Restaurant code not found', 'bad'); } applyCloud(d.data()); toast('Menu synced: ' + d.data().name, 'ok'); }, () => toast('Cloud permission error', 'bad'));
  } catch (e) { toast('Cloud not reachable — working offline', 'bad'); }
}
function applyCloud(d) {
  const s = ST(); if (d.name) s.name = d.name; DB.rest.logo = d.logo || null; DB.rest.cloud = d.version || ''; if (d.color) s.accent = d.color; if (d.svc != null) s.svc = +d.svc;
  if (Array.isArray(d.menu) && d.menu.length) { const old = Object.fromEntries(DB.menu.map(m => [m.cat + '|' + m.name, m])); DB.menu = d.menu.map((m, i) => ({ id: 'M' + (i + 1), cat: m.cat || 'Menu', name: m.name, price: +m.price, fav: !!(old[m.cat + '|' + m.name] || {}).fav, out: !!(old[m.cat + '|' + m.name] || {}).out }));
    cats().slice(1).forEach((c, i) => { if (!DB.catColors[c]) DB.catColors[c] = ACCENTS[i % ACCENTS.length]; }); }
  save(); applyLook(); buildLogoRaster(); if (UI.screen === 'shell') refresh(); else if (UI.screen === 'home') renderHome();
}
