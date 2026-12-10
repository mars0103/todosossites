/* process.mjs <id>: GLB cru do Sketchfab -> GLB otimizado (metros, +Z frente, origem no chão/centro do entre-eixos,
   4 rodas separadas wheel_fl|fr|rl|rr com pivô no cubo, materiais por papel, merge por material, decimação por orçamento). */
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import fs from 'fs';
import CONF from './conf.mjs';

const id = process.argv[2]; const C = CONF[id]; if (!C) throw new Error('sem config ' + id);
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(`/d/sites/byd/models/raw/${id}.glb`.replace('/d/', 'D:/'));
const root = doc.getRoot();

/* ---------- A: bake transforms ---------- */
const parts = [];
function inv3t(m) { // inverse transpose da 3x3 (column-major 4x4)
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g, D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g), G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const det = a * A + b * B + c * Cc; const k = 1 / det;
  return [A * k, B * k, Cc * k, D * k, E * k, F * k, G * k, H * k, I * k]; // já transposta da inversa => normal matrix
}
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const M = node.getWorldMatrix(), NM = inv3t(M), flip = (M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5])) < 0;
  for (const prim of mesh.listPrimitives()) {
    const pa = prim.getAttribute('POSITION'); if (!pa) continue; const n = pa.getCount();
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = prim.getAttribute('TEXCOORD_0') ? new Float32Array(n * 2) : null;
    const na = prim.getAttribute('NORMAL'), ua = prim.getAttribute('TEXCOORD_0'); const v = [0, 0, 0];
    for (let k = 0; k < n; k++) {
      pa.getElement(k, v); const x = v[0], y = v[1], z = v[2];
      P[k * 3] = M[0] * x + M[4] * y + M[8] * z + M[12]; P[k * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; P[k * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      if (na) { na.getElement(k, v); const nx = NM[0] * v[0] + NM[3] * v[1] + NM[6] * v[2], ny = NM[1] * v[0] + NM[4] * v[1] + NM[7] * v[2], nz = NM[2] * v[0] + NM[5] * v[1] + NM[8] * v[2]; const l = Math.hypot(nx, ny, nz) || 1; N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l; } else N[k * 3 + 1] = 1;
      if (ua) { ua.getElement(k, v); UV[k * 2] = v[0]; UV[k * 2 + 1] = v[1]; }
    }
    const ia = prim.getIndices(); const cnt = ia ? ia.getCount() : n; const I = new Uint32Array(cnt);
    for (let k = 0; k < cnt; k++) I[k] = ia ? ia.getScalar(k) : k;
    if (flip) for (let k = 0; k < cnt; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; }
    parts.push({ name: node.getName(), mat: prim.getMaterial(), matName: prim.getMaterial() ? prim.getMaterial().getName() : 'none', P, N, UV, I });
  }
}
const S0 = C.unit ?? 100;
parts.forEach(p => { for (let k = 0; k < p.P.length; k++) p.P[k] *= S0; });
const tri0 = parts.reduce((a, p) => a + p.I.length / 3, 0);

/* ---------- B: geometria util ---------- */
const bboxOf = (p, idx) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; const P = p.P; const use = idx || null; const n = P.length / 3; for (let k = 0; k < n; k++) { for (let a = 0; a < 3; a++) { const v = P[k * 3 + a]; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; } } return b; };
function sub(p, triIdx) { // nova parte só com os triângulos selecionados (índice de triângulo)
  const map = new Map(), P = [], N = [], UV = [], I = [];
  for (const t of triIdx) for (let c = 0; c < 3; c++) { const o = p.I[t * 3 + c]; let q = map.get(o); if (q === undefined) { q = P.length / 3; map.set(o, q); P.push(p.P[o * 3], p.P[o * 3 + 1], p.P[o * 3 + 2]); N.push(p.N[o * 3], p.N[o * 3 + 1], p.N[o * 3 + 2]); if (p.UV) UV.push(p.UV[o * 2], p.UV[o * 2 + 1]); } I.push(q); }
  return { name: p.name, mat: p.mat, matName: p.matName, P: new Float32Array(P), N: new Float32Array(N), UV: p.UV ? new Float32Array(UV) : null, I: new Uint32Array(I) };
}
function components(p) { // componentes conectados por posição soldada
  const n = p.P.length / 3, key = new Map(), rep = new Int32Array(n);
  for (let k = 0; k < n; k++) { const s = Math.round(p.P[k * 3] * 2e3) + ',' + Math.round(p.P[k * 3 + 1] * 2e3) + ',' + Math.round(p.P[k * 3 + 2] * 2e3); const r = key.get(s); if (r === undefined) { key.set(s, k); rep[k] = k; } else rep[k] = r; }
  const par = new Int32Array(n); for (let k = 0; k < n; k++) par[k] = k;
  const find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const un = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  const nt = p.I.length / 3; for (let t = 0; t < nt; t++) { un(rep[p.I[t * 3]], rep[p.I[t * 3 + 1]]); un(rep[p.I[t * 3]], rep[p.I[t * 3 + 2]]); }
  const groups = new Map(); for (let t = 0; t < nt; t++) { const r = find(rep[p.I[t * 3]]); let g = groups.get(r); if (!g) groups.set(r, g = []); g.push(t); }
  return [...groups.values()];
}
const triBox = (p, tris) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of tris) for (let c = 0; c < 3; c++) { const o = p.I[t * 3 + c]; for (let a = 0; a < 3; a++) { const v = p.P[o * 3 + a]; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; } } return b; };

