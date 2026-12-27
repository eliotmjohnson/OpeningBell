'use strict';
/* ==================================================================
   UTIL: seeded randomness and maths that is identical in every browser
   (Only + - * / and sqrt are used by the engine. Math.log, exp and sin may
   round differently between browsers, so the engine never calls them.)
   ================================================================== */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function hashSeed(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; }
function makeRng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, range: (x, y) => x + (y - x) * f(), int: (x, y) => x + Math.floor(f() * (y - x + 1)), chance: p => f() < p, pick: arr => arr[Math.floor(f() * arr.length)],
    gauss: () => { let s = -6; for (let i = 0; i < 12; i++) s += f(); return s; },
    weighted: (keys, w) => { let t = 0; for (const x of w) t += x; let r = f() * t; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return keys[i]; } return keys[keys.length - 1]; },
    shuffle: arr => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } };
}
function detLn(x) { const y = (x - 1) / (x + 1), y2 = y * y; let t = y, s = 0; for (let k = 1; k < 80; k += 2) { s += t / k; t *= y2; } return 2 * s; }
// Drift strength that makes a diffusion touch +2R before -1R with probability p.
function thetaFor(p) { return -detLn((-1 + Math.sqrt(1 + 4 * (1 / p - 1))) / 2); }
