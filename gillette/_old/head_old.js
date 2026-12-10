import * as THREE from 'three';
import { STYLES, HAIR } from './config.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const ell = (x, y, cx, cy, rx, ry) => 1 - sm(0.62, 1.0, Math.hypot((x - cx) / rx, (y - cy) / ry));

// ---------- forma da cabeça: seções elípticas (superelipses) por altura, mais relevos faciais ----------
// y, W (meia largura), f (extensão frente), b (extensão atrás), p (expoente)
const ROWS = [
  [0.40, 0.735, 0.794, -0.994, 2.0],
  [0.15, 0.755, 0.820, -1.020, 2.0],
  [-0.10, 0.745, 0.800, -1.000, 2.05],
  [-0.40, 0.700, 0.765, -0.950, 2.15],
  [-0.70, 0.600, 0.715, -0.820, 2.3],
  [-0.90, 0.520, 0.670, -0.700, 2.35],
  [-1.05, 0.440, 0.590, -0.650, 2.2],
  [-1.16, 0.420, 0.340, -0.640, 2.1],
  [-1.26, 0.410, 0.200, -0.630, 2.0],
  [-1.42, 0.405, 0.120, -0.620, 2.0],
  [-2.30, 0.46, 0.120, -0.66, 2.0]
];
const TAN = ROWS.map((r, i) => {
  const a = ROWS[Math.max(0, i - 1)], c = ROWS[Math.min(ROWS.length - 1, i + 1)];
  const dy = c[0] - a[0];
  return [1, 2, 3, 4].map(k => (i === 0 ? 0 : (c[k] - a[k]) / dy));
});
// derivada analítica do elipsoide em y=0.4 para W e frente/trás
{ const k = (0.4 - 0.15) / 1.07, s = Math.sqrt(1 - k * k), d = -k / (s * 1.07); TAN[0] = [0.755 * d, 0.92 * d, -0.92 * d, 0]; }

function sec(y) {
  if (y >= 0.4) {
    const k = (y - 0.15) / 1.07, s = Math.sqrt(Math.max(0, 1 - k * k));
    return { W: 0.755 * s, f: -0.1 + 0.92 * s, b: -0.1 - 0.92 * s, p: 2.0 };
  }
  let i = 0; while (i < ROWS.length - 2 && y < ROWS[i + 1][0]) i++;
  const r0 = ROWS[i], r1 = ROWS[i + 1], h = r0[0] - r1[0], t = clamp((r0[0] - y) / h, 0, 1);
  const t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
  // y decresce em i -> i+1; tangentes em unidades de dy, sinal invertido
  const out = [];
  for (let k = 1; k <= 4; k++) out.push(h00 * r0[k] + h10 * (-h) * TAN[i][k - 1] + h01 * r1[k] + h11 * (-h) * TAN[i + 1][k - 1]);
  return { W: out[0], f: out[1], b: out[2], p: out[3] };
}

const VK = [[0, 1.22], [0.28, 0.40], [0.57, -0.95], [0.64, -1.14], [0.72, -1.42], [1, -2.3]];
function YV(v) { let i = 0; while (i < VK.length - 2 && v > VK[i + 1][0]) i++; const a = VK[i], b = VK[i + 1]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); }
function PHI(u) { const s = 2 * u - 1; return Math.PI * (0.45 * s + 0.55 * s * s * s); }

// relevos faciais: deslocamento ao longo da normal horizontal
function featH(x, y, front) {
  if (front <= 0) return 0;
  const ax = Math.abs(x);
  let h = 0;
  // ponte e dorso do nariz
  const ridge = clamp((0.18 - y) / 0.5, 0, 1);
  if (y < 0.2 && y > -0.42) h += (0.04 + 0.125 * Math.pow(ridge, 0.9)) * gauss(x, 0.062 + 0.02 * ridge) * sm(0.2, 0.05, y) * sm(-0.43, -0.3, y);
  // ponta do nariz e asas
  h += 0.07 * gauss(Math.hypot(x / 0.095, (y + 0.33) / 0.075), 1);
  h += 0.05 * gauss(Math.hypot((ax - 0.115) / 0.06, (y + 0.345) / 0.055), 1);
  h -= 0.05 * gauss(Math.hypot((ax - 0.055) / 0.03, (y + 0.405) / 0.02), 1);
  // sobrancelhas/arcada
  h += 0.062 * gauss(y - (0.305 - 0.03 * sm(0.2, 0.6, ax)), 0.055) * gauss(ax, 0.42) * sm(0.04, 0.14, ax + 0.04) + 0.02 * gauss(y - 0.30, 0.07) * gauss(x, 0.1);
  // órbitas (olhos afundados) e dobra da pálpebra
  h -= 0.055 * gauss(Math.hypot((ax - 0.31) / 0.19, (y - 0.165) / 0.09), 1);
  h += 0.022 * gauss(Math.hypot((ax - 0.31) / 0.2, (y - 0.255) / 0.03), 1);
  // maçãs do rosto e bochecha
  h += 0.062 * gauss(Math.hypot((ax - 0.47) / 0.2, (y + 0.1) / 0.17), 1);
  h -= 0.032 * gauss(Math.hypot((ax - 0.36) / 0.2, (y + 0.5) / 0.17), 1);
  // boca: lábios, linha e filtro
  h += 0.05 * gauss(y + 0.563, 0.034) * gauss(x, 0.15) * (1 - 0.35 * gauss(x, 0.02));
  h += 0.055 * gauss(y + 0.672, 0.05) * gauss(x, 0.16);
  h -= 0.045 * gauss(y + 0.613, 0.011) * gauss(x, 0.18) * (1 - 0.5 * sm(0.1, 0.17, ax));
  h -= 0.025 * gauss(Math.hypot(x / 0.028, (y + 0.485) / 0.04), 1);
  h -= 0.028 * gauss(Math.hypot((ax - 0.19) / 0.04, (y + 0.64) / 0.07), 1);
  // sulco mentolabial e queixo
  h -= 0.034 * gauss(y + 0.752, 0.03) * gauss(x, 0.15);
  h += 0.11 * gauss(Math.hypot(x / 0.2, (y + 0.895) / 0.1), 1);
  // linha da mandíbula
  h += 0.02 * gauss(Math.hypot((ax - 0.52) / 0.12, (y + 0.78) / 0.12), 1);
  return h * sm(0.15, 0.6, front);
}

