/* ===================== Cloud: Firebase (waiter app orders, admin updates, platform menus) + Google Sheet log ===================== */
const FB_DEFAULT = { apiKey: 'YOUR-API-KEY', authDomain: 'YOUR-PROJECT.firebaseapp.com', projectId: 'YOUR-PROJECT' };
const sha = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dg:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } };
const Sync = {
  db: null, code: '', st: 'off', err: '', unsub: [], hb: 0, q: [],
  conf() { const c = fbCfg(); return c.apiKey && c.projectId && c.projectId !== 'YOUR-PROJECT' ? { ...FB_DEFAULT, apiKey: c.apiKey, projectId: c.projectId, authDomain: c.projectId + '.firebaseapp.com', appId: c.appId || FB_DEFAULT.appId } : FB_DEFAULT; },
  async sdk() {
    if (window.firebase && firebase.firestore) return;
    const tryLoad = async base => { await loadJS(base + 'firebase-app-compat.js'); await loadJS(base + 'firebase-auth-compat.js').catch(() => {}); await loadJS(base + 'firebase-firestore-compat.js'); };
    try { await tryLoad('vendor/'); if (!window.firebase || !firebase.firestore) throw 0; } catch (e) { await tryLoad('https://www.gstatic.com/firebasejs/10.12.2/'); }
  },
  async start() {
    this.stop(); this.code = (DB.rest.code || '').trim().toLowerCase(); if (!ST().cloudOn || !this.code || IS_CD) { this.st = 'off'; return; }
    this.st = 'connecting'; this.badge();
    try {
      await this.sdk(); const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(this.conf());
      if (firebase.auth) { try { if (!firebase.auth().currentUser) await firebase.auth().signInAnonymously(); } catch (e) { /* anonymous sign-in may be off — rules can still allow */ } }
      this.db = firebase.firestore(); const R = this.db.collection('restaurants').doc(this.code);
      this.unsub.push(R.onSnapshot(d => { if (d.exists) this.applyRest(d.data()); this.st = 'online'; this.badge(); }, e => this.fail(e)));
      this.unsub.push(R.collection('orders').where('status', '==', 'new').onSnapshot(s => s.docChanges().forEach(ch => { if (ch.type === 'added') this.accept(ch.doc); }), e => this.fail(e)));
      this.unsub.push(R.collection('calls').where('done', '==', false).onSnapshot(s => { DB.calls = s.docs.map(d => ({ id: d.id, ...d.data() })); save(); if (s.docChanges().some(c => c.type === 'added') && DB.calls.length) { SFX.play('ok'); toast('Waiter call · table ' + tableName(DB.calls[DB.calls.length - 1].table), 'ok'); } if (UI.app === 'live') refresh(); }, () => {}));
      this.beat(); this.hb = setInterval(() => this.beat(), 30000);
    } catch (e) { this.fail(e); }
  },
  stop() { this.unsub.forEach(u => { try { u(); } catch (e) {} }); this.unsub = []; clearInterval(this.hb); },
  fail(e) { this.st = 'error'; this.err = (e && (e.code || e.message)) || 'offline'; this.badge(); console.warn('cloud', e); },
  badge() { const b = $('#sbNet'); if (b && UI.screen === 'home') renderHome(); },
  R() { return this.db.collection('restaurants').doc(this.code); },
  /* POS publishes its live state so the waiter app can show tables, menu and staff */
  async beat() {
    if (!this.db) return; const t = todayStats();
    const users = await Promise.all(DB.users.map(async u => ({ id: u.id, name: u.name, role: u.role, ph: await sha(u.pin), color: u.color })));
    this.R().collection('live').doc('state').set({ online: Date.now(), name: ST().name, logo: DB.rest.logo || '', accent: ST().accent, currency: CUR.sym, shiftOpen: !!DB.shift.open,
      floors: DB.floors, tables: DB.tables.map(x => ({ id: x.id, name: x.name, floor: x.floor, seats: x.seats, st: x.st, shape: x.shape })),
      menu: DB.menu.map(m => ({ id: m.id, cat: m.cat, name: m.name, price: m.price, out: !!m.out || (m.stock != null && m.stock <= 0) })), cats: cats().slice(1).map(c => ({ n: c, c: catColor(c) })), users,
      today: { sales: Math.round(t.sales), orders: t.count, open: t.open } }, { merge: true }).then(() => { this.st = 'online'; Object.keys(PLATS).forEach(p => { if (platData(p).pending) publishPlat(p); }); }).catch(e => this.fail(e));
  },
  applyRest(d) {
    const s = ST(); let ch = false;
    if (d.version && d.version === DB.rest.cloud) return; DB.rest.cloud = d.version || '';
    if (d.name) { s.name = d.name; ch = true; } if (d.logo !== undefined) DB.rest.logo = d.logo || null; if (d.address) s.addr = d.address; if (d.phone) s.phone = d.phone; if (d.footer) s.footer = d.footer;
    if (d.accent) s.accent = d.accent; if (d.theme && THEMES[d.theme]) s.theme = d.theme; if (d.layout) s.layout = d.layout; if (d.svc != null) s.svc = +d.svc; if (d.currency) s.currency = d.currency;
    if (Array.isArray(d.menu) && d.menu.length) { const old = Object.fromEntries(DB.menu.map(m => [m.cat + '|' + m.name, m]));
      DB.menu = d.menu.map((m, i) => { const o = old[(m.cat || 'Menu') + '|' + m.name] || {}; return { id: m.id || 'M' + (i + 1), cat: m.cat || 'Menu', name: m.name, price: +m.price || 0, fav: !!m.fav || !!o.fav, out: !!o.out, stock: o.stock ?? null }; });
      cats().slice(1).forEach((c, i) => { const cc = (d.catColors || {})[c]; if (cc) DB.catColors[c] = cc; else if (!DB.catColors[c]) DB.catColors[c] = ACCENTS[i % ACCENTS.length]; }); }
    save(); applyLook(); buildLogoRaster(); if (UI.screen === 'shell') refresh(); else if (UI.screen === 'home') renderHome(); else if (UI.screen === 'lock') { renderLock(); if (isOrig()) pcShow(true); }
    this.beat(); toast('Update received from the admin panel' + (d.version ? ' · v' + d.version : ''), 'ok');
  },
  /* an order sent from the waiter phone app: KOT to the kitchen + bill on the receipt printer */
  async accept(doc) {
    const d = doc.data(); if (DB.orders.some(o => o.cloudId === doc.id)) return;
    const lines = (d.items || []).map(it => { const m = DB.menu.find(x => x.id === it.id) || {}; return { mid: it.id, name: it.name || m.name, price: +(it.price ?? m.price) || 0, cat: m.cat || it.cat || '', q: +it.q || 1, note: it.note || '', sent: 0 }; }).filter(l => l.q > 0);
    if (!lines.length) return; const tb = DB.tables.find(t => t.id === d.table);
    let o = tb && tb.oid && DB.orders.find(x => x.id === tb.oid && !x.paid && x.st !== 'Void'), addOn = !!o;
    if (o) { lines.forEach(l => o.cart.push({ ...l, sent: l.q })); o.st = 'Preparing'; o.log = o.log || []; o.log.push({ ts: Date.now(), by: d.waiter || 'Waiter app', add: lines.map(l => l.q + '× ' + l.name).join(', ') }); }
    else { o = { id: uid(), no: ++DB.seq, ts: Date.now(), type: d.type || (tb ? 'Dine In' : 'Takeaway'), table: tb ? tb.id : null, cust: null, cart: lines.map(l => ({ ...l, sent: l.q })), disc: null, cp: null, cpCode: '', note: d.note || '', st: 'Preparing', paid: false, by: d.waiter || 'Waiter app', plat: 'Waiter', log: [], shift: DB.shift.id, cloudId: doc.id }; DB.orders.push(o);
      if (tb) Object.assign(tb, { st: 'Occupied', oid: o.id, since: Date.now() }); }
    lines.forEach(l => { const m = DB.menu.find(x => x.id === l.mid); if (m && m.stock != null) m.stock = Math.max(0, m.stock - l.q); });
    save(); printKOT(o, lines, addOn); if (ST().pr.waiterBill !== false) printBill(o);
    SFX.play('ok'); toast(`Waiter order${tb ? ' · table ' + tb.name : ''} · #${o.no} printed`, 'ok'); renderRail(); if (['live', 'tables'].includes(UI.app)) refresh();
    try { await doc.ref.update({ status: 'accepted', no: o.no, posTs: Date.now(), bill: ST().pr.waiterBill !== false }); } catch (e) {}
    this.sheet('orders', this.flat(o)); this.beat();
  },
  publishPlatform(p, items) { if (!this.db) return Promise.reject(new Error('Cloud is not connected — Settings › Cloud sync')); return this.R().collection('platform').doc(p).set({ items, updatedAt: Date.now(), by: UI.user ? UI.user.name : '' }); },
  /* ---------- Google Sheet (Apps Script web app) ---------- */
  flat(o) { const t = totals(o); return { no: o.no, date: fmtDate(o.ts), time: fmtTime(o.ts), type: o.type, table: tableName(o.table), staff: o.by, cashier: o.cashier || '', platform: o.plat || 'POS', status: o.st, paid: o.paid ? 'yes' : 'no', method: o.pay ? o.pay.m : '', subtotal: Math.round(t.st), discount: Math.round(t.dv), service: Math.round(t.sv), total: Math.round(t.total), items: o.cart.map(l => l.q + 'x ' + l.name).join('; '), shift: o.shift || '', restaurant: ST().name }; },
  order(o) { this.sheet('orders', this.flat(o)); o.cart.forEach(l => this.sheet('items', { no: o.no, date: fmtDate(o.ts), item: l.name, category: l.cat, qty: l.q, price: l.price, amount: l.q * l.price, note: l.note || '' })); this.beat(); },
  sheet(kind, row) { if (!ST().sheetUrl) return; DB.sheetQ = DB.sheetQ || []; DB.sheetQ.push({ kind, row: { ...row, logged: new Date().toISOString() } }); if (DB.sheetQ.length > 2000) DB.sheetQ.splice(0, 500); save(); clearTimeout(this.sq); this.sq = setTimeout(() => this.flush(), 1500); },
  async flush() {
    const Q = DB.sheetQ || []; if (!Q.length || !ST().sheetUrl || !navigator.onLine) return; const batch = Q.slice(0, 60);
    try { await fetch(ST().sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ rows: batch }) }); DB.sheetQ.splice(0, batch.length); save(); if (DB.sheetQ.length) setTimeout(() => this.flush(), 800); }
    catch (e) { setTimeout(() => this.flush(), 60000); }
  }
};
addEventListener('online', () => Sync.flush());
