import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CASE_DIM, MATERIALS, MODELS, BANDS, FACES } from './data.js';
import { bandCanvases, texFrom, BAND_MAT, PXMM } from './bandtex.js';
import { drawFace } from './faces.js';

const PI = Math.PI;
const BT = { sport: 2.5, ocean: 3.0, loop: 1.7, trail: 1.8, alpine: 3.0, milan: 1.5, modern: 2.1, link: 3.0 };
const SEG = 380;

// ---------- ambiente de estudio (softboxes) ----------
function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(60, 60, 60), new THREE.MeshBasicMaterial({ color: 0x3c3f46, side: THREE.BackSide })));
  const L = (w, h, pos, k, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  L(34, 14, [0, 26, 8], 7);              // topo
  L(8, 40, [-26, 2, 6], 5);              // tira esquerda
  L(8, 40, [26, 2, 4], 3.2);             // tira direita
  L(36, 20, [0, 0, 30], 1.5);            // frente (reflexo no vidro)
  L(40, 8, [0, -26, 4], 1.4, 0xfff0e0);  // rebatedor de baixo
  L(30, 10, [0, 8, -28], 3);             // contraluz
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.015); pm.dispose();
  return rt.texture;
}

// ---------- caixa ----------
function superellipse(a, b, n, steps = 192) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = i / steps * PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(new THREE.Vector2(a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)));
  }
  return pts;
}
function crownGeo(r, len) {
  const p = [new THREE.Vector2(0, 0), new THREE.Vector2(r * 1.02, 0), new THREE.Vector2(r * 1.02, len * 0.12)];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const y0 = len * (0.2 + 0.68 * i / n), y1 = len * (0.2 + 0.68 * (i + 0.5) / n);
    p.push(new THREE.Vector2(r * 0.9, y0 + 0.02), new THREE.Vector2(r, y0 + 0.12), new THREE.Vector2(r, y1), new THREE.Vector2(r * 0.9, y1 + 0.1));
  }
  p.push(new THREE.Vector2(r * 0.96, len * 0.9), new THREE.Vector2(r * 0.9, len), new THREE.Vector2(r * 0.55, len * 1.01), new THREE.Vector2(0, len * 1.01));
  return new THREE.LatheGeometry(p, 72);
}

function buildCase(model, size, caseMat) {
  const dim = CASE_DIM[size], ultra = model.ultra;
  const g = new THREE.Group(); g.name = 'case';
  const a = dim.w / 2, b = dim.h / 2, t = dim.t, n = ultra ? 5.4 : 4.1;
  const bs = ultra ? 1.4 : 1.7, bt = ultra ? 2.6 : 2.3, d = t - 2 * bt;
  const shape = new THREE.Shape(superellipse(a - bs, b - bs, n));
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 9, curveSegments: 1, steps: 1 }), caseMat);
  body.geometry.translate(0, 0, -d / 2); body.name = 'body'; g.add(body);
  // placa preta + display + vidro
  const zf = t / 2;
  const bez = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(superellipse(a - bs - 0.1, b - bs - 0.1, n))), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.25, metalness: 0.2 }));
  bez.position.z = zf + 0.02; g.add(bez);
  const ma = a - bs - (ultra ? 1.5 : 1.15), mb = b - bs - (ultra ? 1.5 : 1.15);
  const dg = new THREE.ShapeGeometry(new THREE.Shape(superellipse(ma, mb, n * 0.92)));
  const pos = dg.attributes.position, uv = dg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (2 * ma) + 0.5, pos.getY(i) / (2 * mb) + 0.5);
  const display = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  display.position.z = zf + 0.05; display.name = 'display'; g.add(display);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(superellipse(a - bs - 0.1, b - bs - 0.1, n))),
    new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.22 }));
  glass.position.z = zf + 0.1; glass.renderOrder = 3; g.add(glass);
  // costas
  const back = new THREE.Mesh(new THREE.CylinderGeometry(a * 0.74, a * 0.74, 0.8, 64), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.2, metalness: 0.1 }));
  back.rotation.x = PI / 2; back.position.z = -zf - 0.02; g.add(back);
  // coroa + botao lateral
  const rC = ultra ? 4.7 : 3.7, clen = ultra ? 4.2 : 3.3, cy = b * (ultra ? 0.2 : 0.2);
  const crown = new THREE.Mesh(crownGeo(rC, clen), caseMat); crown.rotation.z = -PI / 2; crown.position.set(a - 0.6, cy, 0.2); crown.name = 'crown'; g.add(crown);
  const btn = new THREE.Mesh(new RoundedBoxGeometry(2.2, ultra ? 9 : 8, ultra ? 3.2 : 2.6, 4, 0.9), caseMat); btn.position.set(a + 0.1, -b * 0.2 - (ultra ? 2 : 0), 0); g.add(btn);
  if (ultra) {
    const gm = caseMat;
    for (const s of [-1, 1]) { const gd = new THREE.Mesh(new RoundedBoxGeometry(5.2, 2, 8.4, 4, 0.8), gm); gd.position.set(a + 1.7, cy + s * (rC + 1.5), 0.2); g.add(gd); }
    const act = new THREE.Mesh(new RoundedBoxGeometry(2.4, 10, 3.6, 4, 1), new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.4, metalness: 0.1 }));
    act.position.set(-a - 0.05, b * 0.12, 0.2); act.name = 'action'; g.add(act);
  }
  g.userData = { dim, zf, display, ma, mb };
  return g;
}

