import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STYLES, HAIR } from './config.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const ell = (x, y, cx, cy, rx, ry) => 1 - sm(0.62, 1.0, Math.hypot((x - cx) / rx, (y - cy) / ry));

// ---------- shaders de pelo ----------
const HAIR_VS = /* glsl */`
attribute vec2 aT; attribute vec3 aRoot; attribute vec3 aN; attribute vec3 aG; attribute vec4 aP; attribute vec2 aUV;
uniform sampler2D tMask; uniform sampler2D tFoam;
uniform float uGrow, uWidth, uUseMask, uCurl, uHideLen;
varying float vT; varying float vTone; varying vec3 vTan; varying vec3 vNv; varying vec3 vView; varying float vFade;
void main(){
  float len0 = aP.x; float L = len0; float fo = 0.0;
  if (uUseMask > 0.5) { float trim = texture2D(tMask, aUV).r * 0.3; L = min(len0, trim); fo = texture2D(tFoam, aUV).r; }
  L *= uGrow;
  float sf = smoothstep(0.0, 0.5, fo);
  L *= (1.0 - 0.74 * sf);
  float flt = sf * 0.85;
  if (L < uHideLen) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float stub = 1.0 - smoothstep(0.012, 0.05, len0);
  vec3 N1 = normalize(mix(aN, aG, clamp(flt + (1.0 - flt) * (0.38 + 0.32 * stub), 0.0, 1.0)));
  float droop = smoothstep(0.03, 0.22, len0) * (1.0 - flt) * 0.6;
  vec3 P1 = N1 * L * 0.55 + aG * L * 0.14;
  vec3 P2 = N1 * L * 0.32 * (1.0 - flt) + aG * L * 0.60 + vec3(0.0, -1.0, 0.0) * L * droop * 0.95;
  float t = aT.x; float u = 1.0 - t;
  vec3 side0 = normalize(cross(aG, aN) + vec3(1e-4));
  float wv = sin(t * 6.2 + aP.z) * L * uCurl * aP.w * (0.2 + t);
  vec3 pos = aRoot - aN * 0.004 + u * u * vec3(0.0) + 2.0 * u * t * P1 + t * t * P2 + side0 * wv;
  vec3 tn = 2.0 * u * P1 + 2.0 * t * (P2 - P1) + side0 * (cos(t * 6.2 + aP.z) * 6.2 * L * uCurl * aP.w * (0.2 + t));
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vec3 T = normalize(mat3(modelViewMatrix) * tn);
  vec3 V = normalize(-mv.xyz);
  vec3 sd = normalize(cross(T, V) + vec3(1e-5));
  float w = uWidth * aP.w * (1.0 - 0.72 * t) * (0.7 + 0.3 * smoothstep(0.0, 0.05, L));
  mv.xyz += sd * aT.y * w;
  gl_Position = projectionMatrix * mv;
  vT = t; vTone = aP.y; vTan = T; vNv = normalize(normalMatrix * aN); vView = V; vFade = 1.0;
}`;
const HAIR_FS = /* glsl */`
uniform vec3 uColor; uniform vec3 uL1; uniform vec3 uC1; uniform vec3 uL2; uniform vec3 uC2; uniform vec3 uAmb; uniform float uSpec;
varying float vT; varying float vTone; varying vec3 vTan; varying vec3 vNv; varying vec3 vView; varying float vFade;
void main(){
  vec3 T = normalize(vTan); vec3 N = normalize(vNv); vec3 V = normalize(vView);
  float ao = mix(0.20, 1.0, smoothstep(0.0, 0.75, vT));
  vec3 base = uColor * (0.55 + 0.9 * vTone);
  float d1 = sqrt(max(0.0, 1.0 - pow(dot(T, uL1), 2.0)));
  float n1 = clamp(dot(N, uL1) * 0.6 + 0.4, 0.0, 1.0);
  float diff = mix(d1, n1, 0.55);
  float d2 = sqrt(max(0.0, 1.0 - pow(dot(T, uL2), 2.0))) * clamp(dot(N, uL2) * 0.5 + 0.5, 0.0, 1.0);
  vec3 H = normalize(uL1 + V);
  float sp = pow(sqrt(max(0.0, 1.0 - pow(dot(T, H), 2.0))), 80.0) * uSpec * step(-0.25, dot(N, uL1));
  vec3 H2 = normalize(uL2 + V);
  float sp2 = pow(sqrt(max(0.0, 1.0 - pow(dot(T, H2), 2.0))), 60.0) * uSpec * 0.7;
  vec3 amb = uAmb * (0.5 + 0.5 * N.y);
  vec3 col = base * (amb + uC1 * diff + uC2 * d2) * ao + (uC1 * sp + uC2 * sp2) * (0.4 + 0.6 * ao);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const NOISE3 = /* glsl */`
float hash31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;


const FACE = { scale: 2.6, yOff: 0.16, yRef: 0.152, YT: 1.45, YB: -1.95, shrink: +(new URLSearchParams(location.search).get('shrink') || 0.065) };
const isFront = (z) => sm(-0.05, 0.25, z);

