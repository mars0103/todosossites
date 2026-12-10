/* Conceito Coca-Cola 3D: a geladeirinha.
   Cena Three.js no estilo toon (cores chapadas + contorno preto) usando o mini_fridge.glb.
   Jornada: hero > como funciona > abrir a geladeira > escolher > pagar > abrir a lata > servir. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const bodyTex = new THREE.TextureLoader().load('models/body.png'); bodyTex.flipY = false; bodyTex.colorSpace = THREE.SRGBColorSpace; bodyTex.anisotropy = 8;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REDUZIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const brl = v => 'R$ ' + v.toFixed(2).replace('.', ',');
const gsap = window.gsap;

/* ---------- dados ---------- */
const FLAVORS = [
  { id: 'coca',    n: 1, nome: 'Coca-Cola',      cor: '#E61D2B', liq: 0x3a1a0e, foam: 0xf3e1c3, frase: 'O sabor de sempre, geladinho.' },
  { id: 'zero',    n: 2, nome: 'Coca-Cola Zero', cor: '#2a2a2e', liq: 0x2b130a, foam: 0xece0cc, frase: 'Mesmo gelo, zero açúcar.' },
  { id: 'laranja', n: 3, nome: 'Fanta Laranja',  cor: '#FF8A00', liq: 0xff9a1f, foam: 0xffe4bb, frase: 'Laranja que vira festa no copo.' },
  { id: 'uva',     n: 4, nome: 'Fanta Uva',      cor: '#7B3FB0', liq: 0x6a2d9c, foam: 0xe9d3f7, frase: 'Roxinha, doce e geladíssima.' },
  { id: 'sprite',  n: 5, nome: 'Sprite',         cor: '#22B35A', liq: 0xd9f3e0, foam: 0xffffff, frase: 'Limão que estala na língua.' },
  { id: 'kuat',    n: 6, nome: 'Kuat Guaraná',   cor: '#1E8A47', liq: 0xdf9f25, foam: 0xf8e8c6, frase: 'Guaraná de verdade, na gelada.' }
];
const SHELF = [[-0.75, 0.64], [-0.53, -0.655], [-0.865, -0.485], [-0.58, 0.295], [-0.555, -0.215], [-0.86, 0.05]];
const ORDER = [5, 2, 0, 3, 4, 1];             // posição da prateleira de cada sabor
const FLOOR = [[-0.575, 0.635], [-0.67, -0.56], [-0.53, -0.1], [-0.78, 0.275]];
const SHELF_Y = 1.24, FLOOR_Y = 0.3;

const S = { cold: 0, coldT: 0, fase: 'intro', pose: 'hero', sel: null, pago: 0, doorOpen: false, mouse: { x: 0, y: 0 }, t: 0 };
const toastEl = $('#toast'); let toastTm;
const toast = m => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(() => toastEl.classList.remove('on'), 2200); };

/* ---------- renderizador ---------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const ambient = new THREE.AmbientLight(0xffffff, 1.35); scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(4, 7, 6); scene.add(sun);

/* gradiente de 3 tons para o visual toon */
const grad = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
const INK = new THREE.MeshBasicMaterial({ color: 0x15100f });
const INKB = new THREE.MeshBasicMaterial({ color: 0x15100f, side: THREE.BackSide });
const hull = (geo, grow = 1.06, y = 0) => { const m = new THREE.Mesh(geo, INKB); m.scale.setScalar(grow); m.position.y = y; return m; };

/* ---------- fontes e logo para as texturas ---------- */
const fontsReady = Promise.all([document.fonts.load('700 100px Fredoka'), document.fonts.load('600 40px Fredoka')]).catch(() => {});
async function logoImg(color) {
  const t = await (await fetch('img/logo-coca.svg')).text();
  const svg = t.replace('<svg ', '<svg width="615" height="193" ').replace(/fill="#e61d2b"/i, `fill="${color}"`);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const im = new Image(); im.src = url; await im.decode(); return im;
}

