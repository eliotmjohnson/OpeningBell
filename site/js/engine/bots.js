'use strict';
/* ==================================================================
   CHART READER AND AUTOMATED PLAYERS
   These see only closed candles, volume, VWAP, levels, news and the crowd:
   exactly what is on the player's screen. They never look at day.events.
   ================================================================== */
function makeView(day, i) { return { i, c: day.candles, vw: k => day.vwap[(k + 1) * TPC - 1], flow: day.flow[(i + 1) * TPC - 1], news: day.stock.news, orHi: day.orHi, orLo: day.orLo, yHigh: day.yHigh, yLow: day.yLow, u: visibleU(day, i * TPC) }; }
function detect(v) {
  const { i, c, u } = v; if (i < 3) return null; const k = c[i], out = []; const avgV = (a, b) => { let s = 0, n = 0; for (let j = Math.max(0, a); j <= b; j++) { s += c[j].v; n++; } return n ? s / n : 1; };
  const hi = (a, b) => { let m = -1e9; for (let j = Math.max(0, a); j <= b; j++) m = Math.max(m, c[j].h); return m; }, lo = (a, b) => { let m = 1e9; for (let j = Math.max(0, a); j <= b; j++) m = Math.min(m, c[j].l); return m; };
  const add = (type, d, tells, stop) => { tells = tells.map(x => x ? 1 : 0); out.push({ type, d, tells, score: tells[0] + tells[1] + tells[2], stop }); };
  for (const d of [1, -1]) {
    const fl = v.flow * d > .3, wick = d > 0 ? Math.min(k.o, k.c) - k.l : k.h - Math.max(k.o, k.c), pc = c[i - 1], ext = d > 0 ? lo(i - 2, i) : hi(i - 2, i);
    if (i <= 12) { const L = d > 0 ? v.orHi : v.orLo; let inside = true; for (let j = 3; j < i; j++) if ((c[j].c - L) * d > .1 * u) inside = false; if (inside && (k.c - L) * d > .15 * u) add('orb', d, [k.v > 1.45 * avgV(Math.max(3, i - 3), i - 1), v.news === d, fl], L - d * u); }
    for (let len = 2; len <= 5; len++) { const a = i - len; if (a < 2) break; const top = d > 0 ? hi(a - 1, a) : -lo(a - 1, a), topP = top * d, base = d > 0 ? lo(a - 3, a) : hi(a - 3, a), mv = (topP - base) * d; const pull = d > 0 ? lo(a + 1, i - 1) : hi(a + 1, i - 1), dep = (topP - pull) * d;
      if (mv > 2.5 * u && dep < mv * .55 && dep > mv * .12 && (k.c - topP) * d > -.05 * u && (pc.c - topP) * d < 0) { add('flag', d, [avgV(a + 1, i - 1) < .62 * avgV(a - 1, a), k.v > 1.55 * avgV(a + 1, i - 1), fl], pull); break; } }
    const vw = v.vw(i); if (i > 6) { const away = d > 0 ? hi(i - 5, i - 1) - vw : vw - lo(i - 5, i - 1), near = d > 0 ? k.l - vw : vw - k.h; if (away > 1.5 * u && near < .3 * u && near > -.9 * u && (k.c - vw) * d > 0 && (k.c - vw) * d < .9 * u) add('vwap', d, [wick > .4 * u && (k.c - k.o) * d > -.1 * u, (vw - v.vw(Math.max(0, i - 11))) * d > .25 * u, fl], vw - d * .9 * u); }
    const L = [v.yHigh, v.yLow, v.orHi, v.orLo]; if (i > 8) L.push(d > 0 ? lo(i - 18, i - 4) : hi(i - 18, i - 4));
    for (const l of L) { const touch = d > 0 ? k.l - l : l - k.h, was = (c[Math.max(0, i - 3)].o - l) * d;
      if (i > 4 && was > .8 * u && touch < .3 * u && touch > -.8 * u && (k.c - l) * d > 0 && (k.c - l) * d < u && (pc.c - l) * d > 0) { const r1 = c[i - 1].h - c[i - 1].l, r3 = c[i - 3].h - c[i - 3].l; add('sr', d, [r1 < r3 * .75, wick > .4 * u, fl], l - d * .9 * u); break; } }
    for (const l of L) { const b1 = (pc.c - l) * d < -.2 * u, b0 = (c[i - 3].c - l) * d > 0 || (c[Math.max(0, i - 4)].c - l) * d > 0; if (b1 && b0 && (k.c - l) * d > .1 * u) { add('fbo', d, [avgV(i - 2, i - 1) < 1.05 * avgV(i - 6, i - 3), Math.abs(k.c - k.o) > .7 * u, fl], ext); break; } }
    if (i > 5) { const run = (c[i - 5].o - (d > 0 ? lo(i - 2, i) : -hi(i - 2, i) * -1)) * d, far = (v.vw(i) - pc.c) * d; if (run > 3 * u && far > 1.8 * u && (k.c - k.o) * d > .3 * u) { const pw = d > 0 ? Math.min(pc.o, pc.c) - pc.l : pc.h - Math.max(pc.o, pc.c); add('exh', d, [pc.v > 1.75 * avgV(i - 4, i - 2), pw > .35 * u && Math.abs(pc.c - pc.o) < .6 * u, fl], ext); } }
  }
  return out.sort((a, b) => b.score - a.score)[0] || null;
}
const BOTS = {
  random:      { pct: .01 }, gambler: { pct: .02 }, novice: { pct: .01 }, disciplined: { pct: .01 }
};
/** Plays a whole day. Orders go in 7 ticks (about 0.7 s) after a candle closes, like a quick human. */
function runBot(day, kind, seed, equity = CFG.acct.start) {
  const s = new Session(day, equity), r = makeRng('bot:' + kind + seed), B = BOTS[kind]; let plan = null;
  while (!s.over) {
    s.step(); const p = s.pos;
    if (p) {
      const m = p.dir * (s.price - p.entry) / p.dist;
      if (kind === 'random' || kind === 'novice') { if (m >= 2) s.exit(); }
      else if (kind === 'disciplined') { if (m >= 2 && !p.half) { s.sellHalf(); s.moveStop(p.entry + p.dir * p.dist * .8); } else if (p.half) { const tr = s.price - p.dir * p.dist * 1.2; if ((tr - p.stop) * p.dir > p.dist * .15) s.moveStop(tr); } }
      else { if (m >= 1) s.exit(); else if (m < -.8 && !p.widened && r.chance(.75)) s.moveStop(p.entry - p.dir * p.dist * 1.9); }
      continue;
    }
    if (s.locked || s.over) continue; const ph = s.t % TPC, i = Math.floor(s.t / TPC) - 1; if (ph !== 7 || i < 3 || i > 72) continue; const u = s.u();
    if (kind === 'random') { if (r.chance(.09)) { const d = r.chance(.5) ? 1 : -1; s.enter(d, s.price - d * 1.4 * u, B.pct); } }
    else if (kind === 'gambler') { const mv = s.price - day.candles[Math.max(0, i - 2)].o; if (Math.abs(mv) > 2.4 * u) { const d = mv > 0 ? 1 : -1; s.enter(d, s.price - d * 1.2 * u, B.pct); } }
    else { const v = detect(makeView(day, i)); if (!v) continue; if (kind === 'disciplined' && v.score < 3) continue; const dist = clamp((s.price - v.stop) * v.d, 1.05 * u, 2 * u); s.enter(v.d, s.price - v.d * dist, B.pct); }
  }
  return s;
}
