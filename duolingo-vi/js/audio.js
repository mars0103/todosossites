/* Áudio 100% sintetizado (Web Audio). Efeitos ligados por clique; rádio desligado por padrão. */
(function (G) {
  'use strict';
  let ctx = null, master = null, sfxBus = null, radioBus = null;
  const A = G.audio = { sfxOn: false, radioOn: false };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
    radioBus = ctx.createGain(); radioBus.gain.value = 0.0; radioBus.connect(master);
    return true;
  }
  A.setSfx = function (on) { A.sfxOn = !!on; if (on) ensure(); };
  A.unlock = ensure;

  function tone(f, t0, dur, type, vol, dest, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxBus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, hp, dest) {
    const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 6000;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxBus); s.start(t0);
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12);

  const sfx = {
    star(i) { const t = ctx.currentTime; tone(N(64 + i * 2), t, 0.22, 'square', 0.12); tone(N(76 + i * 2), t + 0.04, 0.3, 'triangle', 0.1); },
    click() { const t = ctx.currentTime; tone(520, t, 0.07, 'triangle', 0.12, null, 760); },
    select() { const t = ctx.currentTime; tone(420, t, 0.06, 'triangle', 0.1); },
    ok() { const t = ctx.currentTime; [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.07, 0.25, 'triangle', 0.16)); },
    bad() { const t = ctx.currentTime; tone(180, t, 0.28, 'sawtooth', 0.14, null, 110); tone(150, t + 0.12, 0.3, 'square', 0.08, null, 90); },
    passed() {
      const t = ctx.currentTime;
      [[60, 0], [64, .12], [67, .24], [72, .36]].forEach(([n, d]) => { tone(N(n), t + d, 1.4, 'sawtooth', 0.07); tone(N(n + 12), t + d, 1.2, 'triangle', 0.09); });
      [84, 88, 91, 96].forEach((n, i) => tone(N(n), t + 0.55 + i * 0.09, 0.5, 'triangle', 0.1));
    },
    failed() { const t = ctx.currentTime; [67, 63, 60, 55].forEach((n, i) => tone(N(n), t + i * 0.22, 0.5, 'sawtooth', 0.1, null, N(n) * 0.97)); },
    notif() { const t = ctx.currentTime; tone(N(88), t, 0.25, 'sine', 0.14); tone(N(95), t + 0.11, 0.35, 'sine', 0.12); },
    coin() { const t = ctx.currentTime; tone(N(83), t, 0.08, 'square', 0.08); tone(N(88), t + 0.07, 0.3, 'square', 0.08); },
    siren() { const t = ctx.currentTime; tone(620, t, 0.7, 'sine', 0.05, null, 820); tone(820, t + 0.7, 0.7, 'sine', 0.05, null, 620); },
    start() { const t = ctx.currentTime; [48, 55, 60, 64].forEach((n, i) => tone(N(n), t + i * 0.09, 0.9, 'sawtooth', 0.06)); noise(t, 0.4, 0.05, 3000); },
    honk() { const t = ctx.currentTime; tone(330, t, 0.18, 'square', 0.07); tone(415, t, 0.18, 'square', 0.07); }
  };
  A.play = function (name, arg) { if (!A.sfxOn || !ensure()) return; try { sfx[name](arg); } catch (e) { } };

  /* ---------- rádio retrowave sintetizado: 98 bpm, Am - F - C - G ---------- */
  const bpm = 98, step = 60 / bpm / 4; // semicolcheia
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const roots = [33, 29, 36, 31];
  let nextT = 0, stepIdx = 0, timer = null;
  function sched() {
    while (nextT < ctx.currentTime + 0.3) {
      const s = stepIdx % 64, bar = Math.floor(s / 16) % 4, k = s % 16, t = nextT;
      // baixo (colcheias)
      if (k % 2 === 0) tone(N(roots[bar] + (k % 8 === 6 ? 12 : 0)), t, step * 1.9, 'sawtooth', 0.1, radioBus);
      // arpejo
      const ch = chords[bar]; const nn = ch[(k >> 1) % 3] + 12 + (k >= 8 ? 12 : 0);
      if (k % 2 === 0 || k % 4 === 3) tone(N(nn), t, step * 1.5, 'square', 0.035, radioBus);
      // bumbo / caixa / chimbal
      if (k % 4 === 0) tone(110, t, 0.2, 'sine', 0.3, radioBus, 40);
      if (k === 4 || k === 12) { noise(t, 0.18, 0.12, 1800, radioBus); tone(200, t, 0.1, 'triangle', 0.06, radioBus); }
      if (k % 2 === 1) noise(t, 0.05, 0.035, 7000, radioBus);
      // pad no começo de cada compasso
      if (k === 0) ch.forEach(n => { tone(N(n), t, step * 15, 'sawtooth', 0.018, radioBus); tone(N(n) * 1.004, t, step * 15, 'sawtooth', 0.018, radioBus); });
      nextT += step; stepIdx++;
    }
  }
  A.setRadio = function (on) {
    A.radioOn = !!on;
    if (on) {
      if (!ensure()) return;
      if (!timer) { nextT = ctx.currentTime + 0.05; stepIdx = 0; timer = setInterval(sched, 80); }
      radioBus.gain.cancelScheduledValues(ctx.currentTime); radioBus.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.6);
    } else if (ctx) {
      radioBus.gain.cancelScheduledValues(ctx.currentTime); radioBus.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.4);
      setTimeout(() => { if (!A.radioOn && timer) { clearInterval(timer); timer = null; } }, 600);
    }
  };

  /* fala (speechSynthesis) opcional */
  A.speak = function (text, lang) {
    if (!('speechSynthesis' in window)) return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.85;
      const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
      if (v) u.voice = v; speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  };
})(window.G);