/* ---------- rótulos desenhados à mão ---------- */
const TW = 1024, TH = 510;
function txt(c, t, x, y, size, fill, stroke = '#15100f', lw = 14, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.font = `700 ${size}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = stroke; c.strokeText(t, 0, 0); c.fillStyle = fill; c.fillText(t, 0, 0); c.restore();
}
function circ(c, x, y, r, fill, lw = 8) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = '#15100f'; c.stroke(); }
function leaf(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * .6, -s * .7, s * 1.2, 0); c.quadraticCurveTo(s * .6, s * .7, 0, 0); c.fillStyle = '#4fcf5c'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#15100f'; c.stroke(); c.restore(); }
function slice(c, x, y, r, col, inner) { circ(c, x, y, r, col, 9); circ(c, x, y, r * .8, inner, 0); c.strokeStyle = col; c.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8); c.stroke(); } circ(c, x, y, r, 'rgba(0,0,0,0)', 9); }
function wave(c, y, col) { c.beginPath(); c.moveTo(-600, y); for (let x = -600; x <= TW + 600; x += 8) c.lineTo(x, y + Math.sin(x / 70) * 22); c.lineTo(TW + 600, 1200); c.lineTo(-600, 1200); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 8; c.strokeStyle = '#15100f'; c.stroke(); }

function drawLabel(f, logoW, cx) {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
  c.fillStyle = f.cor; c.fillRect(0, 0, TW, TH);
  // faixa de brilho
  c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, 0, TW, 40);
  const draw = x => {
    c.save(); c.beginPath(); c.rect(x - 256, 0, 512, TH); c.clip(); c.translate(x, TH / 2); c.scale(.74, .74); c.translate(-x, -170);
    if (f.id === 'coca') {
      wave(c, 220, '#fff'); c.drawImage(logoW, x - 190, 70, 380, 119);
      txt(c, 'GELADINHA', x, 285, 52, '#E61D2B', '#15100f', 12);
    } else if (f.id === 'zero') {
      wave(c, 235, '#E61D2B'); c.drawImage(logoW, x - 170, 38, 340, 107);
      txt(c, 'ZERO', x, 190, 96, '#fff', '#E61D2B', 18); txt(c, 'sem açúcar', x, 290, 40, '#fff', '#15100f', 10);
    } else if (f.id === 'laranja') {
      slice(c, x + 130, 235, 70, '#ff9a1f', '#ffd27a'); leaf(c, x - 40, 70, 60, -.5);
      txt(c, 'Fanta', x - 10, 150, 130, '#fff', '#1b4fd8', 20, -.07); txt(c, 'laranja', x - 70, 262, 58, '#FFE27A', '#15100f', 12, -.07);
    } else if (f.id === 'uva') {
      [[x + 90, 250], [x + 150, 225], [x + 120, 190], [x + 60, 215], [x + 175, 270]].forEach(p => circ(c, p[0], p[1], 36, '#5b2a86', 8)); leaf(c, x + 120, 150, 54, -.9);
      txt(c, 'Fanta', x - 10, 140, 130, '#fff', '#2a1050', 20, -.07); txt(c, 'uva', x - 90, 262, 62, '#FFE27A', '#15100f', 12, -.07);
    } else if (f.id === 'sprite') {
      slice(c, x + 140, 245, 62, '#ffe94a', '#fff6b0'); slice(c, x - 150, 80, 44, '#a6f06a', '#e9ffd0');
      txt(c, 'Sprite', x - 20, 150, 120, '#fff', '#0a6a32', 20, -.05); txt(c, 'limão', x - 70, 262, 56, '#ffe94a', '#15100f', 12, -.05);
    } else if (f.id === 'kuat') {
      circ(c, x - 150, 250, 34, '#e0382e', 8); circ(c, x + 160, 90, 28, '#e0382e', 8); leaf(c, x + 140, 250, 50, -.4);
      txt(c, 'KUAT', x, 140, 130, '#FFD23F', '#15100f', 20, -.04); txt(c, 'guaraná', x - 10, 262, 60, '#fff', '#15100f', 12, -.04);
    }
    c.restore();
  };
  draw(cx); draw(cx - TW / 2 * 0); draw(cx - TW); draw(cx + TW);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping; return tex;
}

/* ---------- a lata no estilo do modelo ---------- */
const R = 0.16, BH = 0.5, CAN_H = 0.05 + BH + 0.07;
const silver = toon({ color: 0xe4eaef }), silver2 = toon({ color: 0xc3ccd4 });
/* contorno que acompanha o formato da lata: o mesmo perfil, empurrado para fora pelas normais */
function outlineOf(geo, t) {
  const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
  return new THREE.Mesh(g, INKB);
}
const frostTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${(.5 + Math.random() * .5).toFixed(2)})`; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 7, 0, 7); c.fill(); }
  for (let i = 0; i < 60; i++) { c.clearRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 26, 6 + Math.random() * 18); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const PROFILE = [[0, 0], [.76, 0], [.9, .018], [.98, .06], [1, .09], [1, 1 - .13], [.92, 1 - .08], [.82, 1 - .03], [.82, 1], [0, 1]];
function makeCan(f, logoW) {
  const g = new THREE.Group(); g.userData.f = f;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, BH, 48, 1, true), toon({ map: drawLabel(f, logoW, TW / 2) }));
  body.position.y = 0.05 + BH / 2; body.rotation.y = Math.PI; g.add(body);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(R * .8, R * .96, 0.05, 40), silver); bot.position.y = 0.025; g.add(bot);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(R * .84, R, 0.07, 40), silver); top.position.y = 0.05 + BH + 0.035; g.add(top);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * .72, R * .72, 0.02, 40), silver2); lid.position.y = CAN_H + 0.008; g.add(lid);
  const tab = new THREE.Group(); tab.position.set(0, CAN_H + 0.025, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 8, 20), silver2); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0, 0.05); tab.add(ring);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.11), silver2); bar.position.set(0, 0, -0.015); tab.add(bar); g.add(tab); g.userData.tab = tab;
  const lathe = new THREE.LatheGeometry(PROFILE.map(q => new THREE.Vector2(q[0] * R, q[1] * CAN_H)), 40);
  g.add(outlineOf(lathe, 0.016));
  const frost = new THREE.Mesh(lathe, new THREE.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0, depthWrite: false, color: 0xe8f6ff }));
  frost.scale.setScalar(1.012); frost.renderOrder = 2; g.add(frost); g.userData.frost = frost;
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), toon({ color: f.foam })); foam.scale.set(1, .4, 1); foam.position.y = CAN_H + 0.015; foam.visible = false; g.add(foam); g.userData.foam = foam;
  g.userData.hit = body;
  return g;
}

