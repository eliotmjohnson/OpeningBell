'use strict';
/* ==================================================================
   START
   ================================================================== */
function boot() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; }); if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  const put = (el, w) => { el.innerHTML = [...w].map((ch, i) => `<span style="--i:${i};--r:${[-5, 3, -2, 5, -3, 4, -4][i % 7]}deg">${ch}</span>`).join(''); }; put(document.querySelector('.l1'), 'Opening'); put(document.querySelector('.l2'), 'Bell'); applySettings(); bindInput(); try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', motionSetting); } catch (e) { } title(); requestAnimationFrame(frame); }
boot();
