// Sons sintetizados (opcionais, desligados por padrão).
export class Sfx {
  constructor() { this.on = false; this.ctx = null; this.hissT = 0; this.scrapeOn = 0; }
  ensure() {
    if (!this.on) return; if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) { this.on = false; return; }
    const c = this.ctx = new A(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.6 + b * 3; }
    this.buf = buf; const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(); return { s, fl, g }; };
    this.scrape = mk('bandpass', 3200, 0.8); this.hiss = mk('highpass', 2600, 0.5);
  }
  unlock() { this.ensure(); }
  toggle() { this.on = !this.on; if (this.on) this.ensure(); else { this.set(0, 0); if (this.hiss) this.hiss.g.gain.value = 0; } return this.on; }
  set(level, tone) { if (!this.on || !this.ctx) return; const t = this.ctx.currentTime; this.scrape.g.gain.setTargetAtTime(level * 0.11, t, 0.04); this.scrape.fl.frequency.setTargetAtTime(1800 + (tone || 1) * 1500, t, 0.05); }
  hissNow(level) { if (!this.on || !this.ctx) return; this.hiss.g.gain.setTargetAtTime(0.07 * level, this.ctx.currentTime, 0.03); this.hissT = 0.12; }
  tick(dt) { if (this.hissT > 0) { this.hissT -= dt; if (this.hissT <= 0 && this.ctx) this.hiss.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); } }
  click() { if (!this.on || !this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 660; g.gain.value = 0.05; g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.13); }
  splash() { if (!this.on || !this.ctx) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; f.type = 'lowpass'; f.frequency.setValueAtTime(3500, c.currentTime); f.frequency.exponentialRampToValueAtTime(400, c.currentTime + 0.7); g.gain.setValueAtTime(0.18, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8); s.connect(f); f.connect(g); g.connect(c.destination); s.start(); s.stop(c.currentTime + 0.85); }
}
Sfx.prototype.hiss_ = null;