/* ---------- planta no estilo toon: folhas grossas, bem desenhadas ---------- */
function makePlant() {
  const g = new THREE.Group(); g.position.set(-0.52, 2.55, 0.45);
  const greens = [0x3fbf5a, 0x5fd36e, 0x2fa04c, 0x7be08a];
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(.5, .15, .6, .75, 0, 1.25); leafShape.bezierCurveTo(-.6, .75, -.5, .15, 0, 0);
  const lg = new THREE.ExtrudeGeometry(leafShape, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 12 }); lg.translate(0, 0, -.025);
  const lo = outlineOf(lg, .035).geometry;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + (i % 2) * .3, tilt = .45 + (i % 3) * .28, s = .42 + ((i * 37) % 10) / 10 * .22 + (i < 4 ? .2 : 0);
    const holder = new THREE.Group(); holder.rotation.set(0, a, 0);
    const lean = new THREE.Group(); lean.rotation.x = tilt; holder.add(lean);
    const leaf = new THREE.Mesh(lg, toon({ color: greens[i % 4], side: THREE.DoubleSide })); leaf.scale.setScalar(s);
    const ink = new THREE.Mesh(lo, INKB); ink.scale.setScalar(s); lean.add(leaf, ink);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(.018, 1.0, .02), toon({ color: 0x1f7a37 })); vein.position.set(0, .62 * s, .045); vein.scale.y = s; lean.add(vein);
    g.add(holder);
  }
  return g;
}

/* ---------- carregamento ---------- */
const world = new THREE.Group(); scene.add(world);
const fridgeG = new THREE.Group(); world.add(fridgeG);
const fridgeIn = new THREE.Group(); fridgeIn.position.set(0.125, 0, 0); fridgeG.add(fridgeIn); fridgeG.rotation.y = Math.PI / 2;
let winPivot, cans = [], lowCans = [], glassG = null;
const fill = $('#sp-fill');

// chão arredondado
const floorMats = [];
{
  const f = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), toon({ color: 0xffe9f4 })); f.position.y = -0.07; world.add(f); floorMats.push([f.material, new THREE.Color(0xffe9f4), new THREE.Color(0xd2ecff)]);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), toon({ color: 0xf5b6d6 })); ring.scale.set(1.012, .94, 1.012); floorMats.push([ring.material, new THREE.Color(0xf5b6d6), new THREE.Color(0x9fd3f7)]); ring.position.y = -0.07; world.add(ring);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.145, 64), toon({ color: 0xfff3c4 })); inner.position.y = -0.068; world.add(inner); floorMats.push([inner.material, new THREE.Color(0xfff3c4), new THREE.Color(0xeaf7ff)]);
}

async function carrega() {
  await fontsReady; fill.style.width = '25%';
  const [logoW, logoR, gltf] = await Promise.all([logoImg('#ffffff'), logoImg('#E61D2B'), new GLTFLoader().loadAsync('models/mini_fridge.glb', e => { if (e.total) fill.style.width = (25 + 55 * e.loaded / e.total) + '%'; })]);
  fill.style.width = '85%';
  const model = gltf.scene; fridgeIn.add(model);
  let wm = null;
  model.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    if (/^Cylinder/.test(o.name)) { o.visible = false; return; }
    if (o.name === 'Plant_Outline_0' || o.name === 'Leafs_Outline_0') { o.visible = false; return; }
    if (m.name === 'Outline') { o.material = new THREE.MeshBasicMaterial({ color: 0x15100f, side: m.side }); return; }
    if (o.name.startsWith('Window')) { wm = o; o.material = new THREE.MeshBasicMaterial({ map: m.map, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }); return; }
    if (o.name === 'Plant_Alpha_0' || o.name === 'Leafs_Alpha_0') { o.visible = false; return; }
    o.material = toon({ map: m.name === 'MiniFridgeBody' ? bodyTex : m.map, side: m.side, transparent: false, alphaTest: m.name === 'Alpha' ? 0.5 : 0 });
  });
  fridgeIn.add(makePlant());
  winPivot = new THREE.Group(); winPivot.position.set(-1.16, 0, 0.8); fridgeIn.add(winPivot); winPivot.attach(wm);
  // latas
  FLAVORS.forEach((f, i) => {
    const c = makeCan(f, logoW); c.userData.i = i; c.userData.state = 'orbit'; c.userData.seed = Math.random() * 6.28; c.userData.sp = ORDER[i];
    c.scale.setScalar(0.95); world.add(c); cans.push(c);
  });
  // latas decorativas no fundo da geladeira
  FLOOR.forEach((p, i) => { const c = makeCan(FLAVORS[(i * 2 + 1) % 6], logoW); c.position.set(p[0], FLOOR_Y, p[1]); c.rotation.y = -Math.PI / 2; fridgeIn.add(c); lowCans.push(c); c.visible = false; });
  S.logoR = logoR;
  fill.style.width = '100%';
}