// ---------- pulseira ----------
function profile(w, t, rc) {
  const P = []; const hw = w / 2, ht = t / 2;
  const edge = (x0, y0, x1, y1, nx, ny, k) => { for (let i = 0; i <= k; i++) { const u = i / k; P.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, nx, ny]); } };
  const arc = (cx, cy, a0, a1) => { for (let i = 1; i <= 3; i++) { const a = a0 + (a1 - a0) * i / 4; P.push([cx + Math.cos(a) * rc, cy + Math.sin(a) * rc, Math.cos(a), Math.sin(a)]); } };
  edge(-hw + rc, ht, hw - rc, ht, 0, 1, 6); arc(hw - rc, ht - rc, PI / 2, 0);
  edge(hw, ht - rc, hw, -ht + rc, 1, 0, 1); arc(hw - rc, -ht + rc, 0, -PI / 2);
  edge(hw - rc, -ht, -hw + rc, -ht, 0, -1, 6); arc(-hw + rc, -ht + rc, -PI / 2, -PI);
  edge(-hw, -ht + rc, -hw, ht - rc, -1, 0, 1); arc(-hw + rc, ht - rc, PI, PI / 2);
  return P;
}
function ripple(type, s, L) {
  let h = 0;
  if (type === 'ocean') h = 0.3 * (0.5 + 0.5 * Math.cos(2 * PI * s / 3.3));
  else if (type === 'link') { const g = Math.abs(Math.cos(PI * s / 6.2)); h = -0.36 * Math.pow(Math.max(0, (g - 0.9) / 0.1), 1.4); }
  else if (type === 'alpine') h = 0.12 * Math.sin(2 * PI * s / 1.7);
  else if (type === 'trail') h = 0.05 * Math.sin(2 * PI * s / 0.9);
  return h;
}
export function ringOf(dim) { return { Ay: dim.h / 2 + 33, Zs: 27 }; }

