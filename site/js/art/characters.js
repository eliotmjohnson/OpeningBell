'use strict';
/* ---- characters. Each is drawn around (0,0) = feet centre, about 100 units tall ---- */
function eyes(c, x, y, gap, r, look = 0, lid = 0, lw = 2.5) { for (const s of [-1, 1]) { oval(c, x + s * gap, y, r, r * 1.12, '#fff', lw); oval(c, x + s * gap + look * r * .4, y + r * .1, r * .42, r * .5, INK, 0); if (lid > 0) { c.save(); c.beginPath(); c.ellipse(x + s * gap, y, r + 1, r * 1.12 + 1, 0, 0, TAU); c.clip(); c.fillStyle = INK; c.globalAlpha = 1; c.fillRect(x + s * gap - r - 2, y - r * 1.3, r * 2 + 4, r * 2.3 * lid); c.restore(); } } }
function at(c, x, y, s, fn, sx = 1, sy = 1) { c.save(); c.translate(x, y); c.scale(s / 100 * sx, s / 100 * sy); fn(); c.restore(); }
function drawBull(c, x, y, s, push, t) { const k = calm ? 0 : Math.sin(t / 110) * push * .05; at(c, x, y, s, () => {
  line(c, [[-16, -12], [-18, 0]], 11); line(c, [[16, -12], [18, 0]], 11);
  line(c, [[-28, -42], [-38, -92 + push * 6]], 15); line(c, [[28, -42], [38, -92 + push * 6]], 15); line(c, [[-28, -42], [-38, -92 + push * 6]], 8, PAL.up); line(c, [[28, -42], [38, -92 + push * 6]], 8, PAL.up);
  oval(c, 0, -34, 34, 30, PAL.up, 5); poly(c, [[-22, -56], [-42, -64], [-40, -84], [-30, -72], [-14, -66]], CREAM, 4); poly(c, [[22, -56], [42, -64], [40, -84], [30, -72], [14, -66]], CREAM, 4);
  eyes(c, 0, -48, 11, 8, 0, push > .5 ? .25 : 0, 3); oval(c, 0, -27, 20, 13, '#ffd9b8', 4); oval(c, -7, -28, 2.6, 3.4, INK, 0); oval(c, 7, -28, 2.6, 3.4, INK, 0); curve(c, -8, -19, 0, push > .4 ? -24 : -14, 8, -19, 3); }, 1 + k, 1 - k); }
function drawBear(c, x, y, s, push, t) { const k = calm ? 0 : Math.sin(t / 120 + 1) * push * .05; at(c, x, y, s, () => {
  line(c, [[-14, -78], [-16, -96]], 11); line(c, [[14, -78], [16, -96]], 11);
  line(c, [[-28, -48], [-36, -4 - push * 5]], 16); line(c, [[28, -48], [36, -4 - push * 5]], 16); line(c, [[-28, -48], [-36, -4 - push * 5]], 9, PAL.down); line(c, [[28, -48], [36, -4 - push * 5]], 9, PAL.down);
  oval(c, -25, -74, 11, 11, PAL.down, 5); oval(c, 25, -74, 11, 11, PAL.down, 5); oval(c, 0, -52, 34, 31, PAL.down, 5); eyes(c, 0, -60, 12, 8, 0, push > .5 ? .25 : 0, 3); line(c, [[-22, -73], [-6, -67]], 4); line(c, [[22, -73], [6, -67]], 4);
  oval(c, 0, -41, 15, 11, '#ffe3cf', 4); oval(c, 0, -46, 6, 4, INK, 0); curve(c, -6, -36, 0, -32, 6, -36, 3); }, 1 + k, 1 - k); }
