'use strict';
/* ==================================================================
   MARKET ENGINE: seed in, complete trading day out.
   The whole day exists before the first candle is drawn, so nothing the
   player does can change it.
   ================================================================== */
const SETUPS = {
  orb:  { name: 'Opening Range Breakout', short: 'Breakout', see: 'Price leaves the range of the first 15 minutes.', tells: ['Volume surge on the break', 'Agrees with the news', 'Crowd leaning the same way'], had: ['a volume surge', 'the news on its side', 'the crowd behind it'], wrong: ['the break had no volume', 'it fought the news', 'the crowd never backed it'] },
  flag: { name: 'Flag', short: 'Flag', see: 'A sharp move, then a tight, quiet pullback.', tells: ['Volume dries up in the pullback', 'Volume returns on the break', 'Crowd leaning the same way'], had: ['a quiet pullback', 'volume on the break', 'the crowd behind it'], wrong: ['the pullback was too noisy', 'volume never came back', 'the crowd never backed it'] },
  vwap: { name: 'VWAP Bounce', short: 'VWAP bounce', see: 'A trending stock pulls back to VWAP and holds.', tells: ['Rejection wick at VWAP', 'Trend intact', 'Crowd leaning the same way'], had: ['a rejection wick', 'the trend intact', 'the crowd behind it'], wrong: ['there was no rejection wick', 'the trend was already broken', 'the crowd never backed it'] },
  sr:   { name: 'Level Bounce', short: 'Level bounce', see: 'Price returns to a level it has respected before.', tells: ['Momentum slows into the level', 'Rejection wick', 'Big orders at the level'], had: ['slowing momentum', 'a rejection wick', 'big orders at the level'], wrong: ['price was still charging into the level', 'nothing rejected at the level', 'no real orders showed up'] },
  fbo:  { name: 'Failed Breakout', short: 'Failed breakout', see: 'Price breaks a level, then snaps back inside.', tells: ['Weak volume on the break', 'Fast snap back', 'Crowd flips sides'], had: ['weak volume on the break', 'a fast snap back', 'the crowd switching sides'], wrong: ['the break had real volume', 'the snap back was limp', 'the crowd never flipped'] },
  exh:  { name: 'Exhaustion Reversal', short: 'Exhaustion', see: 'A steep run, far from VWAP, runs out of fuel.', tells: ['Huge volume spike', 'Little further progress', 'Crowd flips sides'], had: ['a huge volume spike', 'stalling progress', 'the crowd switching sides'], wrong: ['there was no volume climax', 'the run was still making progress', 'the crowd never flipped'] }
};
const SETUP_KEYS = Object.keys(SETUPS);

/** The six guided days. Seeds are chosen so each scripted example plays out the way it is taught (lesson-test.js checks this). */
const LESSONS = {
  1: { name: 'Your first trade', seed: 'lesson-1-1', script: [{ idle: 1 }, { type: 'orb', d: 1, tier: 'strong', want: 'win' }, { idle: 4 }] },
  2: { name: 'Volume and flags', seed: 'lesson-2-5', script: [{ idle: 2 }, { type: 'flag', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'flag', d: 1, tier: 'strong', want: 'loss' }, { idle: 3 }] },
  3: { name: 'Floors and bet size', seed: 'lesson-3-1', script: [{ idle: 4 }, { type: 'sr', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'flag', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }] },
  4: { name: 'The VWAP line', seed: 'lesson-4-10', script: [{ idle: 4 }, { type: 'vwap', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'sr', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }] },
  5: { name: 'Spotting fakes', seed: 'lesson-5-11', script: [{ idle: 3 }, { type: 'flag', d: 1, tier: 'trap', want: 'loss' }, { idle: 2 }, { type: 'fbo', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'sr', d: 1, tier: 'trap', want: 'loss' }, { idle: 2 }, { type: 'flag', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }] },
  6: { name: 'Profit when it falls', seed: 'lesson-6-2', script: [{ idle: 3 }, { type: 'flag', d: -1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'exh', d: 1, tier: 'strong', want: 'win' }, { idle: 3 }, { type: 'flag', d: -1, tier: 'trap', want: 'loss' }, { idle: 3 }] }
};
const lessonOptions = d => ({ tutorial: true, lesson: true, longOnly: d < 6, type: 'trend', bull: d < 6, script: LESSONS[d].script });
const lessonStock = d => makePremarket(LESSONS[d].seed, { rank: 0, bull: d < 6 }).sort((a, b) => b.q - a.q)[0];

