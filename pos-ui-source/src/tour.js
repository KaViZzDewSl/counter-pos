/* ===================== First-run guided tour + touch ripple on every button ===================== */
const Tour = {
  i: 0, el: null,
  steps() {
    const o = isOrig(), home = UI.screen === 'home';
    return [
      { t: 'Welcome to Counter POS', d: 'A 30-second tour of the main things. You can skip it any time and replay it from Settings › About.', c: true },
      home && { s: '#hApps', t: 'Your apps', d: 'Tap an app to open it. Long-press an app to rearrange or hide it — customise Home like a phone.' },
      home && { s: '#hOrn', t: 'You, theme and lock', d: 'Your name opens shift options (start / end shift, switch user). The moon switches light / dark, the palette customises Home, the lock locks the till.' },
      { go: () => { if (UI.screen !== 'shell' || UI.app !== 'cashier') openApp('cashier'); }, s: '#citems', t: 'Take an order', d: 'Tap a dish to add it — it flies into the order. Long-press a dish to mark it sold out or add it with a note.' },
      { s: '#cart', t: 'The order', d: 'Change quantities, choose Dine in / Takeaway / Delivery and a table. Swipe a line left to delete it, tap it for kitchen notes.' },
      { s: '#cart [data-a="kot"]', t: 'Send to kitchen', d: 'Sends the kitchen ticket (KOT) to the kitchen printer. Edit the order later from Live Orders, Tables or History — changes print as add / cancel slips.' },
      { s: '#cart [data-a="pay"]', t: 'Payment', d: 'Cash, card or split. The cash drawer opens by itself on cash, and the receipt prints separately from the kitchen ticket.' },
      { s: '#rail', t: o ? 'Menu' : 'Apps menu', d: 'Tables (3D building or grid), Live Orders, History, Customers, Reports with shifts and Settings.' },
      { s: '#rail [data-go="lock"]', t: 'Lock & switch user', d: 'Lock the till when you step away. The screensaver and auto-lock start by themselves when the till is idle.' },
      { t: 'You are ready!', d: 'Printers: Settings › Printers finds POS Receipt, POS Kitchen and POS Guest automatically. Second screen: Settings › Dual screen. Enjoy!', c: true, last: true }
    ].filter(Boolean);
  },
  maybe() { if (!ST().tour && !IS_CD) setTimeout(() => { if (!MODAL.stack.length && UI.user) this.start(); }, 900); },
  start() {
    this.list = this.steps(); this.i = 0; if (this.el) this.el.remove();
    const e = this.el = document.createElement('div'); e.id = 'tour'; e.innerHTML = '<div class="tr-hole"></div><div class="tr-card surface"></div>'; document.body.appendChild(e);
    anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); this.show();
    e.addEventListener('click', ev => { const b = ev.target.closest('[data-tr]'); if (!b) return; const k = b.dataset.tr; if (k === 'next') this.next(); if (k === 'back') { this.i = Math.max(0, this.i - 1); this.show(); } if (k === 'skip') this.end(); });
  },
  next() { if (this.i >= this.list.length - 1) return this.end(); this.i++; this.show(); },
  async show() {
    const st = this.list[this.i]; if (st.go) { st.go(); await sleep(750); }
    const hole = this.el.querySelector('.tr-hole'), card = this.el.querySelector('.tr-card'), tg = st.s && $(st.s);
    card.innerHTML = `<div class="tr-dots">${this.list.map((_, k) => `<i class="${k === this.i ? 'on' : ''}"></i>`).join('')}</div><h3>${st.t}</h3><p>${st.d}</p>
      <div class="mrow">${st.last ? '' : '<button class="b" data-tr="skip">Skip tour</button>'}${this.i ? '<button class="b" data-tr="back">Back</button>' : ''}<button class="b pri" data-tr="next">${st.last ? 'Start using the POS' : this.i ? 'Next' : 'Show me'}</button></div>`;
    if (tg && tg.offsetParent !== null) {
      const r = tg.getBoundingClientRect(), p = 8; Object.assign(hole.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px', opacity: 1, borderRadius: '18px' });
      const cw = 380, below = r.bottom + 240 < innerHeight, right = r.left + cw + 20 < innerWidth;
      let x = clamp(r.left + r.width / 2 - cw / 2, 16, innerWidth - cw - 16), y = below ? r.bottom + 18 : r.top - 18 - 230;
      if (r.height > innerHeight * .6) { x = r.right + 20 + cw < innerWidth ? r.right + 20 : r.left - cw - 20; y = clamp(r.top + 40, 16, innerHeight - 260); }
      Object.assign(card.style, { left: clamp(x, 16, innerWidth - cw - 16) + 'px', top: clamp(y, 16, innerHeight - 250) + 'px', transform: 'none' });
    } else { Object.assign(hole.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px', opacity: 1 }); Object.assign(card.style, { left: (innerWidth - 380) / 2 + 'px', top: (innerHeight - 230) / 2 + 'px' }); }
    anim(card, [{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: SPRING });
    SFX.play('nav');
  },
  end() { ST().tour = 1; save(); const e = this.el; this.el = null; if (!e) return; anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => e.remove()); if (document.body.classList.contains('noanim')) e.remove(); }
};
addEventListener('resize', () => { if (Tour.el) Tour.show(); });

/* ripple: every tap gets a soft wave from the finger (transform + opacity only) */
const RIP = '.b,.ob,.ocx,.olb,.seg button,.cat,.it,.ot,.wit,.snav button,.pc-keys button,.keys button,.rl,.app .ai,.oc-tabs button,.ocr-type button,.ocr-acts button,.otc,.cd-trow button,.wcat button,.th,.wl,.ckc,.orn button,.key';
document.addEventListener('pointerdown', e => {
  if (document.body.classList.contains('noanim')) return; const b = e.target.closest(RIP); if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), w = document.createElement('span'), d = Math.max(r.width, r.height) * 2.2; w.className = 'ripw';
  const c = document.createElement('i'); c.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; w.appendChild(c);
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.appendChild(w);
  anim(c, [{ transform: 'scale(.05)', opacity: .32 }, { transform: 'scale(1)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => w.remove());
}, true);