const _o = [0, 0, 0];
function surf(u, v, out = _o) {
  const phi = PHI(u), y = YV(v), s = sec(y), sx = Math.sin(phi), cz = Math.cos(phi), e = 2 / s.p;
  let x = s.W * Math.sign(sx) * Math.pow(Math.abs(sx), e);
  const zr = Math.sign(cz) * Math.pow(Math.abs(cz), e);
  let z = zr >= 0 ? s.f * zr : s.b * (-zr);
  const front = Math.max(cz, 0);
  const tap = 0.50 * sm(-0.5, -0.98, y) * (1 - sm(-1.06, -1.22, y));
  x *= 1 - tap * Math.pow(front, 1.5);
  const nx = x / (s.W * s.W + 1e-6), nz = z >= 0 ? z / (s.f * s.f + 1e-6) : z / (s.b * s.b + 1e-6), nl = Math.hypot(nx, nz) || 1;
  const h = featH(x, y, front);
  out[0] = x + nx / nl * h; out[1] = y; out[2] = z + nz / nl * h;
  return out;
}

// ---------- campos de pelo ----------
// retorna densidade e comprimento esperado (unidades: 1 = 10 cm)
export function beardField(style, x, y, z, out) {
  const ax = Math.abs(x);
  const cheekTop = -0.40 + 0.18 * sm(0.1, 0.6, ax) + 0.55 * sm(0.6, 0.78, ax);
  const cheek = 1 - sm(cheekTop - 0.05, cheekTop + 0.03, y);
  const nk = sm(-1.75, -1.45, y), fz = sm(-0.22, 0.06, z);
  const lips = ell(x, y, 0, -0.625, 0.235, 0.115);
  const must = ell(x, y, 0, -0.465, 0.30, 0.078);
  const mustH = ell(ax, y, 0.30, -0.55, 0.10, 0.14); // pontas caídas
  let d = 0, L = 0.1;
  if (style === 'cheia' || style === 'sombra') {
    d = Math.max(cheek * nk * fz * (1 - lips), must);
    const chin = sm(-0.4, -1.0, y) * sm(0.7, 0.1, ax);
    const neck = 1 - 0.55 * sm(-1.0, -1.5, y);
    L = (0.075 + 0.12 * chin) * neck + 0.02;
    L = lerpL(L, 0.095, must);
    if (style === 'cheia' && y > -0.45 && ax > 0.5) L = 0.075;
    if (style === 'sombra') { L = 0.022; d = Math.min(1, d * 1.05); }
  } else if (style === 'cavanhaque') {
    const chin = ell(x, y, 0, -0.9, 0.29, 0.2);
    const corners = ell(ax, y, 0.30, -0.70, 0.07, 0.13) * (1 - lips * 0.6);
    d = Math.max(must, mustH, chin, corners * 0.95);
    L = lerpL(0.14, 0.095, Math.max(must, mustH) * (1 - chin));
    L = lerpL(L, 0.075, corners * (1 - chin));
    d *= fz;
  } else if (style === 'bigode') {
    d = Math.max(must, mustH * 0.9) * fz; L = 0.11 - 0.025 * sm(0.18, 0.34, ax);
  } else if (style === 'costeletas') {
    const yL = -0.50 + 2.2 * (ax - 0.62);
    d = sm(0.60, 0.65, ax) * sm(yL - 0.02, yL + 0.04, y) * (1 - sm(0.2, 0.27, y)) * sm(-0.45, 0.05, z + 0.28);
    L = 0.085 + 0.04 * sm(0.0, -0.4, y);
  }
  out[0] = clamp(d, 0, 1); out[1] = L; return out;
}
const lerpL = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

function scalpField(x, y, z, phi) {
  const ax = Math.abs(x), ap = Math.abs(phi);
  const hl = 0.74 - 0.30 * sm(0.25, 0.75, ax);
  const front = (1 - sm(0.9, 1.25, ap)) * sm(hl - 0.04, hl + 0.06, y);
  const sideLine = ap < 1.3 ? 0.42 : ap < 1.9 ? 0.42 - 0.75 * sm(1.3, 1.9, ap) : -0.33 - 0.5 * sm(1.9, 3.0, ap);
  const back = sm(0.9, 1.25, ap) * sm(sideLine - 0.05, sideLine + 0.06, y);
  const ear = 1 - ell(x, y, 0.80 * Math.sign(x), -0.1, 0.34, 0.5) * sm(1.2, 1.5, ap) * (1 - sm(1.85, 2.05, ap));
  return clamp(Math.max(front, back) * ear, 0, 1);
}

