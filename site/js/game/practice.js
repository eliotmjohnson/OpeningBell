'use strict';
/* ---- practice ---- */
function startPractice(type) {
  const seed = 'pr' + S.seed + type + (cardOf(type).pn || 0), stocks = makePremarket(seed, { rank: S.rank }), st = stocks[0]; if (!st.news) st.news = st.gap > 0 ? 1 : -1; if (S.day < 6) { st.news = 1; }
  const day = generateDay(st, { practice: type, longOnly: S.day < 6 }), ev = day.events[0], s = new Session(day, CFG.acct.start, { from: Math.max(3 * TPC + 1, ev.t0 - 5 * TPC), noLimit: true });
  Sound.target = .25; begin({ kind: 'practice', type, ev, day, stock: st, o: {}, s, show: { vol: true, vwap: true }, shorts: S.day >= 6, riskOn: false }); say(SETUPS[type].short + ' or fake? Trade it or let it go.', 2, 4);
}
function practiceVerdict() {
  const r = run, e = r.ev, tr = r.s.trades[0], real = e.tier !== 'trap', took = tr && tr.judge.evId === e.id, good = real ? took : !tr, c = cardOf(r.type); c.pn++; if (good) c.pr++; Save.write(); r.over = true; Sound.play(good ? 'patience' : 'cancel');
  const S1 = SETUPS[r.type]; overlay(`<h2>${good ? (real ? 'Good read!' : 'Good pass!') : real ? 'You missed a real one' : 'That was the fake'}</h2><ul class="tells">${S1.tells.map((t, i) => `<li>${e.tells[i] ? '✔' : '✘'} ${t}${e.tells[i] ? '' : ' (missing)'}</li>`).join('')}</ul><p class="sub">${e.result === 'win' ? 'It reached 2R.' : e.result === 'loss' ? 'It failed.' : 'It went nowhere.'} ${real && e.result === 'loss' ? 'Good setups still lose about 4 times in 10.' : !real && e.result === 'win' ? 'Fakes work about 1 time in 5. Still a pass.' : ''}${tr ? ' Your trade: ' + rTxt(tr.r) + '.' : ''}</p><p class="sub">Right calls: ${c.pr} of ${c.pn}</p><button class="btn big" data-a="again">Next one</button><button class="link" data-a="stopPractice">Back to the playbook</button>`);
}
