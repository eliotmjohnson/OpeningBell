'use strict';
/* ==================================================================
   CONFIG: every tuning number in the game lives here
   ================================================================== */
const CFG = {
  time: { candles: 78, tpc: 20, tickMs: 96, openMin: 570, minPerCandle: 5, countdownSec: 15 },
  engine: {
    // Fed to the drift solver. Measured results sit a little lower because of time limits and overshoot.
    tierP: { strong: 0.565, decent: 0.42, trap: 0.185 },
    kR: 1.1,            // reference risk divided by per-candle sigma while a setup resolves
    maxResolve: 14,      // candles a setup may take to resolve
    minR: 1.15, maxR: 2.1, // reference risk limits, in volatility units
    grace: 0.6,          // calm candles after a trigger, so a human has time to react
    runnerP: 0.5, runnerTheta: 0.55, failTheta: 0.5,
    giveBack: 0.75,      // after a finished run, how strongly price snaps back on late chasers
    tierW: {             // strong / decent / trap weights
      trend: [44, 32, 24], range: [36, 34, 30], chop: [14, 26, 60], reversal: [40, 32, 28]
    },
    newsFlashP: 0.14
  },
  cost: { halfSpread: 0.042, slip: 0.02, fastMul: 3 }, // in ATR units
  acct: { start: 25000, refundBelow: 10000, dailyLoss: 0.03, risks: [0.005, 0.01, 0.02], maxLeverage: 4 },
  focus: { holdSec: 6, slow: 0.2, refillPerSec: 0.085 },
  stop: { minU: 0.35, maxU: 7, defaultU: 1.8 },
  judge: { early: 14, late: 56, lateR: 0.9, revengeTicks: 60, chaseU: 3.1, stopLo: 0.5, stopHi: 2.1 },
  score: { good: 40, bestTier: 15, patience: 25, multStep: 0.1, multMax: 3,
    gradeXP: { S: 120, A: 80, B: 50, C: 25, D: 10 }, grades: [['S', 91], ['A', 74], ['B', 58], ['C', 42], ['D', -1]],
    qualityW: 0.6, profitW: 0.4 },
  ranks: [0, 1800, 4500, 9000, 15000],
  cardLevels: [0, 3, 8, 16, 30]
};
const TPC = CFG.time.tpc, NT = CFG.time.candles * CFG.time.tpc;