function drawFan(c, x, y, s, buyer, t, i) { const b = calm ? 0 : Math.abs(Math.sin(t / 150 + i * 1.7)) * 9; at(c, x, y, s, () => { c.translate(0, buyer ? -b : b); const col = buyer ? PAL.up : PAL.down; if (buyer) { line(c, [[-30, -45], [-42, -88]], 11); line(c, [[30, -45], [42, -88]], 11); } else { line(c, [[-32, -40], [-46, -6]], 11); line(c, [[32, -40], [46, -6]], 11); } rr(c, -32, -78, 64, 74, 30); ink(c, col, 9); oval(c, -11, -50, 6, 8, INK, 0); oval(c, 11, -50, 6, 8, INK, 0); buyer ? curve(c, -10, -28, 0, -16, 10, -28, 6) : curve(c, -10, -22, 0, -33, 10, -22, 6); }); }
function drawWhale(c, x, y, s, side, fake, t) { at(c, x, y, s, () => { const tap = fake && !calm ? Math.sin(t / 60) * 3 : 0, look = fake ? Math.sin(t / 260) * 1.5 : 0; if (fake) c.globalAlpha = .72 + .18 * Math.sin(t / 90);
  poly(c, [[44, -40], [66, -62], [60, -36], [72, -18]], '#5c7fae', 4); oval(c, 0, -36, 50, 36, '#6f95c7', 5); oval(c, -4, -20, 38, 18, '#dbe9f7', 0); c.beginPath(); c.ellipse(0, -36, 50, 36, 0, 0, TAU); ink(c, null, 5); eyes(c, -14, -42, 13, 7, look, 0, 3); curve(c, -28, -24, -14, fake ? -30 : -16, 2, -24, 3.5);
  rr(c, -34, -92, 40, 22, 3); ink(c, INK, 3); line(c, [[-44, -70], [16, -70]], 6); line(c, [[-14, 0], [-16 + tap, 6]], 7); line(c, [[14, 0], [16 - tap, 6]], 7);
  if (!fake) { oval(c, 28, -14, 14, 15, SUN, 4); text(c, '$', 28, -13, 17, INK, 'center'); } }); }
