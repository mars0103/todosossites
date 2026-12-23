// Airbus A320neo em código, com a pintura (livery) atual da Azul conforme fotos de referência:
// fuselagem branca, barriga azul marinho com filete verde e amarelo, motores e cauda azul marinho,
// mosaico do Brasil na cauda, logotipo Azul ao lado do nariz, sharklets azul marinho.
// Unidades: metros. Nariz em +X, topo em +Y, estibordo (lado direito) em +Z.
import * as THREE from 'three';

export const NAVY = '#041e42';
const BELLY = '#0a2b5e';
const X0 = -18.9, X1 = 18.9, R = 2.07;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- perfil da fuselagem ----------
export function fuseR(x) {
  if (x >= 13.3) { const s = (X1 - x) / 5.6; return R * Math.sqrt(Math.max(0, 1 - Math.pow(1 - s, 2.3))); }
  if (x <= -8.5) { const t = (-8.5 - x) / 10.4; return 0.28 + (R - 0.28) * Math.pow(Math.max(0, 1 - Math.pow(t, 1.6)), 0.9); }
  return R;
}
export function fuseC(x) {
  if (x >= 13.3) { const s = (X1 - x) / 5.6; return -0.5 * Math.pow(1 - s, 2.2); }
  if (x <= -8.5) { const t = (-8.5 - x) / 10.4; return 1.5 * t * t; }
  return 0;
}
export function fusePoint(x, th, off = 0) {
  const r = fuseR(x) + off;
  return new THREE.Vector3(x, fuseC(x) + r * Math.cos(th), r * Math.sin(th));
}

function revolve(rings, seg, ux0, ux1) {
  const n = rings.length, W = seg + 1, pos = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) {
    const { x, r, c } = rings[i];
    for (let j = 0; j <= seg; j++) {
      const th = j / seg * Math.PI * 2;
      pos.push(x, c + r * Math.cos(th), r * Math.sin(th));
      uv.push((x - ux0) / (ux1 - ux0), 1 - j / seg);
    }
  }
  const asc = rings[n - 1].x > rings[0].x;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    if (asc) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const a = i * W, b = a + seg;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return g;
}

function fuselageGeometry() {
  const rings = [];
  for (let k = 0; k <= 44; k++) { const x = -18.95 + (k / 44) * 10.45; rings.push({ x, r: k === 0 ? 0 : fuseR(x), c: fuseC(x) }); }
  rings.push({ x: 0, r: R, c: 0 });
  rings.push({ x: 8, r: R, c: 0 });
  rings.push({ x: 13.3, r: R, c: 0 });
  const N = 60;
  for (let k = 1; k <= N; k++) {
    const s = 1 - Math.sin(k / N * Math.PI / 2);
    const x = X1 - 5.6 * s;
    rings.push({ x: Math.min(x, X1), r: s <= 0 ? 0 : fuseR(x), c: fuseC(x) });
  }
  rings.sort((a, b) => a.x - b.x);
  // remove duplicates
  const out = [rings[0]];
  for (const r of rings) if (r.x - out[out.length - 1].x > 1e-4) out.push(r);
  return revolve(out, 96, X0, X1);
}

