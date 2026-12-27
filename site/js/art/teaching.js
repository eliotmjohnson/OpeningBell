'use strict';
/* ---- teaching art: spotlights on the live chart and tiny looping demos ---- */
function drawSpot(c, L, day, t, sp, X, Y, price, Z, now) {
  let b = null; const half = L.slot / 2, bot = L.h - L.axis;
  if (sp.range) { const a = sp.range[0], z = Math.min(sp.range[1] - 1, t); let lo = 1e9, hi = -1e9; for (let i = Math.max(0, a - 1); i <= z; i++) { lo = Math.min(lo, day.px[i]); hi = Math.max(hi, day.px[i]); } b = [X(Math.floor(a / TPC)) - half - 3, Y(hi) - 10, X(Math.floor(z / TPC)) + half + 3, Y(lo) + 10]; }
  if (sp.vol) b = [X(sp.vol[0]) - half - 2, bot - L.volH - 8, X(sp.vol[1]) + half + 2, bot];
  if (sp.or) b = [X(0) - half - 3, Y(day.orHi) - 7, X(2) + half + 3, Y(day.orLo) + 7];
  if (sp.level) b = [2, Y(sp.level) - 16, L.plotW - 2, Y(sp.level) + 16];
  if (sp.vwap) { const ys = []; for (let i = 0; i <= t; i += 5) ys.push(Y(day.vwap[i])); b = [2, Math.min(...ys) - 12, X(t / TPC) + 44, Math.max(...ys) + 20]; }
  if (sp.price) b = [L.plotW - 6, Y(price) - 19, L.w - 1, Y(price) + 19];
  if (sp.crowd) b = [L.plotW + 2, L.top, L.w - 2, bot];
  if (Z && (sp.stop || sp.target)) { const y = sp.stop ? Z.ys : Z.y2; b = [2, Math.min(y, Z.ye), L.plotW - 2, Math.max(y, Z.ye)]; b[y > Z.ye ? 3 : 1] += y > Z.ye ? 26 : -26; }
  if (!b && !sp.demo) return;
  if (b) { b[0] = clamp(b[0], 2, L.w - 20); b[1] = clamp(b[1], 2, L.h - 24); b[2] = clamp(b[2], b[0] + 16, L.w - 2); b[3] = clamp(b[3], b[1] + 16, L.h - 2); }
  c.beginPath(); c.rect(0, 0, L.w, L.h); if (b) c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.fillStyle = 'rgba(31,26,56,.5)'; c.fill('evenodd');
  if (b) { const g = calm ? 0 : 2 + Math.sin(now / 170) * 2; rr(c, b[0] - g, b[1] - g, b[2] - b[0] + g * 2, b[3] - b[1] + g * 2, 10); c.lineWidth = 5; c.strokeStyle = SUN; c.stroke(); }
  if (sp.demo) { const w = Math.min(L.w - 24, 360), h = Math.min(L.h - 56, 210); drawDemo(c, sp.demo, (L.w - w) / 2, L.top + (L.h - L.top - h) / 2, w, h, now); }
}
function drawDemo(c, id, x, y, w, h, now) {
  if (run && run.coach) now -= run.coach.at; now = Math.max(0, now);
  c.save(); c.translate(x, y); rr(c, 0, 0, w, h, 22); ink(c, CREAM, 4); const p = calm ? 1 : Math.min(1, (now % 4200) / 3000), pt = (P, q) => { const f = q * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)); return [lerp(P[i][0], P[i + 1][0], f - i), lerp(P[i][1], P[i + 1][1], f - i)]; };
  const path = (P, q, col) => { const out = []; for (let i = 0; i <= 60 * q; i++) out.push(pt(P, i / 60)); if (out.length > 1) line(c, out, 5, col); return pt(P, q); };
  if (id === 'trade' || id === 'short') {
    const s = id === 'short', P = [[.08, .5], [.2, .62], [.3, .74], [.45, .55], [.55, .62], [.72, .3], [.82, .24], [.93, .36]].map(q => [q[0] * w, (s ? 1 - q[1] : q[1]) * h]), e = path(P, p, INK), a = P[2], b = P[6]; oval(c, e[0], e[1], 7, 7, SUN, 3);
    if (p > 2 / 7) { oval(c, a[0], a[1], 8, 8, s ? PAL.down : PAL.up, 3); tag(c, s ? 'SELL $100' : 'BUY $100', a[0], a[1] + (s ? -22 : 22), 13, s ? PAL.down : PAL.up, 'center'); }
    if (p > 6 / 7) { oval(c, b[0], b[1], 8, 8, SUN, 3); tag(c, s ? 'BUY BACK $90' : 'SELL $110', Math.min(b[0], w - 68), b[1] + (s ? 22 : -22), 13, SUN, 'center'); text(c, '+$10', w * (s ? .3 : .28), h * (s ? .84 : .2), 26, INK, 'center'); }
  } else if (id === 'risk') {
    [['Close stop', .3, 7], ['Far stop', .62, 3]].forEach(([n, d, k], i) => { const cx = w * (i ? .74 : .26), top = h * .22; text(c, n, cx, h * .11, 14, INK, 'center'); line(c, [[cx - 52, top], [cx - 2, top]], 3); line(c, [[cx - 52, top + h * d], [cx - 2, top + h * d]], 4, PAL.down); line(c, [[cx - 27, top + 5], [cx - 27, top + h * d - 5]], 3, PAL.down); for (let j = 0; j < k; j++) oval(c, cx + 32, h * .84 - j * 9, 22, 8, SUN, 2.5); }); line(c, [[w / 2, 16], [w / 2, h - 16]], 2, '#d9c48d');
    text(c, 'same loss', w / 2, h - 12, 12, INK, 'center', CREAM);
  } else {
    const up = id === 'up', col = up ? PAL.up : PAL.down, V = up ? [.66, .84, .6, .4, .16, .3] : [.34, .16, .4, .6, .84, .7], P = V.map((v, i) => [w * (.07 + i * .075), v * h]), e = path(P, p, INK), cx = w * .64, o = P[0][1], now2 = e[1]; oval(c, e[0], e[1], 7, 7, SUN, 3); let lo = o, hi = o; for (let i = 0; i <= 60 * p; i++) { const q = pt(P, i / 60)[1]; lo = Math.max(lo, q); hi = Math.min(hi, q); }
    c.setLineDash([4, 6]); line(c, [[e[0], e[1]], [cx, e[1]]], 2, '#8194ab'); c.setLineDash([]); line(c, [[cx, hi], [cx, lo]], 4); const T = Math.min(o, now2), H = Math.max(5, Math.abs(o - now2)), rising = now2 <= o; rr(c, cx - 21, T, 42, H, 6); ink(c, rising ? '#fff' : PAL.down, 4); if (rising) { rr(c, cx - 16, T + 5, 32, Math.max(1, H - 10), 3); c.fillStyle = PAL.upSoft; c.fill(); }
    text(c, 'start', cx + 30, o, 13); if (p > .97) { text(c, 'end', cx + 30, now2, 13); text(c, up ? 'highest' : 'highest', cx + 12, h * .09, 12); text(c, 'lowest', cx + 12, h * .92, 12); text(c, up ? '▲' : '▼', w * .93, h * .5, 24, col, 'center'); }
  }
  c.restore();
}
