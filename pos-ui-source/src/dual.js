/* ===================== Dual POS: customer-facing second screen ===================== */
const IS_CD = location.hash === '#customer';
const Dual = {
  w: null, last: '', handlers: [],
  native: () => !!(window.tillpos && window.tillpos.dualSend),
  on(fn) { this.handlers.push(fn); },
  recv(m) { if (m && m.t) this.handlers.forEach(h => { try { h(m); } catch (e) { console.error(e); } }); },
  send(m) {
    if (IS_CD) { if (this.native()) window.tillpos.dualSend(m); else if (window.opener) window.opener.postMessage({ dg: 1, ...m }, '*'); return; }
    if (!ST().dual) return;
    if (this.native()) window.tillpos.dualSend(m); else if (this.w && !this.w.closed) this.w.postMessage({ dg: 1, ...m }, '*');
  },
  open() {
    ST().dual = true; save();
    if (this.native()) { window.tillpos.dualOpen(); toast('Customer screen opened on the second display', 'ok'); }
    else { this.w = window.open(location.href.split('#')[0] + '#customer', 'dgcustomer', 'width=1024,height=640'); if (!this.w) toast('Allow pop-ups to open the customer screen', 'bad'); else toast('Customer screen opened in a new window — drag it to the second screen', 'ok'); }
    setTimeout(() => this.sync(true), 1200);
  },
  close() { ST().dual = false; save(); if (this.native()) window.tillpos.dualClose(); else if (this.w) this.w.close(); },
  state() {
    const c = UI.cur || newCur(), t = totals(c);
    return { t: 'cart', name: ST().name, logo: DB.rest.logo || '', cart: c.cart.map(l => ({ n: l.name, q: l.q, p: l.price, note: l.note, cat: l.cat })), st: t.st, dv: t.dv, sv: t.sv, svp: t.svp, total: t.total, type: c.type, table: c.table ? tableName(c.table) : '', staff: UI.user ? UI.user.name : '', mode: isDark() ? 'dark' : 'light', acc: getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() };
  },
  sync(force) { if (IS_CD || !ST().dual) return; const s = this.state(), k = JSON.stringify(s); if (force || k !== this.last) { this.last = k; this.send(s); } }
};
addEventListener('message', e => { if (e.data && e.data.dg) Dual.recv(e.data); });
if (window.tillpos && window.tillpos.dualOn) window.tillpos.dualOn(m => Dual.recv(m));

/* ---------------- POS side ---------------- */
if (!IS_CD) {
  setInterval(() => Dual.sync(), 450);
  Dual.on(m => {
    if (m.t === 'hello') Dual.sync(true);
    if (m.t === 'pickTable') { const c = cur(), tb = DB.tables.find(x => x.id === m.id); if (!tb) return; c.table = tb.id; c.type = 'Dine In'; closeModal(); if (UI.app === 'cashier') renderCart(); SFX.play('ok'); toast(`Customer chose table ${tb.name}`, 'ok'); }
  });
  /* ask the customer to pick the table on their screen */
  window.askCustomerTable = function () {
    if (!ST().dual) return toast('Turn on Dual screen in Settings › Dual screen first');
    const free = DB.tables.filter(t => t.st === 'Available').map(t => ({ id: t.id, n: t.name, s: t.seats, f: t.floor, x: t.x, y: t.y, sh: t.shape }));
    Dual.send({ t: 'tables', tables: free, floors: DB.floors });
    modal(`<div style="text-align:center;padding:10px"><div class="cd-wait">${ic('tables', 40)}</div><h3 style="margin-top:12px">Waiting for the customer…</h3><p class="muted">They can choose a free table on the customer screen.</p><button class="b" onclick="Dual.send({t:'cancelTables'});closeModal()">Cancel</button></div>`);
  };
}

