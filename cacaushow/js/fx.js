/* Efeitos: partículas douradas, confete, ondas e sons */
(function () {
  const cv = document.getElementById('fx'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, P = [], R = [], run = false, last = 0;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  addEventListener('resize', size);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const GOLD = ['#ffd27a', '#ffa600', '#fff1c7', '#e0b05a'];
  const CONF = ['#e8505b', '#f6c142', '#4fb0c6', '#ff8fb1', '#fff1c7', '#ffa600'];
  function kick() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
  function burst(x, y, n, scale) {
    n = n || 16; scale = scale || 1;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), v = rnd(90, 300) * scale;
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80 * scale, l: 0, t: rnd(0.45, 0.9), s: rnd(2.5, 5.5) * scale, c: GOLD[i % 4], k: i % 4 === 0 ? 1 : 0, r: rnd(0, 6) });
    }
    R.push({ x, y, l: 0, t: 0.5, m: 70 * scale });
    kick();
  }
  function confetti(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = rnd(-2.6, -0.5), v = rnd(260, 620);
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, t: rnd(1.1, 1.9), s: rnd(5, 9), c: CONF[i % CONF.length], k: 2, r: rnd(0, 6), vr: rnd(-9, 9), g: 780 });
    }
    kick();
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (let i = R.length - 1; i >= 0; i--) {
      const q = R[i]; q.l += dt; const u = q.l / q.t; if (u >= 1) { R.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - u) * 0.8; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3 * (1 - u) + 0.5;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, q.m * (0.2 + u * 0.9), q.m * (0.2 + u * 0.9) * 0.45, 0, 0, 6.283); ctx.stroke();
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.l += dt; const u = p.l / p.t; if (u >= 1) { P.splice(i, 1); continue; }
      p.vy += (p.g || 520) * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += (p.vr || 3) * dt;
      ctx.globalAlpha = u > 0.65 ? 1 - (u - 0.65) / 0.35 : 1; ctx.fillStyle = p.c;
      if (p.k === 1) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s, -0.7, p.s * 2, 1.4); ctx.fillRect(-0.7, -p.s, 1.4, p.s * 2); ctx.restore(); }
      else if (p.k === 2) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - u * 0.5), 0, 6.283); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (P.length || R.length) requestAnimationFrame(loop); else { run = false; ctx.clearRect(0, 0, W, H); }
  }

  /* som */
  let actx = null, on = false;
  function tone(f, d, type, vol, slide, delay) {
    if (!on || !actx) return;
    const t = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const sfx = {
    pick() { tone(520, 0.08, 'triangle', 0.08, 220); },
    land() { tone(190, 0.16, 'sine', 0.24, -90); tone(980, 0.12, 'triangle', 0.07, 400, 0.02); tone(1560, 0.2, 'sine', 0.04, 0, 0.05); },
    pop() { tone(420, 0.1, 'triangle', 0.1, -200); },
    lid() { tone(110, 0.22, 'sine', 0.3, -50); tone(70, 0.3, 'sine', 0.25, -20, 0.03); },
    bow() { [660, 880, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.07)); },
    ding() { tone(880, 0.12, 'square', 0.04); tone(1320, 0.18, 'square', 0.04, 0, 0.07); }
  };
  function toggle() {
    on = !on;
    if (on && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { on = false; } }
    if (on) sfx.ding();
    return on;
  }
  window.CSFX = { size, burst, confetti, sfx, toggle };
  size();
})();