const COMPANIES = [
  { t: 'HYJU', name: 'Hyperjuice Energy', vola: .0072, base: 42, rank: 0, bio: 'Drinks that glow. Shares that shake.', good: ['Hyperjuice sales jump after astronaut chugs can on live TV', 'New flavor "Tuesday" sells out in an hour'], bad: ['Hyperjuice recalls can that would not stop fizzing', 'Doctors ask Hyperjuice to please calm down'] },
  { t: 'SNRR', name: 'Snorrbeck Mattress', vola: .0036, base: 88, rank: 0, bio: 'Moves slowly. Naps at lunch.', good: ['Snorrbeck wins contract to supply every hotel in Napland', 'Study finds people like sleeping'], bad: ['Snorrbeck CEO sleeps through earnings call', 'Bouncy castle rival eats into mattress sales'] },
  { t: 'FWM', name: 'Fwoom Rockets', vola: .0078, base: 117, rank: 0, bio: 'Lives on headlines. Sometimes lands.', good: ['Fwoom rocket goes up, comes down, same rocket', 'Fwoom signs deal to deliver pizza to orbit'], bad: ['Fwoom launch delayed by one very confident goose', 'Fwoom rocket lands in wrong ocean'] },
  { t: 'PIKL', name: 'Dilly Dally Pickles', vola: .0045, base: 31, rank: 0, bio: 'Crunchy, dependable, a bit sour.', good: ['Dilly Dally wins the pickle shelf at every grocer in town', 'Pickle ice cream is somehow a hit'], bad: ['Cucumber shortage leaves Dilly Dally in a jam', 'Dilly Dally admits jars are "mostly juice"'] },
  { t: 'QWAK', name: 'Qwackers Bath Ducks', vola: .0052, base: 54, rank: 0, bio: 'Floats all day between two levels.', good: ['Qwackers ducks declared official toy of bath time', 'Giant duck parade doubles Qwackers orders'], bad: ['Qwackers ducks found to sink after all', 'Bubble bath tariff ruffles Qwackers'] },
  { t: 'DIGR', name: 'Moleman Mining', vola: .0060, base: 73, rank: 0, bio: 'Hits gold. Or a water pipe.', good: ['Moleman strikes gold under its own parking lot', 'Moleman finds the good shovel'], bad: ['Moleman tunnel surfaces inside a bank', 'Moleman gold turns out to be cheese'] },
  { t: 'BLRP', name: 'Blorp Software', vola: .0058, base: 164, rank: 1, bio: 'Nobody knows what it does. Everyone has an opinion.', good: ['Blorp update actually fixes something', 'Blorp doubles users, still will not explain itself'], bad: ['Blorp update deletes the "undo" button', 'Blorp outage traced to a sandwich'] },
  { t: 'BRRR', name: 'Frostbeard Freezers', vola: .0050, base: 96, rank: 2, bio: 'Trends like a glacier: slow, then not.', good: ['Heatwave empties Frostbeard showrooms', 'Frostbeard freezer now 40% colder'], bad: ['Frostbeard freezers found to be "just boxes"', 'Snowstorm makes freezers pointless'] },
  { t: 'GLUM', name: 'Gloom & Daughters Umbrellas', vola: .0055, base: 38, rank: 3, bio: 'Rises when everyone is miserable.', good: ['Forecast: rain until further notice, cheers Gloom', 'Gloom umbrella survives hurricane, owner does too'], bad: ['Sunniest week on record devastates Gloom', 'Gloom umbrellas open indoors, luck runs out'] },
  { t: 'WIGZ', name: 'Big Wig Wigs', vola: .0082, base: 212, rank: 4, bio: 'Hair today. Gone by lunch.', good: ['Entire orchestra switches to Big Wig', 'Judges rule wigs are back'], bad: ['Gust of wind wipes out Big Wig product launch', 'Big Wig accused of selling mops'] }
];
const FLUFF = ['appoints new vice president of vibes', 'trends online, nobody knows why', 'changes its logo very slightly', 'announces plan to announce a plan'];
const TWISTS = {
  flash:  { name: 'Newsy Day', text: 'Reporters are circling. Expect a breaking headline.' },
  whale:  { name: 'Whale Watch', text: 'A big player is in town. Not every order is real.' },
  lull:   { name: 'Long Lunch', text: 'Everybody booked a long lunch. Midday will drag.' },
  power:  { name: 'Power Hour', text: 'The last hour looks wild.' },
  spread: { name: 'Fat Spread', text: 'Trading costs are doubled today. Be picky.' }
};
const BOSSES = {
  rate:    { name: 'Rate Decision Day', text: 'Calm until 2:00. Then the banker speaks and price leaps. It may not mean it.', tip: 'Save your bullets for the afternoon.' },
  squeeze: { name: 'Short Squeeze', text: 'Everyone is short and the exit is tiny. Price wants to explode upward.', tip: 'Do not stand in front of the train.' },
  chop:    { name: 'The Chop', text: 'Almost nothing works today. Trade very little.', tip: 'Best trade today might be a sandwich.' },
  crash:   { name: 'Flash Crash', text: 'Something will fall out of the sky. Fast fills, big slippage.', tip: 'Let it land before you touch it.' }
};
const BOSS_ORDER = ['rate', 'squeeze', 'chop', 'crash'];

