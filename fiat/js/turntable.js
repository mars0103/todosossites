/* Turntable: giro 360 com as 30 fotos oficiais por versão/cor, com mistura entre quadros,
   transição de pintura (varredura) entre cores/versões e câmera com zoom. */
(function () {
  const N = 30;
  const BLEND_OK = false; // mistura entre quadros gera imagem dupla (testado), então o giro troca de quadro seco como no site oficial
  const MOBILE = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
  const SCALE = MOBILE ? 0.72 : 1;
  const sets = new Map(); // key -> {key, frames[], pend[], n, used}
  let useClock = 0;
  const MAX_SETS = MOBILE ? 3 : 4;

  const fr = i => String(((i % N) + N) % N).padStart(2, '0');
  const url = (key, i) => 'assets/cars/' + key + '/' + fr(i) + '.webp';

  function getSet(key, scale) {
    let s = sets.get(key);
    if (!s) {
      s = { key, scale: scale || SCALE, frames: new Array(N).fill(null), pend: new Array(N).fill(null), n: 0, used: 0 };
      sets.set(key, s);
    }
    s.used = ++useClock;
    return s;
  }
  function evict(keep) {
    if (sets.size <= MAX_SETS) return;
    const arr = [...sets.values()].filter(s => !keep.includes(s.key)).sort((a, b) => a.used - b.used);
    while (sets.size > MAX_SETS && arr.length) {
      const s = arr.shift();
      s.frames.forEach(b => b && b.close && b.close());
      s.dead = true;
      sets.delete(s.key);
    }
  }

  const queue = [];
  let running = 0;
  const CONC = MOBILE ? 4 : 8;
  function pump() {
    while (running < CONC && queue.length) {
      const job = queue.shift();
      if (job.set.dead || job.set.frames[job.i]) { job.res(); continue; }
      running++;
      job.run().finally(() => { running--; pump(); });
    }
  }
  function loadFrame(set, i, crop, prio) {
    i = ((i % N) + N) % N;
    if (set.frames[i]) return Promise.resolve(set.frames[i]);
    if (set.pend[i]) {
      if (prio) { const q = queue.findIndex(j => j.set === set && j.i === i); if (q > 0) queue.unshift(queue.splice(q, 1)[0]); }
      return set.pend[i];
    }
    set.pend[i] = new Promise(res => {
      const job = {
        set, i, res,
        run: async () => {
          try {
            const r = await fetch(url(set.key, i));
            const blob = await r.blob();
            const sc = set.scale; const opts = sc < 1 ? { resizeWidth: Math.round(crop[2] * sc), resizeHeight: Math.round(crop[3] * sc), resizeQuality: 'high' } : undefined;
            const bm = await createImageBitmap(blob, crop[0], crop[1], crop[2], crop[3], opts);
            if (set.dead) { bm.close(); } else { set.frames[i] = bm; set.n++; }
          } catch (e) { console.warn('frame', set.key, i, e); }
          res(set.frames[i] || null);
        }
      };
      if (prio) queue.unshift(job); else queue.push(job);
      pump();
    });
    return set.pend[i];
  }

  // homografia unitária -> quadrilátero (Heckbert)
  function homography(q) {
    const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    let a, b, c, d, e, f, g, h;
    if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) { a = x1 - x0; b = x2 - x1; c = x0; d = y1 - y0; e = y2 - y1; f = y0; g = 0; h = 0; }
    else {
      const den = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
      // mapeia (u,v) com q0=(0,0) q1=(1,0) q2=(1,1) q3=(0,1)
    }
    return { a, b, c, d, e, f, g, h };
  }
  function proj(H, u, v) { const w = H.g * u + H.h * v + 1; return [(H.a * u + H.b * v + H.c) / w, (H.d * u + H.e * v + H.f) / w]; }
  // desenha textura (canvas) em perspectiva sobre o quadrilátero q, com malha de triângulos afins
  function drawQuadTexture(ctx, tex, q, nx, ny) {
    // normaliza q para a convenção q0=(0,0) q1=(1,0) q2=(1,1) q3=(0,1)
    const H = homography([q[0], q[1], q[2], q[3]]);
    const tw = tex.width, th = tex.height;
    ctx.save();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny;
      const P = [proj(H, u0, v0), proj(H, u1, v0), proj(H, u1, v1), proj(H, u0, v1)];
      const T = [[u0 * tw, v0 * th], [u1 * tw, v0 * th], [u1 * tw, v1 * th], [u0 * tw, v1 * th]];
      tri(ctx, tex, T[0], T[1], T[2], P[0], P[1], P[2]);
      tri(ctx, tex, T[0], T[2], T[3], P[0], P[2], P[3]);
    }
    ctx.restore();
  }
  function tri(ctx, tex, t0, t1, t2, p0, p1, p2) {
    // afim que leva t -> p
    const d = (t1[0] - t0[0]) * (t2[1] - t0[1]) - (t2[0] - t0[0]) * (t1[1] - t0[1]);
    if (!d) return;
    const a = ((p1[0] - p0[0]) * (t2[1] - t0[1]) - (p2[0] - p0[0]) * (t1[1] - t0[1])) / d;
    const c = ((p2[0] - p0[0]) * (t1[0] - t0[0]) - (p1[0] - p0[0]) * (t2[0] - t0[0])) / d;
    const b = ((p1[1] - p0[1]) * (t2[1] - t0[1]) - (p2[1] - p0[1]) * (t1[1] - t0[1])) / d;
    const dd = ((p2[1] - p0[1]) * (t1[0] - t0[0]) - (p1[1] - p0[1]) * (t2[0] - t0[0])) / d;
    const e = p0[0] - a * t0[0] - c * t0[1], f = p0[1] - b * t0[0] - dd * t0[1];
    // expande o triângulo 0.6px para evitar frestas
    const cx = (p0[0] + p1[0] + p2[0]) / 3, cy = (p0[1] + p1[1] + p2[1]) / 3;
    const ex = p => { const vx = p[0] - cx, vy = p[1] - cy, l = Math.hypot(vx, vy) || 1; return [p[0] + vx / l * 0.7, p[1] + vy / l * 0.7]; };
    const E = [ex(p0), ex(p1), ex(p2)];
    ctx.save(); ctx.beginPath(); ctx.moveTo(E[0][0], E[0][1]); ctx.lineTo(E[1][0], E[1][1]); ctx.lineTo(E[2][0], E[2][1]); ctx.closePath(); ctx.clip();
    ctx.transform(a, b, c, dd, e, f); ctx.drawImage(tex, 0, 0); ctx.restore();
  }
  class Turntable {
    constructor(canvas, crop) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.tmp = document.createElement('canvas'); this.tctx = this.tmp.getContext('2d');
      this.crop = crop;
      this.pos = 0;             // posição fracionária (0..30)
      this.cam = { z: 1, fx: 0.5, fy: 0.5, ox: 0, oy: 0 }; // zoom, foco (0..1 no recorte), deslocamento em px
      this.fill = { x: 0.9, y: 0.78 };
      this.cur = null; this.prev = null; this.trans = null;
      this.dirty = true; this.W = 0; this.H = 0; this.dpr = 1;
      this.onframe = null; this.blend = false;
      this._tick = this._tick.bind(this);
      this.alive = true;
      requestAnimationFrame(this._tick);
    }
    destroy() { this.alive = false; }
    setCrop(crop) { this.crop = crop; }
    resize(w, h, dpr) {
      this.W = w; this.H = h; this.dpr = dpr;
      this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
      this.tmp.width = this.cv.width; this.tmp.height = this.cv.height;
      this.dirty = true;
    }
    base() {
      const [, , cw, ch] = this.crop;
      return Math.min(this.W * this.fill.x / cw, this.H * this.fill.y / ch);
    }
    // converte coordenadas normalizadas do recorte (0..1) em px da tela (css)
    project(nx, ny) {
      const [, , cw, ch] = this.crop; const s = this.base() * this.cam.z;
      const cx = this.W / 2 + this.cam.ox, cy = this.H / 2 + this.cam.oy;
      return { x: cx + (nx - this.cam.fx) * cw * s, y: cy + (ny - this.cam.fy) * ch * s, s };
    }
    async setSet(key, opts = {}) {
      const set = getSet(key, opts.scale);
      evict([key, this.cur && this.cur.key].filter(Boolean));
      const i0 = Math.round(this.pos) % N;
      await loadFrame(set, i0, this.crop, true);
      // restante, em ordem de proximidade
      const order = [];
      for (let d = 1; d <= N / 2; d++) { order.push(i0 + d); if (d < N / 2) order.push(i0 - d); }
      order.forEach((i, k) => loadFrame(set, i, this.crop, k < 4));
      if (!this.cur || opts.instant) { this.cur = set; this.prev = null; this.trans = null; this.dirty = true; return; }
      if (this.cur === set) return;
      this.prev = this.cur; this.cur = set;
      const dur = opts.dur || 1.05;
      this.trans = { t: 0, dir: opts.dir || 0, t0: performance.now(), dur: dur * 1000, kind: opts.kind || 'wipe' };
      this.dirty = true;
    }
    frameFor(set, i) {
      i = ((i % N) + N) % N;
      if (set.frames[i]) return set.frames[i];
      for (let d = 1; d < N / 2; d++) {
        const a = set.frames[(i + d) % N] || set.frames[(i - d + N) % N];
        if (a) return a;
      }
      return null;
    }
    drawCar(ctx, set) {
      if (!set) return;
      const [, , cw, ch] = this.crop;
      const s = this.base() * this.cam.z * this.dpr;
      const dw = cw * s, dh = ch * s;
      const cx = (this.W / 2 + this.cam.ox) * this.dpr, cy = (this.H / 2 + this.cam.oy) * this.dpr;
      const dx = cx - this.cam.fx * dw, dy = cy - this.cam.fy * dh;
      let p = ((this.pos % N) + N) % N; const i = Math.floor(p); let f = p - i;
      if (this.blend) { f = Math.min(1, Math.max(0, (f - 0.2) / 0.6)); f = f * f * (3 - 2 * f); }
      if (!BLEND_OK || !this.blend || f < 0.025) { f = 0; p = Math.round(p); } else if (f > 0.975) { f = 0; p = Math.round(p); }
      const a = this.frameFor(set, f === 0 ? Math.round(p) : i);
      if (!a) return;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (f === 0) { ctx.globalAlpha = 1; ctx.drawImage(a, dx, dy, dw, dh); this.drawOverlays(ctx, ((Math.round(p) % N) + N) % N, dx, dy, s); return; }
      const b = this.frameFor(set, i + 1);
      ctx.globalAlpha = 1 - f; ctx.drawImage(a, dx, dy, dw, dh);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = f; ctx.drawImage(b, dx, dy, dw, dh);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    /* ---- sobreposições: placa personalizada (e adesivos) por quadro ---- */
    drawOverlays(ctx, fi, dx, dy, s) {
      if (this.plate && this.plate.tex && this.plateData) {
        const e = this.plateData[fi];
        if (e) {
          const cx = this.crop[0], cy = this.crop[1];
          const q = e.q.map(p => [dx + (p[0] - cx) * s, dy + (p[1] - cy) * s]);
          drawQuadTexture(ctx, this.plate.tex, q, 8, 3);
          const dark = Math.min(0.7, Math.max(0, 1 - e.l / 0.96));
          if (dark > 0.01) {
            ctx.save(); ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath();
            ctx.fillStyle = 'rgba(8,8,12,' + dark.toFixed(3) + ')'; ctx.fill(); ctx.restore();
          }
        }
      }
      if (this.stickerFn) this.stickerFn(ctx, fi, dx, dy, s);
    }
    draw() {
      const ctx = this.ctx, W = this.cv.width, H = this.cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (this.trans && this.prev) {
        this.drawCar(ctx, this.prev);
        const t = this.trans.t; const tc = this.tctx;
        tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, W, H);
        this.drawCar(tc, this.cur);
        // máscara em diagonal, borda macia
        const ang = (this.trans.dir === 1 ? Math.PI + 0.35 : -0.35);
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const q0 = this.project(0, 0), q1 = this.project(1, 1), dd = this.dpr;
        const rx0 = q0.x * dd, ry0 = q0.y * dd, rx1 = q1.x * dd, ry1 = q1.y * dd;
        const corners = [[rx0, ry0], [rx1, ry0], [rx0, ry1], [rx1, ry1]].map(c => c[0] * dx + c[1] * dy);
        const mn = Math.min(...corners), mx = Math.max(...corners), soft = (mx - mn) * 0.2;
        const e = mn - soft + (mx - mn + soft * 2) * t;
        const cx = W / 2, cy = H / 2, cp = cx * dx + cy * dy;
        const g = tc.createLinearGradient(cx + (e - soft - cp) * dx, cy + (e - soft - cp) * dy, cx + (e + soft - cp) * dx, cy + (e + soft - cp) * dy);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        tc.globalCompositeOperation = 'destination-in'; tc.fillStyle = g; tc.fillRect(0, 0, W, H);
        // brilho na borda da pintura nova
        const g2 = tc.createLinearGradient(cx + (e - soft * 1.1 - cp) * dx, cy + (e - soft * 1.1 - cp) * dy, cx + (e + soft * 0.1 - cp) * dx, cy + (e + soft * 0.1 - cp) * dy);
        g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.55, 'rgba(255,255,255,0.0)'); g2.addColorStop(0.8, 'rgba(255,255,255,0.55)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
        tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = g2; tc.fillRect(0, 0, W, H);
        tc.globalCompositeOperation = 'source-over';
        ctx.drawImage(this.tmp, 0, 0);
      } else {
        this.drawCar(ctx, this.cur);
      }
    }
    _tick(now) {
      if (!this.alive) return;
      if (this.trans) {
        const t = Math.min(1, (now - this.trans.t0) / this.trans.dur);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // easeInOutCubic
        this.trans.t = e; this.dirty = true;
        if (t >= 1) { this.trans = null; this.prev = null; }
      }
      if (this.dirty && this.W) {
        this.dirty = false; this.draw();
        if (this.onframe) this.onframe();
      }
      requestAnimationFrame(this._tick);
    }
    poke() { this.dirty = true; }
    isReady(set) { return !!(set && set.n); }
  }

  function release(prefix) { for (const [k, s] of [...sets]) if (k.startsWith(prefix)) { s.frames.forEach(b => b && b.close && b.close()); s.dead = true; sets.delete(k); } }
  window.Turntable = Turntable;
  window.TTutil = { homography, proj, drawQuadTexture };
  window.TT = { N, getSet, loadFrame, MOBILE, SCALE, sets, url, release };
})();
