// Cena 3D Milky Moo (Three.js r160). Um canvas fixo; copos de papel posicionados sobre elementos-âncora do DOM.
// Render sob demanda. Topo do milkshake: sorvete com micro-relevo, calda viscosa (canvas cor+relevo em malha brilhante que se espalha),
// chantilly volumétrico em espiral com pontas, coberturas com física própria (cai, quica, rola, empilha e congela).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const H = 3, RT = 1.18, RB = 0.84, WALL = 0.03, PEAK = 0.34, FOV = 26, CAMD = 20, ELEV = 0.46;
const YB = H - 0.14;                          // nível do sorvete (base da cúpula)
const ri = y => RB + (RT - RB) * (y / H);     // raio interno do copo
const RD = ri(YB) - 0.004;                    // raio da cúpula
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const shade = (h, k) => { const [r, g, b] = hex2rgb(h); return rgb2hex(r * k, g * k, b * k); };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
const light = (h, t) => mix(h, '#ffffff', t);
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const canvasTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- geometria ---------- */
function domeY(rn, th) {
  const base = PEAK * (1 - Math.pow(rn, 2.2));
  const swirl = 0.035 * Math.sin(th * 2 - rn * 8) * Math.sin(Math.PI * Math.min(1, rn * 1.05)) * (1 - rn * 0.4);
  const soft = 0.012 * Math.sin(th * 5 + rn * 11) * rn * (1 - rn);
  return base + swirl + soft;
}
function domeGeo(seg = 80, rings = 30) {
  const pos = [], uv = [], idx = [];
  pos.push(0, domeY(0, 0), 0); uv.push(0.5, 0.5);
  for (let r = 1; r <= rings; r++) {
    const rn = r / rings;
    for (let s = 0; s < seg; s++) {
      const th = (s / seg) * Math.PI * 2, x = rn * RD * Math.cos(th), z = rn * RD * Math.sin(th);
      pos.push(x, domeY(rn, th), z); uv.push(0.5 + x / (2 * RD), 0.5 - z / (2 * RD));
    }
  }
  for (let s = 0; s < seg; s++) idx.push(0, 1 + ((s + 1) % seg), 1 + s);
  for (let r = 1; r < rings; r++) for (let s = 0; s < seg; s++) {
    const a = 1 + (r - 1) * seg + s, b = 1 + (r - 1) * seg + ((s + 1) % seg), c = 1 + r * seg + s, d = 1 + r * seg + ((s + 1) % seg);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function wallGeo(y0, y1, off, seg = 96) {
  const pts = [], n = 24;
  for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); pts.push(new THREE.Vector2(ri(y) + off, y)); }
  return new THREE.LatheGeometry(pts, seg);
}
// tubo em espiral com seção em estrela (chantilly de bico, suspiro). Anéis em ordem para drawRange progressivo.
function swirlGeo(o = {}) {
  const { turns = 3.6, r0 = 0.66, tube = 0.15, lobes = 11, amp = 0.27, segs = 320, around = 48, lift = 1.18, seed = 7, colors = false } = o;
  const rnd = rng(seed), pos = [], col = [], idx = [];
  const C = t => {
    const th = t * turns * Math.PI * 2, rr = r0 * Math.pow(1 - t, 0.8) * (1 + 0.03 * Math.sin(t * 37 + seed) + 0.02 * Math.sin(t * 91));
    const y = t * turns * tube * lift + 0.6 * tube * 3.2 * Math.pow(ss(0.78, 1, t), 2) + tube * 0.5;
    return new THREE.Vector3(rr * Math.cos(th) + 0.14 * Math.pow(ss(0.86, 1, t), 2), y, rr * Math.sin(th));
  };
  const TR = t => tube * (1 - 0.9 * Math.pow(ss(0.83, 1, t), 1.15)) * (1 + 0.04 * Math.sin(t * 53));
  const warm = new THREE.Color('#F0E2D0'), white = new THREE.Color('#FFFFFF'), tmp = new THREE.Color();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, c = C(t), c2 = C(Math.min(1, t + 0.002)), c1 = C(Math.max(0, t - 0.002));
    const T = c2.clone().sub(c1).normalize();
    const th = t * turns * Math.PI * 2; let N = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)); N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize(); const tr = TR(t);
    for (let a = 0; a < around; a++) {
      const phi = (a / around) * Math.PI * 2, lobe = Math.cos(lobes * phi), rr = tr * (1 + amp * lobe * (1 - 0.6 * ss(0.9, 1, t)));
      const nx = N.x * Math.cos(phi) + B.x * Math.sin(phi), ny = N.y * Math.cos(phi) + B.y * Math.sin(phi), nz = N.z * Math.cos(phi) + B.z * Math.sin(phi);
      pos.push(c.x + nx * rr, c.y + ny * rr, c.z + nz * rr);
      if (colors) {
        const under = Math.max(0, -ny), inward = Math.max(0, -(nx * Math.cos(th) + nz * Math.sin(th)));
        const k = clamp(0.92 - 0.42 * under - 0.22 * inward + 0.1 * lobe - 0.12 * (1 - ss(0, 0.25, t)), 0, 1);
        tmp.copy(warm).lerp(white, k); col.push(tmp.r, tmp.g, tmp.b);
      }
    }
  }
  for (let i = 0; i < segs; i++) for (let a = 0; a < around; a++) {
    const a0 = i * around + a, a1 = i * around + ((a + 1) % around), b0 = (i + 1) * around + a, b1 = (i + 1) * around + ((a + 1) % around);
    idx.push(a0, b0, a1, a1, b0, b1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData = { segs, around, C, topY: C(1).y + tube * 0.1, r0, tube }; g.computeBoundingSphere(); return g;
}
function chunkGeo(detail = 0, seed = 1, flat = 0.55) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, rnd = rng(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
    if (!map.has(k)) map.set(k, 0.72 + rnd() * 0.5); const m = map.get(k);
    p.setXYZ(i, p.getX(i) * m, p.getY(i) * m * flat, p.getZ(i) * m);
  }
  g.computeVertexNormals(); return g;
}
function flakeGeo(r = 0.1, seed = 3, curl = 0.35) {
  const g = new THREE.CircleGeometry(r, 9), p = g.attributes.position, rnd = rng(seed);
  for (let i = 1; i < p.count; i++) { const k = 0.72 + rnd() * 0.45; p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, curl * (x * x + y * y * 0.4) * 5 * r + 0.15 * r * Math.sin(x * 40 * (0.1 / r))); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
}

