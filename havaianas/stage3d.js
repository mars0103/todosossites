import * as THREE from 'three';

/* Palco 3D do Hava Studio: chinelo e pins viram volumes de verdade (camadas empilhadas a partir das fotos recortadas),
   com sombra, brilho metálico que varre a peça e câmera que acompanha o mouse. */
const WD = 10, HD = 10.6;           // tamanho do palco em unidades
const BASE_W = WD * 0.62, LAYERS = 14, STEP = 0.03;
const TOP = 0.05;          // altura do topo do chinelo

const el = document.getElementById('stage');
const canvas = document.createElement('canvas'); canvas.id = 'stage3d'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;cursor:grab';
el.insertBefore(canvas, document.getElementById('pinsLayer'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(28, 1 / 1.06, 1, 100);
const world = new THREE.Group(); scene.add(world);

const loader = new THREE.TextureLoader();
const texCache = {}, shCache = {}, hitCache = {};
function tex(src, vivid) {
  const key = src + (vivid || '');
  return texCache[key] || (texCache[key] = new Promise((res) => {
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
      x.filter = vivid ? 'saturate(1.55) contrast(1.1) brightness(1.06)' : 'saturate(1.18) contrast(1.04)'; x.drawImage(im, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; res(t);
    }; im.src = src;
  }));
}
function blurSil(img, blur, pad) {
  const w = 256, h = Math.round(256 * img.height / img.width), c = document.createElement('canvas'), P = pad;
  c.width = w + P * 2; c.height = h + P * 2; const x = c.getContext('2d');
  const s = document.createElement('canvas'); s.width = w; s.height = h; const sx = s.getContext('2d'); sx.drawImage(img, 0, 0, w, h); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, w, h);
  x.filter = 'blur(' + blur + 'px)'; x.drawImage(s, P, P); return { tex: new THREE.CanvasTexture(c), k: (w + P * 2) / w };
}
function avg(img) {
  const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
  const d = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  n = n || 1; return new THREE.Color(r / n / 255, g / n / 255, b / n / 255);
}
function hitMap(img) {
  const k = img.src; if (hitCache[k]) return hitCache[k];
  const c = document.createElement('canvas'); c.width = 48; c.height = Math.max(8, Math.round(48 * img.height / img.width)); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
  return (hitCache[k] = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
}

/* brilho que varre a peça (aditivo) */
const glintMat = (map, power) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, t: { value: 0 }, power: { value: power } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D map; uniform float t; uniform float power; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a; float p = vUv.x * 0.8 + vUv.y * 0.6; float band = max(0.0, 1.0 - abs(p - t) * 5.0); band = band * band; float g = band * power * a; gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * g, g); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
});

/* ---------- base ---------- */
let baseGroup = new THREE.Group(); world.add(baseGroup);
let baseId = -1, baseH = BASE_W * 1.25;
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.x = -Math.PI / 2; return m; }

async function setBase(c, imgEl) {
  const t = await tex(c.img); const w = BASE_W, h = w * imgEl.naturalHeight / imgEl.naturalWidth; baseH = h;
  const g = new THREE.Group();
  const sh = blurSil(imgEl, 9, 24); const shMesh = plane(w * sh.k, h * sh.k, new THREE.MeshBasicMaterial({ map: sh.tex, transparent: true, opacity: 0.22, depthWrite: false })); shMesh.position.set(0.08, 0.001, 0.14); g.add(shMesh);
  const top = plane(w, h, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 })); top.position.y = TOP + 0.002; g.add(top);
  // brilho de borracha por cima
  
  const old = baseGroup; world.add(g); baseGroup = g; baseId = c.id;
  g.scale.setScalar(0.001); g.rotation.y = -0.5;
  gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(1.6)' }); gsap.to(g.rotation, { y: 0, duration: 0.8, ease: 'power3.out' });
  gsap.to(old.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25, ease: 'power2.in', onComplete: () => { world.remove(old); old.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } });
}