/** Three pre-market candidates. `quality` is hidden; news strength and relative volume hint at it. */
function makePremarket(seed, o = {}) {
  const r = makeRng('pm:' + seed), pool = COMPANIES.filter(c => c.rank <= (o.rank || 0));
  const quals = r.shuffle([r.range(.72, 1), r.range(.35, .7), r.range(0, .32)]);
  return r.shuffle(pool).slice(0, 3).map((c, i) => {
    const q = quals[i], sign = o.bull || r.chance(.5) ? 1 : -1, real = q > .33;
    const relVol = Math.round((0.8 + q * 4.2 + r.range(-.45, .45)) * 10) / 10;
    const gap = sign * (real ? r.range(.012, .03) + q * .02 : r.range(.001, .012));
    const price = c.base * r.range(.8, 1.25);
    const head = real ? r.pick(sign > 0 ? c.good : c.bad) : c.name.split(' ')[0] + ' ' + r.pick(FLUFF);
    const open = Math.round(price * 100) / 100, yClose = open / (1 + gap), span = c.vola * price * r.range(5, 8), pos = r.range(.25, .75);
    return { id: i, co: c, seed: seed + '|' + c.t, q, news: real ? sign : 0, gap, relVol: Math.max(.4, relVol), headline: head, open, yHigh: yClose + span * (1 - pos), yLow: yClose - span * pos };
  });
}

function sessVol(c) { return c < 3 ? 1.5 : c < 10 ? 1.45 - (c - 3) * .06 : c < 28 ? 1.03 - (c - 10) * .017 : c < 50 ? .72 : c < 64 ? .72 + (c - 50) * .025 : 1.15; }
function sessVolume(c) { return c < 3 ? 2.2 : c < 10 ? 2 - (c - 3) * .13 : c < 28 ? 1.1 - (c - 10) * .024 : c < 50 ? .66 : c < 64 ? .68 + (c - 50) * .035 : 1.4; }