/* ---------- C: pneus -> centros das rodas ---------- */
const re = r => new RegExp(r, 'i');
let tireParts = parts.filter(p => re(C.tire).test(p.matName)); const rest0 = parts.filter(p => !tireParts.includes(p));
const tireTris = []; // {part, tris}
for (const p of tireParts) { // 4 pneus por quadrante pelo centroide, usando o centro do bbox de todos os pneus
  const b = bboxOf(p); const cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2; const q = [[], [], [], []];
  const nt = p.I.length / 3; for (let t = 0; t < nt; t++) { let x = 0, z = 0; for (let c = 0; c < 3; c++) { x += p.P[p.I[t * 3 + c] * 3]; z += p.P[p.I[t * 3 + c] * 3 + 2]; } x /= 3; z /= 3; q[(z > cz ? 0 : 2) + (x > cx ? 0 : 1)].push(t); }
  q.forEach((tris, i) => tireTris.push({ part: p, tris, quad: i }));
}
const W = { fl: null, fr: null, rl: null, rr: null }; const qn = ['fl', 'fr', 'rl', 'rr'];
for (const tt of tireTris) { const b = triBox(tt.part, tt.tris); const key = qn[tt.quad]; W[key] = { c: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], r: (b[4] - b[1]) / 2, w: b[3] - b[0], tire: tt, b }; }
// escala para o comprimento real
let allb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of parts) { const b = bboxOf(p); for (let a = 0; a < 3; a++) { allb[a] = Math.min(allb[a], b[a]); allb[a + 3] = Math.max(allb[a + 3], b[a + 3]); } }
const lenRaw = allb[5] - allb[2]; const k = C.length / lenRaw;
const wbRaw = (W.fl.c[2] + W.fr.c[2]) / 2 - (W.rl.c[2] + W.rr.c[2]) / 2;
console.log(id, 'tris', Math.round(tri0), 'len raw', lenRaw.toFixed(3), 'scale', k.toFixed(4), 'wheelbase', (wbRaw * k).toFixed(3), 'tire r', (W.fl.r * k).toFixed(3), 'w', (W.fl.w * k).toFixed(3));
const zmid = ((W.fl.c[2] + W.fr.c[2]) / 2 + (W.rl.c[2] + W.rr.c[2]) / 2) / 2, ymin = Math.min(...Object.values(W).map(w => w.c[1] - w.r)), xmid = (allb[0] + allb[3]) / 2;
const T = (p) => { for (let a = 0; a < p.P.length; a += 3) { p.P[a] = (p.P[a] - xmid) * k; p.P[a + 1] = (p.P[a + 1] - ymin) * k; p.P[a + 2] = (p.P[a + 2] - zmid) * k; } };
parts.forEach(T);
for (const w of Object.values(W)) { w.c = [(w.c[0] - xmid) * k, (w.c[1] - ymin) * k, (w.c[2] - zmid) * k]; w.r *= k; w.w *= k; w.b = null; }
// simetria x do cubo
const hubX = (Math.abs(W.fl.c[0]) + Math.abs(W.fr.c[0])) / 2; W.fl.c[0] = hubX; W.fr.c[0] = -hubX; const hubXr = (Math.abs(W.rl.c[0]) + Math.abs(W.rr.c[0])) / 2; W.rl.c[0] = hubXr; W.rr.c[0] = -hubXr;

