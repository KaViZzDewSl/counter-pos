/* ===================== Operations: printers (POS Receipt · POS Kitchen · POS Guest), cash drawer log, shifts ===================== */
const PN = { pos: 'POS Receipt', kot: 'POS Kitchen', guest: 'POS Guest' };
const pnorm = n => String(n || '').toLowerCase().replace(/[\s_\-.]+/g, '');
const isAdmin = (u = UI.user) => !!u && (u.apps.includes('settings') || /admin|manager|owner/i.test(u.role));

/* find the Counter printers that Windows has installed and assign them automatically */
async function detectPrinters(silent) {
  if (!isApp || !window.tillpos.printers) return null;
  let list = []; try { list = await window.tillpos.printers() || []; } catch (e) {}
  SET.printers = list; const p = ST().pr, by = k => list.find(x => pnorm(x.name) === pnorm(k)) || list.find(x => pnorm(x.name).includes(pnorm(k)));
  const pos = by(PN.pos) || by('pos'), kot = by(PN.kot), guest = by(PN.guest), def = list.find(x => x.isDefault);
  const before = JSON.stringify([p.receipt, p.kitchen, p.guest]);
  if (pos) p.receipt = pos.name; else if (!list.find(x => x.name === p.receipt) && def) p.receipt = def.name;
  p.kitchen = kot ? kot.name : (list.find(x => x.name === p.kitchen && p.kitchen !== PN.kot) ? p.kitchen : p.receipt);
  p.guest = guest ? guest.name : ''; p.found = { pos: !!pos, kot: !!kot, guest: !!guest, n: list.length, at: Date.now() };
  save();
  if (!silent || before !== JSON.stringify([p.receipt, p.kitchen, p.guest])) {
    const msg = `Receipt → ${p.receipt || '—'} · Kitchen → ${p.kitchen || '—'}${p.guest ? ' · Guest → ' + p.guest : ''}`;
    toast(pos ? msg : `“${PN.pos}” not found — using ${p.receipt || 'no printer'}`, pos ? 'ok' : 'bad');
  }
  return list;
}

