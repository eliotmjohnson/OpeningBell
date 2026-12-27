'use strict';
/* ---- heads-up display ---- */
const setT = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
function side(type) {
  if (!run) return; run.sideType = type; const g = goalText(), ks = run.kind === 'daily' ? SETUP_KEYS : run.kind === 'practice' ? [run.type] : SETUP_KEYS.filter(unlocked);
  const hid = run.lesson, T = type && SETUPS[type];
  $('side').innerHTML = `${run.lesson ? `<div><h2>Day ${S.day} of 6</h2><p>${LESSONS[S.day] ? LESSONS[S.day].name : ''}</p></div>` : run.kind === 'career' ? `<div><h2>Goal</h2><p>${g.text} (${g.have}/${g.n})</p><div class="prog"><i style="width:${g.frac * 100}%"></i></div></div>` : ''}${hid ? '' : `<div><h2>Setups</h2>${ks.map(k => `<div class="mini ${T && S.day < 7 && k === type ? 'now' : ''}"><canvas data-set-art="${k}"></canvas><b>${SETUPS[k].short}</b></div>`).join('')}</div>`}${run.s.trades.length ? `<div><h2>Today</h2>${run.s.trades.map(t => `<div class="trow"><span>${clock(t.t0)} ${t.dir > 0 ? 'Long' : 'Short'}</span><span class="${t.pnl >= 0 ? 'pos-v' : 'neg-v'}">${signed(t.pnl)} (${rTxt(t.r)})</span></div>`).join('')}</div>` : ''}`;
  if ($('side').offsetParent) $('side').querySelectorAll('[data-set-art]').forEach(cv => setupArt(cv, cv.dataset.setArt));
}
function hud(now) {
  const r = run, s = r.s, p = s.pos, pnl = s.pnl(); setT('hTick', r.stock.co.t); const left = Math.ceil((r.day.end - 1 - s.t) * CFG.time.tickMs / 1000), hot = left <= CFG.time.countdownSec && r.kind !== 'practice' && !r.lesson; setT('hClock', hot ? 'Closes in ' + left : clock(s.t)); $('hClock').classList.toggle('hot', hot); setT('hDay', signed(pnl)); const cl = pnl >= 0 ? 'pos-v' : 'neg-v'; if ($('hDay').className !== cl) $('hDay').className = cl; setT('hCash', r.kind === 'practice' ? 'practice, nothing counts' : 'today, of ' + money(s.start));
  setT('streak', r.kind === 'career' ? 'STREAK ' + S.streak : r.kind === 'daily' ? 'DAILY' : 'PRACTICE'); $('focusBar').querySelector('i').style.transform = `scaleX(${r.focus})`; $('lossBar').querySelector('i').style.transform = `scaleX(${r.kind === 'practice' ? 1 : clamp(1 + Math.min(0, pnl) / s.lossLimit, 0, 1)})`;
  if (p) { const R = s.posR(), o = p.banked + s.openPnl(); setT('openPnl', `${signed(o)}  ${rTxt(R)}`); const c2 = R >= 0 ? 'pos-v' : 'neg-v'; if ($('openPnl').className !== c2) $('openPnl').className = c2; }
  const key = [p ? 1 : 0, p && p.half, aim ? aim.dir : 0, aim && aim.cancel, s.locked, r.shorts, r.ff, aim && aim.sticky, r.coach && r.coach.cur && r.coach.cur.pass].join(); if (key !== uiKey) {
    uiKey = key; $('game').classList.toggle('inpos', !!p); const H = (id, h) => { $(id).hidden = !!h; }; H('bLong', p); H('bShort', p); H('bHalf', !p); H('bExit', !p); H('bBE', !p); const ps = !p && !aim && !!(r.coach && r.coach.cur && r.coach.cur.pass); H('risk', p || s.locked || ps); H('bPass', !ps); H('bSkip', !s.locked); $('bHalf').disabled = !!(p && p.half);
    const lab = (id, d, name, ar) => { const b = $(id), c = aim && aim.dir !== d; b.classList.toggle('held', !!aim && aim.dir === d); b.style.cssText = c ? `background:${aim.cancel ? '#fff' : INK};color:${aim.cancel ? INK : '#fff'};border-style:dashed;border-color:${aim.cancel ? INK : '#fff'}` : ''; b.innerHTML = c ? `<span class="ar" aria-hidden="true">✕</span>Cancel<small>${aim.sticky ? 'tap' : 'slide here'}</small>` : `<span class="ar" aria-hidden="true">${ar}</span>${aim && aim.sticky ? (d > 0 ? 'Buy' : 'Sell') : name}<small>${d < 0 && !r.shorts ? 'day 6' : aim ? (aim.sticky ? 'tap to enter' : 'let go to enter') : s.locked ? 'closed' : 'tap'}</small>`; b.disabled = s.locked || (d < 0 && !r.shorts && !aim); }; lab('bLong', 1, 'Long', '▲'); lab('bShort', -1, 'Short', '▼'); }
  if (p) { const ok = beOk(); if ($('bBE').disabled === ok) $('bBE').disabled = !ok; setT('beTxt', (p.entry - p.stop) * p.dir <= 0 ? 'locked in' : ok ? 'free ride' : 'once in profit'); }
  if (p) setT('halfTxt', p.half ? 'done' : (s.openPnl() >= 0 ? 'bank ' : 'cut ') + signed(s.openPnl() / 2)); if (aim) { band(`Risk ${money(aim.risk)}, ${Math.abs(aim.stop - s.price) < .85 * aim.u ? 'too close, easy to hit' : Math.abs(aim.stop - s.price) > 3 * aim.u ? 'far, target is a long way' : 'stop at ' + aim.stop.toFixed(2)}`, '', .3); }
  if (now > bandUntil) $('band').classList.remove('on'); if (now > sayUntil) $('bubble').classList.remove('on');
  const m = p ? s.posR() : aim ? .2 : s.locked ? -1 : 0; r.mood += (m - r.mood) * .12;
}
let lw = 0, lh = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = lastFrame ? Math.min(.1, (now - lastFrame) / 1000) : .016; lastFrame = now; const W = innerWidth, H = innerHeight, rs = W !== lw || H !== lh; lw = W; lh = H;
  if (mode === 'live' && run) { if (rs) side(run.sideType); if (!paused && !overlayOn()) live(dt, now); if (mode !== 'live' || !run) return; hud(now); const s = run.s;
    Chart.draw($('chart'), { day: run.day, s, frac: run.frac, aim, show: run.show, hint: aim ? null : hintNow(), spot: run.spot, now, dt, slow: run.slow });
    const dk = $('deskCv'); if (dk.offsetParent !== null) { Desk.draw(dk, { rank: S.rank, mood: run.mood, hat: S.hat, talk: now < sayUntil && now > sayUntil - 6e4 && Math.floor(now / 1400) % 2 === 0 }, now, dt); const h = dk.clientHeight, x = Math.round(Math.max(48, h * .52) + h * .84 * 1.18 + h * .5); if (Desk.bx !== x) { Desk.bx = x; $('desk').style.setProperty('--bx', x + 'px'); } } }
  else if (mode === 'pre' && pre) { if (rs) icons($('picks')); }
  else if (mode === 'title') { const { c, w, h } = fitCanvas($('titleArt')); c.clearRect(0, 0, w, h); const t = calm ? 900 : now, sh = Math.sin(t / 420) * h * .055, m = h * .49 + sh, s = h * .385, cx = w / 2; for (let i = 0; i < 4 && s * 1.2 + (i + .75) * h * .19 < cx; i++) { drawFan(c, cx - s * 1.2 - i * h * .19, h - 4, h * .2, true, t, i); drawFan(c, cx + s * 1.2 + i * h * .19, h * .24, h * .2, false, t, i); } line(c, [[cx - w * .44, m], [cx + w * .44, m]], 9); line(c, [[cx - w * .44, m], [cx + w * .44, m]], 4, '#fff'); drawBear(c, cx, m - 3, s * .98, .7, t); drawBull(c, cx, m + s + 3, s, .7, t); }
  else if (mode === 'recap' && rs) drawRecap(); else if (mode === 'menu' && rs) drawMenuArt();
}
