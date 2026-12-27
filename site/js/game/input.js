'use strict';
/* ---- aiming: tap Long or Short, tap the chart to place the stop, tap again to enter.
   Holding the button, sliding and letting go does the same in one move. ---- */
function canTrade() { return mode === 'live' && !paused && !overlayOn() && run && !run.s.pos && !run.s.locked && !run.s.over && !run.over && !run.ff; }
function startAim(dir, src) {
  if (aim || !canTrade()) return false; const q = run.coach && run.coach.cur; if (run.coach && !(q && q.trade && (!q.dir || q.dir === dir))) { band(q && q.trade ? 'The other one!' : 'Not yet. Wait for a setup.'); return false; }
  if (dir < 0 && !run.shorts) { band('Shorting unlocks on day 6'); return false; } const s = run.s, u = s.u(); aim = { dir, start: performance.now(), stop: s.price - dir * CFG.stop.defaultU * u, src, u, stop0: 0, abs: false, cancel: false }; aim.stop0 = aim.stop; Sound.play('hold'); updateAim(aim.start); uiKey = ''; return true;
}
function updateAim(now) {
  const s = run.s, a = aim, pr = s.price, u = a.u;
  if (a.abs && Chart.L) { const p = Chart.priceAt(mouse.y); if ((pr - p) * a.dir > s.minStop() * .6) a.stop = p; }
  const d = clamp((pr + a.dir * s.cost() - a.stop) * a.dir, s.minStop(), CFG.stop.maxU * u); a.stop = pr + a.dir * s.cost() - a.dir * d; const en = pr + a.dir * s.cost(); a.shares = s.size(en, a.stop, risk()); a.risk = a.shares * d; Chart.frozen = now - a.start > 280;
}
function endAim(commit) { const a = aim; if (!a) return; aim = null; Chart.frozen = false; uiKey = ''; const held = performance.now() - a.start; if (!commit || a.cancel) { Sound.play('cancel'); if (a.cancel) band('Cancelled. No harm done.'); return; } const p = run.s.enter(a.dir, a.stop, risk()); if (p) drain(); }
function cancelAim() { if (aim) endAim(false); }
function act(k) { if (mode !== 'live' || paused || !run || run.s.over || overlayOn()) return; const s = run.s; if (k === 'half') s.sellHalf(); if (k === 'exit') s.exit(); if (k === 'be' && s.pos && beOk()) { s.moveStop(s.pos.entry); Sound.play('stopmove'); Chart.snap = .6; } drain(); }

const beOk = () => { const s = run.s, p = s.pos; return !!p && (s.price - p.entry) * p.dir > s.minStop() * .45 && (p.entry - p.stop) * p.dir > 0; };