// ---------- imagens (logotipo vetorial oficial, arquivo local) ----------
const imgCache = {};
export const ASSET = new URL('../assets/', import.meta.url).href;
export function loadImg(src) {
  if (imgCache[src]) return imgCache[src];
  imgCache[src] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  return imgCache[src];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// contorno do cinto azul: ângulo (graus, 0 = topo) ao longo de x
const BELT = [[18.9, 96], [17.4, 100], [15.2, 108], [12.5, 117], [9, 124], [4, 127], [-2, 127], [-7, 123], [-11, 113], [-15, 98], [-18.95, 86]];
function beltDeg(x) {
  for (let i = 0; i < BELT.length - 1; i++) {
    const a = BELT[i], b = BELT[i + 1];
    if (x <= a[0] && x >= b[0]) { const t = (a[0] - x) / (a[0] - b[0]); const s = t * t * (3 - 2 * t); return lerp(a[1], b[1], s * 0.6 + t * 0.4); }
  }
  return 100;
}

export async function makeLiveryTexture(reg = 'PR-YAZ') {
  const W = 5120, H = 1536;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const sx = W / (X1 - X0), sy = H / (2 * Math.PI) * (1 / R);
  const [word, mosaic] = await Promise.all([loadImg(ASSET + 'azul-word.svg'), loadImg(ASSET + 'azul-mosaic.svg')]);
  // base branca com leve degradê
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e9edf3'); g.addColorStop(0.25, '#f3f5f9'); g.addColorStop(0.5, '#f3f5f9'); g.addColorStop(0.75, '#f3f5f9'); g.addColorStop(1, '#e9edf3');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const px = x => (x - X0) * sx, py = deg => deg / 360 * H;
  // barriga azul marinho (ambos os lados) + filetes verde e amarelo
  const topA = [], topB = [];
  for (let x = X0; x <= X1 + 0.01; x += 0.1) { const d = beltDeg(Math.min(x, X1)); topA.push([px(x), py(d)]); topB.push([px(x), py(360 - d)]); }
  ctx.fillStyle = BELLY; ctx.beginPath(); topA.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
  for (let i = topB.length - 1; i >= 0; i--) ctx.lineTo(...topB[i]); ctx.closePath(); ctx.fill();
  const stripe = (arr, dy, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); arr.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] + dy) : ctx.moveTo(p[0], p[1] + dy)); ctx.stroke(); };
  stripe(topA, -10, '#1fa24a', 9); stripe(topA, -22, '#f9d805', 8);
  stripe(topB, 10, '#1fa24a', 9); stripe(topB, 22, '#f9d805', 8);

  const side = flip => {
    ctx.save();
    if (flip) ctx.setTransform(-sx / 100, 0, 0, -sy / 100, W, 3 * H / 4); else ctx.setTransform(sx / 100, 0, 0, sy / 100, 0, H / 4);
    const lx = x => (flip ? (X1 - x) : (x - X0)) * 100; // cm
    const ly = h => -h * 100;
    // logotipo Azul
    ctx.drawImage(word, lx(9.6) - (flip ? 0 : 0) - (flip ? 0 : 560), ly(1.75), 560, 229);
    // mosaico do Brasil no nariz
    ctx.drawImage(mosaic, lx(15.3) - (flip ? 0 : 60), ly(0.1), 64, 63);
    // Brasil + bandeira
    ctx.fillStyle = '#5a667a'; ctx.font = '600 34px Figtree, sans-serif'; ctx.textBaseline = 'middle';
    const tx = lx(2.6) - (flip ? 0 : 150);
    ctx.fillText('Brasil', tx, ly(1.18));
    const fx = tx + 92, fy = ly(1.18) - 15;
    ctx.fillStyle = '#1b9a48'; ctx.fillRect(fx, fy, 44, 30);
    ctx.fillStyle = '#f9d805'; ctx.beginPath(); ctx.moveTo(fx + 22, fy + 3); ctx.lineTo(fx + 40, fy + 15); ctx.lineTo(fx + 22, fy + 27); ctx.lineTo(fx + 4, fy + 15); ctx.fill();
    ctx.fillStyle = '#17327a'; ctx.beginPath(); ctx.arc(fx + 22, fy + 15, 7, 0, 7); ctx.fill();
    // portas
    ctx.strokeStyle = 'rgba(40,55,80,.55)'; ctx.lineWidth = 2.5;
    for (const [x, w, h0, h1] of [[13.0, 85, -0.75, 1.25], [-9.9, 80, -0.7, 1.2], [1.1, 52, -0.15, 0.55], [0.4, 52, -0.15, 0.55]]) {
      const xx = lx(x) - (flip ? 0 : w);
      rr(ctx, xx - (flip ? w : 0) * 0, ly(h1), w, (h1 - h0) * 100, 14); ctx.stroke();
    }
    // janelas
    for (let x = 11.9; x > -10.9; x -= 0.533) {
      if ((x > 12.3 && x < 13.7) || (x < -9.2 && x > -10.8)) continue;
      const w = 26, h = 36, cx = lx(x), cy = ly(0.28);
      const gg = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
      gg.addColorStop(0, '#1d2a40'); gg.addColorStop(1, '#0b1220');
      ctx.fillStyle = gg; rr(ctx, cx - w / 2, cy - h / 2, w, h, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(120,135,160,.7)'; ctx.lineWidth = 2; rr(ctx, cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4, 14); ctx.stroke();
      ctx.fillStyle = 'rgba(150,185,230,.25)'; rr(ctx, cx - w / 2 + 4, cy - h / 2 + 4, 6, h - 12, 3); ctx.fill();
    }
    // matrícula e textos pequenos
    ctx.fillStyle = '#1a2233'; ctx.font = '700 24px Figtree, sans-serif'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(reg, lx(-6.2) - (flip ? 0 : 118), ly(-0.45));
    ctx.fillStyle = '#6b778c'; ctx.font = '500 15px Figtree, sans-serif';
    ctx.fillText('AIRBUS A320neo', lx(-3.0) - (flip ? 0 : 108), ly(-0.15));
    ctx.fillStyle = '#31405c'; ctx.font = '600 17px Figtree, sans-serif';
    ctx.fillText('Totalmente Azul', lx(14.6) - (flip ? 0 : 98), ly(-0.62));
    ctx.restore();
  };
  side(false); side(true);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.userData.canvas = cv;
  return tex;
}