/* ---------- câmera por seção ---------- */
const POSES = {
  hero:      { px: 2.6, py: 2.7, pz: 8.8, lx: 0, ly: 1.45, lz: 0, ox: -2.0 },
  como:      { px: 7.6, py: 2.5, pz: 4.6, lx: 0, ly: 1.45, lz: 0, ox: 2.1 },
  geladeira: { px: 0.2, py: 1.75, pz: 6.3, lx: 0, ly: 1.5, lz: 0, ox: 0 },
  stage:     { px: 0.4, py: 2.1, pz: 10.2, lx: 0.1, ly: 1.2, lz: 1.4, ox: 0.2 }
};
const cam = { ...POSES.hero };
function goPose(name, dur = 1.4) { S.pose = name; gsap.to(cam, { ...POSES[name], duration: REDUZIDO ? .01 : dur, ease: 'power3.inOut', overwrite: true }); }
const _r = new THREE.Vector3(), _d = new THREE.Vector3();
function aplicaCamera() {
  const w = innerWidth, aspect = w / innerHeight; camera.aspect = aspect;
  const wide = clamp(aspect / 1.6, .55, 1.4);
  let px = cam.px, py = cam.py, pz = cam.pz, lx = cam.lx, ly = cam.ly, lz = cam.lz;
  px += S.mouse.x * 0.35; py += -S.mouse.y * 0.18;
  camera.position.set(px, py, pz); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld();
  _r.set(1, 0, 0).applyQuaternion(camera.quaternion); const ox = cam.ox * (innerWidth > 900 ? 1 : 0);
  camera.position.addScaledVector(_r, ox); const t = new THREE.Vector3(lx, ly, lz).addScaledVector(_r, ox); camera.lookAt(t);
  camera.fov = aspect < 1 ? 46 : 32; camera.updateProjectionMatrix();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); }
addEventListener('resize', resize); resize();

/* ---------- posição das latas ---------- */
const orbitPos = (c, t) => { const i = c.userData.i, a = i * Math.PI / 3 + t * .32, r = 3.1 + Math.sin(t * .6 + i) * .25; return new THREE.Vector3(Math.cos(a) * r, 1.45 + Math.sin(t * .9 + i * 1.3) * .35, Math.sin(a) * r * .9 + .4); };
function shelfWorld(c) { const p = SHELF[c.userData.sp]; const v = new THREE.Vector3(p[0], SHELF_Y, p[1]); return fridgeIn.localToWorld(v); }
const shelfYaw = () => fridgeG.rotation.y - Math.PI / 2;

const hoverCan = { c: null };
function atualizaLatas(t) {
  cans.forEach(c => {
    const u = c.userData;
    if (u.state === 'orbit') { c.position.copy(orbitPos(c, t)); c.rotation.y = t * .8 + u.seed; c.rotation.z = Math.sin(t * 1.2 + u.seed) * .25; c.scale.setScalar(.95); }
    else if (u.state === 'shelf') {
      c.position.copy(shelfWorld(c)); c.rotation.set(0, shelfYaw(), 0);
      const hv = hoverCan.c === c && S.fase === 'geladeira'; const s = hv ? 1.08 : 1; c.scale.lerp(new THREE.Vector3(s, s, s), .2); if (hv) c.position.y += 0.06 + Math.sin(t * 8) * .01;
    }
  });
}

/* ---------- porta e latas entrando ---------- */
function abrePorta() {
  if (S.doorOpen) return; S.doorOpen = true; S.fase = 'abrindo'; $('#tip').textContent = 'Abrindo...';
  gsap.to(winPivot.rotation, { y: 1.95, duration: REDUZIDO ? .01 : 1.1, ease: 'power2.inOut' });
  lowCans.forEach((c, i) => { c.visible = true; if (!REDUZIDO) gsap.from(c.scale, { x: .01, y: .01, z: .01, duration: .5, delay: .6 + i * .1, ease: 'back.out(2)' }); });
  cans.forEach((c, i) => voaParaPrateleira(c, 1.0 + i * .16));
  setTimeout(() => { S.fase = 'geladeira'; $('#tip').textContent = 'Passe o mouse e clique numa latinha.'; $$('#flavors button').forEach(b => b.disabled = false); }, 1000 + 6 * 160 + 900);
}
function voaParaPrateleira(c, delay) {
  const u = c.userData; u.state = 'voando'; const from = c.position.clone(), o = { p: 0 }, sc = c.scale.x;
  gsap.to(o, { p: 1, duration: REDUZIDO ? .01 : 1.0, delay: REDUZIDO ? 0 : delay, ease: 'power2.inOut', onUpdate() {
    const to = shelfWorld(c); c.position.lerpVectors(from, to, o.p); c.position.y += Math.sin(o.p * Math.PI) * 1.1;
    c.rotation.y += (shelfYaw() - c.rotation.y) * .08; c.rotation.z *= .92; c.scale.setScalar(sc + (1 - sc) * o.p);
  }, onComplete() { u.state = 'shelf'; } });
}