// ---------- campos de pelo (referencial do modelo escalado) ----------
export function beardField(style, x, y, z, out) {
  const ax = Math.abs(x);
  const cheekTop = -0.32 + 0.55 * sm(0.28, 0.72, ax);
  const cheek = 1 - sm(cheekTop - 0.05, cheekTop + 0.03, y);
  const nk = sm(-1.75, -1.1, y), fz = sm(-0.32, -0.02, z);
  const lips = ell(x, y, 0, -0.455, 0.27, 0.115);
  const must = ell(x, y, 0, -0.285, 0.34, 0.06);
  const mustH = ell(ax, y, 0.34, -0.42, 0.10, 0.14);
  let d = 0, L = 0.1;
  if (style === 'cheia' || style === 'sombra') {
    d = Math.max(cheek * nk * fz * (1 - lips), must * fz);
    const chin = sm(-0.15, -0.8, y) * sm(0.8, 0.15, ax);
    const neck = 1 - 0.55 * sm(-0.9, -1.35, y);
    L = (0.075 + 0.12 * chin) * neck + 0.02;
    L = lerpL(L, 0.095, must);
    if (style === 'cheia' && y > -0.1 && ax > 0.55) L = 0.075;
    if (style === 'sombra') { L = 0.022; d = Math.min(1, d * 1.05); }
  } else if (style === 'cavanhaque') {
    const chin = ell(x, y, 0, -0.80, 0.34, 0.2);
    const corners = ell(ax, y, 0.33, -0.56, 0.07, 0.14) * (1 - lips * 0.6);
    d = Math.max(must, mustH, chin, corners * 0.95);
    L = lerpL(0.14, 0.095, Math.max(must, mustH) * (1 - chin));
    L = lerpL(L, 0.075, corners * (1 - chin));
    d *= fz;
  } else if (style === 'bigode') {
    d = Math.max(must, mustH * 0.9) * fz; L = 0.11 - 0.025 * sm(0.2, 0.38, ax);
  } else if (style === 'costeletas') {
    const yL = -0.45 + 2.0 * (ax - 0.62);
    d = sm(0.58, 0.66, ax) * sm(yL - 0.02, yL + 0.05, y) * (1 - sm(0.05, 0.15, y)) * sm(-0.35, 0.0, z);
    L = 0.10 + 0.04 * sm(0.0, -0.4, y);
  }
  out[0] = clamp(d, 0, 1); out[1] = L; return out;
}
const lerpL = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn2(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1); return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy; }
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

// carrega e prepara a malha do GLB (referencial: x lateral, y para cima, z para a frente)
async function loadScan(url) {
  const g = await new GLTFLoader().loadAsync(url); g.scene.updateMatrixWorld(true);
  let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count; const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  const S = FACE.scale;
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i) * S; pos[i * 3 + 1] = (P.getY(i) - FACE.yRef) * S + FACE.yOff; pos[i * 3 + 2] = P.getZ(i) * S;
    nrm[i * 3] = N.getX(i); nrm[i * 3 + 1] = N.getY(i); nrm[i * 3 + 2] = N.getZ(i);
  }
  // a malha original tem o volume da barba esculpido: encolhe a região da barba para o rosto barbeado ficar com mandíbula e queixo reais
  { const o = [0, 0]; for (let i = 0; i < n; i++) { beardField('cheia', pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], o); const k = FACE.shrink * Math.min(1, o[0] * 1.15); pos[i * 3] -= nrm[i * 3] * k; pos[i * 3 + 1] -= nrm[i * 3 + 1] * k; pos[i * 3 + 2] -= nrm[i * 3 + 2] * k; } }
  const uv0 = new Float32Array(n * 2); { const UV = geo.attributes.uv; for (let i = 0; i < n; i++) { uv0[i * 2] = UV.getX(i); uv0[i * 2 + 1] = UV.getY(i); } }
  const idx = geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i);
  return { pos, nrm, idx, uv0, author: (g.parser.json.asset.extras || {}) };
}

export class HeadSystem {
  static async create(renderer, opts = {}) {
    const scan = await loadScan('face_man.glb'); return new HeadSystem(renderer, opts, scan);
  }
  constructor(renderer, opts, scan) {
    this.renderer = renderer; this.low = !!opts.low; this.author = scan.author;
    this.TW = this.low ? 1024 : 2048; this.TH = this.TW / 2;
    this.group = new THREE.Group(); this.style = 'cheia';
    this.buildSurface(scan); this.buildMasks(); this.buildMaterials(); this.buildMeshes(); this.buildFeatures();
    this.resetMasks(); this.setStyle('cheia', false);
  }

