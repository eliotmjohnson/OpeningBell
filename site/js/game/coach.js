'use strict';
/* ---- the coach: guided days 1 to 6 ----
   Each lesson is a generator. It yields one step at a time and gets back the button that was tapped.
   Step: { say, btns, freeze, until, spot (chart highlight or demo), call (element to pulse), trade, pass } */
const FREE = 'Got it';
const wait = (until, say) => ({ until, say });
const tell = (say, spot, x) => Object.assign({ freeze: true, say, spot, btns: [FREE] }, x);
const span = (e, a, b) => ({ range: [e.t0 + a * TPC, e.t0 + b * TPC] }); // candles counted back from the trigger
const vols = (e, a, b) => ({ vol: [Math.round(e.t0 / TPC) + a, Math.round(e.t0 / TPC) + b - 1] });

function* ask(q, opts, right, good, bad, spot) {
  const ok = (yield { freeze: true, say: q, btns: opts, spot }) === right;
  if (!replaying) Sound.play(ok ? 'patience' : 'cancel'); if (ok && !replaying) { addXP(20); band('Right! +20 XP', 'good', 2); }
  yield tell(ok ? good : bad, spot); return ok;
}
/** Walks through one trade: tap, set the stop, tap again. Returns false if the player passed. */
function* take(r, e, o = {}) {
  const s = r.s, up = e.d > 0, id = up ? 'bLong' : 'bShort', where = o.where || (up ? 'under the last dip' : 'above the last peak'); let first = o.teach;
  while (!s.pos) {
    if ((yield { freeze: true, trade: true, dir: e.d, pass: !o.must, call: id, say: o.say || (up ? 'Tap LONG to buy.' : 'Tap SHORT.'), until: () => aim || s.pos }) === 'pass') return false;
    if (first && aim) { first = false; yield tell('Red line: your stop. Price hits it, you are out.', { stop: 1 }); yield tell('Green line: your target. It pays twice what you risk.', { target: 1 }); }
    if (aim) yield { freeze: true, trade: true, call: id, say: `Tap the chart ${where}. Then tap ${up ? 'BUY' : 'SELL'}.`, until: () => !aim || s.pos };
  }
  return true;
}
/** Later trades: nudge at 2R, then call time once the move is over so the lesson can go on. */
function* ride(r, e) {
  const s = r.s, n = s.trades.length; yield wait(() => !s.pos || s.posR() >= 1.95 || s.t > e.tEnd + 24);
  if (s.pos && !s.pos.half && s.posR() >= 1.95) yield { freeze: true, say: '2R! Tap SELL HALF, let the rest ride.', call: 'bHalf', until: () => !s.pos || s.pos.half || s.t > e.tEnd + 24 };
  yield wait(() => !s.pos || s.t > e.tEnd + 24 || s.t > r.day.end - 12);
  if (s.pos) yield { freeze: true, say: 'That move is done. Tap EXIT to lock it in.', call: 'bExit', until: () => !s.pos };
  const t = s.trades[n]; if (t && t.pnl < 0) yield tell('A small, planned loss. Good traders have lots of these.');
}
const ready = (r, e) => wait(() => r.s.t >= e.t0 + 1);

