'use strict';
/* ==================================================================
   GAME: screens, input, teaching and progression
   ================================================================== */
const $ = id => document.getElementById(id);
const RANKS = ['Bedroom Trader', 'Prop Desk Rookie', 'Desk Trader', 'Senior Trader', 'Floor Legend'];
const PERKS = [null, { stock: 'BLRP', tool: 'Candle timer', toolText: 'a small pie that fills as each candle finishes', hat: 'Dealer visor' }, { stock: 'BRRR', tool: 'Volume average', toolText: 'a line that shows what normal volume looks like', hat: 'Big headphones' }, { stock: 'GLUM', tool: 'Stretch bands', toolText: 'dotted lines that show when price is far from VWAP', hat: 'Top hat' }, { stock: 'WIGZ', tool: 'The Floor', toolText: 'your name on the wall and a bell of your own', hat: 'Crown' }];
const UNLOCK_DAY = { orb: 1, flag: 2, sr: 3, vwap: 4, fbo: 5, exh: 6 };
const LINES = {
  open: ['Bell rang. No rush. I have been waiting since 1974.', 'Market is open. So is my sandwich.', 'First one to panic buys lunch.', 'Coffee first. Then candles.'],
  win2: ['Look at you, letting it run.', 'That is how rent gets paid.', 'Frame that one.', 'Smooth. I almost blinked.'],
  win: ['Money is money.', 'Small and tidy.', 'I will allow it.'],
  loss: ['One loss. Planned. Paid. Next.', 'The stop did its job. Tip it.', 'Lost a finger, kept the hand.', 'That is what the red box was for.'],
  none: ['What was that one called? I have no name for it.', 'You traded. The chart did not ask you to.', 'Bored is not a setup.'],
  trapped: ['It looked at you funny and you bought it dinner.', 'No volume, no friends, no trade.'],
  chase: ['The bus left. You ran after it. In traffic.'], revenge: ['The market does not know you are angry.'],
  widen: ['Moving the stop? The loss is just getting bigger shoes.'],
  quiet: ['Nothing to do. You are doing it well.', 'This is the job, too.', 'Paint dries. We watch.', 'My shell moves more than this.'],
  lock: ['Down 3%. Desk rule: hands off. I hid your mouse.', 'That is the daily limit. Go hug a plant.'],
  patience: ['Best trade of the day, that.', 'Sitting still is a position.'],
  final: ['Fifteen seconds. Wrap it up.'], half: ['Banked some. Now it is on the house.']
};
const GOALS = [
  { id: 'streak', n: 2, t: n => `Build a discipline streak of ${n}` }, { id: 'half', n: 1, t: () => 'Sell half of a winning trade' }, { id: 'gradeB', n: 1, t: () => 'Finish a day graded B or better' },
  { id: 'setup:flag', n: 2, t: n => `Take ${n} real Flags` }, { id: 'streak', n: 4, t: n => `Build a discipline streak of ${n}` }, { id: 'dodge', n: 2, t: n => `Sit out ${n} traps`, day: 5 },
  { id: 'r3', n: 1, t: () => 'Ride one trade to 3R' }, { id: 'setup:vwap', n: 2, t: n => `Take ${n} real VWAP bounces`, day: 4 }, { id: 'green', n: 2, t: n => `Finish ${n} days in profit` },
  { id: 'setup:orb', n: 2, t: n => `Take ${n} real opening breakouts` }, { id: 'few', n: 1, t: () => 'Finish in profit with 3 trades or fewer' }, { id: 'setup:fbo', n: 2, t: n => `Take ${n} real failed breakouts`, day: 5 },
  { id: 'dodge', n: 4, t: n => `Sit out ${n} traps`, day: 5 }, { id: 'setup:sr', n: 2, t: n => `Take ${n} real level bounces`, day: 3 }, { id: 'gradeA', n: 1, t: () => 'Finish a day graded A or better' }, { id: 'setup:exh', n: 1, t: () => 'Take a real exhaustion reversal', day: 6 }, { id: 'streak', n: 7, t: n => `Build a discipline streak of ${n}` }
];
let S = Save.load(), mode = 'title', run = null, paused = false, aim = null, dragStop = null, dragAim = null, lastFrame = 0, mouse = { x: 0, y: 0, moved: 0, inside: false }, sayUntil = 0, sayPrio = 0, bandUntil = 0, pre = null, uiKey = '';
const pickLine = k => LINES[k][Math.floor(Math.random() * LINES[k].length)];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const unlocked = k => S.day > UNLOCK_DAY[k] || S.day === UNLOCK_DAY[k];
const cardOf = k => S.cards[k] || (S.cards[k] = { n: 0, w: 0, r: 0, good: 0, seen: 0, pr: 0, pn: 0 });
const cardLevel = k => { const g = (S.cards[k] || {}).good || 0; let l = 0; CFG.cardLevels.forEach((x, i) => { if (g >= x) l = i; }); return l; };
const mult = () => Math.min(CFG.score.multMax, 1 + S.streak * CFG.score.multStep);

function motionSetting() { const m = S.set.motion; let sys = false; try { sys = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { } calm = m === 'on' || (m === 'auto' && sys); document.body.classList.toggle('motion', !calm); }
function applySettings() { setPalette(S.set.cb); motionSetting(); Sound.volumes(); Desk.key = ''; }
function show(id) { mode = { title: 'title', pre: 'pre', game: 'live', recap: 'recap', menu: 'menu' }[id]; for (const s of ['title', 'pre', 'game', 'recap', 'menu']) $(s).classList.toggle('on', s === id); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
function overlay(html) { $('panel').innerHTML = html; $('over').classList.add('on'); }
function closeOverlay() { $('over').classList.remove('on'); }
const overlayOn = () => $('over').classList.contains('on');
function say(t, prio = 1, sec = 3.4) { const now = performance.now(); if (now < sayUntil && prio < sayPrio) return; sayPrio = prio; sayUntil = now + sec * 1000; const b = $('bubble'); if (b.textContent !== t) b.textContent = t; b.classList.add('on'); }
function band(t, cls = '', sec = 2.6) { const b = $('band'); b.firstElementChild.textContent = t; b.className = 'on ' + cls; bandUntil = performance.now() + sec * 1000; }

/* ---- goals and experience ---- */
function currentGoal() { if (!S.goal) { let i = S.goalsDone, guard = 0; while (guard++ < 40) { const g = GOALS[i % GOALS.length]; if ((g.day || 1) <= S.day && !(g.id === 'streak' && S.streak >= g.n)) break; i++; } S.goal = { i: i % GOALS.length, have: 0, at: i }; if (GOALS[S.goal.i].id === 'streak') S.goal.have = Math.min(S.streak, GOALS[S.goal.i].n); } return S.goal; }
function goalText() { const g = currentGoal(), G = GOALS[g.i]; return { text: G.t(G.n), have: Math.min(g.have, G.n), n: G.n, frac: Math.min(1, g.have / G.n) }; }
function goalHit(id, v = 1, set) { if (!run || run.kind !== 'career') return; const g = currentGoal(), G = GOALS[g.i]; if (G.id !== id || g.have >= G.n) return; g.have = set ? Math.max(g.have, v) : g.have + v; if (g.have >= G.n) { run.xp += 60; run.goalDone = G.t(G.n); band('Goal done: ' + G.t(G.n) + '  +60 XP', 'good', 3); Sound.play('streak'); } }
function addXP(v) { if (run) run.xp += Math.round(v); }
