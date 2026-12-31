/* ===================== Cashier: Standard + New UI (workspace) ===================== */
const TYPES = [['Dine In', 'utensils'], ['Takeaway', 'bag'], ['Delivery', 'bike']];
const MODS = ['No chili', 'Less spicy', 'Extra spicy', 'No onion', 'Extra cheese', 'Less sugar', 'No ice', 'Pack to go'];
const CS = { cat: 'All', q: '', sel: -1 };
function newCur(o = {}) { return Object.assign({ cart: [], type: 'Dine In', table: null, cust: null, disc: null, cp: null, cpCode: '', note: '', oid: null }, o); }
function cur() { return UI.cur || (UI.cur = newCur()); }
const cats = () => ['All', ...new Set(DB.menu.map(m => m.cat))];
const catColor = c => DB.catColors[c] || '#7a8699';
const glyph = n => n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
function visibleItems() { const q = CS.q.trim().toLowerCase(); return DB.menu.filter(m => (q ? m.name.toLowerCase().includes(q) : CS.cat === 'All' ? m.fav || true : m.cat === CS.cat)); }
function qtyOf(mid) { return cur().cart.filter(l => l.mid === mid).reduce((a, l) => a + l.q, 0); }
function segHTML(id, opts, val) { return `<div class="seg" id="${id}">${opts.map(([v, l, i]) => `<button data-v="${esc(v)}" class="${v === val ? 'on' : ''}">${i ? ic(i, 17) : ''}${esc(l)}</button>`).join('')}<i class="pill"></i></div>`; }
function segInit(el, fn) {
  const pill = el.querySelector('.pill'); const put = (b, inst) => { if (inst) pill.style.transition = 'none'; pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; if (inst) requestAnimationFrame(() => pill.style.transition = ''); };
  const on = el.querySelector('button.on') || el.querySelector('button'); requestAnimationFrame(() => put(on, true));
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); put(b); fn && fn(b.dataset.v); });
}

VIEWS.cashier = pg => { if (ST().layout === 'work') return cashierWork(pg); cashierStd(pg); };

function cashierStd(pg) {
  const c = cur();
  pg.innerHTML = `<div class="cash"><div class="cmain">
      <div class="tbar"><h1>Cashier</h1><div class="fld">${ic('search', 18)}<input id="cq" placeholder="Search menu  (F2)" value="${esc(CS.q)}"></div></div>
      <div class="cats" id="ccats">${cats().map(k => `<button class="cat ${CS.cat === k ? 'on' : ''}" data-c="${esc(k)}" style="--cc:${k === 'All' ? 'var(--acc)' : catColor(k)}"><span class="dot"></span>${esc(k)}</button>`).join('')}</div>
      <div class="items scroll" id="citems"></div></div>
    <aside class="cart surface" id="cart"></aside></div>`;
  renderItems(); renderCart(); wireCashier(pg);
}
function cashierWork(pg) {
  pg.innerHTML = `<div class="ws">
    <div class="wcat surface" id="ccats">${cats().map(k => `<button class="${CS.cat === k ? 'on' : ''}" data-c="${esc(k)}" style="--cc:${k === 'All' ? 'var(--acc)' : catColor(k)}"><span class="bar"></span>${esc(k)}<span class="n">${k === 'All' ? DB.menu.length : DB.menu.filter(m => m.cat === k).length}</span></button>`).join('')}</div>
    <div class="wmid"><div class="wtop"><div class="fld">${ic('search', 18)}<input id="cq" placeholder="Search item or type a code…  (F2)" value="${esc(CS.q)}"></div><button class="b" id="wDrafts" style="height:50px">${ic('layers', 18)}Held</button></div>
      <div class="witems scroll" id="citems"></div></div>
    <div class="wrc" id="cart"></div></div>`;
  renderItems(); renderCart(); wireCashier(pg);
}
function renderItems() {
  const el = $('#citems'); if (!el) return; const work = ST().layout === 'work', list = visibleItems();
  if (!list.length) { el.innerHTML = `<div class="empty" style="grid-column:1/-1">${ic('search', 40)}<b>No items found</b></div>`; return; }
  el.innerHTML = list.map(m => { const q = qtyOf(m.id);
    return work ? `<button class="wit ${q ? 'has' : ''} ${m.out ? 'out' : ''}" data-m="${m.id}" data-s="add" style="--cc:${catColor(m.cat)}"><span class="sq">${glyph(m.name)}</span><span class="tx"><b>${esc(m.name)}</b><span>${rs(m.price)}${m.out ? ' · Sold out' : ''}</span></span><span class="q">${q}</span></button>`
      : `<button class="it ${q ? 'has' : ''} ${m.out ? 'out' : ''}" data-m="${m.id}" data-s="add" style="--cc:${catColor(m.cat)}"><span class="gl">${glyph(m.name)}</span>${m.fav ? `<span class="fav">${ic('star', 16)}</span>` : ''}<span class="nm">${esc(m.name)}</span><span class="pr">${rs(m.price)}${m.stock != null ? ` <i class="stk ${m.stock < 4 ? 'low' : ''}">${m.stock} left</i>` : ''}</span><span class="qb">${q}</span></button>`; }).join('');
}
function updateBadges() { $$('#citems [data-m]').forEach(b => { const q = qtyOf(b.dataset.m); b.classList.toggle('has', q > 0); const x = b.querySelector('.qb,.q'); if (x) x.textContent = q; }); }
function custName(id) { const c = DB.customers.find(x => x.id === id); return c ? c.name : 'Walk-in'; }
function tableName(id) { const t = DB.tables.find(x => x.id === id); return t ? t.name : ''; }