const COACH = {
  *1(r) {
    const s = r.s, e = r.day.events[0];
    yield wait(() => s.t >= 8);
    yield tell('Day trading: buy low, sell higher, all in one day.', { demo: 'trade' });
    yield tell('This is the price of one share. It moves all day.', { price: 1 });
    yield tell(`You have ${money(s.cash)} of play money. Let's grow it.`, null, { call: 'hPnl' });
    yield wait(() => s.t >= TPC + 4);
    yield tell('Each candle is 5 minutes. Hollow green: price went up.', { demo: 'up' });
    yield tell('Solid red: it went down. Thin line: how far it reached.', { demo: 'down' });
    yield wait(() => s.t >= 2 * TPC + 2);
    const k = r.day.candles[1], up = k.c >= k.o;
    yield* ask('Your turn. Which way did this candle go?', ['▲ Up', '▼ Down'], up ? 0 : 1, 'Yes! You can read a chart.', up ? 'It is hollow green, so it went up.' : 'It is solid red, so it went down.', { range: [TPC, 2 * TPC] });
    yield wait(() => s.t >= 3 * TPC + 2);
    yield tell('Bulls buy, bears sell. The bigger crowd moves the price.', { crowd: 1 });
    yield tell('The first 15 minutes make this box. Will price break out?', { or: 1 });
    yield wait(() => s.t >= e.t0 + 1, 'Wait for it...');
    yield tell('It broke out of the top! That is called a Breakout.', span(e, -1, 0));
    yield* take(r, e, { must: true, teach: true, say: 'We think it keeps rising. Tap LONG to buy.', where: 'just under the box edge' });
    const p = s.pos; if (p) yield tell(`You own ${p.shares} shares. Worst case, you lose about ${money(p.risk)}.`, { stop: 1 });
    yield wait(() => !s.pos || s.posR() >= 1 || s.t > e.tEnd + 10, 'Now let it work. Hands off.');
    if (s.pos && s.posR() >= 1) yield tell('You are up what you risked. Traders call that 1R.', null, { call: 'openPnl' });
    yield wait(() => !s.pos || s.posR() >= 1.95 || s.t > e.tEnd + 10);
    if (s.pos) yield { freeze: true, say: s.posR() >= 1.9 ? '2R! Tap SELL HALF to bank some.' : 'Nice gain. Tap SELL HALF to bank some.', call: 'bHalf', until: () => !s.pos || s.pos.half };
    if (s.pos && beOk()) yield { freeze: true, say: 'Tap STOP TO ENTRY. Now the rest cannot really lose.', call: 'bBE', until: () => !s.pos || !beOk() };
    if (s.pos) yield { say: 'Let it ride. Tap EXIT when you want out.', call: 'bExit', until: () => !s.pos };
    const t = s.trades[0]; if (t) yield tell(t.pnl >= 0 ? `Risked ${money(t.risk)}, made ${money(t.pnl)}. Your first trade!` : `Lost ${money(-t.pnl)}, as planned. The stop did its job.`);
    yield wait(() => s.t >= r.day.end - 30, 'No setup now, so we wait. That is a skill too.');
    yield tell('Closing bell! Day traders always go home with cash, not shares.');
  },
  *2(r) {
    const s = r.s, [e, f] = r.day.events;
    yield wait(() => s.t >= 2 * TPC);
    yield tell('New: volume. Taller bar = more people trading right then.', { vol: [0, 1] });
    yield ready(r, e);
    yield tell('A sharp jump up. Tall bars: lots of buyers.', span(e, -6, -4));
    yield tell('Then a quiet rest. Short bars: hardly anyone is selling.', vols(e, -4, -1));
    yield tell('Volume is back and price pushes up. This is a Flag.', span(e, -1, 0));
    if (yield* take(r, e, { must: true })) yield* ride(r, e);
    yield tell('Good plans grow your streak, even when a trade loses.', null, { call: 'streak' });
    yield ready(r, f);
    yield* ask('What is this?', ['Breakout', 'Flag'], 1, 'Yes! Jump, quiet rest, go.', 'Jump, quiet rest, go. That is a Flag.', span(f, -6, 0));
    if (yield* take(r, f, { say: 'Your call. LONG or pass?' })) yield* ride(r, f);
    yield wait(() => s.t >= f.tEnd);
    yield tell('It failed. Even great setups lose 4 in 10. Wins pay double.');
  },
  *3(r) {
    const s = r.s, [e, f] = r.day.events;
    yield wait(() => s.t >= TPC);
    yield tell('New: pick your bet. 1% means a loss costs 1% of your cash.', null, { call: 'risk', risk: true });
    yield tell('Close stop: more shares. Far stop: fewer. The loss stays the same.', { demo: 'risk' });
    yield tell('Lose 3% in a day and we stop. Every pro has this rule.', null, { call: 'lossBar' });
    yield ready(r, e);
    yield tell('Price turned around at this line before. Think of it as a floor.', { level: e.level.p });
    yield tell('It touched the floor and left a long tail. Buyers stepped in!', span(e, -1, 0));
    if (yield* take(r, e, { must: true, say: 'That is a Level Bounce. Tap LONG.', where: 'just under the floor' })) yield* ride(r, e);
    yield ready(r, f);
    yield* ask('What is this?', ['Breakout', 'Flag', 'Level bounce'], 1, 'Yes, a Flag! Jump, rest, go.', 'Jump, quiet rest, go. That is a Flag.', span(f, -6, 0));
    if (yield* take(r, f, { say: 'Your call. LONG or pass?' })) yield* ride(r, f);
  },
  *4(r) {
    const s = r.s, [e, f] = r.day.events;
    yield wait(() => s.t >= 3 * TPC);
    yield tell('New: the purple VWAP line. It is the average price paid today.', { vwap: 1 });
    yield tell('Above it, buyers are winning. Below it, sellers are.', { vwap: 1 });
    yield ready(r, e);
    yield tell('It dipped to VWAP and bounced. Buyers defended it.', span(e, -1, 0));
    if (yield* take(r, e, { must: true, say: 'That is a VWAP Bounce. Tap LONG.', where: 'just under the purple line' })) yield* ride(r, e);
    yield ready(r, f);
    yield* ask('What is this?', ['Flag', 'Level bounce', 'VWAP bounce'], 1, 'Yes! It bounced off an old floor.', 'It bounced off an old floor: a Level Bounce.', { level: f.level.p });
    if (yield* take(r, f, { say: 'Your call. LONG or pass?' })) yield* ride(r, f);
  },
  *5(r) {
    const s = r.s, [e, f, g, h] = r.day.events;
    yield wait(() => s.t >= TPC);
    yield tell('Today: fakes. Some setups only look good.');
    yield ready(r, e);
    yield tell('Looks like a Flag, right? Check the volume.', span(e, -6, 0));
    yield tell('The last bar is tiny. Nobody is really buying this.', vols(e, -4, 0));
    yield tell('That is a fake. We pass.', null, { btns: ['Pass'] });
    yield wait(() => s.t >= e.tEnd, 'Watch what it does...');
    yield tell('It failed. Fakes work 1 time in 5. Real ones, almost 3 in 5.');
    yield ready(r, f);
    yield tell('Price fell through the floor, but on weak volume.', vols(f, -3, -1));
    yield tell('Then it snapped right back. A Failed Breakout!', span(f, -1, 0));
    if (yield* take(r, f, { must: true, say: 'So we buy. Tap LONG.' })) yield* ride(r, f);
    yield ready(r, g);
    yield* ask('Bounce off the floor. Real or fake?', ['Real', 'Fake'], 1, 'Yes, fake. No long tail, no buyers.', 'Fake. There is no long tail, so no buyers stepped in.', span(g, -2, 0));
    yield wait(() => s.t >= g.tEnd, 'We pass, and watch.');
    yield ready(r, h);
    yield* ask('A Flag. Real or fake?', ['Real', 'Fake'], 0, 'Real! Quiet rest, then volume.', 'Real: quiet rest, then volume came back.', span(h, -6, 0));
    if (yield* take(r, h, { say: 'Your call. LONG or pass?' })) yield* ride(r, h);
  },
  *6(r) {
    const s = r.s, [e, f, g] = r.day.events;
    yield wait(() => s.t >= TPC);
    yield tell('New: shorting. Sell first, buy back cheaper.', { demo: 'short' });
    yield ready(r, e);
    yield tell('An upside-down Flag: sharp drop, quiet rest, drop again.', span(e, -6, 0));
    if (yield* take(r, e, { must: true, say: 'We think it keeps falling. Tap SHORT.' })) yield* ride(r, e);
    yield ready(r, f);
    yield tell('It fell far below VWAP, like a stretched rubber band.', span(f, -6, -2));
    yield tell('Huge volume, but it stopped falling. Sellers are worn out.', vols(f, -2, -1));
    if (yield* take(r, f, { must: true, say: 'Exhaustion! It should snap back up. Tap LONG.' })) yield* ride(r, f);
    yield ready(r, g);
    yield* ask('A falling Flag. Real or fake?', ['Real', 'Fake'], 1, 'Yes, fake. No quiet rest, no surge.', 'Fake. The rest was noisy and volume never surged.', span(g, -6, 0));
    yield wait(() => s.t >= g.tEnd, 'We pass, and watch.');
    yield tell('You know all six setups. Tomorrow, you trade solo!');
  }
};

