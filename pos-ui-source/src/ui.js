/* ===================== screens: splash · lock · home · saver · shell ===================== */
const UI = { user: null, screen: 'splash', app: null, cur: null, busy: false };
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const avatar = (u, cls = '') => `<span class="av ${cls}" style="background:linear-gradient(140deg,${u.color},color-mix(in srgb,${u.color} 60%,#000))">${esc(initials(u.name))}</span>`;
const isToday = ts => new Date(ts).toDateString() === new Date().toDateString();
const hm = d => { const h = d.getHours() % 12 || 12; return h + ':' + pad2(d.getMinutes()); };
const ampm = d => d.getHours() < 12 ? 'AM' : 'PM';
const fmtTime = ts => { const d = new Date(ts); return hm(d) + ' ' + ampm(d); };
const fmtDate = ts => { const d = new Date(ts); return d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); };
const ago = ts => { const m = Math.floor((Date.now() - ts) / 60000); return m < 1 ? 'now' : m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };

function showScreen(id) {
  document.body.classList.toggle('inapp', id === 'shell');
  $$('.scr').forEach(s => s.classList.toggle('on', s.id === id)); UI.screen = id;
}

/* ---------------- clocks (5 real-world styles) ---------------- */
const CK = { list: [] };
function mountClock(el, style) {
  style = style || ST().clock; el.innerHTML = ''; const d = document.createElement('div'); d.className = 'ck ck-' + style; el.appendChild(d);
  if (style === 'classic') d.innerHTML = `<div class="dt"></div><div class="tm"></div>`;
  else if (style === 'stacked') d.innerHTML = `<div class="hm"><b class="h"></b><b class="m"></b></div><div class="side"><div class="dd"></div><div class="dm"></div><small class="ap"></small></div>`;
  else if (style === 'digital') d.innerHTML = `<div class="tm"><span class="hh"></span><span class="colon">:</span><span class="mm"></span><small class="ss"></small><em class="ap"></em></div><div class="dt"></div>`;
  else if (style === 'minimal') d.innerHTML = `<span class="tm"></span><span class="dt"></span>`;
  else if (style === 'flip') d.innerHTML = `<div class="fl2"><span class="fc" data-k="h1"></span><span class="fc" data-k="h2"></span><i>:</i><span class="fc" data-k="m1"></span><span class="fc" data-k="m2"></span></div><div class="dt"></div>`;
  else if (style === 'ring') { const R = (r, c, k) => `<circle cx="100" cy="100" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="9"/><circle class="rg" data-k="${k}" cx="100" cy="100" r="${r}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * r).toFixed(1)}" transform="rotate(-90 100 100)"/>`;
    d.innerHTML = `<svg viewBox="0 0 200 200">${R(90, 'var(--acc)', 'h')}${R(76, '#22d3a5', 'm')}${R(62, '#ff8a5c', 's')}<text class="rt" x="100" y="106" text-anchor="middle" font-size="30" font-weight="600" fill="currentColor" font-family="Outfit"></text><text class="rd" x="100" y="130" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7" font-family="Outfit" letter-spacing="1.5"></text></svg>`; }
  else if (style === 'word') d.innerHTML = `<div class="wd"></div><div class="dt"></div>`;
  else if (style === 'neon') d.innerHTML = `<div class="tm"></div><div class="dt"></div>`;
  else if (style === 'bold') d.innerHTML = `<div class="tm"></div><div class="side"><b class="dd"></b><span class="dm"></span></div>`;
  else {
    let t = ''; for (let i = 0; i < 60; i++) { const h = i % 5 === 0; t += `<line x1="100" y1="${h ? 10 : 9}" x2="100" y2="${h ? 24 : 15}" stroke="${h ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.45)'}" stroke-width="${h ? 3.2 : 1.2}" stroke-linecap="round" transform="rotate(${i * 6} 100 100)"/>`; }
    d.innerHTML = `<svg viewBox="0 0 200 200"><defs><radialGradient id="dial" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#2b3550"/><stop offset="1" stop-color="#0d1222"/></radialGradient>
      <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf5"/><stop offset=".5" stop-color="#8a93a6"/><stop offset="1" stop-color="#d7dce6"/></linearGradient></defs>
      <circle cx="100" cy="100" r="99" fill="url(#rim)"/><circle cx="100" cy="100" r="95" fill="url(#dial)"/>${t}
      <text x="100" y="64" text-anchor="middle" fill="rgba(255,255,255,.75)" font-size="8.5" letter-spacing="2" font-family="Outfit" font-weight="500">COUNTER</text>
      <rect x="128" y="93" width="22" height="14" rx="3" fill="#f3f5f9"/><text class="dn" x="139" y="103.5" text-anchor="middle" fill="#111" font-size="10" font-weight="600" font-family="Outfit"></text>
      <g class="hand hh"><line x1="100" y1="112" x2="100" y2="56" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/></g>
      <g class="hand mh"><line x1="100" y1="114" x2="100" y2="28" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/></g>
      <g class="hand sec"><line x1="100" y1="124" x2="100" y2="20" stroke="var(--acc)" stroke-width="1.6" stroke-linecap="round"/><circle cx="100" cy="100" r="4.5" fill="var(--acc)"/></g>
      <circle cx="100" cy="100" r="2" fill="#fff"/></svg>`;
  }
  const c = { el, d, style }; CK.list.push(c); tickClock(c, true); return c;
}
function tickClock(c, first) {
  const n = new Date(), d = c.d, dt = `${DAY[n.getDay()]}, ${n.getDate()} ${MON[n.getMonth()]}`;
  const q = s => d.querySelector(s);
  if (c.style === 'classic') { q('.dt').textContent = dt; q('.tm').textContent = hm(n); }
  else if (c.style === 'stacked') { q('.h').textContent = pad2(n.getHours() % 12 || 12); q('.m').textContent = pad2(n.getMinutes()); q('.dd').textContent = DAY[n.getDay()]; q('.dm').textContent = n.getDate() + ' ' + MON[n.getMonth()]; q('.ap').textContent = ampm(n); }
  else if (c.style === 'digital') { q('.hh').textContent = pad2(n.getHours() % 12 || 12); q('.mm').textContent = pad2(n.getMinutes()); q('.ss').textContent = pad2(n.getSeconds()); q('.ap').textContent = ampm(n); q('.dt').textContent = dt; }
  else if (c.style === 'minimal') { q('.tm').textContent = hm(n); q('.dt').textContent = dt; }
  else if (c.style === 'flip') { const v = pad2(n.getHours() % 12 || 12) + pad2(n.getMinutes()); ['h1', 'h2', 'm1', 'm2'].forEach((k, i) => { const e = d.querySelector(`[data-k="${k}"]`); if (e.textContent !== v[i]) { e.textContent = v[i]; if (!first) anim(e, [{ transform: 'perspective(400px) rotateX(-90deg)', filter: 'brightness(.6)' }, { transform: 'none', filter: 'none' }], { duration: 520, easing: SPRING }); } }); q('.dt').textContent = dt; }
  else if (c.style === 'ring') { const set = (k, f) => { const e = d.querySelector(`[data-k="${k}"]`), L = +e.getAttribute('stroke-dasharray'); e.style.strokeDashoffset = (L * (1 - f)).toFixed(1); };
    set('h', ((n.getHours() % 12) + n.getMinutes() / 60) / 12); set('m', (n.getMinutes() + n.getSeconds() / 60) / 60); set('s', n.getSeconds() / 60); q('.rt').textContent = hm(n); q('.rd').textContent = (DAY[n.getDay()].slice(0, 3) + ' ' + n.getDate() + ' ' + MON[n.getMonth()].slice(0, 3)).toUpperCase(); }
  else if (c.style === 'word') { const W = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], m5 = Math.round(n.getMinutes() / 5) * 5, h = (n.getHours() + (m5 > 30 ? 1 : 0)) % 12;
    const M = { 0: '', 5: 'five past', 10: 'ten past', 15: 'quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'quarter to', 50: 'ten to', 55: 'five to', 60: '' }[m5];
    const txt = `It's <b>${M ? M + ' ' : ''}${W[h]}</b>${M ? '' : ' <b>o\'clock</b>'}`; if (q('.wd').innerHTML !== txt) q('.wd').innerHTML = txt; q('.dt').textContent = dt; }
  else if (c.style === 'neon') { q('.tm').textContent = hm(n); q('.dt').textContent = dt; }
  else if (c.style === 'bold') { q('.tm').textContent = hm(n); q('.dd').textContent = DAY[n.getDay()]; q('.dm').textContent = n.getDate() + ' ' + MON[n.getMonth()]; }
  else {
    const s = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds();
    if (first) d.querySelectorAll('.hand').forEach(h => h.style.transition = 'none');
    q('.hh').style.transform = `rotate(${s / 120}deg)`; q('.mh').style.transform = `rotate(${s / 10}deg)`; q('.sec').style.transform = `rotate(${s * 6}deg)`;
    q('.sec').style.transformOrigin = q('.hh').style.transformOrigin = q('.mh').style.transformOrigin = '100px 100px';
    q('.dn').textContent = n.getDate();
    if (first) requestAnimationFrame(() => requestAnimationFrame(() => d.querySelectorAll('.hand').forEach(h => h.style.transition = '')));
  }
}
setInterval(() => {
  CK.list = CK.list.filter(c => c.el.isConnected && c.el.contains(c.d));
  CK.list.forEach(c => { const sc = c.el.closest('.scr,#saver,.mwrap'); if (!sc || sc.classList.contains('on') || sc.classList.contains('mwrap')) tickClock(c); });
  const n = new Date(); if ($('#sbTime')) $('#sbTime').textContent = hm(n) + ' ' + ampm(n); const rc = $('#rlClock'); if (rc) rc.textContent = hm(n) + ' ' + ampm(n);
  if (IDLE.saver) { $('#svT').textContent = hm(n); $('#svD').textContent = DAY[n.getDay()] + ' · ' + n.getDate() + ' ' + MON[n.getMonth()]; }
}, 1000);

