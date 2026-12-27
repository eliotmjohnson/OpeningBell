'use strict';
/* ==================================================================
   RENDERING: chart and characters, all drawn in code
   ================================================================== */
const FONT = '"Arial Rounded MT Bold", ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", Nunito, "Trebuchet MS", system-ui, sans-serif';
const INK = '#1f1a38', PAPER = '#f3faff', SUN = '#ffc83d', CREAM = '#fff6dc', GRAPE = '#6b46d9', SKY = '#79cdf2';
const PAL = { up: '#17b8a6', down: '#f4553d', upSoft: '#b9ece4', downSoft: '#ffcfc4' };
function setPalette(cb) { Object.assign(PAL, cb ? { up: '#3f95f5', down: '#ff9d1c', upSoft: '#cbe2ff', downSoft: '#ffe2b8' } : { up: '#17b8a6', down: '#f4553d', upSoft: '#b9ece4', downSoft: '#ffcfc4' }); const s = document.documentElement.style; s.setProperty('--up', PAL.up); s.setProperty('--down', PAL.down); s.setProperty('--up-soft', PAL.upSoft); s.setProperty('--down-soft', PAL.downSoft); }
let calm = false; // reduced motion
const TAU = Math.PI * 2;
function fitCanvas(cv) { const r = cv.getBoundingClientRect(), d = Math.min(Math.max(window.devicePixelRatio || 1, 2), 4, Math.max(1, Math.sqrt(1.2e7 / Math.max(1, r.width * r.height)))), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return { c, w: r.width, h: r.height, d }; }
function rr(c, x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ink(c, fill, lw = 3) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
function oval(c, x, y, a, b, fill, lw, rot = 0) { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); ink(c, fill, lw); }
function line(c, pts, lw = 3, col = INK) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
function curve(c, x0, y0, cx, cy, x1, y1, lw = 3, col = INK) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
function poly(c, pts, fill, lw) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); ink(c, fill, lw); }
function text(c, s, x, y, size, col = INK, align = 'left', halo) { c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; if (halo) { c.strokeStyle = halo; c.lineWidth = Math.max(3, size / 3.2); c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); }
function tag(c, s, x, y, size, bg, align = 'left', col = INK) { c.font = `900 ${size}px ${FONT}`; const w = c.measureText(s).width + size, h = size * 1.7, X = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; rr(c, X, y - h / 2, w, h, size * .55); ink(c, bg, 2); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, X + size / 2, y + .5); return w; }
const money = v => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
const signed = v => (v < 0 ? '-$' : '+$') + Math.abs(Math.round(v)).toLocaleString('en-US');
const rTxt = v => (v < -.04 ? '-' : '+') + Math.abs(v).toFixed(1) + 'R';