function renderCart(newIdx) {
  const el = $('#cart'); if (!el) return; const c = cur(), t = totals(c), work = ST().layout === 'work';
  const eo = c.oid && DB.orders.find(o => o.id === c.oid), head = eo ? `Editing #${eo.no}` : 'New order', sendL = eo ? 'Update' : 'Send';
  if (work) {
    el.innerHTML = `<div class="receipt"><div class="rh"><b>${esc(ST().name)}</b><small>${eo ? `<a data-a="xedit" style="color:#c0392b;font-weight:600">✕ Cancel edit</a> · ` : ''}${head} · ${fmtTime(Date.now())} · ${esc(UI.user.name)}</small>
        <div class="rmeta">${TYPES.map(([k]) => `<button data-t="${k}" class="${c.type === k ? 'on' : ''}">${k}</button>`).join('')}<button data-a="table">${c.table ? 'Table ' + esc(tableName(c.table)) : '+ Table'}</button><button data-a="cust">${esc(custName(c.cust))}</button></div></div>
      <div class="rl2 scroll">${c.cart.length ? c.cart.map((l, i) => `<div class="rline ${CS.sel === i ? 'sel' : ''}" data-i="${i}"><span class="q">${l.q}×</span><span class="n">${esc(l.name)}${l.note ? `<em>${esc(l.note)}</em>` : ''}</span><span class="a">${rsn(l.price * l.q)}</span><button class="x" data-del="${i}" data-s="remove">${ic('x', 16)}</button></div>`).join('')
        : `<div class="empty">${ic('receipt', 40)}<b>Receipt is empty</b><small>Tap items to add them</small></div>`}</div>
      <div class="rt"><div class="tr"><span>Subtotal</span><span>${rsn(t.st)}</span></div>${t.dv ? `<div class="tr"><span>Discount</span><span>−${rsn(t.dv)}</span></div>` : ''}${t.sv ? `<div class="tr"><span>Service ${t.svp}%</span><span>${rsn(t.sv)}</span></div>` : ''}<div class="tr tot"><span>TOTAL</span><span>${rs(t.total)}</span></div></div></div>
      <div class="wqty"><button class="b" data-q="-1">${ic('minus', 18)}</button><button class="b" data-q="1">${ic('plus', 18)}</button><button class="b" data-q="note">${ic('note', 18)}</button><button class="b" data-q="del">${ic('trash', 18)}</button><button class="b" data-q="clear">Clear</button></div>
      <div class="wbtns"><button class="b" data-a="hold">${ic('save', 18)}Hold</button><button class="b" data-a="disc">${ic('pct', 18)}Discount</button><button class="b" data-a="kot" ${c.cart.length || eo ? '' : 'disabled'}>${ic(eo ? 'check' : 'fire', 18)}${sendL}</button>
        <button class="b pri" data-a="pay" ${c.cart.length ? '' : 'disabled'}>${ic('cash', 22)}Charge ${rs(t.total)}</button></div>`;
  } else {
    el.innerHTML = `<div class="ch"><div class="r1"><h3>${head}</h3>${eo ? `<span class="chip" data-a="xedit" style="color:var(--bad)">${ic('x', 14)}Cancel edit</span>` : ''}<span class="chip" data-a="cust">${ic('user', 15)}${esc(custName(c.cust))}</span>${c.type === 'Dine In' ? `<span class="chip" data-a="table">${ic('tables', 15)}${c.table ? esc(tableName(c.table)) : 'Table'}</span>` : ''}</div>
        ${segHTML('ctype', TYPES.map(([k, i]) => [k, k, i]), c.type)}</div>
      <div class="lines scroll" id="clines">${c.cart.length ? c.cart.map((l, i) => `<div class="ln ${i === newIdx ? 'new' : ''}" data-i="${i}"><div class="del">${ic('trash', 18)}Delete</div><div class="fg"><div class="t"><b>${esc(l.name)}</b><small>${rs(l.price)}${l.sent ? ` · ${l.sent} sent` : ''}</small>${l.note ? `<em>${esc(l.note)}</em>` : ''}</div>
          <div class="stp"><button data-d="-1" data-s="remove">${ic('minus', 16, 2.2)}</button><span>${l.q}</span><button data-d="1" data-s="add">${ic('plus', 16, 2.2)}</button></div><div class="amt">${rsn(l.price * l.q)}</div></div></div>`).join('')
        : `<div class="empty">${ic('cashier', 54, 1.3)}<b>No items yet</b><small>Tap a dish to start the order</small></div>`}</div>
      <div class="ct"><div class="tr"><span>Subtotal</span><span>${rs(t.st)}</span></div>${t.dv ? `<div class="tr"><span>Discount${c.cpCode ? ' · ' + esc(c.cpCode) : ''}</span><span>− ${rs(t.dv)}</span></div>` : ''}${t.sv ? `<div class="tr"><span>Service charge ${t.svp}%</span><span>${rs(t.sv)}</span></div>` : ''}
        <div class="tr tot"><span>Total</span><span id="ctot">${rs(t.total)}</span></div>
        <div class="cacts"><button class="b" data-a="hold">${ic('save', 20)}Hold</button><button class="b" data-a="disc">${ic('pct', 20)}Discount</button><button class="b" data-a="note">${ic('note', 20)}${c.note ? 'Note ✓' : 'Note'}</button><button class="b" data-a="more">${ic('grid', 20)}More</button></div>
        <div class="cpay"><button class="b big" data-a="kot" ${c.cart.length || eo ? '' : 'disabled'}>${ic(eo ? 'check' : 'fire', 20)}${sendL}</button><button class="b big pri" data-a="pay" ${c.cart.length ? '' : 'disabled'}>${ic('cash', 20)}Pay ${rs(t.total)}</button></div></div>`;
    segInit($('#ctype'), v => { c.type = v; if (v !== 'Dine In') { freeTableIfDraft(); c.table = null; } renderCart(); });
    wireSwipe();
  }
}
function freeTableIfDraft() {}
function addItem(mid, fromEl) {
  const m = DB.menu.find(x => x.id === mid); if (!m) return;
  if (m.out || m.stock === 0) { SFX.play('bad'); if (fromEl) anim(fromEl, [{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 260 }); return toast(m.name + ' is sold out', 'bad'); }
  const c = cur(); let i = c.cart.findIndex(l => l.mid === mid && !l.note && !l.sent);
  const isNew = i < 0;
  if (!isNew) c.cart[i].q++; else { c.cart.push({ mid, name: m.name, price: m.price, cat: m.cat, q: 1, note: '', sent: 0 }); i = c.cart.length - 1; }
  CS.sel = i; renderCart(); updateBadges();
  const ln = $(`#cart [data-i="${i}"]`);
  if (ln) { const sc = ln.closest('.scroll'); if (sc) { const r = ln.getBoundingClientRect(), sr = sc.getBoundingClientRect(); if (r.bottom > sr.bottom || r.top < sr.top) sc.scrollTop += r.bottom > sr.bottom ? r.bottom - sr.bottom + 8 : r.top - sr.top - 8; } }
  if (fromEl) { anim(fromEl, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 420, easing: SPRING }); flyTo(fromEl, ln, m, isNew); }
}
/* the picked dish lifts off the tile and glides into its line in the cart (transform + opacity only = smooth on any PC) */
function flyTo(fromEl, ln, m, isNew) {
  if (document.body.classList.contains('noanim')) return;
  const r = fromEl.getBoundingClientRect(), tgEl = ln || $('#cart'), tg = tgEl.getBoundingClientRect();
  const g = document.createElement('div'); g.className = 'ghost'; g.style.cssText = `left:${tg.left}px;top:${tg.top}px;width:${tg.width}px;height:${tg.height}px;--cc:${catColor(m.cat)}`;
  g.innerHTML = `<i>${glyph(m.name)}</i><b>${esc(m.name)}</b><span>+1</span>`; document.body.appendChild(g);
  const sx = r.width / tg.width, sy = r.height / tg.height, dx = r.left - tg.left, dy = r.top - tg.top;
  const mid = `translate(${dx * .45}px,${dy * .45 - 70}px) scale(${(sx + 1) / 2 * 1.04},${(sy + 1) / 2 * 1.04})`;
  if (ln && isNew) ln.style.opacity = 0;
  const a = anim(g, [{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: .0, borderRadius: '22px' }, { opacity: 1, offset: .12 }, { transform: mid, offset: .55 }, { transform: 'none', opacity: 1, borderRadius: '14px' }],
    { duration: 620, easing: 'cubic-bezier(.5,.05,.2,1)' });
  a.finished.then(() => {
    g.remove(); if (!ln || !ln.isConnected) return; ln.style.opacity = '';
    anim(ln, [{ transform: 'scale(1.035)', filter: 'brightness(1.15)' }, { transform: 'none', filter: 'none' }], { duration: 420, easing: SPRING });
    const q = ln.querySelector('.stp span,.q'); if (q) anim(q, [{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 420, easing: SPRING });
    const t = $('#ctot') || $('.receipt .tot span:last-child'); if (t) anim(t, [{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 380, easing: SPRING });
  });
}
/* manager approval: needed to reduce or remove dishes the kitchen already has */
function needManager(reason, fn) {
  if (UI.user.apps.includes('settings')) return fn(UI.user);
  const mgrs = DB.users.filter(u => u.apps.includes('settings')); let pin = '', who = mgrs[0];
  const m = modal(`<div class="mhead"><h3>Manager approval</h3></div><p class="muted">${esc(reason)}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px" id="mgU">${mgrs.map((u, i) => `<button class="b sm ${i ? '' : 'pri'}" data-u="${u.id}">${esc(u.name)}</button>`).join('')}</div>
    <div class="pc-dots" id="mgD" style="justify-content:center;margin:14px 0 18px"><i></i><i></i><i></i><i></i></div>
    <div class="keys" id="mgK">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k => k ? `<button data-k="${k}" data-s="key">${k}</button>` : '<span></span>').join('')}</div>`);
  m.querySelectorAll('#mgD i').forEach(i => i.style.borderColor = 'var(--tx)');
  const dots = () => m.querySelectorAll('#mgD i').forEach((d, k) => { d.classList.toggle('f', k < pin.length); d.style.background = k < pin.length ? 'var(--tx)' : ''; });
  m.querySelector('#mgU').onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; who = mgrs.find(u => u.id === b.dataset.u); m.querySelectorAll('#mgU .b').forEach(x => x.classList.toggle('pri', x === b)); pin = ''; dots(); };
  m.querySelector('#mgK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; pin = k === '⌫' ? pin.slice(0, -1) : (pin + k).slice(0, 4); dots();
    if (pin.length === 4) setTimeout(() => { if (who && who.pin === pin) { closeModal(); SFX.play('ok'); fn(who); } else { SFX.play('bad'); anim(m.querySelector('#mgD'), [{ transform: 'translateX(-12px)' }, { transform: 'translateX(12px)' }, { transform: 'none' }], { duration: 300 }); pin = ''; dots(); } }, 120); };
}
function setQty(i, d) {
  const c = cur(), l = c.cart[i]; if (!l) return;
  const nq = l.q + d;
  if (d < 0 && nq < (l.sent || 0) && !l._ok) return needManager(`Reduce ${l.name} — the kitchen already has ${l.sent}. A cancel slip will print.`, u => { l._ok = u.name; setQty(i, d); });
  if (nq <= 0) return delLine(i, true);
  l.q = nq; const ln = $(`#cart [data-i="${i}"]`);
  if (ln && ST().layout !== 'work') { ln.querySelector('.stp span').textContent = nq; ln.querySelector('.amt').textContent = rsn(nq * l.price); anim(ln.querySelector('.stp span'), [{ transform: `translateY(${d > 0 ? 10 : -10}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SPRING }); cartTotals(); }
  else renderCart(); updateBadges();
}
function cartTotals() { const c = cur(), t = totals(c), box = $('#cart .ct'); if (!box) return renderCart();
  const trs = box.querySelectorAll('.tr'); trs[0].lastElementChild.textContent = rs(t.st); $('#ctot').textContent = rs(t.total);
  box.querySelectorAll('.tr').forEach(r => { const k = r.firstElementChild.textContent; if (k.startsWith('Discount')) r.lastElementChild.textContent = '− ' + rs(t.dv); if (k.startsWith('Service')) r.lastElementChild.textContent = rs(t.sv); });
  const pay = $('#cart [data-a="pay"]'); if (pay) pay.innerHTML = ic('cash', 20) + 'Pay ' + rs(t.total); }
function delLine(i, approved) {
  const c = cur(), l = c.cart[i]; if (!l) return;
  if (l.sent && !approved && !l._ok) return needManager(`Remove ${l.name} — already sent to the kitchen. A cancel slip will print.`, u => { l._ok = u.name; delLine(i, true); });
  if (l.sent) { c.voids = c.voids || []; c.voids.push({ name: l.name, q: l.sent, cat: l.cat, note: l.note, by: l._ok || UI.user.name }); }
  const ln = $(`#cart [data-i="${i}"]`);
  const done = () => { c.cart.splice(i, 1); CS.sel = -1; renderCart(); updateBadges(); };
  if (ln && !document.body.classList.contains('noanim')) { const h = ln.offsetHeight; anim(ln, [{ height: h + 'px', opacity: 1, transform: 'none' }, { height: '0px', opacity: 0, transform: 'translateX(-40px)' }], { duration: 260, easing: EASE, fill: 'forwards' }).finished.then(done); }
  else done();
}
function wireSwipe() {
  $$('#clines .ln').forEach(ln => {
    const fg = ln.querySelector('.fg'); let s = null;
    fg.addEventListener('pointerdown', e => { if (e.target.closest('.stp')) return; s = { x: e.clientX, y: e.clientY, dx: 0, lock: 0 }; });
    fg.addEventListener('pointermove', e => {
      if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.lock) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { s.lock = 1; fg.setPointerCapture(e.pointerId); fg.classList.add('drag'); } else if (Math.abs(dy) > 8) { s = null; return; } else return; }
      s.dx = Math.min(0, dx); fg.style.transform = `translateX(${s.dx}px)`;
    });
    const up = () => { if (!s) return; fg.classList.remove('drag'); const i = +ln.dataset.i;
      if (s.lock && s.dx < -110) { fg.style.transform = 'translateX(-110%)'; SFX.play('remove'); setTimeout(() => { delLine(i); if (cur().cart[i] && cur().cart[i].sent) fg.style.transform = ''; }, 200); }
      else if (s.lock) fg.style.transform = ''; else lineNote(i); s = null; };
    fg.addEventListener('pointerup', up); fg.addEventListener('pointercancel', () => { if (s) fg.style.transform = ''; s = null; });
  });
}
function wireCashier(pg) {
  const q = $('#cq', pg);
  q.addEventListener('input', () => { CS.q = q.value; renderItems(); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = visibleItems()[0]; if (f) { addItem(f.id); q.select(); } } });
  $('#ccats', pg).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; CS.cat = b.dataset.c; CS.q = ''; q.value = '';
    $$('[data-c]', pg).forEach(x => x.classList.toggle('on', x === b)); renderItems();
    if (!document.body.classList.contains('lite')) $$('#citems>*').slice(0, 24).forEach((x, i) => anim(x, [{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 14, easing: SPRING, fill: 'backwards' })); });
  const items = $('#citems', pg); let lp = 0, lpFired = false;
  items.addEventListener('pointerdown', e => { const b = e.target.closest('[data-m]'); if (!b) return; lpFired = false; lp = setTimeout(() => { lpFired = true; itemMenu(b.dataset.m); }, 650); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => items.addEventListener(ev, () => clearTimeout(lp)));
  items.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b || lpFired) return; addItem(b.dataset.m, b); });
  items.addEventListener('contextmenu', e => { const b = e.target.closest('[data-m]'); if (b) { e.preventDefault(); itemMenu(b.dataset.m); } });
  const cart = $('#cart', pg);
  cart.addEventListener('click', e => {
    const c = cur(), a = e.target.closest('[data-a]'), d = e.target.closest('[data-d]'), t = e.target.closest('[data-t]'), wq = e.target.closest('[data-q]'), del = e.target.closest('[data-del]'), rl = e.target.closest('.rline');
    if (d) { const ln = d.closest('.ln'); setQty(+ln.dataset.i, +d.dataset.d); return; }
    if (t) { c.type = t.dataset.t; if (c.type !== 'Dine In') c.table = null; renderCart(); return; }
    if (del) { delLine(+del.dataset.del); return; }
    if (wq) { const k = wq.dataset.q; if (k === 'clear') return clearCart(); if (CS.sel < 0 || !c.cart[CS.sel]) { if (c.cart.length) CS.sel = c.cart.length - 1; else return; }
      if (k === 'note') lineNote(CS.sel); else if (k === 'del') delLine(CS.sel); else setQty(CS.sel, +k); return; }
    if (rl) { CS.sel = +rl.dataset.i; $$('.rline').forEach(x => x.classList.toggle('sel', x === rl)); return; }
    if (!a) return; const k = a.dataset.a;
    if (k === 'cust') pickCustomer(); if (k === 'table') pickTable(); if (k === 'hold') holdOrder(); if (k === 'disc') discountSheet(); if (k === 'note') orderNote();
    if (k === 'more') moreSheet(); if (k === 'kot') needShift(() => placeOrder()); if (k === 'xedit') cancelEdit(); if (k === 'pay') needShift(() => payNow());
  });
  const wd = $('#wDrafts', pg); if (wd) wd.onclick = recallDrafts;
}
addEventListener('keydown', e => {
  if (UI.screen !== 'shell' || UI.app !== 'cashier' || MODAL.stack.length) return;
  if (e.key === 'F2') { e.preventDefault(); const q = $('#cq'); q && q.focus(); }
  if (e.key === 'F8') { e.preventDefault(); if (cur().cart.length) needShift(payNow); }
  if (e.key === 'F9') { e.preventDefault(); if (cur().cart.length) needShift(() => placeOrder()); }
});
function clearCart() { const c = cur(); if (!c.cart.length) return; if (c.oid) { UI.cur = newCur({ type: c.type }); CS.sel = -1; renderCart(); updateBadges(); return; }
  confirmBox('Clear this order?', 'All items in the current order will be removed.', 'Clear', () => { UI.cur = newCur({ type: c.type }); CS.sel = -1; renderCart(); updateBadges(); SFX.play('remove'); }); }