/* ---------------- splash: logo flies in, door opens, the name forms ---------------- */
async function splash() {
  showScreen('splash'); UI.screen = 'splash';
  const W = $('#spWord'); W.innerHTML = [...'counter'].map(c => `<span>${c}</span>`).join('');
  const L = $('#spLogo'), body = L.querySelector('.body'), dr = L.querySelector('.dr'), dw = L.querySelector('.dw'), glo = L.querySelector('.glo');
  const fast = document.body.classList.contains('noanim');
  if (fast) { $$('#spWord span').forEach(s => s.style.opacity = 1); $('#spTag').style.opacity = 1; await sleep(500); return; }
  SFX.init(); try { if (SFX.ctx.state !== 'running') await Promise.race([SFX.ctx.resume(), sleep(200)]); } catch (e) {}
  SFX.play('intro');
  if (ST().introVoice !== false && ASSET.vo) setTimeout(() => { try { const a = new Audio(ASSET.vo); a.volume = ST().vol; a.play().catch(() => {}); } catch (e) {} }, 1900);
  const lite = document.body.classList.contains('lite');
  const fly = [{ transform: 'translateY(40px) scale(3.4) rotateY(-50deg) rotateX(18deg)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }];
  const o = { duration: 1250, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' };
  [body, dr, dw].forEach(e => anim(e, fly, o));
  if (!lite) L.querySelectorAll('.trl').forEach((t, i) => anim(t, [{ transform: 'scale(3.6) rotateY(-55deg)', opacity: 0 }, { opacity: .45, offset: .3 }, { transform: 'scale(1.05)', opacity: 0 }], { duration: 1250, delay: 70 + i * 80, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' }));
  anim($('.sp-halo'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1400, delay: 700, easing: EASE, fill: 'both' });
  if (!lite) anim($('.sp-rays'), [{ opacity: 0, transform: 'rotate(-30deg)' }, { opacity: 1, transform: 'rotate(10deg)' }], { duration: 3600, delay: 900, easing: 'ease-out', fill: 'both' });
  $$('.sp-ring').forEach((r, i) => anim(r, [{ opacity: .95, transform: 'scale(.45)' }, { opacity: 0, transform: 'scale(2.6)' }], { duration: 1100, delay: 1150 + i * 180, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }));
  anim(glo, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.15)', offset: .4 }, { opacity: .55, transform: 'scale(1)' }], { duration: 1600, delay: 1200, fill: 'both' });
  anim(dr, [{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(-76deg)' }], { duration: 900, delay: 1300, easing: SPRING, fill: 'forwards', composite: 'replace' });
  anim(dw, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1300, fill: 'forwards' });
  $$('#spWord span').forEach((s, i) => anim(s, [{ opacity: 0, transform: 'translateY(34px) scale(.6)', filter: lite ? 'none' : 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 700, delay: 1550 + i * 55, easing: SPRING, fill: 'both' }));
  anim($('#spTag'), [{ opacity: 0, letterSpacing: '1.1em' }, { opacity: 1, letterSpacing: '.5em' }], { duration: 1100, delay: 2250, easing: EASE, fill: 'both' });
  anim($('#spBar'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 600, fill: 'both' });
  anim($('#spBar b'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 2600, delay: 600, easing: 'cubic-bezier(.6,.1,.3,1)', fill: 'both' });
  await sleep(3500);
}

/* ---------------- lock screen + passcode ---------------- */
let PC = { u: null, pin: '' };
function renderLock() {
  const s = ST();
  $('#lkName').innerHTML = `${esc(s.name)}<small>COUNTER POS</small>`;
  mountClock($('#lkClock'), s.clock);
  const us = DB.users; if (!PC.u || !us.find(u => u.id === PC.u)) PC.u = (UI.user && UI.user.id) || us[0].id;
  $('#pcUsers').innerHTML = '<i class="pc-sel"></i>' + us.map(u => `<button class="pc-u ${u.id === PC.u ? 'on' : ''}" data-u="${u.id}">${avatar(u)}<span><b>${esc(u.name)}</b><small>${esc(u.role)}</small></span></button>`).join('');
  const L = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['c', ''], ['0', ''], ['d', '']];
  $('#lock').classList.toggle('orig', isOrig());
  $('#pcUsers').dataset.title = 'Welcome Back!';
  $('#pcKeys').innerHTML = L.map(([k, t]) => k === 'c' ? `<button class="tx" data-k="c" data-s="none">Cancel</button>` : k === 'd' ? `<button class="tx" data-k="d" data-s="none">Delete</button>` : `<button data-k="${k}" data-s="key">${k}${t ? `<small>${t}</small>` : ''}</button>`).join('');
  pcWho();
}
function pcWho() { const u = DB.users.find(x => x.id === PC.u); $('#pcWho').textContent = 'Hello, ' + u.name; $('#pcRole').textContent = u.role + ' · enter your 4-digit passcode';
  $('#pcAv').innerHTML = avatar(u, 'big'); $('#pc').style.setProperty('--uc', u.color); pcDots(); requestAnimationFrame(() => pcSel(true)); }
function pcSel(inst) { const s = $('.pc-sel'), b = $('.pc-u.on'); if (!s || !b) return; if (inst) s.style.transition = 'none'; s.style.top = b.offsetTop + 'px'; s.style.height = b.offsetHeight + 'px'; if (inst) requestAnimationFrame(() => s.style.transition = ''); }
/* switching person: selection glides, the avatar flips to the new user, the glow takes their colour */
function pcSwitch(id) {
  if (id === PC.u || UI.busy) return; PC.u = id; PC.pin = ''; $('#pcErr').textContent = '';
  $$('.pc-u').forEach(x => x.classList.toggle('on', x.dataset.u === id)); pcSel(); SFX.play('nav');
  const av = $('#pcAv'), tx = [$('#pcWho'), $('#pcRole')];
  const out = anim(av, [{ transform: 'none', opacity: 1 }, { transform: 'rotateY(90deg) scale(.8)', opacity: .3 }], { duration: 180, easing: 'ease-in' });
  tx.forEach(t => anim(t, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-12px)', opacity: 0 }], { duration: 160, fill: 'forwards' }));
  out.finished.then(() => { pcWho(); tx.forEach(t => { t.getAnimations().forEach(a => a.cancel()); anim(t, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING }); });
    anim(av, [{ transform: 'rotateY(-90deg) scale(.8)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: SPRING });
    anim($('.pc-glow'), [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: EASE });
    $$('#pcDots i').forEach((d, i) => anim(d, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: i * 50, easing: SPRING, fill: 'backwards' })); });
  if (document.body.classList.contains('noanim')) pcWho();
}
/* tapping the lock screen: the Counter brand moment (door opens, light, chime) and then the passcode */
async function lockBrand() {
  if (UI.busy) return; UI.busy = true; SFX.init(); try { if (SFX.ctx && SFX.ctx.state !== 'running') await Promise.race([SFX.ctx.resume(), sleep(150)]); } catch (e) {}
  SFX.play('brand');
  if (!document.body.classList.contains('noanim')) {
    const L = $('#lkLogo'), dr = L.querySelector('.dr'), dw = L.querySelector('.dw'), glo = L.querySelector('.glo'), host = $('.lk-logo');
    const ring = document.createElement('i'); ring.className = 'lk-ring'; host.appendChild(ring); const ring2 = ring.cloneNode(); host.appendChild(ring2);
    anim(L, [{ transform: 'none' }, { transform: 'scale(1.18)', offset: .35 }, { transform: 'scale(1.06)' }], { duration: 700, easing: SPRING, fill: 'forwards' });
    anim(glo, [{ opacity: .4, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1.35)', offset: .4 }, { opacity: .7, transform: 'scale(1.1)' }], { duration: 900, fill: 'forwards' });
    anim(dr, [{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(-74deg)', offset: .45 }, { transform: 'perspective(500px) rotateY(0)' }], { duration: 1000, delay: 120, easing: 'cubic-bezier(.3,.7,.3,1)' });
    anim(dw, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 1000, delay: 120 });
    [ring, ring2].forEach((r, i) => anim(r, [{ transform: 'scale(.5)', opacity: .95 }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 900, delay: 160 + i * 170, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }));
    $$('#lkName, .lk-hint').forEach(e => anim(e, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 300, fill: 'forwards' }));
    await sleep(820); ring.remove(); ring2.remove(); L.getAnimations().forEach(a => a.cancel()); glo.getAnimations().forEach(a => a.cancel());
  }
  UI.busy = false; pcShow(true);
}
function pcDots() { $$('#pcDots i').forEach((d, i) => d.classList.toggle('f', i < PC.pin.length)); }
function pcShow(on) {
  const pc = $('#pc'); if (pc.classList.contains('on') === on) return;
  pc.classList.add('on'); PC.pin = ''; pcDots(); $('#pcErr').textContent = '';
  if (on) {
    anim(pc, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    anim($('.pc-pad'), [{ opacity: 0, transform: 'translateY(60px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: SPRING });
    $$('.pc-u').forEach((b, i) => anim(b, [{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 60 + i * 50, easing: SPRING, fill: 'backwards' }));
    pcSel(true); anim($('#pcAv'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 80, easing: SPRING, fill: 'backwards' });
    anim($('.lk-logo'), [{ opacity: 1 }, { opacity: 0, transform: 'scale(.85)' }], { duration: 300, fill: 'forwards' });
    anim($('#lkHint'), [{ opacity: .8 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    anim($('#lkName'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    anim($('.lk-top'), [{ transform: 'none' }, { transform: 'translateY(-30px) scale(.8)', opacity: .0 }], { duration: 350, fill: 'forwards', easing: EASE });
    SFX.play('open');
  } else {
    const a = anim(pc, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }); a.finished.then(() => pc.classList.remove('on'));
    [$('.lk-logo'), $('#lkHint'), $('#lkName'), $('.lk-top')].forEach(e => e.getAnimations().forEach(x => x.cancel()));
    anim($('.lk-logo'), [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: SPRING });
  }
}
function pcKey(k) {
  if (UI.busy) return;
  if (k === 'c') { PC.pin = ''; if (isOrig()) { pcDots(); return; } pcShow(false); return; }
  if (k === 'd') { PC.pin = PC.pin.slice(0, -1); pcDots(); return; }
  if (PC.pin.length >= 4) return;
  PC.pin += k; pcDots();
  const dot = $$('#pcDots i')[PC.pin.length - 1]; anim(dot, [{ transform: 'scale(1.5)' }, { transform: 'scale(1.1)' }], { duration: 300, easing: SPRING });
  if (PC.pin.length === 4) setTimeout(pcCheck, 120);
}
function pcCheck() {
  const u = DB.users.find(x => x.id === PC.u);
  if (u && u.pin === PC.pin) { unlock(u); return; }
  SFX.play('bad'); $('#pcErr').textContent = 'Wrong passcode — try again';
  anim($('#pcDots'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-16px)' }, { transform: 'translateX(14px)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
  setTimeout(() => { PC.pin = ''; pcDots(); }, 380);
}
async function unlock(u) {
  UI.busy = true; const prev = UI.user; UI.user = u; SFX.play('unlock');
  const pc = $('#pc'); anim(pc, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
  [$('.lk-logo'), $('#lkHint'), $('#lkName'), $('.lk-top')].forEach(e => e.getAnimations().forEach(x => x.cancel()));
  const L = $('#lkLogo'), dr = L.querySelector('.dr'), dw = L.querySelector('.dw');
  anim($('.lk-top'), [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-40px)' }], { duration: 400, fill: 'forwards', easing: EASE });
  anim($('#lkName'), [{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  anim($('#lkHint'), [{ opacity: .8 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  anim($('.lk-logo'), [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING, fill: 'forwards' });
  await sleep(250);
  anim(dr, [{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(-80deg)' }], { duration: 600, easing: SPRING, fill: 'forwards' });
  anim(dw, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
  await sleep(330);
  const r = L.getBoundingClientRect(), fl = $('#flood');
  fl.style.left = (r.left + r.width / 2) + 'px'; fl.style.top = (r.top + r.height * .55) + 'px';
  anim($('.lk-logo'), [{ transform: 'none' }, { transform: 'scale(5)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
  const fa = anim(fl, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(14)' }], { duration: 600, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
  await (document.body.classList.contains('noanim') ? sleep(0) : fa.finished);
  if (prev && prev.id === u.id && UI.app) enterShellDirect(); else if (isOrig() && u.apps.length) { UI.app = u.apps.includes('cashier') ? 'cashier' : u.apps[0]; enterShellDirect(); } else { UI.app = null; renderHome(); showScreen('home'); }
  const target = UI.screen === 'shell' ? $('#shell') : $('#home');
  anim(target, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: EASE });
  if (UI.screen === 'home') homeIntro();
  // reset lock visuals for next time
  [dr, dw, $('.lk-logo'), fl, pc, $('.lk-top'), $('#lkName'), $('#lkHint')].forEach(e => e.getAnimations().forEach(x => x.cancel()));
  pc.classList.remove('on'); PC.pin = ''; UI.busy = false; IDLE.last = Date.now(); PERF.run();
  if (typeof Dual !== 'undefined') Dual.send({ t: 'staff', name: u.name });
  if (!DB.shift.open && (u.apps.includes('cashier') || u.apps.includes('reports'))) setTimeout(() => { if (!MODAL.stack.length) startShiftSheet(); }, 900);
  else if (typeof Tour !== 'undefined') Tour.maybe();
}
function lockNow() {
  if (UI.screen === 'lock') return; SFX.play('lock'); closeModal(true); kbHide();
  renderLock(); const from = UI.screen === 'shell' ? $('#shell') : $('#home');
  showScreen('lock'); from.classList.add('on'); from.style.zIndex = 45;
  const a = anim(from, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.92)' }], { duration: 420, easing: EASE, fill: 'forwards' });
  if (isOrig()) setTimeout(() => pcShow(true), 60);
  anim($('.lk-logo'), [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 150, easing: SPRING, fill: 'backwards' });
  a.finished.then(() => { from.classList.remove('on'); from.style.zIndex = ''; a.cancel(); });
}
function initLock() {
  $('#lock').addEventListener('click', e => { if (!$('#pc').classList.contains('on') && !UI.busy && UI.screen === 'lock') { if (isOrig()) pcShow(true); else lockBrand(); } });
  $('#pcUsers').addEventListener('click', e => { const b = e.target.closest('.pc-u'); if (!b) return; e.stopPropagation(); pcSwitch(b.dataset.u); });
  $('#pcKeys').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); pcKey(b.dataset.k); });
  $('#pc').addEventListener('click', e => { if (e.target.id === 'pc') pcShow(false); e.stopPropagation(); });
  addEventListener('keydown', e => {
    if (UI.screen !== 'lock' || IDLE.saver) return;
    if (UI.busy) return; if (!$('#pc').classList.contains('on')) { if (isOrig()) pcShow(true); else { lockBrand(); return; } }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const i = DB.users.findIndex(u => u.id === PC.u), n = DB.users[(i + (e.key === 'ArrowDown' ? 1 : DB.users.length - 1)) % DB.users.length]; pcSwitch(n.id); return; }
    if (/^\d$/.test(e.key)) pcKey(e.key); else if (e.key === 'Backspace') pcKey('d'); else if (e.key === 'Escape') pcKey('c');
  });
}

/* ---------------- screensaver ---------------- */
const Saver = {
  start() {
    if (IDLE.saver) return; IDLE.saver = true; const s = $('#saver'); $('#svNm').textContent = ST().name;
    const n = new Date(); $('#svT').textContent = hm(n); $('#svD').textContent = DAY[n.getDay()] + ' · ' + n.getDate() + ' ' + MON[n.getMonth()];
    s.classList.add('on'); anim(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200 });
  },
  stop() {
    if (!IDLE.saver) return; IDLE.saver = false; const s = $('#saver');
    const a = anim(s, [{ opacity: 1 }, { opacity: 0 }], { duration: 350 }); a.finished.then(() => { if (!IDLE.saver) s.classList.remove('on'); });
    if (document.body.classList.contains('noanim')) s.classList.remove('on');
  }
};

/* ---------------- home (visionOS style, customisable) ---------------- */
function userApps() { const u = UI.user; const order = ST().homeApps || ALL_APPS; const all = [...order, ...ALL_APPS.filter(a => !order.includes(a))]; return all.filter(a => u && u.apps.includes(a) && !(ST().hiddenApps || []).includes(a)); }
function todayStats() {
  const o = DB.orders.filter(x => isToday(x.ts) && x.st !== 'Void'); const paid = o.filter(x => x.paid);
  const sales = paid.reduce((a, x) => a + totals(x).total, 0); const open = DB.orders.filter(x => x.st !== 'Void' && (!x.paid || x.st !== 'Served')).length;
  const hours = Array(24).fill(0); paid.forEach(x => hours[new Date(x.paidTs || x.ts).getHours()] += totals(x).total);
  return { sales, count: o.length, open, hours, used: DB.tables.filter(t => t.st === 'Occupied').length };
}
function spark(arr) {
  const a = arr.slice(7, 24), mx = Math.max(1, ...a), w = 184, h = 30, st = w / (a.length - 1);
  const pts = a.map((v, i) => `${(i * st).toFixed(1)},${(h - 2 - v / mx * (h - 4)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/></svg>`;
}
function renderHome() {
  const s = ST(), u = UI.user;
  $('#sbName').textContent = s.name;
  $('#sbPr').innerHTML = `<span class="dot" style="color:${isApp ? 'var(--ok)' : 'var(--warn)'}"></span>${isApp ? 'Printer ' + esc(s.pr.receipt) : 'Browser mode'}`;
  $('#sbNet').innerHTML = ic('wifi', 16) + (navigator.onLine ? '' : ' Offline');
  $('#home').dataset.hs = homeStyleEff(); mountClock($('#hClock'), s.clock);
  const live = DB.orders.filter(o => o.st !== 'Void' && o.st !== 'Served').length;
  $('#hApps').innerHTML = userApps().map(k => { const a = APPS[k]; return `<button class="app" data-app="${k}" data-s="none" style="--g1:${a.g[0]};--g2:${a.g[1]}"><span class="ai">${ic(a.i, 44, 1.7)}</span><span class="an">${a.n}<small class="as">${appSub(k)}</small></span>${k === 'live' && live ? `<span class="bdg">${live}</span>` : ''}<span class="rm">${ic('minus', 16, 3)}</span></button>`; }).join('');
  const t = todayStats();
  $('#hWidgets').innerHTML = s.widgets ? `<div class="wg"><small>${ic('reports', 14)}Today's sales</small><b>${rs(t.sales)}</b>${spark(t.hours)}</div>
    <div class="wg"><small>${ic('fire', 14)}Open orders</small><b>${t.open}</b><span>${t.count} orders today</span></div>
    <div class="wg"><small>${ic('tables', 14)}Tables in use</small><b>${t.used}<span style="font-size:18px;opacity:.6"> / ${DB.tables.length}</span></b><span>${DB.tables.filter(x => x.st === 'Reserved').length} reserved</span></div>` : '';
  homeOrn();
}
function appSub(k) {
  const open = DB.orders.filter(o => o.st !== 'Void' && !(o.st === 'Served' && o.paid)).length, t = todayStats();
  return { cashier: 'Take a new order', tables: `${t.used} of ${DB.tables.length} seated`, live: `${open} running`, history: `${t.count} orders today`, customers: `${DB.customers.length} saved`, reports: rs(t.sales) + ' today', settings: 'Printers, themes, users' }[k] || '';
}
function homeOrn() {
  const u = UI.user, ed = $('#home').classList.contains('edit');
  $('#hOrn').innerHTML = ed ? `<button data-a="done" style="padding:0 26px;font-weight:600">${ic('check', 18)}Done</button>` :
    `<button data-a="user">${avatar(u)}<span>${esc(u.name)}</span></button><button data-a="mode" title="Light / dark">${ic(isDark() ? 'moon' : 'sun', 20)}</button><button data-a="custom" title="Customise home">${ic('palette', 20)}</button><button data-a="lock" title="Lock">${ic('lock', 20)}</button>`;
}
/* iOS-style: coming from the lock screen the apps fly in from around the screen and settle into place */
function homeIntro(soft) {
  if (document.body.classList.contains('noanim')) return;
  const k = soft ? .35 : 1, cx = innerWidth / 2, cy = innerHeight / 2;
  anim($('#hClock'), [{ opacity: 0, transform: `scale(${1 + .25 * k})` }, { opacity: 1, transform: 'none' }], { duration: 700, easing: EASE, fill: 'backwards' });
  $$('#hApps .app').forEach(a => { const r = a.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, d = Math.hypot(dx, dy);
    anim(a, [{ opacity: 0, transform: `translate(${dx * .9 * k}px,${dy * .9 * k}px) scale(${1 + .7 * k})` }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 40 + d * .12, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
  $$('#hWidgets .wg').forEach((a, i) => anim(a, [{ opacity: 0, transform: `translateY(${60 * k}px) scale(${1 + .15 * k})` }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 160 + i * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  anim($('.h-bottom'), [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 300, easing: SPRING, fill: 'backwards' });
  anim($('#home .sb'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 200, fill: 'backwards' });
}
/* opening an app: the other icons scatter outward while the app grows from its icon */
function homeScatter() {
  if (document.body.classList.contains('noanim')) return; const cx = innerWidth / 2, cy = innerHeight / 2;
  $$('#hApps .app,#hWidgets .wg,#hClock').forEach(a => { const r = a.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
    anim(a, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5}px) scale(1.5)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); });
}
function initHome() {
  const H = $('#home'), A = $('#hApps'); let lp = 0, drag = null;
  A.addEventListener('pointerdown', e => {
    const b = e.target.closest('.app'); if (!b) return;
    if (e.target.closest('.rm')) { e.stopPropagation(); const k = b.dataset.app; ST().hiddenApps = [...(ST().hiddenApps || []), k]; save(); SFX.play('remove');
      anim(b, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => { b.remove(); }); return; }
    if (H.classList.contains('edit')) { drag = { b, x: e.clientX, y: e.clientY, moved: false }; b.setPointerCapture(e.pointerId); return; }
    lp = setTimeout(() => { lp = 0; H.classList.add('edit'); homeOrn(); SFX.play('open'); }, 600);
    b._t = Date.now();
  });
  A.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return; drag.moved = true; drag.b.classList.add('drag');
    drag.b.style.transform = `translate(${dx}px,${dy}px)`;
    drag.b.style.visibility = 'hidden'; const over = document.elementFromPoint(e.clientX, e.clientY); drag.b.style.visibility = '';
    const t = over && over.closest('#hApps .app');
    if (t && t !== drag.b) { // FLIP reorder
      const items = $$('#hApps .app'), first = new Map(items.map(i => [i, i.getBoundingClientRect()]));
      const bi = items.indexOf(drag.b), ti = items.indexOf(t); A.insertBefore(drag.b, bi < ti ? t.nextSibling : t);
      const r0 = first.get(drag.b), r1 = drag.b.getBoundingClientRect(); drag.x += r1.left - r0.left; drag.y += r1.top - r0.top;
      drag.b.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y}px)`;
      items.forEach(i => { if (i === drag.b) return; const a = first.get(i), b2 = i.getBoundingClientRect(); if (a.left !== b2.left || a.top !== b2.top) anim(i, [{ transform: `translate(${a.left - b2.left}px,${a.top - b2.top}px)` }, { transform: 'none' }], { duration: 380, easing: SPRING }); });
    }
  });
  const endDrag = () => {
    if (!drag) return; const b = drag.b; b.classList.remove('drag');
    if (drag.moved) { const tr = b.style.transform; b.style.transform = ''; anim(b, [{ transform: tr }, { transform: 'none' }], { duration: 380, easing: SPRING });
      const ord = $$('#hApps .app').map(x => x.dataset.app); ST().homeApps = [...ord, ...ALL_APPS.filter(a => !ord.includes(a))]; save(); }
    drag = null;
  };
  A.addEventListener('pointerup', endDrag); A.addEventListener('pointercancel', endDrag);
  A.addEventListener('click', e => {
    const b = e.target.closest('.app'); if (lp) { clearTimeout(lp); lp = 0; } if (!b || H.classList.contains('edit')) return;
    openApp(b.dataset.app, b.querySelector('.ai'));
  });
  ['pointerup', 'pointerleave'].forEach(ev => A.addEventListener(ev, () => { if (lp) { clearTimeout(lp); lp = 0; } }));
  $('#hOrn').addEventListener('click', e => {
    const a = e.target.closest('button'); if (!a) return; const k = a.dataset.a;
    if (k === 'done') { H.classList.remove('edit'); homeOrn(); }
    if (k === 'lock') lockNow();
    if (k === 'user') userSheet();
    if (k === 'custom') customizeHome();
    if (k === 'mode') { ST().mode = isDark() ? 'light' : 'dark'; save(); themeFade(); }
  });
  H.addEventListener('click', e => { if (H.classList.contains('edit') && !e.target.closest('.app,.orn')) { H.classList.remove('edit'); homeOrn(); } });
}
function themeFade() {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:300;pointer-events:none;background:' + getComputedStyle(document.body).backgroundColor;
  document.body.appendChild(d); applyLook(); if (UI.screen === 'home') renderHome(); else if (UI.screen === 'shell') renderRail();
  anim(d, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).finished.then(() => d.remove()); if (document.body.classList.contains('noanim')) d.remove();
}
function userSheet() {
  const u = UI.user;
  const c = modal(`<div class="mhead">${avatar(u)}<div style="margin-right:auto"><h3>${esc(u.name)}</h3><span class="muted">${esc(u.role)}</span></div></div>
    <div class="grp"><div class="opt"><div class="t"><b>Shift #${DB.shift.id}</b><small>${DB.shift.open ? 'Open since ' + fmtTime(DB.shift.start) : 'Closed'}</small></div><span class="badge ${DB.shift.open ? 'ok' : 'warn'}">${DB.shift.open ? 'Open' : 'Closed'}</span></div></div>
    <div class="mrow" style="flex-direction:column">${DB.shift.open ? `<button class="b big" id="usEs">${ic('stop', 20)}End shift & report</button>` : `<button class="b big ok" id="usSs">${ic('play', 20)}Start shift</button>`}${isAdmin() ? `<button class="b big" id="usDl">${ic('drawer', 20)}Cash drawer history</button>` : ''}<button class="b big" id="usSw">${ic('swap', 20)}Switch user</button><button class="b big" id="usLk">${ic('lock', 20)}Lock now</button>${isApp ? `<button class="b big" id="usFs">${ic('grid', 20)}Toggle full screen</button>` : ''}</div>`);
  [['#usEs', endShiftSheet], ['#usSs', () => startShiftSheet()], ['#usDl', drawerLogView]].forEach(([s, f]) => { const e = c.querySelector(s); if (e) e.onclick = () => { closeModal(); setTimeout(f, 250); }; });
  c.querySelector('#usSw').onclick = () => { closeModal(); lockNow(); setTimeout(() => pcShow(true), 450); };
  c.querySelector('#usLk').onclick = () => { closeModal(); lockNow(); };
  const fs = c.querySelector('#usFs'); if (fs) fs.onclick = () => { window.tillpos.fullscreen && window.tillpos.fullscreen(); closeModal(); };
}
function customizeHome() {
  const s = ST();
  const c = modal(`<div class="mhead"><h3>Customise Home</h3><button class="b ic sm" onclick="closeModal()">${ic('x', 18)}</button></div>
    <label class="lb">Clock style</label><div class="cks" id="cuCk">${Object.entries(CLOCKS).map(([k, n]) => `<button class="ckc ${s.clock === k ? 'on' : ''}" data-k="${k}"><div class="ckm"></div><span>${n}</span></button>`).join('')}</div>
    <label class="lb">Home style</label><div class="hss" id="cuH">${Object.entries(HOMES).map(([k, n]) => `<button class="hsc ${(s.homeStyle || 'auto') === k ? 'on' : ''}" data-k="${k}"><i class="hsp hs-${k}"><b></b><b></b><b></b><b></b></i><span>${n}</span></button>`).join('')}</div>
    <label class="lb">Wallpaper</label><div class="walls" id="cuW">${Object.entries(WALLS).map(([k, n]) => `<button class="wl ${s.wall === k ? 'on' : ''}" data-k="${k}" style="background-image:url(${ASSET['w_' + k]})"><span>${n}</span></button>`).join('')}</div>
    <div class="grp"><div class="opt"><div class="t"><b>Widgets</b><small>Sales, open orders and tables on Home</small></div><div class="sw ${s.widgets ? 'on' : ''}" id="cuWg"></div></div>
    <div class="opt"><div class="t"><b>Hidden apps</b><small>${(s.hiddenApps || []).length ? (s.hiddenApps || []).map(a => APPS[a].n).join(', ') : 'None — long-press an app to rearrange or hide'}</small></div>${(s.hiddenApps || []).length ? '<button class="b sm" id="cuShow">Show all</button>' : ''}</div></div>`, { cls: 'mid' });
  c.querySelectorAll('.ckc').forEach(b => mountClock(b.querySelector('.ckm'), b.dataset.k));
  c.querySelector('#cuCk').onclick = e => { const b = e.target.closest('.ckc'); if (!b) return; s.clock = b.dataset.k; save(); $$('.ckc', c).forEach(x => x.classList.toggle('on', x === b)); renderHome(); };
  c.querySelector('#cuH').onclick = e => { const b = e.target.closest('.hsc'); if (!b) return; s.homeStyle = b.dataset.k; save(); $$('.hsc', c).forEach(x => x.classList.toggle('on', x === b)); renderHome(); homeIntro(true); };
  c.querySelector('#cuW').onclick = e => { const b = e.target.closest('.wl'); if (!b) return; s.wall = b.dataset.k; s.wallSet = true; if (s.theme !== 'vision' && s.theme !== 'espresso') s.theme = 'vision'; save(); $$('.wl', c).forEach(x => x.classList.toggle('on', x === b)); applyLook(); };
  c.querySelector('#cuWg').onclick = e => { s.widgets = !s.widgets; e.target.classList.toggle('on', s.widgets); save(); renderHome(); };
  const sh = c.querySelector('#cuShow'); if (sh) sh.onclick = () => { s.hiddenApps = []; save(); renderHome(); closeModal(); };
}

/* ---------------- shell + navigation ---------------- */
const VIEWS = {};
function renderRail() {
  const u = UI.user, live = DB.orders.filter(o => o.st !== 'Void' && o.st !== 'Served').length;
  $('#rail').innerHTML = `<div class="rl-ind"></div><div class="brand"><img src="${DB.rest.logo || ASSET.logo}" alt=""><span>${esc(ST().name)}</span></div>
    <button class="rl" data-go="home" data-s="nav">${ic('home', 24)}<span class="lbl">Home</span><span class="tip">Home</span></button><div class="rl-sep"></div>
    ${userApps().map(k => `<button class="rl ${UI.app === k ? 'on' : ''}" data-go="${k}" data-s="nav">${ic(APPS[k].i, 24)}<span class="lbl">${APPS[k].n}</span><span class="tip">${APPS[k].n}</span>${k === 'live' && live ? `<span class="bd">${live}</span>` : ''}</button>`).join('')}
    <span class="grow"></span><div class="rl-clock num" id="rlClock">${fmtTime(Date.now())}</div><div class="rl-sep"></div><button class="rl rl-lock" data-go="lock" data-s="none">${ic('lock', 22)}<span class="lbl">${esc(u.name)}</span><span class="tip">Lock · ${esc(u.name)}</span></button>`;
  moveInd(true);
}
function railHoriz() { const s = ST(); return s.layout === 'work' || s.theme === 'espresso' || s.theme === 'classic'; }
function moveInd(instant) {
  const ind = $('.rl-ind'), on = $('#rail .rl.on'); if (!ind) return;
  if (!on) { ind.style.opacity = 0; return; } ind.style.opacity = 1; if (instant) ind.style.transition = 'none';
  if (railHoriz()) { ind.style.left = on.offsetLeft + 'px'; ind.style.width = on.offsetWidth + 'px'; ind.style.top = ''; ind.style.height = ''; }
  else { ind.style.left = ''; ind.style.width = ''; ind.style.top = on.offsetTop + 'px'; ind.style.height = on.offsetHeight + 'px'; }
  if (instant) requestAnimationFrame(() => ind.style.transition = '');
}
function openApp(id, fromEl) {
  if (!UI.user.apps.includes(id)) return toast('No permission for ' + APPS[id].n, 'bad');
  SFX.play('open'); UI.app = id; showScreen('shell'); renderRail(); route(id, true);
  const sh = $('#shell'), home = $('#home');
  if (fromEl && !document.body.classList.contains('noanim')) {
    const r = fromEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    sh.style.transformOrigin = `${cx}px ${cy}px`;
    anim(sh, [{ opacity: 0, transform: 'scale(.2)', borderRadius: '50%' }, { opacity: 1, transform: 'none', borderRadius: '0' }], { duration: 560, easing: EASE });
    home.classList.add('on'); home.style.zIndex = 25; home.style.pointerEvents = 'none';
    homeScatter();
    anim(home, [{ opacity: 1 }, { opacity: 0 }], { duration: 440, easing: EASE, fill: 'forwards' }).finished.then(() => { home.classList.remove('on'); home.style.zIndex = ''; home.style.pointerEvents = ''; $$('#home, #home *').forEach(e => e.getAnimations().forEach(a => a.cancel())); });
  }
}
function enterShellDirect() { showScreen('shell'); renderRail(); route(UI.app, true); }
function goHome() {
  if (UI.screen !== 'shell') return; SFX.play('close'); kbHide(); closeModal(true);
  renderHome(); const sh = $('#shell'); showScreen('home'); sh.classList.add('on'); sh.style.zIndex = 25;
  const a = anim(sh, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.88)' }], { duration: 380, easing: EASE, fill: 'forwards' });
  anim($('#home'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: EASE }); homeIntro(true);
  a.finished.then(() => { sh.classList.remove('on'); sh.style.zIndex = ''; a.cancel(); }); UI.app = null;
}
function route(id, first) {
  const v = $('#view'), old = v.querySelector('.page:not(.out)');
  UI.app = id; $$('#rail .rl').forEach(b => b.classList.toggle('on', b.dataset.go === id)); moveInd(first);
  const pg = document.createElement('div'); pg.className = 'page'; pg.dataset.app = id;
  v.appendChild(pg);
  try { VIEWS[id](pg); } catch (e) { console.error(e); pg.innerHTML = `<div class="empty">${ic('x', 40)}<b>Something went wrong</b><small>${esc(e.message)}</small></div>`; }
  kbAttach(pg); bindTitles(pg); staggerIn(pg);
  if (old) { old.classList.add('out'); const a = anim(old, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.985)' }], { duration: 180, fill: 'forwards' }); a.finished.then(() => old.remove()); if (document.body.classList.contains('noanim')) old.remove(); }
  if (!first) anim(pg, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
}
function refresh() { if (UI.screen === 'shell' && UI.app) { const pg = $('#view .page:not(.out)'); const st = $$('.scroll', pg).map(s => s.scrollTop); pg.innerHTML = ''; VIEWS[UI.app](pg); kbAttach(pg); bindTitles(pg); $$('.scroll', pg).forEach((s, i) => s.scrollTop = st[i] || 0); renderRail(); } }
function bindTitles(pg) { const ph = pg.querySelector('.ph'); if (!ph) return; pg.querySelectorAll('.scroll').forEach(s => s.addEventListener('scroll', () => ph.classList.toggle('small', s.scrollTop > 24), { passive: true })); }
function initShell() {
  $('#rail').addEventListener('click', e => {
    const b = e.target.closest('.rl'); if (!b) return; const g = b.dataset.go;
    if (g === 'home') goHome(); else if (g === 'lock') lockNow(); else if (g !== UI.app) route(g);
  });
  // iOS gesture: swipe up from the bottom edge = go Home
  let sw = null;
  addEventListener('pointerdown', e => { if (UI.screen === 'shell' && e.clientY > innerHeight - 26 && !MODAL.stack.length) sw = { y: e.clientY, t: Date.now() }; }, true);
  addEventListener('pointerup', e => { if (sw && sw.y - e.clientY > 70 && Date.now() - sw.t < 700 && !isOrig()) goHome(); sw = null; }, true);
  addEventListener('keydown', e => {
    if (UI.screen !== 'shell' || MODAL.stack.length) return;
    if (e.key === 'Home' || (e.ctrlKey && e.key.toLowerCase() === 'h')) { e.preventDefault(); goHome(); }
    if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); lockNow(); }
  });
  addEventListener('resize', () => moveInd(true));
  const R = $('#rail'); let et = 0;
  const expand = on => { if (railHoriz() || ST().theme !== 'vision') return; R.classList.toggle('open', on); };
  R.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') expand(true); });
  R.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') expand(false); });
  R.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { clearTimeout(et); et = setTimeout(() => { expand(true); setTimeout(() => expand(false), 2600); }, 380); } });
  R.addEventListener('pointerup', () => clearTimeout(et));
}

/* every list, card and tile glides in (transform/opacity only, capped so slow PCs stay smooth) */
function staggerIn(root, max) {
  if (document.body.classList.contains('noanim')) return; const lite = document.body.classList.contains('lite');
  $$('.row,.oc,.kpi,.card,.col,.it,.wit,.grp,.mi,.th,.wl,.ckc,.wcat button,.cat,.snav button', root).slice(0, max || (lite ? 10 : 26))
    .forEach((e, i) => anim(e, [{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 40 + i * (lite ? 30 : 20), easing: SPRING, fill: 'backwards' }));
}