/* ---------- texturas ---------- */
let patternImg = null, logoImg = null;
export function loadImages() {
  const ld = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  return Promise.all([ld('img/cow-pattern.png'), ld('img/logo-footer.png')]).then(([a, b]) => { patternImg = a; logoImg = b; });
}
// corpo do copo de papel: estampa de vaca contínua em volta (tiles espelhados, número par: sem emenda) + logo grande na frente
function cupCanvas() {
  const W = 2048, Hh = 1024, c = mkCanvas(W, Hh), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, Hh);
  if (patternImg) {
    const cols = 2, tw = W / cols, th = tw * (patternImg.height / patternImg.width), rows = Math.ceil(Hh / th) + 1;
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      x.save(); x.translate(i * tw + (i % 2 ? tw : 0), r * th + (r % 2 ? th : 0)); x.scale(i % 2 ? -1 : 1, r % 2 ? -1 : 1); x.drawImage(patternImg, 0, 0, tw, th); x.restore();
    }
  }
  // papel: leve granulado e escurecimento na base
  const rnd = rng(9); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.012 + rnd() * 0.03})`; x.fillRect(rnd() * W, rnd() * Hh, 1 + rnd() * 2, 1 + rnd() * 2); }
  const g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.82, 'rgba(60,30,40,0)'); g.addColorStop(1, 'rgba(60,30,40,.2)'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
  if (logoImg) { const d = 560; x.drawImage(logoImg, W / 2 - d / 2, Hh * 0.53 - d / 2, d, d * logoImg.height / logoImg.width); }
  return c;
}
function topCanvas(color, seed) {
  const S = 1024, c = mkCanvas(S, S), x = c.getContext('2d'), rnd = rng(seed);
  x.fillStyle = light(color, 0.04); x.fillRect(0, 0, S, S);
  const rg = x.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.5); rg.addColorStop(0, 'rgba(255,255,255,.14)'); rg.addColorStop(0.8, 'rgba(120,80,40,.05)'); rg.addColorStop(1, 'rgba(70,40,10,.28)'); x.fillStyle = rg; x.fillRect(0, 0, S, S);
  x.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    x.strokeStyle = k % 2 ? 'rgba(120,80,40,.07)' : 'rgba(255,255,255,.17)'; x.lineWidth = k % 2 ? 16 : 9; x.beginPath();
    for (let a = 0; a < 44; a += 0.07) { const rn = a / 44, th = a * 1.0 + k * 0.7 - 0.9; x[a ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(th) * rn * S * 0.48, S / 2 + Math.sin(th) * rn * S * 0.48 + (k % 2 ? 5 : 0)); }
    x.stroke();
  }
  for (let i = 0; i < 1700; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '90,60,30' : '255,255,255'},${0.04 + rnd() * 0.1})`; x.beginPath(); x.arc(rnd() * S, rnd() * S, 0.7 + rnd() * 1.9, 0, 7); x.fill(); }
  return c;
}
function topBumpCanvas() {
  const S = 768, c = mkCanvas(S, S), x = c.getContext('2d'), rnd = rng(31); x.fillStyle = '#767676'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { const v = rnd() < 0.5 ? 255 : 0; x.fillStyle = `rgba(${v},${v},${v},${0.03 + rnd() * 0.06})`; x.beginPath(); x.arc(rnd() * S, rnd() * S, 3 + rnd() * 12, 0, 7); x.fill(); }
  x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 7; if ('filter' in x) x.filter = 'blur(3px)'; x.beginPath();
  for (let a = 0; a < 44; a += 0.07) { const rn = a / 44, th = a * 1.0 - 0.9; x[a ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(th) * rn * S * 0.48, S / 2 + Math.sin(th) * rn * S * 0.48); }
  x.stroke(); if ('filter' in x) x.filter = 'none';
  for (let i = 0; i < 6000; i++) { const v = rnd() < 0.5 ? 255 : 0; x.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.08})`; x.fillRect(rnd() * S, rnd() * S, 1.5, 1.5); }
  return c;
}
function strawTex(kind) {
  const c = mkCanvas(64, 512), x = c.getContext('2d');
  if (kind === 'listrado') { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 512); x.fillStyle = '#EE8FAA'; for (let i = -2; i < 14; i++) { x.beginPath(); x.moveTo(0, i * 48); x.lineTo(64, i * 48 - 30); x.lineTo(64, i * 48 + 6); x.lineTo(0, i * 48 + 36); x.fill(); } }
  else if (kind === 'malhado') { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 512); const r = rng(5); for (let i = 0; i < 14; i++) { x.fillStyle = i % 3 ? '#1D1D1B' : '#F4A6C2'; x.beginPath(); const cx = r() * 64, cy = i * 37 + r() * 20; x.ellipse(cx, cy, 8 + r() * 12, 12 + r() * 14, r() * 3, 0, 7); x.fill(); } }
  return canvasTex(c);
}
function waferTex() {
  const c = mkCanvas(64, 256), x = c.getContext('2d'); x.fillStyle = '#B07A3E'; x.fillRect(0, 0, 64, 256);
  for (let i = -4; i < 24; i++) { x.fillStyle = i % 2 ? '#6B3B1C' : '#C99356'; x.beginPath(); x.moveTo(0, i * 14); x.lineTo(64, i * 14 - 20); x.lineTo(64, i * 14 - 8); x.lineTo(0, i * 14 + 12); x.fill(); }
  return canvasTex(c);
}
function blobTex(core) {
  const c = mkCanvas(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, `rgba(70,20,40,${core})`); g.addColorStop(0.4, `rgba(70,20,40,${core * 0.5})`); g.addColorStop(1, 'rgba(70,20,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

/* ---------- materiais ---------- */
function syrupMat(map, bump, scale) {
  const m = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: scale, transparent: true, roughness: 0.14, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.16, envMapIntensity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return m;
}
// SSS falso: borda quente e macia
function sssPatch(m, k = 0.2) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.4);
       outgoingLight += vec3(1.0, 0.86, 0.80) * rimF * ${k.toFixed(2)};
       #include <opaque_fragment>`);
  };
  return m;
}