/* ---------- partículas ---------- */
const bits = [];
const sphG = new THREE.SphereGeometry(1, 10, 8);
function bit(pos, vel, size, color, life = 1.4, grav = -9) { const m = new THREE.Mesh(sphG, toon({ color })); m.scale.setScalar(size); m.position.copy(pos); scene.add(m); bits.push({ m, v: vel, life, max: life, grav, size }); }
function atualizaBits(dt) { for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { scene.remove(b.m); b.m.material.dispose(); bits.splice(i, 1); continue; } b.v.y += b.grav * dt; b.m.position.addScaledVector(b.v, dt); b.m.scale.setScalar(b.size * Math.min(1, b.life / b.max * 2)); } }
function fizz(pos, cor, n = 40, forca = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(.4, 1.6) * forca; bit(pos, new THREE.Vector3(Math.cos(a) * s * .6, rnd(2.2, 4.8) * forca, Math.sin(a) * s * .6), rnd(.025, .07), i % 3 ? cor : 0xffffff, rnd(.8, 1.5)); } }
function confete(pos) { const cs = [0xE61D2B, 0xFFD23F, 0x7BE0C3, 0xF58BC0, 0x8EC9FF]; for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28); bit(pos, new THREE.Vector3(Math.cos(a) * rnd(.5, 2.6), rnd(3, 6.5), Math.sin(a) * rnd(.5, 2.6)), rnd(.04, .09), cs[i % 5], rnd(1.2, 2.2), -7); } }

const proj = v => { const p = v.clone().project(camera); return { x: (p.x * .5 + .5) * innerWidth, y: (-p.y * .5 + .5) * innerHeight }; };
function flutua(t, v) { const p = proj(v), b = document.createElement('b'); b.textContent = t; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; $('#float').appendChild(b); gsap.fromTo(b, { scale: .3, opacity: 0, rotation: -8 }, { scale: 1, opacity: 1, rotation: 3, duration: .35, ease: 'back.out(3)' }); gsap.to(b, { y: -60, opacity: 0, duration: .6, delay: 1.1, ease: 'power1.in', onComplete: () => b.remove() }); }

/* ---------- interface: sabores ---------- */
const fl = $('#flavors');
FLAVORS.forEach(f => {
  const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.disabled = true; b.style.setProperty('--c', f.cor); if (f.id === 'sprite') b.classList.add('lt');
  b.innerHTML = `<b>${f.n}</b>${f.nome}`; b.addEventListener('click', () => escolhe(f)); li.appendChild(b); fl.appendChild(li);
});