function buildBandGeo(type, dim, top) {
  const { Ay, Zs } = ringOf(dim);
  const w = dim.strap - 0.4, t = BT[type], rc = Math.min(t * 0.46, 0.9);
  const th0 = Math.asin((dim.h / 2 - 4) / Ay), th1 = top ? PI - 0.06 : PI;
  const ths = [], ss = [0];
  for (let i = 0; i <= SEG; i++) ths.push(th0 + (th1 - th0) * i / SEG);
  const pt = th => [Ay * Math.sin(th), Zs * Math.cos(th) - Zs];
  for (let i = 1; i <= SEG; i++) { const p0 = pt(ths[i - 1]), p1 = pt(ths[i]); ss[i] = ss[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); }
  const L = ss[SEG];
  const prof = profile(w, t, rc), K = prof.length;
  const aProf = new Float32Array((SEG + 1) * K * 4), aTan = new Float32Array((SEG + 1) * K), aTh = new Float32Array((SEG + 1) * K);
  const uv = new Float32Array((SEG + 1) * K * 2), posA = new Float32Array((SEG + 1) * K * 3);
  for (let i = 0; i <= SEG; i++) {
    const s = ss[i], eps = 0.05;
    const hh = ripple(type, s, L), dh = (ripple(type, s + eps, L) - ripple(type, s - eps, L)) / (2 * eps);
    const endK = 1 - 0.35 * Math.min(1, Math.max(0, (s - (L - 7)) / 7));
    for (let k = 0; k < K; k++) {
      const q = prof[k], idx = i * K + k, up = Math.max(0, q[3]);
      const y = q[1] > 0 ? q[1] * endK + hh : q[1] * endK;
      aProf.set([q[0], y, q[2], q[3]], idx * 4);
      aTan[idx] = -dh * up; aTh[idx] = ths[i];
      uv[idx * 2] = (q[0] + w / 2) / w; uv[idx * 2 + 1] = s / L;
    }
  }
  const idxs = [];
  for (let i = 0; i < SEG; i++) for (let k = 0; k < K; k++) {
    const k1 = (k + 1) % K, a = i * K + k, b = i * K + k1, c = (i + 1) * K + k1, d = (i + 1) * K + k;
    if (top) idxs.push(a, b, c, a, c, d); else idxs.push(a, c, b, a, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
  geo.setAttribute('aProf', new THREE.BufferAttribute(aProf, 4));
  geo.setAttribute('aTan', new THREE.BufferAttribute(aTan, 1));
  geo.setAttribute('aTh', new THREE.BufferAttribute(aTh, 1));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idxs);
  geo.userData = { L, th0, th1, w };
  return geo;
}

function bandMaterial(type, maps, uni, ring) {
  const bm = BAND_MAT[type];
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: maps.map, bumpMap: maps.bump, bumpScale: bm.bump, side: THREE.DoubleSide,
    metalness: bm.metalness, roughness: bm.roughness, clearcoat: bm.clearcoat || 0, clearcoatRoughness: bm.clearcoatRoughness || 0,
    sheen: bm.sheen || 0, sheenRoughness: bm.sheenRoughness || 0.5, sheenColor: new THREE.Color(0xffffff), envMapIntensity: bm.env
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.uShift = uni.uShift; sh.uniforms.uSide = uni.uSide; sh.uniforms.uEll = uni.uEll;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aProf; attribute float aTan; attribute float aTh;
        uniform float uShift; uniform float uSide; uniform vec2 uEll;
        varying float vCut;
        void ringAt(float th, out vec2 P, out vec2 N, out vec2 T) {
          P = vec2(uEll.x * sin(th), uEll.y * cos(th) - uEll.y);
          N = normalize(vec2(sin(th) / uEll.x, cos(th) / uEll.y));
          T = normalize(vec2(uEll.x * cos(th), -uEll.y * sin(th)));
        }`)
      .replace('#include <beginnormal_vertex>', `
        float th_ = aTh - uShift; vec2 P_, N_, T_; ringAt(th_, P_, N_, T_);
        vec3 objectNormal = normalize(vec3(aProf.z, uSide * (N_.x * aProf.w + T_.x * aTan), N_.y * aProf.w + T_.y * aTan));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(aProf.x, uSide * (P_.x + N_.x * aProf.y), P_.y + N_.y * aProf.y);
        vCut = th_ - 0.11;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCut;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCut < 0.0) discard;');
  };
  m.customProgramCacheKey = () => 'band';
  return m;
}

// ---------- utilidades ----------
const cache = new Map();
const CAP = innerWidth < 860 ? 12 : 22;
function getBandMaps(type, c1, c2, dim, top, L) {
  const key = [type, c1, c2, dim.strap, top ? 't' : 'b'].join('|');
  if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
  const c = bandCanvases(type, c1, c2, dim.strap - 0.4, L, top);
  const v = { map: texFrom(c.map, true), bump: texFrom(c.bump, false) };
  cache.set(key, v);
  if (cache.size > CAP) { const k0 = cache.keys().next().value; const o = cache.get(k0); o.map.dispose(); o.bump.dispose(); cache.delete(k0); }
  return v;
}
export function warmBand(type, c1, c2, dim) {
  const { Ay, Zs } = ringOf(dim); const L = approxL(dim);
  getBandMaps(type, c1, c2, dim, true, L); getBandMaps(type, c1, c2, dim, false, L);
}
function approxL(dim) {
  const { Ay, Zs } = ringOf(dim); const th0 = Math.asin((dim.h / 2 - 4) / Ay); let s = 0, prev = [Ay * Math.sin(th0), Zs * Math.cos(th0) - Zs];
  for (let i = 1; i <= SEG; i++) { const th = th0 + (PI - th0) * i / SEG; const p = [Ay * Math.sin(th), Zs * Math.cos(th) - Zs]; s += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; } return s;
}

