// Sons sintetizados (WebAudio). Desligado por padrão.
export class Sfx {
  constructor() { this.on = false; this.ctx = null; this.vol = 0.6; }
  _ctx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.master.gain.value = this.vol;
    return this.ctx;
  }
  setOn(v) { this.on = v; if (v) { this._ctx(); this.beep(880, 0.06, 'square', 0.12); } }
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  beep(f = 1200, d = 0.05, type = 'square', g = 0.1, slide = 0) {
    if (!this.on) return; const c = this._ctx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a); a.connect(this.master); o.start(t); o.stop(t + d + 0.02);
  }
  click() { this.beep(1500, 0.035, 'square', 0.08); }
  nav() { this.beep(980, 0.04, 'triangle', 0.1); }
  ok() { this.beep(660, 0.07, 'square', 0.1); setTimeout(() => this.beep(990, 0.09, 'square', 0.1), 70); }
  back() { this.beep(520, 0.09, 'triangle', 0.1, -200); }
  power(up = true) { this.beep(up ? 220 : 600, 0.5, 'sawtooth', 0.06, up ? 1400 : -520); }
  noise(d = 0.28, g = 0.12) {
    if (!this.on) return; const c = this._ctx(); if (!c) return;
    const n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.6;
    s.buffer = buf; a.gain.value = g; s.connect(f); f.connect(a); a.connect(this.master); s.start();
  }
}
