// Camadas de calda e tempero pintadas por tirinha (atlas em canvas) + fio contínuo, escorridas e névoa de pó.
import * as THREE from 'three';
import { seededRandom } from './geo.js';

const COLS = 8, ROWS = 8, CW = 96, CH = 160, W = COLS * CW, H = ROWS * CH;
const THRESH = [0.4, 1.6, 3.2]; // segundos acumulados para pouco, médio, muito
export const secondsFor = amt => [0, 0.55, 1.9, 3.4][amt];

function cv() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function atlasTex(c) {
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Layers {
  constructor(pot, fx) {
    this.pot = pot; this.fx = fx;
    this.sauceCv = cv(); this.powderCv = cv(); this.sx = this.sauceCv.getContext('2d'); this.px = this.powderCv.getContext('2d');
    this.sauceTex = atlasTex(this.sauceCv); this.powderTex = atlasTex(this.powderCv);
    this.events = []; this.runners = []; this.dirtyS = false; this.dirtyP = false; this.acc = {}; this.t = 0; this.emit = 0;
    this.ray = new THREE.Raycaster(); this.down = new THREE.Vector3(0, -1, 0);
    // fio
    this.S = 14; this.R = 5;
    const g = new THREE.BufferGeometry(), n = (this.S + 1) * this.R;
    this.spos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.spos, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let s = 0; s < this.S; s++) for (let r = 0; r < this.R; r++) { const a = s * this.R + r, b = s * this.R + (r + 1) % this.R, c = a + this.R, d = b + this.R; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius = 20;
    this.streamMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 });
    this.stream = new THREE.Mesh(g, this.streamMat); this.stream.visible = false; this.stream.frustumCulled = false; this.stream.renderOrder = 8;
    this.ending = null; this.last = null; this.wob = 0;
  }
  attach(scene) { scene.add(this.stream); }

  install(mat) {
    const self = this;
    mat.onBeforeCompile = sh => {
      sh.uniforms.sauceMap = { value: self.sauceTex }; sh.uniforms.powderMap = { value: self.powderTex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLy;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvLy = uv1;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sauceMap; uniform sampler2D powderMap; varying vec2 vLy;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec4 scL = texture2D(sauceMap, vLy); vec4 pwL = texture2D(powderMap, vLy);
          diffuseColor.rgb = mix(diffuseColor.rgb, scL.rgb, clamp(scL.a, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, pwL.rgb, pwL.a);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.1, scL.a * (1.0 - pwL.a * 0.6));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= (1.0 - max(scL.a, pwL.a * 0.9));');
    };
    mat.customProgramCacheKey = () => 'strip-layers';
  }

  // atribui célula do atlas e UV1 a cada tirinha
  prepare(strips) {
    strips.forEach((m, i) => {
      const base = m.userData.base || (m.userData.base = m.geometry);
      const g = base.clone(); const s = base.attributes.suv, uv1 = new Float32Array(s.count * 2), col = i % COLS, row = Math.floor(i / COLS);
      for (let k = 0; k < s.count; k++) {
        const x = col * CW + 2 + s.getX(k) * (CW - 4), y = row * CH + 2 + (1 - s.getY(k)) * (CH - 4);
        uv1[k * 2] = x / W; uv1[k * 2 + 1] = 1 - y / H;
      }
      g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); m.geometry = g; m.userData.cell = i;
    });
    this.strips = strips; this.repaint();
  }

  /* ---- pintura ---- */
  rect(cell) { return [(cell % COLS) * CW, Math.floor(cell / COLS) * CH]; }
  paintEvent(e) {
    const [kind, , cell, x0, y0, x1, y1, w, a, color] = e, ctx = kind === 0 ? this.sx : this.px, [cx, cy] = this.rect(cell);
    const lo = cx + 1, hi = cx + CW - 1, top = cy + 1, bot = cy + CH - 1, clx = v => Math.max(lo + w / 2, Math.min(hi - w / 2, v));
    ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.fillStyle = color;
    if (kind === 0) {
      ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(clx(x0), Math.max(top, Math.min(bot, y0))); ctx.lineTo(clx(x1), Math.max(top, Math.min(bot, y1))); ctx.stroke(); this.dirtyS = true;
    } else {
      const x = Math.max(lo, Math.min(hi - w, x0)), y = Math.max(top, Math.min(bot - w, y0)); ctx.fillRect(x, y, w, w * (0.7 + (x1 % 1) * 0.6)); this.dirtyP = true;
    }
  }
  log(e) { if (this.events.length < 30000) this.events.push(e); this.paintEvent(e); }
  repaint(skipId) {
    this.sx.clearRect(0, 0, W, H); this.px.clearRect(0, 0, W, H);
    const n = this.strips?.length || 0;
    for (const e of this.events) if (e[2] < n) this.paintEvent(e);
    this.dirtyS = this.dirtyP = true; this.flush(true);
  }
  flush(force) { this.fl = (this.fl || 0) + 1; if (!force && this.fl % 2) return; if (this.dirtyS) { this.sauceTex.needsUpdate = true; this.dirtyS = false; } if (this.dirtyP) { this.powderTex.needsUpdate = true; this.dirtyP = false; } }
  clearLayer(id) { this.events = this.events.filter(e => e[1] !== id); this.runners = this.runners.filter(r => r.id !== id); delete this.acc[id]; this.repaint(); this.pot.onChange?.(); }
  clearAll() { this.events = []; this.runners = []; this.acc = {}; this.repaint(); this.pot.onChange?.(); }

  /* ---- jato ---- */
  hitDown(origin, jitter = 0, rnd = Math.random) {
    const o = origin.clone(); if (jitter) { o.x += (rnd() - 0.5) * jitter; o.z += (rnd() - 0.5) * jitter; }
    this.ray.set(o, this.down); this.ray.far = 12;
    const h = this.ray.intersectObjects(this.strips, false)[0]; return h ? { h, o } : { h: null, o };
  }
  amtOf(id) { const a = this.acc[id] || 0; return a >= THRESH[2] ? 3 : a >= THRESH[1] ? 2 : a >= THRESH[0] ? 1 : 0; }

  // um quadro de aplicação. nozzle em coordenadas do mundo. retorna quantidade atual (0 a 3)
  pour(kind, def, nozzle, dt, rate = 1) {
    const e = dt * rate; this.acc[def.id] = (this.acc[def.id] || 0) + e; this.t += dt; this.emit += e; this.ending = null;
    const color = new THREE.Color(def.cor);
    if (kind === 'sauce') {
      const { h } = this.hitDown(nozzle, 0.22), miss = nozzle.y - 0.8;
      const hp = h ? h.point : new THREE.Vector3(nozzle.x, miss, nozzle.z);
      this.setStream(nozzle, hp, color, def.op, h ? 1 : 0.6);
      this.last = { nozzle: nozzle.clone(), hp: hp.clone(), color, op: def.op };
      if (h && h.uv1) while (this.emit > 0.028) { this.emit -= 0.028; this.drop(h, def); }
      else this.emit = Math.min(this.emit, 0.05);
    } else {
      this.stream.visible = false;
      const c1 = new THREE.Color(def.cor), c2 = new THREE.Color(def.cor2);
      for (let i = 0; i < 9 * Math.min(2, rate); i++) this.fx.spawn(nozzle.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.04, -0.05, (Math.random() - 0.5) * 0.04)),
        new THREE.Vector3((Math.random() - 0.5) * 0.7, -1.3 - Math.random() * 0.9, (Math.random() - 0.5) * 0.7), Math.random() < 0.6 ? c1 : c2, 0.011 + Math.random() * 0.012, 0.28 + Math.random() * 0.25);
      if (this.emit > 0.03) {
        const k = Math.floor(this.emit / 0.03); this.emit -= k * 0.03;
        for (let r = 0; r < k * 3; r++) { const { h } = this.hitDown(nozzle, 0.3); if (h?.uv1) this.dust(h, def); }
      }
    }
    return this.amtOf(def.id);
  }
  drop(h, def) {
    const cell = h.object.userData.cell, [cx, cy] = this.rect(cell), x = h.uv1.x * W, y = (1 - h.uv1.y) * H;
    const col = '#' + new THREE.Color(def.cor).getHexString(), a = Math.min(0.96, def.op + 0.12);
    const wb = 34 + Math.random() * 24;
    this.log([0, def.id, cell, x, y - 6, x + (Math.random() - 0.5) * 6, y + 18 + Math.random() * 40, wb, a * 0.9, col]);
    for (let k = 0; k < 3; k++) {
      if (this.runners.length > 70) break;
      this.runners.push({ id: def.id, cell, x: x + (Math.random() - 0.5) * wb, y: y + 6, len: 50 + Math.random() * 100, v: 45 + Math.random() * 45, w: 7 + Math.random() * 13, a, col, ph: Math.random() * 6, dist: 0, top: cy, bot: cy + CH - 4 });
    }
  }
  dust(h, def) {
    const cell = h.object.userData.cell, x = h.uv1.x * W, y = (1 - h.uv1.y) * H, [cx, cy] = this.rect(cell);
    const c1 = '#' + new THREE.Color(def.cor).getHexString(), c2 = '#' + new THREE.Color(def.cor2).getHexString();
    for (let i = 0; i < 11; i++) {
      const r = (Math.random() + Math.random() + Math.random() - 1.5) * 26;
      const a = Math.random() * 6.28, dx = Math.cos(a) * Math.abs(r), dy = Math.sin(a) * Math.abs(r) * 1.4;
      this.log([1, def.id, cell, x + dx, y + dy, Math.random() * 3, 0, 1.3 + Math.random() * 1.6, 0.7 + Math.random() * 0.3, Math.random() < 0.65 ? c1 : c2]);
    }
  }
  setStream(a, b, color, op, thick) {
    this.stream.visible = true; this.streamMat.color.copy(color); this.streamMat.opacity = Math.min(1, op + 0.15);
    const { S, R, spos } = this; const len = a.y - b.y; this.wob += 0.35;
    for (let s = 0; s <= S; s++) {
      const u = s / S, y = a.y + (b.y - a.y) * u, lag = Math.sin(this.wob + u * 5) * 0.006 * u;
      const r = (0.017 + 0.005 * Math.sin(this.wob * 1.3 + u * 9)) * thick * (1 - u * 0.25);
      for (let k = 0; k < R; k++) { const an = (k / R) * 6.283; const i = (s * R + k) * 3; spos[i] = a.x + (b.x - a.x) * u + lag + Math.cos(an) * r; spos[i + 1] = y; spos[i + 2] = a.z + (b.z - a.z) * u + Math.sin(an) * r; }
    }
    this.stream.geometry.attributes.position.needsUpdate = true;
  }
  endPour() {
    if (this.last && this.stream.visible) this.ending = { t: 0, ...this.last }; else this.stream.visible = false;
    this.emit = 0;
  }

  // avança escorridas e o rompimento do fio. retorna true se ainda há movimento
  update(dt) {
    let busy = false;
    if (this.ending) {
      const e = this.ending; e.t += dt; const k = Math.min(1, e.t / 0.32); busy = true;
      const top = e.nozzle.clone().lerp(e.hp, k * k), thin = 1 - k * 0.8;
      if (k >= 1) { this.stream.visible = false; this.ending = null; } else this.setStream(top, e.hp, e.color, e.op, thin);
    }
    if (this.runners.length) {
      busy = true;
      this.runners = this.runners.filter(r => {
        const step = r.v * dt * (1 - r.dist / (r.len * 1.15)), nx = r.x + Math.sin(r.ph + r.dist * 0.2) * 0.35 * dt * 12, ny = Math.min(r.bot, r.y + Math.max(2, step));
        this.paintEvent([0, r.id, r.cell, r.x, r.y, nx, ny, r.w * (1 - r.dist / (r.len * 1.4)), r.a * 0.95, r.col]);
        if (this.events.length < 30000) this.events.push([0, r.id, r.cell, r.x, r.y, nx, ny, r.w * (1 - r.dist / (r.len * 1.4)), r.a * 0.95, r.col]);
        r.dist += ny - r.y; r.x = nx; r.y = ny; return r.dist < r.len && r.y < r.bot;
      });
    }
    this.flush(); return busy || this.stream.visible || this.dirtyS || this.dirtyP;
  }
}
