import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

/* ============ utilidades ============ */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mulberry = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hashS = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
const fbm = (x, y, z, o = 3) => { let a = .5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f, z * f); a *= .5; f *= 2.03; } return s; };
const bounce = t => { const n1 = 7.5625, d1 = 2.75; if (t < 1 / d1) return n1 * t * t; if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + .75; if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + .9375; return n1 * (t -= 2.625 / d1) * t + .984375; };
const backOut = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/* ============ dados ============ */
const DOUGH = {
  trad: { tint: [1, 1, 1], crumb: [1, 1, 1, 0], name: 'Tradicional' },
  choco: { tint: [.58, .40, .32], crumb: [.42, .27, .2, .92], name: 'Chocolate' },
  trufa: { tint: [.46, .31, .26], crumb: [.34, .21, .16, .94], veins: true, name: 'Trufada' },
  ninho: { tint: [1.04, 1.01, .93], crumb: [1, .97, .88, .5], light: true, name: 'Ninho' }
};
const COAT = {
  glace: { base: '#f8f3ea', rough: .88, name: 'Glacê' },
  leite: { base: '#5d2f19', rough: .2, clear: .9, name: 'Chocolate ao leite' },
  branco: { base: '#f0e1bb', rough: .28, clear: .6, name: 'Chocolate branco' },
  crocante: { base: '#5d2f19', rough: .24, clear: .8, crisp: true, name: 'Crocante' }
};
const SPR = ['#e3202e', '#ffc72c', '#2f9e4f', '#fffaf0', '#2d6fd1', '#f08ab5'];

