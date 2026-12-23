// Motor de áudio: três faixas originais sintetizadas em WebAudio, ou um arquivo local do usuário.
// Grafo: fonte -> mix -> realce de grave -> limitador -> volume -> saída
//                                             |-> passa-baixa -> analisador (envelope do grave)
//                                             |-> analisador de espectro

export const TRACKS = [
  { id: 'baile',  name: 'Paredão',    style: 'Funk', bpm: 130 },
  { id: 'trap',   name: 'Subsolo',    style: 'Trap', bpm: 140 },
  { id: 'house',  name: 'Pista Acesa', style: 'House', bpm: 124 },
];

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export class Engine {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.track = 0;
    this.volume = 0.7;
    this.muted = false;
    this.boost = false;
    this.fileName = null;
    this.env = 0; this.avg = 0; this.mid = 0; this.high = 0;
    this.lastKick = 0;
    this.listeners = new Set();
  }

  onChange(fn) { this.listeners.add(fn); }
  emit() { this.listeners.forEach(f => f(this)); }

  init() {
    if (this.ctx) return;
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.mix = ctx.createGain();
    this.shelf = ctx.createBiquadFilter();
    this.shelf.type = 'lowshelf'; this.shelf.frequency.value = 110; this.shelf.gain.value = this.boost ? 8 : 0;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -12; this.comp.knee.value = 8; this.comp.ratio.value = 8;
    this.comp.attack.value = 0.006; this.comp.release.value = 0.16;
    this.master = ctx.createGain();
    this.master.gain.value = this.gainFor();
    this.low = ctx.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = 140; this.low.Q.value = 0.7;
    this.lowAn = ctx.createAnalyser(); this.lowAn.fftSize = 1024;
    this.spec = ctx.createAnalyser(); this.spec.fftSize = 2048; this.spec.smoothingTimeConstant = 0.72;
    this.mix.connect(this.shelf).connect(this.comp).connect(this.master).connect(ctx.destination);
    this.comp.connect(this.low).connect(this.lowAn);
    this.comp.connect(this.spec);
    this.timeBuf = new Float32Array(this.lowAn.fftSize);
    this.freq = new Uint8Array(this.spec.frequencyBinCount);

    // ruído branco reaproveitado por caixa, palma e chimbal
    const n = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, n, n);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    // saturação leve para o 808 aparecer também em fones pequenos
    this.drive = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; this.drive[i] = Math.tanh(1.8 * x) / Math.tanh(1.8); }
  }

  gainFor() { return this.muted ? 0 : Math.pow(this.volume, 1.6) * 0.95; }
  applyGain() { if (this.ctx) this.master.gain.setTargetAtTime(this.gainFor(), this.ctx.currentTime, 0.03); }
  setVolume(v) { this.volume = v; if (v > 0) this.muted = false; this.applyGain(); this.emit(); }
  setMuted(m) { this.muted = m; this.applyGain(); this.emit(); }
  setBoost(b) {
    this.boost = b;
    if (this.ctx) this.shelf.gain.setTargetAtTime(b ? 8 : 0, this.ctx.currentTime, 0.04);
    this.emit();
  }

  async play() {
    this.init();
    await this.ctx.resume();
    if (this.playing) return;
    this.playing = true;
    if (this.fileName) await this.el.play();
    else this.startSeq();
    this.emit();
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    if (this.fileName) this.el.pause();
    else this.stopSeq();
    this.emit();
  }

  toggle() { return this.playing ? this.pause() : this.play(); }

  async select(i) {
    this.init();
    this.pause();
    this.fileName = null;
    this.track = i;
    await this.play();
  }

  async loadFile(file) {
    this.init();
    this.pause();
    if (!this.el) {
      this.el = new Audio();
      this.el.loop = true;
      this.ctx.createMediaElementSource(this.el).connect(this.mix);
    }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(file);
    this.el.src = this.url;
    this.fileName = file.name;
    try { await this.play(); }
    catch (e) { this.playing = false; this.fileName = null; this.emit(); throw e; }
  }

  /* ---------- sequenciador ---------- */
  startSeq() {
    const ctx = this.ctx;
    // um barramento por execução, assim a pausa corta também o que já estava agendado
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.82;
    this.bus.connect(this.mix);
    this.duck = ctx.createGain();
    this.duck.connect(this.bus);
    this.step = 0;
    this.next = ctx.currentTime + 0.06;
    this.tick();
    this.timer = setInterval(() => this.tick(), 25);
  }

  stopSeq() {
    clearInterval(this.timer);
    const bus = this.bus;
    if (!bus) return;
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
    setTimeout(() => bus.disconnect(), 200);
    this.bus = null;
  }

  tick() {
    const ahead = document.hidden ? 1.4 : 0.14;
    const sixteenth = 60 / TRACKS[this.track].bpm / 4;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.02;
    while (this.next < this.ctx.currentTime + ahead) {
      this[TRACKS[this.track].id](this.step % 16, Math.floor(this.step / 16), this.next, sixteenth);
      this.next += sixteenth;
      this.step++;
    }
  }

  env_(t, peak, attack, decay, dest) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(dest);
    return g;
  }

  kick(t, v = 1, len = 0.34, top = 150, bottom = 48) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(top, t);
    o.frequency.exponentialRampToValueAtTime(bottom, t + 0.11);
    o.connect(this.env_(t, v, 0.003, len, this.bus));
    o.start(t); o.stop(t + len + 0.05);
  }

  sub(t, note, len, v = 0.6, slideTo = null) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(hz(note), t);
    if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(hz(slideTo), t + len * 0.7);
    const sh = ctx.createWaveShaper(); sh.curve = this.drive;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.setValueAtTime(v, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(sh).connect(g).connect(this.duck);
    o.start(t); o.stop(t + len + 0.02);
  }

  noise(t, v, len, type, freq, q = 0.8) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(this.env_(t, v, 0.002, len, this.bus));
    s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }

  clap(t, v = 0.5) {
    for (let i = 0; i < 3; i++) this.noise(t + i * 0.011, v, 0.03, 'bandpass', 1500, 1.1);
    this.noise(t + 0.033, v, 0.16, 'bandpass', 1300, 0.9);
  }

  tone(t, note, len, v, type = 'sawtooth', cutoff = 2400, dest = this.duck, q = 1) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = hz(note);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q;
    f.frequency.setValueAtTime(cutoff, t);
    f.frequency.exponentialRampToValueAtTime(cutoff * 0.3, t + len);
    o.connect(f).connect(this.env_(t, v, 0.008, len, dest));
    o.start(t); o.stop(t + len + 0.05);
  }

  // "bombeada": abaixa sintetizadores e sub quando o bumbo entra
  pump(t, depth, rel) {
    this.duck.gain.setValueAtTime(depth, t);
    this.duck.gain.linearRampToValueAtTime(1, t + rel);
  }

  /* Funk 130: batida quebrada com grave seco e voz sintética */
  baile(s, bar, t, d) {
    const root = [38, 38, 41, 36][bar % 4];
    if ([0, 3, 6, 10, 12].includes(s)) { this.kick(t, s === 0 ? 1 : 0.82, 0.3, 135, 52); this.pump(t, 0.35, d * 1.8); }
    if (s === 0 || s === 10) this.sub(t, root - 12, d * (s ? 4 : 5), 0.62);
    if (s === 6) this.sub(t, root - 12, d * 2.6, 0.45);
    if (s === 4 || s === 12) this.clap(t, 0.34);
    if ([2, 7, 11, 14].includes(s)) this.kick(t, 0.22, 0.09, 420, 210);
    if (s % 2 === 0) this.noise(t, s % 4 === 2 ? 0.14 : 0.07, 0.035, 'highpass', 8000);
    if (bar % 2 === 1 && [8, 11, 14].includes(s)) {
      const n = root + 24 + (s === 11 ? 3 : s === 14 ? 7 : 0);
      this.tone(t, n, d * 1.6, 0.13, 'sawtooth', 1300, this.duck, 9);
      this.tone(t, n + 12, d * 1.2, 0.05, 'square', 2600, this.duck, 7);
    }
  }

  /* Trap 140 (meio tempo): 808 longo com slide, chimbal em rajada */
  trap(s, bar, t, d) {
    const b = bar % 4;
    const root = [30, 30, 33, 28][b];
    const kicks = b % 2 ? [0, 7, 10] : [0, 10];
    if (kicks.includes(s)) { this.kick(t, 0.95, 0.22, 170, 55); this.pump(t, 0.5, d * 1.5); }
    if (s === 0) this.sub(t, root, d * 9, 0.72);
    if (s === 10) this.sub(t, root, d * 6, 0.66, b === 3 ? root + 7 : null);
    if (s === 8) { this.clap(t, 0.46); this.noise(t, 0.3, 0.14, 'highpass', 1800); }
    if (s % 2 === 0) this.noise(t, 0.11, 0.03, 'highpass', 9000);
    if (b === 1 && s >= 12) this.noise(t + d / 2, 0.09, 0.025, 'highpass', 9500);
    if (b === 3 && s >= 14) for (let i = 0; i < 3; i++) this.noise(t + i * d / 3, 0.09, 0.02, 'highpass', 10000);
    const bell = { 0: 66, 3: 73, 6: 69, 11: 68, 14: 64 };
    if (bell[s] !== undefined && b < 3) {
      this.tone(t, bell[s], d * 3.5, 0.07, 'triangle', 5000);
      this.tone(t, bell[s] + 12, d * 2, 0.025, 'sine', 6000);
    }
  }

  /* House 124: quatro por quatro, baixo no contratempo, acordes */
  house(s, bar, t, d) {
    const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]];
    const c = chords[bar % 4];
    if (s % 4 === 0) { this.kick(t, 1, 0.3, 140, 47); this.pump(t, 0.12, d * 3); }
    if (s % 4 === 2) { this.sub(t, c[0] - 24, d * 1.8, 0.56); this.noise(t, 0.17, 0.11, 'highpass', 7500); }
    else this.noise(t, 0.035, 0.03, 'highpass', 9000);
    if (s === 4 || s === 12) this.clap(t, 0.3);
    if (s === 3 || s === 6 || s === 11) c.forEach(n => this.tone(t, n, d * 2.2, 0.052, 'sawtooth', 3200));
    if (bar % 8 >= 4 && s % 2 === 0) this.tone(t, c[(s / 2) % 4] + 12, d * 1.3, 0.04, 'square', 2200);
  }

  /* ---------- análise ---------- */
  analyse(dt, now) {
    let target = 0, mid = 0, high = 0, kick = false;
    if (this.ctx && this.playing) {
      this.lowAn.getFloatTimeDomainData(this.timeBuf);
      let sum = 0;
      for (let i = 0; i < this.timeBuf.length; i++) sum += this.timeBuf[i] * this.timeBuf[i];
      target = Math.min(1, Math.sqrt(sum / this.timeBuf.length) / 0.52);
      this.spec.getByteFrequencyData(this.freq);
      const band = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += this.freq[i]; return s / (b - a) / 255; };
      mid = band(12, 120); high = band(160, 500);
      if (target - this.avg > 0.17 && target > 0.32 && now - this.lastKick > 0.24) { this.lastKick = now; kick = true; }
    }
    const k = target > this.env ? 1 - Math.exp(-dt / 0.012) : 1 - Math.exp(-dt / 0.11);
    this.env += (target - this.env) * k;
    this.avg += (target - this.avg) * (1 - Math.exp(-dt / 0.16));
    this.mid += (mid - this.mid) * (1 - Math.exp(-dt / 0.08));
    this.high += (high - this.high) * (1 - Math.exp(-dt / 0.06));
    return { bass: this.env, mid: this.mid, high: this.high, kick };
  }
}
