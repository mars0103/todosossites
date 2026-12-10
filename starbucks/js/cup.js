// Renderer 2D do copo Starbucks: camadas de líquido, gelo, chantilly em lobos, caldas, toppings, tampa, canudo e nome à mão.
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOutBack = t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOut = t => 1 - Math.pow(1 - t, 3);
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
function mixc(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((x, i) => Math.round(x * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join(''); }

const GREEN = '#00704A', DGREEN = '#1E3932';

export class Cup {
  constructor(canvas, opts = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', { alpha: true });
    this.opts = opts; this.t = 0; this.spec = null; this.key = null;
    this.sz = 0.5; this.szT = 0.5;
    this.bands = new Map(); this.order = [];
    this.slosh = 0; this.sloshP = 0;
    this.ice = []; this.fruit = []; this.parts = []; this.steam = [];
    this.cream = { n: 0, lobes: [], bag: 0, bagX: 0 };
    this.drz = []; this.stripes = { col: null, p: 0, cols: [] };
    this.tops = { granulado: [], chip: [], canela: [], cacau: [], biscoito: [] };
    this.lidT = 0; this.lidOn = false;
    this.ink = { lines: [], pen: null };
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.shake = 0;
    this.ready = false;
    this.siren = new Image(); this.siren.src = opts.siren || 'img/siren.png';
    this.speck = this._speckPattern();
    this.dpr = 1; this.W = 600; this.H = 900;
    this.resize();
  }
  _speckPattern() {
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); const r = rng(7);
    for (let i = 0; i < 160; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.55)' : 'rgba(60,30,10,.35)'; const s = .6 + r() * 1.6; x.beginPath(); x.arc(r() * 96, r() * 96, s, 0, TAU); x.fill(); }
    return this.ctx.createPattern(c, 'repeat');
  }
  resize() {
    const r = this.cv.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.dpr = dpr; this.cw = w; this.ch = h;
    const VH = this.opts.vh || 840; this.k = Math.min(w / 600, h / VH) * (this.opts.zoom || 1);
    this.ox = (w - 600 * this.k) / 2; this.oy = (h - VH * this.k) / 2 - (this.opts.top === undefined ? 60 : this.opts.top) * this.k;
  }

  // ---------- estado vindo da UI ----------
  setSpec(spec) {
    const prev = this.spec; this.spec = spec;
    const reset = !prev || prev.key !== spec.key;
    this.szT = spec.sz;
    if (reset) this._reset(spec);
    // camadas
    const sum = spec.bands.reduce((a, b) => a + b.w, 0);
    const ids = new Set();
    spec.bands.forEach((b, i) => {
      ids.add(b.id); let s = this.bands.get(b.id);
      if (!s) { s = { id: b.id, cur: 0, v: 0, started: false }; this.bands.set(b.id, s); }
      s.kind = b.kind; s.col = b.col; s.col2 = b.col2 || b.col; s.frac = b.w / sum;
    });
    for (const id of [...this.bands.keys()]) if (!ids.has(id)) { const s = this.bands.get(id); s.frac = 0; s.dying = true; }
    this.order = spec.bands.map(b => b.id);
    // chantilly
    const want = spec.cream === 0 ? 0 : spec.cream === 1 ? 3 : 5;
    while (this.cream.lobes.length > want) this.cream.lobes.pop();
    this.cream.want = want;
    // caldas
    const ids2 = spec.drizzles.map(d => d.id);
    this.drz = this.drz.filter(d => ids2.includes(d.id));
    spec.drizzles.forEach((d, i) => { if (!this.drz.find(x => x.id === d.id)) this.drz.push({ id: d.id, col: d.col, p: 0, started: false, seed: 11 + this.drz.length * 7 + i * 3 }); });
    this.stripes.col = spec.stripes; if (!spec.stripes) this.stripes.p = 0;
    // toppings (quantidade visual por tipo)
    const wantTop = { granulado: spec.tops.granulado * 38, chip: spec.tops.chip * 9, canela: spec.tops.canela * 70, cacau: spec.tops.cacau * 70, biscoito: (spec.tops.biscoito || 0) * 30 };
    for (const k of Object.keys(wantTop)) {
      const arr = this.tops[k];
      while (arr.length > wantTop[k]) arr.pop();
      const r = rng(arr.length * 31 + k.length * 101 + 5);
      while (arr.length < wantTop[k]) arr.push({ u: (r() * 2 - 1), v: r(), rot: r() * TAU, s: .6 + r() * .7, c: r(), state: 'wait', y: 0, vy: 0, delay: r() * 0.5, off: r() });
    }
    // tampa
    this.lidOn = spec.lid;
    // tinta
    this._syncInk(spec);
  }
  _reset(spec) {
    this.bands = new Map(); this.drz = []; this.cream.lobes = []; this.cream.n = 0; this.stripes.p = 0;
    Object.keys(this.tops).forEach(k => this.tops[k] = []);
    this.ice = []; this.fruit = []; this.parts = []; this.iceDone = false; this.fruitDone = false;
    this.slosh = 0.6; this.lidT = 0;
    this.ink.lines.forEach(l => l.chars.forEach(c => c.t0 = this.t + 0.5 + Math.random() * 0.2));
  }

  // ---------- tinta (nome à mão) ----------
  _syncInk(spec) {
    const lines = [{ key: 'name', text: spec.name || '', big: true }];
    (spec.notes || []).slice(0, 2).forEach((n, i) => lines.push({ key: 'n' + i, text: n.toUpperCase(), big: false }));
    const old = this.ink.lines;
    const out = lines.map((ln, i) => {
      const o = old.find(x => x.key === ln.key);
      const chars = [];
      const prev = o ? o.chars : [];
      let delay = 0;
      for (let j = 0; j < ln.text.length; j++) {
        const ch = ln.text[j];
        if (prev[j] && prev[j].c === ch) chars.push(prev[j]);
        else { chars.push({ c: ch, t0: this.t + (this._inkBase || 0.1) + delay, r: (Math.random() - .5) * .09, dy: (Math.random() - .5) * 3 }); delay += 0.075; }
      }
      return { ...ln, chars, squig: o ? o.squig : { t0: this.t + 2.0 } };
    });
    this.ink.lines = out;
    this._inkBase = 0.1;
  }

  kick(a = 1) { this.slosh = Math.min(1.4, this.slosh + a); }

  // ---------- geometria ----------
  geom() {
    const s = this.sz, hot = this.spec ? this.spec.hot : false;
    const g = {};
    g.cx = 300; g.botY = 830; g.hot = hot;
    g.topHW = hot ? lerp(130, 146, s) : lerp(128, 148, s);
    g.botHW = hot ? lerp(92, 104, s) : lerp(92, 106, s);
    g.height = lerp(500, 640, s); g.rimY = g.botY - g.height;
    g.ry = g.topHW * 0.17;
    g.hw = y => lerp(g.topHW, g.botHW, clamp((y - g.rimY) / g.height));
    g.wall = hot ? 20 : 7;
    g.fillBot = hot ? g.botY - g.height * 0.40 : g.botY - 18;
    g.fillTop = g.rimY + (hot ? 34 : 44);
    g.Hi = g.fillBot - g.fillTop;
    return g;
  }

  // ---------- loop ----------
  frame(dt) {
    dt = Math.min(dt, 0.05); this.t += dt;
    if (!this.spec) return;
    this.sz += (this.szT - this.sz) * (1 - Math.exp(-dt * 7));
    this.pointer.x += (this.pointer.tx - this.pointer.x) * (1 - Math.exp(-dt * 6));
    this.pointer.y += (this.pointer.ty - this.pointer.y) * (1 - Math.exp(-dt * 6));
    this.slosh *= Math.exp(-dt * 1.7); this.sloshP += dt * (6 + this.slosh * 3);
    this.g = this.geom();
    this._update(dt);
    this._draw();
  }

  _update(dt) {
    const g = this.g, sp = this.spec;
    // --- líquido: enche em sequência
    let allDone = true, pouring = null, prevDone = true;
    for (const id of this.order) {
      const s = this.bands.get(id); const tgt = s.frac * g.Hi;
      if (s.cur < 0.5 && !s.started) { if (!prevDone) { allDone = false; continue; } s.started = true; }
      if (s.started || s.cur > 0) {
        const rate = s.kind === 'syrup' ? 220 : 340;
        if (s.cur < tgt) { s.cur = Math.min(tgt, s.cur + rate * dt * (s.started && s.cur < 1 ? 1 : 1)); if (!pouring) pouring = s; }
        else s.cur += (tgt - s.cur) * (1 - Math.exp(-dt * 8));
      }
      if (Math.abs(s.cur - tgt) > 1.5) { prevDone = false; allDone = false; }
    }
    for (const [id, s] of this.bands) if (s.dying) { s.cur += (0 - s.cur) * (1 - Math.exp(-dt * 8)); if (s.cur < .4) this.bands.delete(id); }
    this.pouring = pouring;
    this.liquidDone = allDone;
    if (pouring) {
      this.slosh = Math.max(this.slosh, 0.25);
      const topY = this._surface();
      for (let i = 0; i < 2; i++) if (Math.random() < .7) this.parts.push({ x: g.cx + (Math.random() - .5) * 16, y: topY, vx: (Math.random() - .5) * 120, vy: -120 - Math.random() * 140, life: .5 + Math.random() * .3, t: 0, r: 1.5 + Math.random() * 2, col: pouring.col, kind: 'drop' });
    }
    // --- gelo
    if (sp.ice && !this.iceDone && this.liquidDone) {
      this.iceDone = true; const r = rng(99 + (sp.key.length));
      const n = sp.kind === 'coldbrew' ? 7 : 6;
      for (let i = 0; i < n; i++) this.ice.push({ u: (r() * 2 - 1) * .62, off: 8 + r() * 150 + (i % 3) * 22, rot: r() * 1.2, vr: (r() - .5) * 3, s: 52 + r() * 22, y: -420 - i * 70, vy: 0, state: 'fall', bob: r() * TAU, delay: i * .11 });
    }
    for (const c of this.ice) {
      if (c.delay > 0) { c.delay -= dt; continue; }
      if (c.state === 'fall') {
        c.vy += 2200 * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
        const ty = this._surface() + c.off;
        if (c.y >= ty - 20 && c.vy > 0) {
          c.state = 'rest'; c.y = ty; this.kick(.55);
          for (let k = 0; k < 7; k++) this.parts.push({ x: g.cx + c.u * g.topHW * .8, y: this._surface(), vx: (Math.random() - .5) * 260, vy: -220 - Math.random() * 200, life: .6, t: 0, r: 1.5 + Math.random() * 2.5, col: this._topCol(), kind: 'drop' });
          c.sq = 1;
        }
      } else { c.y = this._surface() + c.off + Math.sin(this.t * 1.6 + c.bob) * 3 * (1 + this.slosh); c.rot += Math.sin(this.t + c.bob) * dt * .12; c.sq = (c.sq || 0) * Math.exp(-dt * 6); }
    }
    // --- frutas do refresher
    if (sp.fruit && !this.fruitDone && this.liquidDone) {
      this.fruitDone = true; const r = rng(5);
      for (let i = 0; i < 6; i++) this.fruit.push({ u: (r() * 2 - 1) * .6, off: 20 + r() * 220, rot: r() * TAU, s: 20 + r() * 12, y: -300 - i * 60, vy: 0, state: 'fall', bob: r() * TAU, delay: i * .1 });
    }
    for (const c of this.fruit) {
      if (c.delay > 0) { c.delay -= dt; continue; }
      if (c.state === 'fall') { c.vy += 1800 * dt; c.y += c.vy * dt; c.rot += dt * 3; const ty = this._surface() + c.off; if (c.y >= ty && c.vy > 0) { c.state = 'rest'; c.y = ty; this.kick(.3); } }
      else { c.y = this._surface() + c.off + Math.sin(this.t * 1.2 + c.bob) * 4; c.rot += dt * .2; }
    }
    // --- chantilly
    const cr = this.cream;
    if (this.liquidDone && (!sp.ice || this.ice.every(c => c.state === 'rest' && c.delay <= 0) || !this.iceDone)) {
      // só empilha quando não há gelo caindo
      const busy = cr.lobes.some(l => l.phase !== 'done');
      if (!busy && cr.lobes.length < cr.want) cr.lobes.push({ phase: 'fall', i: cr.lobes.length, y: -300, vy: 0, g: 0, t: 0 });
    }
    cr.bag += ((cr.lobes.some(l => l.phase !== 'done') ? 1 : 0) - cr.bag) * (1 - Math.exp(-dt * 8));
    for (const l of cr.lobes) {
      if (l.phase === 'fall') {
        l.vy += 2600 * dt; l.y += l.vy * dt; const ty = this._lobeY(l.i) - 30;
        if (l.y >= ty) { l.phase = 'grow'; l.t = 0; this.kick(.35); for (let k = 0; k < 6; k++) this.parts.push({ x: g.cx + (Math.random() - .5) * 80, y: this._lobeY(l.i) - 10, vx: (Math.random() - .5) * 240, vy: -140 - Math.random() * 120, life: .5, t: 0, r: 2 + Math.random() * 3, col: '#FFFBF1', kind: 'drop' }); }
      } else if (l.phase === 'grow') { l.t += dt / 0.55; l.g = easeOutBack(clamp(l.t)); if (l.t >= 1) { l.phase = 'done'; l.g = 1; } }
    }
    // --- caldas
    const creamDone = !cr.lobes.some(l => l.phase !== 'done') && cr.lobes.length >= cr.want;
    let drzBusy = this.drz.some(d => d.started && d.p < 1);
    for (const d of this.drz) {
      if (!d.started && creamDone && this.liquidDone && !drzBusy && (!sp.ice || this.ice.every(c => c.state === 'rest'))) { d.started = true; drzBusy = true; }
      if (d.started && d.p < 1) { d.p = Math.min(1, d.p + dt / 2.2); }
    }
    if (this.stripes.col && this.stripes.p < 1) { const anyStarted = this.drz.some(d => d.started) || this.liquidDone; if (anyStarted) this.stripes.p = Math.min(1, this.stripes.p + dt / 1.8); }
    // --- toppings (caem quando o resto terminou)
    const topsReady = creamDone && this.liquidDone && !drzBusy && this.drz.every(d => d.p >= 1 || !d.started ? true : false) && this.drz.every(d => d.started);
    for (const k of Object.keys(this.tops)) {
      for (const p of this.tops[k]) {
        if (p.state === 'wait') { if (topsReady) { p.delay -= dt; if (p.delay <= 0) { p.state = 'fall'; p.y = -60 - p.off * 120; p.vy = 120 + p.off * 80; } } }
        else if (p.state === 'fall') {
          p.vy += 1700 * dt; p.y += p.vy * dt; p.rot += dt * 8;
          const x = g.cx + p.u * this._spread(); const ty = this._top(x) - 1 - p.v * 8;
          if (p.y >= ty) { p.state = 'rest'; p.y = ty; }
        } else { const x = g.cx + p.u * this._spread(); const ty = this._top(x) - 1 - p.v * 8; p.y += (ty - p.y) * .35; }
      }
    }
    // --- partículas
    for (const q of this.parts) { q.t += dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    this.parts = this.parts.filter(q => q.t < q.life);
    // --- vapor
    if (sp.hot && !sp.lid) {
      if (Math.random() < dt * 9) this.steam.push({ x: g.cx + (Math.random() - .5) * g.topHW * 1.1, y: this._steamY(), t: 0, life: 2 + Math.random(), r: 16 + Math.random() * 18, ph: Math.random() * TAU });
    }
    for (const s of this.steam) { s.t += dt; s.y -= 34 * dt; s.x += Math.sin(this.t * 1.3 + s.ph) * 10 * dt; }
    this.steam = this.steam.filter(s => s.t < s.life);
    // --- tampa
    const lidTarget = this.lidOn && this.liquidDone ? 1 : 0;
    if (lidTarget && this.lidT < 1) { this.lidV = (this.lidV || 0) + 3400 * dt; this.lidFall = (this.lidFall === undefined ? 1 : this.lidFall) - this.lidV * dt / 420; if (this.lidFall <= 0) { this.lidFall = 0; if (this.lidV > 500) { this.lidV = -this.lidV * .28; this.kick(.5); } else { this.lidT = 1; this.lidV = 0; } } }
    if (!lidTarget) { this.lidT = 0; this.lidFall = 1; this.lidV = 0; }
    if (this.lidFall === undefined) this.lidFall = 1;
  }

  // ---------- helpers de geometria dinâmica ----------
  _surface() { // y da superfície do líquido
    const g = this.g; let sum = 0; for (const s of this.bands.values()) sum += s.cur;
    return g.fillBot - Math.min(sum, g.Hi);
  }
  _topCol() { const o = this.order[this.order.length - 1]; const s = this.bands.get(o); return s ? s.col : '#fff'; }
  _spread() { return this.g.hw(this._surface()) - this.g.wall - 6; }
  _lobeY(i) { // base (y) do lobo i
    const base = this._surface() + 6; return base - i * 31;
  }
  _lobeHW(i) { const hw0 = this.g.hw(this._surface()) - this.g.wall - 2; return hw0 * (1 - i * (this.cream.want > 3 ? .13 : .2)); }
  _lobeH(i) { return 46 - i * 2; }
  _top(x) { // y do topo da superfície (chantilly ou líquido) em x
    let y = this._surface(); const cx = this.g.cx;
    for (const l of this.cream.lobes) {
      if (l.phase === 'fall' || l.g <= 0) continue;
      const hw = this._lobeHW(l.i), dx = (x - cx) / hw; if (Math.abs(dx) >= 1) continue;
      const ly = this._lobeY(l.i) - this._lobeH(l.i) * l.g * Math.pow(1 - dx * dx, .55) - (l.i === this.cream.want - 1 ? 10 * l.g * Math.max(0, 1 - Math.abs(dx) * 3) : 0);
      if (ly < y) y = ly;
    }
    return y;
  }
  _steamY() { return this.g.rimY - 10; }
  _creamTop() { return this._top(this.g.cx) ; }

  // ---------- desenho ----------
  _draw() {
    const c = this.ctx, g = this.g, sp = this.spec;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cw, this.ch);
    c.setTransform(this.k, 0, 0, this.k, this.ox, this.oy);
    // paralaxe leve
    const px = this.pointer.x, py = this.pointer.y;
    c.translate(g.cx, g.botY); c.rotate(px * 0.018); c.translate(-g.cx, -g.botY);
    this._shadow(c, g);
    if (sp.hot) this._drawHot(c, g); else this._drawCold(c, g);
    // partículas
    for (const q of this.parts) { const a = 1 - q.t / q.life; c.fillStyle = rgba(q.col, clamp(a * .9)); c.beginPath(); c.arc(q.x, q.y, q.r * (.6 + a * .4), 0, TAU); c.fill(); }
  }
  _shadow(c, g) {
    const w = g.botHW * 1.9;
    const gr = c.createRadialGradient(g.cx, g.botY + 12, 4, g.cx, g.botY + 12, w);
    gr.addColorStop(0, 'rgba(10,30,22,.38)'); gr.addColorStop(1, 'rgba(10,30,22,0)');
    c.save(); c.translate(0, 0); c.scale(1, .16); c.fillStyle = gr; c.beginPath(); c.arc(g.cx, (g.botY + 12) / .16, w, 0, TAU); c.fill(); c.restore();
  }
  _cupPath(c, g, inset = 0, topY = g.rimY, botY = g.botY, r = 16) {
    const hwT = g.hw(topY) - inset, hwB = g.hw(botY) - inset, cx = g.cx;
    c.beginPath(); c.moveTo(cx - hwT, topY); c.lineTo(cx + hwT, topY);
    c.lineTo(cx + hwB, botY - r); c.quadraticCurveTo(cx + hwB - 2, botY, cx + hwB - r, botY);
    c.lineTo(cx - hwB + r, botY); c.quadraticCurveTo(cx - hwB + 2, botY, cx - hwB, botY - r); c.closePath();
  }

  // ----- líquido (compartilhado) -----
  _liquid(c, g, sp) {
    const surf = this._surface(); const sl = this.slosh;
    const amp = (1.2 + sl * 5.2);
    const wave = (x, k = 1) => Math.sin(this.sloshP + x * .028) * amp * k + Math.sin(this.sloshP * 1.7 + x * .05) * amp * .35 * k;
    c.save();
    this._cupPath(c, g, g.wall, g.rimY, g.fillBot + 2, 14); c.clip();
    // percorre de baixo para cima
    let y = g.fillBot; const items = [];
    for (const id of this.order) { const s = this.bands.get(id); if (!s) continue; items.push({ s, y0: y, y1: y - s.cur }); y -= s.cur; }
    for (const s of this.bands.values()) if (!this.order.includes(s.id)) { items.unshift({ s, y0: g.fillBot, y1: g.fillBot - s.cur }); }
    const x0 = g.cx - g.topHW - 6, x1 = g.cx + g.topHW + 6;
    items.forEach((it, idx) => {
      const { s, y0, y1 } = it; if (s.cur < .4) return;
      const top = idx === items.length - 1;
      const gr = c.createLinearGradient(0, y1, 0, y0);
      gr.addColorStop(0, s.col2); gr.addColorStop(1, s.col);
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(x0, y0 + 2);
      c.lineTo(x0, y1 + wave(x0, top ? 1 : .35));
      for (let x = x0; x <= x1; x += 12) c.lineTo(x, y1 + wave(x, top ? 1 : .35));
      c.lineTo(x1, y0 + 2); c.closePath(); c.fill();
      if (s.kind === 'blend') { c.save(); c.globalAlpha = .55; c.fillStyle = this.speck; c.fill(); c.restore(); }
      if (s.kind === 'tea' || s.kind === 'milk') { // brilho
        c.save(); c.globalAlpha = s.kind === 'tea' ? .16 : .08; c.fillStyle = '#fff'; c.fillRect(x0, y1, x1 - x0, 10); c.restore();
      }
    });
    // interfaces suaves + plumas
    items.forEach((it, idx) => {
      if (idx === 0) return; const below = items[idx - 1]; const A = it.s, B = below.s; if (A.cur < 2 || B.cur < 2) return;
      const iy = it.y0; const fade = A.kind === 'syrup' || B.kind === 'syrup' ? 5 : (A.kind === 'espresso' ? 24 : 15);
      const gr = c.createLinearGradient(0, iy - fade, 0, iy + fade);
      const ca = A.kind === 'espresso' ? A.col : A.col, cb = B.col;
      gr.addColorStop(0, rgba(A.col, 1)); gr.addColorStop(1, rgba(cb, 1));
      c.fillStyle = gr; c.globalAlpha = 1;
      c.beginPath(); c.moveTo(x0, iy - fade + wave(x0, .3));
      for (let x = x0; x <= x1; x += 14) c.lineTo(x, iy - fade + wave(x, .3));
      for (let x = x1; x >= x0; x -= 14) c.lineTo(x, iy + fade + wave(x, .3) * .6);
      c.closePath(); c.fill();
      if (A.kind === 'espresso' && B.kind === 'milk') { // plumas de café afundando no leite
        for (let i = 0; i < 6; i++) {
          const px = g.cx + (i - 2.5) * g.topHW * .34 + Math.sin(this.t * .4 + i) * 6; const ph = (this.t * .06 + i * .37) % 1;
          const py = iy + 6 + ph * Math.min(B.cur * .55, 90); const rr = 20 + ph * 14;
          const rg = c.createRadialGradient(px, py, 1, px, py, rr);
          rg.addColorStop(0, rgba(A.col, .3 * (1 - ph))); rg.addColorStop(1, rgba(A.col, 0));
          c.fillStyle = rg; c.save(); c.translate(px, py); c.scale(.55, 1.5); c.translate(-px, -py); c.beginPath(); c.arc(px, py, rr, 0, TAU); c.fill(); c.restore();
        }
      }
    });
    // espuma: textura de bolhas no topo
    const topIt = items[items.length - 1];
    if (topIt && topIt.s.kind === 'foam') {
      c.fillStyle = 'rgba(255,255,255,.35)'; const r = rng(3);
      for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(g.cx + (r() * 2 - 1) * g.topHW, topIt.y1 + 6 + r() * Math.max(6, topIt.s.cur - 10), .8 + r() * 1.8, 0, TAU); c.fill(); }
    }
    // gelo (dentro do clip)
    for (const cb of this.ice) if (cb.delay <= 0 || cb.y > -300) this._cube(c, g, cb);
    for (const f of this.fruit) if (f.delay <= 0) this._fruit(c, g, f, sp.fruit);
    // listras de calda na parede (frappuccino e gelados)
    this._stripes(c, g);
    // sombreamento cilíndrico
    const sh = c.createLinearGradient(g.cx - g.topHW, 0, g.cx + g.topHW, 0);
    sh.addColorStop(0, 'rgba(10,20,15,.34)'); sh.addColorStop(.18, 'rgba(10,20,15,.0)'); sh.addColorStop(.75, 'rgba(10,20,15,.0)'); sh.addColorStop(1, 'rgba(10,20,15,.30)');
    c.fillStyle = sh; c.fillRect(x0, g.rimY, x1 - x0, g.height + 4);
    // brilho do menisco
    if (surf < g.fillBot - 4) { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(g.cx, surf + wave(g.cx) , g.hw(surf) - g.wall - 4, g.ry * .55, 0, 0, TAU); c.fill(); }
    c.restore();
    // jato do líquido caindo
    if (this.pouring) {
      const s = this.pouring; const top = this._surface() + wave(g.cx); const x = g.cx + Math.sin(this.t * 3) * 3;
      c.save(); c.lineCap = 'round';
      const gr = c.createLinearGradient(0, g.rimY - 280, 0, top); gr.addColorStop(0, rgba(s.col2, .0)); gr.addColorStop(.3, rgba(s.col, .95)); gr.addColorStop(1, rgba(s.col, 1));
      c.strokeStyle = gr; c.lineWidth = s.kind === 'syrup' ? 7 : 12 + Math.sin(this.t * 17) * 1.2;
      c.beginPath(); c.moveTo(x, g.rimY - 280); c.quadraticCurveTo(x + 2, (g.rimY - 280 + top) / 2, x, top); c.stroke();
      c.restore();
    }
  }
  _cube(c, g, cb) {
    const x = g.cx + cb.u * (g.topHW - 40), y = cb.y; const s = cb.s * (1 + (cb.sq || 0) * .06);
    c.save(); c.translate(x, y); c.rotate(cb.rot);
    const r = s * .16;
    c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, r);
    const gr = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,.62)'); gr.addColorStop(.5, 'rgba(225,240,248,.30)'); gr.addColorStop(1, 'rgba(190,220,235,.42)');
    c.fillStyle = gr; c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    c.beginPath(); c.roundRect(-s / 2 + 7, -s / 2 + 6, s * .42, s * .2, 5); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
    c.beginPath(); c.moveTo(s * .1, s * .2); c.lineTo(s * .32, s * .1); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.stroke();
    c.restore();
  }
  _fruit(c, g, f, kind) {
    const x = g.cx + f.u * (g.topHW - 40), y = f.y, s = f.s; c.save(); c.translate(x, y); c.rotate(f.rot);
    if (kind === 'pitaya') { c.fillStyle = 'rgba(232,71,143,.9)'; c.beginPath(); c.arc(0, 0, s * .7, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, s * .52, 0, TAU); c.fill(); c.fillStyle = '#222'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * s * .32, Math.sin(i * 2.4) * s * .32, 1.4, 0, TAU); c.fill(); } }
    else if (kind === 'violet' || kind === 'berry') { c.fillStyle = kind === 'violet' ? '#4a2a82' : '#7a1c40'; c.beginPath(); c.arc(0, 0, s * .45, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(-s * .15, -s * .15, s * .12, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(0, s * .06, s * .1, 0, TAU); c.fill(); }
    else { c.fillStyle = '#E63C58'; c.beginPath(); c.moveTo(0, s * .7); c.bezierCurveTo(-s * .95, 0, -s * .6, -s * .8, 0, -s * .38); c.bezierCurveTo(s * .6, -s * .8, s * .95, 0, 0, s * .7); c.fill(); c.fillStyle = 'rgba(255,230,230,.75)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(Math.cos(i * 1.7) * s * .3, Math.sin(i * 1.7) * s * .22, 1.6, 2.4, 0, 0, TAU); c.fill(); } }
    c.restore();
  }
  _stripes(c, g) {
    const st = this.stripes; if (!st.col || st.p <= 0) return;
    const r = rng(21); const p = easeOut(st.p);
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const u = (i / 8) * 2 - 1; const y0 = g.rimY + 30 + r() * 20; const len = (g.height * (.34 + r() * .3)) * p;
      const hwy = y => g.hw(y) - g.wall - 3; const sway = (r() - .5) * 14, ph = r() * TAU;
      c.beginPath();
      for (let k = 0; k <= 24; k++) { const y = y0 + len * k / 24; const x = g.cx + u * hwy(y) * .92 + Math.sin(ph + k * .3) * 4 + sway * (k / 24); k ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = rgba(st.col, .92); c.lineWidth = 6 + r() * 4; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.6; c.stroke();
    }
    c.restore();
  }

  // ----- chantilly, caldas, toppings -----
  _creamLayer(c, g) {
    const cr = this.cream;
    // lobos de baixo pra cima
    const clipPath = new Path2D();
    for (const l of cr.lobes) {
      if (l.phase === 'fall') continue;
      this._lobe(c, g, l, false);
    }
    // bico de confeitar
    if (cr.bag > .02 && cr.lobes.length) {
      const top = this._lobeY(Math.min(cr.lobes.length, cr.want - 1)) - 90; const bx = g.cx + Math.sin(this.t * 6) * 6;
      c.save(); c.globalAlpha = cr.bag; c.translate(bx, top - 60 * (1 - cr.bag)); c.rotate(-.1);
      const bg = c.createLinearGradient(-30, 0, 30, 0); bg.addColorStop(0, '#E8E4DA'); bg.addColorStop(.5, '#FFFFFF'); bg.addColorStop(1, '#CFC9BC');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-34, -120); c.lineTo(34, -120); c.lineTo(10, 0); c.lineTo(-10, 0); c.closePath(); c.fill();
      c.fillStyle = '#D9D3C6'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(10, 0); c.lineTo(14, 18); c.lineTo(-14, 18); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = -2; i <= 2; i++) c.fillRect(i * 4 - 1, 2, 2, 16);
      c.restore();
    }
    // gota caindo
    for (const l of cr.lobes) if (l.phase === 'fall') {
      const hw = this._lobeHW(l.i) * .55; c.fillStyle = '#FFFBF1'; c.strokeStyle = 'rgba(0,0,0,.06)';
      c.beginPath(); c.ellipse(g.cx, l.y, hw * .55, hw * .62, 0, 0, TAU); c.fill(); c.stroke();
    }
  }
  _lobe(c, g, l, clipOnly) {
    const i = l.i, hw = this._lobeHW(i), h = this._lobeH(i) * l.g, yb = this._lobeY(i), cx = g.cx;
    const last = i === this.cream.want - 1; const sq = 1;
    c.save();
    const path = () => {
      c.beginPath();
      c.moveTo(cx - hw, yb);
      c.bezierCurveTo(cx - hw * 1.04, yb - h * .55, cx - hw * .78, yb - h * 1.05, cx - hw * .3, yb - h * 1.05);
      if (last) { c.bezierCurveTo(cx - hw * .12, yb - h * 1.1, cx - hw * .16, yb - h * 1.55, cx + hw * .02, yb - h * 1.85); c.bezierCurveTo(cx + hw * .1, yb - h * 1.45, cx + hw * .16, yb - h * 1.1, cx + hw * .3, yb - h * 1.05); }
      else c.quadraticCurveTo(cx, yb - h * 1.12, cx + hw * .3, yb - h * 1.05);
      c.bezierCurveTo(cx + hw * .78, yb - h * 1.05, cx + hw * 1.04, yb - h * .55, cx + hw, yb);
      c.bezierCurveTo(cx + hw * .6, yb + 8, cx - hw * .6, yb + 8, cx - hw, yb); c.closePath();
    };
    path();
    const gr = c.createLinearGradient(0, yb - h * 1.3, 0, yb + 8);
    gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(.55, '#FFFBF0'); gr.addColorStop(1, '#E6DCC8');
    c.fillStyle = gr; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(120,100,70,.28)'; c.stroke();
    c.clip();
    // sulcos do bico
    c.strokeStyle = 'rgba(150,130,100,.28)'; c.lineWidth = 2;
    const n = Math.max(4, Math.round(hw / 14));
    for (let k = -n; k <= n; k++) { const x = cx + (k / n) * hw * .95; c.beginPath(); c.moveTo(x, yb - h * 1.05); c.quadraticCurveTo(x + hw * .05, yb - h * .5, x - hw * .03, yb + 6); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(cx - hw * .42, yb - h * .75, hw * .22, h * .13, -.2, 0, TAU); c.fill();
    const sh = c.createLinearGradient(cx - hw, 0, cx + hw, 0); sh.addColorStop(0, 'rgba(120,100,70,.18)'); sh.addColorStop(.3, 'rgba(120,100,70,0)'); sh.addColorStop(.8, 'rgba(120,100,70,0)'); sh.addColorStop(1, 'rgba(120,100,70,.22)');
    c.fillStyle = sh; c.fillRect(cx - hw, yb - h * 2, hw * 2, h * 3 + 20);
    c.restore();
  }
  _drizzleLayer(c, g) {
    if (!this.drz.length) return;
    const lobes = this.cream.lobes.filter(l => l.phase !== 'fall');
    c.save();
    // clip: união dos lobos (somente se houver chantilly)
    if (lobes.length) {
      const p = new Path2D();
      for (const l of lobes) { const hw = this._lobeHW(l.i), h = this._lobeH(l.i) * l.g, yb = this._lobeY(l.i), cx = g.cx; p.moveTo(cx - hw, yb); p.bezierCurveTo(cx - hw * 1.04, yb - h * .55, cx - hw * .78, yb - h * 1.05, cx - hw * .3, yb - h * 1.05); p.quadraticCurveTo(cx, yb - h * 1.12 - ((l.i === this.cream.want - 1) ? h * .6 : 0), cx + hw * .3, yb - h * 1.05); p.bezierCurveTo(cx + hw * .78, yb - h * 1.05, cx + hw * 1.04, yb - h * .55, cx + hw, yb); p.closePath(); }
      c.clip(p);
    }
    this.drz.forEach((d, di) => {
      if (!d.started && d.p <= 0) return;
      const r = rng(d.seed); const R = this._spread() * .92; const passes = 5;
      const yTop = this._top(g.cx), ySurf = this._surface();
      const rangeY = lobes.length ? Math.max(30, (ySurf - yTop) * .9) : g.ry * 1.2;
      const pts = [];
      for (let j = 0; j < passes; j++) {
        const dir = j % 2 ? -1 : 1; const off = lobes.length ? 4 + (j / (passes - 1)) * rangeY * .92 : (-g.ry * .7 + (j / (passes - 1)) * g.ry * 1.4);
        for (let k = 0; k <= 16; k++) { const u = dir * ((k / 16) * 2 - 1); const x = g.cx + u * R * (0.9 - Math.abs(Math.sin(j * 1.3)) * .12) + (di - (this.drz.length - 1) / 2) * 6; const y = lobes.length ? this._top(x) + off + Math.sin(k * .8 + j) * 2 : this._surface() + off * Math.sqrt(1 - clamp(Math.abs(u) ** 2)) ; pts.push([x, y]); }
      }
      const total = pts.length; const upto = Math.floor(total * easeOut(d.p));
      if (upto < 2) return;
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = d.col; c.lineWidth = 6.5; c.beginPath(); pts.slice(0, upto).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.8; c.beginPath(); pts.slice(0, upto).forEach((p, i) => i ? c.lineTo(p[0], p[1] - 1.8) : c.moveTo(p[0], p[1] - 1.8)); c.stroke();
    });
    c.restore();
    // garrafa + fio caindo
    const act = this.drz.find(d => d.started && d.p < 1);
    if (act) {
      const R = this._spread() * .92; const passes = 5; const prog = easeOut(act.p) * (passes * 17); const j = Math.min(passes - 1, Math.floor(prog / 17)); const kk = (prog % 17) / 16; const dir = j % 2 ? -1 : 1;
      const u = dir * (kk * 2 - 1); const x = g.cx + u * R; const y = this._top(x) + 8;
      c.save(); c.translate(x, 0);
      c.strokeStyle = act.col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, y - 120); c.lineTo(0, y); c.stroke();
      // garrafa de calda (bico para baixo)
      c.translate(0, y - 126); c.rotate(Math.PI + Math.sin(this.t * 4) * .03);
      const bg = c.createLinearGradient(-22, 0, 22, 0); bg.addColorStop(0, '#e9e9e4'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#cfcfc7');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.bezierCurveTo(14, 10, 24, 24, 24, 44); c.lineTo(24, 104); c.quadraticCurveTo(24, 114, 14, 114); c.lineTo(-14, 114); c.quadraticCurveTo(-24, 114, -24, 104); c.lineTo(-24, 44); c.bezierCurveTo(-24, 24, -14, 10, -9, 0); c.fill();
      c.fillStyle = act.col; c.beginPath(); c.roundRect(-24, 50, 48, 34, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-16, 54, 5, 26);
      c.fillStyle = '#d9d9d1'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.lineTo(4, -20); c.lineTo(-4, -20); c.closePath(); c.fill();
      c.fillStyle = act.col; c.beginPath(); c.moveTo(-4, -20); c.lineTo(4, -20); c.lineTo(2, -26); c.lineTo(-2, -26); c.closePath(); c.fill();
      c.restore();
    }
  }
  _topsLayer(c, g) {
    const dust = (arr, col, size) => { c.fillStyle = col; for (const p of arr) { if (p.state === 'wait') continue; const x = g.cx + p.u * this._spread(); c.fillRect(x, p.y, size * p.s, size * p.s); } };
    dust(this.tops.cacau, 'rgba(70,35,15,.75)', 1.8);
    dust(this.tops.canela, 'rgba(176,102,44,.85)', 1.9);
    // granulado
    const gc = ['#3A1C0F', '#5A2E17', '#2A130A'];
    for (const p of this.tops.granulado) { if (p.state === 'wait') continue; const x = g.cx + p.u * this._spread(); c.save(); c.translate(x, p.y); c.rotate(p.rot); c.fillStyle = gc[Math.floor(p.c * 3) % 3]; c.fillRect(-4, -1.4, 8, 2.8); c.restore(); }
    for (const p of this.tops.chip) { if (p.state === 'wait') continue; const x = g.cx + p.u * this._spread(); c.save(); c.translate(x, p.y - 2); c.rotate(p.rot); c.fillStyle = '#2E170C'; c.beginPath(); c.moveTo(-6, 4); c.lineTo(-3, -5); c.lineTo(5, -4); c.lineTo(7, 3); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-3, -3, 4, 1.5); c.restore(); }
  }

  // ----- copo gelado (plástico transparente) -----
  _drawCold(c, g, sp = this.spec) {
    const cx = g.cx;
    // fundo do copo (parede traseira)
    this._cupPath(c, g, 2); const bgr = c.createLinearGradient(cx - g.topHW, 0, cx + g.topHW, 0);
    bgr.addColorStop(0, 'rgba(255,255,255,.34)'); bgr.addColorStop(.5, 'rgba(255,255,255,.12)'); bgr.addColorStop(1, 'rgba(255,255,255,.3)');
    c.fillStyle = bgr; c.fill();
    // elipse traseira do aro
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW, g.ry, 0, Math.PI, TAU); c.stroke();
    this._liquid(c, g, sp);
    this._creamLayer(c, g); this._drizzleLayer(c, g); this._topsLayer(c, g);
    this._strawPart(c, g, sp, true);
    // vidro frontal
    this._glassFront(c, g);
    // etiqueta + escrita
    const lab = { x: cx - (g.hw(g.rimY + g.height * .5) - 22), y: g.rimY + g.height * .46, w: 2 * (g.hw(g.rimY + g.height * .5) - 22), h: 130 };
    this._label(c, g, lab);
    // siren impressa
    this._sirenPrint(c, g, cx, g.botY - 62, 60);
    // tampa e canudo
    this._lid(c, g, sp);
  }
  _glassFront(c, g) {
    const cx = g.cx;
    // bordas
    c.save(); c.lineWidth = 3;
    this._cupPath(c, g, 0); c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
    this._cupPath(c, g, 6); c.strokeStyle = 'rgba(0,40,28,.12)'; c.lineWidth = 1.5; c.stroke();
    // reflexos verticais
    const hwT = g.hw(g.rimY), hwB = g.hw(g.botY);
    c.beginPath(); c.moveTo(cx - hwT + 14, g.rimY + 16); c.lineTo(cx - hwT + 30, g.rimY + 16); c.lineTo(cx - hwB + 26, g.botY - 40); c.lineTo(cx - hwB + 14, g.botY - 40); c.closePath();
    const rg = c.createLinearGradient(0, g.rimY, 0, g.botY); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(.6, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,.1)');
    c.fillStyle = rg; c.fill();
    c.beginPath(); c.moveTo(cx + hwT - 22, g.rimY + 30); c.lineTo(cx + hwT - 14, g.rimY + 30); c.lineTo(cx + hwB - 12, g.botY - 70); c.lineTo(cx + hwB - 20, g.botY - 70); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
    // aro dianteiro
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW, g.ry, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = 'rgba(0,60,40,.14)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, g.rimY + 4, g.topHW - 5, g.ry - 1, 0, 0, Math.PI); c.stroke();
    // base grossa
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - hwB + 8, g.botY - 14); c.quadraticCurveTo(cx, g.botY - 4, cx + hwB - 8, g.botY - 14); c.stroke();
    c.restore();
  }

  // ----- copo quente (papel, com janela em corte) -----
  _drawHot(c, g, sp = this.spec) {
    const cx = g.cx;
    // vapor atrás
    // corpo de papel
    this._cupPath(c, g, 0, g.rimY, g.botY, 14);
    const pg = c.createLinearGradient(cx - g.topHW, 0, cx + g.topHW, 0);
    pg.addColorStop(0, '#E7E2D8'); pg.addColorStop(.22, '#FFFFFF'); pg.addColorStop(.7, '#F6F3EC'); pg.addColorStop(1, '#D8D2C5');
    c.fillStyle = pg; c.fill();
    // janela (corte)
    c.save();
    const wTop = g.rimY + 18, wBot = g.fillBot + 2;
    c.save(); this._cupPath(c, g, 17, wTop, wBot, 14); c.fillStyle = '#EDE7DA'; c.fill(); c.restore();
    // líquido recortado
    c.save(); this._cupPath(c, g, 17, wTop, wBot, 14); c.clip();
    const g2 = { ...g, wall: 0, rimY: g.rimY, fillBot: g.fillBot };
    this._liquidHot(c, g, sp);
    c.restore();
    // borda da janela
    this._cupPath(c, g, 17, wTop, wBot, 14); c.lineWidth = 3; c.strokeStyle = 'rgba(30,57,50,.55)'; c.stroke();
    this._cupPath(c, g, 13, wTop - 3, wBot + 3, 16); c.lineWidth = 1; c.setLineDash([5, 6]); c.strokeStyle = 'rgba(30,57,50,.3)'; c.stroke(); c.setLineDash([]);
    c.restore();
    // chantilly acima do aro (fora da janela)
    this._creamLayer(c, g); this._drizzleLayer(c, g); this._topsLayer(c, g);
    // aro enrolado
    c.lineWidth = 6; c.strokeStyle = '#FFFFFF'; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW + 3, g.ry + 1, 0, 0, Math.PI); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(80,70,50,.25)'; c.beginPath(); c.ellipse(cx, g.rimY + 3, g.topHW + 3, g.ry + 1, 0, 0, Math.PI); c.stroke();
    // contorno
    this._cupPath(c, g, 0, g.rimY, g.botY, 14); c.lineWidth = 1.6; c.strokeStyle = 'rgba(30,57,50,.28)'; c.stroke();
    // texto no papel (abaixo da janela)
    const py = g.fillBot + 18; const hwp = g.hw(py + 60) - 16;
    this._label(c, g, { x: cx - hwp, y: py, w: hwp * 2, h: g.botY - py - 16, paper: true });
    this._sirenPrint(c, g, cx + hwp - 26, py + 30, 44);
    // vapor
    for (const s of this.steam) { const a = Math.sin(clamp(s.t / s.life) * Math.PI) * .22; const rg = c.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r); rg.addColorStop(0, `rgba(255,255,255,${a})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); }
    this._lid(c, g, sp);
  }
  _liquidHot(c, g, sp) {
    // reutiliza o líquido; clip externo já aplicado
    const keep = c.save.bind(c);
    // chama _liquid mas sem seu clip próprio (o clip da janela vale)
    this._liquid(c, { ...g, wall: 16 }, sp);
  }

  // ----- etiqueta, escrita, siren -----
  _sirenPrint(c, g, x, y, s) {
    if (!this.siren.complete || !this.siren.naturalWidth) return;
    c.save(); c.globalAlpha = g.hot ? .95 : .9; c.drawImage(this.siren, x - s / 2, y - s / 2, s, s * (516 / 512)); c.restore();
  }
  _label(c, g, a) {
    c.save();
    if (!a.paper) {
      // etiqueta branca adesiva
      c.shadowColor = 'rgba(0,30,20,.25)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
      c.fillStyle = '#FBFAF6'; c.beginPath(); c.roundRect(a.x, a.y, a.w, a.h, 10); c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = GREEN; c.fillRect(a.x, a.y + 12, 4, a.h - 24);
      c.fillStyle = 'rgba(0,112,74,.12)'; for (let i = 0; i < 3; i++) c.fillRect(a.x + 14, a.y + a.h - 18 + i * 0, 0, 0);
    }
    this._writing(c, a);
    c.restore();
  }
  _writing(c, a) {
    const lines = this.ink.lines; if (!lines.length) return;
    const nm = lines[0]; c.save();
    c.beginPath(); c.rect(a.x - 6, a.y - 20, a.w + 12, a.h + 40); // sem clip rígido na altura
    c.fillStyle = '#121212'; c.strokeStyle = '#121212'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const pad = 18; const maxW = a.w - pad * 2 - (a.paper ? 0 : 6);
    let y = a.y + (a.paper ? a.h * .52 : a.h * .5);
    // nome
    let size = a.paper ? 54 : 56; const txt = nm.chars.map(x => x.c).join('') || '';
    c.font = `${size}px "Caveat Brush", cursive`;
    let w = c.measureText(txt || 'NOME').width; if (w > maxW) { size *= maxW / w; c.font = `${size}px "Caveat Brush", cursive`; }
    const startX = a.x + pad + (a.paper ? 4 : 10); const rot = -0.035;
    c.translate(startX, y); c.rotate(rot);
    let x = 0; let penAt = null; const now = this.t;
    let lastDrawn = null;
    if (!txt) { c.globalAlpha = .28; c.fillText('SEU NOME', 0, 0); c.globalAlpha = 1; }
    for (const ch of nm.chars) {
      const adv = c.measureText(ch.c).width; const p = clamp((now - ch.t0) / 0.2);
      if (p > 0) {
        c.save(); c.translate(x, ch.dy); c.rotate(ch.r);
        c.beginPath(); c.rect(-3, -size * 1.1, (adv + 6) * easeOut(p), size * 1.5); c.clip();
        c.fillText(ch.c, 0, 0); c.lineWidth = 1; c.strokeText(ch.c, 0, 0); c.restore();
        if (p < 1) penAt = [x + adv * easeOut(p), ch.dy - size * .18];
        lastDrawn = x + adv;
      }
      x += adv;
    }
    // sublinhado ondulado
    if (txt) {
      const t0 = Math.max(...nm.chars.map(z => z.t0)) + .25; const pr = clamp((now - t0) / .5);
      if (pr > 0) {
        c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath();
        const wlen = Math.max(40, x - 4);
        for (let k = 0; k <= 30; k++) { const u = k / 30; if (u > easeOut(pr)) break; const xx = u * wlen, yy = 14 + Math.sin(u * 14) * 3.2 - u * 3; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
        c.stroke();
        // coração
        if (pr >= 1 && !a.paper) { const hp = clamp((now - t0 - .5) / .3); if (hp > 0 && wlen < maxW - 40) { c.save(); c.translate(wlen + 22, -size * .28); c.scale(easeOutBack(hp), easeOutBack(hp)); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-18, -6, -10, -20, 0, -9); c.bezierCurveTo(10, -20, 18, -6, 0, 8); c.fill(); c.restore(); } }
      }
    }
    // notas (taquigrafia de barista)
    let ny = 40; const nsz = a.paper ? 22 : 21;
    c.font = `${nsz}px "Caveat Brush", cursive`;
    for (let i = 1; i < lines.length; i++) {
      const ln = lines[i]; let nx = 4; let fit = 1; const full = ln.chars.map(z => z.c).join(''); const lw = c.measureText(full).width; if (lw > maxW) fit = maxW / lw;
      c.save(); c.translate(0, ny); c.scale(fit, fit);
      for (const ch of ln.chars) { const adv = c.measureText(ch.c).width; const p = clamp((now - ch.t0) / .14); if (p > 0) { c.save(); c.translate(nx, ch.dy * .5); c.beginPath(); c.rect(-2, -nsz * 1.1, (adv + 4) * p, nsz * 1.4); c.clip(); c.fillText(ch.c, 0, 0); c.restore(); if (p < 1) penAt = [(nx + adv * p) * fit, ny + ch.dy * .3 - nsz * .2]; } nx += adv; }
      c.restore(); ny += nsz + 8;
    }
    // caneta
    if (penAt) this._pen(c, penAt[0], penAt[1]);
    c.restore();
  }
  _pen(c, x, y) {
    c.save(); c.translate(x, y); c.rotate(.65); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 6; c.shadowOffsetY = 4;
    c.fillStyle = '#111'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-5, -14); c.lineTo(5, -14); c.closePath(); c.fill();
    c.shadowColor = 'transparent';
    const bg = c.createLinearGradient(-9, 0, 9, 0); bg.addColorStop(0, '#222'); bg.addColorStop(.4, '#4a4a4a'); bg.addColorStop(1, '#0c0c0c');
    c.fillStyle = bg; c.beginPath(); c.roundRect(-9, -88, 18, 76, 4); c.fill();
    c.fillStyle = '#d8d8d2'; c.fillRect(-9, -50, 18, 6);
    c.fillStyle = GREEN; c.fillRect(-9, -88, 18, 10);
    c.restore();
  }

  // ----- tampa + canudo -----
  _lid(c, g, sp) {
    if (!sp.lid && this.lidT <= 0 && (this.lidFall === undefined || this.lidFall >= 1)) return;
    const f = this.lidFall === undefined ? 1 : this.lidFall; const drop = f * 380; const cx = g.cx;
    const dome = sp.cream > 0; const topY = Math.min(g.rimY, this._top(cx)) ;
    const dh = dome ? clamp(g.rimY - topY + 26, 40, 230) : 14;
    c.save(); c.translate(0, -drop);
    const R = g.topHW + 6, ry = g.ry + 2, y = g.rimY - 2;
    // corpo da tampa
    const hot = g.hot; const lidCol = hot ? '#F7F4EC' : 'rgba(255,255,255,';
    c.beginPath(); c.moveTo(cx - R, y);
    if (dome) { c.bezierCurveTo(cx - R * 1.0, y - dh * .55, cx - R * .62, y - dh, cx, y - dh); c.bezierCurveTo(cx + R * .62, y - dh, cx + R * 1.0, y - dh * .55, cx + R, y); }
    else { c.lineTo(cx - R + 8, y - dh); c.lineTo(cx + R - 8, y - dh); c.lineTo(cx + R, y); }
    c.ellipse(cx, y, R, ry, 0, 0, Math.PI); c.closePath();
    if (hot) { const lg = c.createLinearGradient(cx - R, 0, cx + R, 0); lg.addColorStop(0, '#DDD7CA'); lg.addColorStop(.3, '#FFFFFF'); lg.addColorStop(.8, '#EFEBE1'); lg.addColorStop(1, '#CFC8B8'); c.fillStyle = hot && !dome ? lg : lg; c.globalAlpha = dome ? .78 : 1; c.fill(); c.globalAlpha = 1; }
    else { const lg = c.createLinearGradient(cx - R, 0, cx + R, 0); lg.addColorStop(0, 'rgba(255,255,255,.55)'); lg.addColorStop(.3, 'rgba(255,255,255,.2)'); lg.addColorStop(.8, 'rgba(255,255,255,.14)'); lg.addColorStop(1, 'rgba(255,255,255,.5)'); c.fillStyle = lg; c.fill(); }
    c.lineWidth = 2.5; c.strokeStyle = hot ? 'rgba(90,80,60,.35)' : 'rgba(255,255,255,.9)'; c.stroke();
    // disco superior (tampa plana)
    if (!dome) { c.beginPath(); c.ellipse(cx, y - dh, R - 8, ry - 2, 0, 0, TAU); c.fillStyle = hot ? '#FFFFFF' : 'rgba(255,255,255,.4)'; c.fill(); c.strokeStyle = hot ? 'rgba(90,80,60,.3)' : 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.ellipse(cx + 20, y - dh, 13, 5, 0, 0, TAU); c.fillStyle = 'rgba(0,50,35,.4)'; c.fill(); }
    // aba inferior
    c.beginPath(); c.ellipse(cx, y, R, ry, 0, 0, Math.PI); c.lineWidth = 7; c.strokeStyle = hot ? '#FFFFFF' : 'rgba(255,255,255,.85)'; c.stroke();
    c.beginPath(); c.ellipse(cx, y + 3, R - 2, ry, 0, .05, Math.PI - .05); c.lineWidth = 1.2; c.strokeStyle = 'rgba(40,40,30,.2)'; c.stroke();
    // brilho
    c.beginPath(); c.moveTo(cx - R * .72, y - dh * .55); c.quadraticCurveTo(cx - R * .5, y - dh * .95, cx - R * .1, y - dh * .96); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
    if (sp.straw) this._strawPart(c, g, sp, false);
    c.restore();
  }


  _strawGeom(g, sp) {
    const dome = sp.cream > 0; const topY = Math.min(g.rimY, this._top(g.cx));
    const dh = dome ? clamp(g.rimY - topY + 26, 40, 230) : 14; const y = g.rimY - 2;
    const a = 0.085; const px = g.cx + 30, py = y - dh;
    return { a, px, py, y, len: g.botY - 40 - py };
  }
  _strawPart(c, g, sp, inside) {
    if (!sp.straw) return; const st = this._strawGeom(g, sp);
    const f = this.lidFall === undefined ? 1 : this.lidFall; const drop = f * 380;
    c.save(); c.translate(0, -drop);
    if (inside) { c.beginPath(); c.rect(0, st.y - 4, 600, 900); c.clip(); this._cupPath(c, g, g.wall + 1, g.rimY, g.botY - 12, 12); c.clip(); }
    else { c.beginPath(); c.rect(0, -400, 600, st.y - 4 + 400); c.clip(); }
    c.translate(st.px, st.py); c.rotate(-st.a);
    const sg = c.createLinearGradient(-9, 0, 9, 0); sg.addColorStop(0, '#005A3B'); sg.addColorStop(.45, '#17A073'); sg.addColorStop(1, '#00573A');
    c.globalAlpha = inside ? .88 : 1;
    c.fillStyle = sg; c.beginPath(); c.roundRect(-9, -190, 18, 190 + st.len, 4); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-4, -190, 3, 190 + st.len);
    if (!inside) { c.fillStyle = '#00402B'; c.beginPath(); c.ellipse(0, -190, 9, 3, 0, 0, TAU); c.fill(); }
    c.restore();
  }

  // exporta PNG
  toBlob() { return new Promise(r => this.cv.toBlob(r, 'image/png')); }
}