function drawHat(c, hat) { // sits on a head whose top is at y = 0
  if (hat === 'cap') { c.beginPath(); c.arc(0, 4, 25, Math.PI, 0); c.closePath(); ink(c, PAL.down, 4); line(c, [[8, 4], [42, 5]], 8); }
  if (hat === 'visor') { rr(c, -27, -4, 54, 9, 4); ink(c, '#46c46b', 4); c.beginPath(); c.ellipse(6, 6, 34, 8, 0, 0, Math.PI); ink(c, '#8be39e', 4); }
  if (hat === 'phones') { c.beginPath(); c.arc(0, 18, 30, Math.PI * 1.02, -.02 * Math.PI); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); rr(c, -37, 14, 13, 22, 6); ink(c, SUN, 4); rr(c, 24, 14, 13, 22, 6); ink(c, SUN, 4); }
  if (hat === 'top') { rr(c, -20, -38, 40, 42, 3); ink(c, INK, 3); c.fillStyle = PAL.down; c.fillRect(-19, -8, 38, 8); line(c, [[-34, 4], [34, 4]], 8); }
  if (hat === 'crown') poly(c, [[-25, 6], [-29, -24], [-13, -10], [0, -32], [13, -10], [29, -24], [25, 6]], SUN, 4);
}
const HATS = [['none', 'No hat', 0], ['cap', 'Dad cap', 0], ['visor', 'Dealer visor', 1], ['phones', 'Big headphones', 2], ['top', 'Top hat', 3], ['crown', 'Crown', 4]];
/** mood: open profit in R. Below zero sweats, above one gets smug, above three needs sunglasses. */
function drawTrader(c, x, y, s, mood, t, hat, bump = 0) { const b = calm ? 0 : Math.sin(t / (mood < -.4 ? 70 : 330)) * (mood < -.4 ? 1.6 : 1.8), q = calm ? 0 : bump * .12; at(c, x, y, s, () => { c.translate(mood < -.4 ? b : 0, mood < -.4 ? 0 : b);
  rr(c, -34, -44, 68, 60, 24); ink(c, '#3b7de0', 4.5); curve(c, -14, -42, 0, -28, 14, -42, 4); line(c, [[-6, -34], [-7, -20]], 2.5); line(c, [[6, -34], [7, -20]], 2.5);
  oval(c, 0, -68, 29, 28, '#ffcf9e', 4.5); oval(c, -29, -66, 6, 7, '#ffcf9e', 4); oval(c, 29, -66, 6, 7, '#ffcf9e', 4);
  c.beginPath(); c.moveTo(-29, -74); c.quadraticCurveTo(-26, -101, 0, -99); c.quadraticCurveTo(27, -101, 29, -74); c.quadraticCurveTo(16, -86, 8, -80); c.quadraticCurveTo(-4, -90, -12, -79); c.quadraticCurveTo(-22, -84, -29, -74); c.closePath(); ink(c, '#7a3f2a', 4);
  if (mood >= 3) { rr(c, -23, -74, 21, 13, 5); ink(c, INK, 2); rr(c, 2, -74, 21, 13, 5); ink(c, INK, 2); line(c, [[-3, -70], [3, -70]], 4); line(c, [[-18, -71], [-13, -66]], 2.5, '#fff'); line(c, [[7, -71], [12, -66]], 2.5, '#fff'); }
  else eyes(c, 0, -67, 11, mood < -.6 ? 8.5 : 7, mood < -.6 ? Math.sin(t / 130) : .5, mood >= 1.4 ? .42 : 0, 3);
  if (mood < -.4) { c.beginPath(); c.moveTo(-10, -49); for (let i = 0; i < 5; i++) c.lineTo(-10 + i * 5, -49 + (i % 2 ? -3.5 : 2)); ink(c, null, 3.5); const dy = calm ? 0 : (t / 14) % 22; oval(c, 34, -84 + dy, 4, 6, SKY, 2.5); oval(c, -35, -76 + (dy + 9) % 22, 3.4, 5, SKY, 2.5); line(c, [[-19, -80], [-8, -84]], 3.5); line(c, [[19, -80], [8, -84]], 3.5); }
  else if (mood >= 1.4) { curve(c, -7, -50, 4, -42, 13, -54, 4); line(c, [[5, -80], [18, -84]], 3.5); } else if (mood > .35) { c.beginPath(); c.arc(0, -53, 9, 0, Math.PI); c.closePath(); ink(c, '#a8323a', 3.5); } else curve(c, -7, -50, 0, -46, 7, -50, 3.5);
  c.save(); c.translate(0, -96); drawHat(c, hat); c.restore(); }, 1 + q, 1 - q); }
function drawMentor(c, x, y, s, t, talk) { const n = calm ? 0 : Math.sin(t / 700) * 1.5, m = talk && !calm ? Math.abs(Math.sin(t / 85)) * 6 : 0; at(c, x, y, s, () => {
  oval(c, 12, -26, 40, 32, '#b5793f', 5); poly(c, [[2, -50], [22, -50], [31, -32], [20, -15], [2, -15], [-8, -32]], '#d49a58', 3.5); line(c, [[31, -32], [48, -36]], 3); line(c, [[22, -50], [28, -56]], 3); line(c, [[2, -15], [-4, -4]], 3);
  oval(c, -14, -2, 12, 7, '#8cc26a', 4); oval(c, 36, -2, 12, 7, '#8cc26a', 4); c.save(); c.translate(0, n); line(c, [[-18, -30], [-30, -56]], 24); line(c, [[-18, -30], [-30, -56]], 16, '#8cc26a'); oval(c, -36, -70, 24, 20, '#8cc26a', 4.5);
  for (const X of [-46, -27]) { oval(c, X, -74, 9.5, 9.5, '#fff', 3.5); oval(c, X - 1, -72, 3, 3.6, INK, 0); c.beginPath(); c.arc(X, -74, 9.5, Math.PI * 1.03, -.03 * Math.PI); c.closePath(); c.fillStyle = '#6da34e'; c.fill(); line(c, [[X - 9, -74], [X + 9, -74]], 3); } line(c, [[-37, -74], [-36, -74]], 3);
  if (m > 1) oval(c, -40, -57, 7, m * .8, '#a8323a', 3); else curve(c, -48, -58, -40, -55, -32, -59, 3.5); rr(c, -56, -94, 40, 10, 4); ink(c, '#46c46b', 4); c.restore(); }); }