/* ---------- D: partes das rodas (dentro do cilindro) ---------- */
const wheelBuckets = { fl: [], fr: [], rl: [], rr: [] }, bodyParts = [];
for (const tt of tireTris) { const key = qn[tt.quad]; wheelBuckets[key].push({ p: sub(tt.part, tt.tris), role: 'tire' }); }
for (const p of rest0) {
  if (C.noWheel && re(C.noWheel).test(p.matName)) { bodyParts.push({ p }); continue; }
  const comps = components(p); const taken = new Set();
  const bymat = { fl: [], fr: [], rl: [], rr: [] };
  for (const tris of comps) {
    const b = triBox(p, tris); let hit = null;
    for (const key of qn) { const w = W[key], cx = w.c[0], tol = (C.wheelXTol ?? .25);
      if (b[1] >= w.c[1] - w.r * 1.03 && b[4] <= w.c[1] + w.r * 1.03 && b[2] >= w.c[2] - w.r * 1.03 && b[5] <= w.c[2] + w.r * 1.03 && Math.abs((b[0] + b[3]) / 2 - cx) < tol && (b[3] - b[0]) < w.w * 1.5) { hit = key; break; } }
    if (hit) { bymat[hit].push(...tris); tris.forEach(t => taken.add(t)); }
  }
  for (const key of qn) if (bymat[key].length) wheelBuckets[key].push({ p: sub(p, bymat[key]), role: 'rimpart' });
  const remain = []; const nt = p.I.length / 3; for (let t = 0; t < nt; t++) if (!taken.has(t)) remain.push(t);
  if (remain.length) bodyParts.push({ p: remain.length === nt ? p : sub(p, remain) });
}
console.log('wheel parts tris', qn.map(q => wheelBuckets[q].reduce((a, x) => a + x.p.I.length / 3, 0)), 'body parts', bodyParts.length);

/* ---------- E: papéis dos materiais ---------- */
function roleOf(p) {
  const n = p.matName;
  if (C.paint && re(C.paint).test(n)) return 'paint';
  if (C.glass && re(C.glass).test(n)) return 'glass';
  if (C.light && re(C.light).test(n)) return 'light';
  if (C.head && re(C.head).test(n)) return 'head';
  if (C.tail && re(C.tail).test(n)) return 'tail';
  return null;
}
// luzes mistas: separa por z (frente x trás) e por posição
const outBody = [];
for (const { p } of bodyParts) {
  let r = roleOf(p);
  if (r === 'light') { const nt = p.I.length / 3; const F = [], B = []; for (let t = 0; t < nt; t++) { let z = 0; for (let c = 0; c < 3; c++) z += p.P[p.I[t * 3 + c] * 3 + 2]; (z / 3 > 0 ? F : B).push(t); } if (F.length) outBody.push({ p: sub(p, F), role: 'head' }); if (B.length) outBody.push({ p: sub(p, B), role: 'tail' }); continue; }
  outBody.push({ p, role: r });
}
// remoções por material (muito interno/invisível)
const dropRe = C.drop ? re(C.drop) : null;
const keepBody = outBody.filter(x => !(dropRe && dropRe.test(x.p.matName)));