/** Moves the lesson on. `v` is what the player tapped, if anything. */
function coachNext(v) {
  const r = run, C = r.coach; if (C.cur && C.cur.call) $(C.cur.call).classList.remove('call');
  r.log.push([r.s.t, r.s.inputs.length, v, !!aim]); const n = C.gen.next(v), q = C.cur = n.done ? null : n.value; C.at = performance.now(); uiKey = '';
  sayUntil = 0; $('bubble').classList.remove('on'); r.freeze = !!(q && q.freeze); r.spot = q && q.spot;
  $('game').classList.toggle('teach', !!(q && q.btns)); $('game').classList.toggle('showrisk', !!(q && q.risk)); $('next').innerHTML = q && q.btns ? q.btns.map((b, i) => `<button class="btn big" data-i="${i}">${b}</button>`).join('') : '';
  if (!q) { r.coach = null; return; }
  if (q.say) say(q.say, 9, 1e6); if (q.call) $(q.call).classList.add('call');
}
function coachTap(i) { const C = run && run.coach; if (mode !== 'live' || paused || overlayOn() || !C || !C.cur || performance.now() - C.at < 300) return; if (C.cur.btns ? C.cur.btns[i] == null : i !== 'pass') return; Sound.play('click'); coachNext(i); Save.write(); }
function coachTick() { const r = run; if (!r.coach.cur) coachNext(); for (let i = 0; i < 9 && r.coach && r.coach.cur.until && r.coach.cur.until(); i++) coachNext(); }
function coachOff() { run.coach = null; run.spot = null; run.freeze = false; coachOffUI(); }

function coachOffUI() { $('game').classList.remove('teach', 'showrisk'); $('next').innerHTML = ''; document.querySelectorAll('#game .call').forEach(b => b.classList.remove('call')); }