function drawRival(c, x, y, s, t, happy) { at(c, x, y, s, () => { rr(c, -32, -40, 64, 50, 20); ink(c, '#8a2f6b', 4.5); poly(c, [[-9, -38], [9, -38], [4, -10], [-4, -10]], SUN, 3); poly(c, [[-20, -90], [-14, -112], [-4, -98], [4, -116], [12, -97], [24, -106], [20, -86]], '#e23d3d', 4); oval(c, 0, -68, 28, 27, '#fff3e0', 4.5); rr(c, -24, -78, 22, 13, 5); ink(c, INK, 2); rr(c, 2, -78, 22, 13, 5); ink(c, INK, 2); line(c, [[-3, -74], [3, -74]], 4); poly(c, [[-9, -60], [9, -60], [0, -45]], '#ffab2e', 3.5); oval(c, 0, -41, 5, 8, '#e23d3d', 3); if (!happy) { oval(c, 30, -84, 4, 6, SKY, 2.5); } }); }
function drawLogoIcon(c, id, x, y, s) { at(c, x, y, s, () => { const B = (f) => { oval(c, 0, -50, 47, 47, f, 5); }; switch (id) {
  case 'HYJU': B('#ffe37a'); rr(c, -17, -84, 34, 64, 6); ink(c, PAL.up, 5); poly(c, [[5, -74], [-10, -48], [-1, -48], [-5, -28], [11, -56], [2, -56]], SUN, 3); line(c, [[-12, -84], [12, -84]], 7); break;
  case 'SNRR': B('#cfd6ff'); rr(c, -36, -52, 72, 26, 9); ink(c, '#fff', 5); rr(c, -34, -64, 26, 16, 7); ink(c, SKY, 4); line(c, [[-10, -40], [30, -40]], 3); text(c, 'z', 6, -72, 22); text(c, 'z', 22, -82, 15); break;
  case 'FWM': B('#28366e'); poly(c, [[-15, -28], [-26, -16], [-14, -38]], PAL.down, 4); poly(c, [[15, -28], [26, -16], [14, -38]], PAL.down, 4); poly(c, [[-8, -26], [0, -8], [8, -26]], SUN, 3); c.beginPath(); c.moveTo(0, -92); c.quadraticCurveTo(22, -66, 14, -26); c.lineTo(-14, -26); c.quadraticCurveTo(-22, -66, 0, -92); ink(c, '#fff', 5); oval(c, 0, -58, 7, 7, SKY, 4); break;
  case 'PIKL': B('#e9f7c6'); c.save(); c.translate(0, -50); c.rotate(.35); rr(c, -15, -36, 30, 72, 15); ink(c, '#6fae3a', 5); for (const p of [[-6, -20], [6, -8], [-5, 8], [6, 20]]) oval(c, p[0], p[1], 2.4, 2.4, INK, 0); c.restore(); break;
  case 'QWAK': B(SKY); oval(c, -4, -36, 28, 18, SUN, 5); oval(c, 12, -62, 17, 16, SUN, 5); poly(c, [[26, -64], [42, -59], [27, -54]], '#ff8b2e', 4); oval(c, 15, -65, 3, 4, INK, 0); break;
  case 'DIGR': B('#e7c9a0'); oval(c, 0, -42, 25, 26, '#7b5a48', 5); c.beginPath(); c.arc(0, -56, 26, Math.PI, 0); c.closePath(); ink(c, SUN, 5); oval(c, 0, -66, 7, 7, '#fff', 4); oval(c, 0, -38, 6, 5, '#ff9fae', 3); oval(c, -10, -46, 2.5, 3, INK, 0); oval(c, 10, -46, 2.5, 3, INK, 0); break;
  case 'BLRP': B('#f0d7ff'); c.beginPath(); c.moveTo(-30, -24); c.quadraticCurveTo(-34, -78, 0, -80); c.quadraticCurveTo(34, -78, 30, -24); c.quadraticCurveTo(20, -34, 10, -24); c.quadraticCurveTo(0, -34, -10, -24); c.quadraticCurveTo(-20, -34, -30, -24); ink(c, '#ff8fc7', 5); eyes(c, 0, -56, 10, 7, 0, 0, 3); break;
  case 'BRRR': B('#dff5ff'); rr(c, -24, -88, 48, 68, 8); ink(c, '#fff', 5); line(c, [[-24, -62], [24, -62]], 4); poly(c, [[-18, -58], [18, -58], [8, -32], [2, -44], [-4, -30], [-10, -42]], SKY, 4); oval(c, -8, -74, 3, 4, INK, 0); oval(c, 8, -74, 3, 4, INK, 0); break;
  case 'GLUM': B('#aeb9cc'); c.beginPath(); c.moveTo(-34, -52); c.quadraticCurveTo(-30, -86, 0, -86); c.quadraticCurveTo(30, -86, 34, -52); c.quadraticCurveTo(22, -62, 11, -52); c.quadraticCurveTo(0, -62, -11, -52); c.quadraticCurveTo(-22, -62, -34, -52); ink(c, '#54467e', 5); line(c, [[0, -54], [0, -24]], 5); curve(c, 0, -24, 6, -14, 12, -24, 5); break;
  default: B('#ffd3df'); for (const p of [[-20, -44, 14], [20, -44, 14], [-14, -66, 17], [14, -66, 17], [0, -74, 17]]) oval(c, p[0], p[1], p[2], p[2], '#fff', 5); oval(c, 0, -48, 15, 17, '#ffcf9e', 4); oval(c, -5, -50, 2, 3, INK, 0); oval(c, 5, -50, 2, 3, INK, 0); } }); }