// ---------- asa em loft ----------
function loft(secs, tcs, seg = 22) {
  const pos = [], uv = [], idx = [];
  const ring = [];
  for (let k = 0; k <= seg; k++) ring.push((1 - Math.cos(k / seg * Math.PI)) / 2);
  const yt = u => 5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
  const per = seg * 2;
  secs.forEach((s, i) => {
    const ch = s.xle - s.xte;
    for (let k = 0; k < per; k++) {
      const up = k <= seg, u = up ? ring[k] : ring[per - k];
      const t = yt(u) * s.tc * ch / 1.0 * 1.0;
      const y = s.y + (up ? t : -t);
      pos.push(s.xle - u * ch, y, s.z);
      uv.push(u, i / (secs.length - 1));
    }
  });
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < per; k++) {
    const a = i * per + k, b = i * per + (k + 1) % per, c = a + per, d = b + per;
    idx.push(a, c, b, b, c, d);
  }
  // tampa da ponta
  const base = pos.length / 3;
  const last = (secs.length - 1) * per;
  const s = secs[secs.length - 1]; const ch = s.xle - s.xte;
  pos.push(s.xle - ch * 0.5, s.y, s.z); uv.push(0.5, 1);
  for (let k = 0; k < per; k++) idx.push(last + k, last + (k + 1) % per, base);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function wingTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
  const c = cv.getContext('2d');
  c.fillStyle = '#e4e9f1'; c.fillRect(0, 0, 1024, 1024);
  c.strokeStyle = 'rgba(60,75,100,.38)'; c.lineWidth = 2.2;
  const L = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  // u = corda (LE=0), v = envergadura (raiz=0)
  L(700, 0, 700, 1024); L(500, 0, 500, 640); // charneira de flap / longarina
  for (const v of [90, 260, 380, 560, 700, 790]) L(500, v * 1, 760, v * 1);
  L(760, 640, 1000, 640); L(760, 0, 760, 1024);
  for (let v = 280; v < 940; v += 110) L(520, v, 700, v + 20);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- ambiente para reflexos ----------
export function makeEnv(renderer, top = '#4c8ff0', mid = '#bcd6f4', hor = '#ffe2b8', bottom = '#7d8da6') {
  const sc = new THREE.Scene();
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(0.42, mid); g.addColorStop(0.5, hor); g.addColorStop(0.54, bottom); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }));
  sc.add(sky);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5, 3.6) }));
  sun.position.set(-25, 20, 28); sc.add(sun);
  const fill = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 2.1) }));
  fill.position.set(30, 18, -10); sc.add(fill);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0.03); pm.dispose();
  return rt.texture;
}

