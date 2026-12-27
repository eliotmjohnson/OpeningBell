'use strict';
/* ---- starting days ---- */
function dayOptions() {
  const d = S.day; if (LESSONS[d]) return lessonOptions(d);
  if (S.boss) return { boss: BOSS_ORDER[S.rank] }; const r = makeRng('twist' + S.seed + d); return d > 7 && r.chance(.36) ? { twist: r.pick(Object.keys(TWISTS)) } : {};
}
function startPre(kind) {
  closeOverlay(); if (resumeDay(kind)) return; Sound.target = .2; if (kind === 'career' && LESSONS[S.day]) { pre = { kind, o: dayOptions(), stocks: [] }; launch(lessonStock(S.day)); return; }
  const o = kind === 'daily' ? {} : dayOptions(), seed = kind === 'daily' ? 'daily:' + today() : S.seed + ':' + S.day + ':' + S.attempt;
  const stocks = makePremarket(seed, { rank: kind === 'daily' ? 4 : S.rank, bull: o.bull }); pre = { kind, o, stocks };
  if (kind === 'daily') { const r = makeRng('dt' + seed); if (r.chance(.4)) pre.o = { twist: r.pick(Object.keys(TWISTS)) }; }
  $('preTitle').textContent = kind === 'daily' ? 'Daily Challenge' : 'Day ' + S.day; const solo = kind === 'career' && S.day === 7 && !S.toured, b = pre.o.boss && BOSSES[pre.o.boss], tw = pre.o.twist && TWISTS[pre.o.twist], gl = goalText();
  $('preNote').innerHTML = b ? `<b>Boss day: ${b.name}.</b> ${b.text} Grade C or better earns the promotion.` : solo ? '<b>Training wheels off!</b> Now you pick the stock. Look for real news and lots of volume.' : tw ? `<b>${tw.name}.</b> ${tw.text}` : kind === 'daily' ? '<b>One try.</b> Everyone gets this same market today.' : `<b>Pick a stock.</b> Goal: ${gl.text} (${gl.have}/${gl.n}).`;
  $('picks').innerHTML = stocks.map((s, i) => { const f = Math.round(clamp(s.relVol, .5, 5)); return `<button class="pick" data-i="${i}"><canvas data-ico="${s.co.t}"></canvas><span class="nm">${s.co.t}<small>${s.co.name}</small></span><span class="hl">${s.headline}</span><span class="st"><span>Gap <b>${s.gap > 0 ? '▲ +' : '▼ '}${(s.gap * 100).toFixed(1)}%</b></span><span>Volume <b>${s.relVol.toFixed(1)}x</b><span class="meter" aria-hidden="true">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= f ? 'f' : ''}"></i>`).join('')}</span></span></span></button>`; }).join('');
  show('pre'); icons($('picks')); document.querySelectorAll('.pick').forEach(b => b.onclick = () => choose(+b.dataset.i));
}
function icons(root) { root.querySelectorAll('canvas[data-ico]').forEach(cv => { const { c, w, h } = fitCanvas(cv); c.clearRect(0, 0, w, h); drawLogoIcon(c, cv.dataset.ico, w / 2, h, h); }); }
function choose(i) { if (mode !== 'pre' || !pre) return; Sound.init(); Sound.play('click'); launch(pre.stocks[i]); }
function launch(stock) {
  const { o, kind } = pre; if (kind === 'career') { S.attempt++; S.lastPlayed = Date.now(); } else S.daily[today()] = { started: true };
  openDay(kind, stock, o, generateDay(stock, o)); if (kind === 'career' && !run.lesson) S.toured = true; Save.write();
  Sound.play('bell'); if (!run.coach) say(kind === 'career' && o.boss ? BOSSES[o.boss].tip : pickLine('open'), 2, 3.5);
}
function openDay(kind, stock, o, day) {
  const free = kind === 'daily';
  begin({ kind, day, stock, o, date: today(), s: new Session(day, free ? CFG.acct.start : S.cash), show: free ? { vol: true, vwap: true } : { vol: S.day >= 2, vwap: S.day >= 4, volAvg: S.rank >= 2, bands: S.rank >= 3, timer: S.rank >= 1 }, shorts: free || S.day >= 6, riskOn: free || S.day >= 3, coach: !free && LESSONS[S.day] ? {} : null, log: [] });
  if (run.coach) run.coach.gen = COACH[S.day](run);
}