  // ---------- malha: UV cilíndrico próprio (u em volta do eixo Y, v pela altura) com costura no cogote ----------
  buildSurface(scan) {
    const { YT, YB } = FACE; const pos0 = scan.pos, nrm0 = scan.nrm, idx0 = scan.idx, n0 = pos0.length / 3;
    const U0 = new Float32Array(n0), V0 = new Float32Array(n0);
    for (let i = 0; i < n0; i++) { U0[i] = Math.atan2(pos0[i * 3], pos0[i * 3 + 2]) / (Math.PI * 2) + 0.5; V0[i] = (YT - pos0[i * 3 + 1]) / (YT - YB); }
    const P = Array.from(pos0), Nn = Array.from(nrm0), U = Array.from(U0), V = Array.from(V0), UVO = Array.from(scan.uv0), idx = [], dup = new Map();
    const getDup = (i) => { let d = dup.get(i); if (d === undefined) { d = P.length / 3; P.push(pos0[i * 3], pos0[i * 3 + 1], pos0[i * 3 + 2]); Nn.push(nrm0[i * 3], nrm0[i * 3 + 1], nrm0[i * 3 + 2]); U.push(U0[i] + 1); V.push(V0[i]); UVO.push(scan.uv0[i * 2], scan.uv0[i * 2 + 1]); dup.set(i, d); } return d; };
    for (let t = 0; t < idx0.length; t += 3) {
      const a = idx0[t], b = idx0[t + 1], c = idx0[t + 2], us = [U0[a], U0[b], U0[c]], mn = Math.min(...us), mx = Math.max(...us);
      if (mx - mn > 0.5) { idx.push(U0[a] < 0.5 ? getDup(a) : a, U0[b] < 0.5 ? getDup(b) : b, U0[c] < 0.5 ? getDup(c) : c); } else idx.push(a, b, c);
    }
    const n = P.length / 3; this.n = n;
    this.pos = Float32Array.from(P); this.nrm = Float32Array.from(Nn); this.uvA = new Float32Array(n * 2); for (let i = 0; i < n; i++) { this.uvA[i * 2] = U[i]; this.uvA[i * 2 + 1] = V[i]; }
    this.uv0 = Float32Array.from(UVO); this.idx = Uint32Array.from(idx); this.nT = idx.length / 3; this.dens = new Float32Array(n * 3);
    // área por triângulo
    this.triArea = new Float32Array(this.nT); const p = this.pos;
    for (let t = 0; t < this.nT; t++) { const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3; const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2]; this.triArea[t] = 0.5 * Math.hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x); }
    // proxy por agrupamento de vértices (raycast rápido) e hash espacial da malha completa para refinar
    const cell = 0.045, map = new Map(), pp = [], pn = [], cnt = [], remap = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] / cell) + ',' + Math.round(p[i * 3 + 1] / cell) + ',' + Math.round(p[i * 3 + 2] / cell); let j = map.get(k); if (j === undefined) { j = pp.length / 3; map.set(k, j); pp.push(0, 0, 0); pn.push(0, 0, 0); cnt.push(0); } remap[i] = j; pp[j * 3] += p[i * 3]; pp[j * 3 + 1] += p[i * 3 + 1]; pp[j * 3 + 2] += p[i * 3 + 2]; pn[j * 3] += this.nrm[i * 3]; pn[j * 3 + 1] += this.nrm[i * 3 + 1]; pn[j * 3 + 2] += this.nrm[i * 3 + 2]; cnt[j]++; }
    for (let j = 0; j < cnt.length; j++) { pp[j * 3] /= cnt[j]; pp[j * 3 + 1] /= cnt[j]; pp[j * 3 + 2] /= cnt[j]; }
    const pi = [], seen = new Set();
    for (let t = 0; t < this.nT; t++) { const a = remap[idx[t * 3]], b = remap[idx[t * 3 + 1]], c = remap[idx[t * 3 + 2]]; if (a === b || b === c || a === c) continue; const key = [a, b, c].sort((x, y) => x - y).join('_'); if (seen.has(key)) continue; seen.add(key); pi.push(a, b, c); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setIndex(pi); pg.computeBoundingSphere(); this.proxyGeo = pg;
    this.proxy = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false })); this.group.add(this.proxy);
    // face-only proxy para sobrancelhas
    const fi = []; for (let t = 0; t < pi.length; t += 3) { const a = pi[t], b = pi[t + 1], c = pi[t + 2]; if (pp[a * 3 + 2] > 0.1 && pp[b * 3 + 2] > 0.1 && pp[c * 3 + 2] > 0.1) fi.push(pi[t], pi[t + 1], pi[t + 2]); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); fg.setIndex(fi); this.faceProxy = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const H = 0.07; this.hash = new Map(); this.hashCell = H;
    for (let t = 0; t < this.nT; t++) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k] * 3; x0 = Math.min(x0, p[v]); x1 = Math.max(x1, p[v]); y0 = Math.min(y0, p[v + 1]); y1 = Math.max(y1, p[v + 1]); z0 = Math.min(z0, p[v + 2]); z1 = Math.max(z1, p[v + 2]); }
      for (let ix = Math.floor(x0 / H); ix <= Math.floor(x1 / H); ix++) for (let iy = Math.floor(y0 / H); iy <= Math.floor(y1 / H); iy++) for (let iz = Math.floor(z0 / H); iz <= Math.floor(z1 / H); iz++) { const k = ix + '|' + iy + '|' + iz; let l = this.hash.get(k); if (!l) { l = []; this.hash.set(k, l); } l.push(t); }
    }
    this._tri = new THREE.Triangle(); this._cp = new THREE.Vector3(); this._bc = new THREE.Vector3();
  }

  // ponto da malha completa mais próximo de 'pt' (local): devolve triângulo, bary
  closest(pt) {
    const H = this.hashCell, cx = Math.floor(pt.x / H), cy = Math.floor(pt.y / H), cz = Math.floor(pt.z / H), p = this.pos, idx = this.idx; let best = 1e9, bt = -1, bcp = null; const tri = this._tri, cp = this._cp;
    for (let r = 0; r <= 1 && bt < 0; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
      const l = this.hash.get((cx + dx) + '|' + (cy + dy) + '|' + (cz + dz)); if (!l) continue;
      for (const t of l) { const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3; tri.a.set(p[a], p[a + 1], p[a + 2]); tri.b.set(p[b], p[b + 1], p[b + 2]); tri.c.set(p[c], p[c + 1], p[c + 2]); tri.closestPointToPoint(pt, cp); const d = cp.distanceToSquared(pt); if (d < best) { best = d; bt = t; bcp = cp.clone(); } }
    }
    if (bt < 0) return null; const a = idx[bt * 3], b = idx[bt * 3 + 1], c = idx[bt * 3 + 2];
    tri.a.set(p[a * 3], p[a * 3 + 1], p[a * 3 + 2]); tri.b.set(p[b * 3], p[b * 3 + 1], p[b * 3 + 2]); tri.c.set(p[c * 3], p[c * 3 + 1], p[c * 3 + 2]);
    const bc = new THREE.Vector3(); THREE.Triangle.getBarycoord(bcp, tri.a, tri.b, tri.c, bc);
    const nn = this.nrm, uv = this.uvA; const nrm = new THREE.Vector3(nn[a * 3] * bc.x + nn[b * 3] * bc.y + nn[c * 3] * bc.z, nn[a * 3 + 1] * bc.x + nn[b * 3 + 1] * bc.y + nn[c * 3 + 1] * bc.z, nn[a * 3 + 2] * bc.x + nn[b * 3 + 2] * bc.y + nn[c * 3 + 2] * bc.z).normalize();
    let u = uv[a * 2] * bc.x + uv[b * 2] * bc.y + uv[c * 2] * bc.z; const v = uv[a * 2 + 1] * bc.x + uv[b * 2 + 1] * bc.y + uv[c * 2 + 1] * bc.z; u -= Math.floor(u);
    // base uv -> mundo por triângulo
    const du1 = uv[b * 2] - uv[a * 2], dv1 = uv[b * 2 + 1] - uv[a * 2 + 1], du2 = uv[c * 2] - uv[a * 2], dv2 = uv[c * 2 + 1] - uv[a * 2 + 1];
    const e1 = tri.b.clone().sub(tri.a), e2 = tri.c.clone().sub(tri.a), det = du1 * dv2 - du2 * dv1; let tu, tv;
    if (Math.abs(det) < 1e-12) { tu = new THREE.Vector3(1e-3, 0, 0); tv = new THREE.Vector3(0, 1e-3, 0); } else {
      tu = e1.clone().multiplyScalar(dv2 / det).addScaledVector(e2, -dv1 / det); tv = e1.clone().multiplyScalar(-du2 / det).addScaledVector(e2, du1 / det);
    }
    tu.multiplyScalar(1 / this.TW); tv.multiplyScalar(1 / this.TH);
    return { local: bcp.clone(), normal: nrm, u, v, tu, tv };
  }

  buildMasks() {
    const mk = (data) => { const t = new THREE.DataTexture(data, this.TW, this.TH, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    const N = this.TW * this.TH; this.lenMap = new Uint8Array(N); this.maskA = new Uint8Array(N * 4); this.maskB = new Uint8Array(N * 4); this.stroke = new Uint16Array(N); this.passes = new Uint8Array(N); this.strokeId = 1;
    this.dirtyA = [1e9, -1]; this.dirtyB = [1e9, -1];
    this.texA = mk(this.maskA); this.texB = mk(this.maskB);
  }
  resetMasks() {
    const a = this.maskA, N = this.TW * this.TH; for (let i = 0; i < N; i++) { a[i * 4] = 255; a[i * 4 + 1] = 0; a[i * 4 + 2] = 0; a[i * 4 + 3] = 255; }
    this.maskB.fill(0); this.stroke.fill(0); this.passes.fill(0); this.strokeId = 1; this.texA.needsUpdate = true; this.texB.needsUpdate = true; this.dirtyA = [1e9, -1]; this.dirtyB = [1e9, -1];
  }

  buildMaterials() {
    const U = this.uni = { tMask: { value: this.texA }, tFoam: { value: this.texB }, uGlossAll: { value: 0 } };
    const albedo = new THREE.TextureLoader().load('assets/face_albedo_clean.png', t => { this.renderer.domElement.dispatchEvent(new Event('albedo')); });
    albedo.flipY = false; albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = 8; albedo.wrapS = albedo.wrapT = THREE.ClampToEdgeWrapping; this.albedo = albedo;
    const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, map: albedo, roughness: 0.62, metalness: 0, envMapIntensity: 0.5 });
    skin.toneMapped = false;
    skin.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aDens; attribute vec2 aMuv; varying vec3 vDens; varying vec3 vObj; varying vec2 vMUv;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vDens = aDens; vObj = position; vMUv = aMuv;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vDens; varying vec3 vObj; varying vec2 vMUv; uniform sampler2D tMask; uniform float uGlossAll;
${NOISE3}
float cutY(vec3 p){ return -1.20 - 0.26 * smoothstep(0.0, 0.7, p.z) + 0.34 * pow(min(abs(p.x) / 0.95, 1.4), 2.0); }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 if (vObj.y < cutY(vObj)) discard;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 mk = texture2D(tMask, vMUv);
        float remain = min(vDens.y * 0.3, mk.r * 0.3);
        float lenF = smoothstep(0.0, 0.02, remain) * (0.45 + 0.55 * clamp(remain / 0.035, 0.0, 1.0));
        float stub = vDens.x * lenF;
        float dots = step(vnoise(vObj * 300.0), stub * 0.92) * stub;
        float shade = stub * (0.40 + 0.25 * vnoise(vObj * 90.0));
        vec3 sk = diffuseColor.rgb;
        sk = mix(sk, vec3(0.115, 0.095, 0.115), clamp(shade, 0.0, 0.62) * 0.9);
        sk = mix(sk, vec3(0.045, 0.035, 0.04), dots * 0.55);
        sk = mix(sk, vec3(0.72, 0.19, 0.14), clamp(mk.g * 0.32, 0.0, 0.26));
        diffuseColor.rgb = sk;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.26, clamp(mk.b + uGlossAll, 0.0, 1.0) * 0.85);`)
        .replace('#include <opaque_fragment>', `
        { vec3 lw = vec3(0.299, 0.587, 0.114); float sh = dot(outgoingLight, lw) / max(dot(diffuseColor.rgb, lw), 0.02);
          float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          outgoingLight = diffuseColor.rgb * (0.66 + 0.30 * clamp(sh * 0.55, 0.0, 1.6)) + diffuseColor.rgb * vec3(0.9, 0.3, 0.2) * pow(1.0 - ndv, 4.0) * 0.12; }
        #include <opaque_fragment>`);
    };
    this.skinMat = skin;
    // camiseta (casca da parte de baixo)
    const shirt = new THREE.MeshStandardMaterial({ color: 0x0f1a46, roughness: 0.9, envMapIntensity: 0.4 });
    shirt.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; transformed += normal * 0.035;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; ${NOISE3}\nfloat cutY(vec3 p){ return -1.20 - 0.26 * smoothstep(0.0, 0.7, p.z) + 0.34 * pow(min(abs(p.x) / 0.95, 1.4), 2.0); }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float cy = cutY(vObj); if (vObj.y > cy + 0.012) discard;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float wv = vnoise(vec3(vObj.x * 260.0, vObj.y * 260.0, vObj.z * 40.0)) * 0.5 + vnoise(vObj * 90.0) * 0.5;
        diffuseColor.rgb *= 0.85 + 0.3 * wv; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, smoothstep(0.04, 0.0, cy + 0.012 - vObj.y) * 0.0 + smoothstep(0.03, 0.0, (cy + 0.012) - vObj.y));`);
    };
    this.shirtMat = shirt;
    // espuma
    const foam = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, envMapIntensity: 0.8 });
    this.foamTint = { value: new THREE.Vector3(0.93, 0.95, 0.98) };
    foam.alphaToCoverage = true; foam.transparent = false;
    foam.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); sh.uniforms.uTint = this.foamTint;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform sampler2D tFoam; attribute vec2 aMuv; varying vec3 vObj; varying vec2 vF; ${NOISE3}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 fo = texture2D(tFoam, aMuv); float th = fo.r;
        vec3 qn = position * 8.0;
        float nz = vnoise(qn) * 0.55 + vnoise(qn * 2.3 + 3.1) * 0.3 + vnoise(qn * 4.6 + 7.7) * 0.15;
        float hh = smoothstep(0.03, 0.5, th) * (0.02 + 0.075 * th) * (0.25 + 1.35 * nz);
        transformed += normal * hh; vObj = position; vF = vec2(th, fo.g);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; varying vec2 vF; uniform vec3 uTint; ${NOISE3}
        vec3 h33(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
        float worley(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 sg = vec3(f.x > 0.5 ? 1.0 : -1.0, f.y > 0.5 ? 1.0 : -1.0, f.z > 0.5 ? 1.0 : -1.0); float d = 8.0;
          for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)) * sg; vec3 c = h33(i + o); d = min(d, length(o + c - f)); } return d; }
        float fh(vec3 p){ float w = worley(p * 34.0); float w2 = worley(p * 78.0 + 3.0); return (1.0 - smoothstep(0.0, 0.85, w)) * 0.55 + (1.0 - smoothstep(0.0, 0.8, w2)) * 0.3 + vnoise(p * 16.0) * 0.4; }
        vec3 perturbN(vec3 sp, vec3 sn, vec2 dh, float fd){ vec3 sx = normalize(dFdx(sp)); vec3 sy = normalize(dFdy(sp)); vec3 R1 = cross(sy, sn); vec3 R2 = cross(sn, sx); float det = dot(sx, R1) * fd; vec3 vg = sign(det) * (dh.x * R1 + dh.y * R2); return normalize(abs(det) * sn - vg); }`)
        .replace('#include <alphatest_fragment>', `
        float cov = vF.x * (0.6 + 0.8 * vnoise(vObj * 40.0));
        diffuseColor.a = smoothstep(0.05, 0.26, cov);
        if (diffuseColor.a < 0.01) discard;
        #include <alphatest_fragment>`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float hv = fh(vObj);
        float dirt = vF.y * smoothstep(0.35, 0.65, vnoise(vObj * 190.0));
        diffuseColor.rgb = uTint * (0.70 + 0.34 * clamp(hv, 0.0, 1.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.17, 0.15), clamp(dirt * 1.1, 0.0, 0.85));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = perturbN(-vViewPosition, normal, vec2(dFdx(hv), dFdy(hv)) * 2.2, faceDirection);`)
        .replace('#include <opaque_fragment>', `
        outgoingLight += diffuseColor.rgb * (0.10 + 0.10 * hv);
        outgoingLight += diffuseColor.rgb * vec3(0.85, 0.92, 1.0) * pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.0) * 0.18;
        #include <opaque_fragment>`);
    };
    this.foamMat = foam;
    // pelos
    const mkHair = (mask) => new THREE.ShaderMaterial({
      vertexShader: HAIR_VS, fragmentShader: HAIR_FS, side: THREE.DoubleSide,
      uniforms: {
        tMask: U.tMask, tFoam: U.tFoam, uGrow: { value: 1 }, uWidth: { value: 0.0036 }, uUseMask: { value: mask ? 1 : 0 }, uCurl: { value: 0.12 }, uHideLen: { value: 0.0042 },
        uColor: { value: new THREE.Color(...HAIR.color) }, uL1: { value: new THREE.Vector3(0.3, 0.6, 0.7) }, uC1: { value: new THREE.Color(1.5, 1.35, 1.2) },
        uL2: { value: new THREE.Vector3(-0.6, 0.2, 0.5) }, uC2: { value: new THREE.Color(0.3, 0.34, 0.5) }, uAmb: { value: new THREE.Color(0.26, 0.24, 0.24) }, uSpec: { value: 0.12 }
      }
    });
    this.hairMat = mkHair(true);
    this.browMat = mkHair(false); this.browMat.uniforms.uWidth.value = 0.0050; this.browMat.uniforms.uCurl.value = 0.04; this.browMat.uniforms.uHideLen.value = 0.0; this.browMat.uniforms.uColor.value = new THREE.Color(0.06, 0.038, 0.027);
  }

  buildMeshes() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv0, 2)); g.setAttribute('aMuv', new THREE.BufferAttribute(this.uvA, 2));
    this.densAttr = new THREE.BufferAttribute(this.dens, 3); g.setAttribute('aDens', this.densAttr); g.setIndex(new THREE.BufferAttribute(this.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 2.6); this.geo = g;
    this.skin = new THREE.Mesh(g, this.skinMat); this.skin.castShadow = true; this.skin.receiveShadow = true; this.skin.frustumCulled = false; this.group.add(this.skin);
    this.foam = new THREE.Mesh(g, this.foamMat); this.foam.receiveShadow = true; this.foam.visible = false; this.foam.renderOrder = 2; this.foam.frustumCulled = false; this.group.add(this.foam);
    this.shirt = new THREE.Mesh(g, this.shirtMat); this.shirt.castShadow = true; this.shirt.receiveShadow = true; this.shirt.frustumCulled = false; this.group.add(this.shirt);
    const SEG = this.low ? 4 : 5, tv = [], ti = [];
    for (let i = 0; i <= SEG; i++) { const t = i / SEG; tv.push(t, -1, t, 1); }
    for (let i = 0; i < SEG; i++) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.strandTpl = { tv: new Float32Array(tv), ti };
    const mkInst = (max, mat, order) => {
      const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('aT', new THREE.BufferAttribute(this.strandTpl.tv, 2)); ig.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)); ig.setIndex(ti);
      const mk = (n, name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); ig.setAttribute(name, a); return a; };
      const at = { root: mk(3, 'aRoot'), n: mk(3, 'aN'), g: mk(3, 'aG'), p: mk(4, 'aP'), uv: mk(2, 'aUV') };
      ig.instanceCount = 0; const m = new THREE.Mesh(ig, mat); m.frustumCulled = false; m.renderOrder = order; this.group.add(m); return { mesh: m, geo: ig, at, max };
    };
    this.beard = mkInst(this.low ? 20000 : 27000, this.hairMat, 1);
  }

  buildFeatures() {
    // torso complementar sob a camiseta (cobre a base do busto)
    const tmat = new THREE.MeshStandardMaterial({ color: 0x0f1a46, roughness: 0.92 });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), tmat); torso.scale.set(1.5, 1.2, 0.9); torso.position.set(0, -2.45, -0.1); torso.receiveShadow = true; this.group.add(torso);
  }

  buildBrows() {
    const Br = this.brows, r = mulberry(99); Br.n = 0; const ray = new THREE.Raycaster(); this.faceProxy.updateMatrixWorld(true);
    for (let s = 0; s < 760; s++) {
      const sd = s % 2 ? 1 : -1, t = Math.pow(r(), 0.85), ax = 0.17 + t * 0.40;
      const yc = 0.285 + 0.075 * Math.sin(t * 2.4) - 0.02 * t * t * 3 + 0.0, th = 0.032 * (1 - 0.55 * t) + 0.012;
      const y = yc + (r() - 0.5) * 2 * th, x = sd * ax;
      ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObject(this.faceProxy, false)[0]; if (!h) continue;
      const P = h.point, Nn = h.face.normal.clone().normalize();
      const dir = norm([sd * (0.55 + 0.4 * t), 0.35 - 0.7 * t + (r() - 0.5) * 0.3, 0.2]);
      const nn = norm([0.1 * sd, 0.4, 1]); const k = Br.n++;
      Br.at.root.array.set([P.x, P.y, P.z], k * 3); Br.at.n.array.set(nn, k * 3); Br.at.g.array.set(dir, k * 3); Br.at.p.array.set([0.050 + r() * 0.03 - 0.02 * t, r(), r() * 6.28, 0.85 + r() * 0.5], k * 4); Br.at.uv.array.set([0.5, 0.3], k * 2);
    }
    Br.geo.instanceCount = Br.n; for (const k in Br.at) Br.at[k].needsUpdate = true;
  }

  // ---------- estilo ----------
  setStyle(id, animate = true) {
    this.style = id; const N = this.n, o = [0, 0], D = this.dens;
    for (let k = 0; k < N; k++) { beardField(id, this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2], o); D[k * 3] = o[0]; D[k * 3 + 1] = o[1] / 0.3; D[k * 3 + 2] = 0; }
    this.densAttr.needsUpdate = true;
    // lenMap: rasteriza triângulos no espaço UV
    { const lm = this.lenMap, TW = this.TW, TH = this.TH, uv = this.uvA, idx = this.idx; lm.fill(0);
      for (let t = 0; t < this.nT; t++) {
        const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
        if (D[a * 3] + D[b * 3] + D[c * 3] < 0.12) continue;
        const ux = [uv[a * 2] * TW, uv[b * 2] * TW, uv[c * 2] * TW], uy = [uv[a * 2 + 1] * TH, uv[b * 2 + 1] * TH, uv[c * 2 + 1] * TH], lv = [D[a * 3 + 1], D[b * 3 + 1], D[c * 3 + 1]];
        const x0 = Math.floor(Math.min(...ux)) - 1, x1 = Math.ceil(Math.max(...ux)) + 1, y0 = Math.max(0, Math.floor(Math.min(...uy)) - 1), y1 = Math.min(TH - 1, Math.ceil(Math.max(...uy)) + 1);
        if (x1 - x0 > 200 || y1 - y0 > 200) continue;
        const den = (uy[1] - uy[2]) * (ux[0] - ux[2]) + (ux[2] - ux[1]) * (uy[0] - uy[2]); if (Math.abs(den) < 1e-9) continue;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5, w0 = ((uy[1] - uy[2]) * (px - ux[2]) + (ux[2] - ux[1]) * (py - uy[2])) / den, w1 = ((uy[2] - uy[0]) * (px - ux[2]) + (ux[0] - ux[2]) * (py - uy[2])) / den, w2 = 1 - w0 - w1;
          if (w0 < -0.15 || w1 < -0.15 || w2 < -0.15) continue; const l = Math.max(0, w0 * lv[0] + w1 * lv[1] + w2 * lv[2]); if (l <= 0) continue;
          const xx = ((x % TW) + TW) % TW; lm[y * TW + xx] = Math.min(255, Math.round(l * 255));
        }
      } }
    this.genStrands(id); this.hairMat.uniforms.uGrow.value = animate ? 0 : 1;
  }

  genStrands(id) {
    const st = STYLES.find(s => s.id === id), n = Math.min(this.beard.max, Math.round(st.n * (this.low ? 0.75 : 1)));
    const idx = this.idx, pos = this.pos, nrm = this.nrm, uvA = this.uvA, D = this.dens, nT = this.nT, cdf = new Float32Array(nT); let acc = 0;
    for (let t = 0; t < nT; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], d = (D[a * 3] + D[b * 3] + D[c * 3]) / 3; acc += this.triArea[t] * d * d; cdf[t] = acc; }
    const r = mulberry(1234 + id.length), B = this.beard, at = B.at; B.n = 0; this.samples = []; const sampleEvery = Math.max(1, Math.floor(n / 1800));
    const pick = () => { const x = r() * acc; let lo = 0, hi = nT - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < x) lo = m + 1; else hi = m; } return lo; };
    while (B.n < n) {
      const t = pick(), a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w0 = 1 - u - v, w1 = u, w2 = v;
      const dd = D[a * 3] * w0 + D[b * 3] * w1 + D[c * 3] * w2; if (r() > dd * 1.2) continue;
      const P = [0, 0, 0], Nn = [0, 0, 0]; for (let k = 0; k < 3; k++) { P[k] = pos[a * 3 + k] * w0 + pos[b * 3 + k] * w1 + pos[c * 3 + k] * w2; Nn[k] = nrm[a * 3 + k] * w0 + nrm[b * 3 + k] * w1 + nrm[c * 3 + k] * w2; }
      const nl = Math.hypot(...Nn) || 1; Nn[0] /= nl; Nn[1] /= nl; Nn[2] /= nl;
      let U = uvA[a * 2] * w0 + uvA[b * 2] * w1 + uvA[c * 2] * w2; const V = uvA[a * 2 + 1] * w0 + uvA[b * 2 + 1] * w1 + uvA[c * 2 + 1] * w2; U -= Math.floor(U);
      const gr = this.grainAt(P, Nn, r), L = (D[a * 3 + 1] * w0 + D[b * 3 + 1] * w1 + D[c * 3 + 1] * w2) * 0.3, len = Math.max(0.012, L * (0.78 + r() * 0.44)), k = B.n++;
      at.root.array.set(P, k * 3); at.n.array.set(Nn, k * 3); at.g.array.set(gr, k * 3); at.p.array.set([len, r(), r() * 6.28, 0.75 + r() * 0.6], k * 4); at.uv.array.set([U, V], k * 2);
      if (k % sampleEvery === 0) this.samples.push({ k, len, tx: Math.min(this.TW - 1, Math.floor(U * this.TW)), ty: Math.min(this.TH - 1, Math.floor(V * this.TH)) });
    }
    B.geo.instanceCount = B.n; for (const k in at) at[k].needsUpdate = true; this.beardCount = B.n;
  }

  grainAt(P, N, rr) {
    const sx = Math.sign(P[0]) || 1;
    let g = [-sx * 0.16 * Math.min(1, Math.abs(P[0]) / 0.4), -1, 0.14];
    if (P[1] < -0.92) g = [0, -0.6, 1.0];
    if (P[1] < -1.05) g = [0, -1, 0.15];
    const d = g[0] * N[0] + g[1] * N[1] + g[2] * N[2];
    let t = [g[0] - N[0] * d, g[1] - N[1] * d, g[2] - N[2] * d]; let l = Math.hypot(...t);
    if (l < 0.25) { t = [t[0], t[1] - 0.1, t[2] + 0.35 - N[2] * 0.2]; l = Math.hypot(...t) || 1; }
    t = [t[0] / l, t[1] / l, t[2] / l];
    if (rr) { const j = 0.22; t = norm([t[0] + (rr() - 0.5) * j, t[1] + (rr() - 0.5) * j, t[2] + (rr() - 0.5) * j]); const dd = t[0] * N[0] + t[1] * N[1] + t[2] * N[2]; t = norm([t[0] - N[0] * dd * 0.6, t[1] - N[1] * dd * 0.6, t[2] - N[2] * dd * 0.6]); }
    return t;
  }

  // ---------- raio na cabeça ----------
  pick(raycaster) {
    this.group.updateMatrixWorld(true);
    const hit = raycaster.intersectObject(this.proxy, false)[0]; if (!hit) return null;
    const local = this.group.worldToLocal(hit.point.clone()); const c = this.closest(local); if (!c) return null;
    if (c.local.y < FACE.YB + 0.1) return null; c.point = hit.point; return c;
  }

  mark(d, y0, y1) { d[0] = Math.min(d[0], y0); d[1] = Math.max(d[1], y1); }

  // percorre texels dentro de um retângulo orientado; fn(idx, nx, ny, lx, ly)
  brush(tex, hit, ex, ey, hw, hl, fn) {
    const TW = this.TW, TH = this.TH, tu = hit.tu, tv = hit.tv, lu = tu.length(), lv = tv.length(), Rr = Math.hypot(hw, hl);
    const ra = Math.ceil(Rr / lu), rb = Math.ceil(Rr / lv), cx = hit.u * TW, cy = hit.v * TH;
    const ax = tu.dot(ex), bx = tv.dot(ex), ay = tu.dot(ey), by = tv.dot(ey); let n = 0;
    const y0 = Math.max(0, Math.floor(cy - rb)), y1 = Math.min(TH - 1, Math.ceil(cy + rb)), x0 = Math.floor(cx - ra), x1 = Math.ceil(cx + ra);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = x + 0.5 - cx, b = y + 0.5 - cy, lx = a * ax + b * bx, ly = a * ay + b * by, nx = Math.abs(lx) / hw, ny = Math.abs(ly) / hl;
      if (nx > 1 || ny > 1) continue; fn(y * TW + (((x % TW) + TW) % TW), nx, ny, lx, ly); n++;
    }
    if (tex === 'A') this.mark(this.dirtyA, y0, y1 + 1); else this.mark(this.dirtyB, y0, y1 + 1); return n;
  }

  stampRazor(hit, ex, ey, p) {
    const mA = this.maskA, mB = this.maskB, sid = this.strokeId, res = { cut: 0, foam: 0, hair: 0, texels: 0 }; let foamSum = 0, cnt = 0;
    this.brush('A', hit, ex, ey, p.hw, p.hl, (idx, nx, ny) => {
      const foam = mB[idx * 4] / 255, o = idx * 4, edge = 1 - sm(0.78, 1.0, nx); foamSum += foam; cnt++;
      const Lr0 = Math.min(mA[o], this.lenMap[idx]) * 0.3 / 255;
      if (this.lenMap[idx] && this.stroke[idx] !== sid && edge > 0.02) {
        this.stroke[idx] = sid; this.passes[idx] = Math.min(255, this.passes[idx] + 1);
        const Lexp = Lr0, fF = 0.38 + 0.62 * sm(0.0, 0.2, foam), dF = p.against ? 1.0 : 0.85, cF = 1 - 0.55 * sm(0.5, 1.0, p.clog), sF = 1 - 0.35 * clamp((p.speed - 2.0) / 3, 0, 1);
        const f = fF * dF * cF * sF, eff = clamp(p.eff * f, 0, 0.95), real = Lexp > 0.0042;
        let nL = Lexp > p.floor ? Math.max(Lexp * (1 - eff), Lexp - 0.14 * f, p.floor) : Lexp; nL = Lexp + (nL - Lexp) * edge;
        mA[o] = Math.min(mA[o], Math.max(0, Math.round(nL / 0.3 * 255)));
        if (real) {
          res.cut += Lexp - nL; res.hair++;
          const dry = 1 - sm(0.0, 0.5, foam);
          const inc = (0.02 + 0.2 * dry +(p.against ? 0.07 * p.sens : 0) + 0.05 * Math.max(0, p.speed - 3) + (this.passes[idx] > 3 ? 0.06 * (this.passes[idx] - 3) : 0)) * p.irr * p.comfort * edge;
          mA[o + 1] = Math.min(255, mA[o + 1] + Math.round(inc * 255));
        }
      }
    });
    res.foamAvg = cnt ? foamSum / cnt : 0; res.texels = cnt; let removed = 0;
    this.brush('B', hit, ex, ey, p.hw, p.hl * 0.7, (idx, nx, ny) => {
      const o = idx * 4, f = mB[o]; if (f > 3) { const k = (0.35 + 0.65 * (1 - ny * 0.6)) * (1 - sm(0.7, 1.0, nx)); const nf = Math.round(f * (1 - 0.92 * k)); removed += f - nf; mB[o] = nf; mB[o + 1] = Math.min(255, mB[o + 1] + (res.hair ? Math.round(40 * k) : 0)); }
    });
    res.foamRemoved = removed / 255 * 0.25; return res;
  }

  stampComb(hit, ex, ey, p) {
    const mA = this.maskA, res = { cut: 0, hair: 0 };
    this.brush('A', hit, ex, ey, p.hw, p.hl, (idx, nx, ny) => {
      const o = idx * 4, L = Math.min(mA[o], this.lenMap[idx]) * 0.3 / 255, t = Math.round(p.len / 0.3 * 255), edge = 1 - sm(0.8, 1.0, nx);
      if (this.lenMap[idx] && mA[o] > t && L > p.len) { const nt = Math.round(mA[o] + (t - mA[o]) * edge); if (L > 0.0042) { res.cut += (L - p.len) * edge; res.hair++; } mA[o] = Math.min(mA[o], nt); }
    });
    return res;
  }

  stampFoam(hit, r, amount, noiseSeed) {
    const mB = this.maskB, TW = this.TW; let sum = 0; const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
    // pincel circular no plano tangente
    const t1 = hit.tu.clone().normalize(), t2 = new THREE.Vector3().crossVectors(hit.normal, t1).normalize(), t1o = new THREE.Vector3().crossVectors(t2, hit.normal).normalize();
    this.brush('B', hit, t1o, t2, r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return; const x = idx % TW, y = (idx / TW) | 0;
      const n = 0.85 + 0.3 * vn2(x / 14, y / 14), w = Math.pow(1 - d * d, 1.4) * n * amount, o = idx * 4, f = mB[o], nf = Math.min(255, f + Math.round(w * 255)); sum += nf - f; mB[o] = nf;
    });
    return sum / 255;
  }

  stampTowel(hit, r, k) {
    const mB = this.maskB; let rem = 0; const t1 = hit.tu.clone().normalize(), t2 = new THREE.Vector3().crossVectors(hit.normal, t1).normalize(), t1o = new THREE.Vector3().crossVectors(t2, hit.normal).normalize();
    this.brush('B', hit, t1o, t2, r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return; const o = idx * 4, f = mB[o], g = mB[o + 1];
      if (f || g) { const w = k * (1 - d * d * 0.8); mB[o] = Math.round(f * (1 - w)); mB[o + 1] = Math.round(g * (1 - w)); rem += f * w; }
    });
    return rem / 255 * 0.25;
  }

  stampAfter(hit, r, k) {
    const mA = this.maskA; const t1 = hit.tu.clone().normalize(), t2 = new THREE.Vector3().crossVectors(hit.normal, t1).normalize(), t1o = new THREE.Vector3().crossVectors(t2, hit.normal).normalize();
    this.brush('A', hit, t1o, t2, r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return; const o = idx * 4, w = k * (1 - d * d);
      mA[o + 2] = Math.min(255, mA[o + 2] + Math.round(w * 255 * 0.5)); mA[o + 1] = Math.round(mA[o + 1] * (1 - Math.min(1, 1.6 * w)));
    });
  }

  newStroke() { this.strokeId = (this.strokeId % 65000) + 1; }

  flush() {
    const up = (tex, data, d) => {
      if (d[1] < 0) return; const TW = this.TW, y0 = Math.max(0, d[0]), y1 = Math.min(this.TH, d[1]);
      const props = this.renderer.properties.get(tex), t = props.__webglTexture;
      if (!t) { tex.needsUpdate = true; d[0] = 1e9; d[1] = -1; return; }
      const gl = this.renderer.getContext(); this.renderer.state.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, TW, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(y0 * TW * 4, y1 * TW * 4)); d[0] = 1e9; d[1] = -1;
    };
    up(this.texA, this.maskA, this.dirtyA); up(this.texB, this.maskB, this.dirtyB);
  }

  metrics() {
    const S = this.samples, A = this.maskA, B = this.maskB, TW = this.TW; let rente = 0, foamCov = 0, irr = 0, n = 0, cutN = 0;
    for (const s of S) {
      const o = (s.ty * TW + s.tx) * 4, rem = Math.min(s.len, A[o] * 0.3 / 255), base = Math.max(s.len, 0.02);
      rente += 1 - (rem > 0.0042 ? clamp((rem - 0.0042) / base, 0, 1) : 0);
      if (rem < 0.5 * base) cutN++;
      if (B[o] > 55) foamCov++; irr += A[o + 1] / 255; n++;
    }
    n = n || 1; return { rente: rente / n, foam: foamCov / n, irr: irr / n, left: 1 - cutN / n, n: S.length };
  }

  setFoamTint(t) { this.foamTint.value.set(t[0], t[1], t[2]); }
  setLights(l1, l2) { for (const m of [this.hairMat]) { m.uniforms.uL1.value.copy(l1); m.uniforms.uL2.value.copy(l2); } }
  update(dt) { const g = this.hairMat.uniforms.uGrow; if (g.value < 1) { g.value = Math.min(1, g.value + dt * 1.7); return true; } return false; }
}
export { FACE };