/* ---------- correia: onde os pins podem grudar (coordenadas da foto, 0..1) ---------- */
const ARMS = [
  [[.31,.22],[.17,.33],[.08,.46]], [[.31,.22],[.42,.33],[.46,.46]],
  [[.69,.22],[.58,.33],[.54,.46]], [[.69,.22],[.83,.33],[.92,.46]]
];
const STRAP_R = 0.2;   // folga lateral em unidades do palco
function w3(u, v) { return [(u - 0.5) * BASE_W, (v - 0.5) * baseH]; }
function nearest(x, y) {   // x,y em 0..1 do palco -> ponto mais perto da correia
  const px = (x - 0.5) * WD, pz = (y - 0.5) * HD; let best = null;
  ARMS.forEach((arm) => { for (let i = 0; i < arm.length - 1; i++) {
    const a = w3(arm[i][0], arm[i][1]), b = w3(arm[i + 1][0], arm[i + 1][1]), dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))), cx = a[0] + dx * t, cz = a[1] + dz * t, dd = Math.hypot(px - cx, pz - cz);
    if (!best || dd < best.d) best = { d: dd, cx, cz, px, pz };
  } });
  return best;
}
function snap(x, y) {
  const b = nearest(x, y), k = b.d > STRAP_R ? STRAP_R / b.d : 1;
  return { x: (b.cx + (b.px - b.cx) * k) / WD + 0.5, y: (b.cz + (b.pz - b.cz) * k) / HD + 0.5 };
}
function spots() {
  const o = []; [0.3, 0.62].forEach((t) => ARMS.forEach((arm) => {
    const a = w3(arm[0][0], arm[0][1]), m = w3(arm[1][0], arm[1][1]), e = w3(arm[2][0], arm[2][1]), s = t * 2, p = s < 1 ? [a[0] + (m[0] - a[0]) * s, a[1] + (m[1] - a[1]) * s] : [m[0] + (e[0] - m[0]) * (s - 1), m[1] + (e[1] - m[1]) * (s - 1)];
    o.push({ x: p[0] / WD + 0.5, y: p[1] / HD + 0.5 });
  })); return o;
}

/* ---------- pins ---------- */
const pins = [];   // {it, g, ...}
const METAL = /dourado|vini|aço|prata|gold|rose gold/i;
async function addPin(it, imgEl) {
  const t = await tex(it.data.img, 'v');
  const w = 1, h = imgEl.naturalHeight / imgEl.naturalWidth;
  const metal = it.data.cat === 'metal' || METAL.test(it.data.nome + ' ' + (it.data.cor || '')), col = avg(imgEl), side = col.clone().multiplyScalar(metal ? 0.78 : 0.6);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const N = it.data.cat === 'pins' ? 6 : 4, th = it.data.cat === 'pins' ? 0.028 : 0.022;
  const sh = blurSil(imgEl, 6, 16); const shM = plane(sh.k, h * sh.k, new THREE.MeshBasicMaterial({ map: sh.tex, transparent: true, opacity: 0.42, depthWrite: false })); shM.position.set(0.05, 0.001, 0.07); g.add(shM);
  const outline = plane(1.12, h * 1.12, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, color: 0xFB373C })); outline.position.y = 0.0005; outline.visible = false; g.add(outline);
  for (let i = 0; i < N; i++) {
    const k = N > 1 ? i / (N - 1) : 1, c = side.clone().lerp(new THREE.Color(1, 1, 1), 0);
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, color: c.clone().multiplyScalar(0.7 + 0.3 * k) });
    const p = plane(w, h, m); p.position.y = 0.004 + i * th; body.add(p);
  }
  const topM = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 });
  const tp = plane(w, h, topM); tp.position.y = 0.004 + N * th; body.add(tp);
  const gl = plane(w, h, glintMat(t, metal ? 1.0 : it.data.cat === 'pins' ? 0.65 : 0.4)); gl.position.y = tp.position.y + 0.003; body.add(gl);
  tp.userData.pin = it; body.userData.hit = hitMap(imgEl); body.userData.ratio = h;
  const rec = { it, g, body, outline, glint: gl.material, tp, h, top: tp.position.y, metal, hit: body.userData.hit, tilt: 0 };
  pins.push(rec); it.m = rec; world.add(g); place(rec);
  g.userData.rec = rec;
  // cai do alto e encaixa
  const s = rec.sc; body.position.y = 4; body.scale.setScalar(1.5);
  gsap.to(body.position, { y: 0, duration: 0.55, ease: 'bounce.out' }); gsap.to(body.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' });
  stack();
}
function stack() { pins.forEach((r, i) => { r.layer = i; r.g.position.y = TOP + 0.01 + i * 0.12 + (r.it === selIt ? 0.15 : 0); }); }
function place(r) {
  const it = r.it, sc = it.wf * WD;   // largura em unidades
  r.sc = sc; r.g.scale.set(sc, 1, sc);
  r.g.position.x = (it.x - 0.5) * WD; r.g.position.z = (it.y - 0.5) * HD; r.g.rotation.y = -it.r * Math.PI / 180;
  r.body.scale.y = 1;
}
function updatePin(it) { if (it.m) { place(it.m); stack(); } }
function removePin(it, done) {
  const r = it.m; if (!r) { done && done(); return; }
  const i = pins.indexOf(r); if (i >= 0) pins.splice(i, 1); stack();
  gsap.to(r.body.position, { y: 3, duration: 0.35, ease: 'power2.in' }); gsap.to(r.body.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.35, ease: 'power2.in', onComplete: () => { world.remove(r.g); done && done(); } });
  it.m = null;
}
let selIt = null;
function select(it) { selIt = it; pins.forEach((r) => { r.outline.visible = r.it === it; }); stack(); }

