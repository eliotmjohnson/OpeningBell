'use strict';
/* ==================================================================
   AUDIO: everything is synthesised, and starts after the first input
   ================================================================== */
const Sound = {
  ctx: null, level: .3, target: .3, step: 0, next: 0, timer: 0, noiseBuf: null, slow: false,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = .8; const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.lp); this.lp.connect(this.master); this.fx.connect(this.master);
      const n = c.sampleRate; this.noiseBuf = c.createBuffer(1, n, n); const b = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) b[i] = Math.random() * 2 - 1;
      this.volumes(); this.next = c.currentTime + .1; this.timer = setInterval(() => this.pump(), 70); if (c.state !== 'running') c.resume().catch(() => {}); } catch (e) { this.ctx = null; }
  },
  volumes() { if (!this.ctx) return; const s = Save.mem.set; this.mus.gain.value = s.music * .5; this.fx.gain.value = s.sfx; },
  hide(h) { if (!this.ctx) return; (h ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); },
  setSlow(on) { if (this.ctx && on !== this.slow) { this.slow = on; this.lp.frequency.setTargetAtTime(on ? 700 : 9000, this.ctx.currentTime, .08); } },
  tone(f, dur, type = 'square', vol = .2, to = 0, at = 0, out) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out || this.fx); o.start(t); o.stop(t + dur + .03); },
  hiss(dur, freq, vol = .2, at = 0, out, type = 'bandpass') { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(out || this.fx); s.start(t, Math.random() * .5, dur + .05); },
  play(n, a) {
    if (!this.ctx) return; const T = (...x) => this.tone(...x);
    switch (n) {
      case 'click': T(520, .06, 'triangle', .25, 760); break;
      case 'hold': T(300, .16, 'sine', .3, 150); this.hiss(.2, 500, .1); break;
      case 'cancel': T(320, .12, 'triangle', .2, 200); break;
      case 'enter': T(150, .2, 'sine', .7, 48); this.hiss(.07, 1800, .35); T(880, .05, 'square', .08, 0, .07); T(1320, .05, 'square', .07, 0, .11); break;
      case 'stopmove': T(700, .03, 'square', .05); break;
      case 'r': { const b = [392, 494, 587, 698, 784][Math.min(a - 1, 4)]; [1, 1.26, 1.5].forEach((m, i) => T(b * m, .16, 'triangle', .28, 0, i * .055)); break; }
      case 'half': [784, 1175].forEach((f, i) => T(f, .1, 'square', .13, 0, i * .06)); this.hiss(.05, 5000, .12, .06); break;
      case 'exit': T(600, .12, 'triangle', .3, 300); T(900, .08, 'triangle', .2, 0, .08); break;
      case 'stop': T(420, .26, 'triangle', .3, 110); T(95, .22, 'sine', .5, 60, .22); T(180, .09, 'square', .07, 240, .3); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, .2, 'square', .11, 0, i * .07)); [262, 392].forEach(f => T(f, .7, 'triangle', .2, 0, .1)); this.hiss(.5, 7000, .1, .3); break;
      case 'streak': [660, 880, 1100].forEach((f, i) => T(f, .08, 'sine', .25, 0, i * .05)); break;
      case 'break': T(330, .2, 'sawtooth', .1, 165); T(165, .25, 'triangle', .2, 90, .1); break;
      case 'patience': [587, 740, 880].forEach((f, i) => T(f, .3, 'sine', .16, 0, i * .09)); break;
      case 'bell': for (let i = 0; i < 3; i++) { [1046, 2093, 2790, 3520].forEach((f, k) => T(f, .7, 'sine', .22 / (k + 1), 0, i * .2)); } break;
      case 'tick': T(a ? 1200 : 900, .04, 'square', .13); break;
      case 'news': [880, 880, 1175].forEach((f, i) => T(f, .09, 'sawtooth', .13, 0, i * .11)); break;
      case 'lock': T(220, .3, 'sawtooth', .15, 110); this.hiss(.12, 300, .5, .25); break;
      case 'stamp': T(110, .18, 'sine', .8, 45); this.hiss(.09, 900, .4); break;
      case 'promo': [523, 523, 523, 698, 880, 1047].forEach((f, i) => T(f, .22, 'square', .12, 0, i * .11)); break;
    }
  },
  pump() { // music scheduler: layers fade in as volatility rises
    const c = this.ctx; if (!c || c.state !== 'running') return; this.level += (this.target - this.level) * .04; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    const six = 60 / 108 / 4; while (this.next < c.currentTime + .22) { this.note(this.step, this.next - c.currentTime); this.next += six * (this.step % 2 ? .82 : 1.18); this.step = (this.step + 1) % 128; }
  },
  note(s, at) {
    if (Save.mem.set.music <= 0) return; at = Math.max(0, at); const L = this.level, bar = Math.floor(s / 16) % 8, q = s % 16, o = this.mus, on = (a, w = .2) => clamp((L - a) / w, 0, 1);
    const roots = [131, 110, 147, 98, 131, 110, 87.3, 98], R = roots[bar], minor = bar === 1 || bar === 2 || bar === 5, ch = [1, minor ? 1.189 : 1.26, 1.498];
    if ([0, 6, 8, 14].includes(q)) this.tone(R * (q === 14 ? 1.5 : 1), .22, 'triangle', .34, 0, at, o);
    const h = on(.18); if (h && [4, 12].includes(q)) ch.forEach(m => this.tone(R * 2 * m, .1, 'square', .055 * h, 0, at, o));
    const hat = on(.3); if (hat && q % 2 === 0) this.hiss(.035, 8000, .1 * hat * (q % 4 ? .6 : 1), at, o, 'highpass');
    const dr = on(.45); if (dr) { if (q === 0 || q === 10) this.tone(120, .13, 'sine', .55 * dr, 45, at, o); if (q === 4 || q === 12) this.hiss(.1, 1700, .28 * dr, at, o); }
    const ld = on(.64); if (ld) { const mel = [1, 0, 1.5, 0, 2, 1.5, 0, 1.26, 0, 1.5, 0, 2, 0, 2.52, 2, 0][q]; if (mel) this.tone(R * 4 * (mel === 1.26 && minor ? 1.189 : mel === 2.52 && minor ? 2.378 : mel), .1, 'triangle', .13 * ld, 0, at, o); }
  }
};
