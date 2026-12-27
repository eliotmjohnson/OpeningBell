'use strict';
/* ==================================================================
   TRADE LOGIC: one session, advanced one fixed tick at a time.
   Results depend only on the day and on which tick each action landed.
   ================================================================== */
/** Typical candle size right now, from closed candles only. Visible to anyone looking at the chart. */
function visibleU(day, t) { const i = Math.floor(t / TPC); let s = 0, n = 0; for (let k = Math.max(0, i - 8); k < i; k++) { s += day.candles[k].h - day.candles[k].l; n++; } return n ? clamp(s / n / 1.6, day.atr * .45, day.atr * 2.2) : day.atr * 1.4; }

class Session {
  constructor(day, equity, o = {}) {
    this.day = day; this.start = equity; this.cash = equity; this.t = o.from || 0; this.pos = null; this.trades = []; this.inputs = []; this.locked = false; this.over = false;
    this.lossLimit = o.noLimit ? Infinity : equity * CFG.acct.dailyLoss; this.lastLossT = -9999; this.events = [];
  }
  get price() { return this.day.px[this.t]; }
  u() { return visibleU(this.day, this.t); }
  fast() { const d = this.day, a = Math.max(0, this.t - 6); return Math.min(1, Math.abs(d.px[this.t] - d.px[a]) / (d.atr * 1.6)); }
  cost() { const C = CFG.cost; return this.day.atr * this.day.spreadMul * (C.halfSpread + C.slip * (1 + C.fastMul * this.fast())); }
  openPnl() { const p = this.pos; return p ? p.dir * (this.price - p.entry) * p.shares : 0; }
  pnl() { return this.cash - this.start + this.openPnl(); }
  posR() { const p = this.pos; return p ? (p.banked + this.openPnl()) / p.risk : 0; }
  minStop() { return this.u() * CFG.stop.minU; }
  size(entry, stop, pct) { const eq = this.cash, dist = Math.abs(entry - stop); return Math.max(1, Math.floor(Math.min(eq * pct / dist, eq * CFG.acct.maxLeverage / entry))); }
  emit(type, data) { this.events.push(Object.assign({ type, t: this.t }, data)); }
  enter(dir, stop, pct) {
    if (this.pos || this.locked || this.over || this.t >= this.day.end - 2) return null;
    const entry = this.price + dir * this.cost(), min = this.minStop();
    if ((entry - stop) * dir < min) stop = entry - dir * min;
    const shares = this.size(entry, stop, pct), risk = Math.abs(entry - stop) * shares;
    this.inputs.push([this.t, 'enter', dir, stop, pct]);
    this.pos = { dir, entry, stop, stop0: stop, dist: Math.abs(entry - stop), shares, shares0: shares, risk, pct, t0: this.t, banked: 0, half: false, widened: false, moved: false, best: 0, worst: 0, fills: [{ t: this.t, p: entry, k: 'in' }], judge: null };
    this.pos.judge = judgeEntry(this, this.pos); this.emit('enter', { pos: this.pos }); return this.pos;
  }
  sellHalf() { const p = this.pos; if (!p || p.half || p.shares < 2) return false; const n = Math.floor(p.shares / 2), px = this.price - p.dir * this.cost(), g = p.dir * (px - p.entry) * n; this.inputs.push([this.t, 'half']); p.shares -= n; p.half = true; p.halfR = this.posR(); p.banked += g; this.cash += g; p.fills.push({ t: this.t, p: px, k: 'half' }); this.emit('half', { gain: g }); return true; }
  moveStop(stop) {
    const p = this.pos; if (!p) return false; const g = this.minStop() * .4, lim = this.price - p.dir * g; if ((lim - stop) * p.dir < 0) stop = lim;
    const li = this.inputs[this.inputs.length - 1]; if (li && li[1] === 'stop' && li[0] === this.t) li[2] = stop; else this.inputs.push([this.t, 'stop', stop]); p.stop = stop; p.moved = true;
    if ((p.stop0 - stop) * p.dir > p.dist * .04 && !p.widened) { p.widened = true; this.emit('widen', {}); } return true;
  }
  exit(why = 'exit') { const p = this.pos; if (!p) return null; if (why === 'exit') this.inputs.push([this.t, 'exit']); return this.close(this.price - p.dir * this.cost(), why); }
  close(px, why) {
    const p = this.pos, g = p.dir * (px - p.entry) * p.shares; this.cash += g; p.banked += g; p.fills.push({ t: this.t, p: px, k: why });
    const tr = { dir: p.dir, entry: p.entry, exit: px, stop0: p.stop0, t0: p.t0, t1: this.t, pnl: p.banked, r: p.banked / p.risk, risk: p.risk, why, best: p.best, worst: p.worst, half: p.half, halfR: p.halfR, widened: p.widened, fills: p.fills, judge: p.judge, dist: p.dist };
    this.pos = null; if (tr.pnl < 0) this.lastLossT = this.t; tr.score = scoreTrade(tr); this.trades.push(tr); this.emit('close', { trade: tr }); return tr;
  }
  step() {
    if (this.over) return; this.t++; const d = this.day, p = this.pos, x = d.px[this.t];
    if (p) {
      const m = p.dir * (x - p.entry) / p.dist; p.best = Math.max(p.best, m); p.worst = Math.min(p.worst, m);
      if ((x - p.stop) * p.dir <= 0) { // normal markets fill at the stop plus slippage; news jumps fill where price landed
        const jumped = d.jump[this.t], base = jumped ? x : p.stop; this.close(base - p.dir * this.cost() * (jumped ? 1.5 : 1), 'stop');
      } else if (this.t >= d.end - 1) this.exit('bell');
    }
    if (!this.locked && this.pnl() <= -this.lossLimit) { if (this.pos) this.exit('limit'); this.locked = true; this.emit('locked', {}); }
    if (this.t >= d.end - 1) { this.over = true; this.emit('over', {}); }
  }
}
