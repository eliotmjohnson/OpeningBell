'use strict';
/* ---- the chart ---- */
const Chart = {
  lo: 0, hi: 1, init: false, frozen: false, flowV: 0, crowdB: 4, crowdS: 4, snap: 0, L: null,
  reset() { this.init = false; this.frozen = false; this.flowV = 0; this.L = null; this.snap = 0; },
  layout(w, h) { const col = w < 480 ? 66 : clamp(w * .11, 84, 128), top = w < 480 ? 40 : 46, axis = 18, volH = clamp(h * .15, 26, 80), plotW = w - col; const n = clamp(Math.floor(plotW / 12.5), 22, CFG.time.candles); return { w, h, col, top, axis, volH, plotW, n, slot: (plotW - 10) / (n === 78 ? 79 : n), y0: top + 6, y1: h - axis - volH - 6 }; },
  y(p) { const L = this.L; return L.y0 + (this.hi - p) / (this.hi - this.lo) * (L.y1 - L.y0); },
  priceAt(y) { const L = this.L; return this.hi - (y - L.y0) / (L.y1 - L.y0) * (this.hi - this.lo); },
  ppu() { const L = this.L; return (L.y1 - L.y0) / (this.hi - this.lo); },
  /** g: {day, s, frac, aim, show:{vol,vwap,volAvg,bands}, hint, now, dt, marks, slow} */
  draw(cv, g) {
    const { c, w, h } = fitCanvas(cv); if (w < 50 || h < 80) return; const L = this.L = this.layout(w, h), day = g.day, s = g.s, t = s.t, tf = Math.max(0, t - 1 + g.frac), now = g.now;
    const price = t > 0 ? lerp(day.px[t - 1], day.px[t], g.frac) : day.px[0], ci = Math.floor(t / TPC), cur = (tf + 1) / TPC, u = s.u(); this.price = price;
    const first = L.n >= 78 ? 0 : clamp(cur - (L.n - 3.6), 0, 78 - L.n + 3.6), X = i => 10 + (i - first + .5) * L.slot, i0 = Math.max(0, Math.floor(first) - 1);
    // vertical range
    let lo = price, hi = price; for (let i = i0; i < ci; i++) { lo = Math.min(lo, day.candles[i].l); hi = Math.max(hi, day.candles[i].h); } const live = makeCandle(day, ci, t); lo = Math.min(lo, live.l); hi = Math.max(hi, live.h);
    for (const l of [day.yHigh, day.yLow]) if (Math.abs(l - price) < 3 * u) { lo = Math.min(lo, l); hi = Math.max(hi, l); }
    const P = s.pos, a = g.aim;
    if (P) { const tg = P.entry + P.dir * P.dist * (P.best >= 2 ? Math.floor(P.best) + 1 : 2); lo = Math.min(lo, P.stop, tg); hi = Math.max(hi, P.stop, tg); }
    if (a) { lo = Math.min(lo, price - 3.4 * u); hi = Math.max(hi, price + 3.4 * u); }
    const mn = 6.5 * day.atr; if (hi - lo < mn) { const m = (hi + lo) / 2; hi = m + mn / 2; lo = m - mn / 2; } const sp = hi - lo; lo = Math.min(lo - sp * .05, price - sp * .3); hi = Math.max(hi + sp * .05, price + sp * .3);
    if (!this.init) { this.lo = lo; this.hi = hi; this.init = true; } else if (!this.frozen) { const k = 1 - Math.pow(.0025, g.dt); this.lo += (lo - this.lo) * k; this.hi += (hi - this.hi) * k; } else { const m = (this.hi - this.lo) * .12; if (price < this.lo + m) this.lo = price - m; if (price > this.hi - m) this.hi = price + m; }
    const Y = p => this.y(p);
    // paper, grid, session shading
    c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = '#e2f1fb'; for (let i = 0; i < 78; i += 12) { const x = X(i) - L.slot / 2; if (x + L.slot * 6 > 0 && x < L.plotW) c.fillRect(Math.max(0, x), L.top, Math.min(L.slot * 6, L.plotW - x), h - L.top - L.axis); }
    const stepOpts = [.1, .2, .25, .5, 1, 2, 2.5, 5, 10, 20], gs = stepOpts.find(q => q * this.ppu() > 38) || 50; for (let p = Math.ceil(this.lo / gs) * gs; p < this.hi; p += gs) { const y = Y(p); c.fillStyle = '#c4dcec'; for (let x = 4; x < L.plotW; x += 12) c.fillRect(x, y - 1, 5, 2); }
    c.save(); c.beginPath(); c.rect(0, L.top - 4, L.plotW, h - L.top + 4); c.clip();
    // volume
    if (g.show.vol) { let mv = 1; for (let i = i0; i <= ci; i++) mv = Math.max(mv, i === ci ? live.v : day.candles[i].v); const vb = h - L.axis, bw = Math.max(3, L.slot * .72);
      for (let i = i0; i <= ci; i++) { const k = i === ci ? live : day.candles[i], H = Math.max(2, k.v / mv * L.volH), up = k.c >= k.o; let av = 0, n = 0; for (let j = Math.max(0, i - 4); j < i; j++) { av += day.candles[j].v; n++; } const surge = n && k.v > av / n * 1.6; rr(c, X(i) - bw / 2, vb - H, bw, H + 3, 3); ink(c, surge ? (up ? PAL.up : PAL.down) : up ? PAL.upSoft : PAL.downSoft, surge ? 2.2 : 1.4); }
      if (g.show.volAvg && ci > 3) { const pts = []; for (let i = Math.max(3, i0); i < ci; i++) { let av = 0; for (let j = Math.max(0, i - 7); j <= i; j++) av += day.candles[j].v; pts.push([X(i), vb - av / Math.min(8, i + 1) / mv * L.volH]); } if (pts.length > 1) line(c, pts, 2.5, INK); }
      text(c, 'VOLUME', 10, vb - L.volH + 2, 9, '#5a6f86', 'left', PAPER); }
    // levels
    const lvl = (p, name, col) => { const y = Y(p); if (y < L.y0 - 4 || y > L.y1 + 4) return; c.strokeStyle = col; c.lineWidth = 2.5; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(0, y); c.lineTo(L.plotW, y); c.stroke(); c.setLineDash([]); return [y, name]; };
    const labels = [lvl(day.yHigh, "YESTERDAY'S HIGH", '#8194ab'), lvl(day.yLow, "YESTERDAY'S LOW", '#8194ab')];
    if (t < 3 * TPC) { let a1 = 1e9, b1 = -1e9; for (let i = 0; i <= t; i++) { a1 = Math.min(a1, day.px[i]); b1 = Math.max(b1, day.px[i]); } rr(c, X(0) - L.slot / 2, Y(b1) - 4, Math.max(8, X(cur - .5) - X(0) + L.slot / 2), Y(a1) - Y(b1) + 8, 6); c.fillStyle = 'rgba(255,200,61,.35)'; c.fill(); }
    else { const x0 = X(0) - L.slot / 2; c.fillStyle = 'rgba(255,200,61,.3)'; c.fillRect(x0, Y(day.orHi), L.slot * 3, Y(day.orLo) - Y(day.orHi)); labels.push(lvl(day.orHi, 'OPENING HIGH', '#d99a12'), lvl(day.orLo, 'OPENING LOW', '#d99a12')); }
    // forming-setup hint: identical for real setups and traps
    if (g.hint) { const e = g.hint.ev, x0 = X(Math.max(i0, Math.floor(e.form / TPC))) - L.slot * .6, x1 = X(ci) + L.slot * .8, from = Math.max(e.form, i0 * TPC); let a1 = 1e9, b1 = -1e9; for (let i = from; i <= t; i++) { a1 = Math.min(a1, day.px[i]); b1 = Math.max(b1, day.px[i]); } c.globalAlpha = g.hint.alpha; c.setLineDash([3, 8]); c.lineDashOffset = calm ? 0 : -now / 60; rr(c, x0, Y(b1) - 14, x1 - x0, Y(a1) - Y(b1) + 28, 16); c.fillStyle = 'rgba(121,205,242,.28)'; c.fill(); c.strokeStyle = '#2f7ea8'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; tag(c, g.hint.name ? SETUPS[e.type].short + '?' : '?', clamp(x0 + 2, 4, L.plotW - 130), clamp(Y(b1) - 27, L.top + 12, h), 12, SKY); c.globalAlpha = 1; }
    // risk and target zones
    const zone = (entry, stop, dir, x0, tight) => { const R = Math.abs(entry - stop), ye = Y(entry), ys = Y(stop), risky = (entry - stop) * dir > 0, y2 = Y(entry + dir * 2 * (P ? P.dist : R)), W = L.plotW - x0;
      const hatch = (ya, yb, bg, col, kind) => { const T = Math.max(L.top, Math.min(ya, yb)), B = Math.min(h - L.axis, Math.max(ya, yb)); if (B - T < 1) return; c.save(); c.beginPath(); c.rect(x0, T, W, B - T); c.clip(); c.globalAlpha = .55; c.fillStyle = bg; c.fillRect(x0, T, W, B - T); c.globalAlpha = .5; c.strokeStyle = c.fillStyle = col; c.lineWidth = 2; if (kind) { c.beginPath(); for (let x = x0 - 400; x < x0 + W; x += 13) { c.moveTo(x, B); c.lineTo(x + (B - T), T); } c.stroke(); } else for (let y = T + 8; y < B; y += 14) for (let x = x0 + 7; x < x0 + W; x += 14) { c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); } c.restore(); };
      hatch(ye, y2, PAL.upSoft, PAL.up, 0); if (risky) hatch(ye, ys, PAL.downSoft, PAL.down, 1); else hatch(ye, ys, '#fff0b8', SUN, 1); return { ye, ys, y2, tight }; };
    let Z = null; if (P) { Z = zone(P.entry, P.stop, P.dir, Math.max(0, X(Math.floor(P.t0 / TPC)) - L.slot / 2)); } else if (a) { Z = zone(price + a.dir * s.cost(), a.stop, a.dir, Math.max(0, X(ci) - L.slot / 2), Math.abs(price - a.stop) < .85 * u); }
    // VWAP
    if (g.show.vwap) { const pts = [], bu = [], bd = []; for (let i = i0; i <= ci; i++) { const q = day.vwap[Math.min(t, (i + 1) * TPC - 1)], x = i === ci ? X(cur - .5) : X(i); pts.push([x, Y(q)]); bu.push([x, Y(q + 3 * day.atr)]); bd.push([x, Y(q - 3 * day.atr)]); } if (g.show.bands && pts.length > 1) { c.setLineDash([2, 7]); line(c, bu, 2, GRAPE); line(c, bd, 2, GRAPE); c.setLineDash([]); } if (pts.length > 1) { line(c, pts, 7, '#fff'); line(c, pts, 3.5, GRAPE); const e = pts[pts.length - 1]; this.vwapLabel = [e[0], e[1]]; } } else this.vwapLabel = null;
    // candles: up is hollow, down is solid, so colour never carries the meaning alone
    const bw = clamp(L.slot * .66, 4, 20), lw = L.slot > 9 ? 2.4 : 1.7;
    for (let i = i0; i <= ci; i++) { const k = i === ci ? Object.assign({}, live, { c: price }) : day.candles[i], x = X(i), up = k.c >= k.o, col = up ? PAL.up : PAL.down; let sq = 1; if (i === ci && !calm) { const f = (tf % TPC) / TPC; sq = 1 + .25 * Math.max(0, .2 - f) * 5; } line(c, [[x, Y(Math.max(k.h, k.c))], [x, Y(Math.min(k.l, k.c))]], lw + .6); const yt = Y(Math.max(k.o, k.c)), yb = Y(Math.min(k.o, k.c)), W = bw * sq; rr(c, x - W / 2, yt - .5, W, Math.max(3, yb - yt + 1), 3); ink(c, up ? '#fff' : col, lw); if (up) { c.save(); rr(c, x - W / 2 + lw, yt + lw - .5, Math.max(1, W - lw * 2), Math.max(1, yb - yt + 1 - lw * 2), 2); c.fillStyle = PAL.up; c.globalAlpha = .5; c.fill(); c.restore(); } }
    // finished trades
    for (const tr of s.trades.concat(P ? [{ fills: P.fills, dir: P.dir }] : [])) for (const f of tr.fills) { const x = X(f.t / TPC - .5), y = Y(f.p); if (x < -10) continue; mark(c, x, y, f.k, tr.dir, 7); }
    let lastY = -99; labels.filter(Boolean).sort((p, q) => p[0] - q[0]).forEach(l => { if (l[0] - lastY < 13) return; lastY = l[0]; text(c, l[1], 10, l[0] - 8, 9.5, '#51637b', 'left', PAPER); });
    if (this.vwapLabel) text(c, 'VWAP', Math.min(this.vwapLabel[0] + 6, L.plotW - 40), this.vwapLabel[1] + 11, 10.5, GRAPE, 'left', PAPER);
    // clock axis
    c.fillStyle = CREAM; c.fillRect(0, h - L.axis, w, L.axis); line(c, [[0, h - L.axis], [L.plotW, h - L.axis]], 2.5); for (let i = 6; i < 78; i += L.slot > 11 ? 6 : 12) { const x = X(i) - L.slot / 2; if (x > 18 && x < L.plotW - 22) text(c, clock(i * TPC), x, h - L.axis / 2 + 1, 10, INK, 'center'); }
    c.restore();
    // characters column
    const cx = L.plotW, yp = Y(price); c.fillStyle = '#d3ecf8'; c.fillRect(cx, 0, L.col, h); c.fillStyle = PAL.upSoft; c.globalAlpha = .6; c.fillRect(cx, yp, L.col, h - yp); c.fillStyle = PAL.downSoft; c.fillRect(cx, 0, L.col, yp); c.globalAlpha = 1; line(c, [[cx, 0], [cx, h]], 3);
    this.flowV += (day.flow[t] - this.flowV) * (1 - Math.pow(.02, g.dt)); const fv = this.flowV, mx = cx + L.col / 2, cs = clamp(L.col * .6, 40, 70), wh = day.whale[t];
    const room = [yp - L.top - cs * .95 - 12, h - yp - cs * .95 - 12], per = Math.floor((L.col - 6) / 15), nb = Math.round(clamp(6 + fv * 9, 1, 14)), ns = Math.round(clamp(6 - fv * 9, 1, 14));
    const crowd = (n, side) => { const rows = Math.max(0, Math.floor(room[side > 0 ? 1 : 0] / 15)); n = Math.min(n, rows * per); for (let i = 0; i < n; i++) { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), x = mx + (i % per - (inRow - 1) / 2) * 15, y = side > 0 ? yp + 12 + cs * .95 + 14 + r * 15 : yp - 12 - cs * .95 - r * 15; drawFan(c, x, y, 15, side > 0, now, i); } };
    if (wh) { const side = wh > 0 ? 1 : -1, fk = Math.abs(wh) === 2, W = L.col * .74; drawWhale(c, mx - L.col * .07, side > 0 ? Math.min(h - 6, yp + cs + W * 1.05) : Math.max(L.top + W * .8, yp - cs - 8), W, side, fk, now); if (side > 0) crowd(ns, -1); else crowd(nb, 1); } else { crowd(nb, 1); crowd(ns, -1); }
    const sh = calm ? 0 : Math.sin(now / 90) * 1.5 * Math.abs(fv); drawBull(c, mx, yp + 12 + cs * .95 + sh, cs, clamp(.5 + fv, 0, 1), now); drawBear(c, mx, yp - 12 + sh, cs, clamp(.5 - fv, 0, 1), now);
    // lines and labels that must never be hidden
    const hline = (y, col, lw2, dash) => { if (!dash) line(c, [[0, y], [L.plotW + 2, y]], lw2 + 3, '#fff'); if (dash) c.setLineDash(dash); line(c, [[0, y], [L.plotW + 2, y]], lw2, col); c.setLineDash([]); };
    hline(yp, INK, 2, [4, 4]);
    if (Z) { this.snap *= Math.pow(.003, g.dt); const j = Z.tight && !calm ? Math.sin(now / 22) * 2.2 : 0, kick = calm ? 0 : Math.sin(this.snap * 14) * this.snap * 9, sz = w < 480 ? 11 : 13; const yS = clamp(Z.ys + j + kick, L.top, h - L.axis), y2 = clamp(Z.y2, L.top + 10, h - L.axis - 10);
      hline(clamp(Z.y2, L.top, h - L.axis), PAL.up, 2.5, [2, 8]); hline(Z.ye, INK, 2, [8, 6]); hline(yS, PAL.down, 4);
      const pr = P ? P.risk : a.risk, sr = P ? P.dir * (P.stop - P.entry) / P.dist : -1, sg = Math.sign(Z.ys - Z.ye) || 1; tag(c, P ? (sr >= -.02 ? 'STOP: locked ' + rTxt(sr) : 'STOP ' + (sr * 1).toFixed(1) + 'R') : 'STOP -' + money(pr), 10, clamp(yS + sg * 15, L.top + 10, h - L.axis - 10), sz, PAL.down); tag(c, '2R ' + signed(pr * 2) + (Math.abs(y2 - Z.y2) > 1 ? (Z.y2 < y2 ? ' ▲' : ' ▼') : ''), 10, clamp(y2 - Math.sign(Z.ye - Z.y2) * -15, L.top + 12, h - L.axis - 12), sz, PAL.up);
      if (a) { const k = clamp(a.shares * price / (s.cash * 2.2), .1, 1), bx = Math.min(L.plotW - 20, X(ci) + L.slot + 24), n = Math.max(1, Math.round(k * 8)), side = a.dir; for (let i = 0; i < n; i++) { oval(c, bx, Z.ye - side * (9 + i * 6), 17, 6, SUN, 2.2); } text(c, a.shares.toLocaleString('en-US') + ' sh', bx, Z.ye - side * (9 + n * 6 + 12), 11, INK, 'center', '#fff'); } }
    const ps = price.toFixed(2); tag(c, ps, cx - 3 + L.col / 2 + 3, yp, w < 480 ? 12.5 : 15, SUN, 'center');
    // candle timer (rank tool)
    if (g.show.timer) { const f = (tf % TPC) / TPC, x = cx - 14, y = h - L.axis - L.volH - 2; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 8, -Math.PI / 2, -Math.PI / 2 + f * TAU); c.closePath(); c.fillStyle = SUN; c.fill(); c.beginPath(); c.arc(x, y, 8, 0, TAU); ink(c, null, 2); }
    if (g.spot) drawSpot(c, L, day, t, g.spot, X, Y, price, Z, now);
    if (g.slow) { c.strokeStyle = SUN; c.lineWidth = 5; c.strokeRect(2.5, 2.5, w - 5, h - 5); }
  }
};
function mark(c, x, y, k, dir, r) { if (k === 'in') { const s = dir; poly(c, [[x, y - s * r * .2], [x - r, y + s * r * 1.6], [x + r, y + s * r * 1.6]], dir > 0 ? PAL.up : PAL.down, 2.2); } else if (k === 'half') { oval(c, x, y, r * .75, r * .75, SUN, 2.2); } else { oval(c, x, y, r * 1.05, r * 1.05, '#fff', 2.2); line(c, [[x - r * .45, y - r * .45], [x + r * .45, y + r * .45]], 2.6); line(c, [[x + r * .45, y - r * .45], [x - r * .45, y + r * .45]], 2.6); } }
/** Whole day in one picture for the recap. */
function drawDayChart(cv, s, notes) { const { c, w, h } = fitCanvas(cv), day = s.day, N = Math.ceil(day.end / TPC), sl = (w - 28) / N, X = i => 14 + (i + .5) * sl; let lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { lo = Math.min(lo, day.candles[i].l); hi = Math.max(hi, day.candles[i].h); } const pad = 26, Y = p => pad + (hi - p) / (hi - lo) * (h - pad * 2 - 6); c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  for (let i = 0; i < N; i++) { const k = day.candles[i], up = k.c >= k.o, x = X(i); c.globalAlpha = i * TPC > s.t ? .35 : 1; line(c, [[x, Y(k.h)], [x, Y(k.l)]], 1.3); const yt = Y(Math.max(k.o, k.c)), H = Math.max(1.5, Y(Math.min(k.o, k.c)) - yt), W = Math.max(2.4, sl * .68); c.fillStyle = up ? PAL.upSoft : PAL.down; c.fillRect(x - W / 2, yt, W, H); c.strokeStyle = INK; c.lineWidth = sl > 6 ? 1.3 : .8; c.strokeRect(x - W / 2, yt, W, H); } c.globalAlpha = 1;
  for (const tr of s.trades) { line(c, [[X(tr.t0 / TPC - .5), Y(tr.entry)], [X(tr.t1 / TPC - .5), Y(tr.exit)]], 2.6, tr.pnl >= 0 ? PAL.up : PAL.down); for (const f of tr.fills) mark(c, X(f.t / TPC - .5), Y(f.p), f.k, tr.dir, 5.5); }
  let used = []; for (const n of notes) if (n && n.t != null) { const i = Math.min(N - 1, Math.floor(n.t / TPC)); let x = clamp(X(i), 13, w - 13), y = clamp(Y(day.candles[i].h) - 17, 12, h - 14); while (used.some(p => Math.abs(p[0] - x) < 21 && Math.abs(p[1] - y) < 21)) y += y > h / 2 ? -22 : 22; used.push([x, y]); oval(c, x, y, 10, 10, n.col, 2.2); text(c, n.ch, x, y + 1, 12, INK, 'center'); }
  [[0, 'left', 16], [Math.floor(N / 2), 'center', w / 2], [N, 'right', w - 16]].forEach(a => text(c, clock(a[0] * TPC), a[2], h - 8, 10, INK, a[1])); }