class DayBuilder {
  constructor(stock, o) {
    this.o = o; this.stock = stock; this.r = makeRng('day:' + stock.seed + (o.salt || ''));
    this.px = []; this.vol = []; this.flow = []; this.whale = []; this.jump = []; this.vwap = [];
    this.pv = 0; this.v = 0; this.f = 0; this.p = stock.open; this.atr = stock.open * stock.co.vola;
    this.events = []; this.quiet = []; this.news = []; this.fakes = []; this.w = 0;
    this.volBase = 900 + Math.floor(stock.relVol * 700);
  }
  get n() { return this.px.length; }
  get c() { return Math.floor(this.px.length / TPC); }
  get left() { return CFG.time.candles - this.px.length / TPC; }
  get vw() { return this.vwap.length ? this.vwap[this.vwap.length - 1] : this.p; }
  u() { let s = sessVol(Math.min(77, this.c)); if (this.o.twist === 'power' && this.c >= 64) s *= 1.45; if (this.o.boss === 'rate' && this.c < 52) s *= .6; return this.atr * s; }
  push(dx, vm, ft, jump) {
    if (this.n >= NT) return;
    const r = this.r, u = this.u(), st = u / 4.47;
    this.p = Math.max(this.stock.open * .2, this.p + dx);
    const q = Math.round(this.p * 100) / 100, a = Math.min(4, Math.abs(dx) / st);
    const vol = this.volBase * sessVolume(this.c) * (.72 + .35 * a) * vm * r.range(.75, 1.25);
    this.f = clamp(this.f + (ft - this.f) * .13 + r.gauss() * .045, -1, 1);
    this.px.push(q); this.vol.push(Math.round(vol)); this.flow.push(this.f); this.whale.push(this.w); this.jump.push(jump ? 1 : 0);
    this.pv += q * vol; this.v += vol; this.vwap.push(this.pv / this.v);
  }
  /** Free movement: drift per candle and sigma per candle, both in volatility units. */
  drift(ticks, mu, sig, vm, ft) { for (let i = 0; i < ticks; i++) { const u = this.u(); this.push(mu * u / TPC + this.r.gauss() * sig * u / 4.47, vm, ft); } }
  /** Guided movement that ends on a price: a Brownian bridge. */
  bridge(candles, target, sig, vm, ft) {
    let rem = Math.max(1, Math.round(candles * TPC));
    while (rem > 0 && this.n < NT) { const u = this.u(), nz = rem > 1 ? this.r.gauss() * sig * u / 4.47 * Math.sqrt((rem - 1) / rem) : 0; this.push((target - this.p) / rem + nz, vm, ft); rem--; }
  }
  align() { const m = this.n % TPC; if (m) this.drift(TPC - m, 0, .6, 1, 0); }
  hi(a, b) { let m = -Infinity; for (let i = Math.max(0, a); i < Math.min(b, this.n); i++) m = Math.max(m, this.px[i]); return m; }
  lo(a, b) { let m = Infinity; for (let i = Math.max(0, a); i < Math.min(b, this.n); i++) m = Math.min(m, this.px[i]); return m; }
  trendSign() { const b = this.vwap[Math.max(0, this.n - 12 * TPC)] || this.p; return this.p + this.vw * 2 > b * 3 ? 1 : -1; }

  idle(candles, quiet) {
    const t0 = this.n; let sign = this.dayDir();
    for (let k = 0; k < candles && this.n < NT; k++) {
      let mu = 0;
      if (this.type === 'trend' || this.type === 'reversal') mu = .13 * sign;
      else if (this.type === 'range') mu = clamp((this.stock.open - this.p) / this.u() * .05, -.3, .3);
      else mu = (k % 2 ? -.12 : .12);
      this.drift(TPC, mu, quiet ? .7 : .95, quiet ? .7 : .9, .12 * sign * (this.type === 'trend' ? 1 : 0));
    }
    if (quiet && candles >= 4) this.quiet.push({ t0, t1: this.n });
  }
  dayDir() { return this.type === 'reversal' && this.c >= this.turn ? -this.dir : this.dir; }

  pickLevel(d) { // nearest level that price could bounce from in direction d
    const u = this.u(), L = [{ p: this.stock.yHigh, n: "yesterday's high" }, { p: this.stock.yLow, n: "yesterday's low" }];
    if (this.c >= 4) { L.push({ p: this.orHi, n: 'the opening range high' }, { p: this.orLo, n: 'the opening range low' }); }
    const from = this.n - 18 * TPC, to = this.n - 3 * TPC;
    if (to > 0) L.push(d > 0 ? { p: this.lo(from, to), n: 'the earlier low' } : { p: this.hi(from, to), n: 'the earlier high' });
    const ok = L.filter(l => { const g = (this.p - l.p) * d / u; return g > .8 && g < 5; }).sort((a, b) => Math.abs(this.p - a.p) - Math.abs(this.p - b.p));
    return ok[0] || null;
  }

