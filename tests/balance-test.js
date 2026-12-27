// Balance test for Opening Bell. Usage: node tests/balance-test.js [days]   (default 2000 per player)
// It loads the engine out of index.html, so it always tests the shipped game.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../site/index.html'), 'utf8');
const a = html.indexOf("'use strict';"), b = html.indexOf('7. SAVING'); // sections 1 to 6: no graphics, no browser
const code = html.slice(a, html.lastIndexOf('/*', b));
const G = new Function(code + ';return { makePremarket, generateDay, runBot, BOTS };')();
const DAYS = +process.argv[2] || 2000, st = {}, tiers = {}; let real = 0, traps = 0;
for (const k in G.BOTS) st[k] = { n: 0, w: 0, r: 0, rr: 0, win: 0, loss: 0, losing: 0, pnl: 0 };
for (let i = 0; i < DAYS; i++) {
  const day = G.generateDay(G.makePremarket('ship' + i, { rank: 4 })[i % 3]);
  for (const e of day.events) { const t = tiers[e.tier] = tiers[e.tier] || { n: 0, win: 0 }; t.n++; if (e.result === 'win') t.win++; e.tier === 'trap' ? traps++ : real++; }
  for (const k in G.BOTS) { const s = G.runBot(day, k, i), x = st[k], p = s.cash - s.start; x.pnl += p; if (p < 0) x.losing++; for (const t of s.trades) { x.n++; x.r += t.r; x.rr += t.r * t.r; if (t.r > 0) { x.w++; x.win += t.r; } else x.loss += t.r; } }
}
const f = (v, d = 2) => +v.toFixed(d);
console.log(`${DAYS} days each. Per day: ${f(real / DAYS)} real setups, ${f(traps / DAYS)} traps.`);
console.log('Chance of +2R before -1R:', Object.keys(tiers).map(k => `${k} ${f(tiers[k].win / tiers[k].n * 100, 1)}%`).join(', '));
console.table(Object.fromEntries(['disciplined', 'novice', 'random', 'gambler'].map(k => { const x = st[k], m = x.r / x.n; return [k, { trades: x.n, perDay: f(x.n / DAYS), 'win %': f(x.w / x.n * 100, 1), 'avg win R': f(x.win / x.w), 'avg loss R': f(x.loss / (x.n - x.w)), 'avg R': f(m, 3), '+/- (2 s.e.)': f(2 * Math.sqrt((x.rr / x.n - m * m) / x.n), 3), 'losing days %': f(x.losing / DAYS * 100, 1), '$ per day': Math.round(x.pnl / DAYS) }]; })));
const R = k => st[k].r / st[k].n, ok = R('disciplined') > R('novice') && R('novice') > R('random') && R('random') > R('gambler') && R('disciplined') > .1 && R('random') < 0;
console.log(ok ? 'PASS: Disciplined > Novice > Random > Gambler' : 'FAIL: order or signs are wrong'); process.exit(ok ? 0 : 1);