// ---------- ruído ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function skinBumpTexture() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), r = mulberry(7);
  const base = new Float32Array(N * N); for (let i = 0; i < N * N; i++) base[i] = r();
  const blur = (src, rad) => { const o = new Float32Array(N * N), tmp = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let k = -rad; k <= rad; k++) s += src[y * N + ((x + k + N) % N)]; tmp[y * N + x] = s / (2 * rad + 1); } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let k = -rad; k <= rad; k++) s += tmp[((y + k + N) % N) * N + x]; o[y * N + x] = s / (2 * rad + 1); } return o; };
  const f1 = blur(base, 1), f2 = blur(base, 4);
  for (let i = 0; i < N * N; i++) { const v = clamp(0.5 + (f1[i] - 0.5) * 1.6 + (f2[i] - 0.5) * 5.0, 0, 1); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v * 255; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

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

export const MW = 1024, MH = 512, FW = 1024, FH = 512;

export class HeadSystem {
  constructor(renderer, opts = {}) {
    this.renderer = renderer; this.low = !!opts.low;
    this.C = this.low ? 220 : 300; this.R = this.low ? 190 : 260;
    this.group = new THREE.Group();
    this.style = 'cheia'; this.grow = { v: 1 };
    this.lenMap = new Uint8Array(MW * MH); this.maskA = new Uint8Array(MW * MH * 4); this.maskB = new Uint8Array(FW * FH * 4);
    this.stroke = new Uint16Array(MW * MH); this.passes = new Uint8Array(MW * MH);
    this.strokeId = 1;
    this.dirtyA = [1e9, -1]; this.dirtyB = [1e9, -1];
    this.buildSurface(); this.buildMasks(); this.buildMaterials(); this.buildMeshes(); this.buildFeatures();
    this.resetMasks();
    this.setStyle('cheia', false);
  }

  buildSurface() {
    const C = this.C, R = this.R, W = C + 1, N = W * R;
    this.W = W; const pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3), uv = new Float32Array(N * 2), o = [0, 0, 0];
    for (let i = 0; i < R; i++) for (let j = 0; j < W; j++) {
      const k = i * W + j, u = j / C, v = i / (R - 1); surf(u, v, o);
      pos[k * 3] = o[0]; pos[k * 3 + 1] = o[1]; pos[k * 3 + 2] = o[2]; uv[k * 2] = u; uv[k * 2 + 1] = v;
    }
    const idx = []; for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
    // normais por diferenças centrais
    for (let i = 0; i < R; i++) for (let j = 0; j < W; j++) {
      const k = i * W + j, jl = (j - 1 + C) % C + (j === 0 ? 0 : 0), jr = (j + 1) % C;
      const L = i * W + (j === 0 ? C - 1 : j - 1), Rr = i * W + (j === C ? 1 : j + 1);
      const U = Math.max(0, i - 1) * W + j, D = Math.min(R - 1, i + 1) * W + j;
      const tu = [pos[Rr * 3] - pos[L * 3], pos[Rr * 3 + 1] - pos[L * 3 + 1], pos[Rr * 3 + 2] - pos[L * 3 + 2]];
      const tv = [pos[D * 3] - pos[U * 3], pos[D * 3 + 1] - pos[U * 3 + 1], pos[D * 3 + 2] - pos[U * 3 + 2]];
      // v cresce para baixo, u cresce para a esquerda do rosto? (phi cresce de -pi a pi, x = sin(phi)) -> normal = tv x tu
      let nx = tv[1] * tu[2] - tv[2] * tu[1], ny = tv[2] * tu[0] - tv[0] * tu[2], nz = tv[0] * tu[1] - tv[1] * tu[0];
      let l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (i === 0) { nx = 0; ny = 1; nz = 0; }
      nrm[k * 3] = nx; nrm[k * 3 + 1] = ny; nrm[k * 3 + 2] = nz;
    }
    // garante orientação para fora (centro aproximado)
    { const k = (Math.floor(R * 0.42)) * W + Math.floor(C / 2); const dot = nrm[k * 3 + 2]; if (dot < 0) for (let q = 0; q < N * 3; q++) nrm[q] = -nrm[q], this._flip = true; if (dot < 0) for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; } }
    this.pos = pos; this.nrm = nrm; this.uvA = uv; this.idx = new Uint32Array(idx);
    this.dens = new Float32Array(N * 3);
    // área por quad (para amostragem de raízes)
    this.quadArea = new Float32Array((R - 1) * C);
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) {
      const a = i * W + j, b = a + 1, c = a + W;
      const e1 = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]], e2 = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
      this.quadArea[i * C + j] = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]);
    }
    // campo de escalpo/pelos fixos (independe do estilo)
    this.scalp = new Float32Array(N);
    for (let k = 0; k < N; k++) { const u = this.uvA[k * 2]; this.scalp[k] = scalpField(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], PHI(u)); }
    // grade proxy para raycast
    const S = 3, pr = Math.ceil((R - 1) / S) + 1, pc = Math.ceil(C / S) + 1, pp = [], pn = [], pu = [], pi = [];
    for (let i = 0; i < pr; i++) for (let j = 0; j < pc; j++) {
      const ii = Math.min(R - 1, i * S), jj = Math.min(C, j * S), k = ii * W + jj;
      pp.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); pn.push(nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]); pu.push(uv[k * 2], uv[k * 2 + 1]);
    }
    for (let i = 0; i < pr - 1; i++) for (let j = 0; j < pc - 1; j++) { const a = i * pc + j, b = a + 1, c = a + pc, d = c + 1; if (this._flip) pi.push(a, b, c, b, d, c); else pi.push(a, c, b, b, c, d); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pg.setIndex(pi);
    pg.computeBoundingSphere(); this.proxyGeo = pg;
    this.proxy = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ side: THREE.FrontSide, visible: false })); this.group.add(this.proxy);
  }

  buildMasks() {
    const mk = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    this.texA = mk(this.maskA, MW, MH); this.texB = mk(this.maskB, FW, FH);
    this.uploadedA = false;
  }

  resetMasks() {
    const a = this.maskA; for (let i = 0; i < MW * MH; i++) { a[i * 4] = 255; a[i * 4 + 1] = 0; a[i * 4 + 2] = 0; a[i * 4 + 3] = 255; }
    this.maskB.fill(0); this.stroke.fill(0); this.passes.fill(0); this.strokeId = 1;
    this.texA.needsUpdate = true; this.texB.needsUpdate = true; this.dirtyA = [1e9, -1]; this.dirtyB = [1e9, -1];
    this.clogFoam = 0;
  }

  buildMaterials() {
    const bump = skinBumpTexture(); this.bump = bump;
    const U = this.uni = {
      tMask: { value: this.texA }, tFoam: { value: this.texB }, uGlossAll: { value: 0 }, uTime: { value: 0 }
    };
    const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0, bumpMap: bump, bumpScale: 0.9, sheen: 0.22, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.9, 0.5, 0.4), clearcoat: 0.1, clearcoatRoughness: 0.4, envMapIntensity: 0.9 });
    skin.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDens; varying vec3 vDens; varying vec3 vObj; varying vec2 vMUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDens = aDens; vObj = position; vMUv = uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDens; varying vec3 vObj; varying vec2 vMUv; uniform sampler2D tMask; uniform float uGlossAll;\n${NOISE3}
