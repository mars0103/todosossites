// Sons sintetizados (WebAudio). Desligado por padrão; só inicia após o clique no botão.
export class Sfx {
  constructor() { this.on = false; this.ctx = null; this.last = {}; }
  enable(v) {
    this.on = v;
    if (v && !this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.on = false; } }
    if (v && this.ctx?.state === 'suspended') this.ctx.resume();
  }
  get ok() { return this.on && this.ctx; }
  noise(dur, { type = 'bandpass', f = 2000, q = 1, gain = 0.15, att = 0.005, f2 } = {}) {
    const c = this.ctx, n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, c.currentTime + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(gain, c.currentTime + att); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(fl).connect(g).connect(c.destination); s.start();
  }
  tone(f0, f1, dur, { type = 'sine', gain = 0.12, delay = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  throttle(k, ms) { const n = performance.now(); if (n - (this.last[k] || 0) < ms) return false; this.last[k] = n; return true; }
  peel() { if (!this.ok || !this.throttle('peel', 110)) return; this.noise(0.1, { f: 3200, q: 1.2, gain: 0.12, f2: 1800 }); }
  cut() { if (!this.ok) return; this.noise(0.12, { type: 'lowpass', f: 1400, gain: 0.22 }); this.tone(190, 70, 0.14, { type: 'triangle', gain: 0.2 }); }
  pour() { if (!this.ok) return; this.noise(0.8, { type: 'lowpass', f: 900, q: 0.7, gain: 0.14, att: 0.1, f2: 500 }); }
  sprinkle() { if (!this.ok) return; for (let i = 0; i < 9; i++) setTimeout(() => this.noise(0.03, { type: 'highpass', f: 6000, gain: 0.06 }), i * 45); }
  crunch() { if (!this.ok) return; for (let i = 0; i < 5; i++) setTimeout(() => this.noise(0.05, { f: 1800, q: 2, gain: 0.1 }), i * 60); }
  pop() { if (!this.ok || !this.throttle('pop', 60)) return; this.tone(520, 820, 0.09, { gain: 0.1 }); }
  fall() { if (!this.ok) return; this.tone(300, 120, 0.12, { type: 'triangle', gain: 0.08 }); }
  done() { if (!this.ok) return; [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f * 1.01, 0.22, { gain: 0.1, delay: i * 0.09 })); }
}
