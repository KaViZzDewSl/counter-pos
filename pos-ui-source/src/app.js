/* ===================== boot ===================== */
(async function boot() {
  if (IS_CD) { CD.boot(); return; }
  applyLook(); kbInit(); initLock(); initHome(); initShell(); buildLogoRaster();
  if (!ST().pr.barCats) ST().pr.barCats = ['Drinks'];
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  addEventListener('online', () => UI.screen === 'home' && renderHome()); addEventListener('offline', () => UI.screen === 'home' && renderHome());
  await splash();
  renderLock(); const sp = $('#splash'), lk = $('#lock');
  lk.classList.add('on'); UI.screen = 'lock'; sp.style.pointerEvents = 'none';
  anim(sp, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.08)' }], { duration: 700, easing: EASE, fill: 'forwards' }).finished.then(() => sp.classList.remove('on'));
  if (document.body.classList.contains('noanim')) sp.classList.remove('on');
  anim(lk, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: EASE });
  anim($('.lk-logo'), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 200, easing: SPRING, fill: 'backwards' });
  if (isOrig()) setTimeout(() => pcShow(true), 500);
  IDLE.last = Date.now(); PERF.run(); if (isApp) setTimeout(() => detectPrinters(true), 1500); if (isApp && ST().dual) setTimeout(() => Dual.open(), 2500);
  setTimeout(() => { Sync.start(); Sync.flush(); }, 2000);
})();
