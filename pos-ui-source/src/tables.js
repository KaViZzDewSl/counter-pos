/* ===================== Tables: transparent 3D building + 2D plan + editor ===================== */
const TB = { floor: null, sel: null, rx: 56, rz: -24, zm: 1, mode: null, edit: false };
const FW = 820, FH = 520, FZ = 190, WH = 110;
function tSize(t) { return t.shape === 'round' ? (t.seats <= 2 ? [74, 74] : t.seats <= 4 ? [92, 92] : [112, 112]) : [Math.max(80, 40 + t.seats * 18), t.seats <= 2 ? 66 : 80]; }
function chairsHTML(t) {
  const [w, h] = tSize(t), n = t.seats, out = [];
  if (t.shape === 'round') { const R = w / 2 + 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; out.push([w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R]); } }
  else { const per = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const top = i < per, k = top ? i : i - per, cnt = top ? per : n - per; out.push([w * (k + 1) / (cnt + 1), top ? -16 : h + 16]); } }
  return out.map(([x, y]) => `<i class="ch" style="left:${x}px;top:${y}px"></i>`).join('');
}
function tableHTML(t) {
  const [w, h] = tSize(t), o = t.oid && DB.orders.find(x => x.id === t.oid), st = o && o.st === 'Ready' ? 'Billing' : t.st;
  return `<div class="tb3 ${t.shape} ${st} ${TB.sel === t.id ? 'sel' : ''}" data-t="${t.id}" style="left:${t.x}%;top:${t.y}%;width:${w}px;height:${h}px;--tr:${t.shape === 'round' ? '50%' : '14px'}">
    <div class="ring"></div><div class="sh"></div><div class="lg3"></div>${chairsHTML(t)}<div class="top"></div>
    <div class="lab"><span class="dot"></span>${esc(t.name)}${o ? `<small>${rsn(totals(o).total)}</small>` : `<small>${t.seats}p</small>`}</div></div>`;
}
function floorHTML(f, i) {
  const w = `background:linear-gradient(to top,rgba(150,205,255,.9),rgba(190,225,255,.45));`;
  return `<div class="fl" data-f="${f.id}" data-i="${i}">
    <div class="slab"></div><div class="edge"></div><div class="edge r"></div>
    <div class="wlab">${esc(f.name)}<small>${DB.tables.filter(t => t.floor === f.id && t.st === 'Available').length} free of ${DB.tables.filter(t => t.floor === f.id).length}</small></div>
    <div class="deco" style="left:${FW - 190}px;top:24px;width:160px;height:54px"></div>
    <i class="plant" style="left:16px;top:${FH - 50}px"></i><i class="plant" style="left:${FW - 50}px;top:${FH - 50}px"></i>
    <div class="wall bw" style="${w}left:0;top:0;width:${FW}px;height:${WH}px;transform-origin:0 0;transform:rotateX(90deg)"></div>
    <div class="wall bw" style="${w}left:0;top:0;width:${WH}px;height:${FH}px;transform-origin:0 0;transform:rotateY(-90deg)"></div>
    <div class="wall fw" style="${w}left:0;top:${FH}px;width:${FW}px;height:${WH}px;transform-origin:0 0;transform:rotateX(90deg)"></div>
    <div class="wall fw" style="${w}left:${FW}px;top:0;width:${WH}px;height:${FH}px;transform-origin:0 0;transform:rotateY(-90deg)"></div>
    ${DB.tables.filter(t => t.floor === f.id).map(tableHTML).join('')}</div>`;
}
VIEWS.tables = pg => {
  if (!TB.floor || !DB.floors.find(f => f.id === TB.floor)) TB.floor = DB.floors[0].id;
  const flat = TB.edit || (TB.mode ? TB.mode === '2d' : document.body.classList.contains('lite'));
  const cnt = s => DB.tables.filter(t => t.st === s && t.floor === TB.floor).length;
  pg.innerHTML = `<div class="tbl"><div class="stagew">
      <div class="ph"><h1>${TB.edit ? 'Edit floor plan' : 'Tables'}</h1>${segHTML('tbF', DB.floors.map(f => [f.id, f.name, 'layers']), TB.floor)}${TB.edit ? '' : segHTML('tbV', [['3d', '3D', 'cube'], ['2d', 'Plan', 'map']], flat ? '2d' : '3d')}
        ${UI.user.apps.includes('settings') ? `<button class="b ${TB.edit ? 'pri' : ''}" id="tbEd">${ic(TB.edit ? 'check' : 'edit', 18)}${TB.edit ? 'Done' : 'Edit'}</button>` : ''}</div>
      <div class="stage surface ${flat ? 'flat' : ''} ${TB.edit ? 'ed' : ''}" id="stg"><div class="bld" id="bld">${DB.floors.map(floorHTML).join('')}</div>
        <div class="ttools">${TB.edit ? `<button class="b pri" id="tbAdd">${ic('plus', 18)}Add table</button><span class="muted" style="margin-left:6px">Drag tables to move · tap to edit</span>` :
          `<div class="legend surface"><span><i class="dot" style="color:#22b07d"></i>Free ${cnt('Available')}</span><span><i class="dot" style="color:#f0701a"></i>Seated ${cnt('Occupied')}</span><span><i class="dot" style="color:#2f7cf6"></i>Reserved ${cnt('Reserved')}</span><span><i class="dot" style="color:#c43b8f"></i>Bill</span></div>`}
          <span class="sp"></span><button class="b ic surface" id="tbZo">${ic('minus', 18)}</button><button class="b ic surface" id="tbRs">${ic('refresh', 18)}</button><button class="b ic surface" id="tbZi">${ic('plus', 18)}</button></div></div></div>
    <aside class="tside surface" id="tside"></aside></div>`;
  const stg = $('#stg', pg);
  segInit($('#tbF', pg), v => { TB.floor = v; TB.sel = null; layoutFloors(true); tSide(); SFX.play('nav'); });
  const tv = $('#tbV', pg); if (tv) segInit(tv, v => { TB.mode = v; stg.classList.toggle('flat', v === '2d'); setCam(true); layoutFloors(); if (v === '3d') enter3D(); });
  const ed = $('#tbEd', pg); if (ed) ed.onclick = () => { TB.edit = !TB.edit; TB.sel = null; refresh(); };
  const add = $('#tbAdd', pg); if (add) add.onclick = () => { const n = DB.tables.length + 1; const id = 'T' + Date.now().toString(36).slice(-4).toUpperCase(); DB.tables.push({ id, name: 'T' + n, floor: TB.floor, x: 50, y: 50, shape: 'rect', seats: 4, st: 'Available', oid: null, since: 0 }); save(); refresh(); };
  $('#tbZi', pg).onclick = () => { TB.zm = clamp(TB.zm + .15, .5, 2); setCam(true); };
  $('#tbZo', pg).onclick = () => { TB.zm = clamp(TB.zm - .15, .5, 2); setCam(true); };
  $('#tbRs', pg).onclick = () => { TB.rx = 56; TB.rz = -24; TB.zm = 1; setCam(true); };
  requestAnimationFrame(() => { fitStage(); setCam(true); layoutFloors(true); if (!flat) enter3D(); else anim($('#bld'), [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1 }], { duration: 400, easing: EASE }); });
  wireStage(stg); tSide();
};
function fitStage() { const s = $('#stg'); if (!s) return; const k = Math.min(s.clientWidth / (FW + 160), s.clientHeight / (FH + 140)); TB.fit = clamp(k, .45, 1.4); }
function camStr() { const s = $('#stg'), flat = s && s.classList.contains('flat'), z = TB.zm * (TB.fit || 1); return flat ? `scale(${z})` : `rotateX(${TB.rx}deg) rotateZ(${TB.rz}deg) scale(${z * 1.05})`; }
function setCam(smooth) {
  const b = $('#bld'), s = $('#stg'); if (!b) return; s.style.setProperty('--rx', TB.rx + 'deg'); s.style.setProperty('--rz', TB.rz + 'deg');
  b.style.transition = smooth ? 'transform .7s var(--spring)' : 'none'; b.style.transform = camStr();
}
function layoutFloors(first) {
  const s = $('#stg'); if (!s) return; const flat = s.classList.contains('flat'), si = DB.floors.findIndex(f => f.id === TB.floor);
  $$('.fl', s).forEach(f => { const i = +f.dataset.i, d = i - si;
    if (flat) { f.style.transform = ''; f.style.display = d === 0 ? '' : 'none'; f.classList.remove('dim'); return; }
    f.style.display = ''; f.classList.toggle('dim', d < 0);
    f.style.transform = d === 0 ? 'translateZ(0)' : d < 0 ? `translateZ(${d * FZ}px)` : `translateZ(${d * FZ + 520}px)`;
    f.style.visibility = d > 0 ? 'hidden' : ''; f.style.transitionDelay = first ? '0s' : ''; });
}
function enter3D() {
  if (document.body.classList.contains('noanim')) return;
  const b = $('#bld'), s = $('#stg'), si = DB.floors.findIndex(f => f.id === TB.floor), fin = camStr();
  // whole building flies in, assembled, with solid glass walls
  $$('.fl', s).forEach(f => { const i = +f.dataset.i, d = i - si; f.style.visibility = ''; f.classList.remove('dim'); f.style.transition = 'none'; f.style.transform = `translateZ(${d * (WH + 12)}px)`; });
  anim(b, [{ transform: `rotateX(72deg) rotateZ(${TB.rz - 70}deg) scale(${.35 * (TB.fit || 1)}) translateZ(-260px)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: fin, opacity: 1 }], { duration: 1500, easing: 'cubic-bezier(.16,.9,.3,1)' });
  $$('.wall', s).forEach(w => anim(w, [{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: w.classList.contains('fw') ? 0 : .22 }], { duration: 2300, easing: 'ease-in-out', fill: 'forwards' }));
  setTimeout(() => { $$('.fl', s).forEach(f => f.style.transition = ''); layoutFloors(); }, 1350);
  $$('.fl', s).forEach(f => { if (f.dataset.f !== TB.floor) return;
    $$('.tb3', f).forEach((t, i) => { const d = 1500 + i * 55;
      anim(t.querySelector('.top'), [{ transform: 'translateZ(160px)', opacity: 0 }, { transform: 'translateZ(22px)', opacity: 1 }], { duration: 650, delay: d, easing: SPRING, fill: 'backwards' });
      anim(t.querySelector('.lab'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: d + 300, fill: 'backwards' });
      t.querySelectorAll('.ch').forEach((c, k) => anim(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: d + 120 + k * 30, fill: 'backwards' }));
      anim(t.querySelector('.ring'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: .55, transform: 'translate(-50%,-50%)' }], { duration: 600, delay: d + 200, easing: SPRING, fill: 'backwards' }); }); });
}
function wireStage(stg) {
  const P = new Map(); let st = null, pinch = 0, moved = false;
  stg.addEventListener('pointerdown', e => { if (e.target.closest('.ttools')) return; P.set(e.pointerId, e); stg.setPointerCapture(e.pointerId); moved = false;
    const t = e.target.closest('.tb3'); st = { x: e.clientX, y: e.clientY, rx: TB.rx, rz: TB.rz, t, tx: t && DB.tables.find(q => q.id === t.dataset.t) };
    if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: TB.zm }; } });
  stg.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !st) return; P.set(e.pointerId, e);
    if (P.size === 2 && pinch) { const [a, b] = [...P.values()]; TB.zm = clamp(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d, .5, 2); setCam(); moved = true; return; }
    const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true;
    if (TB.edit && st.tx) { const fl = st.t.closest('.fl').getBoundingClientRect(); st.tx.x = clamp((e.clientX - fl.left) / fl.width * 100, 5, 95); st.tx.y = clamp((e.clientY - fl.top) / fl.height * 100, 7, 93); st.t.style.left = st.tx.x + '%'; st.t.style.top = st.tx.y + '%'; return; }
    if (stg.classList.contains('flat')) return;
    stg.classList.add('grab'); TB.rz = st.rz + dx * .25; TB.rx = clamp(st.rx - dy * .18, 18, 74); setCam();
  });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pinch = 0; stg.classList.remove('grab'); if (!st) return;
    if (TB.edit && st.tx && moved) save();
    if (!moved && st.t) { const id = st.t.dataset.t; if (TB.edit) editTable(id); else selectTable(id); }
    else if (!moved && !st.t && TB.sel) { TB.sel = null; $$('.tb3.sel').forEach(x => x.classList.remove('sel')); tSide(); }
    if (P.size === 0) st = null; };
  stg.addEventListener('pointerup', up); stg.addEventListener('pointercancel', up);
  stg.addEventListener('wheel', e => { e.preventDefault(); TB.zm = clamp(TB.zm * (e.deltaY < 0 ? 1.08 : .93), .5, 2); setCam(true); }, { passive: false });
}
function selectTable(id) {
  TB.sel = id; $$('.tb3').forEach(x => x.classList.toggle('sel', x.dataset.t === id)); SFX.play('tap'); tSide();
  const sd = $('#tside'); if (sd && sd.offsetParent) anim(sd.firstElementChild, [{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: SPRING });
  else tableSheet(id);
}
function tableInfo(id) {
  const t = DB.tables.find(x => x.id === id), o = t.oid && DB.orders.find(x => x.id === t.oid), tt = o && totals(o);
  return `<div><div style="display:flex;align-items:center;gap:12px"><div style="width:54px;height:54px;border-radius:16px;display:grid;place-items:center;font-weight:700;font-size:19px;color:#fff;background:${t.st === 'Available' ? 'var(--ok)' : t.st === 'Reserved' ? '#2f7cf6' : '#f0701a'}">${esc(t.name)}</div>
    <div><h2 style="font-size:22px">Table ${esc(t.name)}</h2><span class="muted">${t.seats} seats · ${esc((DB.floors.find(f => f.id === t.floor) || {}).name || '')}</span></div></div>
    <div class="kv"><div><small>Status</small><b>${t.st}</b></div><div><small>${o ? 'Seated' : 'Since'}</small><b>${t.since ? ago(t.since) : '—'}</b></div></div>
    ${o ? `<label class="lb">Order #${o.no} · ${o.st}${o.paid ? ' · Paid' : ''}</label><div class="grp" style="padding:6px 14px">${o.cart.map(l => `<div class="tr" style="color:var(--tx);padding:5px 0"><span>${l.q} × ${esc(l.name)}</span><span>${rsn(l.q * l.price)}</span></div>`).join('')}<div class="tr" style="color:var(--tx);font-weight:600;font-size:17px;border-top:1px solid var(--line);padding:8px 0 4px;margin-top:4px"><span>Total</span><span>${rs(tt.total)}</span></div></div>` : ''}
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">${o ? `<button class="b big pri" data-ta="add">${ic('edit', 20)}Edit order / add items</button><button class="b big ok" data-ta="pay">${ic('cash', 20)}Pay ${rs(tt.total)}</button>
      <div style="display:flex;gap:8px"><button class="b" style="flex:1" data-ta="bill">${ic('print', 18)}Bill</button><button class="b" style="flex:1" data-ta="move">${ic('move', 18)}Move</button></div>`
      : `<button class="b big pri" data-ta="new">${ic('plus', 20)}New order</button><button class="b big" data-ta="res">${ic('bell', 20)}${t.st === 'Reserved' ? 'Cancel reservation' : 'Reserve table'}</button>`}</div></div>`;
}
function tSide() {
  const sd = $('#tside'); if (!sd) return;
  if (TB.sel && DB.tables.find(t => t.id === TB.sel)) { sd.innerHTML = tableInfo(TB.sel); sd.onclick = e => tAction(e, TB.sel); return; }
  const fl = DB.tables.filter(t => t.floor === TB.floor), occ = fl.filter(t => t.st === 'Occupied');
  sd.innerHTML = `<div><h2 style="font-size:22px">${esc((DB.floors.find(f => f.id === TB.floor) || {}).name)}</h2><span class="muted">Tap a table to open it</span>
    <div class="kv"><div><small>Free</small><b style="color:var(--ok)">${fl.filter(t => t.st === 'Available').length}</b></div><div><small>Seated</small><b style="color:#f0701a">${occ.length}</b></div><div><small>Reserved</small><b style="color:#2f7cf6">${fl.filter(t => t.st === 'Reserved').length}</b></div><div><small>Seats</small><b>${fl.reduce((a, t) => a + t.seats, 0)}</b></div></div>
    <label class="lb">Running tables</label>${occ.length ? occ.map(t => { const o = DB.orders.find(x => x.id === t.oid); return `<button class="row" data-sel="${t.id}"><span class="av" style="background:#f0701a;border-radius:12px">${esc(t.name)}</span><span class="t"><b>${o ? 'Order #' + o.no : 'Seated'}</b><small>${ago(t.since)} · ${o ? o.st : ''}</small></span><span class="v">${o ? rsn(totals(o).total) : ''}</span></button>`; }).join('') : '<p class="muted">No running tables on this floor.</p>'}</div>`;
  sd.onclick = e => { const b = e.target.closest('[data-sel]'); if (b) selectTable(b.dataset.sel); };
}
function tableSheet(id) { const m = modal(tableInfo(id)); m.onclick = e => { if (e.target.closest('[data-ta]')) { closeModal(); tAction(e, id); } }; }
function tAction(e, id) {
  const b = e.target.closest('[data-ta]'); if (!b) return; const t = DB.tables.find(x => x.id === id), o = t.oid && DB.orders.find(x => x.id === t.oid), k = b.dataset.ta;
  if (k === 'new') { UI.cur = newCur({ type: 'Dine In', table: t.id }); route('cashier'); }
  if (k === 'add') loadOrder(o.id);
  if (k === 'pay') paySheet(o);
  if (k === 'bill') printBill(o);
  if (k === 'res') { t.st = t.st === 'Reserved' ? 'Available' : 'Reserved'; t.since = t.st === 'Reserved' ? Date.now() : 0; save(); refresh(); }
  if (k === 'move') { const m = modal(`<div class="mhead"><h3>Move ${esc(t.name)} to…</h3></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px">${DB.tables.filter(x => x.st !== 'Occupied').map(x => `<button class="b" data-mv="${x.id}" style="min-height:60px;font-weight:600">${esc(x.name)}</button>`).join('')}</div>`);
    m.onclick = ev => { const mv = ev.target.closest('[data-mv]'); if (!mv) return; const n = DB.tables.find(x => x.id === mv.dataset.mv); Object.assign(n, { st: 'Occupied', oid: t.oid, since: t.since }); Object.assign(t, { st: 'Available', oid: null, since: 0 }); o.table = n.id; save(); closeModal(); TB.sel = n.id; toast(`Moved to ${n.name}`, 'ok'); refresh(); }; }
}
function editTable(id) {
  const t = DB.tables.find(x => x.id === id); let shape = t.shape;
  const m = modal(`<div class="mhead"><h3>Table ${esc(t.name)}</h3></div><label class="lb">Name</label><input class="inp" id="etN" value="${esc(t.name)}">
    <label class="lb">Seats</label><input class="inp" id="etS" inputmode="decimal" value="${t.seats}"><label class="lb">Shape</label>${segHTML('etH', [['round', 'Round'], ['rect', 'Rectangle']], shape)}
    <label class="lb">Floor</label><select class="inp" id="etF">${DB.floors.map(f => `<option value="${f.id}" ${f.id === t.floor ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
    <div class="mrow"><button class="b danger" id="etD">${ic('trash', 18)}Delete</button><button class="b pri" id="etOk">Save</button></div>`);
  segInit(m.querySelector('#etH'), v => shape = v);
  m.querySelector('#etD').onclick = () => { if (t.oid) return toast('Table has a running order', 'bad'); DB.tables.splice(DB.tables.indexOf(t), 1); save(); closeModal(); refresh(); };
  m.querySelector('#etOk').onclick = () => { t.name = m.querySelector('#etN').value.trim() || t.name; t.seats = clamp(parseInt(m.querySelector('#etS').value) || 2, 1, 20); t.shape = shape; t.floor = m.querySelector('#etF').value; save(); closeModal(); refresh(); };
}
addEventListener('resize', () => { if (UI.app === 'tables' && $('#stg')) { fitStage(); setCam(); } });