/* ---------- F: decimação por orçamento ---------- */
const intRe = C.interior ? re(C.interior) : null;
function weldSimplify(p, targetTris, errOv) {
  const nt = p.I.length / 3; if (targetTris >= nt || nt < 120) return p;
  const n = p.P.length / 3, key = new Map(), rep = new Uint32Array(n); let m = 0; const uniq = [];
  for (let i = 0; i < n; i++) { const s = Math.round(p.P[i * 3] * 5e3) + ',' + Math.round(p.P[i * 3 + 1] * 5e3) + ',' + Math.round(p.P[i * 3 + 2] * 5e3) + ',' + Math.round(p.N[i * 3] * 20) + ',' + Math.round(p.N[i * 3 + 1] * 20) + ',' + Math.round(p.N[i * 3 + 2] * 20) + (p.UV ? ',' + Math.round(p.UV[i * 2] * 200) + ',' + Math.round(p.UV[i * 2 + 1] * 200) : ''); let r = key.get(s); if (r === undefined) { r = m++; key.set(s, r); uniq.push(i); } rep[i] = r; }
  const P = new Float32Array(m * 3), N = new Float32Array(m * 3), UV = p.UV ? new Float32Array(m * 2) : null;
  uniq.forEach((o, i) => { P.set(p.P.subarray(o * 3, o * 3 + 3), i * 3); N.set(p.N.subarray(o * 3, o * 3 + 3), i * 3); if (UV) UV.set(p.UV.subarray(o * 2, o * 2 + 2), i * 2); });
  const idx = new Uint32Array(p.I.length); for (let i = 0; i < idx.length; i++) idx[i] = rep[p.I[i]];
  const [ni] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, N, 3, [.7, .7, .7], null, Math.max(3, Math.floor(targetTris) * 3), errOv ?? C.err ?? .02, []);
  // compacta
  const map2 = new Map(), P2 = [], N2 = [], U2 = [], I2 = new Uint32Array(ni.length);
  for (let i = 0; i < ni.length; i++) { const o = ni[i]; let q = map2.get(o); if (q === undefined) { q = P2.length / 3; map2.set(o, q); P2.push(P[o * 3], P[o * 3 + 1], P[o * 3 + 2]); N2.push(N[o * 3], N[o * 3 + 1], N[o * 3 + 2]); if (UV) U2.push(UV[o * 2], UV[o * 2 + 1]); } I2[i] = q; }
  return { ...p, P: new Float32Array(P2), N: new Float32Array(N2), UV: UV ? new Float32Array(U2) : null, I: I2 };
}
const triOf = x => x.p.I.length / 3;
const wheelBudgetEach = C.wheelTris ?? 3000;
// pesos: interior vale menos
const weight = x => (intRe && intRe.test(x.p.matName) ? (C.intK ?? .22) : 1);
const fixedTotal = qn.length * wheelBudgetEach;
const bodyTarget = C.budget - fixedTotal;
let lo = 0, hi = 1;
const sizeAt = s => keepBody.reduce((a, x) => { const t = triOf(x); return a + (t < 250 ? t : Math.max(Math.min(t, 80), Math.min(t, t * s * weight(x)))); }, 0);
for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (sizeAt(mid) > bodyTarget) hi = mid; else lo = mid; }
const s = lo; console.log('body scale', s.toFixed(3));
let simBody = keepBody, sCur = s;
for (let it = 0; it < 4; it++) {
  simBody = keepBody.map(x => { const t = triOf(x); if (t < 250) return x; const tg = Math.max(Math.min(t, 80), Math.min(t, t * sCur * weight(x))); return { ...x, p: weldSimplify(x.p, tg) }; });
  const got = simBody.reduce((a, x) => a + triOf(x), 0); console.log('iter', it, 'body tris', got, 'alvo', bodyTarget);
  if (got <= bodyTarget * 1.03) break; sCur *= Math.max(.3, (bodyTarget / got) * .92);
}
// rodas: reduz pneu e partes proporcionalmente
const simWheel = {}; for (const key of qn) {
  const list = wheelBuckets[key]; const tireTot = list.filter(x => x.role === 'tire').reduce((a, x) => a + triOf(x), 0), rimTot = list.filter(x => x.role !== 'tire').reduce((a, x) => a + triOf(x), 0);
  const tireT = Math.min(tireTot, C.tireTris ?? 1600), rimT = Math.max(600, wheelBudgetEach - tireT);
  simWheel[key] = list.map(x => x.role === 'tire' ? { ...x, p: weldSimplify(x.p, triOf(x) * tireT / tireTot, .3) } : { ...x, p: triOf(x) > 200 ? weldSimplify(x.p, triOf(x) * Math.min(1, rimT / rimTot), .1) : x.p });
  console.log('wheel', key, tireTot + rimTot, '->', simWheel[key].reduce((a, x) => a + triOf(x), 0), list.map(x => x.role + ':' + triOf(x)).join(' '));
}
const triOut = simBody.reduce((a, x) => a + triOf(x), 0) + qn.reduce((a, q) => a + simWheel[q].reduce((b, x) => b + triOf(x), 0), 0);
console.log('tris out', Math.round(triOut));