function itemMenu(mid) {
  const m = DB.menu.find(x => x.id === mid);
  const c = modal(`<div class="mhead"><span class="sq" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:#fff;font-weight:700;background:${catColor(m.cat)}">${glyph(m.name)}</span><div style="margin-right:auto"><h3>${esc(m.name)}</h3><span class="muted">${esc(m.cat)} · ${rs(m.price)}</span></div></div>
    <div class="grp"><div class="opt"><div class="t"><b>Sold out today</b><small>Hide from sale until turned back on</small></div><div class="sw ${m.out ? 'on' : ''}" id="imOut"></div></div>
    <div class="opt"><div class="t"><b>Favourite</b><small>Shown with a star</small></div><div class="sw ${m.fav ? 'on' : ''}" id="imFav"></div></div></div>
    <div class="mrow"><button class="b" onclick="closeModal()">Close</button><button class="b pri" id="imAdd">${ic('plus', 18)}Add with note</button></div>`);
  c.querySelector('#imOut').onclick = e => { m.out = !m.out; e.target.classList.toggle('on', m.out); save(); renderItems(); };
  c.querySelector('#imFav').onclick = e => { m.fav = !m.fav; e.target.classList.toggle('on', m.fav); save(); renderItems(); };
  c.querySelector('#imAdd').onclick = () => { closeModal(); const cc = cur(); cc.cart.push({ mid, name: m.name, price: m.price, cat: m.cat, q: 1, note: '', sent: 0 }); renderCart(cc.cart.length - 1); updateBadges(); lineNote(cc.cart.length - 1); };
}
function lineNote(i) {
  const l = cur().cart[i]; if (!l) return; const sel = new Set(l.note ? l.note.split(', ') : []);
  const c = modal(`<div class="mhead"><h3>${esc(l.name)}</h3><span class="muted num">${l.q} × ${rs(l.price)}</span></div>
    <label class="lb">Kitchen notes</label><div style="display:flex;flex-wrap:wrap;gap:8px" id="lnMods">${MODS.map(m => `<button class="b sm ${sel.has(m) ? 'pri' : ''}" data-m="${m}">${m}</button>`).join('')}</div>
    <label class="lb">Custom note</label><input class="inp" id="lnTx" value="${esc([...sel].filter(x => !MODS.includes(x)).join(', '))}" placeholder="e.g. serve with extra gravy">
    <label class="lb">Price for this line</label><input class="inp" id="lnPr" inputmode="decimal" value="${l.price}">
    <div class="mrow"><button class="b danger" id="lnDel">${ic('trash', 18)}Remove</button><button class="b pri" id="lnOk">Done</button></div>`);
  c.querySelector('#lnMods').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; sel.has(m) ? sel.delete(m) : sel.add(m); b.classList.toggle('pri', sel.has(m)); };
  c.querySelector('#lnDel').onclick = () => { closeModal(); delLine(i); };
  c.querySelector('#lnOk').onclick = () => { const tx = c.querySelector('#lnTx').value.trim(); const n = [...sel].filter(x => MODS.includes(x)); if (tx) n.push(tx);
    l.note = n.join(', '); const p = parseFloat(c.querySelector('#lnPr').value); if (p >= 0 && UI.user.apps.includes('settings')) l.price = p; else if (p !== l.price) toast('Only a manager can change prices');
    closeModal(); renderCart(); };
}
function orderNote() {
  const c = cur(); const m = modal(`<div class="mhead"><h3>Order note</h3></div><textarea class="inp" id="onTx" placeholder="Allergies, delivery address, special requests…">${esc(c.note)}</textarea><div class="mrow"><button class="b" onclick="closeModal()">Cancel</button><button class="b pri" id="onOk">Save</button></div>`);
  m.querySelector('#onOk').onclick = () => { c.note = m.querySelector('#onTx').value.trim(); closeModal(); renderCart(); };
}
function discountSheet() {
  const c = cur(); let mode = c.disc ? c.disc[0] : '%', val = c.disc ? String(c.disc[1]) : '';
  const m = modal(`<div class="mhead"><h3>Discount</h3></div>${segHTML('dsM', [['%', 'Percent'], ['Rs', 'Amount (' + CUR.sym + ')']], mode)}
    <div style="display:flex;gap:8px;margin:12px 0" id="dsP">${[5, 10, 15, 20, 25].map(p => `<button class="b sm" style="flex:1" data-p="${p}">${p}%</button>`).join('')}</div>
    <div class="pay mini"><div><div class="ent" id="dsV">${val || '0'}</div></div></div>
    <div class="keys" style="margin-top:10px" id="dsK">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(k => `<button data-k="${k}" data-s="key">${k}</button>`).join('')}</div>
    <label class="lb">Coupon code</label><div style="display:flex;gap:8px"><input class="inp" id="dsC" value="${esc(c.cpCode)}" placeholder="e.g. SAVE10"><button class="b" id="dsCA">Apply</button></div>
    <div class="mrow"><button class="b" id="dsX">Remove all</button><button class="b pri" id="dsOk">Apply discount</button></div>`, { cls: 'mid' });
  const show = () => m.querySelector('#dsV').textContent = (mode === 'Rs' ? CUR.sym + ' ' : '') + (val || '0') + (mode === '%' ? ' %' : '');
  segInit(m.querySelector('#dsM'), v => { mode = v; show(); }); show();
  m.querySelector('#dsP').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; mode = '%'; val = b.dataset.p; m.querySelectorAll('#dsM button')[0].click(); show(); };
  m.querySelector('#dsK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; val = k === 'C' ? '' : k === '⌫' ? val.slice(0, -1) : (val + k).replace(/^0+/, '').slice(0, 7); show(); };
  m.querySelector('#dsCA').onclick = () => { const code = m.querySelector('#dsC').value.trim().toUpperCase(); const cp = DB.coupons[code]; if (!cp) { SFX.play('bad'); return toast('Coupon not valid', 'bad'); } c.cp = cp; c.cpCode = code; SFX.play('ok'); toast('Coupon ' + code + ' applied', 'ok'); renderCart(); };
  m.querySelector('#dsX').onclick = () => { c.disc = null; c.cp = null; c.cpCode = ''; closeModal(); renderCart(); };
  m.querySelector('#dsOk').onclick = () => { const v = parseFloat(val) || 0; if (mode === '%' && v > 100) return toast('Max 100%'); c.disc = v ? [mode, v] : null; closeModal(); renderCart(); if (v) SFX.play('ok'); };
}
function pickCustomer() {
  const c = cur(); const m = modal(`<div class="mhead"><h3>Customer</h3><button class="b sm" id="pcNew">${ic('plus', 16)}New</button></div>
    <div class="fld">${ic('search', 18)}<input id="pcQ" placeholder="Name or phone"></div><div class="scroll" style="max-height:46vh;margin-top:10px" id="pcL"></div>`);
  const draw = () => { const q = m.querySelector('#pcQ').value.toLowerCase(); m.querySelector('#pcL').innerHTML = DB.customers.filter(x => !q || x.name.toLowerCase().includes(q) || (x.phone || '').includes(q)).map(x => `<button class="row ${c.cust === x.id ? 'on' : ''}" data-c="${x.id}"><span class="av" style="background:#5b6b86">${initials(x.name)}</span><span class="t"><b>${esc(x.name)}</b><small>${esc(x.phone || '—')}</small></span></button>`).join(''); };
  draw(); m.querySelector('#pcQ').oninput = draw;
  m.querySelector('#pcL').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; c.cust = b.dataset.c; closeModal(); renderCart(); };
  m.querySelector('#pcNew').onclick = () => { closeModal(); editCustomer(null, id => { c.cust = id; renderCart(); }); };
}
function pickTable() {
  const c = cur(); const m = modal(`<div class="mhead"><h3>Choose table</h3>${ST().dual ? `<button class="b sm pri" onclick="closeModal();askCustomerTable()">${ic('swap', 16)}Customer chooses</button>` : ''}<button class="b sm" onclick="closeModal()">${ic('x', 16)}</button></div>
    ${DB.floors.map(f => `<label class="lb">${esc(f.name)}</label><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px">${DB.tables.filter(t => t.floor === f.id).map(t => `<button class="b" data-t="${t.id}" style="flex-direction:column;min-height:74px;gap:2px;${c.table === t.id ? 'border-color:var(--acc);border-width:2px' : ''}"><b style="font-size:18px">${esc(t.name)}</b><small class="badge ${t.st === 'Available' ? 'ok' : t.st === 'Reserved' ? 'info' : 'warn'}">${t.st}</small></button>`).join('')}</div>`).join('')}`, { cls: 'mid' });
  m.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = DB.tables.find(x => x.id === b.dataset.t);
    if (t.st === 'Occupied' && t.oid && t.oid !== c.oid) { closeModal(); confirmBox('Table ' + t.name + ' is occupied', 'Open its running order to add more items?', 'Open order', () => loadOrder(t.oid), false); return; }
    c.table = t.id; c.type = 'Dine In'; closeModal(); renderCart(); };
}
function loadOrder(oid) { const o = DB.orders.find(x => x.id === oid); if (!o) return;
  if (o.st === 'Void') return toast('This order was voided', 'bad'); if (o.paid) return toast('Paid orders cannot be edited — use Refund / void in History', 'bad');
  if (cur().cart.length && !cur().oid && cur().oid !== oid) { DB.drafts.push({ ...JSON.parse(JSON.stringify(cur())), ts: Date.now(), id: uid() }); toast('Your open cart was held'); }
  UI.cur = newCur({ cart: o.cart.map(l => ({ ...l })), type: o.type, table: o.table, cust: o.cust, disc: o.disc, cp: o.cp, cpCode: o.cpCode, note: o.note, oid: o.id }); CS.sel = -1; if (UI.app !== 'cashier') route('cashier'); else { renderCart(); updateBadges(); } }