  /** One setup: draw its formation with the right tells, then resolve it with a true probability. */
  event(type, d, tier) {
    const r = this.r, t = [1, 1, 1], u = this.u();
    if (tier === 'decent') t[r.int(0, 2)] = 0;
    if (tier === 'trap') { t[0] = t[1] = t[2] = 0; if (r.chance(.5)) t[r.int(0, 2)] = 1; }
    this.align(); const form = this.n; let level = null, stop, F = d * .62, N = t[2] ? 0 : -d * .1;
    const fake = !t[2] && r.chance(this.o.twist === 'whale' ? .8 : .3);
    const lean = t[2] ? F : N;
    const early = () => fake ? d * .7 : 0;
    const whaleOn = () => { if (fake) this.w = 2 * d; else if (t[2] && r.chance(type === 'sr' ? .9 : .35)) this.w = d; };
    if (type === 'orb') {
      if (t[1]) d = this.stock.news || d; else if (this.stock.news) d = -this.stock.news;
      if (this.o.longOnly) d = 1;
      t[1] = this.stock.news === d ? 1 : 0; F = d * .62;
      const L = d > 0 ? this.orHi : this.orLo; level = { p: L, n: 'the opening range' };
      whaleOn(); this.bridge(r.int(1, 2), L - d * r.range(.35, .7) * u, .7, .8, early());
      if (fake) this.w = 0;
      this.bridge(1, Math.max(d * L, d * (d > 0 ? this.hi(0, this.n) : this.lo(0, this.n))) * d + d * r.range(.35, .55) * u, .45, t[0] ? r.range(2.3, 3) : r.range(.7, .95), t[2] ? F : -d * .1);
      stop = L - d * r.range(.85, 1.1) * u;
    } else if (type === 'flag') {
      const mv = r.range(2.7, 3.5) * u; whaleOn();
      this.bridge(2, this.p + d * mv, .5, r.range(1.7, 2.1), d * .3);
      const top = d > 0 ? this.hi(form, this.n) : this.lo(form, this.n), a = this.n;
      this.bridge(3, top - d * mv * r.range(.24, .34), t[0] ? .38 : .62, t[0] ? r.range(.4, .5) : r.range(1.05, 1.35), early());
      const low = d > 0 ? this.lo(a, this.n) : this.hi(a, this.n); if (fake) this.w = 0;
      this.bridge(1, top + d * r.range(.05, .2) * u, .35, t[1] ? r.range(1.9, 2.4) : r.range(.55, .75), lean);
      stop = low + d * .1 * u;
    } else if (type === 'vwap') {
      const tr = this.trendSign(); if (!this.o.longOnly) d = t[1] ? tr : -tr; else t[1] = tr === d ? 1 : 0; F = d * .62;
      if ((this.p - this.vw) * d < 1.8 * u) this.bridge(r.int(2, 3), this.vw + d * r.range(2.3, 3) * u, .6, 1.4, d * .25);
      whaleOn(); this.bridge(r.int(2, 3), this.vw + d * .25 * u, .5, .75, early()); if (fake) this.w = 0;
      const v = this.vw;
      if (t[0]) { this.bridge(.5, v - d * .45 * u, .3, 1.3, lean + 0); this.bridge(.5, v + d * .5 * u, .25, 1.7, t[2] ? d * .62 : -d * .1); }
      else this.bridge(1, v + d * .12 * u, .3, .9, t[2] ? d * .62 : -d * .1);
      level = { p: v, n: 'VWAP' }; stop = v - d * r.range(.75, .95) * u;
    } else if (type === 'sr') {
      level = this.pickLevel(d);
      if (!level) { this.bridge(2, this.p + d * 1.8 * u, .6, 1.1, 0); level = this.pickLevel(d) || { p: this.p - d * 1.8 * u, n: 'the earlier turn' }; }
      const L = level.p, gap = (this.p - L); whaleOn();
      if (t[0]) { this.bridge(1, L + gap * .42, .4, 1.2, early()); this.bridge(1, L + gap * .15, .35, .9, early()); this.bridge(1, L + d * .15 * u, .22, .7, t[2] ? d * .6 : early()); }
      else { this.bridge(1.5, L + gap * .75, .5, .8, early()); this.bridge(1.5, L + d * .1 * u, .6, 1.6, early()); }
      if (fake) this.w = 0;
      if (t[1]) { this.bridge(.5, L - d * .4 * u, .25, 1.3, lean); this.bridge(.5, L + d * .48 * u, .25, 1.6, lean); }
      else this.bridge(1, L + d * .1 * u, .3, .9, lean);
      stop = L - d * r.range(.8, 1) * u;
    } else if (type === 'fbo') {
      const cand = this.pickLevel(d); level = cand || { p: this.p - d * 1.5 * u, n: 'the recent edge' };
      const L = level.p; whaleOn(); this.bridge(2, L + d * .3 * u, .6, .9, 0);
      const b = this.n; this.fakes.push({ t: b, d: -d });
      this.bridge(1, L - d * r.range(.55, .8) * u, .4, t[0] ? r.range(.6, .8) : r.range(2.1, 2.7), fake ? d * .7 : -d * .15);
      this.bridge(1, L - d * r.range(.35, .7) * u, .45, t[0] ? .65 : 1.7, fake ? d * .7 : 0); if (fake) this.w = 0;
      const ext = d > 0 ? this.lo(b, this.n) : this.hi(b, this.n);
      if (t[1]) this.bridge(1, L + d * r.range(.5, .65) * u, .3, 1.8, lean);
      else { this.bridge(1, L - d * .1 * u, .3, .9, lean); this.bridge(1, L + d * .15 * u, .25, .9, lean); }
      stop = ext + d * .05 * u;
    } else { // exhaustion: d is the direction of the reversal
      const far = Math.max(3.2 * u - (this.vw - this.p) * d, 0), run = Math.max(3.8 * u, far + .8 * u), p0 = this.p; whaleOn();
      this.bridge(2, p0 - d * run * .35, .5, 1.1, -d * .25); this.bridge(2, p0 - d * run * .92, .45, 1.6, fake ? d * .7 : -d * .35); if (fake) this.w = 0;
      const a = this.n, base = this.p, vm = t[0] ? r.range(3.3, 4.2) : r.range(1.2, 1.5);
      if (t[1]) { this.bridge(.5, base - d * .7 * u, .3, vm, 0); this.bridge(.5, base - d * .12 * u, .25, vm, lean); }
      else this.bridge(1, base - d * 1.1 * u, .35, vm, lean);
      this.bridge(1, this.p + d * r.range(.5, .7) * u, .3, 1.4, lean);
      const ext = d > 0 ? this.lo(a, this.n) : this.hi(a, this.n); stop = ext + d * .05 * u;
    }
    const p0 = this.p, E = CFG.engine; let R = Math.abs(p0 - stop);
    if ((p0 - stop) * d <= 0) R = E.minR * u; R = clamp(R, E.minR * u, E.maxR * u); stop = p0 - d * R;
    const ev = { id: this.events.length, type, d, tier, tells: t, score: t[0] + t[1] + t[2], form, t0: this.n, p0, stop, R, level, fake, result: 'none', tEnd: NT };
    this.events.push(ev); this.w = this.w > 0 && this.w !== 2 || this.w === -1 ? this.w : 0;
    this.resolve(ev);
    return ev;
  }
  resolve(ev) {
    const E = CFG.engine, d = ev.d, R = ev.R, r = this.r, k = CFG.time.tpc;
    const u0 = this.u(); // a short calm stretch, then the move
    for (let i = 0; i < E.grace * k; i++) this.push(r.gauss() * .3 * u0 / 4.47 + (ev.p0 - this.p) * .06, .9, ev.tells[2] ? d * .5 : 0);
    const th = thetaFor(E.tierP[ev.tier]), st = R / E.kR / 4.47, mu = th * st * st / (2 * R), lean = clamp(th * .55, -.4, .4) * d;
    let done = '';
    for (let i = 0; i < E.maxResolve * k && this.n < NT; i++) {
      this.push(d * mu + r.gauss() * st, 1.25, lean); if (i > 2 * k) this.w = 0;
      const x = (this.p - ev.p0) * d / R;
      if (x >= 2) { done = 'win'; break; } if (x <= -1) { done = 'loss'; break; }
    }
    this.w = 0; ev.result = done || 'none'; ev.tEnd = this.n;
    if (done && this.n < NT) {
      const win = done === 'win', go = win ? r.chance(E.runnerP) : true, len = win ? r.int(1, 3) * k : k * .5;
      if (go) { const th2 = win ? E.runnerTheta : E.failTheta, m2 = th2 * st * st / (2 * R) * (win ? 1.5 : 1.5); for (let i = 0; i < len; i++) this.push((win ? d : -d) * m2 + r.gauss() * st * .85, 1, (win ? d : -d) * .22); }
      if (win) { const m3 = E.giveBack * st * st / (2 * R) * 2; for (let i = 0; i < k; i++) this.push(-d * m3 + r.gauss() * st * .8, .85, -d * .15); }
    }
    this.align();
  }
  newsJump(sign, size, text) {
    this.align(); const r = this.r, u = this.u(), n = 3; this.news.push({ t: this.n, text, sign });
    for (let i = 0; i < n; i++) this.push(sign * size * u / n * r.range(.85, 1.15), 5, sign * .4, true);
    this.drift(TPC - n, 0, 1.2, 2.5, 0);
  }
  chooseType() {
    const W = { trend: { flag: 4, vwap: 3, sr: 1, fbo: 1, exh: 1.2 }, range: { sr: 4, fbo: 3, vwap: .6, flag: 1, exh: .6 }, chop: { fbo: 2, sr: 2, flag: 2, vwap: 1, exh: .7 }, reversal: { exh: 2, flag: 3, vwap: 2, sr: 1.5, fbo: 1.5 } }[this.type];
    let keys = Object.keys(W); if (this.o.types) keys = keys.filter(k => this.o.types.includes(k)); if (!keys.length) keys = ['flag'];
    const last = this.events[this.events.length - 1];
    return this.r.weighted(keys, keys.map(k => W[k] * (last && last.type === k ? .35 : 1)));
  }
  chooseDir(type) {
    if (this.o.longOnly) return 1; const r = this.r, dd = this.dayDir();
    if (type === 'exh') return this.p > this.vw ? -1 : 1;
    if (this.type === 'trend' || this.type === 'reversal') return r.chance(.8) ? dd : -dd;
    if (type === 'sr' || type === 'fbo') return this.p < this.stock.open ? (r.chance(.7) ? 1 : -1) : (r.chance(.7) ? -1 : 1);
    return r.chance(.5) ? 1 : -1;
  }
  tier() { let w = CFG.engine.tierW[this.type].slice(); const q = this.stock.q; w[0] *= .6 + .8 * q; w[2] *= 1.45 - .9 * q; if (this.o.noTraps) w[2] = 0; if (this.o.boss === 'chop') w = [7, 18, 75]; if (this.o.boss === 'squeeze') w = [58, 32, 10]; return this.r.weighted(['strong', 'decent', 'trap'], w); }