/* ---------------- cash drawer with an audit log (admin can see it) ---------------- */
function drawerBalance() { try { return shiftSummary().expect; } catch (e) { return 0; } }
async function openDrawer(manual, reason, order) {
  const p = ST().pr; SFX.play('drawer');
  const rec = { ts: Date.now(), by: UI.user ? UI.user.name : '—', byId: UI.user ? UI.user.id : '', reason: reason || (manual ? 'No sale' : 'Cash sale'), order: order || '', balance: Math.round(drawerBalance()), shift: DB.shift.id, ok: true };
  DB.drawerLog = DB.drawerLog || []; DB.drawerLog.push(rec); if (DB.drawerLog.length > 3000) DB.drawerLog.splice(0, 500); save();
  if (typeof Sync !== 'undefined') Sync.sheet('drawer', { date: fmtDate(rec.ts), time: fmtTime(rec.ts), by: rec.by, reason: rec.reason, order: rec.order, balance: rec.balance, shift: rec.shift });
  let ok = false, err = '';
  if (isApp && window.tillpos.drawer) { const r = await window.tillpos.drawer(p.receipt, p.drawerPin || 0); ok = !!(r && r.ok); err = r && r.err; }
  else if (window.tillpos && window.tillpos.openDrawer) ok = await window.tillpos.openDrawer();
  else { if (manual) toast('Drawer opens from the Windows app (through printer “' + p.receipt + '”) — logged'); return; }
  rec.ok = ok; save();
  if (ok) { if (manual) toast('Cash drawer opened', 'ok'); } else toast('Drawer: ' + (err || 'no response from ' + p.receipt), 'bad');
}
function drawerAsk() {
  const m = modal(`<div class="mhead"><h3>Open cash drawer</h3></div><p class="muted">Every opening is saved with your name and the drawer balance.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px" id="drR">${['No sale', 'Give change', 'Check cash', 'Refund', 'Other'].map(r => `<button class="b big" data-r="${r}">${r}</button>`).join('')}</div>`);
  m.querySelector('#drR').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; closeModal(); openDrawer(true, b.dataset.r); };
}
function drawerLogView() {
  if (!isAdmin()) return toast('Only an admin can see the drawer history', 'bad');
  const L = (DB.drawerLog || []).slice().reverse();
  modal(`<div class="mhead"><h3>Cash drawer history</h3><span class="badge info">Admin only</span><button class="b ic sm" onclick="closeModal()">${ic('x', 18)}</button></div>
    <div class="scroll" style="max-height:62vh"><table class="tb"><tr><th>Date & time</th><th>Opened by</th><th>Reason</th><th class="r">Balance in drawer</th><th class="r">Shift</th></tr>
    ${L.length ? L.map(r => `<tr><td>${fmtDate(r.ts)} ${fmtTime(r.ts)}</td><td>${esc(r.by)}</td><td>${esc(r.reason)}${r.order ? ' #' + esc(r.order) : ''}${r.ok === false ? ' <span class="badge bad">failed</span>' : ''}</td><td class="r">${rs(r.balance)}</td><td class="r">#${r.shift}</td></tr>`).join('') : '<tr><td colspan="5" class="muted">No drawer openings yet.</td></tr>'}</table></div>`, { wide: true });
}

/* ---------------- shifts ---------------- */
function needShift(fn) { if (DB.shift.open) return fn(); startShiftSheet(fn); }
function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function startShiftSheet(after) {
  const u = UI.user; let fl = String(DB.shift.float || 0);
  const m = modal(`<div class="ss-grid"><div><div class="ss-hero">${avatar(u, 'big')}<h2>${greet()}, ${esc(u.name.split(' ')[0])}</h2><p class="muted">Welcome back! Start shift <b>#${DB.shift.open ? DB.shift.id : (DB.shift.end ? DB.shift.id : DB.shift.id)}</b> to take orders.</p></div>
    <label class="lb">Opening cash in the drawer (float)</label><div class="pay mini"><div><div class="ent" id="ssV">${rs(+fl)}</div></div></div>
    <div class="qcash" id="ssQ">${(CUR.dec ? [0, 50, 100, 200] : [0, 2000, 5000, 10000]).map(v => `<button class="b" data-q="${v}">${v ? rsn(v) : 'None'}</button>`).join('')}</div>
    <div class="mrow"><button class="b big" id="ssL">Later</button><button class="b big ok" id="ssGo" style="flex:2">${ic('play', 20)}Start shift</button></div></div>
    <div class="keys" id="ssK">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map(k => `<button data-k="${k}" data-s="key">${k}</button>`).join('')}</div></div>`, { wide: true, cls: 'ss' });
  const draw = () => m.querySelector('#ssV').textContent = rs(+fl || 0);
  m.querySelector('#ssQ').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { fl = b.dataset.q; draw(); } };
  m.querySelector('#ssK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; fl = k === '⌫' ? fl.slice(0, -1) : (fl === '0' ? '' : fl) + k; fl = fl.slice(0, 8); draw(); };
  m.querySelector('#ssL').onclick = () => { closeModal(); Tour.maybe(); };
  m.querySelector('#ssGo').onclick = () => {
    const id = DB.shift.id;
    DB.shift = { id, open: true, in: 0, out: 0, start: Date.now(), by: u.name, byId: u.id, float: +fl || 0 }; save();
    if (typeof Sync !== 'undefined') Sync.sheet('shift', { event: 'start', id, by: u.name, float: +fl || 0, ts: Date.now() });
    closeModal(); SFX.play('ok'); toast(`Shift #${id} started — have a great shift!`, 'ok'); openDrawer(false, 'Shift start · float');
    if (UI.screen === 'home') renderHome(); else refresh(); after ? after() : Tour.maybe();
  };
}
/* the person's own work for the shift (or the day) */
function staffStats(uName, since) {
  const os = DB.orders.filter(o => o.ts >= since && (o.by === uName || o.cashier === uName));
  const taken = os.filter(o => o.by === uName && o.st !== 'Void'), paid = DB.orders.filter(o => o.paid && o.cashier === uName && (o.paidTs || o.ts) >= since && o.st !== 'Void');
  const items = {}; taken.forEach(o => o.cart.forEach(l => items[l.name] = (items[l.name] || 0) + l.q));
  return { taken: taken.length, paid: paid.length, sales: paid.reduce((a, o) => a + totals(o).total, 0), cash: paid.reduce((a, o) => a + (o.pay ? o.pay.cash : 0), 0), card: paid.reduce((a, o) => a + (o.pay ? o.pay.card : 0), 0),
    voids: os.filter(o => o.st === 'Void').length, disc: taken.reduce((a, o) => a + totals(o).dv, 0), items: Object.entries(items).sort((a, b) => b[1] - a[1]), drawer: (DB.drawerLog || []).filter(r => r.ts >= since && r.by === uName).length };
}
function endShiftSheet() {
  if (!DB.shift.open) return toast('No shift is open');
  const sh = shiftSummary(); let cnt = '';
  const m = modal(`<div class="mhead"><h3>End shift #${DB.shift.id}</h3><span class="muted">started ${fmtTime(DB.shift.start)} by ${esc(DB.shift.by)}</span></div>
    <div class="kv" style="grid-template-columns:repeat(3,1fr)"><div><small>Sales</small><b>${rs(sh.sales)}</b></div><div><small>Orders paid</small><b>${sh.n}</b></div><div><small>Expected cash</small><b>${rs(sh.expect)}</b></div></div>
    <label class="lb">Count the cash in the drawer</label><div class="pay mini"><div><div class="ent" id="esV">${rs(0)}</div></div></div>
    <div class="keys" id="esK" style="margin-top:8px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map(k => `<button data-k="${k}" data-s="key">${k}</button>`).join('')}</div>
    <div class="mrow"><button class="b big" onclick="closeModal()">Cancel</button><button class="b big danger" id="esGo" style="flex:2">${ic('stop', 20)}End shift & show report</button></div>`, { cls: 'mid' });
  const draw = () => { const v = +cnt || 0, d = v - sh.expect; m.querySelector('#esV').innerHTML = rs(v) + (cnt ? ` <small style="font-size:15px;color:${Math.abs(d) < 1 ? 'var(--ok)' : 'var(--bad)'}">${d >= 0 ? '+' : ''}${rsn(d)}</small>` : ''); };
  m.querySelector('#esK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; cnt = (k === '⌫' ? cnt.slice(0, -1) : cnt + k).replace(/^0+/, '').slice(0, 9); draw(); };
  m.querySelector('#esGo').onclick = () => {
    const counted = cnt === '' ? sh.expect : +cnt, staff = {};
    DB.users.forEach(u => { const s = staffStats(u.name, DB.shift.start); if (s.taken || s.paid) staff[u.name] = s; });
    const rec = { ...DB.shift, end: Date.now(), closedBy: UI.user.name, ...sh, counted, diff: counted - sh.expect, staff };
    DB.shiftH.push(rec); DB.shift = { id: DB.shift.id + 1, open: false, in: 0, out: 0, start: 0, by: '', float: DB.shift.float, end: rec.end }; save();
    if (typeof Sync !== 'undefined') Sync.sheet('shift', { event: 'end', id: rec.id, by: rec.closedBy, sales: rec.sales, cash: rec.cash, card: rec.card, counted, diff: rec.diff, ts: rec.end });
    closeModal(); printReport('Z', rec); openDrawer(false, 'Shift end · count'); shiftReport(rec);
  };
}
/* animated end-of-shift report, with the person's own day work */
function shiftReport(rec) {
  rec.staff = rec.staff || {}; const me = UI.user.name, my = rec.staff[me] || staffStats(me, rec.start), hrs = (rec.end - rec.start) / 36e5;
  const m = modal(`<div class="rp-hero"><svg class="done-ck" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><path d="M36 62l16 16 32-36"/></svg>
      <h2>Shift #${rec.id} closed</h2><p class="muted">${fmtDate(rec.start)} · ${fmtTime(rec.start)} – ${fmtTime(rec.end)} · ${hrs.toFixed(1)} h · closed by ${esc(rec.closedBy)}</p></div>
    <label class="lb">Your work today, ${esc(me.split(' ')[0])}</label>
    <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:6px">${[['Orders taken', my.taken], ['Payments', my.paid], ['Your sales', rs(my.sales)], ['Drawer opens', my.drawer]].map(([a, b]) => `<div class="kpi surface rp-k"><small>${a}</small><b>${b}</b></div>`).join('')}</div>
    ${my.items.length ? `<div class="muted" style="font-size:13px;margin-bottom:12px">Most sold by you: ${my.items.slice(0, 4).map(([n, q]) => esc(n) + ' × ' + q).join(' · ')}</div>` : ''}
    <label class="lb">Shift totals</label><div class="grp" style="padding:8px 16px">
      ${[['Opening float', rec.float], ['Cash sales', rec.cash], ['Card sales', rec.card], ['Cash in', rec.inn], ['Cash out', rec.out], ['Refunds', rec.refunds], ['Expected cash', rec.expect], ['Counted cash', rec.counted]].map(([a, b]) => `<div class="tr" style="color:var(--tx);padding:4px 0"><span>${a}</span><span>${rs(b)}</span></div>`).join('')}
      <div class="tr tot" style="font-size:20px"><span>Difference</span><span style="color:${Math.abs(rec.diff) < 1 ? 'var(--ok)' : 'var(--bad)'}">${rec.diff >= 0 ? '+' : ''}${rs(rec.diff)}</span></div></div>
    ${Object.keys(rec.staff).length ? `<label class="lb">Team</label><table class="tb"><tr><th>Staff</th><th class="r">Orders</th><th class="r">Payments</th><th class="r">Sales</th></tr>${Object.entries(rec.staff).map(([n, s]) => `<tr><td>${esc(n)}</td><td class="r">${s.taken}</td><td class="r">${s.paid}</td><td class="r">${rs(s.sales)}</td></tr>`).join('')}</table>` : ''}
    <div class="mrow"><button class="b big" id="rpP">${ic('print', 20)}Print again</button><button class="b big pri" id="rpOk" style="flex:2">Done</button></div>`, { cls: 'mid' });
  $$('.rp-k', m).forEach((k, i) => anim(k, [{ opacity: 0, transform: 'translateY(20px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 300 + i * 80, easing: SPRING, fill: 'backwards' }));
  m.querySelector('#rpP').onclick = () => printReport('Z', rec);
  m.querySelector('#rpOk').onclick = () => { closeModal(); if (UI.screen === 'shell') refresh(); else renderHome(); };
}
function shiftHistory() {
  const H = DB.shiftH.slice().reverse();
  const m = modal(`<div class="mhead"><h3>Shift history</h3><button class="b ic sm" onclick="closeModal()">${ic('x', 18)}</button></div><div class="scroll" style="max-height:60vh"><table class="tb"><tr><th>Shift</th><th>Opened</th><th>Closed</th><th class="r">Sales</th><th class="r">Diff</th><th></th></tr>
    ${H.length ? H.map((r, i) => `<tr><td>#${r.id}</td><td>${fmtDate(r.start)} ${fmtTime(r.start)}<br><small class="muted">${esc(r.by)}</small></td><td>${fmtTime(r.end)}<br><small class="muted">${esc(r.closedBy)}</small></td><td class="r">${rs(r.sales)}</td><td class="r" style="color:${Math.abs(r.diff) < 1 ? 'var(--ok)' : 'var(--bad)'}">${rsn(r.diff)}</td><td class="r"><button class="b sm" data-i="${i}">View</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted">No closed shifts yet.</td></tr>'}</table></div>`, { wide: true });
  m.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { closeModal(); shiftReport(H[+b.dataset.i]); } };
}
