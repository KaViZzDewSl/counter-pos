/* ===================== Live orders · History · Customers · Reports ===================== */
const LV = { f: 'All' };
const lineList = o => `<ul>${o.cart.slice(0, 5).map(l => `<li><b>${l.q}×</b>${esc(l.name)}${l.note ? ` <span style="color:var(--acc)">· ${esc(l.note)}</span>` : ''}</li>`).join('')}${o.cart.length > 5 ? `<li>+ ${o.cart.length - 5} more</li>` : ''}</ul>`;
function elapsedCls(ts) { const m = (Date.now() - ts) / 60000; return m > 25 ? 'late' : m > 12 ? 'mid' : ''; }
VIEWS.live = pg => {
  const open = DB.orders.filter(o => o.st !== 'Void' && !(o.st === 'Served' && o.paid)).filter(o => LV.f === 'All' || o.type === LV.f);
  const col = (st, title, color, acts) => { const l = open.filter(o => o.st === st).sort((a, b) => a.ts - b.ts);
    return `<div class="col surface"><h4><span class="dot" style="color:${color}"></span>${title}<span class="badge">${l.length}</span></h4><div class="scroll">${l.length ? l.map(o => `<div class="oc" data-o="${o.id}">
      <div class="r"><b>#${o.no}</b><span class="badge ${o.paid ? 'ok' : 'warn'}">${o.paid ? 'Paid' : 'Unpaid'}</span><span class="tm ${elapsedCls(o.ts)}" data-ts="${o.ts}">${ago(o.ts)}</span></div>
      <div class="muted" style="font-size:13px;margin-top:3px">${esc(o.type)}${o.table ? ' · Table ' + esc(tableName(o.table)) : ''} · ${esc(o.by)} · ${rs(totals(o).total)}</div>${lineList(o)}${o.note ? `<div style="font-size:13px;color:var(--warn)">${ic('note', 14)} ${esc(o.note)}</div>` : ''}
      <div class="acts">${acts(o)}</div></div>`).join('') : `<div class="empty">${ic('check', 34)}<small>Nothing here</small></div>`}</div></div>`; };
  pg.innerHTML = `<div class="ph"><h1>Live Orders</h1>${segHTML('lvF', [['All', 'All'], ['Dine In', 'Dine in'], ['Takeaway', 'Takeaway'], ['Delivery', 'Delivery']], LV.f)}</div>
    <div class="cols">${col('Preparing', 'Preparing', '#f0a020', o => `<button class="b sm" data-a="kot">${ic('print', 16)}</button>${o.paid ? '' : `<button class="b sm" data-a="add">${ic('edit', 16)}Edit</button>`}<button class="b sm pri" data-a="ready">Ready</button>`)}
      ${col('Ready', 'Ready to serve', '#22b07d', o => `<button class="b sm" data-a="back">${ic('undo', 16)}</button>${o.paid ? '' : `<button class="b sm" data-a="pay">Pay</button>`}<button class="b sm pri" data-a="served">Served</button>`)}
      ${col('Served', 'Served · awaiting payment', '#2f7cf6', o => `<button class="b sm" data-a="add">${ic('edit', 16)}Edit</button><button class="b sm" data-a="bill">${ic('print', 16)}Bill</button><button class="b sm ok" data-a="pay">Pay</button>`)}</div>`;
  segInit($('#lvF', pg), v => { LV.f = v; refresh(); });
  pg.onclick = e => { const b = e.target.closest('[data-a]'), c = e.target.closest('.oc'); if (!b || !c) return; const o = DB.orders.find(x => x.id === c.dataset.o), k = b.dataset.a;
    const move = st => { o.st = st; save(); const r = c.getBoundingClientRect(); anim(c, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.9) translateX(30px)' }], { duration: 220, fill: 'forwards' }).finished.then(() => { refresh(); const n = $(`.oc[data-o="${o.id}"]`); if (n) n.classList.add('enter'); }); if (document.body.classList.contains('noanim')) refresh(); };
    if (k === 'ready') { move('Ready'); SFX.play('ok'); } if (k === 'back') move('Preparing'); if (k === 'served') { move('Served'); }
    if (k === 'pay') paySheet(o); if (k === 'kot') printKOT(o, o.cart, false, true); if (k === 'bill') printBill(o); if (k === 'add') loadOrder(o.id); };
};
setInterval(() => { if (UI.app === 'live' && UI.screen === 'shell') $$('.oc .tm[data-ts]').forEach(t => { t.textContent = ago(+t.dataset.ts); t.className = 'tm ' + elapsedCls(+t.dataset.ts); }); }, 15000);

/* ---------------- history ---------------- */
const HS = { q: '', f: 'Today', sel: null };
VIEWS.history = pg => {
  const now = Date.now(), within = o => HS.f === 'Today' ? isToday(o.ts) : HS.f === 'Week' ? now - o.ts < 7 * 864e5 : true;
  const list = DB.orders.filter(within).filter(o => !HS.q || String(o.no).includes(HS.q) || custName(o.cust).toLowerCase().includes(HS.q.toLowerCase())).sort((a, b) => b.ts - a.ts);
  if (!HS.sel || !list.find(o => o.id === HS.sel)) HS.sel = list[0] && list[0].id;
  pg.innerHTML = `<div class="ph"><h1>History</h1><span class="sub">${list.length} orders</span></div>
    <div class="split"><div class="list surface"><div class="lh"><div class="fld" style="flex:1">${ic('search', 18)}<input id="hsQ" placeholder="Order no or customer" value="${esc(HS.q)}"></div>${segHTML('hsF', [['Today', 'Today'], ['Week', '7 days'], ['All', 'All']], HS.f)}</div>
      <div class="scroll" id="hsL">${list.length ? list.map(o => `<button class="row ${o.id === HS.sel ? 'on' : ''}" data-o="${o.id}"><span class="t"><b>#${o.no} · ${esc(o.type)}${o.table ? ' · ' + esc(tableName(o.table)) : ''}</b><small>${fmtDate(o.ts)} ${fmtTime(o.ts)} · ${esc(custName(o.cust))}</small></span>
        <span class="v">${rs(totals(o).total)}<small>${o.st === 'Void' ? '<span class="badge bad">Void</span>' : o.paid ? (o.pay ? o.pay.m : 'Paid') : '<span class="badge warn">Unpaid</span>'}</small></span></button>`).join('') : `<div class="empty">${ic('history', 40)}<b>No orders</b></div>`}</div></div>
      <div class="det surface" id="hsD"></div></div>`;
  segInit($('#hsF', pg), v => { HS.f = v; refresh(); });
  const q = $('#hsQ', pg); q.oninput = () => { HS.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { refresh(); const n = $('#hsQ'); n.focus(); n.setSelectionRange(99, 99); }, 300); };
  $('#hsL', pg).onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; HS.sel = b.dataset.o; $$('#hsL .row').forEach(x => x.classList.toggle('on', x === b)); hsDetail(); };
  hsDetail(pg);
};
function hsDetail(pg) {
  const d = $('#hsD', pg), o = DB.orders.find(x => x.id === HS.sel); if (!d) return;
  if (!o) { d.innerHTML = `<div class="empty">${ic('receipt', 40)}<b>Select an order</b></div>`; return; }
  const t = totals(o);
  d.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><h2 style="font-size:26px;margin-right:auto">Order #${o.no}</h2>${o.st === 'Void' ? '<span class="badge bad">Void</span>' : `<span class="badge ${o.paid ? 'ok' : 'warn'}">${o.paid ? 'Paid' : 'Unpaid'}</span><span class="badge info">${o.st}</span>`}</div>
    <div class="kv"><div><small>Date</small><b>${fmtDate(o.ts)}</b></div><div><small>Time</small><b>${fmtTime(o.ts)}</b></div><div><small>Type</small><b>${esc(o.type)}${o.table ? ' · ' + esc(tableName(o.table)) : ''}</b></div><div><small>Staff</small><b>${esc(o.by)}</b></div><div><small>Customer</small><b>${esc(custName(o.cust))}</b></div><div><small>Payment</small><b>${o.pay ? esc(o.pay.m) : '—'}</b></div></div>
    <table class="tb"><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr>${o.cart.map(l => `<tr><td>${esc(l.name)}${l.note ? `<br><small class="muted">${esc(l.note)}</small>` : ''}</td><td class="r">${l.q}</td><td class="r">${rsn(l.price)}</td><td class="r">${rsn(l.q * l.price)}</td></tr>`).join('')}
    <tr><td colspan="3">Subtotal</td><td class="r">${rsn(t.st)}</td></tr>${t.dv ? `<tr><td colspan="3">Discount${o.cpCode ? ' (' + esc(o.cpCode) + ')' : ''}</td><td class="r">−${rsn(t.dv)}</td></tr>` : ''}${t.sv ? `<tr><td colspan="3">Service ${t.svp}%</td><td class="r">${rsn(t.sv)}</td></tr>` : ''}
    <tr><td colspan="3"><b>Total</b></td><td class="r"><b style="font-size:18px">${rs(t.total)}</b></td></tr></table>
    ${(o.log || []).length ? `<label class="lb">Changes</label>${o.log.map(g => `<div class="tr" style="padding:3px 0"><span>${fmtTime(g.ts)} · ${esc(g.by)}${g.ok ? ' (ok ' + esc(g.ok) + ')' : ''}</span><span style="color:${g.cancel ? 'var(--bad)' : 'var(--ok)'}">${g.add ? '+ ' + esc(g.add) : '− ' + esc(g.cancel)}</span></div>`).join('')}` : ''}
    ${o.voidReason ? `<p class="muted" style="margin-top:12px">Void reason: ${esc(o.voidReason)} (${esc(o.voidBy || '')})</p>` : ''}
    <div style="display:flex;gap:8px;margin-top:auto;padding-top:16px;flex-wrap:wrap">
      <button class="b" data-h="bill">${ic('print', 18)}Reprint receipt</button><button class="b" data-h="kot">${ic('fire', 18)}Reprint KOT</button>
      ${o.st !== 'Void' && !o.paid ? `<button class="b pri" data-h="open">${ic('edit', 18)}Edit order</button><button class="b ok" data-h="pay">${ic('cash', 18)}Pay</button>` : ''}
      ${o.st !== 'Void' ? `<button class="b danger" data-h="void" style="margin-left:auto">${ic('x', 18)}${o.paid ? 'Refund / void' : 'Void'}</button>` : ''}</div>`;
  d.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; const k = b.dataset.h;
    if (k === 'bill') printBill(o, o.pay); if (k === 'kot') printKOT(o, o.cart, false, true); if (k === 'open') loadOrder(o.id); if (k === 'pay') paySheet(o);
    if (k === 'void') voidOrder(o); };
}
function voidOrder(o) {
  if (!UI.user.apps.includes('settings')) return toast('Only a manager can void orders', 'bad');
  const m = modal(`<div class="mhead"><h3>Void order #${o.no}?</h3></div><p class="muted">${o.paid ? 'The payment of ' + rs(totals(o).total) + ' will be recorded as refunded.' : 'The order will be cancelled.'}</p>
    <label class="lb">Reason</label><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px" id="vdR">${['Customer cancelled', 'Wrong order', 'Kitchen issue', 'Test order'].map(r => `<button class="b sm" data-r="${r}">${r}</button>`).join('')}</div><input class="inp" id="vdT" placeholder="Reason">
    <div class="mrow"><button class="b" onclick="closeModal()">Keep</button><button class="b danger" id="vdOk">Void order</button></div>`);
  m.querySelector('#vdR').onclick = e => { const b = e.target.closest('[data-r]'); if (b) m.querySelector('#vdT').value = b.dataset.r; };
  m.querySelector('#vdOk').onclick = () => { const r = m.querySelector('#vdT').value.trim(); if (!r) return toast('Add a reason');
    o.st = 'Void'; o.voidReason = r; o.voidBy = UI.user.name; o.voidTs = Date.now(); if (o.paid && o.pay) o.refund = o.pay.total;
    const t = o.table && DB.tables.find(x => x.id === o.table); if (t && t.oid === o.id) { t.st = 'Available'; t.oid = null; t.since = 0; }
    save(); closeModal(); SFX.play('remove'); toast('Order #' + o.no + ' voided'); refresh(); };
}

/* ---------------- customers ---------------- */
const CU = { q: '', sel: null };
VIEWS.customers = pg => {
  const list = DB.customers.filter(c => !CU.q || c.name.toLowerCase().includes(CU.q.toLowerCase()) || (c.phone || '').includes(CU.q));
  if (!CU.sel || !DB.customers.find(c => c.id === CU.sel)) CU.sel = list[0] && list[0].id;
  pg.innerHTML = `<div class="ph"><h1>Customers</h1><span class="sub">${DB.customers.length}</span><button class="b pri" id="cuNew">${ic('plus', 18)}New customer</button></div>
    <div class="split"><div class="list surface"><div class="lh"><div class="fld" style="flex:1">${ic('search', 18)}<input id="cuQ" placeholder="Search name or phone" value="${esc(CU.q)}"></div></div>
      <div class="scroll" id="cuL">${list.map(c => `<button class="row ${c.id === CU.sel ? 'on' : ''}" data-c="${c.id}"><span class="av" style="background:linear-gradient(140deg,#6b7d9c,#3d4a63)">${initials(c.name)}</span><span class="t"><b>${esc(c.name)}</b><small>${esc(c.phone || 'No phone')}</small></span><span class="v">${rsn(c.spend || 0)}<small>${c.visits || 0} visits</small></span></button>`).join('')}</div></div>
      <div class="det surface" id="cuD"></div></div>`;
  const q = $('#cuQ', pg); q.oninput = () => { CU.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { refresh(); const n = $('#cuQ'); n.focus(); n.setSelectionRange(99, 99); }, 300); };
  $('#cuNew', pg).onclick = () => editCustomer(null, id => { CU.sel = id; refresh(); });
  $('#cuL', pg).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; CU.sel = b.dataset.c; $$('#cuL .row').forEach(x => x.classList.toggle('on', x === b)); cuDetail(); };
  cuDetail(pg);
};
function cuDetail(pg) {
  const d = $('#cuD', pg), c = DB.customers.find(x => x.id === CU.sel); if (!d) return;
  if (!c) { d.innerHTML = `<div class="empty">${ic('customers', 40)}<b>No customers yet</b></div>`; return; }
  const os = DB.orders.filter(o => o.cust === c.id && o.st !== 'Void').sort((a, b) => b.ts - a.ts), spent = os.filter(o => o.paid).reduce((a, o) => a + totals(o).total, 0);
  const fav = {}; os.forEach(o => o.cart.forEach(l => fav[l.name] = (fav[l.name] || 0) + l.q)); const top = Object.entries(fav).sort((a, b) => b[1] - a[1]).slice(0, 3);
  d.innerHTML = `<div style="display:flex;align-items:center;gap:14px"><span class="av" style="width:64px;height:64px;font-size:22px;background:linear-gradient(140deg,var(--acc),#2a3a66)">${initials(c.name)}</span><div style="margin-right:auto"><h2 style="font-size:24px">${esc(c.name)}</h2><span class="muted">${esc(c.phone || 'No phone')}${c.email ? ' · ' + esc(c.email) : ''}</span></div><button class="b" id="cuEd">${ic('edit', 18)}Edit</button></div>
    <div class="kv"><div><small>Orders</small><b>${os.length}</b></div><div><small>Total spent</small><b>${rs(spent)}</b></div><div><small>Average</small><b>${rs(os.length ? spent / os.length : 0)}</b></div><div><small>Last visit</small><b>${os[0] ? fmtDate(os[0].ts) : '—'}</b></div></div>
    ${top.length ? `<label class="lb">Favourite dishes</label><div style="display:flex;gap:8px;flex-wrap:wrap">${top.map(([n, q]) => `<span class="chip">${ic('star', 14)}${esc(n)} · ${q}</span>`).join('')}</div>` : ''}
    ${c.note ? `<label class="lb">Notes</label><p>${esc(c.note)}</p>` : ''}
    <label class="lb">Recent orders</label>${os.slice(0, 8).map(o => `<div class="row"><span class="t"><b>#${o.no} · ${esc(o.type)}</b><small>${fmtDate(o.ts)} ${fmtTime(o.ts)}</small></span><span class="v">${rs(totals(o).total)}</span></div>`).join('') || '<p class="muted">No orders yet.</p>'}
    <div style="margin-top:auto;padding-top:14px"><button class="b pri big" id="cuOrd" style="width:100%">${ic('cashier', 20)}New order for ${esc(c.name.split(' ')[0])}</button></div>`;
  d.querySelector('#cuEd').onclick = () => editCustomer(c.id, () => refresh());
  d.querySelector('#cuOrd').onclick = () => { UI.cur = newCur({ cust: c.id }); route('cashier'); };
}
function editCustomer(id, done) {
  const c = id ? DB.customers.find(x => x.id === id) : { name: '', phone: '', email: '', note: '' };
  const m = modal(`<div class="mhead"><h3>${id ? 'Edit customer' : 'New customer'}</h3></div><label class="lb">Name</label><input class="inp" id="ecN" value="${esc(c.name)}"><label class="lb">Phone</label><input class="inp" id="ecP" value="${esc(c.phone)}" placeholder="+94 7X XXX XXXX">
    <label class="lb">Email</label><input class="inp" id="ecE" value="${esc(c.email || '')}"><label class="lb">Notes (allergies, preferences)</label><input class="inp" id="ecO" value="${esc(c.note || '')}">
    <div class="mrow">${id ? `<button class="b danger" id="ecD">${ic('trash', 18)}</button>` : ''}<button class="b" onclick="closeModal()">Cancel</button><button class="b pri" id="ecOk">Save</button></div>`);
  if (id) m.querySelector('#ecD').onclick = () => { DB.customers.splice(DB.customers.indexOf(c), 1); save(); closeModal(); refresh(); };
  m.querySelector('#ecOk').onclick = () => { const n = m.querySelector('#ecN').value.trim(); if (!n) return toast('Enter a name');
    Object.assign(c, { name: n, phone: m.querySelector('#ecP').value.trim(), email: m.querySelector('#ecE').value.trim(), note: m.querySelector('#ecO').value.trim() });
    if (!id) { c.id = 'C' + uid(); DB.customers.push(c); } save(); Sync.sheet('customers', { id: c.id, name: c.name, phone: c.phone, email: c.email || '', note: c.note || '' }); closeModal(); done && done(c.id); };
}

/* ---------------- reports ---------------- */
const RP = { r: 'Today' };
function rangeOrders() { const n = Date.now(); return DB.orders.filter(o => RP.r === 'Today' ? isToday(o.ts) : RP.r === 'Shift' ? o.ts >= DB.shift.start : RP.r === 'Week' ? n - o.ts < 7 * 864e5 : n - o.ts < 30 * 864e5); }
function shiftSummary() {
  const os = DB.orders.filter(o => (o.paidTs || o.ts) >= DB.shift.start && o.paid && o.st !== 'Void');
  const cash = os.reduce((a, o) => a + (o.pay ? o.pay.cash : 0), 0), card = os.reduce((a, o) => a + (o.pay ? o.pay.card : 0), 0);
  const refunds = DB.orders.filter(o => o.st === 'Void' && o.refund && o.voidTs >= DB.shift.start).reduce((a, o) => a + o.refund, 0);
  return { n: os.length, cash, card, sales: cash + card, refunds, inn: DB.shift.in, out: DB.shift.out, float: DB.shift.float, expect: DB.shift.float + cash + DB.shift.in - DB.shift.out - refunds };
}
VIEWS.reports = pg => {
  const os = rangeOrders(), ok = os.filter(o => o.st !== 'Void'), paid = ok.filter(o => o.paid);
  const sales = paid.reduce((a, o) => a + totals(o).total, 0), avg = paid.length ? sales / paid.length : 0, voids = os.filter(o => o.st === 'Void').length;
  const disc = ok.reduce((a, o) => a + totals(o).dv, 0), profit = sales * ST().margin / 100;
  const hrs = Array(24).fill(0); paid.forEach(o => hrs[new Date(o.paidTs || o.ts).getHours()] += totals(o).total);
  const items = {}; ok.forEach(o => o.cart.forEach(l => { items[l.name] = items[l.name] || [0, 0]; items[l.name][0] += l.q; items[l.name][1] += l.q * l.price; }));
  const top = Object.entries(items).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6), topMax = top[0] ? top[0][1][1] : 1;
  const types = {}; ok.forEach(o => types[o.type] = (types[o.type] || 0) + totals(o).total);
  const pm = { Cash: 0, Card: 0 }; paid.forEach(o => { if (o.pay) { pm.Cash += o.pay.cash; pm.Card += o.pay.card; } });
  const sh = shiftSummary();
  pg.innerHTML = `<div class="ph"><h1>Reports</h1>${segHTML('rpR', [['Today', 'Today'], ['Shift', 'This shift'], ['Week', '7 days'], ['Month', '30 days']], RP.r)}<button class="b" id="rpX">${ic('print', 18)}X report</button></div>
    <div class="rep scroll"><div class="kpis">
      <div class="kpi surface"><small>${ic('reports', 15)}Net sales</small><b>${rs(sales)}</b><span>${paid.length} paid orders</span></div>
      <div class="kpi surface"><small>${ic('receipt', 15)}Average bill</small><b>${rs(avg)}</b><span>${ok.length} orders total</span></div>
      <div class="kpi surface"><small>${ic('star', 15)}Est. profit</small><b>${rs(profit)}</b><span>at ${ST().margin}% margin</span></div>
      <div class="kpi surface"><small>${ic('tag', 15)}Discounts</small><b>${rs(disc)}</b><span>${voids} voided</span></div></div>
    <div class="rgrid"><div class="card surface"><h3>Sales by hour<span class="sp"></span><span class="muted" style="font-weight:400;font-size:13px">${RP.r}</span></h3>${barChart(hrs)}</div>
      <div class="card surface"><h3>Payments</h3>${donut([['Cash', pm.Cash, '#22b07d'], ['Card', pm.Card, 'var(--acc)']])}
        <div style="margin-top:12px">${Object.entries(types).map(([k, v]) => `<div class="tr" style="color:var(--tx);padding:3px 0"><span>${esc(k)}</span><span>${rs(v)}</span></div>`).join('')}</div></div></div>
    <div class="rgrid"><div class="card surface"><h3>Top items</h3><div class="topi">${top.length ? top.map(([n, [q, v]]) => `<div><span>${esc(n)} <span class="muted">× ${q}</span></span><b class="num">${rs(v)}</b><i><b style="width:${v / topMax * 100}%"></b></i></div>`).join('') : '<p class="muted">No sales yet.</p>'}</div></div>
      <div class="card surface"><h3>Shift #${DB.shift.id}<span class="sp"></span><span class="badge ${DB.shift.open ? 'ok' : 'warn'}">${DB.shift.open ? 'Open' : 'Closed'}</span></h3>
        <div class="tr"><span>Started</span><span>${DB.shift.open ? fmtDate(DB.shift.start) + ' ' + fmtTime(DB.shift.start) + ' · ' + esc(DB.shift.by) : 'Not started'}</span></div>
        <div class="tr"><span>Opening float</span><span>${rs(sh.float)}</span></div><div class="tr"><span>Cash sales</span><span>${rs(sh.cash)}</span></div><div class="tr"><span>Card sales</span><span>${rs(sh.card)}</span></div>
        <div class="tr"><span>Cash in / out</span><span>${rs(sh.inn)} / ${rs(sh.out)}</span></div>${sh.refunds ? `<div class="tr"><span>Refunds</span><span>− ${rs(sh.refunds)}</span></div>` : ''}
        <div class="tr tot" style="font-size:20px"><span>Cash in drawer</span><span>${rs(sh.expect)}</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${DB.shift.open ? `<button class="b" style="flex:1" id="rpCash">${ic('cash', 18)}Cash in/out</button><button class="b danger" style="flex:1" id="rpZ">${ic('stop', 18)}End shift</button>` : `<button class="b ok" style="flex:1" id="rpS">${ic('play', 18)}Start shift</button>`}</div>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="b sm" style="flex:1" id="rpH">${ic('history', 16)}Shift history</button>${isAdmin() ? `<button class="b sm" style="flex:1" id="rpD">${ic('drawer', 16)}Drawer history</button>` : ''}</div></div></div></div>`;
  segInit($('#rpR', pg), v => { RP.r = v; refresh(); });
  $('#rpX', pg).onclick = () => printReport('X');
  const on = (id, f) => { const e = $(id, pg); if (e) e.onclick = f; };
  on('#rpCash', cashInOut); on('#rpZ', endShiftSheet); on('#rpS', () => startShiftSheet()); on('#rpH', shiftHistory); on('#rpD', drawerLogView);
  if (!document.body.classList.contains('lite')) $$('.chart .bar', pg).forEach((b, i) => anim(b, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 700, delay: i * 25, easing: SPRING, fill: 'backwards' }));
};
function barChart(h) {
  const f0 = Math.min(7, Math.max(0, h.findIndex(x => x > 0))), a = h.slice(f0, 24), mx = Math.max(1, ...a), W = 600, H = 220, bw = W / a.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${[.25, .5, .75].map(f => `<line x1="0" x2="${W}" y1="${(H - 22) * f}" y2="${(H - 22) * f}"/>`).join('')}
    ${a.map((v, i) => { const hh = Math.max(2, v / mx * (H - 40)); return `<rect class="bar" x="${i * bw + bw * .2}" y="${H - 22 - hh}" width="${bw * .6}" height="${hh}" rx="4" style="transform-origin:0 ${H - 22}px"><title>${i + f0}:00 · ${rs(v)}</title></rect>`; }).join('')}
    ${a.map((v, i) => i % 2 ? '' : `<text x="${i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${((i + f0) % 12 || 12) + ((i + f0) < 12 ? 'a' : 'p')}</text>`).join('')}</svg>`;
}
function donut(parts) {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1; let acc = 0; const R = 54, C = 2 * Math.PI * R;
  return `<div style="display:flex;align-items:center;gap:20px"><svg width="140" height="140" viewBox="0 0 140 140"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--fill2)" stroke-width="16"/>
    ${parts.map(([n, v, c]) => { const l = v / tot * C, s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${c}" stroke-width="16" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-acc}" transform="rotate(-90 70 70)" stroke-linecap="butt"/>`; acc += l; return s; }).join('')}
    <text x="70" y="76" text-anchor="middle" fill="currentColor" font-size="17" font-weight="600" font-family="Outfit">${Math.round(parts[0][1] / tot * 100)}%</text></svg>
    <div>${parts.map(([n, v, c]) => `<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><i class="dot" style="color:${c};width:10px;height:10px"></i><span style="min-width:50px">${n}</span><b class="num">${rs(v)}</b></div>`).join('')}</div></div>`;
}
function closeShift() { endShiftSheet(); }
