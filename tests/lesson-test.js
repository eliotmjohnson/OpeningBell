// Checks that every guided day plays out the way it is taught. Usage: node tests/lesson-test.js
// "node tests/lesson-test.js find" searches for seeds that work.
const G = require('./engine')('generateDay, LESSONS, lessonOptions, lessonStock, detect, makeView');
function problems(d) {
  const L = G.LESSONS[d], day = G.generateDay(G.lessonStock(d), G.lessonOptions(d)), want = L.script.filter(x => x.type), out = [];
  if (day.events.length !== want.length) return ['wrong number of setups'];
  want.forEach((w, i) => { const e = day.events[i], n = `${w.type} ${i + 1}: `;
    if (e.d !== w.d) out.push(n + 'direction'); if (e.result !== w.want) out.push(n + 'result ' + e.result); if (e.score !== (w.tier === 'trap' ? 0 : 3)) out.push(n + 'tells ' + e.tells);
    if (d == 4 && e.type === 'sr' && Math.abs(e.level.p - day.vwap[e.t0]) < 1.6 * day.atr) out.push(n + 'too close to VWAP to tell apart');
    if (w.tier === 'strong') { const v = G.detect(G.makeView(day, Math.round(e.t0 / 20) - 1)); if (!v || v.type !== e.type || v.d !== e.d || v.score < 2) out.push(n + 'does not look like the setup on the chart'); } });
  if (day.end > 74 * 20) out.push('too long'); return out;
}
let bad = 0;
for (const d in G.LESSONS) {
  if (process.argv[2] === 'find') { let k = 0; do G.LESSONS[d].seed = 'lesson-' + d + '-' + k++; while (problems(d).length && k < 60000); console.log(d, problems(d).length ? 'none found' : G.LESSONS[d].seed); }
  else { const p = problems(d); if (p.length) bad++; console.log(`Day ${d}: ${p.length ? p.join('; ') : 'ok'}`); }
}
process.exit(bad ? 1 : 0);
