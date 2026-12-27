'use strict';
/* ---- the live loop ---- */
function risk() { return run.riskOn ? CFG.acct.risks[S.risk] : CFG.acct.risks[1]; }
function live(dt, now) {
  const r = run, s = r.s; let speed = 1;
  if (aim) { if (r.freeze) r.slow = true; else if (r.focus > 0) { speed = CFG.focus.slow; r.focus = Math.max(0, r.focus - dt / CFG.focus.holdSec); r.slow = true; } else r.slow = false; } else { r.slow = false; if (!s.pos) r.focus = Math.min(1, r.focus + dt * CFG.focus.refillPerSec); }
  if (r.freeze) speed = 0; if (r.ff) speed = 30; Sound.setSlow(!!r.slow || !!r.freeze && !!aim);
  r.acc += Math.min(dt, .1) * 1000 * speed; while (r.acc >= CFG.time.tickMs && !s.over) { r.acc -= CFG.time.tickMs; s.step(); afterStep(); if (mode !== 'live' || r.over) return; }
  r.frac = clamp(r.acc / CFG.time.tickMs, 0, 1); if (aim) updateAim(now); if (r.coach) coachTick();
}
function afterStep() {
  const r = run, s = r.s; drain();
  if (s.pos) { const R = s.posR(), k = Math.floor(R); if (k > r.lastR && k >= 1) { r.lastR = k; Sound.play('r', k); band(k + 'R!', 'good', 1.4); if (k === 3) goalHit('r3'); Desk.confetti(k * 8); } }
  const n = r.day.news[r.newsSeen]; if (n && s.t >= n.t) { r.newsSeen++; band(n.text, 'news', 4); Sound.play('news'); }
  if (r.kind === 'practice') { if (!r.over && s.t >= Math.min(r.ev.tEnd + 4, r.day.end - 2) && !s.pos && !aim) practiceVerdict(); if (s.over && !r.over) practiceVerdict(); return; }
  for (const p of patienceAt(s, r.done)) { r.patience.push(p); const x = CFG.score.patience * mult(); if (p.kind === 'trap') { S.dodged += r.kind === 'career' ? 1 : 0; goalHit('dodge'); } if (r.kind !== 'practice' && !s.locked) { addXP(x); if (!s.pos && !r.ff) { band(p.msg + '  +' + Math.round(x) + ' XP', 'good', 3); Sound.play('patience'); say(p.kind === 'quiet' ? pickLine('quiet') : pickLine('patience'), 1); } } }
  const left = (r.day.end - 1 - s.t) * CFG.time.tickMs / 1000, sec = Math.ceil(left); if (left <= CFG.time.countdownSec && sec !== r.countdown && !r.ff && !s.over) { r.countdown = sec; Sound.play('tick', sec <= 5); if (sec === CFG.time.countdownSec && !r.coach) say(pickLine('final'), 2); }
  if (s.t % 40 === 0) { let a = 0; for (let i = Math.max(1, s.t - 40); i <= s.t; i++) a += Math.abs(r.day.px[i] - r.day.px[i - 1]); Sound.target = clamp(a / 40 / r.day.atr * 3.4 - .12, .12, .95); if (!s.pos && !s.locked) { r.idleT++; if (r.idleT % 16 === 15 && !r.coach) say(pickLine('quiet'), 0); } }
}
function drain() {
  const r = run, s = r.s, ev = s.events; s.events = []; if (!ev.length) return;
  for (const e of ev) {
    if (e.type === 'enter') { r.lastR = 0; r.idleT = 0; Chart.snap = 1; Desk.pop(); Sound.play('enter'); if (navigator.vibrate) try { navigator.vibrate(18); } catch (x) { } }
    if (e.type === 'half') { Sound.play('half'); band('Banked ' + signed(e.gain), 'good', 1.8); if (e.gain > 0) goalHit('half'); if (!r.coach) say(pickLine('half'), 1); }
    if (e.type === 'widen') { say(pickLine('widen'), 3); band('Stop widened. Streak broken.', 'bad', 3); Sound.play('break'); if (r.kind === 'career') S.streak = 0; }
    if (e.type === 'locked' && !s.over) { say(pickLine('lock'), 5, 6); band('Daily loss limit hit. Done for today.', 'bad', 5); Sound.play('lock'); cancelAim(); }
    if (e.type === 'close') closed(e.trade);
    if (e.type === 'over' && r.kind !== 'practice') { cancelAim(); Sound.play('bell'); finishDay(); return; }
  }
  Save.write();
}
function closed(tr) {
  const r = run, v = streakVerdict(tr), j = tr.judge; dragStop = null; if (tr.r >= 2) { Sound.play('win'); Desk.confetti(60); } else Sound.play(tr.why === 'stop' && tr.r < 0 ? 'stop' : 'exit'); Desk.pop();
  if (r.kind === 'career') {
    if (v.d > 0) { S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); addXP((CFG.score.good + (j.kind === 'strong' ? CFG.score.bestTier : 0)) * mult()); goalHit('streak', S.streak, true); goalHit('setup:' + j.type); setTimeout(() => Sound.play('streak'), 260); } else if (v.d < 0) { S.streak = 0; if (!tr.widened) setTimeout(() => Sound.play('break'), 200); }
    if (j.type) { const c = cardOf(j.type); c.n++; c.r += tr.r; if (tr.pnl > 0) c.w++; if (v.d > 0) c.good++; }
    S.trades.push({ r: Math.round(tr.r * 100) / 100, p: Math.round(tr.pnl), g: v.d, k: j.type || '', s: Math.round(tr.score) }); if (S.trades.length > 300) S.trades.shift(); S.cash = r.s.cash;
  } else if (r.kind === 'daily' && v.d > 0) addXP(CFG.score.good);
  if (r.kind !== 'practice') band((v.d > 0 && r.kind === 'career' ? 'Streak ' + S.streak + '! ' : '') + v.msg, v.d > 0 ? 'good' : v.d < 0 ? 'bad' : '', 3.6); const k = tr.widened ? 'widen' : j.revenge ? 'revenge' : j.chase ? 'chase' : j.kind === 'none' ? 'none' : j.kind === 'trap' && tr.pnl < 0 ? 'trapped' : tr.r >= 2 ? 'win2' : tr.pnl >= 0 ? 'win' : 'loss'; if (!r.coach && !r.s.locked) say(pickLine(k), 2); side();
}
function hintNow() { const r = run, s = r.s; if (!r || r.kind !== 'career' || r.coach || !S.set.assists || S.rank >= 2 || s.pos || s.locked) return null; for (const e of r.day.events) if (s.t >= Math.max(e.form + TPC, e.t0 - 2.5 * TPC) && s.t <= e.t0 + TPC * 1.3 && (e.d > 0 || r.shorts)) { if (r.seenHint !== e.id) { r.seenHint = e.id; const c = cardOf(e.type); if (c.seen < 2 && S.day < 7) { c.seen++; say(SETUPS[e.type].short + ': ' + SETUPS[e.type].see.charAt(0).toLowerCase() + SETUPS[e.type].see.slice(1), 3, 5); } side(e.type); } return { ev: e, name: S.day < 7, alpha: S.rank ? .35 : .7 }; } if (r.sideType) side(); return null; }