/* ---------- G: monta o GLB de saída ---------- */
const out = new Document(); const buf = out.createBuffer(); const oroot = out.getRoot();
const scene = out.createScene('scene'); const matCache = new Map(); const texMap = new Map();
function mapTex(t) { if (!t) return null; let r = texMap.get(t); if (!r) { r = out.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType()); texMap.set(t, r); } return r; }
function getMat(role, srcMat, name) {
  const key = role ? role : 'm:' + (srcMat ? srcMat.getName() : 'none') + (name || ''); let m = matCache.get(key); if (m) return m;
  m = out.createMaterial(role || 'mat_' + (srcMat ? srcMat.getName().replace(/[^A-Za-z0-9_]/g, '_').slice(-28) : 'none'));
  if (srcMat) {
    m.setBaseColorFactor(srcMat.getBaseColorFactor()).setMetallicFactor(Math.min(srcMat.getMetallicFactor(), C.maxMetal ?? .9)).setRoughnessFactor(srcMat.getRoughnessFactor()).setEmissiveFactor(srcMat.getEmissiveFactor()).setAlphaMode(srcMat.getAlphaMode()).setDoubleSided(srcMat.getDoubleSided());
    if (srcMat.getAlphaMode() === 'MASK') m.setAlphaCutoff(srcMat.getAlphaCutoff());
    m.setBaseColorTexture(mapTex(srcMat.getBaseColorTexture())); m.setNormalTexture(mapTex(srcMat.getNormalTexture())); m.setMetallicRoughnessTexture(mapTex(srcMat.getMetallicRoughnessTexture())); m.setEmissiveTexture(mapTex(srcMat.getEmissiveTexture()));
  }
  if (role === 'paint') { m.setBaseColorFactor([.5, .5, .5, 1]).setMetallicFactor(.7).setRoughnessFactor(.3).setBaseColorTexture(null).setMetallicRoughnessTexture(null).setNormalTexture(null); }
  if (role === 'glass') { m.setBaseColorFactor([.02, .03, .04, .35]).setMetallicFactor(0).setRoughnessFactor(.04).setAlphaMode('BLEND').setDoubleSided(false).setBaseColorTexture(null); }
  if (role === 'head') { m.setBaseColorFactor([.92, .94, .98, 1]).setMetallicFactor(.3).setRoughnessFactor(.15).setEmissiveFactor([0, 0, 0]).setBaseColorTexture(null).setEmissiveTexture(null); }
  if (role === 'tail') { m.setBaseColorFactor([.45, .02, .03, 1]).setMetallicFactor(.2).setRoughnessFactor(.2).setEmissiveFactor([0, 0, 0]).setBaseColorTexture(null).setEmissiveTexture(null); }
  if (role === 'rim') { m.setBaseColorFactor([.5, .52, .56, 1]).setMetallicFactor(.75).setRoughnessFactor(.4).setBaseColorTexture(null).setMetallicRoughnessTexture(null).setNormalTexture(null).setEmissiveFactor([0, 0, 0]).setEmissiveTexture(null); }
  if (role === 'tire') { m.setBaseColorFactor([.025, .025, .027, 1]).setMetallicFactor(0).setRoughnessFactor(.85).setBaseColorTexture(null).setMetallicRoughnessTexture(null); }
  matCache.set(key, m); return m;
}
function emit(list, node, shift) { // agrupa por material de saída e concatena
  const groups = new Map();
  for (const { p, role } of list) { const m = getMat(role, p.mat); let g = groups.get(m); if (!g) groups.set(m, g = []); g.push(p); }
  for (const [m, ps] of groups) {
    const nv = ps.reduce((a, p) => a + p.P.length / 3, 0), ni = ps.reduce((a, p) => a + p.I.length, 0);
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), I = new Uint32Array(ni); let vo = 0, io2 = 0;
    for (const p of ps) { const n = p.P.length / 3; for (let k = 0; k < n; k++) { P[(vo + k) * 3] = p.P[k * 3] - shift[0]; P[(vo + k) * 3 + 1] = p.P[k * 3 + 1] - shift[1]; P[(vo + k) * 3 + 2] = p.P[k * 3 + 2] - shift[2]; } N.set(p.N, vo * 3); if (p.UV) UV.set(p.UV, vo * 2); for (let k = 0; k < p.I.length; k++) I[io2 + k] = p.I[k] + vo; vo += n; io2 += p.I.length; }
    const prim = out.createPrimitive().setMaterial(m).setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(P).setBuffer(buf)).setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(N).setBuffer(buf)).setAttribute('TEXCOORD_0', out.createAccessor().setType('VEC2').setArray(UV).setBuffer(buf)).setIndices(out.createAccessor().setType('SCALAR').setArray(I).setBuffer(buf));
    node.addChild(out.createNode(m.getName()).setMesh(out.createMesh(m.getName()).addPrimitive(prim)));
  }
}
const bodyNode = out.createNode('body'); scene.addChild(bodyNode); emit(simBody, bodyNode, [0, 0, 0]);
const wheelsMeta = {};
for (const key of qn) {
  const w = W[key]; const wn = out.createNode('wheel_' + key).setTranslation(w.c); scene.addChild(wn);
  const list = simWheel[key].map(x => ({ p: x.p, role: x.role === 'tire' ? 'tire' : (C.rimKeep && re(C.rimKeep).test(x.p.matName) ? null : 'rim') }));
  emit(list, wn, w.c); wheelsMeta[key] = { hub: w.c.map(v => +v.toFixed(4)), r: +w.r.toFixed(4), w: +w.w.toFixed(4) };
}
// limpeza e escrita
fs.mkdirSync('D:/sites/byd/models/raw', { recursive: true });
const dst = `D:/sites/byd/models/${id}.glb`;
await io.write(dst, out);
const dims = { L: C.length, W: +((allb[3] - allb[0]) * k).toFixed(3), H: +((allb[4] - allb[1]) * k).toFixed(3), wb: +(wbRaw * k).toFixed(3), track: +(hubX * 2).toFixed(3), wr: +W.fl.r.toFixed(4) };
dims.rearZ = +((allb[2] - zmid) * k).toFixed(4); dims.frontZ = +((allb[5] - zmid) * k).toFixed(4);
const meta = { file: id + '.glb', dims, wheels: wheelsMeta, tris: Math.round(triOut), hasInterior: !!C.hasInterior };
fs.writeFileSync(`D:/sites/byd/_work/meta-${id}.json`, JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta), (fs.statSync(dst).size / 1e6).toFixed(1) + 'MB');