/* ---------- peças (coberturas) ---------- */
const MAT = (o = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, ...o });
let SPECS = null;
function specs() {
  if (SPECS) return SPECS;
  const cap = new THREE.CapsuleGeometry(0.011, 0.055, 2, 5); cap.rotateZ(Math.PI / 2);
  const brown = r => mix('#3E2214', '#6B3A1E', r());
  const cherry = new THREE.SphereGeometry(0.15, 18, 14); cherry.scale(1, 0.94, 1);
  const stemC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0.03, 0.26, 0.02), new THREE.Vector3(0.1, 0.4, 0.06)]);
  const stem = new THREE.TubeGeometry(stemC, 8, 0.013, 5);
  const wafer = new THREE.CylinderGeometry(0.045, 0.045, 0.95, 14);
  const kiss = swirlGeo({ turns: 2.4, r0: 0.11, tube: 0.04, lobes: 8, amp: 0.22, segs: 80, around: 16, seed: 2 }); kiss.translate(0, -0.07, 0);
  SPECS = {
    granulado: { per: 55, parts: [{ geo: cap, mat: MAT({ roughness: 0.4 }), col: r => brown(r) }], s: [0.9, 1.25], tilt: 0.25, rad: 0.04, restK: 0.3, fric: 5, bounce: 0.3 },
    coco: { per: 80, parts: [{ geo: flakeGeo(0.06, 11, 0.5), mat: MAT({ roughness: 0.95 }), col: r => mix('#FFFDF4', '#F4EAD0', r()) }], s: [0.8, 1.35], tilt: 0.5, rad: 0.04, restK: 0.2, fric: 8, bounce: 0.08 },
    farelo: { per: 22, parts: [{ geo: chunkGeo(0, 4, 0.6), mat: MAT({ roughness: 0.9 }), col: r => r() < 0.16 ? '#E7DFCF' : mix('#241812', '#3B2A20', r()) }], s: [0.045, 0.11], tilt: 0.7, size: true, radK: 0.75, restK: 0.55, fric: 7, bounce: 0.15 },
    amanteigado: { per: 14, parts: [{ geo: chunkGeo(1, 8, 0.4), mat: MAT({ roughness: 0.85 }), col: r => mix('#D2A560', '#EBC888', r()) }], s: [0.06, 0.12], tilt: 0.7, size: true, radK: 0.8, restK: 0.5, fric: 7, bounce: 0.15 },
    pacoca: { per: 46, parts: [{ geo: chunkGeo(0, 9, 0.7), mat: MAT({ roughness: 0.95 }), col: r => mix('#BF8E55', '#DDB887', r()) }], s: [0.025, 0.06], tilt: 0.8, size: true, radK: 0.85, restK: 0.6, fric: 8, bounce: 0.12 },
    cornflakes: { per: 13, parts: [{ geo: flakeGeo(0.12, 21, 0.9), mat: MAT({ roughness: 0.55 }), col: r => mix('#D9982F', '#F0C46A', r()) }], s: [0.85, 1.25], tilt: 0.55, rad: 0.06, restK: 0.3, fric: 6, bounce: 0.15 },
    castanha: { per: 16, parts: [{ geo: chunkGeo(1, 13, 0.75), mat: MAT({ roughness: 0.35, metalness: 0.05 }), col: r => mix('#C9831F', '#E7B04C', r()) }], s: [0.04, 0.075], tilt: 0.8, size: true, radK: 0.9, restK: 0.6, fric: 5, bounce: 0.25 },
    suspiro: { per: 3, parts: [{ geo: kiss, mat: MAT({ roughness: 0.8 }), col: r => mix('#FFFFFF', '#F7F0E2', r()) }], s: [0.9, 1.25], tilt: 0.2, rad: 0.085, restK: 0.55, fric: 6, bounce: 0.2, upright: true },
    bolinhas: { per: 12, parts: [{ geo: new THREE.SphereGeometry(0.058, 12, 10), mat: MAT({ roughness: 0.3 }), col: r => r() < 0.5 ? '#3A2013' : '#F5ECD9' }], s: [0.95, 1.1], tilt: 0, rad: 0.058, restK: 0.85, fric: 1.4, bounce: 0.45 },
    wafer: { per: 1, parts: [{ geo: wafer, mat: MAT({ roughness: 0.55 }), col: () => '#ffffff', waferTex: true }], s: [0.95, 1.05], tilt: 0.55, lift: 0.3, upright: true, wafer: true, scripted: true },
    cereja: { per: 1, parts: [{ geo: cherry, mat: MAT({ roughness: 0.18 }), col: r => mix('#9C0F1F', '#C41A2B', r()) }, { geo: stem, mat: MAT({ roughness: 0.6 }), col: () => '#4B5A2A' }], s: [1, 1], tilt: 0.1, lift: 0.1, cherry: true, scripted: true }
  };
  return SPECS;
}
const WAF_T = () => { const t = waferTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.2); return t; };
const UP = new THREE.Vector3(0, 1, 0);

class Pieces {
  constructor(cup, parent, kind, seedBase) {
    this.cup = cup; this.kind = kind; this.spec = specs()[kind]; this.cap = this.spec.per * 3; this.level = 0; this.rmin = 0; this.cy = domeY(0, 0);
    const rnd = rng(seedBase * 97 + 3), sp = this.spec; this._m = new THREE.Matrix4(); this._z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.meshes = sp.parts.map(p => {
      const mat = p.mat.clone(); if (p.waferTex) mat.map = WAF_T();
      const m = new THREE.InstancedMesh(p.geo, mat, this.cap); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); return m;
    });
    this.items = [];
    for (let i = 0; i < this.cap; i++) {
      const it = { id: i, pc: this, r1: rnd(), r2: rnd(), r3: rnd(), r4: rnd(), r5: rnd(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), av: new THREE.Vector3(), q: new THREE.Quaternion(), qT: new THREE.Quaternion(), nrm: new THREE.Vector3(0, 1, 0), s: 1, rad: 0.05, state: 0, t: 0, delay: 0, sleepT: 0, age: 0, contact: false, dirty: false, land: new THREE.Vector3() };
      this.items.push(it);
      const cr = rng(seedBase * 1000 + i); sp.parts.forEach((p, k) => this.meshes[k].setColorAt(i, new THREE.Color(p.col(cr))));
      it.s = lerp(sp.s[0], sp.s[1], it.r3); it.rad = sp.size ? it.s * sp.radK : (sp.rad || 0.05) * it.s;
    }
    this.layout();
  }
  spawnXZ(it) {
    const rmin = this.rmin; const rn = Math.sqrt(lerp(rmin * rmin, 0.8 * 0.8, it.r1)), th = it.r2 * Math.PI * 2; return [rn * RD * Math.cos(th), rn * RD * Math.sin(th)];
  }
  layout() {
    const sp = this.spec, E = new THREE.Euler();
    this.items.forEach((it, i) => {
      if (!sp.scripted) return;
      let rn = Math.sqrt(lerp(this.rmin * this.rmin, 0.86 * 0.86, it.r1)), th = it.r2 * Math.PI * 2;
      if (sp.cherry) { if (i === 0) rn = 0; else { rn = Math.max(this.rmin + 0.1, 0.55); th = (i / 3) * Math.PI * 2 + 0.7; } }
      if (sp.wafer) { rn = Math.max(this.rmin, 0.35) + it.r1 * 0.35; th = (i * 2.1 + 0.4); }
      const cy = (sp.cherry && i === 0) ? this.cy : domeY(rn, th);
      it.land.set(rn * RD * Math.cos(th), cy + (sp.lift || 0) * (sp.cherry ? 1 : it.s) + it.r4 * 0.02, rn * RD * Math.sin(th));
      if (sp.wafer) { it.land.y = domeY(rn, th) + 0.33; E.set(0.35 * (i % 2 ? 1 : -1), 0, 0.5 * (i % 3 === 0 ? -1 : 1)); } else E.set((it.r4 - 0.5) * sp.tilt * 2, 0, (it.r5 - 0.5) * sp.tilt * 2);
      it.q.setFromEuler(E); it.q.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, it.r2 * 12.5));
      if (it.state === 3) { it.pos.copy(it.land); it.dirty = true; }
    });
  }
  respawn(it, delay = 0) {
    const [x, z] = this.spawnXZ(it); it.pos.set(x, 2.3 + it.r4 * 1.6, z); it.vel.set((it.r5 - 0.5) * 0.5, -1.2, (it.r1 - 0.5) * 0.5);
    it.av.set(it.r1 - 0.5, it.r2 - 0.5, it.r3 - 0.5).multiplyScalar(14); it.q.setFromEuler(new THREE.Euler(it.r1 * 6, it.r2 * 6, it.r3 * 6));
    it.state = 1; it.delay = delay; it.sleepT = 0; it.age = 0; it.contact = false; this.set(it.id, this._z); this.cup.plist.add(it);
  }
  setLevel(level, instant) {
    const want = this.spec.per * level; this.level = level; const sp = this.spec; let removed = false;
    for (let i = 0; i < this.cap; i++) {
      const it = this.items[i];
      if (i < want && (it.state === 0 || it.state === 4)) {
        if (sp.scripted) { it.state = instant ? 3 : 5; it.t = instant ? 1 : 0; it.delay = instant ? 0 : i * 0.1; it.pos.copy(it.land); it.dirty = true; if (!instant) this.set(i, this._z); }
        else this.respawn(it, instant ? 0 : (i % sp.per) * 0.014 + Math.floor(i / sp.per) * 0.12 + it.r5 * 0.2);
      } else if (i >= want && it.state !== 0 && it.state !== 4) {
        it.state = instant ? 0 : 4; it.t = 0; removed = true; this.cup.plist.delete(it);
        if (instant) this.set(i, this._z);
      }
    }
    this.apply(0, true); if (removed) this.cup.wakeAll();
  }
  apply(dt, force) {
    let top = 0; const m = this._m, p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), tq = new THREE.Quaternion();
    for (let i = 0; i < this.cap; i++) {
      const it = this.items[i], st = it.state; if (st === 0) continue; top = i + 1;
      if (st === 1) continue;
      if (st === 5) {
        if (it.delay > 0) { it.delay -= dt; continue; }
        it.t = Math.min(1, it.t + dt / 0.55); const t = it.t; p.copy(it.land); p.y += 2.6 * (1 - t * t); tq.setFromAxisAngle(UP, (1 - t) * 4); q.copy(it.q).premultiply(tq); s.setScalar(it.s); m.compose(p, q, s); this.set(i, m); if (t >= 1) { it.state = 3; it.pos.copy(it.land); this.cup.stage.cb.landed?.(); } continue;
      }
      if (st === 4) { it.t = Math.min(1, it.t + dt / 0.22); s.setScalar(it.s * (1 - it.t)); m.compose(it.pos, it.q, s); this.set(i, m); if (it.t >= 1) it.state = 0; continue; }
      if (st === 2 || it.dirty || force) { s.setScalar(it.s); m.compose(it.pos, it.q, s); this.set(i, m); it.dirty = false; }
    }
    this.meshes.forEach(mm => { mm.count = top; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; });
  }
  active() { return this.items.some(it => it.state === 5 || it.state === 4); }
  set(i, m) { this.meshes.forEach(mm => mm.setMatrixAt(i, m)); }
}