function disposeGroup(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

// ---------- palco ----------
export class WatchStage {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.env = makeEnv(r); this.scene.environment = this.env;
    this.camera = new THREE.PerspectiveCamera(18, 1, 50, 900);
    this.frameH = 88;
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-60, 90, 120); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.6); rim.position.set(90, -20, -80); this.scene.add(rim);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.pivot = new THREE.Group(); this.root.add(this.pivot);
    this.caseMat = new THREE.MeshPhysicalMaterial({ color: 0x888888, metalness: 1, roughness: 0.3, envMapIntensity: 1.25, clearcoat: 0, clearcoatRoughness: 0.12 });
    this.caseGroup = null; this.band = null; this.cfg = null;
    this.yaw = 0; this.pitch = 0; this.drag = { x: 0, y: 0, on: false, t: 0 }; this.kick = { yaw: 0, pitch: 0, scale: 1 };
    this.face = { st: null, prev: null, t0: 0, wake: 1 };
    this.faceCanvas = document.createElement('canvas'); this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 8;
    this.clock = new THREE.Clock(); this.frame = 0; this.visible = true; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.busy = 0; this.ready = false;
    this._bind(); this.resize();
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  _bind() {
    const c = this.canvas, d = this.drag;
    c.addEventListener('pointerdown', e => { d.on = true; d.px = e.clientX; d.py = e.clientY; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!d.on) return; d.x = THREE.MathUtils.clamp(d.x + (e.clientX - d.px) * 0.009, -1.25, 1.25); d.y = THREE.MathUtils.clamp(d.y + (e.clientY - d.py) * 0.005, -0.5, 0.5); d.px = e.clientX; d.py = e.clientY; d.t = performance.now(); });
    const up = () => { d.on = false; d.t = performance.now(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    addEventListener('resize', () => this.resize());
    new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }).observe(c);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.clock.getDelta(); });
  }
  resize() {
    const c = this.canvas, w = c.clientWidth || 800, h = c.clientHeight || 600;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    const asp = w / h; this.camera.aspect = asp;
    const Hf = innerWidth > 860 ? this.frameH : Math.max(66, 56 / asp);
    this.camera.position.set(0, 0, (Hf / 2) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.camera.updateProjectionMatrix();
  }

  // ----- aplicar configuracao -----
  apply(cfg, opt = {}) {
    const prev = this.cfg; this.cfg = JSON.parse(JSON.stringify(cfg));
    const model = MODELS.find(m => m.id === cfg.model), fin = model.finishes.find(f => f.id === cfg.finish);
    const dim = CASE_DIM[cfg.size];
    const first = !prev;
    const caseChanged = first || prev.model !== cfg.model || prev.size !== cfg.size;
    const finChanged = first || prev.finish !== cfg.finish || caseChanged;
    const bandChanged = first || caseChanged || prev.band !== cfg.band || prev.bandColor !== cfg.bandColor;
    const faceChanged = first || prev.face !== cfg.face || prev.faceColor !== cfg.faceColor || prev.comps.join() !== cfg.comps.join() || caseChanged;
    if (caseChanged) this._setCase(model, cfg.size, first);
    if (finChanged) this._setFinish(fin, first || caseChanged);
    if (bandChanged) { this._setBand(cfg, dim, first, !!opt.noSlide); if (!first) setTimeout(() => this.warm(this.cfg), 1800); }
    if (faceChanged) this._setFace(cfg, first || caseChanged, prev && prev.face !== cfg.face);
    if (!first && !opt.silent) this._kick(caseChanged ? 0.7 : 0.4);
  }
  _kick(a) {
    if (this.reduced) return;
    gsap.killTweensOf(this.kick);
    this.kick.yaw = a * (Math.random() > 0.5 ? 1 : -1) * 0.7; this.kick.pitch = 0.05;
    gsap.to(this.kick, { yaw: 0, pitch: 0, duration: 1.8, ease: 'expo.out' });
  }
  _setCase(model, size, first) {
    if (this.caseGroup) { this.pivot.remove(this.caseGroup); disposeGroup(this.caseGroup); }
    this.caseGroup = buildCase(model, size, this.caseMat); this.pivot.add(this.caseGroup);
    this.caseGroup.userData.display.material.map = this.faceTex; this.caseGroup.userData.display.material.needsUpdate = true;
    const dim = CASE_DIM[size];
    // canvas do mostrador com a proporcao da tela
    const { ma, mb } = this.caseGroup.userData; const W = 768, H = Math.round(W * mb / ma);
    this.faceCanvas.width = W; this.faceCanvas.height = H; this.faceTex.dispose();
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 8;
    this.caseGroup.userData.display.material.map = this.faceTex; this.caseGroup.userData.display.material.needsUpdate = true;
    this.dim = dim;
    if (!first && !this.reduced) { this.caseGroup.scale.setScalar(0.9); gsap.to(this.caseGroup.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1,0.7)' }); }
  }
  _setFinish(fin, instant) {
    const mat = MATERIALS[fin.mat], m = this.caseMat, col = new THREE.Color(fin.hex);
    const dur = instant || this.reduced ? 0 : 0.6;
    const clear = mat.clear ? 1 : 0;
    const tgt = { metalness: mat.metal, roughness: mat.rough, clearcoat: clear };
    gsap.killTweensOf(m); gsap.killTweensOf(m.color);
    gsap.to(m.color, { r: col.r, g: col.g, b: col.b, duration: dur, ease: 'power2.out' });
    gsap.to(m, { ...tgt, duration: dur, ease: 'power2.out' });
    m.envMapIntensity = fin.mat === 'ce' ? 1.5 : 1.25;
    this.finish = fin;
    this.onFinish && this.onFinish(fin);
  }
  _clasp(type, dim) {
    const metalCol = { sport: this.finish && this.finish.hex || '#999', modern: '#2a2a2c', milan: '#b8b3aa', link: '#b8b3aa', ocean: '#a8a39b', trail: '#9b9890', alpine: '#a8a39b', loop: '#bdbdbd' }[type];
    const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(this.finish ? (type === 'sport' || type === 'modern' ? this.finish.hex : metalCol) : metalCol), metalness: 1, roughness: 0.3, envMapIntensity: 1.3 });
    const { Zs } = ringOf(dim);
    const c = new THREE.Mesh(new RoundedBoxGeometry(dim.strap + 0.8, 15, 3.4, 4, 1.0), m);
    c.position.set(0, 0, -2 * Zs - 1.9); return c;
  }
  _setBand(cfg, dim, first, noSlide) {
    const type = cfg.band, spec = BANDS[type], col = spec.colors.find(c => c.id === cfg.bandColor) || spec.colors[0];
    const L = approxL(dim), { Ay, Zs } = ringOf(dim);
    const maxShift = PI + 0.1;
    const mk = top => {
      const geo = buildBandGeo(type, dim, top), maps = getBandMaps(type, col.hex, col.hex2, dim, top, geo.userData.L);
      const uni = { uShift: { value: first || noSlide ? 0 : maxShift }, uSide: { value: top ? 1 : -1 }, uEll: { value: new THREE.Vector2(Ay, Zs) } };
      const mesh = new THREE.Mesh(geo, bandMaterial(type, maps, uni)); mesh.frustumCulled = false; mesh.userData.uni = uni; mesh.renderOrder = 1; return mesh;
    };
    const nb = { top: mk(true), bot: mk(false), clasp: this._clasp(type, dim), type };
    nb.clasp.scale.setScalar(first || noSlide ? 1 : 0.001);
    this.pivot.add(nb.top, nb.bot, nb.clasp);
    const old = this.band; this.band = nb;
    const dispose = b => { this.pivot.remove(b.top, b.bot, b.clasp); b.top.geometry.dispose(); b.bot.geometry.dispose(); b.top.material.dispose(); b.bot.material.dispose(); b.clasp.geometry.dispose(); b.clasp.material.dispose(); };
    if (first || noSlide || this.reduced) { if (old) dispose(old); nb.top.userData.uni.uShift.value = 0; nb.bot.userData.uni.uShift.value = 0; nb.clasp.scale.setScalar(1); return; }
    this.busy++;
    const tl = gsap.timeline({ onComplete: () => { if (old) dispose(old); this.busy--; } });
    if (old) {
      tl.to(old.clasp.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to(old.top.userData.uni.uShift, { value: maxShift, duration: 0.62, ease: 'power3.in' }, 0.02);
      tl.to(old.bot.userData.uni.uShift, { value: maxShift, duration: 0.62, ease: 'power3.in' }, 0.09);
    }
    const t0 = old ? 0.5 : 0;
    tl.to(nb.top.userData.uni.uShift, { value: 0, duration: 1.0, ease: 'power3.out' }, t0);
    tl.to(nb.bot.userData.uni.uShift, { value: 0, duration: 1.05, ease: 'power3.out' }, t0 + 0.08);
    tl.to(nb.clasp.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2)' }, t0 + 0.75);
  }
  _setFace(cfg, instant, swap) {
    const acc = cfg.faceHex;
    const st = { face: cfg.face, accent: acc, comps: cfg.comps.slice(0, FACES[cfg.face].slots), now: 0, t: 0 };
    const f = this.face;
    if (!instant && f.st && !this.reduced) { f.prev = f.st; f.t0 = performance.now(); }
    f.st = st; f.stable = false;
    if (!instant && !this.reduced) { f.wake = 0.55; gsap.to(f, { wake: 1, duration: 0.9, ease: 'power2.out' }); }
  }
  setWake(v) { this.face.wake = v; }

  // ----- laco -----
  _drawFace(now) {
    const f = this.face; if (!f.st) return;
    const ctx = this.faceCtx, W = this.faceCanvas.width, H = this.faceCanvas.height;
    const tr = f.prev ? Math.min(1, (performance.now() - f.t0) / 520) : 1;
    if (f.prev) {
      drawFace(ctx, W, H, { ...f.prev, now, t: now });
      const e = tr * tr * (3 - 2 * tr);
      ctx.save(); ctx.globalAlpha = e; ctx.translate(W / 2, H / 2); const sc = 0.96 + 0.04 * e; ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
      drawFace(ctx, W, H, { ...f.st, now, t: now }); ctx.restore();
      if (tr >= 1) f.prev = null;
    } else drawFace(ctx, W, H, { ...f.st, now, t: now });
    this.faceTex.needsUpdate = true;
    const d = this.caseGroup && this.caseGroup.userData.display;
    if (d) { const k = f.wake; d.material.color.setRGB(k, k, k); }
  }
  loop() {
    requestAnimationFrame(this.loop);
    if (!this.visible || document.hidden) return;
    const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.elapsedTime;
    const d = this.drag;
    if (!d.on && performance.now() - d.t > 1400) { d.x *= 1 - Math.min(1, dt * 1.6); d.y *= 1 - Math.min(1, dt * 1.6); }
    const sway = this.reduced ? 0 : 1;
    const ty = d.x + this.kick.yaw + Math.sin(t * 0.55) * 0.1 * sway - 0.12;
    const tp = d.y + this.kick.pitch + Math.sin(t * 0.43 + 1) * 0.045 * sway - 0.03;
    this.yaw += (ty - this.yaw) * Math.min(1, dt * 7); this.pitch += (tp - this.pitch) * Math.min(1, dt * 7);
    this.pivot.rotation.set(this.pitch, this.yaw, 0);
    this.pivot.position.set(0, Math.sin(t * 0.8) * 0.5 * sway, 0);
    this.frame++;
    if (this.frame % 2 === 0) this._drawFace(Date.now());
    this.renderer.render(this.scene, this.camera);
    if (!this.ready && this.frame > 2) { this.ready = true; try { this.precompile(); } catch (e) {} this.onReady && this.onReady(); }
  }
  precompile() {
    // compila as variantes de shader (verniz, tecido, metal) antes do primeiro uso
    const dim = this.dim, { Ay, Zs } = ringOf(dim), sc = new THREE.Scene(); sc.environment = this.env;
    const tmp = [];
    for (const [type, hex] of [['sport', '#1f2b49'], ['loop', '#2b3b5e'], ['milan', '#bcb7ae']]) {
      const maps = getBandMaps(type, hex, hex, dim, true, approxL(dim));
      const uni = { uShift: { value: 0 }, uSide: { value: 1 }, uEll: { value: new THREE.Vector2(Ay, Zs) } };
      const m = new THREE.Mesh(buildBandGeo(type, dim, true), bandMaterial(type, maps, uni)); m.frustumCulled = false; sc.add(m); tmp.push(m);
    }
    this.renderer.compile(sc, this.camera);
    setTimeout(() => { for (const m of tmp) { m.geometry.dispose(); m.material.dispose(); } }, 4000);
  }
  async warm(cfg) {
    const tok = this._wt = (this._wt || 0) + 1;
    const dim = CASE_DIM[cfg.size], model = MODELS.find(m => m.id === cfg.model);
    const jobs = [];
    for (const c of BANDS[cfg.band].colors) jobs.push([cfg.band, c]);
    for (const id of model.bands) if (id !== cfg.band) jobs.push([id, BANDS[id].colors[0]]);
    const L = approxL(dim);
    for (const [type, c] of jobs) {
      if (cache.size >= CAP - 2) break;
      for (const top of [true, false]) {
        await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 300 }));
        if (tok !== this._wt || this.busy) return;
        const m = getBandMaps(type, c.hex, c.hex2, dim, top, L);
        this.renderer.initTexture(m.map); this.renderer.initTexture(m.bump);
      }
    }
  }
}