/* ---------- escolher e pagar ---------- */
const card = $('#card'), cPay = $('#c-pay'), cAct = $('#c-actions');
const canOf = f => cans[FLAVORS.indexOf(f)];
function mostraCard(f) {
  $('#c-num').textContent = f.n; $('#c-num').style.setProperty('--c', f.cor); $('#c-nome').textContent = f.nome; $('#c-frase').textContent = f.frase;
  card.hidden = false; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
}
function escolhe(f) {
  if (S.fase !== 'geladeira') return; S.fase = 'pagando'; S.sel = f; S.frio = 0; S.seg = false; document.body.classList.add('lock'); $('#hud').classList.remove('on');
  const c = canOf(f); c.userData.state = 'pega'; c.userData.fx = c.position.clone(); const o0 = { p: 0 }, from0 = c.position.clone(), to0 = new THREE.Vector3(-0.35, 1.0, 3.3);
  gsap.to(o0, { p: 1, duration: REDUZIDO ? .01 : .8, ease: 'power3.inOut', onUpdate() { c.position.lerpVectors(from0, to0, o0.p); c.position.y += Math.sin(o0.p * Math.PI) * .6; c.scale.setScalar(.95 + .35 * o0.p); c.rotation.y += (0 - c.rotation.y) * .12; } });
  $('#c-frase').textContent = 'Segure o botão para gelar a latinha.';
  mostraCard(f); cPay.hidden = false; cAct.innerHTML = ''; $('#c-back').hidden = false; atualizaPay();
}
function atualizaPay() { $('#p-fill').style.width = clamp(S.frio * 100, 0, 100) + '%'; $('#p-txt').textContent = 'Temperatura: ' + Math.round(24 - 21 * clamp(S.frio, 0, 1)) + '°C'; }
const hold = $('#hold');
const seg = v => { if (S.fase !== 'pagando') return; S.seg = v; hold.classList.toggle('on', v); };
hold.addEventListener('pointerdown', e => { e.preventDefault(); seg(true); }); addEventListener('pointerup', () => seg(false)); hold.addEventListener('pointerleave', () => seg(false));
hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); seg(true); } }); hold.addEventListener('keyup', () => seg(false));
function gelando(dt) {
  if (S.fase !== 'pagando' || !S.sel) return; const c = canOf(S.sel);
  S.frio = clamp(S.frio + (S.seg ? dt / 1.8 : -dt / 3.5), 0, 1); atualizaPay(); S.coldT = S.frio; c.userData.frost.material.opacity = S.frio * .85;
  if (S.frio > .05 && Math.random() < S.frio * 1.2) bit(new THREE.Vector3(rnd(-4, 4), rnd(4, 5.2), rnd(-1, 4.5)), new THREE.Vector3(rnd(-.3, .3), -rnd(.5, 1.1), 0), rnd(.03, .07), 0xffffff, 4, -.12);
  if (S.seg) { c.rotation.z = Math.sin(S.t * 40) * .05; c.rotation.y += (0 - c.rotation.y) * .15; if (Math.random() < .6) { const p = c.position.clone().add(new THREE.Vector3(rnd(-.35, .35), rnd(.1, .7), rnd(-.35, .35))); bit(p, new THREE.Vector3(rnd(-.4, .4), rnd(.3, 1.2), rnd(-.4, .4)), rnd(.02, .045), Math.random() < .5 ? 0xffffff : 0x8EC9FF, rnd(.6, 1.1), -1.5); } }
  else c.rotation.z *= .9;
  if (S.frio >= 1) pagou();
}
function pagou() {
  if (S.fase !== 'pagando') return; S.fase = 'saindo'; const f = S.sel;
  cPay.hidden = true; $('#c-back').hidden = true; toast('Geladinha!'); S.coldT = 1; canOf(f).userData.frost.material.opacity = .85; const cc = canOf(f); fizz(cc.position.clone().add(new THREE.Vector3(0, .5, 0)), 0x8EC9FF, 24, .6);
  const c = cc, u = c.userData; u.state = 'fora'; goPose('stage', 1.5);
  const from = c.position.clone(), o = { p: 0 }, to = new THREE.Vector3(-1.8, 1.15, 3.2), ry0 = ((c.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  gsap.to(o, { p: 1, duration: REDUZIDO ? .01 : 1.3, ease: 'power2.inOut', onUpdate() { c.position.lerpVectors(from, to, o.p); c.position.y += Math.sin(o.p * Math.PI) * 1.3; c.scale.setScalar(1 + .9 * o.p); c.rotation.y = ry0 * (1 - o.p); c.rotation.z = 0; }, onComplete() { S.fase = 'fora'; $('#c-frase').textContent = 'Geladinha! Agora é só abrir.'; cAct.innerHTML = '<button class="btn red" id="b-abrir" type="button">Abrir a lata</button>'; $('#b-abrir').addEventListener('click', abreLata); } });
}
$('#c-back').addEventListener('click', () => { if (S.fase !== 'pagando') return; const c = canOf(S.sel); c.userData.state = 'shelf'; voltaGeladeira(); });
function voltaGeladeira() { S.coldT = 0; cans.forEach(c => { c.userData.frost.material.opacity = 0; }); S.fase = 'geladeira'; S.sel = null; card.hidden = true; document.body.classList.remove('lock'); $('#hud').classList.add('on'); goPose('geladeira', 1.2); $('#tip').textContent = 'Passe o mouse e clique numa latinha.'; }

/* ---------- abrir a lata ---------- */
function abreLata() {
  if (S.fase !== 'fora') return; S.fase = 'abrindo-lata'; cAct.innerHTML = ''; const c = canOf(S.sel), u = c.userData, f = S.sel;
  const topW = () => c.localToWorld(new THREE.Vector3(0, CAN_H + .05, 0));
  gsap.to(c.rotation, { x: .95, y: 0, z: 0, duration: .7, ease: 'back.out(1.6)' }); gsap.to(c.position, { x: -1.15, y: .95, z: 3.5, duration: .7, ease: 'power2.out' }); gsap.to(c.scale, { x: 2.1, y: 2.1, z: 2.1, duration: .7, ease: 'power2.out' });
  const tab = u.tab; gsap.to(tab.rotation, { x: -1.1, duration: .18 }); gsap.to(tab.position, { y: '+=.35', z: '+=.1', duration: .45, delay: .1, ease: 'power2.out' }); gsap.to(tab.scale, { x: .01, y: .01, z: .01, duration: .3, delay: .5 });
  const p = topW(); fizz(p, f.foam, 46, 1.1); flutua('PSSHT!', p.clone().add(new THREE.Vector3(.5, .3, 0)));
  u.foam.visible = true; gsap.fromTo(u.foam.scale, { x: .2, y: .1, z: .2 }, { x: 1, y: .45, z: 1, duration: .5, ease: 'back.out(2.5)' });
  setTimeout(() => { S.fase = 'aberta'; $('#c-frase').textContent = 'Aberta! Agora serve no copo.'; cAct.innerHTML = '<button class="btn mint" id="b-servir" type="button">Servir no copo</button>'; $('#b-servir').addEventListener('click', serve); }, 900);
}

/* ---------- copo e servir ---------- */
function makeGlass(f) {
  const g = new THREE.Group(); const H = 1.15, rt = .44, rb = .36;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(rb + .02, rb + .04, .1, 32), toon({ color: 0xd9eefc })); base.position.y = .05; g.add(base);
  const liqM = toon({ color: f.liq });
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(rt - .04, rb - .02, H - .2, 32), liqM); liq.geometry.translate(0, (H - .2) / 2, 0); liq.position.y = .1; liq.scale.y = .001; g.add(liq);
  const lh = new THREE.Mesh(liq.geometry, INKB); lh.scale.set(1.07, 1, 1.07); lh.position.y = .1; lh.scale.y = .001; g.add(lh);
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(rt - .04, rt - .04, .1, 32), toon({ color: f.foam })); foam.visible = false; g.add(foam);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, H, 32, 1, true), new THREE.MeshToonMaterial({ gradientMap: grad, color: 0xffffff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); shell.position.y = .1 + H / 2 - .0; g.add(shell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rt, .022, 8, 40), INK); rim.rotation.x = Math.PI / 2; rim.position.y = H + .1; g.add(rim);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(.05, H * .7, .02), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); hl.position.set(-.3, .1 + H * .5, .3); hl.rotation.y = -.7; g.add(hl);
  g.userData = { liq, lh, foam, H, bubs: [] };
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(sphG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); b.scale.setScalar(rnd(.014, .03)); b.visible = false; b.userData = { s: rnd(.2, .6), o: rnd(0, 1), x: rnd(-.25, .25), z: rnd(-.25, .25) }; g.add(b); g.userData.bubs.push(b); }
  return g;
}
const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), toon({ color: 0xffffff })); stream.visible = false; scene.add(stream);
let pour = null;
function serve() {
  if (S.fase !== 'aberta') return; S.fase = 'servindo'; cAct.innerHTML = ''; $('#c-frase').textContent = 'Servindo...';
  const f = S.sel, c = canOf(f), gp = new THREE.Vector3(.3, 0, 3.0);
  glassG = makeGlass(f); glassG.position.copy(gp); world.add(glassG); gsap.from(glassG.scale, { x: .01, y: .01, z: .01, duration: .5, ease: 'back.out(2)' });
  stream.material.color.setHex(f.liq);
  gsap.to(c.rotation, { x: 0, duration: .5 }); gsap.to(c.scale, { x: 1.85, y: 1.85, z: 1.85, duration: .5 });
  const from = c.position.clone(), fromZ = c.rotation.z, to = new THREE.Vector3(gp.x + .56, 2.2, gp.z), o = { p: 0 };
  gsap.to(o, { p: 1, duration: .9, ease: 'power2.inOut', onUpdate() { c.position.lerpVectors(from, to, o.p); c.rotation.z = fromZ + (1.95 - fromZ) * o.p; c.rotation.y += (0 - c.rotation.y) * .1; } });
  gsap.delayedCall(1.0, () => {
    const U = glassG.userData, fillO = { v: 0 }; stream.visible = true; U.bubs.forEach(b => b.visible = true);
    pour = { c, gp, o: fillO };
    gsap.to(fillO, { v: 1, duration: REDUZIDO ? .1 : 3, ease: 'power1.inOut', onUpdate() { U.liq.scale.y = Math.max(.001, fillO.v); U.lh.scale.y = Math.max(.001, fillO.v); U.foam.visible = fillO.v > .85; U.foam.position.y = .1 + (U.H - .2) * fillO.v + .04; c.rotation.z = 1.95 + fillO.v * .25; },
      onComplete() { stream.visible = false; pour = null; fimServir(); } });
  });
}
function fimServir() {
  S.fase = 'fim'; const c = canOf(S.sel), U = glassG.userData, gp = glassG.position;
  gsap.to(c.rotation, { z: 0, duration: .6, ease: 'power2.inOut' }); gsap.to(c.position, { x: gp.x - 1.5, y: 1.2, z: gp.z - .3, duration: .7, ease: 'power2.inOut' });
  const pt = gp.clone().add(new THREE.Vector3(0, 1.5, 0)); flutua('SAÚDE!', pt.clone().add(new THREE.Vector3(0, .7, 0))); confete(pt);
  $('#c-frase').textContent = 'Geladinha e na hora. Aproveite!'; cAct.innerHTML = '<button class="btn yellow" id="b-outra" type="button">Escolher outra</button>'; $('#b-outra').addEventListener('click', escolherOutra);
}
function escolherOutra() {
  if (S.fase !== 'fim') return; const f = S.sel, c = canOf(f), u = c.userData;
  gsap.to(c.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.in(2)' }); gsap.to(glassG.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.in(2)', onComplete() { world.remove(glassG); glassG = null; } });
  setTimeout(() => {
    u.foam.visible = false; u.tab.position.set(0, CAN_H + .03, 0); u.tab.scale.setScalar(1); u.tab.rotation.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(.2); c.position.set(0, 1.6, 2.5); u.state = 'voando';
    gsap.to(c.scale, { x: .95, y: .95, z: .95, duration: .5 }); voaParaPrateleira(c, 0); voltaGeladeira();
  }, 500);
}

