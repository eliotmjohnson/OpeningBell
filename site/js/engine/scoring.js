'use strict';
/* ==================================================================
   SCORING: judges decisions, using what was knowable at the time
   ================================================================== */
function findEvent(day, t, dir, price) {
  const J = CFG.judge; let best = null;
  for (const e of day.events) if (e.d === dir && t >= e.t0 - J.early && t <= Math.min(e.t0 + J.late, e.tEnd)) { const x = (price - e.p0) * dir / e.R; if (x < J.lateR) best = e; }
  return best;
}
function judgeEntry(s, pos) {
  const day = s.day, J = CFG.judge, u = s.u(), t = s.t, dir = pos.dir, ev = findEvent(day, t, dir, s.price);
  const i = Math.floor(t / TPC), back = day.px[Math.max(0, t - 3 * TPC)], ext = dir * (s.price - back) / u;
  let kind = ev ? ev.tier : 'none', type = ev ? ev.type : null, tells = ev ? ev.tells : null;
  if (!ev && i > 4) { const v = detect(makeView(day, i - 1)); if (v && v.d === dir && v.score >= 2) { kind = 'decent'; type = v.type; tells = v.tells; } }
  const ref = ev ? ev.R : 1.4 * u, stopRatio = pos.dist / ref, stopOk = stopRatio >= J.stopLo && stopRatio <= J.stopHi;
  const real = kind === 'strong' || kind === 'decent';
  return { kind, type, tells, evId: ev ? ev.id : -1, real, stopOk, stopRatio, revenge: !real && t - s.lastLossT < J.revengeTicks, chase: !real && ext > J.chaseU };
}
/** 0 to 100 for the decision itself. Profit is not an input. */
function scoreTrade(tr) {
  const j = tr.judge; let s = { strong: 55, decent: 45, trap: 14, none: 14 }[j.kind];
  s += j.stopOk ? 20 : 4; s += tr.widened ? 0 : 25; if (j.revenge) s -= 18; if (j.chase) s -= 12;
  if (tr.why === 'exit' && !tr.half && tr.r > -.5 && tr.r < .5 && tr.t1 - tr.t0 < TPC * 2 && j.real) s -= 12; // bailed on a good plan
  return clamp(s, 0, 100);
}
/** What a finished trade does to the discipline streak, with a reason in a few words. */
function streakVerdict(tr) {
  const j = tr.judge;
  if (tr.widened) return { d: -1, msg: 'Streak broken. You widened the stop.' };
  if (j.revenge) return { d: -1, msg: 'Streak broken. That was a revenge trade.' };
  if (j.chase) return { d: -1, msg: 'Streak broken. You chased it.' };
  if (j.real && j.stopOk) return { d: 1, msg: tr.pnl >= 0 ? (tr.r >= 2 ? 'Great trade. You let it run.' : 'Clean win. Good setup, good stop.') : 'Good loss. You stuck to the plan.' };
  if (j.real) return { d: 0, msg: j.stopRatio < 1 ? 'Real setup, but the stop was too tight.' : 'Real setup, but the stop was too far.' };
  if (j.kind === 'trap') return { d: 0, msg: tr.pnl >= 0 ? 'Lucky. That one was a trap.' : 'That was a trap. Check the tells.' };
  return { d: 0, msg: tr.pnl >= 0 ? 'Paid, but there was no setup there.' : 'No setup there. Wait for one.' };
}
/** Traps and quiet stretches the player sat out. Only ever reported once they are finished. */
function patienceAt(s, done) {
  const out = [], d = s.day, flat = (a, b) => !s.trades.some(x => x.t0 < b && x.t1 > a) && !(s.pos && s.pos.t0 < b);
  for (const e of d.events) if (e.tier === 'trap' && s.t >= e.tEnd + 4 && !done.has('e' + e.id)) { done.add('e' + e.id); if (flat(e.t0 - 10, e.tEnd)) out.push({ kind: 'trap', ev: e, msg: e.result === 'win' ? 'Weak ' + SETUPS[e.type].short.toLowerCase() + '. It got lucky; passing was right.' : 'Trap dodged! That ' + SETUPS[e.type].short.toLowerCase() + ' was a fake.' }); }
  d.quiet.forEach((q, i) => { if (s.t >= q.t1 && !done.has('q' + i)) { done.add('q' + i); if (flat(q.t0, q.t1) && !s.locked) out.push({ kind: 'quiet', msg: 'Nothing happened, and you let it. Nice.' }); } });
  return out;
}
function gradeDay(s, patience) {
  const tr = s.trades, S = CFG.score; let q;
  const traps = patience.filter(p => p.kind === 'trap').length, day = s.day, strong = day.events.filter(e => e.tier === 'strong').length;
  if (tr.length) { q = tr.reduce((a, x) => a + x.score, 0) / tr.length + Math.min(12, traps * 4); if (s.locked) q -= 10; }
  else q = clamp(66 + traps * 9 - strong * 9, 30, 95);
  q = clamp(q, 0, 100); const rSum = tr.reduce((a, x) => a + x.r, 0), pr = clamp(50 + rSum * 14, 0, 100), total = q * S.qualityW + pr * S.profitW;
  return { quality: Math.round(q), profit: Math.round(pr), total: Math.round(total), grade: S.grades.find(g => total >= g[1])[0], r: rSum };
}
const tellList = (type, tells) => SETUPS[type].had.filter((_, i) => tells[i]);
const joinAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/** Best decision, costliest mistake and one missed setup, one sentence each. */
function analyseDay(s, patience) {
  const d = s.day, T = s.trades, side = x => x > 0 ? 'long' : 'short', R = x => (x >= 0 ? '+' : '') + x.toFixed(1) + 'R', out = {};
  const good = T.filter(x => x.judge.real && x.judge.stopOk && !x.widened).sort((a, b) => (b.score + b.r * 2) - (a.score + a.r * 2))[0];
  if (good) { const j = good.judge, h = tellList(j.type, j.tells); out.best = { t: good.t0, text: `Your ${side(good.dir)} on the ${SETUPS[j.type].short.toLowerCase()} had ${h.length ? joinAnd(h) : 'a sensible stop'}, ${good.pnl >= 0 ? 'and it paid ' + R(good.r) : 'so it was a good trade even at ' + R(good.r)}.` }; }
  else { const p = patience.find(x => x.kind === 'trap'); if (p) out.best = { t: p.ev.t0, text: `You sat out a weak ${SETUPS[p.ev.type].short.toLowerCase()}: ${SETUPS[p.ev.type].wrong[p.ev.tells.indexOf(0)]}.` }; else if (patience.length) out.best = { text: 'You stayed flat through a dead stretch instead of inventing a trade.' }; else if (!T.length) out.best = { text: 'You kept your money. On some days that is the whole job.' }; else { const b = T.slice().sort((a, x) => x.score - a.score)[0]; out.best = { t: b.t0, text: b.widened ? 'You set a stop before entering, which is the right first step.' : 'You set a stop and never moved it further away, so the loss had a limit.' }; } }
  const bad = T.map(x => { const j = x.judge; let w = 0, text = '';
    if (x.widened) { w = 5; text = `You moved a stop further away and turned a planned 1R risk into ${R(x.r)}.`; }
    else if (j.revenge) { w = 4.5; text = `You jumped back in seconds after a loss with no setup, for ${R(x.r)}.`; }
    else if (j.chase) { w = 4; text = `You ${x.dir > 0 ? 'bought' : 'shorted'} after the move had already run, for ${R(x.r)}.`; }
    else if (j.kind === 'trap') { w = 3; text = `The ${SETUPS[j.type].short.toLowerCase()} you took was weak: ${SETUPS[j.type].wrong[j.tells.indexOf(0)]} (${R(x.r)}).`; }
    else if (j.kind === 'none') { w = 2.5; text = `You went ${side(x.dir)} with no setup on the chart, for ${R(x.r)}.`; }
    else if (!j.stopOk) { w = 2; text = j.stopRatio < 1 ? `Your stop was so tight that normal wiggles could hit it (${R(x.r)}).` : `Your stop was so far away that 2R was hard to reach (${R(x.r)}).`; }
    else if (x.why === 'exit' && x.r < .5 && x.best < 1 && x.worst > -.7) { w = 1.2; text = `You bailed at ${R(x.r)} before your stop or target had a say.`; }
    else if (x.best >= 2 && x.r < .5) { w = 1.5; text = `This one was up ${x.best.toFixed(1)}R and you gave it back; sell half or trail the stop.`; }
    return { t: x.t0, w: w + (w ? Math.max(0, -x.r) : 0), text }; }).filter(x => x.w).sort((a, b) => b.w - a.w)[0];
  if (bad) out.worst = bad;
  const traded = new Set(T.map(x => x.judge.evId)), miss = d.events.filter(e => e.tier !== 'trap' && !traded.has(e.id) && e.t0 < s.t && (!d.opts.longOnly || e.d > 0)).map(e => ({ e, v: (e.tier === 'strong' ? 2 : 0) + (e.result === 'win' ? 1.5 : 0) - (s.trades.some(x => x.t0 < e.t0 && x.t1 > e.t0) ? 1 : 0) })).sort((a, b) => b.v - a.v)[0];
  if (miss) { const e = miss.e; out.missed = { t: e.t0, text: `The ${clock(e.t0)} ${SETUPS[e.type].short.toLowerCase()} ${side(e.d)} showed ${joinAnd(tellList(e.type, e.tells))}, ${e.result === 'win' ? 'and it reached 2R' : e.result === 'loss' ? 'though this time it failed' : 'but it never got going'}.` }; }
  return out;
}
function clock(t) { const m = CFG.time.openMin + Math.floor(t / TPC * CFG.time.minPerCandle), h = Math.floor(m / 60); return ((h + 11) % 12 + 1) + ':' + String(m % 60).padStart(2, '0'); }
