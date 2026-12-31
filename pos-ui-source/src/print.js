/* ===================== Printing: ESC/POS raw (exact length + auto cut) · cash drawer ===================== */
const ESC = {
  init: [0x1b, 0x40, 0x1b, 0x74, 0x00], al: n => [0x1b, 0x61, n], b: on => [0x1b, 0x45, on ? 1 : 0], sz: n => [0x1d, 0x21, n],
  font: n => [0x1b, 0x4d, n], ls: n => n == null ? [0x1b, 0x32] : [0x1b, 0x33, n], feed: n => [0x1b, 0x64, n],
  cut: () => [0x1d, 0x56, 0x42, 0x00], kick: pin => [0x1b, 0x70, pin ? 1 : 0, 0x19, 0xfa]
};
class Ticket {
  constructor(cols) { this.c = cols || ST().pr.cols || 48; this.d = [...ESC.init]; }
  raw(a) { this.d.push(...a); return this; }
  txt(s) { s = String(s).normalize('NFKD').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/×/g, 'x').replace(/·/g, '-');
    for (const ch of s) { const k = ch.charCodeAt(0); this.d.push(k < 128 ? k : ch === '£' ? 0x9c : 0x3f); } return this; }
  ln(s = '') { return this.txt(s).raw([0x0a]); }
  center(s, size = 0, bold) { this.raw(ESC.al(1)).raw(ESC.sz(size)).raw(ESC.b(bold)).ln(s).raw(ESC.sz(0)).raw(ESC.b(0)).raw(ESC.al(0)); return this; }
  lr(l, r, w) { w = w || this.c; l = String(l); r = String(r); const sp = w - l.length - r.length; if (sp >= 1) return this.ln(l + ' '.repeat(sp) + r); return this.ln(l.slice(0, w - r.length - 1) + ' ' + r); }
  hr(ch = '-') { return this.ln(ch.repeat(this.c)); }
  wrap(s, w, ind = '') { const out = []; let line = ''; String(s).split(/\s+/).forEach(word => { if ((line + ' ' + word).trim().length > w) { if (line) out.push(line); line = ind + word; } else line = (line ? line + ' ' : ind) + word; }); if (line) out.push(line); return out; }
  img(r) { if (!r) return this; this.raw(ESC.al(1)).raw([0x1d, 0x76, 0x30, 0x00, r.wb & 255, r.wb >> 8, r.h & 255, r.h >> 8]).raw(r.bits).raw(ESC.al(0)); return this; }
  end(kick) { this.raw(ESC.cut()); if (kick != null) this.raw(ESC.kick(kick)); return new Uint8Array(this.d); }
}
/* logo -> 1-bit raster (built once from the embedded logo) */
let LOGO_R = null;
function buildLogoRaster() {
  const src = DB.rest.logo || ASSET.logo; const im = new Image();
  im.onload = () => { const W = 176, H = Math.round(im.height / im.width * W), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H);
    const px = x.getImageData(0, 0, W, H).data, wb = W / 8, bits = new Uint8Array(wb * H);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const o = (y * W + i) * 4, lum = .299 * px[o] + .587 * px[o + 1] + .114 * px[o + 2]; if (lum < 205) bits[y * wb + (i >> 3)] |= 0x80 >> (i & 7); }
    LOGO_R = { wb, h: H, bits }; };
  im.src = src;
}
const money = n => rsn(n);
function orderHead(t, o) {
  const d = new Date(o.ts || Date.now());
  t.lr(`Order #${o.no}`, `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`);
  t.lr(o.type + (o.table ? ' - Table ' + tableName(o.table) : ''), 'Staff: ' + (o.cashier || o.by || ''));
  if (o.cust && custName(o.cust) !== 'Walk-in') t.ln('Customer: ' + custName(o.cust));
}
function buildBill(o, pay) {
  const s = ST(), p = s.pr, t = new Ticket(p.cols), w = t.c, tt = totals(o);
  if (p.logo) t.img(LOGO_R);
  t.center(s.name, 0x11, 1); if (s.addr) t.center(s.addr); if (s.phone) t.center(s.phone); t.hr(); orderHead(t, o); t.hr();
  const nw = w - 16; t.raw(ESC.b(1)).ln('Item'.padEnd(nw) + 'Qty'.padStart(5) + 'Amount'.padStart(11)).raw(ESC.b(0));
  o.cart.forEach(l => { const nm = t.wrap(l.name, nw); t.ln(nm[0].padEnd(nw) + String(l.q).padStart(5) + money(l.q * l.price).padStart(11)); nm.slice(1).forEach(x => t.ln(x));
    if (l.q > 1) t.ln('  @ ' + money(l.price)); if (l.note) t.wrap(l.note, w - 4, '  ').forEach(x => t.ln(x)); });
  t.hr(); t.lr('Subtotal', money(tt.st)); if (tt.dv) t.lr('Discount' + (o.cpCode ? ' ' + o.cpCode : ''), '-' + money(tt.dv)); if (tt.sv) t.lr(`Service charge ${tt.svp}%`, money(tt.sv));
  t.raw(ESC.sz(0x11)).raw(ESC.b(1)).lr('TOTAL', CUR.sym + ' ' + money(tt.total), Math.floor(w / 2)).raw(ESC.sz(0)).raw(ESC.b(0));
  if (pay) { if (pay.cash) t.lr('Cash' + (pay.tendered && pay.m === 'Cash' ? ' received' : ''), money(pay.m === 'Cash' ? pay.tendered : pay.cash)); if (pay.card) t.lr('Card', money(pay.card)); if (pay.change) t.raw(ESC.b(1)).lr('Change', money(pay.change)).raw(ESC.b(0)); }
  else t.center('*** NOT PAID - BILL ***', 0, 1);
  t.hr(); if (o.note) t.wrap('Note: ' + o.note, w).forEach(x => t.ln(x)); if (s.footer) t.center(s.footer); t.center('Printed by Counter POS');
  return t;
}
function buildKOT(o, lines, addOn, reprint, cancels) {
  const s = ST(), p = s.pr, compact = p.kot !== 'normal', t = new Ticket(p.cols), w = t.c, d = new Date();
  t.raw(ESC.sz(0x11)).raw(ESC.b(1)).lr('#' + o.no, o.table ? tableName(o.table) : o.type === 'Takeaway' ? 'TAKE' : 'DELIV', Math.floor(w / 2)).raw(ESC.sz(0)).raw(ESC.b(0));
  if (compact) t.raw(ESC.ls(26));
  t.lr(`${o.type.toUpperCase()}${addOn ? ' +ADD' : ''}${reprint ? ' REPRINT' : ''}`, `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${o.by || ''}`); t.hr();
  lines.forEach(l => { t.raw(ESC.ls()).raw(ESC.sz(compact ? 0x01 : 0x11)).raw(ESC.b(1)); const tw = compact ? w : Math.floor(w / 2); t.wrap(`${l.q} x ${l.name}`, tw).forEach(x => t.ln(x)); t.raw(ESC.sz(0)).raw(ESC.b(0)); if (compact) t.raw(ESC.ls(26));
    if (l.note) t.wrap('> ' + l.note, w - 2, '  ').forEach(x => t.ln(x)); if (!compact) t.ln(); });
  if (cancels && cancels.length) { t.hr('='); t.raw(ESC.b(1)).center('*** CANCEL ***', 0x11, 1).raw(ESC.b(1)); cancels.forEach(l => t.wrap(`-${l.q} x ${l.name}`, w).forEach(x => t.ln(x))); t.raw(ESC.b(0)); if (cancels[0].by) t.ln('Approved: ' + cancels[0].by); }
  if (o.note) { t.hr(); t.wrap('NOTE: ' + o.note, w).forEach(x => t.ln(x)); }
  if (compact) t.raw(ESC.ls()); return t;
}
/* the same tickets as small HTML (used when raw printing is not available) */
function ticketHTML(kind, o, lines, pay, extra, cancels) {
  const s = ST(), tt = totals(o), r = (a, b, st = '') => `<div class="r" style="${st}"><span>${a}</span><span>${b}</span></div>`;
  if (kind === 'kot') return `<div class="t k"><div class="r big"><b>#${o.no}</b><b>${esc(o.table ? tableName(o.table) : o.type)}</b></div>${r(esc(o.type.toUpperCase()) + (extra ? ' ' + extra : ''), fmtTime(Date.now()))}<hr>${lines.map(l => `<div class="it"><b>${l.q} x ${esc(l.name)}</b>${l.note ? `<div class="n">&gt; ${esc(l.note)}</div>` : ''}</div>`).join('')}${cancels && cancels.length ? `<hr><div class="c big"><b>*** CANCEL ***</b></div>${cancels.map(l => `<div class="it"><b>-${l.q} x ${esc(l.name)}</b></div>`).join('')}` : ''}${o.note ? `<hr><div>NOTE: ${esc(o.note)}</div>` : ''}</div>`;
  return `<div class="t">${s.pr.logo ? `<img src="${ASSET.logo}" style="width:22mm;display:block;margin:0 auto 2mm">` : ''}<div class="c big"><b>${esc(s.name)}</b></div><div class="c">${esc(s.addr)}<br>${esc(s.phone)}</div><hr>
    ${r('Order #' + o.no, fmtDate(o.ts || Date.now()) + ' ' + fmtTime(o.ts || Date.now()))}${r(esc(o.type) + (o.table ? ' - ' + esc(tableName(o.table)) : ''), esc(o.cashier || o.by || ''))}<hr>
    ${o.cart.map(l => r(`${l.q} x ${esc(l.name)}`, rsn(l.q * l.price))).join('')}<hr>${r('Subtotal', rsn(tt.st))}${tt.dv ? r('Discount', '-' + rsn(tt.dv)) : ''}${tt.sv ? r('Service ' + tt.svp + '%', rsn(tt.sv)) : ''}
    ${r('<b>TOTAL</b>', '<b>Rs ' + rsn(tt.total) + '</b>', 'font-size:15px')}${pay ? (pay.cash ? r('Cash', rsn(pay.m === 'Cash' ? pay.tendered : pay.cash)) : '') + (pay.card ? r('Card', rsn(pay.card)) : '') + (pay.change ? r('Change', rsn(pay.change)) : '') : '<div class="c"><b>NOT PAID</b></div>'}<hr><div class="c">${esc(s.footer)}<br>Printed by Counter POS</div></div>`;
}
const TCSS = `@page{size:80mm auto;margin:0}html,body{margin:0;padding:0;background:#fff}.t{width:72mm;padding:2mm 3mm 1mm;font:12px/1.32 'Consolas','Courier New',monospace;color:#000}.k{font-size:13px;line-height:1.25}.r{display:flex;justify-content:space-between;gap:6px}.c{text-align:center}.big{font-size:17px}.it{font-size:15px;margin:1px 0}.n{font-size:12px;padding-left:4mm}hr{border:0;border-top:1px dashed #000;margin:1.5mm 0}`;