/* ---------- mouse e cliques nas latas ---------- */
const ray = new THREE.Raycaster(), mp = new THREE.Vector2();
function pick(e) { const r = canvas.getBoundingClientRect(); mp.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mp, camera); const hits = ray.intersectObjects(cans.filter(c => c.userData.state === 'shelf').map(c => c.userData.hit), false); return hits.length ? hits[0].object.parent : null; }
addEventListener('pointermove', e => {
  S.mouse.x = (e.clientX / innerWidth - .5) * 2; S.mouse.y = (e.clientY / innerHeight - .5) * 2;
  if (S.fase === 'geladeira') { hoverCan.c = pick(e); document.body.style.cursor = hoverCan.c ? 'pointer' : ''; } else hoverCan.c = null;
}, { passive: true });
addEventListener('click', e => { if (e.target.closest('.hud,.card,.nav,.foot,.btn,a,button')) return; if (S.fase === 'geladeira') { const c = pick(e); if (c) escolhe(c.userData.f); } });

/* ---------- seções: câmera e menu ---------- */
const io = new IntersectionObserver(es => {
  es.forEach(en => {
    if (!en.isIntersecting) return; const id = en.target.id;
    $$('.nav nav a').forEach(a => a.classList.toggle('on', a.dataset.s === id));
    if (['pagando', 'saindo', 'fora', 'abrindo-lata', 'aberta', 'servindo', 'fim'].includes(S.fase)) return;
    if (en.target.dataset.pose !== S.pose) goPose(en.target.dataset.pose);
    $('#hud').classList.toggle('on', id === 'geladeira');
    if (id === 'geladeira' && !S.doorOpen && S.fase !== 'intro') setTimeout(abrePorta, 900);
  });
}, { threshold: .55 });
$$('.sec').forEach(s => io.observe(s));