/* ============ superfície do panettone ============ */
const R_SH = 1.04, Y_SH = 1.0, H_DOME = .58;
function prof(s) {
  if (s <= .5) { const a = (s / .5) * Math.PI / 2; return [R_SH * Math.sin(a), Y_SH + H_DOME * Math.pow(Math.cos(a), .95)]; }
  const q = (s - .5) / .5, y = Y_SH * (1 - q); return [.925 + .115 * smooth(0, 1, y / Y_SH), y];
}
function disp(th, s, r, y) {
  const x = r * Math.cos(th), z = r * Math.sin(th);
  const w = s < .5 ? 1 : 0.25;
  return (fbm(x * 1.9 + 3, y * 1.9, z * 1.9 + 7, 3) - .5) * .12 * w + (fbm(x * 8, y * 8, z * 8, 2) - .5) * .014 * w;
}
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function surfP(th, s, out = new THREE.Vector3()) {
  const [r, y] = prof(s), d = disp(th, s, r, y);
  const rr = r + d * (r > .02 ? 1 : 0), yy = y + d * .45 * (s < .5 ? 1 : 0);
  return out.set(rr * Math.cos(th), yy, rr * Math.sin(th));
}
function surfN(th, s, out = new THREE.Vector3()) {
  const e = .004, p0 = surfP(th, s, _v), q1 = surfP(th + e, s, _a).clone(), q2 = surfP(th, clamp(s + e, 0, 1), _b).clone();
  const dt = q1.sub(p0.clone()), ds = q2.sub(p0.clone());
  out.crossVectors(ds, dt).normalize();
  if (out.y < 0 && s < .5) out.negate();
  if (s > .5) { const o = new THREE.Vector3(p0.x, 0, p0.z).normalize(); if (out.dot(o) < 0) out.negate(); }
  return out;
}
function gridGeo(nA, nS, fn, wrap = true) {
  const cols = wrap ? nA : nA + 1;
  const pos = new Float32Array(cols * (nS + 1) * 3), uv = new Float32Array(cols * (nS + 1) * 2);
  const tmp = new THREE.Vector3();
  for (let j = 0; j <= nS; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i; fn(i / nA * TAU, j / nS, tmp, i / nA);
    pos.set([tmp.x, tmp.y, tmp.z], k * 3);
    uv.set([i / nA, j / nS], k * 2);
  }
  const idx = [];
  for (let j = 0; j < nS; j++) for (let i = 0; i < nA; i++) {
    const i1 = wrap ? (i + 1) % nA : i + 1, a = j * cols + i, b = j * cols + i1, c = (j + 1) * cols + i, d = (j + 1) * cols + i1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
function dripFn(seed) {
  const r = mulberry(seed), dr = Array.from({ length: 12 }, () => ({ c: r() * TAU, w: .1 + r() * .14, l: .05 + r() * .17 })), ph = r() * 6;
  return th => { let v = .5 + .035 + .012 * Math.sin(th * 3 + ph); for (const d of dr) { let dd = Math.abs(th - d.c); dd = Math.min(dd, TAU - dd); v += d.l * Math.exp(-dd * dd / (2 * d.w * d.w)); } return v; };
}

/* ============ texturas ============ */
const loader = new THREE.TextureLoader();
const loadTex = (u, srgb = true) => new Promise((res, rej) => loader.load(u, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej));
const loadImg = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
function noiseCanvas(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), d = x.createImageData(size, size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const v = fn(i / size, j / size); const k = (j * size + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); return c; }

/* ============ cena ============ */
export async function createScene(container, opt = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W0 = container.clientWidth || 600, H0 = container.clientHeight || 600;
  const renderer = new THREE.WebGLRenderer({ antialias: !opt.noAA, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W0, H0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Panettone em 3D. Arraste para girar.'); renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(30, W0 / H0, .1, 60);
  camera.position.set(0, 2.6, 6.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, .95, 0); controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = false;
  controls.minPolarAngle = .55; controls.maxPolarAngle = 1.5; controls.minDistance = 4.2; controls.maxDistance = 9.5;
  controls.rotateSpeed = .7; controls.autoRotate = !reduced; controls.autoRotateSpeed = .8;
  renderer.domElement.style.touchAction = 'pan-y'; renderer.domElement.style.cursor = 'grab';
  if (matchMedia('(pointer:coarse)').matches) controls.enableZoom = false;

  const key = new THREE.DirectionalLight(0xfff0d6, 2.6); key.position.set(-3.2, 5.2, 3.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -3; key.shadow.camera.near = 1; key.shadow.camera.far = 14; key.shadow.bias = -.0008; key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb36a, 1.6); rim.position.set(3.5, 2.6, -3.6); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x5a1010, .55));
  const fill = new THREE.DirectionalLight(0xffd6a8, .5); fill.position.set(4, 1.2, 4); scene.add(fill);

  // chão: sombra de contato
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .38 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = -.005; scene.add(ground);
  const blobC = noiseCanvas(128, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2; return 255 * (1 - smooth(.15, 1, d)); });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ color: 0x1a0204, alphaMap: new THREE.CanvasTexture(blobC), transparent: true, opacity: .62, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0; scene.add(blob);

  const [crownT, paperT, crumbT, spriteImg, spriteMeta, logoImg] = await Promise.all([
    loadTex('tex/crown.jpg'), loadTex('tex/paper.jpg'), loadImg('tex/crumb.jpg'), loadImg('tex/sprites.png'), fetch('tex/sprites.json').then(r => r.json()), loadImg('assets/bauducco-logo.svg').catch(() => null)
  ]);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  crownT.anisotropy = aniso; paperT.anisotropy = aniso; paperT.wrapS = THREE.RepeatWrapping;

  const cfg = { dough: 'trad', fills: ['frutas'], coat: null, top: null, pack: false, name: '', box: 'caixa', art: '1147' };
  const clipPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)];
  let cutAngle = 0; // rad removidos
  const setClip = a => {
    const sn = Math.sin(a), cs = Math.cos(a);
    clipPlanes[0].normal.set(0, 0, -1); clipPlanes[1].normal.set(-sn, 0, cs);
    clipPlanes.forEach(p => p.constant = 0);
  };
  const clipOn = () => cutAngle > .02;
  const applyClip = mat => { mat.clippingPlanes = clipPlanes; mat.clipIntersection = true; mat.needsUpdate = true; return mat; };
  const mats = [];
  const reg = m => { m.side = THREE.DoubleSide; mats.push(m); return applyClip(m); };

  const pan = new THREE.Group(); scene.add(pan);

  /* ---- corpo ---- */
  const bodyGeo = gridGeo(160, 90, (th, s, o) => surfP(th, s, o));
  // uv planar (topo) a partir da posição
  { const p = bodyGeo.attributes.position, uv = bodyGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.5 + .5, p.getZ(i) / 2.5 + .5); }
  const bodyMat = reg(new THREE.MeshStandardMaterial({ map: crownT, bumpMap: crownT, bumpScale: 4, roughness: .62, metalness: 0, side: THREE.DoubleSide }));
  const body = new THREE.Mesh(bodyGeo, bodyMat); body.castShadow = true; body.receiveShadow = true; pan.add(body);

  /* ---- papel-forma ---- */
  const paperCan = document.createElement('canvas'); paperCan.width = 2048; paperCan.height = 640;
  function paintPaper() {
    const c = paperCan.getContext('2d'); c.clearRect(0, 0, 2048, 640);
    c.drawImage(paperT.image, 0, 0, 2048, 640);
    if (logoImg) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .55; const lw = 330, lh = lw * (48 / 138); c.drawImage(logoImg, 2048 * .25 - lw / 2, 640 * .36, lw, lh); c.restore(); }
  }
  paintPaper();
  const paperTex = new THREE.CanvasTexture(paperCan); paperTex.colorSpace = THREE.SRGBColorSpace; paperTex.anisotropy = aniso; paperTex.wrapS = THREE.RepeatWrapping;
  const pr = mulberry(77), petals = Array.from({ length: 7 }, (_, i) => ({ c: i / 7 * TAU + pr() * .5, h: .1 + pr() * .24, w: .22 + pr() * .16 }));
  const paperTop = th => { let y = .93; for (const p of petals) { let d = Math.abs(th - p.c); d = Math.min(d, TAU - d); y += p.h * Math.exp(-d * d / (2 * p.w * p.w)); } return y + .03 * Math.sin(th * 11); };
  const paperGeo = gridGeo(180, 40, (th, s, o, u) => {
    const yt = paperTop(th), y = -.01 + s * (yt + .01), t = y / 1.45;
    const cr = .028 * Math.sin(th * 13 + 1) * fbm(th * 2, y, 0, 2) + .02 * (fbm(th * 4, y * 3, 3, 2) - .5);
    const flare = 1.085 + .05 * smooth(.2, 1, y / 1.3) + .16 * Math.pow(smooth(.6, 1.35, y), 2) * (1 + .4 * Math.sin(th * 5 + y * 2));
    const r = (flare + cr) * (1 + .02 * (s > .85 ? (fbm(th * 6, 1, y * 4, 2) - .5) * 4 : 0));
    o.set(r * Math.cos(th), y, r * Math.sin(th));
  }, false);
  { const uv = paperGeo.attributes.uv, p = paperGeo.attributes.position; for (let i = 0; i < uv.count; i++) { uv.setY(i, clamp(p.getY(i) / 1.4, 0, 1)); uv.setX(i, 1 - uv.getX(i)); } }
  const paperMat = reg(new THREE.MeshStandardMaterial({ map: paperTex, roughness: .9, side: THREE.DoubleSide, color: 0xffffff }));
  const paper = new THREE.Mesh(paperGeo, paperMat); paper.castShadow = true; paper.receiveShadow = true; pan.add(paper);

  /* ---- faces do corte ---- */
  const FACE_W = 880, FACE_H = 1280, FW = 1.12, FH = 1.62;
  const faceMats = [0, 1].map(() => reg(new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.DoubleSide })));
  const faceMeshes = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.BufferGeometry(), faceMats[i]); m.visible = false; m.receiveShadow = true; pan.add(m); return m; });
  // as faces nunca devem ser cortadas pelo próprio plano
  faceMats.forEach(m => { m.clippingPlanes = null; });
  const faceCanvases = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = FACE_W; c.height = FACE_H; return c; });
  const faceTex = faceCanvases.map(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; });
  faceMats.forEach((m, i) => { m.map = faceTex[i]; m.bumpMap = faceTex[i]; m.bumpScale = 2.2; });
  const sp = spriteMeta.S;
  function drawSprite(ctx, group, idx, x, y, size, rot, alpha = 1) {
    const g = spriteMeta.groups[group]; if (!g || !g.n) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
    ctx.drawImage(spriteImg, (idx % g.n) * sp, g.row * sp, sp, sp, -size / 2, -size / 2, size, size); ctx.restore();
  }
  function ribbon(ctx, y0, col, hi, w, amp, seed) {
    const r = mulberry(seed);
    const path = () => { ctx.beginPath(); ctx.moveTo(-20, y0); const n = 6; for (let i = 0; i <= n; i++) { const x = i / n * (FACE_W + 40) - 20, y = y0 + Math.sin(i * 1.7 + seed) * amp * (.6 + r() * .6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.filter = 'blur(1.2px)';
    path(); ctx.stroke(); ctx.shadowColor = 'transparent'; ctx.filter = 'none';
    ctx.strokeStyle = hi; ctx.globalAlpha = .55; ctx.lineWidth = w * .22; ctx.translate(0, -w * .24); path(); ctx.stroke(); ctx.restore();
  }
  function paintFace(i, angle) {
    const c = faceCanvases[i].getContext('2d'), D = DOUGH[cfg.dough], r = mulberry(hashS(cfg.dough + cfg.fills.join('') + i + 'f'));
    // polígono do corte
    const pts = []; const N = 70;
    for (let k = 0; k <= N; k++) { const p = surfP(angle, k / N * 1); pts.push([Math.hypot(p.x, p.z), p.y]); }
    const X = v => v / FW * FACE_W, Y = v => FACE_H - v / FH * FACE_H;
    c.save(); c.clearRect(0, 0, FACE_W, FACE_H);
    // miolo
    c.filter = 'brightness(.98) saturate(1.3) contrast(1.12)';
    for (let ty = 0, row = 0; ty < FACE_H; ty += 880, row++) { c.save(); if (row % 2) { c.translate(0, ty + 880); c.scale(1, -1); c.drawImage(crumbT, 0, 0, 880, 880); } else c.drawImage(crumbT, 0, ty, 880, 880); c.restore(); }
    c.filter = 'none';
    // tom da massa
    if (D.crumb[3] > 0) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(${D.crumb[0] * 255 | 0},${D.crumb[1] * 255 | 0},${D.crumb[2] * 255 | 0},${D.crumb[3]})`; if (D.light) { c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,248,230,.35)'; } c.fillRect(0, 0, FACE_W, FACE_H); c.globalCompositeOperation = 'source-over'; }
    if (D.veins) for (let v = 0; v < 5; v++) { c.save(); c.strokeStyle = 'rgba(28,12,8,.7)'; c.lineWidth = 16 + v * 2; c.lineCap = 'round'; c.filter = 'blur(3px)'; c.beginPath(); const y0 = 220 + v * 210; c.moveTo(-20, y0); c.bezierCurveTo(200, y0 - 60, 360, y0 + 70, 520, y0 + 10); c.bezierCurveTo(660, y0 - 50, 780, y0 + 40, FACE_W + 20, y0 - 8); c.stroke(); c.restore(); }
    // poros extras
    c.globalAlpha = .4; for (let k = 0; k < 520; k++) { const x = r() * FACE_W, y = r() * FACE_H, rr = 1.5 + r() * 4.5; c.fillStyle = D.light ? 'rgba(150,110,50,.45)' : 'rgba(30,14,6,.5)'; c.beginPath(); c.ellipse(x, y, rr, rr * (.6 + r() * .5), r() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1;
    // recheios cremosos
    const has = f => cfg.fills.includes(f);
    if (has('avela')) { ribbon(c, 430, '#3a2012', '#9a6a45', 70, 26, 3); ribbon(c, 860, '#3a2012', '#9a6a45', 62, 22, 9); }
    if (has('dulce')) { ribbon(c, 560, '#b36d22', '#f0b562', 66, 24, 5); ribbon(c, 1020, '#b36d22', '#f0b562', 58, 20, 11); }
    if (has('pistache')) { ribbon(c, 700, '#8dad4a', '#d3e69a', 66, 24, 7); ribbon(c, 1150, '#8dad4a', '#d3e69a', 56, 20, 13); }
    // ingredientes (sprites fotográficos)
    const inside = (x, y) => { // dentro do polígono, com margem
      const rr = x / FACE_W * FW, yy = (FACE_H - y) / FACE_H * FH; let maxR = 0; for (let k = 0; k < pts.length - 1; k++) { if ((pts[k][1] - yy) * (pts[k + 1][1] - yy) <= 0) { const t = (yy - pts[k][1]) / (pts[k + 1][1] - pts[k][1] + 1e-9); maxR = Math.max(maxR, pts[k][0] + t * (pts[k + 1][0] - pts[k][0])); } } return rr < maxR - .12 && yy > .1 && yy < pts[0][1] - .14;
    };
    const scatter = (n, fn) => { let t = 0, k = 0; while (k < n && t < n * 40) { t++; const x = r() * FACE_W, y = r() * FACE_H; if (!inside(x, y)) continue; fn(x, y); k++; } };
    c.save(); c.shadowColor = 'rgba(40,20,5,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    if (has('gotas')) scatter(18, (x, y) => drawSprite(c, 'chip', (r() * 12) | 0, x, y, 104 + r() * 40, r() * TAU));
    if (has('passas')) scatter(10, (x, y) => drawSprite(c, 'raisin', (r() * 10) | 0, x, y, 80 + r() * 28, r() * TAU));
    if (has('frutas')) { scatter(9, (x, y) => drawSprite(c, 'orange', (r() * 6) | 0, x, y, 84 + r() * 24, r() * TAU)); scatter(6, (x, y) => drawSprite(c, 'green', (r() * 7) | 0, x, y, 84 + r() * 24, r() * TAU)); scatter(6, (x, y) => drawSprite(c, 'raisin', (r() * 10) | 0, x, y, 74 + r() * 24, r() * TAU)); }
    c.restore();
    // segunda passada de tom p/ massas escuras (integra o halo dos sprites)
    if (D.crumb[3] > 0 && !D.light) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = .38; c.fillStyle = `rgb(${D.crumb[0] * 255 + 40 | 0},${D.crumb[1] * 255 + 40 | 0},${D.crumb[2] * 255 + 40 | 0})`; c.fillRect(0, 0, FACE_W, FACE_H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    // borda: casca e cobertura ao longo do perfil
    const sEnd = coatEnd ? coatEnd(angle) : 0;
    c.lineJoin = 'round'; c.lineCap = 'round';
    const stroke = (from, to, w, st) => { c.beginPath(); for (let k = Math.floor(from * N); k <= Math.ceil(to * N); k++) { const q = pts[clamp(k, 0, N)]; k === Math.floor(from * N) ? c.moveTo(X(q[0]), Y(q[1])) : c.lineTo(X(q[0]), Y(q[1])); } c.lineWidth = w; c.strokeStyle = st; c.stroke(); };
    const crustG = c.createLinearGradient(0, 0, FACE_W, 0); crustG.addColorStop(0, '#b9722f'); crustG.addColorStop(1, '#8a4c1c');
    c.save(); c.globalAlpha = 1;
    stroke(0, 1, 40, D.light ? '#c9923e' : (cfg.dough === 'trad' ? '#a9631f' : '#3a1c0e'));
    stroke(0, 1, 18, D.light ? '#e1b765' : (cfg.dough === 'trad' ? '#d49a4a' : '#5a2d17'));
    if (cfg.coat) { const C = COAT[cfg.coat]; stroke(0, Math.min(1, sEnd * 1.0), 44, '#00000033'); stroke(0, Math.min(1, sEnd * 1.0), 38, C.base); if (C.clear) { c.globalAlpha = .35; stroke(0.01, Math.min(1, sEnd), 8, '#ffffff'); c.globalAlpha = 1; } }
    c.restore();
    c.restore();
    // recorte pelo polígono
    c.save(); c.globalCompositeOperation = 'destination-in'; c.beginPath(); pts.forEach((q, k) => k ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1]))); c.lineTo(X(0), Y(0)); c.lineTo(X(0), Y(pts[0][1])); c.closePath(); c.fillStyle = '#000'; c.fill(); c.restore();
    faceTex[i].needsUpdate = true;
    // geometria do polígono
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(pts[N][0], 0);
    for (let k = N; k >= 0; k--) shape.lineTo(pts[k][0], pts[k][1]); shape.lineTo(0, pts[0][1]); shape.lineTo(0, 0);
    const g = new THREE.ShapeGeometry(shape, 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / FW, p.getY(k) / FH);
    faceMeshes[i].geometry.dispose(); faceMeshes[i].geometry = g;
  }
  function placeFaces() {
    // face 0 em θ=0 (olhando para +z), face 1 em θ=a (olhando para o lado de dentro da cunha)
    const a = cutAngle;
    // face0: no plano z=0 (x>0); local x -> +x. A normal deve apontar +z (para dentro da cunha)
    faceMeshes[0].rotation.set(0, 0, 0); faceMeshes[0].position.set(0, 0, 0);
    // face1: no raio de ângulo a: local x -> (cos a, 0, sin a)... em three, rotação em Y por -a leva +x para (cos a, 0, sin a)
    faceMeshes[1].rotation.set(0, -a, 0);
    faceMeshes.forEach(m => m.visible = a > .06);
  }

  /* ---- cobertura ---- */
  let coatEnd = null, coatMesh = null, coatMat = null, dustMesh = null;
  const crispGroup = new THREE.Group(); pan.add(crispGroup);
  const coatNormalC = noiseCanvas(256, (u, v) => 128 + 90 * (vn(u * 90, v * 90, 1) - .5) * 2);
  const coatBump = new THREE.CanvasTexture(coatNormalC); coatBump.wrapS = coatBump.wrapT = THREE.RepeatWrapping; coatBump.repeat.set(5, 3);
  const fineBump = new THREE.CanvasTexture(noiseCanvas(256, (u, v) => 128 + 120 * (vn(u * 26, v * 26, 2) - .5))); fineBump.wrapS = fineBump.wrapT = THREE.RepeatWrapping; fineBump.repeat.set(4, 3);
  const THICK = .028;
  function buildCoat() {
    if (coatMesh) { pan.remove(coatMesh); coatMesh.geometry.dispose(); coatMesh = null; }
    crispGroup.clear();
    if (!cfg.coat) { coatEnd = null; return; }
    const C = COAT[cfg.coat]; coatEnd = dripFn(hashS(cfg.coat + 'drip'));
    const nA = 200, nS = 44;
    const geo = gridGeo(nA, nS, (th, j, o) => {
      const e = coatEnd(th), s = Math.pow(j, .9) * e, n = surfN(th, s), p = surfP(th, s);
      const edge = smooth(.84, 1, j), t = THICK * (1 - .82 * edge * edge) * (1 + .5 * (fbm(th * 3, j * 4, 5, 2) - .5));
      o.copy(p).addScaledVector(n, t * (.35 + .65 * (1 - edge * .6)));
    });
    coatMat = reg(C.clear ? new THREE.MeshPhysicalMaterial({ color: C.base, roughness: C.rough, clearcoat: C.clear, clearcoatRoughness: .14, envMapIntensity: 1.5, bumpMap: fineBump, bumpScale: .5 })
      : new THREE.MeshStandardMaterial({ color: C.base, roughness: C.rough, bumpMap: coatBump, bumpScale: .9 }));
    coatMesh = new THREE.Mesh(geo, coatMat); coatMesh.castShadow = true; coatMesh.receiveShadow = true; pan.add(coatMesh);
    if (C.crisp) {
      const g = new THREE.IcosahedronGeometry(1, 0), m = reg(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, flatShading: true }));
      const inst = new THREE.InstancedMesh(g, m, 120), r = mulberry(31), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
      for (let i = 0; i < 120; i++) { const th = r() * TAU, s = Math.pow(r(), .8) * coatEnd(th) * .96, p = surfP(th, s), n = surfN(th, s), z = .018 + r() * .02; e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); M.compose(p.addScaledVector(n, THICK + z * .2), q, new THREE.Vector3(z * (1 + r()), z * .7, z * (1 + r()))); inst.setMatrixAt(i, M); col.set(r() < .5 ? '#d29a55' : (r() < .5 ? '#a8693a' : '#e7c07d')); inst.setColorAt(i, col); }
      inst.castShadow = true; crispGroup.add(inst);
    }
  }

  /* ---- ingredientes na casca (instâncias) ---- */
  const surf = new THREE.Group(); pan.add(surf);
  let surfSets = [];
  function buildSurface(animate) {
    surf.clear(); surfSets = [];
    const fills = cfg.fills;
    const add = (geo, mat, n, seedKey, sc, sink, colorFn, sMin = .03, sMax = .5, flat = false) => {
      const m = reg(mat), inst = new THREE.InstancedMesh(geo, m, n), r = mulberry(hashS(seedKey + cfg.dough)), items = [];
      for (let i = 0; i < n; i++) { const th = r() * TAU, s = sMin + Math.pow(r(), .85) * (sMax - sMin); items.push({ th, s, sc: sc * (.8 + r() * .5), rot: r() * TAU, tilt: (r() - .5) * .5, d: r() * .5 }); if (colorFn) inst.setColorAt(i, colorFn(r, i)); }
      inst.castShadow = true; inst.receiveShadow = true; surf.add(inst); surfSets.push({ inst, items, sink, flat, n });
    };
    if (fills.includes('gotas')) add(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2a140c, roughness: .26, metalness: .05, envMapIntensity: 1.3 }), 36, 'ch', .06, .22, null, .03, .5, .6);
    if (fills.includes('passas')) add(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x35160f, roughness: .34, envMapIntensity: 1 }), 16, 'rs', .062, .25, null, .03, .5, .65);
    if (fills.includes('frutas')) {
      add(new THREE.BoxGeometry(1.6, 1, 1.3, 2, 2, 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .5, clearcoatRoughness: .3 }), 24, 'fr', .05, .35, (r, i) => new THREE.Color(['#e8861c', '#6a9a38', '#b8182c', '#f0a02c'][i % 4]), .03, .5);
      add(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x35160f, roughness: .34 }), 10, 'fr2', .06, .25, null, .03, .5, .65);
    }
    surfSets.forEach(s => { const p = s.inst.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = hashS('v' + i); p.setXYZ(i, p.getX(i) * (1 + (h3(i, 1, 2) - .5) * .35), p.getY(i) * (s.flat || 1), p.getZ(i) * (1 + (h3(i, 3, 4) - .5) * .35)); } p.needsUpdate = true; s.inst.geometry.computeVertexNormals(); });
    updateSurface(1);
  }
  const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3();
  function updateSurface(t) {
    for (const S of surfSets) {
      S.items.forEach((it, i) => {
        const covered = coatEnd && it.s < coatEnd(it.th) + .01;
        surfP(it.th, it.s, _p); surfN(it.th, it.s, _n);
        const loc = clamp((t - it.d * .5) / .5, 0, 1), k = covered ? 0 : backOut(loc) * (loc > 0 ? 1 : 0);
        _q.setFromUnitVectors(_up, _n); _q2.setFromAxisAngle(_up, it.rot); _q.multiply(_q2);
        _p.addScaledVector(_n, -it.sc * S.sink + (1 - bounce(loc)) * .9 * (loc < 1 ? 1 : 0));
        _s.set(it.sc * (it.tilt > 0 ? 1 : 1.15), it.sc * 1, it.sc * 1).multiplyScalar(Math.max(k, 0.0001));
        _M.compose(_p, _q, _s); S.inst.setMatrixAt(i, _M);
      });
      S.inst.instanceMatrix.needsUpdate = true; if (S.inst.instanceColor) S.inst.instanceColor.needsUpdate = true;
    }
  }

  /* ---- toques finais ---- */
  const topG = new THREE.Group(); pan.add(topG);
  let topSets = [], goldTubes = [], dustMat = null;
  function topSurfaceS(th) { return coatEnd ? coatEnd(th) : .5; }
  function buildTop() {
    topG.clear(); topSets = []; goldTubes = []; dustMat = null;
    const id = cfg.top; if (!id) return;
    const off = cfg.coat ? THICK : 0;
    const r = mulberry(hashS(id + (cfg.coat || '')));
    const mk = (geo, mat, n, sc, fn, sink = .2) => {
      const inst = new THREE.InstancedMesh(geo, reg(mat), n), items = [];
      for (let i = 0; i < n; i++) { let th, s, tries = 0; do { th = r() * TAU; s = .02 + Math.pow(r(), .9) * .5; tries++; } while (cfg.coat && s > coatEnd(th) - .02 && tries < 20); items.push({ th, s, sc: sc * (.8 + r() * .45), rot: r() * TAU, d: r() * .55, tilt: r() }); if (fn) inst.setColorAt(i, fn(r, i)); }
      inst.castShadow = true; topG.add(inst); topSets.push({ inst, items, off, sink });
    };
    if (id === 'confeitos') mk(new THREE.CapsuleGeometry(.014, .05, 3, 7), new THREE.MeshStandardMaterial({ roughness: .4 }), 190, 1, (rr, i) => new THREE.Color(SPR[i % SPR.length]), .1);
    if (id === 'amendoas') {
      const g = new THREE.SphereGeometry(1, 14, 10); g.scale(1.55, .5, 1);
      mk(g, new THREE.MeshStandardMaterial({ color: 0xd8b07a, roughness: .62, bumpMap: coatBump, bumpScale: 1.4 }), 34, .06, (rr) => new THREE.Color().setHSL(.09 + rr() * .02, .5, .62 + rr() * .1), .45);
    }
    if (id === 'acucar') {
      // pó de açúcar: casca branca translúcida com mancha + partículas
      const geo = gridGeo(180, 36, (th, j, o) => { const e = cfg.coat ? coatEnd(th) : .5, s = j * Math.min(e + .02, .56), n = surfN(th, s), p = surfP(th, s); o.copy(p).addScaledVector(n, off + .004 + .004 * (fbm(th * 5, j * 7, 1, 2))); });
      const dc = noiseCanvas(256, (u, v) => { const n = fbm(u * 18, v * 18, 3, 3); return clamp(150 + (n - .45) * 700, 0, 255); });
      dustMat = reg(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .93, alphaMap: new THREE.CanvasTexture(dc), depthWrite: false }));
      const m = new THREE.Mesh(geo, dustMat); topG.add(m);
      const pts = new Float32Array(1400 * 3), rr = mulberry(5);
      for (let i = 0; i < 1400; i++) { const th = rr() * TAU, s = Math.pow(rr(), 1.2) * (cfg.coat ? coatEnd(th) : .5), p = surfP(th, s), n = surfN(th, s); p.addScaledVector(n, off + .006); pts.set([p.x, p.y, p.z], i * 3); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      const pm2 = new THREE.PointsMaterial({ color: 0xffffff, size: .022, sizeAttenuation: true, transparent: true, opacity: .9, depthWrite: false }); pm2.clippingPlanes = clipPlanes; pm2.clipIntersection = true; mats.push(pm2);
      topG.add(new THREE.Points(pg, pm2));
    }
    if (id === 'ouro') {
      const paths = [];
      for (let k = 0; k < 4; k++) {
        const th0 = r() * TAU, dir = r() < .5 ? 1 : -1, pts = [];
        for (let i = 0; i <= 56; i++) { const t = i / 56, th = th0 + dir * t * 2.6 + Math.sin(t * 14 + k) * .22, s = .06 + t * .34 + Math.sin(t * 9 + k * 2) * .025, p = surfP(th, clamp(s, .02, .52)), n = surfN(th, clamp(s, .02, .52)); pts.push(p.addScaledVector(n, off + .012)); }
        paths.push(new THREE.CatmullRomCurve3(pts));
      }
      const gm = reg(new THREE.MeshStandardMaterial({ color: 0xf0c040, metalness: 1, roughness: .22, envMapIntensity: 2.2 }));
      paths.forEach(c => { const g = new THREE.TubeGeometry(c, 240, .013, 7, false); const m = new THREE.Mesh(g, gm); m.castShadow = true; m.userData.count = g.index.count; topG.add(m); goldTubes.push(m); });
      mk(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffd36a, metalness: .55, roughness: .35, envMapIntensity: 1.6, flatShading: true }), 46, .02, null, .1);
    }
    updateTop(1);
  }
  function updateTop(t) {
    for (const S of topSets) S.items.forEach((it, i) => {
      const e = cfg.coat ? coatEnd(it.th) : 9, covered = false;
      surfP(it.th, it.s, _p); surfN(it.th, it.s, _n);
      const loc = clamp((t - it.d * .6) / .4, 0, 1), k = loc > 0 ? backOut(loc) : 0;
      _q.setFromUnitVectors(_up, _n); _q2.setFromAxisAngle(_up, it.rot); _q.multiply(_q2);
      if (cfg.top === 'amendoas' && it.tilt > .7) { _q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .8); _q.multiply(_q2); }
      if (cfg.top === 'confeitos') { _q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 - .15); _q.multiply(_q2); }
      _p.addScaledVector(_n, S.off + it.sc * (cfg.top === 'confeitos' ? 0.012 : .25) + (1 - bounce(loc)) * 1.1 * (loc < 1 ? 1 : 0));
      _s.set(it.sc, it.sc, it.sc).multiplyScalar(Math.max(k, .0001));
      _M.compose(_p, _q, _s); S.inst.setMatrixAt(i, _M);
    });
    topSets.forEach(S => S.inst.instanceMatrix.needsUpdate = true);
  }

  /* ---- caixa ---- */
  const boxG = new THREE.Group(); boxG.visible = false; scene.add(boxG);
  const BW = 2.55, BH_W = 1.25, BH_L = 1.55, TAPER = .12;
  const lidG = new THREE.Group(); boxG.add(lidG);
  let boxTex = {}, frontMat = null, tagMesh = null;
  const goldC = document.createElement('canvas'); goldC.width = 512; goldC.height = 512;
  (() => { const c = goldC.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#f9b81c'); g.addColorStop(1, '#eea40a'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    c.save(); c.globalAlpha = .08; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(60, 512); c.lineTo(250, 0); c.lineTo(330, 0); c.lineTo(140, 512); c.fill(); c.restore();
    if (logoImg) { c.drawImage(logoImg, 126, 180, 260, 260 * 48 / 138); } })();
  const goldTex = new THREE.CanvasTexture(goldC); goldTex.colorSpace = THREE.SRGBColorSpace; goldTex.anisotropy = aniso;
  const plain = new THREE.MeshStandardMaterial({ map: goldTex, roughness: .55, side: THREE.DoubleSide });
  const plainTop = new THREE.MeshStandardMaterial({ color: 0xf6b012, roughness: .55 });
  function quadWall(x0a, x1a, ya, x0b, x1b, yb, z, vA, vB, mat, flip) { // parede reta com afunilamento (zA, zB)
    const g = new THREE.BufferGeometry(), p = [x0a, ya, z[0], x1a, ya, z[0], x1b, yb, z[1], x0b, yb, z[1]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, vA, 1, vA, 1, vB, 0, vB], 2));
    g.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  const bw = BW / 2, tw = bw - TAPER, yL = BH_W, yT = BH_L + BH_W * .0 + 1.0;
  const HW = BH_W, HT = BH_W + BH_L;
  // paredes inferiores
  const tray = new THREE.Group(); boxG.add(tray);
  const wallBase = (a, b, mat) => tray.add(quadWall(-a, a, 0, -b, b, HW, [0, 0], 0, 1, mat, false));
  const frontW = quadWall(-bw, bw, 0, -(bw - TAPER * .45), bw - TAPER * .45, HW, [bw, bw - TAPER * .45], 0, HW / HT, plain, false); frontW.geometry.attributes.uv.setXY(0, 0, 0); tray.add(frontW);
  const mkSide = (ang) => { const g = new THREE.Group(); g.rotation.y = ang; const w = quadWall(-bw, bw, 0, -(bw - TAPER * .45), bw - TAPER * .45, HW, [bw, bw - TAPER * .45], 0, 1, plain, false); g.add(w); return g; };
  const sideR = mkSide(Math.PI / 2), back = mkSide(Math.PI), sideL = mkSide(-Math.PI / 2); tray.add(sideR, back, sideL);
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(BW - .1, BW - .1), plainTop); bottom.rotation.x = -Math.PI / 2; bottom.position.y = .01; tray.add(bottom);
  // tampa
  const lidFront = quadWall(-(bw - TAPER * .45), bw - TAPER * .45, HW, -(tw), tw, HT, [bw - TAPER * .45, tw], HW / HT, 1, plain, false); lidG.add(lidFront);
  const mkLid = ang => { const g = new THREE.Group(); g.rotation.y = ang; g.add(quadWall(-(bw - TAPER * .45), bw - TAPER * .45, HW, -tw, tw, HT, [bw - TAPER * .45, tw], 0, 1, plain, false)); return g; };
  lidG.add(mkLid(Math.PI / 2), mkLid(Math.PI), mkLid(-Math.PI / 2));
  const lidTop = new THREE.Mesh(new THREE.PlaneGeometry(tw * 2, tw * 2), plainTop); lidTop.rotation.x = -Math.PI / 2; lidTop.position.y = HT; lidTop.castShadow = true; lidG.add(lidTop);
  let lidY = 3.4;
  const frontTexCache = {};
  async function setBoxArt(sku, custom) {
    cfg.art = sku;
    if (!frontTexCache[sku]) frontTexCache[sku] = await loadTex(`tex/box/${sku}.jpg`);
    const t = frontTexCache[sku]; t.anisotropy = aniso;
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .45, metalness: .05, envMapIntensity: .7, side: THREE.DoubleSide });
    frontW.material = mat; lidFront.material = mat;
    // frente em uma só textura: parede = parte de baixo, tampa = parte de cima
    const f = HW / HT;
    const uvW = frontW.geometry.attributes.uv; uvW.setXY(0, 0, 0); uvW.setXY(1, 1, 0); uvW.setXY(2, 1, f); uvW.setXY(3, 0, f); uvW.needsUpdate = true;
    const uvL = lidFront.geometry.attributes.uv; uvL.setXY(0, 0, f); uvL.setXY(1, 1, f); uvL.setXY(2, 1, 1); uvL.setXY(3, 0, 1); uvL.needsUpdate = true;
  }
  function paintTag() {
    if (tagMesh) { boxG.remove(tagMesh); tagMesh.material.map.dispose(); tagMesh.geometry.dispose(); tagMesh = null; }
    const n = (cfg.name || '').trim(); if (!n) return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 330; const x = c.getContext('2d');
    x.fillStyle = '#fff6e0'; x.beginPath(); x.roundRect(8, 40, 496, 282, 24); x.fill(); x.lineWidth = 8; x.strokeStyle = '#DB1016'; x.stroke();
    x.fillStyle = '#DB1016'; x.beginPath(); x.arc(256, 46, 18, 0, TAU); x.fill(); x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(256, 46, 8, 0, TAU); x.fill();
    if (logoImg) x.drawImage(logoImg, 176, 82, 160, 160 * 48 / 138);
    x.fillStyle = '#A60B12'; x.font = '800 22px Manrope, sans-serif'; x.textAlign = 'center'; x.letterSpacing = '6px'; x.fillText('PARA', 256, 186);
    const fs = n.length > 14 ? 40 : n.length > 9 ? 52 : 64; x.font = `800 ${fs}px Manrope, sans-serif`; x.letterSpacing = '0px'; x.fillStyle = '#DB1016'; x.fillText(n, 256, 262);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    const g = new THREE.PlaneGeometry(.95, .95 * 330 / 512); tagMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .6, transparent: true, side: THREE.DoubleSide }));
    tagMesh.position.set(.62, .62, bw + .02); tagMesh.rotation.set(-.04, 0, -.08); tagMesh.castShadow = true; boxG.add(tagMesh);
    // cordão
    if (window.gsap && !reduced) gsap.from(tagMesh.scale, { x: .2, y: .2, z: .2, duration: .6, ease: 'back.out(2)' });
  }
  function boxVisible(v, animate = true) {
    if (v && cfg.pack && boxG.visible) return;
    cfg.pack = v;
    if (v) { boxG.visible = true; lidG.visible = true; }
    if (!window.gsap || reduced || !animate) { boxG.visible = v; boxG.position.y = 0; return; }
    if (v) { boxG.position.y = 3.2; boxG.visible = true; gsap.to(boxG.position, { y: 0, duration: 1.1, ease: 'bounce.out' }); }
    else gsap.to(boxG.position, { y: 3.2, duration: .6, ease: 'power2.in', onComplete: () => boxG.visible = false });
  }
  let lidClosed = false;
  function closeLid(c, animate = true) {
    lidClosed = c; const y = c ? 0 : 3.1;
    if (!window.gsap || reduced || !animate) { lidG.position.y = y; return; }
    gsap.to(lidG.position, { y, duration: c ? .9 : .7, ease: c ? 'bounce.out' : 'power3.out' });
  }
  lidG.position.y = 3.1;

  /* ============ API ============ */
  let frameBase = 6.8;
  function rebuildAll() { buildCoat(); buildSurface(); buildTop(); if (cutAngle > .06) { paintFace(0, 0); paintFace(1, cutAngle); } }
  function applyDough() {
    const D = DOUGH[cfg.dough]; bodyMat.color.setRGB(...D.tint); bodyMat.needsUpdate = true;
    paperMat.color.setRGB(cfg.dough === 'ninho' ? 1.04 : 1, cfg.dough === 'ninho' ? 1.02 : 1, 1);
  }
  const api = {
    renderer, scene, camera, controls, cfg,
    setDough(id, anim = true) { cfg.dough = id; applyDough(); buildSurface(); if (cutAngle > .06) { paintFace(0, 0); paintFace(1, cutAngle); } if (anim && window.gsap && !reduced) { gsap.fromTo(bodyMat.color, { r: bodyMat.color.r * .7, g: bodyMat.color.g * .7, b: bodyMat.color.b * .7 }, { r: DOUGH[id].tint[0], g: DOUGH[id].tint[1], b: DOUGH[id].tint[2], duration: .6 }); api.playSurface(); } },
    setFills(list, anim = true) { cfg.fills = [...list]; buildSurface(); if (cutAngle > .06) { paintFace(0, 0); paintFace(1, cutAngle); } if (anim) api.playSurface(); },
    setCoat(id, anim = true) { cfg.coat = id || null; buildCoat(); buildSurface(); buildTop(); if (cutAngle > .06) { paintFace(0, 0); paintFace(1, cutAngle); }
      if (anim && cfg.coat && window.gsap && !reduced) { coatMesh.scale.setScalar(1); gsap.fromTo(coatMesh.position, { y: .5 }, { y: 0, duration: .9, ease: 'bounce.out' }); gsap.from(coatMat, { opacity: 0, duration: .01 }); }
      if (anim) api.playTop(); },
    setTop(id, anim = true) { cfg.top = id || null; buildTop(); if (anim) api.playTop(); },
    playSurface() { if (!window.gsap || reduced) return; const o = { t: 0 }; gsap.to(o, { t: 1, duration: 1.1, ease: 'none', onUpdate: () => updateSurface(o.t) }); },
    playTop() { if (!window.gsap || reduced) return; const o = { t: 0 }; updateTop(0); gsap.to(o, { t: 1, duration: 1.2, ease: 'none', onUpdate: () => updateTop(o.t) });
      goldTubes.forEach((m, i) => { const o2 = { c: 0 }; m.geometry.setDrawRange(0, 0); gsap.to(o2, { c: m.userData.count, duration: 1.6, delay: .2 + i * .15, ease: 'power2.out', onUpdate: () => m.geometry.setDrawRange(0, Math.floor(o2.c / 3) * 3) }); }); },
    setCut(on, anim = true) {
      const to = on ? Math.PI / 2 : 0;
      const upd = () => { setClip(cutAngle); placeFaces(); };
      if (on) { paintFace(0, 0); paintFace(1, to); }
      if (!window.gsap || reduced || !anim) { cutAngle = to; if (on) { paintFace(0, 0); paintFace(1, to); } upd(); return; }
      const o = { a: cutAngle };
      gsap.to(o, { a: to, duration: 1.1, ease: 'power3.inOut', onUpdate: () => { cutAngle = o.a; if (on) { /* faces seguem o ângulo */ } setClip(cutAngle); placeFaces(); if (on && Math.abs(o.a - to) < .001) paintFace(1, to); }, onComplete: () => { cutAngle = to; upd(); if (on) paintFace(1, to); } });
      if (on) { // pré-pinta face 1 no ângulo final (a geometria acompanha rotação)
        paintFace(1, to); faceMeshes[1].visible = true; }
      controls.autoRotate = false;
      if (window.gsap && !reduced) { const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off); let az = sph.theta, to2 = on ? Math.PI / 4 : sph.theta; let d = to2 - az; d = Math.atan2(Math.sin(d), Math.cos(d)); const o3 = { k: 0 }; gsap.to(o3, { k: 1, duration: 1.1, ease: 'power3.inOut', onUpdate: () => { sph.theta = az + d * o3.k; camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); } }); }
    },
    get cutOn() { return cutAngle > .1; },
    async setBox(on, sku, anim = true) { if (sku) await setBoxArt(sku); boxVisible(on, anim); if (on) { closeLid(false, false); lidG.position.y = 3.1; } },
    setLid(closed, anim = true) { closeLid(closed, anim); },
    get lidClosed() { return lidClosed; },
    setName(n) { cfg.name = n; paintTag(); },
    async setArt(sku) { await setBoxArt(sku); },
    snapshot(w = 360, h = 300) { api.renderNow(); const src = renderer.domElement, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const sr = src.width / src.height, tr = w / h; let sw = src.width, sh = src.height, sx = 0, sy = 0; if (sr > tr) { sw = sh * tr; sx = (src.width - sw) / 2; } else { sh = sw / tr; sy = (src.height - sh) / 2; } x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); return c.toDataURL('image/png'); },
    resize() { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < .9 ? 38 : 30; camera.updateProjectionMatrix(); },
    frame(boxed) { if (!window.gsap) return; const t = boxed ? 1.3 : .95, f = boxed ? 1.5 : 1; const off = camera.position.clone().sub(controls.target); const sph = new THREE.Spherical().setFromVector3(off); const r0 = sph.radius, r1 = clamp(frameBase * f, 4.2, 9.5); const o = { k: 0, y0: controls.target.y }; gsap.to(o, { k: 1, duration: .9, ease: 'power3.inOut', onUpdate: () => { controls.target.y = o.y0 + (t - o.y0) * o.k; sph.radius = r0 + (r1 - r0) * o.k; camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); } }); },
    renderNow() { controls.update(); renderer.render(scene, camera); },
    pause: false
  };
  applyDough(); buildCoat(); buildSurface(); buildTop(); setClip(0); placeFaces(); await setBoxArt('1147');
  api.resize();
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(container);
  new ResizeObserver(() => api.resize()).observe(container);
  let idleT = 0; controls.addEventListener('start', () => { controls.autoRotate = false; idleT = 0; });
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible || api.pause || document.hidden) return;
    const dt = clock.getDelta(); idleT += dt; if (!reduced && !controls.autoRotate && idleT > 6 && !api.cutOn) controls.autoRotate = true;
    controls.update(); renderer.render(scene, camera);
  });
  window.addEventListener('pointerdown', () => { }, { passive: true });
  return api;
}