float g2(float d, float s){ return exp(-d*d/(2.0*s*s)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 mk = texture2D(tMask, vMUv);
        float trimL = mk.r * 0.3; float remain = min(vDens.y * 0.3, trimL);
        float fr = smoothstep(-0.05, 0.4, vObj.z);
        vec3 sk = vec3(0.47, 0.25, 0.145);
        float fn = vnoise(vObj * 9.0) * 0.5 + vnoise(vObj * 31.0) * 0.5;
        sk *= 0.93 + 0.14 * fn;
        // rubor: bochechas, nariz, orelhas
        vec3 q = vec3(abs(vObj.x), vObj.y, vObj.z);
        sk = mix(sk, vec3(0.58, 0.24, 0.15), 0.26 * g2(length(vec2(q.x - 0.45, q.y + 0.18)), 0.17) * fr);
        sk = mix(sk, vec3(0.58, 0.22, 0.14), 0.34 * g2(length(vec2(q.x, q.y + 0.34)), 0.095) * fr);
        // olheiras e arcada sutil
        sk = mix(sk, vec3(0.30, 0.16, 0.13), 0.30 * g2(length(vec2((q.x - 0.31) * 0.8, q.y - 0.065)), 0.075) * fr);
        // lábios
        float lipM = g2(vObj.y + 0.615, 0.058) * g2(vObj.x, 0.17) * fr * smoothstep(-0.03, 0.04, -abs(vObj.y + 0.612) + 0.1);
        sk = mix(sk, vec3(0.40, 0.14, 0.11), 0.70 * lipM);
        sk = mix(sk, vec3(0.20, 0.07, 0.06), 0.9 * g2(vObj.y + 0.613, 0.0065) * g2(vObj.x, 0.14) * fr);
        // narinas
        sk = mix(sk, vec3(0.10, 0.03, 0.03), 0.9 * g2(length(vec2(q.x - 0.055, q.y + 0.405)), 0.026) * fr);
        // escalpo raspado
        float scalp = vDens.z; float sg = vnoise(vObj * 150.0);
        sk = mix(sk, vec3(0.05, 0.037, 0.034), scalp * (0.55 + 0.35 * sg));
        // sombra de barba pelo comprimento restante
        float lenF = smoothstep(0.0, 0.02, remain) * (0.45 + 0.55 * clamp(remain / 0.035, 0.0, 1.0));
        float stub = vDens.x * lenF;
        float dots = step(vnoise(vObj * 210.0), stub * 0.92 + 0.02) * stub;
        float shade = stub * (0.40 + 0.25 * vnoise(vObj * 60.0));
        sk = mix(sk, vec3(0.115, 0.095, 0.115), clamp(shade, 0.0, 0.62));
        sk = mix(sk, vec3(0.045, 0.035, 0.04), dots * 0.55);
        // irritacao
        sk = mix(sk, vec3(0.72, 0.19, 0.14), clamp(mk.g * 0.55, 0.0, 0.5));
        diffuseColor.rgb = sk;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float gl = clamp(mk.b + uGlossAll, 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.26, gl * 0.85);`)
        .replace('#include <opaque_fragment>', `
        float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.30, 0.16) * pow(1.0 - ndv, 3.0) * 0.30;
        outgoingLight += diffuseColor.rgb * vec3(0.9, 0.35, 0.2) * 0.05;
        #include <opaque_fragment>`);
    };
    this.skinMat = skin;

    // cobre os olhos, orelhas e outras partes com a mesma pele (sem máscaras)
    this.skinPlain = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.47, 0.25, 0.145), roughness: 0.6, bumpMap: bump, bumpScale: 0.6, sheen: 0.4, sheenColor: new THREE.Color(0.9, 0.5, 0.4) });
    this.skinPlain.color.setRGB(0.47, 0.25, 0.145);

    // espuma
    const foam = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, envMapIntensity: 0.8 });
    this.foamTint = { value: new THREE.Vector3(0.93, 0.95, 0.98) };
    foam.alphaToCoverage = true; foam.transparent = false;
    foam.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); sh.uniforms.uTint = this.foamTint;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform sampler2D tFoam; varying vec3 vObj; varying vec2 vF; ${NOISE3}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 fo = texture2D(tFoam, uv); float th = fo.r;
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
        float cov = vF.x * (0.6 + 0.8 * vnoise(vObj * 40.0)) ;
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
        uL2: { value: new THREE.Vector3(-0.6, 0.2, 0.5) }, uC2: { value: new THREE.Color(0.25, 0.4, 0.8) }, uAmb: { value: new THREE.Color(0.2, 0.23, 0.34) }, uSpec: { value: 0.12 }
      }
    });
    this.hairMat = mkHair(true); this.scalpMat = mkHair(false); this.scalpMat.uniforms.uWidth.value = 0.0042; this.scalpMat.uniforms.uCurl.value = 0.05;
    this.browMat = mkHair(false); this.browMat.uniforms.uWidth.value = 0.0055; this.browMat.uniforms.uCurl.value = 0.04; this.browMat.uniforms.uHideLen.value = 0.0;
    this.browMat.uniforms.uColor.value = new THREE.Color(0.075, 0.045, 0.03);
    this.scalpMat.uniforms.uColor.value = new THREE.Color(0.05, 0.032, 0.024);
  }

  buildMeshes() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.uvA, 2));
    this.densAttr = new THREE.BufferAttribute(this.dens, 3); g.setAttribute('aDens', this.densAttr); g.setIndex(new THREE.BufferAttribute(this.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 2.3); this.geo = g;
    this.skin = new THREE.Mesh(g, this.skinMat); this.skin.castShadow = true; this.skin.receiveShadow = true; this.group.add(this.skin);
    this.foam = new THREE.Mesh(g, this.foamMat); this.foam.castShadow = false; this.foam.receiveShadow = true; this.foam.visible = false; this.foam.renderOrder = 2; this.foam.frustumCulled = false; this.group.add(this.foam);
    // pelos instanciados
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
    const nb = this.low ? 20000 : 27000;
    this.beard = mkInst(nb, this.hairMat, 1);
    this.scalpH = mkInst(this.low ? 6000 : 11000, this.scalpMat, 1);
    this.brows = mkInst(900, this.browMat, 1);
  }

  // ---------- olhos, orelhas, torso ----------
  buildFeatures() {
    const grp = new THREE.Group(); this.group.add(grp);
    // iris
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#ebe5dc'; g.fillRect(0, 0, 512, 256);
    const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, 'rgba(120,70,60,.25)'); grad.addColorStop(.2, 'rgba(0,0,0,0)'); grad.addColorStop(.8, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(120,70,60,.2)'); g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
    const cx = 128, cy = 128; // frente (+z) em u=.25
    let rg = g.createRadialGradient(cx, cy, 6, cx, cy, 44); rg.addColorStop(0, '#1b0f08'); rg.addColorStop(.35, '#3a2210'); rg.addColorStop(.72, '#6b4421'); rg.addColorStop(.92, '#2a1709'); rg.addColorStop(1, 'rgba(20,10,5,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy, 44, 44, 0, 0, 7); g.fill();
    for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, r1 = 12 + Math.random() * 6, r2 = r1 + 14 + Math.random() * 14; g.strokeStyle = `rgba(${150 + Math.random() * 60},${100 + Math.random() * 40},50,${0.15 + Math.random() * 0.2})`; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke(); }
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx, cy, 14, 14, 0, 0, 7); g.fill();
    const eyeTex = new THREE.CanvasTexture(c); eyeTex.colorSpace = THREE.SRGBColorSpace; eyeTex.anisotropy = 4;
    const eyeMat = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.3 });
    const R = 0.128;
    for (const s of [-1, 1]) {
      const eg = new THREE.Group(); eg.position.set(s * 0.30, 0.162, 0.605);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), eyeMat); ball.rotation.y = s * 0.24; eg.add(ball);
      // sphere: front (+z) em phi=pi/2 -> u=.25; ok
      const up = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 36, 14, 0, Math.PI * 2, 0, 1.30), this.skinPlain); up.rotation.set(-0.14, 0, s * -0.06); up.castShadow = true;
      const lo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 36, 12, 0, Math.PI * 2, 2.42, Math.PI - 2.42), this.skinPlain); lo.rotation.set(-0.04, 0, s * -0.04);
      eg.add(up, lo); grp.add(eg);
      // ear
      const ear = new THREE.Group(); ear.position.set(s * 0.77, -0.04, -0.06); ear.rotation.set(0, s * 0.35, 0); grp.add(ear);
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), this.skinPlain); body.scale.set(0.045, 0.235, 0.15); body.position.set(s * 0.01, 0, -0.02); body.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.03, 12, 40, Math.PI * 1.65), this.skinPlain); rim.scale.set(0.8, 1.45, 0.6); rim.rotation.set(0, s * Math.PI / 2, -Math.PI * 0.2 + (s < 0 ? 0 : 0)); rim.position.set(s * 0.04, 0, -0.02);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.28, 0.12, 0.08), roughness: 0.8 })); bowl.scale.set(0.03, 0.13, 0.09); bowl.position.set(s * 0.045, -0.02, 0.0);
      ear.add(body, rim, bowl);
    }
    // torso: camisa + toalha
    const tmat = new THREE.MeshStandardMaterial({ color: 0x0c1334, roughness: 0.9 });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), tmat); torso.scale.set(1.75, 0.9, 0.95); torso.position.set(0, -2.28, -0.18); torso.castShadow = true; torso.receiveShadow = true; grp.add(torso);
    const towel = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.13, 20, 60), new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.95 })); towel.rotation.x = Math.PI / 2 - 0.12; towel.scale.set(1, 0.86, 1.2); towel.position.set(0, -1.9, -0.17); towel.castShadow = true; towel.receiveShadow = true; grp.add(towel);
    this.extras = grp;
  }

  // ---------- estilo ----------
  setStyle(id, animate = true) {
    this.style = id;
    const N = this.W * this.R, o = [0, 0], D = this.dens;
    for (let k = 0; k < N; k++) {
      beardField(id, this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2], o);
      D[k * 3] = o[0]; D[k * 3 + 1] = o[1] / 0.3; D[k * 3 + 2] = this.scalp[k];
    }
    this.densAttr.needsUpdate = true;
    { const C = this.C, R = this.R, W = this.W, lm = this.lenMap; lm.fill(0);
      for (let i = 0; i < R - 1; i++) { const y0 = Math.floor(i / (R - 1) * MH), y1 = Math.max(y0 + 1, Math.ceil((i + 1) / (R - 1) * MH));
        for (let j = 0; j < C; j++) { const a = i * W + j, d = (D[a * 3] + D[(a + 1) * 3] + D[(a + W) * 3] + D[(a + W + 1) * 3]) * 0.25; if (d < 0.08) continue;
          const l = (D[a * 3 + 1] + D[(a + 1) * 3 + 1] + D[(a + W) * 3 + 1] + D[(a + W + 1) * 3 + 1]) * 0.25, v = Math.min(255, Math.round(l * 255)), x0 = Math.floor(j / C * MW), x1 = Math.max(x0 + 1, Math.ceil((j + 1) / C * MW));
          for (let y = y0; y < y1 && y < MH; y++) for (let x = x0; x < x1 && x < MW; x++) lm[y * MW + x] = v; } } }
    this.genStrands(id);
    if (animate) { this.grow.v = 0; }
    this.hairMat.uniforms.uGrow.value = animate ? 0 : 1;
  }

  genStrands(id) {
    const st = STYLES.find(s => s.id === id), n = Math.min(this.beard.max, Math.round(st.n * (this.low ? 0.75 : 1)));
    const C = this.C, R = this.R, W = this.W, pos = this.pos, nrm = this.nrm, uvA = this.uvA, D = this.dens;
    const cdf = new Float32Array((R - 1) * C); let acc = 0;
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) { const a = i * W + j, d = (D[a * 3] + D[(a + W + 1) * 3]) * 0.5; acc += this.quadArea[i * C + j] * d * d; cdf[i * C + j] = acc; }
    this.rng = mulberry(1234 + id.length);
    const r = this.rng, at = this.beard.at;
    this.samples = []; const sampleEvery = Math.max(1, Math.floor(n / 1800));
    const fill = (target, count, pickQuad, lenFn, colorVar) => {
      for (let s = 0; s < count; s++) {
        const q = pickQuad(); const i = Math.floor(q / C), j = q % C, a = i * W + j, b = a + 1, c = a + W, d = c + 1;
        let fu = r(), fv = r(); const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
        const P = [0, 0, 0], Nn = [0, 0, 0]; let U = 0, V = 0, dd = 0, ll = 0;
        for (let k = 0; k < 3; k++) { P[k] = pos[a * 3 + k] * w00 + pos[b * 3 + k] * w10 + pos[c * 3 + k] * w01 + pos[d * 3 + k] * w11; Nn[k] = nrm[a * 3 + k] * w00 + nrm[b * 3 + k] * w10 + nrm[c * 3 + k] * w01 + nrm[d * 3 + k] * w11; }
        U = uvA[a * 2] * (w00 + w01) + uvA[b * 2] * (w10 + w11); V = uvA[a * 2 + 1] * (w00 + w10) + uvA[c * 2 + 1] * (w01 + w11);
        const nl = Math.hypot(...Nn) || 1; Nn[0] /= nl; Nn[1] /= nl; Nn[2] /= nl;
        const gr = this.grainAt(P, Nn, r);
        const len = lenFn(P, Nn, a, r);
        const k = target.n++;
        target.set(k, P, Nn, gr, len, U, V, r);
      }
    };
    // pelos da barba
    const B = this.beard; B.n = 0;
    const setB = (k, P, Nn, gr, len, U, V, rr) => {
      B.at.root.array.set(P, k * 3); B.at.n.array.set(Nn, k * 3); B.at.g.array.set(gr, k * 3);
      B.at.p.array.set([len, rr(), rr() * 6.28, 0.75 + rr() * 0.6], k * 4); B.at.uv.array.set([U, V], k * 2);
      if (k % sampleEvery === 0) this.samples.push({ k, len, tx: Math.min(MW - 1, Math.floor(U * MW)), ty: Math.min(MH - 1, Math.floor(V * MH)), fx: Math.min(FW - 1, Math.floor(U * FW)), fy: Math.min(FH - 1, Math.floor(V * FH)) });
    };
    B.set = setB;
    const pickB = () => { const x = r() * acc; let lo = 0, hi = cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < x) lo = m + 1; else hi = m; } return lo; };
    const lenB = (P, Nn, a, rr) => { const L = D[a * 3 + 1] * 0.3; return Math.max(0.012, L * (0.78 + rr() * 0.44)); };
    fill(B, n, pickB, lenB);
    B.geo.instanceCount = B.n; for (const k in B.at) B.at[k].needsUpdate = true;
    // escalpo (fixo): só preenche uma vez
    if (!this.scalpDone) {
      this.scalpDone = true; const S = this.scalpH; S.n = 0; let acc2 = 0; const cdf2 = new Float32Array((R - 1) * C);
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) { const a = i * W + j; acc2 += this.quadArea[i * C + j] * (this.scalp[a] + this.scalp[a + W + 1]) * 0.5; cdf2[i * C + j] = acc2; }
      const pick2 = () => { const x = r() * acc2; let lo = 0, hi = cdf2.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf2[m] < x) lo = m + 1; else hi = m; } return lo; };
      S.set = (k, P, Nn, gr, len, U, V, rr) => { S.at.root.array.set(P, k * 3); S.at.n.array.set(Nn, k * 3); S.at.g.array.set(gr, k * 3); S.at.p.array.set([len, rr(), rr() * 6.28, 0.8 + rr() * 0.5], k * 4); S.at.uv.array.set([U, V], k * 2); };
      fill(S, S.max, pick2, (P, Nn, a, rr) => 0.032 + rr() * 0.03 + 0.03 * sm(0.5, 1.0, P[1]));
      S.geo.instanceCount = S.n; for (const k in S.at) S.at[k].needsUpdate = true;
      // sobrancelhas
      const Br = this.brows; Br.n = 0;
      for (let s = 0; s < 760; s++) {
        const sd = s % 2 ? 1 : -1, t = Math.pow(r(), 0.9), ax = 0.13 + t * 0.40, yc = 0.345 + 0.075 * Math.sin(t * 2.4) - 0.02 * t * t * 3, th = 0.035 * (1 - 0.55 * t) + 0.012;
        const y = yc + (r() - 0.5) * 2 * th, x = sd * ax; const P = surf0(x, y), Nn = [0, 0, 1];
        const dir = norm([sd * (0.55 + 0.4 * t), 0.35 - 0.7 * t + (r() - 0.5) * 0.25, 0.25]);
        const gv = norm([dir[0] - 0, dir[1], dir[2] * 0.2]); const nn = norm([0.1 * sd, 0.4, 1]);
        const k = Br.n++; Br.at.root.array.set(P, k * 3); Br.at.n.array.set(nn, k * 3); Br.at.g.array.set(gv, k * 3); Br.at.p.array.set([0.052 + r() * 0.03 - 0.02 * t, r(), r() * 6.28, 0.85 + r() * 0.4], k * 4); Br.at.uv.array.set([0.5, 0.3], k * 2);
      }
      Br.geo.instanceCount = Br.n; for (const k in Br.at) Br.at[k].needsUpdate = true;
    }
    this.beardCount = B.n;
    // cache de amostras para métricas
    this.sampleOrig = this.samples.map(s => s.len);
  }

  grainAt(P, N, rr) {
    // direção de crescimento: para baixo e levemente para o centro/frente; projeta no plano tangente
    const sx = Math.sign(P[0]) || 1;
    let g = [-sx * 0.16 * Math.min(1, Math.abs(P[0]) / 0.4), -1, 0.14];
    if (P[1] < -1.0) g = [0, -0.6, 1.0];       // sob o queixo: para frente
    if (P[1] < -1.18) g = [0, -1, 0.15];       // pescoço
    const d = g[0] * N[0] + g[1] * N[1] + g[2] * N[2];
    let t = [g[0] - N[0] * d, g[1] - N[1] * d, g[2] - N[2] * d]; let l = Math.hypot(...t);
    if (l < 0.25) { t = [t[0] + 0.0, t[1] - 0.1, t[2] + 0.35 - N[2] * 0.2]; l = Math.hypot(...t) || 1; }
    t = [t[0] / l, t[1] / l, t[2] / l];
    if (rr) { const j = 0.22; t = norm([t[0] + (rr() - 0.5) * j, t[1] + (rr() - 0.5) * j, t[2] + (rr() - 0.5) * j]); const dd = t[0] * N[0] + t[1] * N[1] + t[2] * N[2]; t = norm([t[0] - N[0] * dd * 0.6, t[1] - N[1] * dd * 0.6, t[2] - N[2] * dd * 0.6]); }
    return t;
  }

  // ---------- raio na cabeça ----------
  pick(raycaster) {
    this.group.updateMatrixWorld(true);
    const hit = raycaster.intersectObject(this.proxy, false)[0]; if (!hit) return null;
    const g = this.proxyGeo, f = hit.face, nA = g.attributes.normal, uA = g.attributes.uv, pA = g.attributes.position;
    const A = new THREE.Vector3().fromBufferAttribute(pA, f.a), Bv = new THREE.Vector3().fromBufferAttribute(pA, f.b), Cv = new THREE.Vector3().fromBufferAttribute(pA, f.c);
    const local = this.group.worldToLocal(hit.point.clone());
    const bc = new THREE.Vector3(); THREE.Triangle.getBarycoord(local, A, Bv, Cv, bc);
    const n = new THREE.Vector3().fromBufferAttribute(nA, f.a).multiplyScalar(bc.x).addScaledVector(new THREE.Vector3().fromBufferAttribute(nA, f.b), bc.y).addScaledVector(new THREE.Vector3().fromBufferAttribute(nA, f.c), bc.z).normalize();
    const u = uA.getX(f.a) * bc.x + uA.getX(f.b) * bc.y + uA.getX(f.c) * bc.z, v = uA.getY(f.a) * bc.x + uA.getY(f.b) * bc.y + uA.getY(f.c) * bc.z;
    return { local, normal: n, u, v, point: hit.point };
  }

  // vetores por texel (mundo-local) no ponto (u,v)
  texBasis(u, v, texW, texH) {
    const C = this.C, R = this.R, W = this.W, j = clamp(Math.round(u * C), 1, C - 1), i = clamp(Math.round(v * (R - 1)), 1, R - 2);
    const p = this.pos, L = i * W + j - 1, Rr = i * W + j + 1, U = (i - 1) * W + j, D = (i + 1) * W + j;
    const cu = (C / texW) / 2, cv = ((R - 1) / texH) / 2; // texels por célula -> fator
    const tu = new THREE.Vector3(p[Rr * 3] - p[L * 3], p[Rr * 3 + 1] - p[L * 3 + 1], p[Rr * 3 + 2] - p[L * 3 + 2]).multiplyScalar((C / texW) / 2);
    const tv = new THREE.Vector3(p[D * 3] - p[U * 3], p[D * 3 + 1] - p[U * 3 + 1], p[D * 3 + 2] - p[U * 3 + 2]).multiplyScalar(((R - 1) / texH) / 2);
    return { tu, tv };
  }

  mark(d, y0, y1) { d[0] = Math.min(d[0], y0); d[1] = Math.max(d[1], y1); }

  // percorre texels dentro de um retângulo orientado (ex: borda da lâmina) ou círculo (hl=hw)
  // fn(idx, nx, ny, lx, ly) ; retorna nº de texels
  brush(tex, u, v, ex, ey, hw, hl, fn) {
    const isA = tex === 'A', TW = isA ? MW : FW, TH = isA ? MH : FH;
    const { tu, tv } = this.texBasis(u, v, TW, TH);
    const lu = tu.length(), lv = tv.length(); const Rr = Math.hypot(hw, hl);
    const ra = Math.ceil(Rr / lu), rb = Math.ceil(Rr / lv);
    const cx = u * TW, cy = v * TH;
    const ax = tu.dot(ex), bx = tv.dot(ex), ay = tu.dot(ey), by = tv.dot(ey);
    let n = 0;
    const y0 = Math.max(0, Math.floor(cy - rb)), y1 = Math.min(TH - 1, Math.ceil(cy + rb)), x0 = Math.max(0, Math.floor(cx - ra)), x1 = Math.min(TW - 1, Math.ceil(cx + ra));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = x - cx, b = y - cy, lx = a * ax + b * bx, ly = a * ay + b * by;
      const nx = Math.abs(lx) / hw, ny = Math.abs(ly) / hl;
      if (nx > 1 || ny > 1) continue;
      fn(y * TW + x, nx, ny, lx, ly); n++;
    }
    if (isA) this.mark(this.dirtyA, y0, y1 + 1); else this.mark(this.dirtyB, y0, y1 + 1);
    return n;
  }

  // lâmina: reduz comprimento, espuma, irritação
  stampRazor(hit, ex, ey, p) {
    // p: {hw, hl, eff, floor, irr, against, speed, clog, newStroke, sens, comfort}
    const mA = this.maskA, mB = this.maskB, sid = this.strokeId, res = { cut: 0, foam: 0, dry: 0, hair: 0, texels: 0 };
    const u = hit.u, v = hit.v, fb = (idxA) => 0;
    // espuma: lê no domínio B
    const fW = FW / MW, fH = FH / MH;
    let foamSum = 0, cnt = 0;
    this.brush('A', u, v, ex, ey, p.hw, p.hl, (idx, nx, ny) => {
      const x = idx % MW, y = (idx / MW) | 0, fi = (((y * fH) | 0) * FW + ((x * fW) | 0)), foam = mB[fi * 4] / 255, o = idx * 4;
      foamSum += foam; cnt++;
      const Lr0 = Math.min(mA[o], this.lenMap[idx]) * 0.3 / 255;
      if (this.lenMap[idx] && this.stroke[idx] !== sid) {
        this.stroke[idx] = sid; this.passes[idx] = Math.min(255, this.passes[idx] + 1);
        const Lexp = Lr0;
        const fF = 0.38 + 0.62 * sm(0.0, 0.2, foam), dF = p.against ? 1.0 : 0.85, cF = 1 - 0.55 * sm(0.5, 1.0, p.clog), sF = 1 - 0.35 * clamp((p.speed - 2.0) / 3, 0, 1);
        const f = fF * dF * cF * sF, eff = clamp(p.eff * f, 0, 0.95);
        const real = Lexp > 0.0042;
        let nL = Lexp > p.floor ? Math.max(Lexp * (1 - eff), Lexp - 0.14 * f, p.floor) : Lexp;
        mA[o] = Math.min(mA[o], Math.max(0, Math.round(nL / 0.3 * 255)));
        if (real) {
          res.cut += Lexp - nL; res.hair++;
          // irritação
          const dry = 1 - sm(0.0, 0.5, foam);
          let inc = (0.025 + 0.30 * dry + (p.against ? 0.07 * p.sens : 0) + 0.05 * Math.max(0, p.speed - 3) + (this.passes[idx] > 3 ? 0.06 * (this.passes[idx] - 3) : 0)) * p.irr * p.comfort;
          if (!real) inc *= 0.2;
          mA[o + 1] = Math.min(255, mA[o + 1] + Math.round(inc * 255));
        } else if (foam < 0.2 && this.passes[idx] > 2) {
          mA[o + 1] = Math.min(255, mA[o + 1] + Math.round(0.03 * p.irr * 255));
        }
      }
    });
    res.foamAvg = cnt ? foamSum / cnt : 0; res.texels = cnt;
    // remove espuma no domínio B (varrida mais larga que o fio)
    let removed = 0, dirty = 0;
    this.brush('B', u, v, ex, ey, p.hw * 1.0, p.hl * 0.62, (idx, nx, ny) => {
      const o = idx * 4, f = mB[o]; if (f > 3) { const k = (0.35 + 0.65 * (1 - ny * 0.6)); const nf = Math.round(f * (1 - 0.9 * k)); removed += f - nf; mB[o] = nf; mB[o + 1] = Math.min(255, mB[o + 1] + (res.hair ? 40 : 0)); }
    });
    res.foamRemoved = removed / 255; return res;
  }

  stampComb(hit, ex, ey, p) {
    const mA = this.maskA, res = { cut: 0, hair: 0 };
    this.brush('A', hit.u, hit.v, ex, ey, p.hw, p.hl, (idx, nx, ny) => {
      const o = idx * 4, L = Math.min(mA[o], this.lenMap[idx]) * 0.3 / 255, t = Math.round(p.len / 0.3 * 255);
      if (this.lenMap[idx] && mA[o] > t && L > p.len) { if (L > 0.0042) { res.cut += L - p.len; res.hair++; } mA[o] = t; }
    });
    return res;
  }

  stampFoam(hit, r, amount, noiseSeed) {
    const mB = this.maskB; let sum = 0;
    this.brush('B', hit.u, hit.v, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return;
      const x = idx % FW, y = (idx / FW) | 0;
      const n = 0.85 + 0.3 * hash2(Math.floor(x / 3) * 1.7 + noiseSeed * 0.0, Math.floor(y / 3) * 1.3);
      const w = Math.pow(1 - d * d, 1.4) * n * amount; const o = idx * 4, f = mB[o];
      const nf = Math.min(255, f + Math.round(w * 255)); sum += nf - f; mB[o] = nf;
    });
    return sum / 255;
  }

  stampTowel(hit, r, k) {
    const mB = this.maskB; let rem = 0;
    this.brush('B', hit.u, hit.v, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return; const o = idx * 4, f = mB[o], g = mB[o + 1];
      if (f || g) { const w = k * (1 - d * d * 0.7); mB[o] = Math.round(f * (1 - w)); mB[o + 1] = Math.round(g * (1 - w)); rem += f * w; }
    });
    return rem / 255;
  }

  stampAfter(hit, r, k) {
    const mA = this.maskA;
    this.brush('A', hit.u, hit.v, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), r, r, (idx, nx, ny, lx, ly) => {
      const d = Math.hypot(lx, ly) / r; if (d > 1) return; const o = idx * 4, w = k * (1 - d * d);
      mA[o + 2] = Math.min(255, mA[o + 2] + Math.round(w * 255 * 0.5)); mA[o + 1] = Math.round(mA[o + 1] * (1 - 0.5 * w));
    });
  }

  newStroke() { this.strokeId = (this.strokeId % 65000) + 1; }

  flush() {
    const up = (tex, data, w, d) => {
      if (d[1] < 0) return; const y0 = Math.max(0, d[0]), y1 = Math.min(tex === this.texA ? MH : FH, d[1]);
      const props = this.renderer.properties.get(tex), t = props.__webglTexture;
      if (!t) { tex.needsUpdate = true; d[0] = 1e9; d[1] = -1; return; }
      const gl = this.renderer.getContext(); this.renderer.state.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, w, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(y0 * w * 4, y1 * w * 4));
      d[0] = 1e9; d[1] = -1;
    };
    up(this.texA, this.maskA, MW, this.dirtyA); up(this.texB, this.maskB, FW, this.dirtyB);
  }

  // ---------- métricas (amostras da barba) ----------
  metrics() {
    const S = this.samples, A = this.maskA, B = this.maskB; let rente = 0, foamCov = 0, irr = 0, n = 0, left = 0, orig = 0;
    for (const s of S) {
      const o = (s.ty * MW + s.tx) * 4, rem = Math.min(s.len, A[o] * 0.3 / 255);
      const base = Math.max(s.len, 0.02); rente += 1 - clamp((rem - 0.0042) / base, 0, 1) * (rem > 0.0042 ? 1 : 0);
      if (B[(s.fy * FW + s.fx) * 4] > 55) foamCov++;
      irr += A[o + 1] / 255; n++; if (rem > 0.0042) left++; orig += s.len > 0.0042 ? 1 : 0;
    }
    n = n || 1;
    return { rente: rente / n, foam: foamCov / n, irr: irr / n, left: left / n, n: S.length };
  }

  setFoamTint(t) { this.foamTint.value.set(t[0], t[1], t[2]); }
  setLights(l1, l2) { for (const m of [this.hairMat, this.scalpMat, this.browMat]) { m.uniforms.uL1.value.copy(l1); m.uniforms.uL2.value.copy(l2); } }
  update(dt) {
    if (this.hairMat.uniforms.uGrow.value < 1) { const g = this.hairMat.uniforms.uGrow; g.value = Math.min(1, g.value + dt * 1.7); return true; }
    return false;
  }
  anyFoam() { const b = this.maskB; for (let i = 0; i < b.length; i += 4) if (b[i] > 8) return true; return false; }
}

function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
// posição na superfície em (x,y) frontal (aprox. para sobrancelhas)
function surf0(x, y) {
  const s = sec(y); const t = clamp(x / s.W, -0.999, 0.999), z = s.f * Math.pow(1 - Math.pow(Math.abs(t), s.p), 1 / s.p);
  const u = 0.5, o = [0, 0, 0]; // calcula h para relevo usando featH
  const front = Math.sqrt(Math.max(0, 1 - t * t));
  return [x, y, z + featH(x, y, front) * 0.9];
}
export { surf, PHI, YV };