/* ---- input ---- */
function bindInput() {
  const press = (dir, src) => { // a second tap on the same side enters, a tap on the other side cancels
    if (aim) { if (!aim.sticky) return false; if (aim.dir !== dir) { aim.cancel = true; endAim(false); } else if (performance.now() - aim.start > 350) endAim(true); return false; } return startAim(dir, src); };
  const bind = (id, dir) => { const b = $(id); b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); Sound.init(); if (press(dir, { id: e.pointerId, y0: e.clientY })) { try { b.setPointerCapture(e.pointerId); } catch (x) { } } }); b.addEventListener('click', e => { if (e.detail === 0 && press(dir, {})) { aim.sticky = true; uiKey = ''; } }); }; // detail 0: screen readers
  bind('bLong', 1); bind('bShort', -1); const other = () => $(aim.dir > 0 ? 'bShort' : 'bLong').getBoundingClientRect(), local = e => { const cr = $('chart').getBoundingClientRect(); mouse.x = e.clientX - cr.left; mouse.y = e.clientY - cr.top; mouse.inside = mouse.x > 0 && mouse.y > 0 && mouse.x < cr.width && mouse.y < cr.height; };
  window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || dragAim === e.pointerId) local(e);
    if (aim && !aim.sticky && aim.src.id === e.pointerId) { const o = other(), pad = 6; if (Math.abs(e.clientY - aim.src.y0) > 12) aim.moved = true; aim.cancel = e.clientX > o.left - pad && e.clientX < o.right + pad && e.clientY > o.top - pad; if (!aim.cancel) { if (e.pointerType === 'mouse' && mouse.inside) aim.abs = true; else { aim.abs = false; const H = Chart.L ? Chart.L.y1 - Chart.L.y0 : 300; if (aim.lastY == null) aim.lastY = aim.src.y0; aim.stop -= (e.clientY - aim.lastY) / Math.min(H, 340) * 8.2 * aim.u; } } aim.lastY = e.clientY; }
    if (dragStop && dragStop.id === e.pointerId && run.s.pos) { const p = run.s.pos, dy = e.clientY - dragStop.y; let st = dragStop.stop - dy / dragStop.ppu; const over = (p.stop0 - st) * p.dir * dragStop.ppu; if (over > 0 && !p.widened) { if (over < 26) st = p.stop0; else st += p.dir * 26 / dragStop.ppu; if (over < 26 && over > 8) say('Any further breaks the plan.', 4, 1.5); } run.s.moveStop(st); drain(); } }, { passive: true });
  const up = (e, ok) => {
    if (dragAim === e.pointerId) { dragAim = null; if (aim) aim.abs = false; }
    if (aim && !aim.sticky && aim.src.id === e.pointerId) { if (ok && !aim.cancel && (run.coach || !aim.moved && performance.now() - aim.start < 350)) { aim.sticky = true; aim.abs = false; uiKey = ''; } else endAim(ok); }
    if (dragStop && dragStop.id === e.pointerId) { dragStop = null; Chart.frozen = false; Sound.play('stopmove'); Chart.snap = .5; } };
  window.addEventListener('pointerup', e => { Sound.init(); up(e, true); }); window.addEventListener('pointercancel', e => up(e, false));
  $('stage').addEventListener('pointerdown', e => { Sound.init(); if (mode !== 'live' || paused || !run || !Chart.L) return;
    if (aim) { if (aim.sticky && !(run.coach && run.coach.cur.btns)) { local(e); dragAim = e.pointerId; aim.abs = true; Sound.play('stopmove'); updateAim(performance.now()); } return; }
    if (!run.s.pos) return; const y = e.clientY - $('chart').getBoundingClientRect().top; if (Math.abs(y - Chart.y(run.s.pos.stop)) < 36) { dragStop = { id: e.pointerId, y: e.clientY, stop: run.s.pos.stop, ppu: Chart.ppu() }; Chart.frozen = true; e.preventDefault(); } });
  $('next').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) coachTap(+b.dataset.i); }); $('bPass').onclick = () => coachTap('pass');
  $('bHalf').onclick = () => act('half'); $('bExit').onclick = () => act('exit'); $('bBE').onclick = () => act('be'); $('bSkip').onclick = () => { if (run) { run.ff = true; } }; $('hPause').onclick = () => pause(true);
  window.addEventListener('blur', () => { if (aim) cancelAim(); }); document.addEventListener('visibilitychange', () => { Sound.hide(document.hidden); if (document.hidden) { Save.write(); if (mode === 'live' && !overlayOn()) pause(true); } lastFrame = 0; }); window.addEventListener('pagehide', () => Save.write());
  document.addEventListener('contextmenu', e => e.preventDefault()); for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); $('game').addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); document.addEventListener('touchend', () => Sound.init(), { passive: true });
  $('over').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) action(a.dataset.a, a); }); $('menuBody').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) action(a.dataset.a, a); }); $('recapBody').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) action(a.dataset.a, a); });
  $('tPlay').onclick = () => { Sound.init(); Sound.play('click'); startPre('career'); }; $('rMenu').onclick = () => { Sound.play('click'); title(); }; $('mBack').onclick = () => { Sound.play('click'); Save.write(); title(); };
  $('rNext').onclick = () => { Sound.init(); Sound.play('click'); if (run && run.kind === 'daily') title(); else startPre('career'); };
}
function setRisk(i) { if (!run || !run.riskOn) return; S.risk = i; Sound.play('click'); riskButtons(); }
function riskButtons() { const r = $('risk'); r.style.visibility = run.riskOn ? '' : 'hidden'; const g = r.querySelector('div'); g.innerHTML = CFG.acct.risks.map((x, i) => `<button aria-pressed="${i === S.risk}" aria-label="Risk ${x * 100} percent">${x * 100}%</button>`).join(''); [...g.children].forEach((b, i) => b.onclick = () => setRisk(i)); }
function pause(on) { if (on) { if (paused || mode !== 'live' || run.over) return; cancelAim(); paused = true; const g = goalText(); overlay(`<h2>Paused</h2>${run.kind === 'career' ? (run.lesson ? '' : `<p class="sub">Goal: ${g.text} (${g.have}/${g.n})</p>`) : ''}<button class="btn big" data-a="resume">Resume</button>${run.kind === 'practice' ? '<button class="btn" data-a="stopPractice">Leave practice</button>' : `<button class="btn" data-a="leave">Save and exit</button>${run.lesson ? '' : '<button class="link" data-a="endDay">End the day now</button>'}`}<label class="set">Music<input type="range" min="0" max="1" step=".05" value="${S.set.music}" data-set="music"></label><label class="set">Effects<input type="range" min="0" max="1" step=".05" value="${S.set.sfx}" data-set="sfx"></label>`); bindSettings($('panel')); Save.write(); } else { paused = false; closeOverlay(); lastFrame = 0; Save.write(); } }
function action(a, el) {
  Sound.init(); Sound.play('click');
  if (a === 'resume') pause(false); if (a === 'leave') { Save.write(); paused = false; closeOverlay(); title(); } if (a === 'endDay') { paused = false; closeOverlay(); const s = run.s; if (s.pos) s.exit(); s.over = true; drain(); if (mode === 'live') finishDay(); }
  if (a === 'again') { closeOverlay(); startPractice(run.type); } if (a === 'stopPractice') { paused = false; closeOverlay(); run = null; menu('playbook'); } if (a === 'practice') startPractice(el.dataset.k); if (a === 'close') { closeOverlay(); }
  if (a === 'copy') copyText(S.daily[today()].text, el); if (a === 'hat') { S.hat = el.dataset.k; Save.write(); menu('settings', true); } if (a === 'askReset') overlay('<h2>Start over?</h2><p class="sub">This erases your rank, playbook, cash and stats on this device.</p><button class="btn big" data-a="close">Keep everything</button><button class="link" data-a="reset">Erase my progress</button>'); if (a === 'reset') { S = Save.reset(); closeOverlay(); title(); }
  if (a === 'install' && installer) { const p = installer; installer = null; p.prompt(); p.userChoice.then(() => { if (mode === 'menu') menu('settings', true); }); }
  if (a === 'skipLessons') { S.day = 7; S.toured = true; S.goal = null; delete S.live.career; Save.write(); closeOverlay(); startPre('career'); }
}
function copyText(t, el) { const ok = () => { el.textContent = 'Copied'; }; const fb = () => { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; document.body.appendChild(a); a.focus(); a.setSelectionRange(0, t.length); let good = false; try { good = document.execCommand('copy'); } catch (e) { } a.remove(); if (good) ok(); else overlay(`<h2>Your result</h2><pre style="-webkit-user-select:text;user-select:text;white-space:pre-wrap;font:inherit">${t}</pre><button class="btn" data-a="close">Close</button>`); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb(); }
