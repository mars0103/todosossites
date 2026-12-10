import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const isMobile = matchMedia('(max-width: 760px)').matches;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeRenderer(canvas, opts = {}) {
  const r = new THREE.WebGLRenderer({
    canvas, antialias: !isMobile, alpha: !!opts.alpha, powerPreference: 'high-performance',
  });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.5));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = opts.exposure ?? 1.0;
  if (opts.alpha) r.setClearColor(0x000000, 0);
  return r;
}

export function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return tex;
}

/** Roda cb(dt, t) apenas enquanto o elemento está visível na viewport. */
export function loopWhenVisible(el, cb) {
  let vis = true, last = performance.now(), raf = 0;
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) { last = performance.now(); tick(); } }, { rootMargin: '120px' });
  io.observe(el);
  function tick() {
    cancelAnimationFrame(raf);
    if (!vis) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    cb(dt, now / 1000);
    raf = requestAnimationFrame(tick);
  }
  tick();
  return { get visible() { return vis; } };
}

/** Contorno de flor (n pétalas) como THREE.Shape */
export function flowerShape(n = 6, R = 1, k = 0.35, steps = 160) {
  const s = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rad = R * (k + (1 - k) * Math.pow(Math.abs(Math.cos(n * a / 2)), 0.75));
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  return s;
}

/** Converte canvas de altura (tons de cinza) em normal map. */
export function heightToNormal(src, strength = 2.5) {
  const w = src.width, h = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const oc = out.getContext('2d'); const od = oc.createImageData(w, h);
  const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
    const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    od.data[i] = (-dx / l * 0.5 + 0.5) * 255;
    od.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    od.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    od.data[i + 3] = 255;
  }
  oc.putImageData(od, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Une geometrias (não-indexadas) copiando position/normal e atribuindo aH/aPart */
export function mergeParts(parts) {
  let n = 0;
  const gs = parts.map(p => { const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; n += g.attributes.position.count; return { g, p }; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), aH = new Float32Array(n), aP = new Float32Array(n);
  let o = 0;
  for (const { g, p } of gs) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < c; i++) {
      const y = g.attributes.position.array[i * 3 + 1];
      aH[o + i] = Math.min(1, Math.max(0, y));
      aP[o + i] = p.part;
    }
    o += c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aH', new THREE.BufferAttribute(aH, 1));
  geo.setAttribute('aPart', new THREE.BufferAttribute(aP, 1));
  return geo;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
