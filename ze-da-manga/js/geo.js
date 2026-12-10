// Geometrias orgânicas: manga inteira, tirinhas de cada bochecha, caroço, pote.
import * as THREE from 'three';

export const MG = { H: 2.5, RZ: 0.9, RX: 0.8, XP: 0.26 };
// perfil medido no modelo GLB: meia-largura em x e z por altura normalizada t (0 ponta, 1 haste)
let RXA = null, RZA = null;
const lerp = (A, t) => { const f = Math.min(1, Math.max(0, t)) * (A.length - 1), i = Math.min(A.length - 2, Math.floor(f)); return A[i] + (A[i + 1] - A[i]) * (f - i); };
export function setProfile(rx, rz, H) { RXA = rx; RZA = rz; MG.H = H; MG.RX = Math.max(...rx); MG.RZ = Math.max(...rz); }
export const rxAt = t => RXA ? lerp(RXA, t) : MG.RX * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.2))), 0.56);
export const rzAt = t => RZA ? lerp(RZA, t) : MG.RZ * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.2))), 0.56);
export const prof = t => rzAt(t) / MG.RZ;
export const yOf = t => (t - 0.5) * MG.H;
export const tOfY = y => y / MG.H + 0.5;

// laje central (lente) com o perfil do modelo, achatada em x
export function mangoGeometry(J = 48, K = 40, rxScale = 1) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= J; j++) {
    const t = j / J, y = yOf(t);
    for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2; pos.push(Math.cos(a) * rxAt(t) * rxScale, y, Math.sin(a) * rzAt(t)); uv.push(k / K, t); }
  }
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

const outerX = (t, z) => { const rz = rzAt(t); if (rz < 1e-4) return 0; const q = z / rz; return rxAt(t) * Math.sqrt(Math.max(0, 1 - q * q)); };

// meia-largura em z onde a superfície externa encontra o plano do caroço
const zMax = t => { const rx = rxAt(t); if (rx < 1e-4) return 0; const q = MG.XP / rx; return q >= 1 ? 0 : rzAt(t) * Math.sqrt(1 - q * q); };

// tirinha da bochecha: z entre z0 e z1, lado s (+1 ou -1). Pivô no centro da caixa envolvente.
export function stripGeometry(z0, z1, s = 1, J = 28, NZ = 6) {
  const positions = [], uvs = [], index = [], colors = [], suv = [];
  const clampZ = (t, z) => { const m = zMax(t); return Math.max(-m, Math.min(m, z)); };
  // faixa de t onde a tirinha tem largura
  let tA = 1, tB = 0;
  for (let i = 0; i <= 400; i++) { const t = i / 400; if (clampZ(t, z1) - clampZ(t, z0) > 0.01) { tA = Math.min(tA, t); tB = Math.max(tB, t); } }
  const rows = []; for (let j = 0; j <= J; j++) { const u = j / J; rows.push(tA + (tB - tA) * (0.5 - 0.5 * Math.cos(Math.PI * u))); }
  const ring = t => {
    const lo = clampZ(t, z0), hi = clampZ(t, z1), out = [];
    for (let i = 0; i <= NZ; i++) { const z = lo + (hi - lo) * (i / NZ); out.push([Math.max(MG.XP, outerX(t, z)) * s, t, z]); }
    return { out, lo, hi };
  };
  const addGrid = (cols, fn, shade = 1, xf = i => i / cols) => {
    const base = positions.length / 3;
    for (let j = 0; j <= J; j++) for (let i = 0; i <= cols; i++) { const [x, t, z] = fn(j, i); positions.push(x, yOf(t), z); uvs.push(z * 0.6 + 0.3, t); suv.push(xf(i), j / J); const e = 0.82 + 0.18 * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - tA) / Math.max(1e-3, tB - tA)))) * 3); colors.push(shade * e, shade * e, shade * e); }
    for (let j = 0; j < J; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + cols + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const rr = rows.map(ring);
  addGrid(NZ, (j, i) => rr[j].out[i]);                                        // face externa curva
  addGrid(1, (j, i) => i ? [MG.XP * s, rows[j], rr[j].hi] : rr[j].out[NZ], 0.78, () => 1);   // lateral z1
  addGrid(1, (j, i) => i ? [MG.XP * s, rows[j], rr[j].lo] : rr[j].out[0], 0.78, () => 0);    // lateral z0
  addGrid(1, (j, i) => [MG.XP * s, rows[j], i ? rr[j].lo : rr[j].hi], 0.7, () => 0.5);        // face interna
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('suv', new THREE.Float32BufferAttribute(suv, 2));
  g.setIndex(index); g.computeVertexNormals();
  g.computeBoundingBox();
  const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
  g.translate(-c.x, -c.y, -c.z); g.computeBoundingBox();
  g.userData.center = c; g.userData.length = g.boundingBox.max.y - g.boundingBox.min.y;
  g.userData.outerCols = NZ; g.userData.rows = J + 1;
  return g;
}

// perfil do pote: raio em função de y (y de -h/2 a h/2)
export const potRadius = (size, y) => size.rBase + (size.rTopo - size.rBase) * ((y + size.altura / 2) / size.altura);

export function potShellGeometry(size, inset = 0) {
  const h = size.altura, pts = [];
  pts.push(new THREE.Vector2(0.001, -h / 2));
  pts.push(new THREE.Vector2(size.rBase - 0.16 - inset, -h / 2));
  for (let i = 1; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pts.push(new THREE.Vector2(size.rBase - 0.16 + Math.sin(a) * 0.16 - inset, -h / 2 + 0.16 - Math.cos(a) * 0.16)); }
  for (let i = 1; i <= 8; i++) { const y = -h / 2 + 0.16 + (h - 0.16) * (i / 8); pts.push(new THREE.Vector2(potRadius(size, y) - inset, y)); }
  return new THREE.LatheGeometry(pts, 72);
}

// calda: faixa entre y0 e y1 dentro do pote
export function syrupGeometry(size, y0, y1, cap) {
  const inset = 0.05, pts = [], N = 4;
  const rIn = y => { const d = Math.max(0, 0.16 - (y + size.altura / 2)); return Math.max(0.05, potRadius(size, y) - inset - d * 0.9); };
  if (y0 <= -size.altura / 2 + 0.001) pts.push(new THREE.Vector2(0.001, y0 + 0.002));
  for (let i = 0; i <= N; i++) { const y = y0 + (y1 - y0) * (i / N); pts.push(new THREE.Vector2(rIn(y), y)); }
  if (cap) pts.push(new THREE.Vector2(0.001, y1));
  return new THREE.LatheGeometry(pts, 56);
}

export function seededRandom(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
