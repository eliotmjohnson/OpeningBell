'use strict';
/* ==================================================================
   SAVING: localStorage when allowed, memory when not
   ================================================================== */
const SAVE_KEY = 'openingBell.v1';
let keepRun = () => { }; // set below: puts the day being played into the save, so it can never disagree with cash and streak
const Save = {
  mem: null, ok: true,
  fresh() { return { v: 1, seed: Math.floor(Math.random() * 1e9), day: 1, attempt: 0, cash: CFG.acct.start, xp: 0, rank: 0, boss: false, bossWait: 0, streak: 0, bestStreak: 0, refunds: 0, trades: [], cards: {}, goal: null, goalsDone: 0, daily: {}, lastPlayed: 0, grades: {}, dodged: 0, hat: 'none', risk: 1, live: {},
    set: { music: .5, sfx: .8, cb: false, motion: 'auto', assists: true } }; },
  load() { let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { this.ok = false; }
    const f = this.fresh(); if (d && d.v === 1) { d.set = Object.assign(f.set, d.set || {}); this.mem = Object.assign(f, d); } else this.mem = f; return this.mem; },
  write() { keepRun(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.mem)); } catch (e) { this.ok = false; } },
  reset() { const set = this.mem.set; this.mem = this.fresh(); this.mem.set = set; this.write(); return this.mem; }
};
