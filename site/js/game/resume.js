'use strict';
/* ---- leaving a day and coming back ----
   A day in progress lives in S.live[kind]. The market is rebuilt from its stock, and the session and run fields are copied back.
   A lesson is a paused generator, which cannot be saved, so its steps are logged as [tick, trade inputs so far, answer, aiming] and replayed. */
const KEEP = ['xp', 'goalDone', 'lastR', 'newsSeen', 'focus', 'idleT', 'countdown', 'log'];
let replaying = false;
keepRun = () => {
  const r = run; if (!r || r.over || replaying || r.kind === 'practice') return; const { day, events, ...s } = r.s, x = {}; for (const k of KEEP) x[k] = r[k];
  S.live[r.kind] = JSON.parse(JSON.stringify({ day: S.day, date: r.date, stock: r.stock, o: r.o, px: r.s.price, s, x, done: [...r.done], patience: r.patience.map(p => ({ kind: p.kind, msg: p.msg, ev: p.ev && p.ev.id })) }));
};
function saved(kind) { const L = S.live[kind]; return L && (kind === 'daily' ? L.date === today() : L.day === S.day) ? L : null; }
/** Puts the player back where they left. Returns false if a game update changed that day's market. */
function resumeDay(kind) {
  const L = saved(kind); if (!L) return false; const day = generateDay(L.stock, L.o); if (day.px[L.s.t] !== L.px) { delete S.live[kind]; return false; }
  openDay(kind, L.stock, L.o, day); const r = run, s = r.s; if (r.coach) replayCoach(L); Object.assign(s, L.s); s.events = []; Object.assign(r, L.x);
  r.date = L.date; r.done = new Set(L.done); r.patience = L.patience.map(p => ({ ...p, ev: day.events.find(e => e.id === p.ev) })); uiKey = ''; side(); if (!r.coach) band('Welcome back!', 'good', 2); return true;
}
function replayCoach(L) {
  const s = run.s, I = L.s.inputs; let k = 0; s.cash = s.start = L.s.start; s.lossLimit = L.s.lossLimit; replaying = true;
  try {
    for (const [t, n, v, aiming] of L.x.log) {
      while (s.t < t || k < n) { if (k < n && I[k][0] <= s.t) { const [, what, ...a] = I[k++]; if (what === 'enter') s.enter(...a); else if (what === 'half') s.sellHalf(); else if (what === 'stop') s.moveStop(...a); else s.exit(); } else s.step(); }
      aim = aiming ? {} : null; if (run.coach) coachNext(v);
    }
  } finally { aim = null; replaying = false; }
}
function begin(r) { run = Object.assign({ acc: 0, frac: 0, focus: 1, xp: 0, patience: [], done: new Set(), lastR: 0, countdown: 99, seenHint: -1, newsSeen: 0, idleT: 0, mood: 0 }, r); aim = null; dragStop = null; dragAim = null; paused = false; uiKey = ''; run.lesson = !!run.coach; coachOffUI(); $('game').classList.toggle('lesson', run.lesson); for (const k of [1, 2]) $('game').classList.toggle('lv' + k, run.lesson && S.day === k); Chart.reset(); Desk.parts = []; $('bubble').classList.remove('on'); sayUntil = 0; $('band').className = ''; show('game'); closeOverlay(); riskButtons(); side(); }