/* ---- office scenery, one per rank ---- */
function drawOffice(c, w, h, rank) {
  const wall = ['#8fc7e8', '#f2b56b', '#9ad8c0', '#c8b1ea', '#ffd36a'][rank], floor = ['#c98d5a', '#8d99ae', '#a8764c', '#7c4b36', '#a63d2f'][rank]; c.fillStyle = wall; c.fillRect(0, 0, w, h); const F = h * .8;
  const win = (x, y, W, H, sky) => { rr(c, x, y, W, H, 4); ink(c, sky, 3); }; const step = rank === 0 ? 300 : 220;
  for (let x = 0; x < w; x += step) { const X = x;
    if (rank === 0) { win(X + 24, h * .12, 58, h * .42, '#243a72'); oval(c, X + 64, h * .25, 7, 7, SUN, 0); line(c, [[X + 53, h * .12], [X + 53, h * .54]], 3); rr(c, X + 128, h * .14, 44, h * .4, 2); ink(c, CREAM, 3); poly(c, [[X + 136, h * .46], [X + 146, h * .3], [X + 154, h * .38], [X + 165, h * .2]].concat([[X + 165, h * .46]]), PAL.up, 2); rr(c, X + 196, h * .5, 96, h * .34, 8); ink(c, '#e96f8c', 3); rr(c, X + 200, h * .42, 34, h * .16, 8); ink(c, '#fff', 3); }
    if (rank === 1) { rr(c, X + 12, h * .28, 96, h * .56, 4); ink(c, '#dfe5ee', 3); rr(c, X + 32, h * .38, 40, h * .22, 4); ink(c, '#34406b', 3); line(c, [[X + 38, h * .52], [X + 48, h * .45], [X + 56, h * .5], [X + 66, h * .42]], 2.5, PAL.up); rr(c, X + 142, h * .3, 26, h * .24, 10); ink(c, SKY, 3); rr(c, X + 138, h * .52, 34, h * .32, 3); ink(c, '#fff', 3); }
    if (rank === 2) { win(X + 10, h * .1, 140, h * .5, '#d6f1ff'); [[18, .32], [44, .2], [70, .38], [96, .25], [122, .34]].forEach(b => { c.fillStyle = '#5d86a8'; c.fillRect(X + b[0], h * b[1], 20, h * .595 - h * b[1]); }); line(c, [[X + 80, h * .1], [X + 80, h * .6]], 3); oval(c, X + 184, h * .44, 18, 22, '#3f9c5a', 3); rr(c, X + 172, h * .6, 24, h * .22, 3); ink(c, '#e07a45', 3); }
    if (rank === 3) { win(X + 6, h * .06, 150, h * .6, '#ffb56b'); oval(c, X + 110, h * .34, 15, 15, '#ffe28a', 0); [[14, .36], [38, .22], [66, .42], [124, .4]].forEach(b => { c.fillStyle = '#5a3f78'; c.fillRect(X + b[0], h * b[1], 22, h * .655 - h * b[1]); }); rr(c, X + 170, h * .16, 40, h * .32, 2); ink(c, SUN, 3); oval(c, X + 190, h * .32, 10, 10, PAL.down, 2.5); }
    if (rank === 4) { rr(c, X + 10, 4, 24, F - 4, 3); ink(c, '#fff6dc', 3); line(c, [[X + 4, 6], [X + 40, 6]], 7); rr(c, X + 60, h * .14, 120, h * .3, 4); ink(c, INK, 3); text(c, 'PIKL +2  GLUM -1', X + 120, h * .29, 10, SUN, 'center'); oval(c, X + 120, h * .62, 17, 13, SUN, 3); oval(c, X + 120, h * .74, 4, 4, INK, 0); } }
  c.fillStyle = floor; c.fillRect(0, F, w, h - F); line(c, [[0, F], [w, F]], 3);
}
const Desk = { bg: null, key: '', bump: 0, parts: [],
  draw(cv, st, now, dt) { const { c, w, h, d } = fitCanvas(cv); if (h < 20) return; const key = [w, h, st.rank, d, PAL.up].join();
    if (key !== this.key) { this.key = key; this.bg = document.createElement('canvas'); this.bg.width = cv.width; this.bg.height = cv.height; const b = this.bg.getContext('2d'); b.setTransform(d, 0, 0, d, 0, 0); drawOffice(b, w, h, st.rank); }
    c.drawImage(this.bg, 0, 0, w, h); this.bump *= Math.pow(.02, dt); const s = h * .84, tx = Math.max(48, h * .52);
    drawTrader(c, tx, h * .88, s, st.mood, now, st.hat, Math.sin(this.bump * 9) * this.bump);
    rr(c, tx - s * .56, h * .74, s * 1.12, h * .4, 5); ink(c, '#b8713d', 3); rr(c, tx - s * .3, h * .62, s * .34, h * .17, 4); ink(c, '#dfe5ee', 3); // desk and laptop
    drawMentor(c, tx + s * 1.18, h * .97, s * .92, now, st.talk);
    for (const p of this.parts) { p.life -= dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col; c.fillRect(-4, -2.5, 8, 5); c.restore(); } this.parts = this.parts.filter(p => p.life > 0); this.tx = tx; this.h = h; },
  pop() { this.bump = 1; },
  confetti(n) { if (calm) return; for (let i = 0; i < n; i++) this.parts.push({ x: this.tx || 60, y: (this.h || 100) * .6, vx: (Math.random() - .35) * 420, vy: -120 - Math.random() * 260, a: 0, va: Math.random() * 12 - 6, life: 1.3, col: [SUN, PAL.up, PAL.down, SKY, '#fff'][i % 5] }); }
};