// ---------- montagem ----------
export async function buildPlane({ reg = 'PR-YAZ', gear = true } = {}) {
  const root = new THREE.Group();
  const parts = { fans: [], strobes: [], nav: [], root };
  const liv = await makeLiveryTexture(reg);
  const wtex = wingTexture();

  const paint = new THREE.MeshPhysicalMaterial({ map: liv, roughness: 0.34, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.22 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#eef1f6', roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const wingMat = new THREE.MeshPhysicalMaterial({ map: wtex, roughness: 0.42, clearcoat: 0.4 });
  const navy = new THREE.MeshPhysicalMaterial({ color: BELLY, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.16 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0e131c', roughness: 0.25, metalness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: '#0a111c', roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 });
  const metal = new THREE.MeshStandardMaterial({ color: '#aab3c2', roughness: 0.35, metalness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.85 });

  // fuselagem
  const fuse = new THREE.Mesh(fuselageGeometry(), paint); fuse.name = 'fuselage'; root.add(fuse); parts.fuselage = fuse;

  // para-brisas
  const cockpit = new THREE.Group();
  const panel = (c) => { // c: 4 cantos [x, grau]
    const pos = [], idx = [], n = 5;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = i / n, v = j / n;
      const x = lerp(lerp(c[0][0], c[1][0], v), lerp(c[3][0], c[2][0], v), u);
      const d = lerp(lerp(c[0][1], c[1][1], v), lerp(c[3][1], c[2][1], v), u);
      const p = fusePoint(x, d * Math.PI / 180, 0.012); pos.push(p.x, p.y, p.z);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, cc = a + n + 1, dd = cc + 1; idx.push(a, cc, b, b, cc, dd); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const wsd = [
    [[16.95, 7], [16.2, 7], [15.95, 38], [16.55, 36]],      // para-brisa frontal
    [[15.9, 41], [15.3, 43], [15.2, 62], [15.8, 60]],       // janela lateral fixa
    [[15.05, 65], [14.35, 66], [14.3, 82], [14.95, 80]],    // janela de correr
  ];
  for (const c of wsd) {
    cockpit.add(new THREE.Mesh(panel(c), glass));
    cockpit.add(new THREE.Mesh(panel(c.map(([x, d]) => [x, 360 - d])), glass));
  }
  // mastro central do para-brisa
  root.add(cockpit);

  // empenagem vertical
  const finShape = new THREE.Shape();
  finShape.moveTo(-7.0, 1.6); finShape.lineTo(-8.8, 2.9); finShape.lineTo(-13.6, 10.1); finShape.lineTo(-16.2, 10.1);
  finShape.lineTo(-17.7, 2.6); finShape.lineTo(-16.6, 1.1); finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.17);
  root.add(new THREE.Mesh(finGeo, navy));
  // decal do mosaico
  {
    const [mosaic] = await Promise.all([loadImg(ASSET + 'azul-mosaic.svg')]);
    const cw = 1536, ch = 1152, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c = cv.getContext('2d');
    // retângulo = bbox da cauda: x de -18..-6.5, y de 1.2..10.2
    const bx0 = -18, bx1 = -6.5, by0 = 1.2, by1 = 10.2;
    const pxm = cw / (bx1 - bx0), pym = ch / (by1 - by0);
    const tx = x => (x - bx0) * pxm, ty = y => (by1 - y) * pym;
    const mw = 3.1, mh = mw * 139 / 142;
    const dw = mw * pxm, dh = dw * 139 / 142; c.drawImage(mosaic, tx(-13.6) - dw / 2, ty(5.2) - dh / 2, dw, dh);
    c.fillStyle = '#ffffff'; c.font = '700 56px Figtree, sans-serif'; c.textAlign = 'center'; c.fillText('YAZ', tx(-15.3), ty(9.3));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mk = flip => {
      const sh = finShape.getPoints(); const pos = [], uv = [], idx = [];
      const tri = THREE.ShapeUtils.triangulateShape(sh, []);
      sh.forEach(p => { pos.push(p.x, p.y, 0); uv.push(flip ? 1 - (p.x - bx0) / (bx1 - bx0) : (p.x - bx0) / (bx1 - bx0), (p.y - by0) / (by1 - by0)); });
      tri.forEach(t3 => flip ? idx.push(t3[0], t3[1], t3[2]) : idx.push(t3[0], t3[2], t3[1]));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    // flip=false: estibordo (+Z, visto com o nariz à direita): u cresce com x (cauda->nariz), correto
    const a = new THREE.Mesh(mk(false), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    a.position.z = 0.235; a.material = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const b = new THREE.Mesh(mk(true), a.material.clone()); b.position.z = -0.235; 
    root.add(a, b);
  }
  // topo da cauda: luz branca
  // estabilizadores horizontais
  for (const sd of [1, -1]) {
    const g = loft([
      { xle: -13.6, xte: -17.6, y: 0.7, z: 0.4, tc: 0.1 },
      { xle: -16.5, xte: -18.3, y: 1.15, z: 6.1, tc: 0.07 },
    ], 0, 14);
    const m = new THREE.Mesh(g, white); m.scale.z = sd; root.add(m);
  }

  // asas
  const wingSecs = [
    { xle: 3.4, xte: -3.1, y: -1.12, z: 1.6, tc: 0.14 },
    { xle: 1.1, xte: -3.5, y: -0.78, z: 6.0, tc: 0.12 },
    { xle: -4.6, xte: -6.2, y: 0.52, z: 16.9, tc: 0.1 },
  ];
  const wg = loft(wingSecs, 0, 22);
  for (const sd of [1, -1]) {
    const m = new THREE.Mesh(wg, wingMat); m.scale.z = sd; m.userData.keep = true; root.add(m);
    // sharklet
    const sh = new THREE.Shape(); sh.moveTo(-4.5, 0); sh.lineTo(-6.0, 2.05); sh.lineTo(-6.85, 2.05); sh.lineTo(-6.3, 0); sh.closePath();
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    sg.translate(0, 0, -0.035);
    const sm = new THREE.Mesh(sg, navy); sm.userData.keep = true;
    sm.position.set(0, 0.5, sd * 16.9); sm.rotation.x = sd * -0.2;
    root.add(sm);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.09), new THREE.MeshStandardMaterial({ color: '#f9d805', roughness: 0.5 }));
    tip.userData.keep = true; tip.position.set(-6.3, 2.5, sd * 17.35 + 0); tip.rotation.x = sd * -0.2; root.add(tip);
    // luz de navegação (vermelha à esquerda, verde à direita)
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: sd > 0 ? '#32ff6a' : '#ff3030' }));
    nav.position.set(-6.0, 2.55, sd * 17.4); root.add(nav); parts.nav.push(nav);
    // carenagens dos trilhos de flap
    const yw = z => z < 6 ? lerp(-1.12, -0.78, (z - 1.6) / 4.4) : lerp(-0.78, 0.52, (z - 6) / 10.9);
    const xt = z => z < 6 ? lerp(-3.1, -3.5, (z - 1.6) / 4.4) : lerp(-3.5, -6.2, (z - 6) / 10.9);
    for (const z of [4.2, 8.0, 11.6]) {
      const ff = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1.3, 4, 8), white);
      ff.userData.keep = true; ff.rotation.z = Math.PI / 2; ff.position.set(xt(z) - 0.15, yw(z) - 0.22, sd * z); root.add(ff);
    }
  }
  // carenagem da asa na barriga
  const fair = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18), navy);
  fair.scale.set(8.2, 0.95, 2.35); fair.position.set(0.0, -1.78, 0); root.add(fair);

  // motores
  const engTex = side => {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#071f4d'); g.addColorStop(0.25, '#0c3484'); g.addColorStop(0.5, '#071f4d'); g.addColorStop(0.75, '#0c3484'); g.addColorStop(1, '#071f4d');
    c.fillStyle = '#0a2a6a'; c.fillRect(0, 0, 2048, 1024);
    c.fillStyle = '#f9d805'; c.fillRect(1990, 0, 30, 1024); c.fillStyle = '#1fa24a'; c.fillRect(1952, 0, 30, 1024);
    c.fillStyle = '#ffffff'; c.font = '600 78px Figtree, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
    const cy = side > 0 ? 256 : 768;
    c.save(); c.translate(1230, cy); if (side < 0) c.rotate(Math.PI); c.scale(1, 1.9); c.fillText('voeazul.com.br', 0, 0); c.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  for (const sd of [1, -1]) {
    const eng = new THREE.Group();
    // x local: 0 na frente, negativo para trás. Revolve em torno do eixo x
    const prof = [[-4.7, 0.0], [-4.6, 0.18], [-4.2, 0.36], [-3.4, 0.6], [-2.6, 0.84], [-1.6, 1.07], [-0.9, 1.13], [-0.35, 1.12], [0, 1.06], [0.18, 0.99]];
    const rings = prof.map(([x, r]) => ({ x, r, c: 0 }));
    const og = revolve(rings, 72, -4.7, 0.2);
    const outer = new THREE.Mesh(og, new THREE.MeshPhysicalMaterial({ map: engTex(sd), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
    eng.add(outer);
    // interior do duto
    const inner = revolve([{ x: 0.18, r: 0.99, c: 0 }, { x: 0.0, r: 0.93, c: 0 }, { x: -0.35, r: 0.9, c: 0 }, { x: -1.0, r: 0.88, c: 0 }], 64, -1, 0.2);
    eng.add(new THREE.Mesh(inner, new THREE.MeshStandardMaterial({ color: '#8d96a4', roughness: 0.6, metalness: 0.3, side: THREE.BackSide })));
    // ventoinha
    const fan = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d7dce6', roughness: 0.3, metalness: 0.5 }));
    hub.rotation.z = -Math.PI / 2; hub.scale.set(1.9, 1, 1); fan.add(hub);
    const bladeG = new THREE.BoxGeometry(0.1, 0.62, 0.035); bladeG.translate(0, 0.57, 0);
    for (let i = 0; i < 18; i++) {
      const b = new THREE.Mesh(bladeG, metal); b.rotation.x = i / 18 * Math.PI * 2; b.rotation.y = 0.45; fan.add(b);
    }
    fan.position.x = -0.55; eng.add(fan); parts.fans.push(fan);
    const bg = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), dark); bg.rotation.y = Math.PI / 2; bg.position.x = -0.9; eng.add(bg);
    // bocal traseiro
    const noz = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 24, 1, true), metal); noz.rotation.z = Math.PI / 2; noz.position.x = -4.95; eng.add(noz);
    const nozr = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 28), metal); nozr.rotation.y = Math.PI / 2; nozr.position.x = -4.5; eng.add(nozr);
    eng.userData.keep = true; eng.position.set(5.0, -2.12, sd * 5.8);
    root.add(eng);
    // pilone
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.6, 0.2), white);
    pylon.userData.keep = true; pylon.position.set(3.3, -1.12, sd * 5.8); pylon.rotation.z = 0.0; root.add(pylon);
  }

  // trem de pouso
  if (gear) {
    const mkWheel = (r, w) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28), rubber); t.rotation.x = Math.PI / 2; g.add(t);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.04, 20), metal); h.rotation.x = Math.PI / 2; g.add(h);
      return g;
    };
    const mkLeg = (len, rad) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.15, len, 12), metal); l.position.y = -len / 2; return l; };
    // trem do nariz
    const ng = new THREE.Group(); ng.position.set(13.2, -1.5, 0);
    ng.add(mkLeg(2.35, 0.1));
    for (const s of [1, -1]) { const w = mkWheel(0.36, 0.26); w.position.set(0, -2.55, s * 0.22); ng.add(w); }
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), metal); ax.rotation.x = Math.PI / 2; ax.position.y = -2.55; ng.add(ax);
    root.add(ng); parts.gearNose = ng;
    parts.gearMain = [];
    for (const sd of [1, -1]) {
      const mg = new THREE.Group(); mg.position.set(-1.1, -1.75, sd * 3.9);
      mg.add(mkLeg(1.75, 0.13));
      for (const s of [1, -1]) { const w = mkWheel(0.62, 0.42); w.position.set(0, -1.95, s * 0.36); mg.add(w); }
      const ax2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), metal); ax2.rotation.x = Math.PI / 2; ax2.position.y = -1.95; mg.add(ax2);
      root.add(mg); parts.gearMain.push(mg);
    }
  }

  // detalhes: antenas, APU, luzes
  const apu = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 14), dark); apu.rotation.z = Math.PI / 2; apu.position.set(-18.85, 1.4, 0); root.add(apu);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); beacon.position.set(2.0, 2.18, 0); root.add(beacon); parts.strobes.push(beacon);
  const beaconB = beacon.clone(); beaconB.position.set(2.0, -2.18, 0); root.add(beaconB); parts.strobes.push(beaconB);
  const tailL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); tailL.position.set(-18.0, 1.6, 0); root.add(tailL);
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6), metal); pitot.rotation.z = Math.PI / 2; pitot.position.set(14.8, 0.0, 1.78); root.add(pitot);
  for (const s of [1, -1]) {
    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.03), white); ant.position.set(6 - s, 2.15, 0); root.add(ant);
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  parts.liveryTexture = liv;
  return { group: root, parts };
}