  build() {
    const r = this.r, q = this.stock.q, o = this.o, N = CFG.time.candles;
    this.type = o.type || r.weighted(['trend', 'range', 'chop', 'reversal'], [30 + 30 * q, 22, 30 - 24 * q, 16]);
    this.dir = o.longOnly ? 1 : (this.stock.news && r.chance(.75) ? this.stock.news : r.chance(.5) ? 1 : -1); this.turn = r.int(32, 46);
    if (o.boss === 'chop') this.type = 'chop'; if (o.boss === 'squeeze') { this.type = 'trend'; this.dir = 1; } if (o.boss === 'rate' || o.boss === 'crash') this.type = 'range';
    this.bridge(3, this.p + r.range(-.6, .6) * this.u(), 1.05, 1, 0);
    this.orHi = this.hi(0, this.n); this.orLo = this.lo(0, this.n);
    const allow = k => !o.types || o.types.includes(k);
    const flashAt = o.practice || o.boss || o.tutorial ? -1 : o.twist === 'flash' || r.chance(CFG.engine.newsFlashP) ? r.int(20, 55) : -1;
    let first = true, flashed = false, lull = false, bossDone = false;
    if (o.practice) {
      if (o.practice !== 'orb') { this.type = 'trend'; if (r.chance(.5) && !o.longOnly) this.dir = -this.dir; this.idle(r.int(5, 9)); }
      const tier = r.chance(.5) ? r.weighted(['strong', 'decent'], [65, 35]) : 'trap';
      this.event(o.practice, o.practice === 'orb' ? (this.stock.news || 1) : this.chooseDir(o.practice), tier); this.idle(3);
      this.end = this.n;
    }
    if (o.script) for (const s of o.script) { if (s.idle) this.idle(s.idle, s.quiet); else this.event(s.type, s.d, s.tier); } if (o.script) { if (o.lesson) this.end = this.n; this.idle(Math.ceil(this.left)); }
    while (this.n < NT) {
      if (o.practice) { this.idle(1); continue; }
      if (this.left < 9 || (o.maxEvents && this.events.length >= o.maxEvents)) { this.idle(Math.ceil(this.left)); break; }
      if (o.boss === 'rate' && !bossDone) {
        if (this.c < 30 && this.events.length < 2) { this.idle(r.int(3, 6), true); this.event(this.chooseType(), this.chooseDir('flag'), r.pick(['decent', 'trap'])); continue; }
        if (this.c < 53) { this.idle(53 - this.c, true); }
        bossDone = true; const s = r.chance(.5) ? 1 : -1; this.newsJump(s, 6, s > 0 ? 'BANKER CUTS RATES! Hats thrown!' : 'BANKER RAISES RATES! Hats eaten!');
        if (r.chance(.5)) this.event('exh', -s, 'strong'); else this.event('flag', s, 'strong'); continue;
      }
      if (o.boss === 'crash' && !bossDone && this.c >= 26) {
        bossDone = true; this.newsJump(-1, 5, 'FLASH CRASH! Nobody knows why!'); this.bridge(2, this.p - 5 * this.u(), .9, 3, -.7); this.idle(1); this.event('exh', 1, 'strong'); continue;
      }
      if (flashAt > 0 && !flashed && this.c >= flashAt) { flashed = true; const s = r.chance(.5) ? 1 : -1; this.newsJump(s, r.range(2.6, 4), this.stock.co.name.split(' ')[0].toUpperCase() + (s > 0 ? ': surprise good news!' : ': surprise bad news!')); this.idle(1); continue; }
      const mid = this.c >= 28 && this.c < 50;
      let gap = first ? 0 : mid ? r.int(0, 2) : r.int(0, 1);
      if (mid && !lull) { lull = true; gap = o.twist === 'lull' ? 12 : r.int(4, 6); }
      if (this.type === 'chop') gap += r.int(0, 2);
      if (gap) this.idle(Math.min(gap, Math.floor(this.left)), mid || this.type === 'chop'); if (this.left < 9) continue;
      let type; if (first && this.c <= 10 && allow('orb') && r.chance(.85)) type = 'orb'; else type = this.chooseType();
      first = false; let d = type === 'orb' ? (this.stock.news || this.dir) : this.chooseDir(type), tier = this.tier();
      if (o.boss === 'squeeze' && type !== 'orb') { d = type === 'exh' ? -1 : 1; if (d < 0) tier = 'trap'; else if (tier === 'trap' && r.chance(.5)) tier = 'decent'; }
      if (o.boss === 'squeeze' && type === 'exh' && r.chance(.6)) { type = 'flag'; d = 1; }
      this.event(type, d, tier);
    }
    return this.finish();
  }
  finish() {
    const cs = []; for (let i = 0; i < CFG.time.candles; i++) cs.push(makeCandle(this, i, (i + 1) * TPC - 1));
    return { stock: this.stock, opts: this.o, type: this.type, dir: this.dir, atr: this.atr, px: this.px, vol: this.vol, flow: this.flow, whale: this.whale, jump: this.jump, vwap: this.vwap, candles: cs, events: this.events.filter(e => e.t0 < (this.o.endCandle || 99) * TPC - 40), quiet: this.quiet, news: this.news, fakes: this.fakes,
      orHi: this.orHi, orLo: this.orLo, yHigh: this.stock.yHigh, yLow: this.stock.yLow, end: this.end || (this.o.endCandle ? this.o.endCandle * TPC : NT), spreadMul: this.o.twist === 'spread' ? 2 : 1 };
  }
}
/** Candle i using ticks up to and including tEnd. */
function makeCandle(day, i, tEnd) {
  const a = i * TPC, b = Math.min(tEnd, a + TPC - 1, day.px.length - 1), o = a > 0 ? day.px[a - 1] : day.px[0];
  let h = o, l = o, v = 0; for (let t = a; t <= b; t++) { const p = day.px[t]; if (p > h) h = p; if (p < l) l = p; v += day.vol[t]; }
  return { o, h, l, c: day.px[b], v };
}
function generateDay(stock, opts = {}) { return new DayBuilder(stock, opts).build(); }
