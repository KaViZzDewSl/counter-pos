/* ===================== Uber Eats & PickMe mode: what is in stock right now, published to the delivery apps ===================== */
const PLATS = { uber: { n: 'Uber Eats', acc: '#06c167', bg: '#000', fg: '#fff', tag: 'Uber mode' }, pickme: { n: 'PickMe Food', acc: '#ffc20e', bg: '#1b1b1b', fg: '#ffc20e', tag: 'PickMe mode' } };
APPS.platform = { n: 'Uber & PickMe', i: 'bike', g: ['#2b2b2b', '#06c167'] };
if (!ALL_APPS.includes('platform')) ALL_APPS.push('platform');
if ((DB.v || 0) < 4) { DB.users.forEach(u => { if (u.apps.includes('settings') && !u.apps.includes('platform')) u.apps.push('platform'); }); DB.v = 4; save(); }
const PL = { p: 'uber', q: '', only: false };
function platData(p) { DB.plat = DB.plat || {}; return DB.plat[p] = DB.plat[p] || { items: {}, markup: 0, pub: 0, pending: false }; }
function platItem(p, m) { const d = platData(p); return d.items[m.id] = d.items[m.id] || { on: true, price: null }; }
const platPrice = (p, m) => { const it = platItem(p, m); return it.price != null ? it.price : Math.round(m.price * (1 + (platData(p).markup || 0) / 100)); };
function platLive(p) { return DB.menu.filter(m => platItem(p, m).on && !m.out && (m.stock == null || m.stock > 0)); }
VIEWS.platform = pg => {
  const P = PLATS[PL.p], d = platData(PL.p), q = PL.q.toLowerCase();
  const list = DB.menu.filter(m => (!q || m.name.toLowerCase().includes(q)) && (!PL.only || (m.stock == null || m.stock > 0) && !m.out));
  pg.style.setProperty('--acc', P.acc); pg.classList.add('plat', 'plat-' + PL.p);
  pg.innerHTML = `<div class="pl-hero" style="background:${P.bg};color:${P.fg}"><div><small>${P.tag}</small><h1>${P.n}</h1><span>${platLive(PL.p).length} of ${DB.menu.length} items live · ${d.pub ? 'published ' + ago(d.pub) + ' ago' : 'not published yet'}${d.pending ? ' · waiting for cloud' : ''}</span></div>
      <span class="sp"></span>${segHTML('plP', Object.entries(PLATS).map(([k, v]) => [k, v.n]), PL.p)}<button class="b big pl-pub" id="plGo">${ic('cloud', 20)}Publish to ${P.n}</button></div>
    <div class="pl-bar"><div class="fld" style="flex:1;max-width:340px">${ic('search', 18)}<input id="plQ" placeholder="Search items" value="${esc(PL.q)}"></div>
      <button class="b ${PL.only ? 'pri' : ''}" id="plO">${ic('check', 18)}In stock only</button><span class="sp"></span>
      <span class="muted">Price markup</span><input class="inp" id="plM" inputmode="decimal" style="width:90px" value="${d.markup || 0}"><span class="muted">%</span>
      <button class="b" id="plA">${ic('eye', 18)}All on</button><button class="b" id="plN">${ic('x', 18)}All off</button></div>
    <div class="pl-list scroll">${cats().slice(1).map(c => { const L = list.filter(m => m.cat === c); if (!L.length) return '';
      return `<div class="pl-cat"><h3><i style="background:${catColor(c)}"></i>${esc(c)}<small>${L.filter(m => platItem(PL.p, m).on).length}/${L.length} on</small></h3>${L.map(m => { const it = platItem(PL.p, m), live = it.on && !m.out && (m.stock == null || m.stock > 0);
        return `<div class="pl-row ${live ? 'live' : ''}" data-m="${m.id}"><span class="sq" style="background:${catColor(m.cat)}">${glyph(m.name)}</span><div class="t"><b>${esc(m.name)}</b><small>POS ${rs(m.price)}${m.out ? ' · sold out in store' : ''}</small></div>
          <label class="pl-pr">${P.n.split(' ')[0]} price<input class="inp" data-k="price" inputmode="decimal" value="${platPrice(PL.p, m)}"></label>
          <div class="pl-st"><small>Stock today</small><div class="stp"><button data-k="st-">${ic('minus', 16, 2.2)}</button><span>${m.stock == null ? '∞' : m.stock}</span><button data-k="st+">${ic('plus', 16, 2.2)}</button></div><button class="lnk" data-k="inf">${m.stock == null ? 'set count' : 'unlimited'}</button></div>
          <div class="sw ${it.on ? 'on' : ''}" data-k="on"></div></div>`; }).join('')}</div>`; }).join('') || `<div class="empty">${ic('search', 40)}<b>No items</b></div>`}</div>`;
  segInit($('#plP', pg), v => { PL.p = v; refresh(); });
  $('#plGo', pg).onclick = () => publishPlat(PL.p);
  $('#plO', pg).onclick = () => { PL.only = !PL.only; refresh(); };
  $('#plA', pg).onclick = () => { DB.menu.forEach(m => platItem(PL.p, m).on = true); save(); refresh(); };
  $('#plN', pg).onclick = () => { DB.menu.forEach(m => platItem(PL.p, m).on = false); save(); refresh(); };
  $('#plM', pg).onchange = e => { d.markup = parseFloat(e.target.value) || 0; DB.menu.forEach(m => platItem(PL.p, m).price = null); save(); refresh(); };
  const qi = $('#plQ', pg); qi.oninput = () => { PL.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { refresh(); const n = $('#plQ'); n.focus(); n.setSelectionRange(99, 99); }, 300); };
  const L = pg.querySelector('.pl-list');
  L.addEventListener('click', e => { const b = e.target.closest('[data-k]'), r = e.target.closest('.pl-row'); if (!b || !r || b.tagName === 'INPUT') return; const m = DB.menu.find(x => x.id === r.dataset.m), it = platItem(PL.p, m), k = b.dataset.k;
    if (k === 'on') { it.on = !it.on; b.classList.toggle('on', it.on); }
    if (k === 'st+') m.stock = (m.stock ?? 0) + 1; if (k === 'st-') m.stock = Math.max(0, (m.stock ?? 1) - 1); if (k === 'inf') m.stock = m.stock == null ? 10 : null;
    if (k.startsWith('st') || k === 'inf') { r.querySelector('.stp span').textContent = m.stock == null ? '∞' : m.stock; r.querySelector('.lnk').textContent = m.stock == null ? 'set count' : 'unlimited'; anim(r.querySelector('.stp span'), [{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 300, easing: SPRING }); if (m.stock === 0) toast(m.name + ' — out of stock on all channels'); }
    r.classList.toggle('live', it.on && !m.out && (m.stock == null || m.stock > 0)); d.dirty = 1; save(); });
  L.addEventListener('change', e => { const i = e.target.closest('[data-k=price]'); if (!i) return; const m = DB.menu.find(x => x.id === i.closest('.pl-row').dataset.m); platItem(PL.p, m).price = parseFloat(i.value) || m.price; d.dirty = 1; save(); });
};
async function publishPlat(p) {
  const d = platData(p), items = platLive(p).map(m => ({ id: m.id, name: m.name, cat: m.cat, price: platPrice(p, m), stock: m.stock ?? null }));
  try { await Sync.publishPlatform(p, items); d.pub = Date.now(); d.pending = false; d.dirty = 0; save(); SFX.play('ok'); toast(`${PLATS[p].n} updated · ${items.length} items live`, 'ok'); }
  catch (e) { d.pending = true; save(); toast((e && e.message) || 'Will publish when cloud connects', 'bad'); }
  if (UI.app === 'platform') refresh();
}
/* POS sales use up stock; when an item runs out, the delivery apps are updated too */
function useStock(lines) {
  let gone = [];
  lines.forEach(l => { const m = DB.menu.find(x => x.id === l.mid); if (m && m.stock != null) { const was = m.stock; m.stock = Math.max(0, m.stock - (l.d ?? l.q)); if (was > 0 && m.stock === 0) gone.push(m.name); } });
  if (gone.length) { toast(gone.join(', ') + ' — now out of stock', 'bad'); Object.keys(PLATS).forEach(p => { if (platData(p).pub) publishPlat(p); }); }
}
