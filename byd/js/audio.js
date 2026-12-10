/* audio.js: som sintético (Web Audio). Só liga após interação do usuário. */
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.on = false; this._h = null; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C(), out = this.out = ctx.createGain(); out.gain.value = this.muted ? 0 : .9; out.connect(ctx.destination);
    this.motor = ctx.createGain(); this.motor.gain.value = 0;
    const lp = this.lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 3;
    this.o1 = ctx.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = ctx.createOscillator(); this.o2.type = 'sine';
    const g1 = ctx.createGain(); g1.gain.value = .35; const g2 = ctx.createGain(); g2.gain.value = .6;
    this.o1.connect(g1).connect(lp); this.o2.connect(g2).connect(lp); lp.connect(this.motor).connect(out);
    this.o1.start(); this.o2.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = ctx.createBufferSource(); this.noise.buffer = buf; this.noise.loop = true;
    this.nf = ctx.createBiquadFilter(); this.nf.type = 'bandpass'; this.nf.frequency.value = 900; this.nf.Q.value = .6; this.ng = ctx.createGain(); this.ng.gain.value = 0;
    this.noise.connect(this.nf).connect(this.ng).connect(out); this.noise.start();
    this.on = true;
  }
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : .9, this.ctx.currentTime, .05); }
  update(speedN, throttle, slip, active) {
    if (!this.on) return; const t = this.ctx.currentTime;
    const f = 70 + speedN * 520 + throttle * 40;
    this.o1.frequency.setTargetAtTime(f, t, .05); this.o2.frequency.setTargetAtTime(f * 2.0, t, .05);
    this.lp.frequency.setTargetAtTime(500 + speedN * 1800 + throttle * 500, t, .08);
    this.motor.gain.setTargetAtTime(active ? .05 + speedN * .07 + throttle * .05 : 0, t, .08);
    this.nf.frequency.setTargetAtTime(500 + speedN * 1200, t, .1);
    this.ng.gain.setTargetAtTime(active ? Math.min(.16, speedN * .035 + slip * .12) : 0, t, .08);
  }
  horn(on) {
    if (!this.on) return;
    if (on && !this._h) {
      const c = this.ctx, g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.16, c.currentTime, .01);
      const a = c.createOscillator(), b = c.createOscillator(); a.type = b.type = 'square'; a.frequency.value = 415; b.frequency.value = 523;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; a.connect(f); b.connect(f); f.connect(g).connect(this.out); a.start(); b.start(); this._h = { g, a, b };
    } else if (!on && this._h) { const h = this._h, c = this.ctx; h.g.gain.setTargetAtTime(0, c.currentTime, .02); h.a.stop(c.currentTime + .15); h.b.stop(c.currentTime + .15); this._h = null; }
  }
  silence() { if (this.on) { this.motor.gain.setTargetAtTime(0, this.ctx.currentTime, .05); this.ng.gain.setTargetAtTime(0, this.ctx.currentTime, .05); this.horn(false); } }
  thump(v = 1) {
    if (!this.on) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(120, c.currentTime); o.frequency.exponentialRampToValueAtTime(40, c.currentTime + .25);
    g.gain.setValueAtTime(.35 * Math.min(1, v), c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .3); o.connect(g).connect(this.out); o.start(); o.stop(c.currentTime + .32);
  }
}