function holdOrder() {
  const c = cur(); if (!c.cart.length) return recallDrafts();
  if (c.oid) return toast('This order is already running — use Send');
  DB.drafts.push({ ...JSON.parse(JSON.stringify(c)), ts: Date.now(), id: uid() }); save(); UI.cur = newCur({ type: c.type }); renderCart(); updateBadges(); SFX.play('ok'); toast('Order held — find it under Held', 'ok');
}
function recallDrafts() {
  if (!DB.drafts.length) return toast('No held orders');
  const m = modal(`<div class="mhead"><h3>Held orders</h3></div><div class="scroll" style="max-height:56vh">${DB.drafts.map((d, i) => { const t = totals(d); return `<div class="row"><span class="t"><b>${d.cart.length} items · ${rs(t.total)}</b><small>${esc(d.type)}${d.table ? ' · ' + esc(tableName(d.table)) : ''} · held ${ago(d.ts)} ago</small></span><button class="b sm" data-x="${i}">${ic('trash', 16)}</button><button class="b sm pri" data-r="${i}">Open</button></div>`; }).join('')}</div>`);
  m.onclick = e => { const r = e.target.closest('[data-r]'), x = e.target.closest('[data-x]');
    if (r) { const d = DB.drafts.splice(+r.dataset.r, 1)[0]; delete d.ts; delete d.id; if (cur().cart.length && !cur().oid) DB.drafts.push({ ...cur(), ts: Date.now(), id: uid() }); UI.cur = newCur(d); save(); closeModal(); if (UI.app !== 'cashier') route('cashier'); else { renderCart(); updateBadges(); } }
    if (x) { DB.drafts.splice(+x.dataset.x, 1); save(); closeModal(); if (DB.drafts.length) recallDrafts(); } };
}
function moreSheet() {
  const m = modal(`<div class="mhead"><h3>More</h3></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
    <button class="b big" data-k="held">${ic('layers', 20)}Held orders (${DB.drafts.length})</button><button class="b big" data-k="drawer" data-s="drawer">${ic('drawer', 20)}Open drawer</button>
    <button class="b big" data-k="cash">${ic('cash', 20)}Cash in / out</button><button class="b big" data-k="clear">${ic('trash', 20)}Clear order</button>
    <button class="b big" data-k="split">${ic('split', 20)}Split bill</button><button class="b big" data-k="print">${ic('print', 20)}Print bill</button></div>`);
  m.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; closeModal();
    if (k === 'held') recallDrafts(); if (k === 'drawer') drawerAsk(); if (k === 'cash') cashInOut(); if (k === 'clear') clearCart();
    if (k === 'split') { if (!cur().cart.length) return toast('Add items first'); payNow(true); }
    if (k === 'print') { const c = cur(); if (!c.cart.length) return toast('Add items first'); printBill({ ...c, no: c.oid ? DB.orders.find(o => o.id === c.oid).no : 'DRAFT', ts: Date.now(), by: UI.user.name }); } };
}