/* ---------------- customer screen ---------------- */
const CD = {
  s: null, idleT: 0, view: '',
  boot() {
    document.body.classList.add('cdm'); document.body.innerHTML = `<div id="cd"><div id="cdWall"></div>
      <section class="cdv" id="cdIdle"><div class="cd-stage"><div class="lg cd-logo" id="cdLogo"><img class="glo" src="${ASSET.glow}"><img class="body" src="${ASSET.logo_body}"><div class="dw"></div><div class="dr"><i></i></div></div>
        <div class="cd-word" id="cdWord"></div><div class="cd-tag">POINT OF SALE</div></div><div class="cd-rest" id="cdRest"></div><div class="cd-clock num" id="cdClock"></div></section>
      <section class="cdv" id="cdWel"><div class="cd-welc"><img src="${ASSET.logo}" class="cd-wl"><h1>Welcome!</h1><p id="cdWelN"></p></div></section>
      <section class="cdv" id="cdOrd"><div class="cd-ord"><header><img src="${ASSET.logo}"><div><b id="cdName"></b><small id="cdMeta"></small></div></header><div class="cd-lines" id="cdLines"></div></div>
        <aside class="cd-tot"><div class="cd-rows" id="cdRows"></div><div class="cd-big"><small>Total</small><b id="cdTotal"></b></div><p class="cd-note">Please check your order</p></aside></section>
      <section class="cdv" id="cdPay"><div class="cd-pay"><small>Amount to pay</small><b id="cdPayT"></b><p id="cdPayM">Cash or card — thank you</p><div class="cd-cards">${ic('cash', 40)}${ic('card', 40)}</div></div></section>
      <section class="cdv" id="cdTables"><div class="cd-tb"><h1>Choose your table</h1><p>Tap a free table</p><div class="cd-tgrid" id="cdTg"></div></div></section>
      <section class="cdv" id="cdThx"><div class="cd-thx"><svg class="done-ck" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><path d="M36 62l16 16 32-36"/></svg><h1>Thank you!</h1><p id="cdThxT"></p><p class="cd-come">Please come again</p><div id="cdConf"></div></div></section></div>`;
    document.documentElement.dataset.mode = 'dark'; applyLookCD();
    $('#cdWord').innerHTML = [...'counter'].map(c => `<span>${c}</span>`).join('');
    Dual.on(m => this.msg(m)); Dual.send({ t: 'hello' });
    $('#cdTg').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; $$('#cdTg button').forEach(x => x.classList.toggle('on', x === b)); SFX.play('ok'); Dual.send({ t: 'pickTable', id: b.dataset.t }); setTimeout(() => this.show(this.s && this.s.cart.length ? 'cdOrd' : 'cdIdle'), 900); };
    addEventListener('pointerdown', () => { SFX.init(); if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume(); }, { once: true });
    setInterval(() => { const n = new Date(); $('#cdClock').textContent = hm(n) + ' ' + ampm(n); }, 1000);
    this.show('cdIdle'); this.loop();
  },
  show(id) {
    if (this.view === id) return; const prev = this.view && $('#' + this.view), next = $('#' + id); this.view = id;
    if (prev) { anim(prev, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 380, easing: EASE, fill: 'forwards' }).finished.then(() => { prev.classList.remove('on'); prev.getAnimations().forEach(a => a.cancel()); }); }
    next.classList.add('on'); anim(next, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE });
    if (id === 'cdIdle') this.loop();
  },
  /* the Counter intro, replayed like a screensaver while nobody is ordering */
  loop() {
    clearTimeout(this.loopT); if (this.view !== 'cdIdle') return;
    const L = $('#cdLogo'), body = L.querySelector('.body'), dr = L.querySelector('.dr'), dw = L.querySelector('.dw'), glo = L.querySelector('.glo');
    [body, dr, dw, glo, ...$$('#cdWord span'), $('.cd-tag')].forEach(e => e.getAnimations().forEach(a => a.cancel()));
    const fly = [{ transform: 'translateY(40px) scale(3) rotateY(-50deg)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }];
    [body, dr, dw].forEach(e => anim(e, fly, { duration: 1300, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' }));
    anim(glo, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.2)', offset: .4 }, { opacity: .6, transform: 'none' }], { duration: 1600, delay: 1100, fill: 'both' });
    anim(dr, [{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(-76deg)' }], { duration: 900, delay: 1300, easing: SPRING, fill: 'forwards' });
    anim(dw, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1300, fill: 'forwards' });
    $$('#cdWord span').forEach((s, i) => anim(s, [{ opacity: 0, transform: 'translateY(30px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 1550 + i * 55, easing: SPRING, fill: 'both' }));
    anim($('.cd-tag'), [{ opacity: 0, letterSpacing: '1em' }, { opacity: 1, letterSpacing: '.5em' }], { duration: 1000, delay: 2300, easing: EASE, fill: 'both' });
    this.loopT = setTimeout(() => { [body, dr, dw, ...$$('#cdWord span')].forEach(e => anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' })); this.loopT = setTimeout(() => this.loop(), 900); }, 11000);
  },
  msg(m) {
    if (m.t === 'cart') {
      const was = this.s; this.s = m; $('#cdRest').textContent = m.name; document.documentElement.style.setProperty('--acc', m.acc || '#2f7cf6');
      if (!m.cart.length) { if (this.view === 'cdOrd' || this.view === 'cdWel') { clearTimeout(this.idleT); this.idleT = setTimeout(() => this.show('cdIdle'), 2500); } return; }
      clearTimeout(this.idleT);
      if (!was || !was.cart.length) { if (this.view !== 'cdThx') { $('#cdWelN').textContent = m.name; this.show('cdWel'); SFX.play('unlock'); setTimeout(() => { if (this.s && this.s.cart.length) { this.render(this.s, null); this.show('cdOrd'); } }, 1700); } return; }
      this.render(m, was); if (this.view !== 'cdOrd' && this.view !== 'cdWel' && this.view !== 'cdTables') this.show('cdOrd');
    }
    if (m.t === 'pay') { $('#cdPayT').textContent = rs(m.total); this.show('cdPay'); }
    if (m.t === 'payCancel' && this.s) this.show(this.s.cart.length ? 'cdOrd' : 'cdIdle');
    if (m.t === 'thanks') { $('#cdThxT').textContent = m.change ? 'Your change: ' + rs(m.change) : 'Paid ' + rs(m.total); this.show('cdThx'); SFX.play('ok'); this.confetti(); clearTimeout(this.idleT); this.idleT = setTimeout(() => this.show('cdIdle'), 7000); }
    if (m.t === 'tables') { const fl = {}; m.tables.forEach(t => (fl[t.f] = fl[t.f] || []).push(t));
      $('#cdTg').innerHTML = Object.entries(fl).map(([f, ts]) => `<h3>${esc((m.floors.find(x => x.id === f) || {}).name || f)}</h3><div class="cd-trow">${ts.map(t => `<button data-t="${t.id}" class="${t.sh}"><b>${esc(t.n)}</b><small>${t.s} seats</small></button>`).join('')}</div>`).join('') || '<p>No free tables right now — please ask our staff.</p>';
      this.show('cdTables'); }
    if (m.t === 'cancelTables' && this.view === 'cdTables') this.show(this.s && this.s.cart.length ? 'cdOrd' : 'cdIdle');
  },
  render(m, was) {
    $('#cdName').textContent = m.name; $('#cdMeta').textContent = [m.type, m.table && 'Table ' + m.table, m.staff && 'Served by ' + m.staff].filter(Boolean).join(' · ');
    const old = was ? Object.fromEntries(was.cart.map(l => [l.n + '|' + (l.note || ''), l.q])) : {};
    $('#cdLines').innerHTML = m.cart.map(l => { const k = l.n + '|' + (l.note || ''), n = !(k in old), up = !n && old[k] !== l.q;
      return `<div class="cdl ${n ? 'new' : ''} ${up ? 'up' : ''}"><span class="q">${l.q}×</span><span class="n">${esc(l.n)}${l.note ? `<em>${esc(l.note)}</em>` : ''}</span><b>${rsn(l.q * l.p)}</b></div>`; }).join('');
    const nl = $('#cdLines .cdl.new:last-child') || $('#cdLines .cdl.up'); if (nl) nl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('#cdRows').innerHTML = `<div class="tr"><span>Subtotal</span><span>${rs(m.st)}</span></div>${m.dv ? `<div class="tr"><span>Discount</span><span>− ${rs(m.dv)}</span></div>` : ''}${m.sv ? `<div class="tr"><span>Service ${m.svp}%</span><span>${rs(m.sv)}</span></div>` : ''}`;
    const T = $('#cdTotal'); if (T.textContent !== rs(m.total)) { T.textContent = rs(m.total); anim(T, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 420, easing: SPRING }); }
  },
  confetti() {
    const box = $('#cdConf'); box.innerHTML = ''; if (document.body.classList.contains('noanim')) return;
    const cols = ['#2f7cf6', '#22b07d', '#f0a020', '#e5484d', '#8b46d6', '#5fd8f2'];
    for (let i = 0; i < 46; i++) { const p = document.createElement('i'); p.style.background = cols[i % cols.length]; p.style.left = (Math.random() * 100) + '%'; box.appendChild(p);
      anim(p, [{ transform: `translateY(-20vh) rotate(0)`, opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 200}px,${80 + Math.random() * 30}vh) rotate(${Math.random() * 720}deg)`, opacity: .9 }], { duration: 2200 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' }); }
  }
};
function applyLookCD() { document.documentElement.dataset.theme = 'vision'; document.documentElement.style.setProperty('--wall', `url(${ASSET.w_aurora})`); }