/* ---------- loop ---------- */
const clock = new THREE.Clock(); let vis = true; document.addEventListener('visibilitychange', () => { vis = !document.hidden; });
function loop() {
  requestAnimationFrame(loop); if (!vis) return; const dt = Math.min(.05, clock.getDelta()); S.t += dt;
  const idle = S.pose === 'hero' || S.pose === 'como'; const sw = idle ? (S.pose === 'hero' ? -.6 : 0) + Math.sin(S.t * .6) * .16 : 0; fridgeG.rotation.y += (Math.PI / 2 + sw - fridgeG.rotation.y) * .06;
  fridgeG.position.y = idle ? Math.sin(S.t * 1.1) * .04 : 0;
  atualizaLatas(S.t); atualizaBits(dt); gelando(dt);
  S.cold += ((S.coldT || 0) - S.cold) * Math.min(1, dt * 3);
  floorMats.forEach(([m, a, b]) => m.color.copy(a).lerp(b, S.cold)); document.documentElement.style.setProperty('--cold', S.cold.toFixed(3));
  ambient.color.setRGB(1 - S.cold * .14, 1 - S.cold * .03, 1);
  if (glassG) { const U = glassG.userData; U.bubs.forEach(b => { if (!b.visible) return; const k = (S.t * b.userData.s + b.userData.o) % 1; const top = Math.max(.01, U.liq.scale.y) * (U.H - .25); b.position.set(b.userData.x, .15 + k * top, b.userData.z); }); }
  if (pour) { let mouth = pour.c.localToWorld(new THREE.Vector3(0, CAN_H + .06, 0)); pour.c.position.x += pour.gp.x - mouth.x; mouth.x = pour.gp.x; const gy = pour.gp.y + .1 + (glassG.userData.H - .2) * pour.o.v; const hgt = Math.max(.05, mouth.y - gy); stream.position.set(mouth.x, gy + hgt / 2, mouth.z); stream.scale.set(.04, hgt, .04); }
  const seguir = S.sel && ['fora', 'abrindo-lata', 'aberta'].includes(S.fase);
  if (seguir) { const cc = canOf(S.sel), pt = proj(cc.position.clone().add(new THREE.Vector3(0, .55, 0))); card.style.right = 'auto'; card.style.left = clamp(pt.x + innerHeight * .2, 20, innerWidth - 380) + 'px'; card.style.top = clamp(pt.y, 200, innerHeight - 160) + 'px'; card.dataset.f = 1; }
  else if (card.dataset.f) { card.style.right = card.style.left = card.style.top = ''; delete card.dataset.f; }
  aplicaCamera(); renderer.render(scene, camera);
}

/* ---------- inicio ---------- */
(async () => {
  await carrega(); loop();
  const sp = $('#splash'); const sai = () => { sp.classList.add('sai'); S.fase = 'hero'; setTimeout(() => sp.remove(), 900); };
  setTimeout(sai, REDUZIDO ? 300 : 2200); sp.addEventListener('click', sai);
  window.__c3 = { S, cans, escolhe, FLAVORS, goPose, abrePorta };
})();