/* ---------- copo ---------- */
export class Cup {
  constructor(stage, { seed = 1, hero = false } = {}) {
    this.stage = stage; this.hero = hero; this.seed = seed;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.top = new THREE.Group(); this.top.position.y = YB; this.body.add(this.top);
    this.state = { flavor: null, size: 1, caldas: new Set(), tops: {}, straw: 'nenhum' }; this.filled = false;
    this.anim = []; this.spin = 0; this.spinT = 0; this.plist = new Set(); this.grid = new Map(); this.acc = 0;
    const lowQ = stage.low;
    // sombras de contato
    const sh1 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.0), new THREE.MeshBasicMaterial({ map: blobTex(0.38), transparent: true, depthWrite: false })); sh1.rotation.x = -Math.PI / 2; sh1.position.y = -0.03;
    const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.1), new THREE.MeshBasicMaterial({ map: blobTex(0.85), transparent: true, depthWrite: false })); sh2.rotation.x = -Math.PI / 2; sh2.position.y = -0.02;
    this.group.add(sh1, sh2);
    // copo de papel, opaco e fosco
    this.paperTex = canvasTex(cupCanvas());
    const paper = new THREE.MeshStandardMaterial({ map: this.paperTex, roughness: 0.62, metalness: 0, envMapIntensity: 0.55 });
    const outer = new THREE.Mesh(wallGeo(0, H, WALL, 112), paper); outer.rotation.y = Math.PI; outer.receiveShadow = true; this.body.add(outer);
    const inner = new THREE.Mesh(wallGeo(YB - 0.4, H, -0.002, 96), new THREE.MeshStandardMaterial({ color: 0xF6F2EC, roughness: 0.8, side: THREE.BackSide })); inner.receiveShadow = true; this.body.add(inner);
    const white = new THREE.MeshStandardMaterial({ color: 0xFBF8F3, roughness: 0.55, envMapIntensity: 0.6 });
    const lip = new THREE.Mesh(new THREE.TorusGeometry(ri(H) + WALL * 0.55, 0.052, 14, 112), white); lip.rotation.x = Math.PI / 2; lip.position.y = H; lip.castShadow = true; lip.receiveShadow = true; this.body.add(lip);
    const foot = new THREE.Mesh(new THREE.TorusGeometry(RB + WALL * 0.6, 0.04, 10, 96), white); foot.rotation.x = Math.PI / 2; foot.position.y = 0.04; this.body.add(foot);
    // sorvete
    this.dGeo = domeGeo(); this.topCan = topCanvas('#F2E6C8', 5); this.topTex = canvasTex(this.topCan);
    this.bumpTex = canvasTex(topBumpCanvas(), false);
    const dm = new THREE.MeshPhysicalMaterial({ map: this.topTex, bumpMap: this.bumpTex, bumpScale: 2.2, roughness: 0.46, metalness: 0, sheen: 0.28, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff2e2'), clearcoat: 0.06, clearcoatRoughness: 0.5, envMapIntensity: 0.8 });
    this.dome = new THREE.Mesh(this.dGeo, sssPatch(dm, 0.1)); this.dome.position.y = YB; this.dome.receiveShadow = true; this.body.add(this.dome);
    // calda no topo
    this.TS = lowQ ? 640 : 768; this.sTop = mkCanvas(this.TS, this.TS); this.sTopB = mkCanvas(this.TS / 2, this.TS / 2); this.sTopX = this.sTop.getContext('2d'); this.sTopBX = this.sTopB.getContext('2d');
    this.sTopTex = canvasTex(this.sTop); this.sTopBTex = canvasTex(this.sTopB, false); this.clearBump(this.sTopBX, this.TS / 2, this.TS / 2);
    this.synTop = new THREE.Mesh(this.dGeo, syrupMat(this.sTopTex, this.sTopBTex, 3.4)); this.synTop.position.y = YB + 0.006; this.synTop.renderOrder = 2; this.synTop.receiveShadow = true; this.body.add(this.synTop);
    // pó
    this.dustC = mkCanvas(1024, 1024); this.dustTex = canvasTex(this.dustC);
    this.dust = new THREE.Mesh(this.dGeo, new THREE.MeshStandardMaterial({ map: this.dustTex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.dust.position.y = YB + 0.012; this.dust.renderOrder = 3; this.dust.receiveShadow = true; this.body.add(this.dust);
    this.pieces = {}; this.chan = null; this.chanLevel = 0; this.chanProg = 1; this.chanRc = 0; this.chanBase = 0; this.chanTop = 0;
    this.last = null; this.dirtyTop = false; this.strokeLen = {}; this.recent = []; this.spreadAcc = 0; this.stampN = 0;
    this.straw = new THREE.Group(); this.top.add(this.straw);
    this.group.visible = false; this.dome.visible = false; this.synTop.visible = false; this.dust.visible = false;
    this.setSize(1, true);
  }
  clearBump(x, w, h) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
  setSize(mult, instant) {
    this.state.size = mult;
    if (instant) { this.body.scale.setScalar(mult); this.stage.invalidate(); return; }
    this.addAnim(0.5, t => { const e = 1 - Math.pow(1 - t, 3); this.body.scale.setScalar(lerp(this._ms || this.body.scale.x, mult, e)); }, () => { this._ms = null; }, () => { this._ms = this.body.scale.x; });
  }
  setFlavor(f, instant) {
    const first = !this.filled; this.state.flavor = f; this.flavor = f;
    this.topCan = topCanvas(f.creme, 17 + f.nome.length); this.topTex.image = this.topCan; this.topTex.needsUpdate = true; this.filled = true;
    const setS = k => { this.dome.scale.y = this.synTop.scale.y = this.dust.scale.y = k; };
    if (instant) { this.dome.visible = this.synTop.visible = this.dust.visible = true; setS(1); this.stage.invalidate(); return; }
    if (first) {
      this.dome.visible = this.synTop.visible = this.dust.visible = true; setS(0.02);
      this.addAnim(1.1, t => { const e = 1 - Math.pow(1 - t, 2.4); setS(Math.max(0.02, e + 0.07 * Math.sin(e * Math.PI))); }, () => setS(1));
    } else this.addAnim(0.45, t => setS(1 + 0.07 * Math.sin(t * Math.PI)), () => setS(1));
    this.stage.invalidate();
  }
  addAnim(dur, fn, done, start) { if (start) start(); this.anim.push({ t: 0, dur, fn, done }); this.stage.invalidate(); }
  /* ----- calda ----- */
  stamp(px, py, r, col, halo = true) {
    const x = this.sTopX, bx = this.sTopBX, k = this.TS / 1024; r *= k;
    if (halo) { x.globalCompositeOperation = 'destination-over'; const g = x.createRadialGradient(px, py, r * 0.7, px, py, r * 2.0); g.addColorStop(0, 'rgba(40,15,0,.22)'); g.addColorStop(1, 'rgba(40,15,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 2.0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }
    x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    const h = 0.5, bg = bx.createRadialGradient(px * h, py * h, 0, px * h, py * h, r * h); bg.addColorStop(0, '#fff'); bg.addColorStop(0.55, '#c8c8c8'); bg.addColorStop(1, '#000');
    bx.globalCompositeOperation = 'lighten'; bx.fillStyle = bg; bx.beginPath(); bx.arc(px * h, py * h, r * h, 0, 7); bx.fill(); bx.globalCompositeOperation = 'source-over';
    this.dirtyTop = true;
  }
  strokeAt(uv, calda, speed = 200) {
    const S = this.TS, k = S / 1024, px = uv.x * S, py = (1 - uv.y) * S, dx = (px / S - 0.5) * 2, dz = (py / S - 0.5) * 2, rn = Math.hypot(dx, dz);
    if (rn > 0.985) { this.last = null; return; }
    // acumula perto da borda (calda empoça onde encontra o papel)
    const r = clamp(14.5 - speed * 0.006, 8.5, 14.5) * (1 + 0.55 * ss(0.76, 0.96, rn)), L = this.last, now = performance.now();
    const rec = (x, y, rr) => { if ((this.stampN++ % 2) === 0) this.recent.push({ x, y, r: rr, k: 1, col: calda.cor, t: now }); };
    if (L && L.id === calda.id) {
      const d = Math.hypot(px - L.px, py - L.py) / k, n = Math.max(1, Math.ceil(d / (r * 0.4)));
      for (let i = 1; i <= n; i++) { const x = lerp(L.px, px, i / n), y = lerp(L.py, py, i / n); this.stamp(x, y, r, calda.cor); rec(x, y, r); }
      this.strokeLen[calda.id] = (this.strokeLen[calda.id] || 0) + d;
    } else { this.stamp(px, py, r, calda.cor); rec(px, py, r); }
    this.last = { px, py, id: calda.id }; if ((this.strokeLen[calda.id] || 0) > 40) this.state.caldas.add(calda.id);
    this.stage.invalidate();
  }
  endStroke() { this.last = null; }
  clearSyrup() {
    this.sTopX.clearRect(0, 0, this.TS, this.TS); this.clearBump(this.sTopBX, this.TS / 2, this.TS / 2); this.strokeLen = {}; this.state.caldas.clear(); this.last = null; this.recent.length = 0;
    this.sTopTex.needsUpdate = true; this.sTopBTex.needsUpdate = true; this.stage.invalidate();
  }
  pourAuto(calda, dur = 2.4, instant = false) {
    const path = [], N = 150;
    for (let i = 0; i <= 56; i++) { const th = i / 56 * Math.PI * 2 + 0.2, rn = 0.88; path.push({ x: 0.5 + 0.5 * rn * Math.cos(th), y: 0.5 + 0.5 * rn * Math.sin(th) }); }
    for (let i = 0; i <= N; i++) { const t = i / N, th = t * 2.2 * Math.PI * 2 + 0.6, rn = lerp(0.7, 0.1, Math.pow(t, 0.9)); path.push({ x: 0.5 + 0.5 * rn * Math.cos(th), y: 0.5 + 0.5 * rn * Math.sin(th) }); }
    const step = k => this.strokeAt({ x: path[k].x, y: 1 - path[k].y }, calda, 140);
    this.last = null;
    if (instant) { path.forEach((_, k) => step(k)); this.endStroke(); this.recent.length = 0; this.flush(); return; }
    let k = 0; this.addAnim(dur, t => { const target = Math.floor(t * path.length); while (k < Math.min(target, path.length - 1)) step(k++); }, () => { while (k < path.length) step(k++); this.endStroke(); });
  }
  flush() { if (this.dirtyTop) { this.sTopTex.needsUpdate = true; this.sTopBTex.needsUpdate = true; this.dirtyTop = false; } }
  // a calda recém-aplicada se espalha devagar (viscosidade)
  spread(dt) {
    if (!this.recent.length) return false;
    this.spreadAcc += dt; if (this.spreadAcc < 0.09) return true; this.spreadAcc = 0; const now = performance.now(), k = this.TS / 1024 / this.TS * this.TS;
    for (let i = this.recent.length - 1; i >= 0; i--) {
      const p = this.recent[i], age = (now - p.t) / 1000; if (age > 3.4) { this.recent.splice(i, 1); continue; }
      const g = 1 + 0.5 * (1 - Math.exp(-age * 1.0)); if (g - p.k > 0.025) { p.k = g; this.stamp(p.x, p.y, p.r * g * 0.97, p.col, false); }
    }
    return true;
  }
  /* ----- superfície para a física ----- */
  surfY(x, z) {
    const rr = Math.hypot(x, z), r = Math.min(1, rr / RD); let y = domeY(r, Math.atan2(z, x));
    if (this.chanLevel && rr < this.chanRc) { const t = 1 - rr / this.chanRc; y = Math.max(y, this.chanBase + (this.chanTop - this.chanBase) * Math.pow(t, 1.1)); }
    return y;
  }
  surfN(x, z, out) {
    const e = 0.03, hx = this.surfY(x + e, z) - this.surfY(x - e, z), hz = this.surfY(x, z + e) - this.surfY(x, z - e);
    return out.set(-hx / (2 * e), 1, -hz / (2 * e)).normalize();
  }
  wakeAll() { this.plist.forEach(it => { if (it.state === 3) { it.state = 2; it.sleepT = 0; it.age = 0; } }); }
  targetQ(it, n) {
    const sp = it.pc.spec, E = new THREE.Euler((it.r4 - 0.5) * sp.tilt * 2, 0, (it.r5 - 0.5) * sp.tilt * 2);
    const a = new THREE.Quaternion().setFromUnitVectors(UP, sp.upright ? UP : n);
    return it.qT.copy(a).multiply(new THREE.Quaternion().setFromAxisAngle(UP, it.r2 * 12.5)).multiply(new THREE.Quaternion().setFromEuler(E));
  }
  stepPhys(dt) {
    const list = this.plist; if (!list.size) return false;
    const G = 15, cell = 0.16, grid = this.grid; grid.clear(); let awake = false;
    const key = (x, y, z) => ((Math.floor(x / cell) + 32) * 64 + Math.floor(y / cell) + 32) * 64 + Math.floor(z / cell) + 32;
    for (const it of list) { if (it.state === 2 || it.state === 3) { const k = key(it.pos.x, it.pos.y, it.pos.z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(it); } }
    const n = new THREE.Vector3(), dv = new THREE.Vector3(), nn = new THREE.Vector3(), dq = new THREE.Quaternion();
    for (const it of list) {
      if (it.state === 1) { awake = true; it.delay -= dt; if (it.delay <= 0) { it.state = 2; it.dirty = true; } continue; }
      if (it.state !== 2) continue; awake = true; const sp = it.pc.spec;
      it.age += dt; it.vel.y -= G * dt; const damp = Math.exp(-0.2 * dt); it.vel.multiplyScalar(damp); it.pos.addScaledVector(it.vel, dt);
      const x = it.pos.x, z = it.pos.z, rest = it.rad * sp.restK, sy = this.surfY(x, z) + rest; it.contact = false;
      if (it.pos.y < sy) {
        this.surfN(x, z, n); it.pos.y = sy; const vn = it.vel.dot(n);
        if (vn < 0) { const e = Math.abs(vn) > 1.0 ? sp.bounce : 0; it.vel.addScaledVector(n, -(1 + e) * vn); }
        const onCream = this.chanLevel && Math.hypot(x, z) < this.chanRc && sy - rest > domeY(Math.min(1, Math.hypot(x, z) / RD), Math.atan2(z, x)) + 0.02;
        const f = Math.exp(-sp.fric * (onCream ? 9 : 1) * dt); const vn2 = it.vel.dot(n); dv.copy(n).multiplyScalar(vn2); it.vel.sub(dv).multiplyScalar(f).add(dv);
        it.contact = true; it.nrm.lerp(n, 0.5).normalize(); it.av.multiplyScalar(Math.exp(-9 * dt));
      }
      const rr = Math.hypot(it.pos.x, it.pos.z), lim = RD - it.rad * 0.4;
      if (rr > lim) { const ux = it.pos.x / rr, uz = it.pos.z / rr; it.pos.x = ux * lim; it.pos.z = uz * lim; const vr = it.vel.x * ux + it.vel.z * uz; if (vr > 0) { it.vel.x -= 1.3 * vr * ux; it.vel.z -= 1.3 * vr * uz; } }
      // colisão entre peças (empilhar)
      const cx = Math.floor(it.pos.x / cell) + 32, cy = Math.floor(it.pos.y / cell) + 32, cz = Math.floor(it.pos.z / cell) + 32;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const arr = grid.get(((cx + a) * 64 + cy + b) * 64 + cz + c); if (!arr) continue;
        for (const o of arr) {
          if (o === it) continue; dv.subVectors(it.pos, o.pos); const d2 = dv.lengthSq(), md = (it.rad + o.rad) * 0.8;
          if (d2 > 0 && d2 < md * md) {
            const d = Math.sqrt(d2); dv.multiplyScalar(1 / d); const ov = md - d;
            if (o.state === 3) it.pos.addScaledVector(dv, ov); else if (o.id < it.id || o.pc !== it.pc) { it.pos.addScaledVector(dv, ov * 0.5); o.pos.addScaledVector(dv, -ov * 0.5); } else it.pos.addScaledVector(dv, ov * 0.5);
            const vn = it.vel.dot(dv); if (vn < 0) it.vel.addScaledVector(dv, -vn * 1.12);
            it.vel.multiplyScalar(Math.exp(-3 * dt)); if (dv.y > 0.4) { it.contact = true; it.nrm.lerp(UP, 0.35).normalize(); }
          }
        }
      }
      // orientação
      if (it.contact) { this.targetQ(it, it.nrm); it.q.slerp(it.qT, Math.min(1, dt * 11)); }
      else { const w = it.av.length(); if (w > 1e-4) { dq.setFromAxisAngle(nn.copy(it.av).normalize(), w * dt); it.q.premultiply(dq); } }
      it.dirty = true;
      const sp2 = it.vel.length();
      if (it.contact && sp2 < 0.32) { it.sleepT += dt; } else it.sleepT = 0;
      if (it.sleepT > 0.25 || it.age > 5) { it.state = 3; this.targetQ(it, it.nrm); it.q.copy(it.qT); it.vel.set(0, 0, 0); it.dirty = true; this.stage.cb.landed?.(); }
    }
    return awake;
  }
  settleNow() { let n = 0; this.plist.forEach(it => { if (it.state === 1) it.delay = 0; }); while (n++ < 900 && this.stepPhys(1 / 90)); Object.values(this.pieces).forEach(p => p.apply(0, true)); }
  /* ----- coberturas ----- */
  hasChan() { return this.chanLevel > 0; }
  setTopping(id, level, instant) {
    this.state.tops[id] = level;
    if (id === 'chantilly') return this.setChantilly(level, instant);
    if (id === 'cacaupo' || id === 'leitepo') { this.paintDust(); return; }
    if (!this.pieces[id]) { this.pieces[id] = new Pieces(this, this.top, id, Object.keys(specs()).indexOf(id) + 1 + this.seed * 13); this.relayout(id); }
    this.pieces[id].setLevel(level, instant); if (instant) this.settleNow(); this.stage.invalidate();
  }
  relayout(id) {
    const p = this.pieces[id]; p.rmin = this.hasChan() ? 0.12 : (id === 'cereja' ? 0.0 : 0.1);
    p.cy = (this.chan && this.chanLevel) ? this.chanTop - 0.04 : domeY(0, 0) + 0.02; p.layout(); p.apply(0, true);
    // peças já assentadas sob o chantilly caem de novo nas laterais
    if (this.hasChan() && !p.spec.scripted) p.items.forEach(it => { if ((it.state === 3 || it.state === 2) && Math.hypot(it.pos.x, it.pos.z) < this.chanRc * 0.7 && it.pos.y < this.chanBase + 0.2) p.respawn(it, it.r5 * 0.5); });
    if (this.plist.size) this.wakeAll();
  }
  setChantilly(level, instant) {
    this.chanLevel = level;
    if (!this.chan) {
      const m = sssPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.4, emissive: 0x5a554c, side: THREE.DoubleSide }), 0.1);
      this.chan = new THREE.Mesh(swirlGeo({ seed: 5, colors: true }), m); this.chan.position.y = domeY(0, 0) - 0.05; this.chan.castShadow = true; this.chan.receiveShadow = true; this.top.add(this.chan); this.chan.visible = false;
      // miolo opaco: preenche o vazio entre as voltas da espiral para o chantilly não ficar vazado/transparente
      const gu = this.chan.geometry.userData, cp = [new THREE.Vector2(0.001, 0.0)];
      for (let i = 0; i <= 40; i++) { const t = i / 40, c = gu.C(t), r = Math.max(0.001, Math.hypot(c.x, c.z) - gu.tube * 0.25); cp.push(new THREE.Vector2(i === 40 ? 0.001 : r, c.y - gu.tube * 0.1)); }
      cp[1] = new THREE.Vector2(cp[1].x, 0.0);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0xEFE4D6, roughness: 0.85, metalness: 0, emissive: 0x4a443b, envMapIntensity: 0.3 });
      const core = new THREE.Mesh(new THREE.LatheGeometry(cp, 48), coreMat); core.castShadow = true; core.receiveShadow = true; this.chan.add(core); this.chanCore = core;
    }
    const g = this.chan.geometry, s = [0, 0.78, 1, 1.22][level];
    if (level === 0) { this.chan.visible = false; this.chanProg = 0; this.chanRc = 0; Object.keys(this.pieces).forEach(k => this.relayout(k)); this.stage.invalidate(); return; }
    this.chan.scale.setScalar(s); this.chan.visible = true;
    this.chanRc = (g.userData.r0 + g.userData.tube * 1.25) * s; this.chanBase = this.chan.position.y; this.chanTop = this.chan.position.y + g.userData.topY * s;
    const tot = g.userData.segs * g.userData.around * 6;
    Object.keys(this.pieces).forEach(k => this.relayout(k));
    if (instant) { this.chanProg = 1; g.setDrawRange(0, tot); this.chanCore.visible = true; this.chanCore.scale.y = 1; this.settleNow(); this.stage.invalidate(); return; }
    this.chanProg = 0; g.setDrawRange(0, 0); this.piping = true; this.chanCore.visible = false;
    this.addAnim(2.0 + level * 0.3, t => { this.chanProg = t; g.setDrawRange(0, Math.floor(clamp(t, 0, 1) * g.userData.segs) * g.userData.around * 6); this.chanCore.visible = t > 0.04; this.chanCore.scale.y = Math.max(0.02, clamp(t, 0, 1)); this.stage.cb.pipe?.(this); }, () => { this.piping = false; g.setDrawRange(0, tot); this.chanCore.visible = true; this.chanCore.scale.y = 1; this.stage.cb.pipeEnd?.(); });
  }
  pipeTipWorld() { const g = this.chan.geometry, t = clamp(this.chanProg, 0, 1), v = g.userData.C(t).clone().multiplyScalar(this.chan.scale.x); v.y += this.chan.position.y; return this.top.localToWorld(v); }
  paintDust() {
    const c = this.dustC.getContext('2d'), S = 1024; c.clearRect(0, 0, S, S);
    const spec = [['cacaupo', ['#4A2A18', '#6B3E24', '#3A1F12']], ['leitepo', ['#FFFBF0', '#F6EEDB', '#FFFFFF']]];
    spec.forEach(([id, cols], si) => {
      const lvl = this.state.tops[id] || 0; if (!lvl) return; const rnd = rng(77 + si * 31), n = 2800 * lvl;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.75) * 0.9, rr = this.hasChan() ? 0.5 + r * 0.5 : r;
        const clump = rnd() < 0.1; const x = S / 2 + Math.cos(a) * rr * S * 0.5, y = S / 2 + Math.sin(a) * rr * S * 0.5, s = clump ? 2.5 + rnd() * 4 : 0.7 + rnd() * 1.8;
        c.fillStyle = cols[Math.floor(rnd() * cols.length)]; c.globalAlpha = clump ? 0.5 : 0.35 + rnd() * 0.5; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill();
      }
    });
    c.globalAlpha = 1; this.dustTex.needsUpdate = true; this.stage.invalidate();
  }
  /* ----- canudo ----- */
  setStraw(id, instant) {
    this.state.straw = id; this.straw.clear(); if (id === 'nenhum') { this.stage.invalidate(); return; }
    const def = { rosa: '#EE8FAA', preto: '#1D1D1B' }[id];
    const mat = new THREE.MeshStandardMaterial({ color: def ? def : 0xffffff, map: def ? null : strawTex(id), roughness: 0.32, metalness: 0, envMapIntensity: 0.9 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 3.7, 16, 1, false), mat); m.position.y = 0.95; m.castShadow = true; this.straw.add(m);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 16), new THREE.MeshStandardMaterial({ color: mat.color, roughness: 0.4 })); cap.rotation.x = Math.PI / 2; cap.position.y = 2.8; this.straw.add(cap);
    this.straw.position.set(0.74, -0.1, -0.2); this.straw.rotation.set(0.05, 0, -0.2);
    if (!instant) { this.straw.position.y = 2.2; this.addAnim(0.6, t => { this.straw.position.y = lerp(2.2, -0.1, 1 - Math.pow(1 - t, 3)); }, () => { this.straw.position.y = -0.1; }); }
    this.stage.invalidate();
  }
  prewarm() {
    Object.keys(specs()).forEach(id => { if (!this.pieces[id]) { this.pieces[id] = new Pieces(this, this.top, id, Object.keys(specs()).indexOf(id) + 1 + this.seed * 13); this.relayout(id); } });
    if (!this.chan) { this.setChantilly(0); } this.chan.visible = true;
    this.setStraw('rosa', true); this.setStraw('listrado', true); this.setStraw('nenhum', true);
  }
  endPrewarm() { if (this.chan && !this.chanLevel) this.chan.visible = false; }
  reset() {
    this.clearSyrup(); Object.keys(this.state.tops).forEach(k => this.setTopping(k, 0, true)); this.state.tops = {}; this.setStraw('nenhum', true);
    this.filled = false; this.flavor = null; this.state.flavor = null; this.dome.visible = this.synTop.visible = this.dust.visible = false; this.paintDust(); this.stage.invalidate();
  }
  /* ----- quadro ----- */
  update(dt) {
    let active = false;
    for (let i = this.anim.length - 1; i >= 0; i--) { const a = this.anim[i]; a.t = Math.min(1, a.t + dt / a.dur); a.fn(a.t); active = true; if (a.t >= 1) { a.done?.(); this.anim.splice(i, 1); } }
    if (this.plist.size) {
      this.acc += Math.min(dt, 0.05); let n = 0; while (this.acc >= 1 / 120 && n++ < 4) { this.acc -= 1 / 120; this.stepPhys(1 / 120); }
      let any = false; for (const it of this.plist) { if (it.state === 1 || it.state === 2) { any = true; break; } } if (any) active = true; else for (const it of [...this.plist]) if (it.state === 3) this.plist.delete(it);
    }
    for (const k in this.pieces) { const p = this.pieces[k]; p.apply(dt, false); if (p.active()) active = true; }
    if (this.spread(dt)) active = true;
    if (this.dirtyTop) { this.flush(); active = true; }
    return active;
  }
}