/* ---------- câmera e ponteiro ---------- */
const st = { yaw: 0, pitch: 0.2, ty: 0, tp: 0.2, mx: 0, my: 0, drag: false };
function frame() {
  const d = 16.5, y = st.yaw, p = st.pitch;
  cam.position.set(Math.sin(y) * Math.sin(p) * d, Math.cos(p) * d, Math.cos(y) * Math.sin(p) * d + 0.8);
  cam.lookAt(0, 0, 0.5);
}
function size() { const r = el.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
new ResizeObserver(size).observe(el); size();

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hp = new THREE.Vector3();
function setRay(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
function toStage(cx, cy, y) { setRay(cx, cy); pl.constant = -(y == null ? TOP : y); if (!ray.ray.intersectPlane(pl, hp)) return { x: 0.5, y: 0.5 }; return { x: hp.x / WD + 0.5, y: hp.z / HD + 0.5 }; }
function pick(cx, cy) {
  setRay(cx, cy); const tops = pins.map((r) => r.tp), hits = ray.intersectObjects(tops, false);
  for (const h of hits) {
    const r = pins.find((q) => q.tp === h.object), m = r.hit, u = Math.min(m.w - 1, Math.max(0, Math.floor(h.uv.x * m.w))), v = Math.min(m.h - 1, Math.max(0, Math.floor((1 - h.uv.y) * m.h)));
    if (m.d[(v * m.w + u) * 4 + 3] > 40) return r.it;
  }
  return null;
}
const api = { onPick: null, onMove: null, onDrop: null };
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  const it = pick(e.clientX, e.clientY);
  if (it) {
    api.onPick && api.onPick(it);
    const s0 = toStage(e.clientX, e.clientY, it.m.g.position.y), ox = it.x - s0.x, oy = it.y - s0.y; let fora = false;
    canvas.style.cursor = 'grabbing';
    const mv = (ev) => { const s = toStage(ev.clientX, ev.clientY, it.m.g.position.y), r = canvas.getBoundingClientRect(); it.x = Math.min(1, Math.max(0, s.x + ox)); it.y = Math.min(1, Math.max(0, s.y + oy)); fora = ev.clientX < r.left - 30 || ev.clientX > r.right + 30 || ev.clientY < r.top - 30 || ev.clientY > r.bottom + 30; if (!fora) { const q = snap(it.x, it.y); it.x = q.x; it.y = q.y; } place(it.m); it.m.body.visible = true; it.m.g.visible = !fora || true; api.onMove && api.onMove(it, fora); };
    const up = () => { canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.style.cursor = 'default'; api.onDrop && api.onDrop(it, fora); gsap.fromTo(it.m.body.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1,.4)' }); };
    canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  } else {
    api.onPick && api.onPick(null);
  }
});
canvas.addEventListener('dblclick', () => { gsap.to(st, { yaw: 0, pitch: 0.2, duration: 0.7, ease: 'power3.out' }); });

const clock = new THREE.Clock(); let vis = true;
new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(el);
function loop() {
  requestAnimationFrame(loop); if (!vis) return;
  const t = clock.getElapsedTime();
  if (baseGroup.userData.glint) baseGroup.userData.glint.uniforms.t.value = ((t * 0.18) % 2.6) - 0.6;
  pins.forEach((r, i) => { r.glint.uniforms.t.value = ((t * 0.35 + i * 0.47) % 3.2) - 0.8; if (r.it === selIt) r.outline.material.opacity = 1; });
  frame(); renderer.render(scene, cam); if (api.onFrame) api.onFrame();
}
frame(); loop();

const pv = new THREE.Vector3();
function project(it) {
  if (!it || !it.m) return null; const r = it.m.g, h = it.m.h * r.scale.x * 0.5;
  pv.set(r.position.x, r.position.y, r.position.z - h - 0.2).project(cam);
  const b = canvas.getBoundingClientRect(); return { x: (pv.x * 0.5 + 0.5) * b.width, y: (-pv.y * 0.5 + 0.5) * b.height };
}
function snapshot() {
  const prev = selIt; pins.forEach((r) => { r.outline.visible = false; }); const sy = st.yaw, sp = st.pitch; st.yaw = 0; st.pitch = 0.2; st.mx = 0; frame();
  renderer.render(scene, cam); const url = canvas.toDataURL('image/png'); st.yaw = sy; st.pitch = sp; pins.forEach((r) => { r.outline.visible = r.it === prev; }); return url;
}
function clear() { pins.slice().forEach((r) => removePin(r.it)); }

Object.assign(api, { snap, spots, project, setBase, addPin, updatePin, removePin, select, toStage, snapshot, clear, pins, canvas });
window.Stage3D = api; window.dispatchEvent(new Event('stage3d'));