/* ---------------- sending ---------------- */
const PQ = { busy: Promise.resolve() };
function sendJob(printer, ticketOrBytes, html, label) {
  const bytes = ticketOrBytes instanceof Uint8Array ? ticketOrBytes : null;
  PQ.busy = PQ.busy.then(async () => {
    const p = ST().pr;
    try {
      if (isApp && p.raw && bytes) {
        let b = ''; for (let i = 0; i < bytes.length; i += 0x8000) b += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        const r = await window.tillpos.raw(printer, btoa(b)); if (r && r.ok) { SFX.play('print'); return true; } throw new Error(r && r.err || 'Printer did not accept the job');
      }
      if (window.tillpos && window.tillpos.printHtml && html) { const r = await window.tillpos.printHtml(html, printer, TCSS); if (r && r.ok) { SFX.play('print'); return true; } throw new Error(r && r.err || 'Print failed'); }
      if (window.tillpos && window.tillpos.print && html) { await window.tillpos.print(html); SFX.play('print'); return true; }
      if (html) { const f = $('#prf'), d = f.contentDocument; d.open(); d.write(`<html><head><style>${TCSS}</style></head><body>${html}</body></html>`); d.close(); await sleep(150); f.contentWindow.focus(); f.contentWindow.print(); return true; }
    } catch (e) { SFX.play('bad'); toast(`${label || 'Print'} failed on “${printer}”: ${e.message}`, 'bad'); return false; }
  });
  return PQ.busy;
}
function printBill(o, pay) {
  const p = ST().pr, kick = pay && pay.cash > 0 && p.drawerCash ? null : null; // drawer is sent separately (works even when the printer is busy)
  const t = buildBill(o, pay); sendJob(p.receipt, t.end(kick), ticketHTML('bill', o, null, pay), 'Receipt');
  if (p.guest && p.guestUse === 'copy') sendJob(p.guest, buildBill(o, pay).end(), ticketHTML('bill', o, null, pay), 'Guest copy');
  if (!isApp || !p.raw) toast('Receipt sent to ' + p.receipt);
}
function printKOT(o, lines, addOn, reprint, cancels) {
  const p = ST().pr, groups = {}, route = l => { const bar = p.guest && p.guestUse === 'bar' ? p.guest : p.bar; return (bar && (p.barCats || []).includes(l.cat)) ? bar : p.kitchen; };
  lines.forEach(l => { const k = route(l); (groups[k] = groups[k] || { a: [], c: [] }).a.push(l); });
  (cancels || []).forEach(l => { const k = route(l); (groups[k] = groups[k] || { a: [], c: [] }).c.push(l); });
  Object.entries(groups).forEach(([prn, g]) => { for (let c = 0; c < (p.kotCopies || 1); c++) sendJob(prn, buildKOT(o, g.a, addOn, reprint, g.c).end(), ticketHTML('kot', o, g.a, null, addOn ? '+ADD' : reprint ? 'REPRINT' : '', g.c), prn === p.bar ? 'Bar ticket' : 'Kitchen ticket'); });
}
function printReport(kind, rec) {
  const s = ST(), p = s.pr, t = new Ticket(p.cols), sh = rec || shiftSummary(), d = new Date();
  t.center(s.name, 0x11, 1); t.center(kind + ' REPORT', 0x01, 1); t.center(`Shift #${(rec || DB.shift).id} - ${fmtDate(d)} ${fmtTime(d)}`); t.hr();
  t.lr('Opened', fmtDate(DB.shift.start) + ' ' + fmtTime((rec || DB.shift).start)); t.lr('By', (rec || DB.shift).by); if (rec) t.lr('Closed by', rec.closedBy); t.hr();
  t.lr('Orders paid', String(sh.n)); t.lr('Cash sales', money(sh.cash)); t.lr('Card sales', money(sh.card)); t.raw(ESC.b(1)).lr('Total sales', money(sh.sales)).raw(ESC.b(0)); t.hr();
  t.lr('Opening float', money(sh.float)); t.lr('Cash in', money(sh.inn)); t.lr('Cash out', money(sh.out)); if (sh.refunds) t.lr('Refunds', '-' + money(sh.refunds));
  t.raw(ESC.b(1)).lr('Expected cash', money(sh.expect)).raw(ESC.b(0)); if (rec) { t.lr('Counted cash', money(rec.counted)); t.lr('Difference', (rec.diff >= 0 ? '+' : '') + money(rec.diff)); }
  t.hr(); const items = {}; DB.orders.filter(o => o.ts >= DB.shift.start && o.st !== 'Void').forEach(o => o.cart.forEach(l => items[l.name] = (items[l.name] || 0) + l.q));
  Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([n, q]) => t.lr(n, String(q))); t.hr(); t.center('Counter POS');
  const html = `<div class="t"><div class="c big"><b>${esc(s.name)}</b></div><div class="c"><b>${kind} REPORT</b></div><hr><div class="r"><span>Orders</span><span>${sh.n}</span></div><div class="r"><span>Cash</span><span>${rsn(sh.cash)}</span></div><div class="r"><span>Card</span><span>${rsn(sh.card)}</span></div><div class="r"><b>Total</b><b>${rsn(sh.sales)}</b></div><hr><div class="r"><span>Expected cash</span><span>${rsn(sh.expect)}</span></div></div>`;
  sendJob(p.receipt, t.end(), html, kind + ' report'); toast(kind + ' report printing', 'ok');
}
function testPrint(which) {
  const p = ST().pr, o = { no: 'TEST', ts: Date.now(), type: 'Dine In', table: DB.tables[0] && DB.tables[0].id, by: UI.user ? UI.user.name : '', cart: [{ name: 'Chicken Kottu', q: 2, price: 1100, cat: 'Mains', note: 'Less spicy' }, { name: 'Iced Coffee', q: 1, price: 480, cat: 'Drinks', note: '' }] };
  if (which === 'kot') { sendJob(p.kitchen || p.receipt, buildKOT(o, o.cart).end(), ticketHTML('kot', o, o.cart), 'Kitchen test'); }
  else sendJob(p.receipt, buildBill(o, { m: 'Cash', cash: 2915, tendered: 3000, change: 85, card: 0, total: 2915 }).end(), ticketHTML('bill', o, null, { m: 'Cash', cash: 2915, tendered: 3000, change: 85 }), 'Receipt test');
  toast('Test ' + (which === 'kot' ? 'kitchen ticket' : 'receipt') + ' sent', 'ok');
}