/* ---------- palco ---------- */
export class Stage {
  constructor(canvas, cb = {}) {
    this.canvas = canvas; this.cb = cb; this.dirty = true; this.frameMs = [];
    this.low = matchMedia('(max-width:820px)').matches;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' }) || canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw new Error('sem webgl');
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 1.5); this.dpr = this.maxDpr; this.renderer.setPixelRatio(this.dpr); this.renderer.setClearColor(0, 0);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
    const env = new RoomEnvironment(); const strip = new THREE.MeshBasicMaterial({ color: 0xffffff }); strip.color.setScalar(22);
    [[-3.2, 3, 1.5], [3.4, 3.2, 1.0]].forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4), strip); m.position.set(x, y, z); m.lookAt(0, 1.5, 0); env.add(m); });
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.03).texture; pm.dispose();
    const key = new THREE.DirectionalLight(0xfff1e0, 2.1); key.position.set(4, 9, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.camera.near = 4; key.shadow.camera.far = 40; this.key = key; this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xffb9d0, 0.8); fill.position.set(-6, 3, 3); this.scene.add(fill);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xf0b8c8, 0.55));
    this.cups = []; this.ray = new THREE.Raycaster(); this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.resize(); addEventListener('resize', () => this.resize());
    addEventListener('pointermove', e => { this.pointer.tx = e.clientX / innerWidth * 2 - 1; this.pointer.ty = e.clientY / innerHeight * 2 - 1; this.invalidate(); }, { passive: true });
    this.lastRender = performance.now();
  }
  add(cup, anchorEl) { cup.anchor = anchorEl; this.scene.add(cup.group); this.cups.push(cup); this.invalidate(); return cup; }
  invalidate() { this.dirty = true; }
  resize() {
    this.W = innerWidth; this.H = innerHeight; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.W, this.H, false);
    this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px'; this.camera.aspect = this.W / this.H;
    this.camera.position.set(0, Math.sin(ELEV) * CAMD, Math.cos(ELEV) * CAMD); this.camera.lookAt(0, 0, 0); this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
    this.upp = 2 * CAMD * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / this.H; this.invalidate();
  }
  place(cup) {
    const el = cup.anchor; if (!el) return false; const r = el.getBoundingClientRect();
    const vis = r.bottom > -60 && r.top < this.H + 60 && r.width > 0; cup.group.visible = vis && !cup.hidden; if (!vis) return false;
    const cx = r.left + r.width * (0.5 + (cup.dx || 0)), by = r.bottom - r.height * 0.1, v = new THREE.Vector3((cx - this.W / 2) * this.upp, -(by - this.H / 2) * this.upp, -CAMD);
    v.applyMatrix4(this.camera.matrixWorld); cup.group.position.copy(v);
    const s = r.height * this.upp / 6.3 * (cup.fit === undefined ? 1 : cup.fit); cup.group.scale.setScalar(s);
    return true;
  }
  worldToScreen(v) { const p = v.clone().project(this.camera); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * this.H]; }
  pick(cup, cx, cy) {
    this.ray.setFromCamera(new THREE.Vector2(cx / this.W * 2 - 1, -(cy / this.H * 2 - 1)), this.camera);
    cup.group.updateMatrixWorld(true); const h = this.ray.intersectObject(cup.dome, false)[0]; return h ? { uv: h.uv, point: h.point } : null;
  }
  focusLight() {
    let c = null; for (const k of this.cups) if (k.group.visible) c = k; if (!c) return;
    const s = c.group.scale.x, t = c.group.position.clone(); t.y += (H + 0.6) * s; this.key.target.position.copy(t);
    this.key.position.copy(t).add(new THREE.Vector3(4, 9, 6).normalize().multiplyScalar(22));
    const R = 3.4 * s, sc = this.key.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix(); this.key.target.updateMatrixWorld();
  }
  tick(dt) {
    const p = this.pointer; p.x += (p.tx - p.x) * Math.min(1, dt * 5); p.y += (p.ty - p.y) * Math.min(1, dt * 5);
    let active = false;
    for (const cup of this.cups) {
      if (cup.update(dt)) active = true;
      if (cup.hero) { const t = performance.now() / 1000; cup.body.rotation.y = this.reduced ? 0.1 : 0.12 + p.x * 0.5 + Math.sin(t * 0.6) * 0.12; cup.body.rotation.x = this.reduced ? 0 : p.y * 0.05; if (Math.abs(p.tx - p.x) > 0.001 || !this.reduced) active = true; if (cup.group.visible) active = true; }
      else if (cup.spinT !== undefined && Math.abs(cup.spinT - cup.spin) > 0.001) { cup.spin += (cup.spinT - cup.spin) * Math.min(1, dt * 7); cup.body.rotation.y = cup.spin; active = true; }
    }
    if (this._scrollY !== scrollY) { this._scrollY = scrollY; active = true; }
    if (active) this.dirty = true;
    if (!this.dirty) return false;
    this.dirty = false; let any = false; for (const c of this.cups) if (this.place(c)) any = true;
    if (any) { this.focusLight(); this.renderer.render(this.scene, this.camera); } else this.renderer.clear();
    this.cb.rendered?.();
    const ms = performance.now() - this.lastRender; this.lastRender = performance.now();
    if (any && ms < 100) { this.frameMs.push(ms); if (this.frameMs.length > 45) { const a = this.frameMs.reduce((x, y) => x + y) / this.frameMs.length; this.frameMs.length = 0; if (a > 20 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr - 0.2); this.resize(); } } }
    return true;
  }
}
export { H, RD, domeY };