/* ---------------- placing, paying ---------------- */
function placeOrder(silent) {
  const c = cur(); if (!c.cart.length && !(c.oid && (c.voids || []).length)) return null;
  if (c.type === 'Dine In' && !c.table && ST().opts.needTable) { pickTable(); return null; }
  let o; const fresh = c.cart.map(l => ({ ...l, d: l.q - (l.sent || 0) })).filter(l => l.d > 0);
  const cancels = [...(c.voids || []), ...c.cart.filter(l => l.q < (l.sent || 0)).map(l => ({ name: l.name, q: l.sent - l.q, cat: l.cat, note: l.note, by: l._ok }))];
  if (c.oid) {
    o = DB.orders.find(x => x.id === c.oid);
    if (o.table && o.table !== c.table) { const ot = DB.tables.find(x => x.id === o.table); if (ot && ot.oid === o.id) Object.assign(ot, { st: 'Available', oid: null, since: 0 }); }
    o.log = o.log || []; if (fresh.length) o.log.push({ ts: Date.now(), by: UI.user.name, add: fresh.map(l => l.d + '× ' + l.name).join(', ') });
    if (cancels.length) o.log.push({ ts: Date.now(), by: UI.user.name, cancel: cancels.map(l => l.q + '× ' + l.name).join(', '), ok: cancels.map(l => l.by).filter(Boolean)[0] });
    Object.assign(o, { cart: c.cart, type: c.type, table: c.table, cust: c.cust, disc: c.disc, cp: c.cp, cpCode: c.cpCode, note: c.note, edited: Date.now() });
    if (fresh.length && o.st !== 'Preparing') o.st = 'Preparing';
    if (!o.cart.length) { o.st = 'Void'; o.voidReason = 'All items removed'; o.voidBy = UI.user.name; o.voidTs = Date.now(); }
  }
  else { o = { id: uid(), no: ++DB.seq, ts: Date.now(), type: c.type, table: c.table, cust: c.cust, cart: c.cart, disc: c.disc, cp: c.cp, cpCode: c.cpCode, note: c.note, st: 'Preparing', paid: false, by: UI.user.name, plat: 'Till', log: [], shift: DB.shift.id }; DB.orders.push(o); }
  if (o.table && o.st !== 'Void') { const t = DB.tables.find(x => x.id === o.table); if (t) { if (t.st !== 'Occupied') t.since = Date.now(); t.st = 'Occupied'; t.oid = o.id; } }
  if (o.st === 'Void' && o.table) { const t = DB.tables.find(x => x.id === o.table); if (t && t.oid === o.id) Object.assign(t, { st: 'Available', oid: null, since: 0 }); }
  if ((fresh.length || cancels.length) && ST().pr.kotOnPlace) printKOT(o, fresh.map(l => ({ ...l, q: l.d })), !!c.oid, false, cancels);
  if (fresh.length) useStock(fresh);
  c.cart.forEach(l => { l.sent = l.q; delete l._ok; }); save();
  const wasEdit = !!c.oid; UI.cur = newCur({ type: c.type }); CS.sel = -1;
  if (!silent) { SFX.play('ok'); toast(wasEdit ? `Order #${o.no} updated${fresh.length || cancels.length ? ' · kitchen notified' : ''}` : `Order #${o.no} sent to kitchen`, 'ok'); sentFx(); renderCart(); updateBadges(); renderRail(); }
  return o;
}
/* little "sent" swoosh: the cart lines slide away toward the kitchen */
function sentFx() {
  if (document.body.classList.contains('noanim')) return; const box = $('#cart'); if (!box) return;
  const g = box.cloneNode(true); const r = box.getBoundingClientRect(); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:150;pointer-events:none`; document.body.appendChild(g);
  anim(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-30px) scale(.92)', opacity: 0 }], { duration: 420, easing: EASE }).finished.then(() => g.remove());
}
function cancelEdit() { const c = cur(); if (!c.oid) return; UI.cur = newCur({ type: c.type }); CS.sel = -1; renderCart(); updateBadges(); toast('Edit cancelled — order unchanged'); }
function payNow(split) { const c = cur(); if (!c.cart.length) return; const o = placeOrder(true); if (!o) return; renderCart(); updateBadges(); renderRail(); paySheet(o, split); }
function paySheet(o, split) {
  const t = totals(o), total = CUR.dec ? Math.round(t.total * 100) / 100 : Math.round(t.total); let mode = split ? 'Split' : 'Cash', ent = '';
  const m = modal(`<div class="pay"><div class="sum"><span class="muted">Order #${o.no} · ${esc(o.type)}${o.table ? ' · ' + esc(tableName(o.table)) : ''}</span><div class="amtb">${rs(total)}</div>
      <div class="scroll" style="max-height:200px;margin:10px 0">${o.cart.map(l => `<div class="tr" style="color:var(--tx);padding:4px 0"><span>${l.q} × ${esc(l.name)}</span><span>${rsn(l.q * l.price)}</span></div>`).join('')}</div>
      <div class="tr"><span>Subtotal</span><span>${rs(t.st)}</span></div>${t.dv ? `<div class="tr"><span>Discount</span><span>− ${rs(t.dv)}</span></div>` : ''}${t.sv ? `<div class="tr"><span>Service ${t.svp}%</span><span>${rs(t.sv)}</span></div>` : ''}
      <div class="chg" id="pyChg"><small class="muted" id="pyChL">Change</small><b id="pyChV">Rs 0</b></div></div>
    <div>${segHTML('pyM', [['Cash', 'Cash', 'cash'], ['Card', 'Card', 'card'], ['Split', 'Split', 'split']], mode)}
      <label class="lb" id="pyL">Cash received</label><div class="ent" id="pyE">Rs 0</div>
      <div class="qcash" id="pyQ"></div>
      <div class="keys" id="pyK">${['1', '2', '3', '4', '5', '6', '7', '8', '9', CUR.dec ? '.' : '00', '0', '⌫'].map(k => `<button data-k="${k}" data-s="key">${k}</button>`).join('')}</div>
      <div class="mrow"><button class="b big" onclick="closeModal()">Later</button><button class="b big ok" id="pyOk" style="flex:2">${ic('check', 22)}Complete</button></div></div></div>`, { wide: true });
  Dual.send({ t: 'pay', total }); const top = MODAL.stack[MODAL.stack.length - 1]; if (top) top.onClose = () => { if (!o.paid) Dual.send({ t: 'payCancel' }); };
  const qs = () => { const r = [total]; (CUR.dec ? [5, 10, 20, 50] : [500, 1000, 5000]).forEach(n => { const v = Math.ceil(total / n) * n; if (v > total && !r.includes(v)) r.push(v); }); return r.slice(0, 4); };
  const draw = () => {
    const v = +ent || 0; m.querySelector('#pyE').textContent = rs(v);
    m.querySelector('#pyL').textContent = mode === 'Card' ? 'Card amount' : mode === 'Split' ? 'Cash part (rest on card)' : 'Cash received';
    const ch = m.querySelector('#pyChg'); let txt, cls = '';
    if (mode === 'Cash') { const d = v - total; txt = v ? (d >= 0 ? rs(d) : 'Need ' + rs(-d)) : rs(0); cls = v ? (d >= 0 ? 'pos' : 'neg') : ''; m.querySelector('#pyChL').textContent = 'Change'; }
    else if (mode === 'Split') { txt = rs(Math.max(0, total - v)); m.querySelector('#pyChL').textContent = 'On card'; cls = v > total ? 'neg' : ''; }
    else { txt = rs(total); m.querySelector('#pyChL').textContent = 'Card charge'; }
    ch.className = 'chg ' + cls; m.querySelector('#pyChV').textContent = txt;
    m.querySelector('#pyQ').innerHTML = mode === 'Card' ? '' : qs().map(n => `<button class="b" data-q="${n}">${n === total ? 'Exact' : rsn(n)}</button>`).join('');
  };
  segInit(m.querySelector('#pyM'), v => { mode = v; ent = v === 'Card' ? String(total) : ''; draw(); }); draw();
  m.querySelector('#pyQ').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { ent = b.dataset.q; draw(); } };
  const typ = k => { if (k === '⌫') ent = ent.slice(0, -1); else if (k === '.') { if (!ent.includes('.')) ent = (ent || '0') + '.'; } else if (!/\.\d\d$/.test(ent)) ent = (ent + k).replace(/^0+(?=\d)/, '').slice(0, 9); draw(); };
  m.querySelector('#pyK').onclick = e => { const b = e.target.closest('[data-k]'); if (b) typ(b.dataset.k); };
  const kd = e => { if (!m.isConnected) return removeEventListener('keydown', kd); if (/^\d$/.test(e.key)) typ(e.key); else if (e.key === '.' && CUR.dec) typ('.'); else if (e.key === 'Backspace') typ('⌫'); else if (e.key === 'Enter') m.querySelector('#pyOk').click(); };
  addEventListener('keydown', kd);
  m.querySelector('#pyOk').onclick = () => {
    const v = +ent || 0; let cash = 0, card = 0, change = 0, tendered = 0;
    if (mode === 'Cash') { if (!v) { ent = String(total); } tendered = +ent; if (tendered < total) { SFX.play('bad'); anim(m.querySelector('#pyE'), [{ transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], { duration: 300 }); return toast('Amount is less than the total', 'bad'); } cash = total; change = tendered - total; }
    else if (mode === 'Card') { card = total; }
    else { if (v > total) return toast('Cash part is more than the total', 'bad'); cash = v; card = total - v; tendered = v; }
    removeEventListener('keydown', kd);
    completePay(o, { m: mode, cash, card, tendered, change, total }, m);
  };
}
function completePay(o, pay, card) {
  o.paid = true; o.pay = pay; o.paidTs = Date.now(); o.cashier = UI.user.name;
  if (o.cust) { const c = DB.customers.find(x => x.id === o.cust); if (c) { c.visits = (c.visits || 0) + 1; c.spend = (c.spend || 0) + pay.total; } }
  if (o.table && o.type === 'Dine In') { const t = DB.tables.find(x => x.id === o.table); if (t && t.oid === o.id) { t.st = 'Available'; t.oid = null; t.since = 0; } if (o.st === 'Ready') o.st = 'Served'; }
  save(); SFX.play('ok'); Dual.send({ t: 'thanks', total: pay.total, change: pay.change });
  if (typeof Sync !== 'undefined') Sync.order(o);
  if (pay.cash > 0 && ST().pr.drawerCash) openDrawer(false, 'Cash sale', o.no);
  if (ST().pr.billOnPay) printBill(o, pay);
  card.innerHTML = `<div style="text-align:center;padding:10px 0 4px"><svg class="done-ck" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><path d="M36 62l16 16 32-36"/></svg>
    <h3 style="font-size:24px">Payment complete</h3><p class="muted">Order #${o.no} · ${pay.m}${pay.card ? ' · Card ' + rs(pay.card) : ''}</p>
    ${pay.change ? `<div style="font-size:15px" class="muted">Change to give</div><div style="font-size:54px;font-weight:600;color:var(--ok);letter-spacing:-.02em" class="num">${rs(pay.change)}</div>` : ''}
    <div class="mrow" style="max-width:520px;margin:20px auto 0"><button class="b big" id="pdPr">${ic('print', 20)}Print again</button><button class="b big pri" id="pdNew" style="flex:2">New order</button></div></div>`;
  card.classList.remove('wide'); card.classList.add('mid');
  anim(card, [{ transform: 'scale(.96)' }, { transform: 'none' }], { duration: 400, easing: SPRING });
  card.querySelector('#pdPr').onclick = () => printBill(o, pay);
  card.querySelector('#pdNew').onclick = () => { closeModal(); if (UI.app === 'cashier') { renderCart(); updateBadges(); } else refresh(); };
  renderRail(); if (UI.app !== 'cashier') refresh();
}
function cashInOut() {
  let kind = 'in'; const m = modal(`<div class="mhead"><h3>Cash in / out</h3></div>${segHTML('ciK', [['in', 'Cash in'], ['out', 'Cash out']], 'in')}
    <label class="lb">Amount</label><input class="inp" id="ciA" inputmode="decimal" placeholder="0"><label class="lb">Reason</label><input class="inp" id="ciR" placeholder="e.g. Petty cash, vegetables">
    <div class="mrow"><button class="b" onclick="closeModal()">Cancel</button><button class="b pri" id="ciOk">Save & open drawer</button></div>`);
  segInit(m.querySelector('#ciK'), v => kind = v);
  m.querySelector('#ciOk').onclick = () => { const a = parseFloat(m.querySelector('#ciA').value) || 0; if (!a) return toast('Enter an amount');
    DB.cashlog.push({ ts: Date.now(), kind, a, r: m.querySelector('#ciR').value.trim(), by: UI.user.name, shift: DB.shift.id }); Sync.sheet('cash', { kind, amount: a, reason: m.querySelector('#ciR').value.trim(), by: UI.user.name, shift: DB.shift.id, date: fmtDate(Date.now()), time: fmtTime(Date.now()) }); if (kind === 'in') DB.shift.in += a; else DB.shift.out += a; save(); closeModal(); openDrawer(false, 'Cash ' + kind + (m.querySelector('#ciR').value.trim() ? ' · ' + m.querySelector('#ciR').value.trim() : '')); toast('Cash ' + kind + ' ' + rs(a) + ' saved', 'ok'); if (UI.app === 'reports') refresh(); };
}
