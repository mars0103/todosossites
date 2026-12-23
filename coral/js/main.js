import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { COLORS } from './colors.js';
import { PaintSystem } from './paint.js';
import { toolUniforms, makeBrush, makeRoller, makeEraser, makeBucket } from './tools.js';
import { makeCan, makeLabel, makePour, loadImage } from './can.js';
import { loadRoomAssets, buildRooms } from './rooms.js';
import { makeBackdrop, makeWipe, celebrate } from './fx.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (cur, to, k, dt) => cur + (to - cur) * (1 - Math.exp(-k * dt));
const V = (...a) => new THREE.Vector3(...a);

const TOOLS = {
  fino: { tip: 'brush', w: 0.12, h: 0.055, step: 0.007, a: 0.85, model: 'fino' },
  largo: { tip: 'brush', w: 0.38, h: 0.1, step: 0.013, a: 0.85, model: 'largo' },
  rolo: { tip: 'roller', w: 0.6, h: 0.14, step: 0.016, a: 0.6, model: 'rolo' },
  balde: { model: 'balde' },
  borracha: { tip: 'soft', w: 0.32, h: 0.24, step: 0.025, a: 1, model: 'borracha', erase: true },
};

const S = {
  mode: 'hero', tool: 'largo', color: COLORS[0], room: 0, night: 0, nightT: 0,
  p: 0, pT: 0, userScrolled: false, view: 'tudo',
  painting: false, orbiting: false, space: false, strokeSteps: null, rot: 0, speed: 0,
  yaw: 0, pitch: 0, zoom: 1, focus: null, pointer: V(), mouse: { x: innerWidth / 2, y: innerHeight / 2 }, inside: false, wheelLock: 0,
};

// ---------- base ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const DPR = () => Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(DPR());
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;

const scene = new THREE.Scene(), toolScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 80);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = toolScene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

// luzes compartilhadas (mesma quantidade em todas as telas, para não recompilar shaders)
const hemi = new THREE.HemisphereLight(0xf4f7ff, 0xb9a890, 1.75);
const sun = new THREE.DirectionalLight(0xfff0da, 1.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 });
const lamp = new THREE.PointLight(0xffb870, 0, 9, 1.6);
const bounce = new THREE.PointLight(0xd9c15b, 0, 7, 1.8);
scene.add(hemi, sun, sun.target, lamp, bounce);
toolScene.add(new THREE.HemisphereLight(0xffffff, 0x54607a, 1.8));
const tl = new THREE.DirectionalLight(0xffffff, 1.4); tl.position.set(-2, 4, 5); toolScene.add(tl);

const targetColor = new THREE.Color(S.color.h);
toolUniforms.uPaint.value.set(S.color.h);
const accent = toolUniforms.uPaint.value;
const backdrop = makeBackdrop(accent); scene.add(backdrop.mesh);
const wipe = makeWipe(accent.clone());
const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const paint = new PaintSystem(renderer);
const uNow = { value: 0 };
const srgb = hex => { const c = new THREE.Color(hex).convertLinearToSRGB(); return V(c.r, c.g, c.b); };

// ---------- conteúdo ----------
let rooms = [], can, label, pour, hero, floorShadow, propCan, tools = {}, ready = false, wordmark;

const [assets, logo600, wm] = await Promise.all([
  loadRoomAssets(), loadImage('./assets/coral-logo-600.png'), loadImage('./assets/coral-wordmark.svg'),
  document.fonts.load('600 30px Nunito'), document.fonts.load('800 30px Nunito'),
]);
wordmark = wm;
label = makeLabel(logo600, wordmark);
label.draw(S.color.h, S.color.n);

hero = new THREE.Group(); scene.add(hero);
can = makeCan(label); hero.add(can.group);
hero.attach(can.lid);
pour = makePour(-1.12); hero.add(pour);
floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, map: (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(0,8,30,.62)'); gr.addColorStop(0.45, 'rgba(0,8,30,.28)'); gr.addColorStop(1, 'rgba(0,8,30,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })(),
}));
floorShadow.position.y = -1.13; hero.add(floorShadow);

rooms = buildRooms(assets, paint, uNow);
rooms.forEach(r => scene.add(r.group));
propCan = makeCan(label);
propCan.lid.visible = false;
propCan.drips.forEach((d, i) => d.userData.set([0.7, 0.5, 0.9, 0.3][i]));
propCan.group.scale.setScalar(0.27);
scene.add(propCan.group); propCan.group.visible = false;

tools = { fino: makeBrush(TOOLS.fino.w), largo: makeBrush(TOOLS.largo.w), rolo: makeRoller(TOOLS.rolo.w), balde: makeBucket(), borracha: makeEraser() };
Object.values(tools).forEach(t => { t.visible = false; t.scale.setScalar(1.08); toolScene.add(t); });
for (const k of ['fino', 'largo']) tools[k].scale.set(1, 1.55, 1.55);
tools.rolo.scale.setScalar(1); tools.balde.scale.setScalar(1.4);

const envMats = new Set();
scene.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) envMats.add(o.material); });
// a tinta brilhante reflete menos o estúdio para a cor não lavar

envMats.forEach(m => m.userData.env = m.envMapIntensity);

// pré-compila tudo durante o splash
hero.visible = true; rooms.forEach(r => r.group.visible = true); propCan.group.visible = true;
camera.position.set(0, 2, 9); camera.lookAt(0, 1, 0);
renderer.compile(scene, camera);
rooms.forEach(r => r.group.visible = false); propCan.group.visible = false;

// ---------- interface ----------
const ICONS = {
  fino: '<path d="M10 3h4l-.6 10h-2.8zM9.5 14h5v3h-5zM10 18h4l-2 4z"/>',
  largo: '<path d="M10.5 2h3l.4 8h3.1v4H7v-4h3.1zM7 15h10l-.8 7-1.4-3-1.2 3-1.2-3-1.4 3-1.2-3-1.4 3z"/>',
  rolo: '<path d="M4 3h14v6H4zM18 5h3v7h-8v3h-2v-5h8V7h-1zM10.5 15h3v7h-3z"/>',
  balde: '<path d="M11 2l9 9-8 8-9-9 5-5-1.5-1.5L8 2l3 3zM5.5 10h11L11 4.8zM20 14s2.4 3.2 2.4 4.8a2.4 2.4 0 0 1-4.8 0C17.600 17.200 20 14 20 14z"/>',
  borracha: '<path d="M14.5 3.5l6 6-10 10H6l-3-3a1.6 1.6 0 0 1 0-2.3zM6.5 12.5l5 5 2-2-5-5zM12 20h9v2h-11z"/>',
  desfazer: '<path d="M8 4L2 10l6 6v-4h6a4 4 0 0 1 0 8h-3v2.500h3a6.500 6.500 0 0 0 0-13H8z"/>',
  limpar: '<path d="M8 3h8l1 2h4v2H3V5h4zM5 8h14l-1 14H6z"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const NAMES = { fino: 'Fino', largo: 'Largo', rolo: 'Rolo', balde: 'Balde', borracha: 'Borracha', desfazer: 'Desfazer', limpar: 'Limpar' };

$('#tools').innerHTML = Object.keys(NAMES).map((k, i) =>
  `<button data-tool="${k}" title="${NAMES[k]}${i < 5 ? ` (${i + 1})` : k === 'desfazer' ? ' (Ctrl+Z)' : ''}">${icon(k)}<span>${NAMES[k]}</span></button>`).join('');
$('#tools').addEventListener('click', e => {
  const k = e.target.closest('button')?.dataset.tool; if (!k) return;
  if (k === 'desfazer') { undo(); } else if (k === 'limpar') { paint.clear(rooms[S.room].walls.map(w => w.pw)); drips.length = fills.length = 0; }
  else setTool(k);
});
function undo() { fills.length = drips.length = 0; paint.undo(); }
function setTool(k) {
  S.tool = k;
  document.querySelectorAll('#tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === k));
}
setTool('largo');

document.querySelectorAll('.swatches').forEach(el => {
  el.innerHTML = COLORS.map((c, i) => `<button style="--c:${c.h}" data-i="${i}" title="${c.n}" aria-label="${c.n}"></button>`).join('');
  el.addEventListener('click', e => { const i = e.target.dataset.i; if (i !== undefined) setColor(COLORS[i]); });
});
function setColor(c) {
  S.color = c; targetColor.set(c.h);
  label.draw(c.h, c.n);
  document.documentElement.style.setProperty('--accent', c.h);
  document.querySelectorAll('.cname').forEach(e => e.textContent = c.n);
  document.querySelectorAll('.cnote').forEach(e => e.textContent = c.note || 'Paleta Coral');
  document.querySelectorAll('.swatches button').forEach(b => b.classList.toggle('on', COLORS[b.dataset.i] === c));
}
setColor(S.color);

$('#recolor').onclick = () => {
  const all = rooms.flatMap(r => r.walls.map(w => w.pw));
  fills.length = 0; drips.forEach(d => d.color = srgb(S.color.h));
  if (!paint.recolor(all, srgb(S.color.h), S.color.n)) toast('Pinte um pouco antes de trocar a cor');
};
$('#rooms').innerHTML = rooms.map((r, i) => `<button data-i="${i}">${r.name}</button>`).join('');
$('#rooms').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) setRoom(+i); };
$('#daynight').onclick = () => {
  S.nightT = S.nightT ? 0 : 1;
  $('#daynight').textContent = S.nightT ? 'Ver de dia' : 'Ver à noite';
  rooms.forEach(r => r.nightHooks.forEach(f => f(!!S.nightT)));
  renderer.shadowMap.needsUpdate = true;
};

function setRoom(i) {
  endStroke();
  S.room = i;
  rooms.forEach((r, k) => r.group.visible = k === i);
  const r = rooms[i];
  document.querySelectorAll('#rooms button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  $('#walls').innerHTML = `<button data-v="tudo" class="all"><b>Ver tudo</b></button>` +
    r.walls.map(w => `<button data-v="${w.id}"><b>${w.name}</b><i><u></u></i><em>0%</em></button>`).join('');
  $('#finish').textContent = `Ver ${r.title.toLowerCase().replace('sua', 'minha').replace('seu', 'meu')}`;
  lamp.position.set(...r.lamp);
  bounce.position.set(0, 1.5, 1.6);
  sun.position.set(-3.2, 6.5, 8); sun.target.position.set(0, 0.5, 1.2);
  propCan.group.position.set(r.can[0], r.can[1] + 0.16, r.can[2]); propCan.group.rotation.y = -0.45; propCan.group.visible = true;
  setView('tudo', true);
  updateWalls();
  renderer.shadowMap.needsUpdate = true;
}
$('#walls').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) setView(v); };

function updateWalls() {
  const r = rooms[S.room];
  for (const w of r.walls) {
    const b = $(`#walls [data-v="${w.id}"]`); if (!b) continue;
    const pct = w.pw.pct >= 0.965 ? 100 : Math.floor(w.pw.pct * 100);
    b.querySelector('u').style.transform = `scaleX(${pct / 100})`;
    b.querySelector('em').textContent = pct + '%';
    b.classList.toggle('done', pct === 100);
  }
}

let toastT;
function toast(msg, sub = '') {
  const t = $('#toast');
  t.innerHTML = `<b>${msg}</b>${sub ? `<span>${sub}</span>` : ''}`;
  t.classList.add('show'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- câmera ----------
const cam = { pos: V(0, 2, 9), tgt: V(0, 1.2, 1), goalPos: V(), goalTgt: V() };
function viewPose(v, aspect = camera.aspect) {
  const r = rooms[S.room], K = 2 * Math.tan(THREE.MathUtils.degToRad(19));
  if (v === 'tudo') {
    const d = Math.max(r.W / (0.66 * K * aspect), r.H / (0.5 * K));
    return [V(0, 2.15, d), V(0, 1.32, r.D * 0.22)];
  }
  if (v === 'fundo') {
    const d = Math.max(r.W / (0.88 * K * aspect), r.H / (0.76 * K));
    return [V(0, 1.7, d), V(0, 1.42, 0)];
  }
  const s = v === 'esq' ? -1 : 1, w = r.walls[s < 0 ? 0 : 2];
  const d = Math.max(w.w / (0.78 * K * aspect), 3 / (0.74 * K));
  return [V(s * (r.W / 2 - d), 1.75, r.D / 2 + 0.7), V(s * r.W / 2, Math.min(1.45, w.h * 0.6), r.D / 2 - 0.1)];
}
function setView(v, snap = false) {
  S.view = v; S.yaw = S.pitch = 0; S.zoom = 1; S.focus = null;
  document.querySelectorAll('#walls button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (snap) { const [p, t] = viewPose(v); cam.pos.copy(p); cam.tgt.copy(t); }
}
function updateCamera(dt) {
  const [p, t] = viewPose(S.view);
  const off = p.clone().sub(t);
  const sph = new THREE.Spherical().setFromVector3(off);
  sph.theta += S.yaw; sph.phi = clamp(sph.phi - S.pitch, 0.55, 1.62);
  sph.radius *= S.zoom;
  if (S.focus) t.lerp(S.focus, clamp((1 - S.zoom) / 0.65));
  cam.goalTgt.copy(t); cam.goalPos.setFromSpherical(sph).add(t);
  cam.pos.lerp(cam.goalPos, 1 - Math.exp(-7 * dt)); cam.tgt.lerp(cam.goalTgt, 1 - Math.exp(-7 * dt));
  camera.position.copy(cam.pos); camera.lookAt(cam.tgt);
}

// ---------- pintura ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const drips = [], fills = [];
let hit = null, last = null, dwell = 0, hover = null;
const motion = V(0, -1, 0);

function castWall(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(rooms[S.room].walls.map(w => w.mesh), false)[0];
  if (!h) return null;
  const wall = h.object.userData.wall;
  return { wall, x: h.uv.x * wall.w, y: h.uv.y * wall.h, point: h.point };
}

function touch(wall) {
  if (S.strokeSteps && !S.strokeSteps.some(s => s.wall === wall.pw)) S.strokeSteps.push(paint.snapshot(wall.pw));
}
function startStroke() {
  const h = castWall(S.mouse.x, S.mouse.y); if (!h) return;
  camera.updateMatrixWorld();
  S.painting = true; S.strokeSteps = []; last = null; dwell = 0; S.rot = 0;
  $('#hint').classList.add('gone');
  if (S.tool === 'balde') {
    touch(h.wall);
    const max = Math.hypot(Math.max(h.x, h.wall.w - h.x), Math.max(h.y, h.wall.h - h.y)) * 1.2 + 0.4;
    fills.push({ wall: h.wall, x: h.x, y: h.y, t: 0, max, color: srgb(S.color.h) });
    h.wall.pw.used.add(S.color.n);
    endStroke();
    return;
  }
  paintTo(h, 1 / 60);
}
function endStroke() {
  if (S.strokeSteps) paint.pushUndo(S.strokeSteps);
  if (S.painting && last && !TOOLS[S.tool].erase && S.tool !== 'balde' && Math.random() < 0.55) spawnDrip(last.wall, last.x, last.y, TOOLS[S.tool]);
  S.painting = false; S.strokeSteps = null; last = null;
}

function spawnDrip(wall, x, y, t) {
  if (drips.length > 14) return;
  drips.push({ wall, x: x + (Math.random() - 0.5) * t.w * 0.7, y: y - t.h * 0.2, r: 0.006 + Math.random() * 0.006, len: 0, max: 0.08 + Math.random() ** 2 * 0.42, v: 0.22 + Math.random() * 0.2, color: srgb(S.color.h) });
}

function paintTo(h, dt) {
  const t = TOOLS[S.tool];
  touch(h.wall);
  if (!last || last.wall !== h.wall) last = { wall: h.wall, x: h.x, y: h.y, fresh: true };
  const dx = h.x - last.x, dy = h.y - last.y, dist = Math.hypot(dx, dy);
  S.speed = damp(S.speed, dist / Math.max(dt, 0.001), 12, dt);
  if (dist > 0.004) {
    // eixo largo do pincel fica atravessado ao movimento (sem virar 180 graus)
    let d = Math.atan2(dy, dx) + Math.PI / 2 - S.rot;
    d = Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2;
    S.rot += d * (last.fresh ? 1 : Math.min(1, dist / 0.1));
  }
  const stamps = [];
  const n = last.fresh ? Math.max(1, Math.ceil(dist / t.step)) : Math.floor(dist / t.step);
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    stamps.push({ x: last.x + dx * k, y: last.y + dy * k, rot: S.rot, w: t.w, h: t.h, a: t.a });
  }
  if (stamps.length) {
    paint.stamp(h.wall.pw, stamps, t.tip, t.erase ? null : srgb(S.color.h), t.erase);
    if (!t.erase) h.wall.pw.used.add(S.color.n);
    last = { wall: h.wall, x: h.x, y: h.y };
  }
  if (t.erase) return;
  // respingos no movimento rápido
  if (S.speed > 2.4 && dist > 0.02 && Math.random() < 0.35) {
    const dots = [];
    for (let i = 0; i < 5; i++) {
      const s = 0.006 + Math.random() ** 3 * 0.028, side = (Math.random() < 0.5 ? -1 : 1) * (t.w * 0.55 + Math.random() * 0.16);
      dots.push({ x: h.x + Math.cos(S.rot) * side + (Math.random() - 0.5) * 0.1, y: h.y + Math.sin(S.rot) * side + (Math.random() - 0.5) * 0.1, rot: 0, w: s, h: s, a: 1 });
    }
    paint.stamp(h.wall.pw, dots, 'soft', srgb(S.color.h));
  }
  // tinta acumulada escorre
  dwell = S.speed < 0.3 ? dwell + dt : Math.max(0, dwell - dt * 2);
  if (dwell > 0.4) { spawnDrip(h.wall, h.x, h.y, t); dwell = 0; }
}

function updatePaintFx(dt) {
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i], dy = d.v * dt * (1 - d.len / d.max * 0.8);
    const stamps = [];
    for (let s = 0; s < dy; s += 0.004) stamps.push({ x: d.x + Math.sin((d.len + s) * 40) * 0.0025, y: d.y - d.len - s, rot: 0, w: d.r * 2, h: d.r * 2, a: 0.95 });
    d.len += dy;
    const end = d.len >= d.max * 0.97 || d.y - d.len < 0.1;
    if (end) stamps.push({ x: d.x, y: d.y - d.len, rot: 0, w: d.r * 2.9, h: d.r * 3.6, a: 1 });
    if (stamps.length) paint.stamp(d.wall.pw, stamps, 'soft', d.color);
    if (end) drips.splice(i, 1);
  }
  for (let i = fills.length - 1; i >= 0; i--) {
    const f = fills[i];
    f.t += dt / 1.3;
    const k = clamp(f.t);
    paint.fill(f.wall.pw, f.x, f.y, f.max * (1 - (1 - k) ** 2), f.color);
    if (k >= 1) {
      fills.splice(i, 1);
      for (let j = 0; j < 4; j++) spawnDrip(f.wall, f.wall.w * (0.15 + Math.random() * 0.7), f.wall.h * (0.45 + Math.random() * 0.4), { w: 0.3, h: 0 });
    }
  }
}

let measureT = 0;
function updateCoverage(dt) {
  measureT += dt;
  if (measureT < 0.3) return;
  const r = rooms[S.room], w = r.walls.find(w => w.pw.dirty) || rooms.flatMap(r => r.walls).find(w => w.pw.dirty);
  if (!w) return;
  measureT = 0;
  const pct = paint.measure(w.pw);
  if (pct < 0.002) w.pw.used.clear();
  updateWalls();
  if (pct >= 0.965 && !w.pw.done) {
    w.pw.done = true;
    const mine = rooms.find(r => r.walls.includes(w));
    const all = mine.walls.every(x => x.pw.pct >= 0.965);
    toast(all ? `${mine.name} completa` : 'Parede completa', all ? 'Todas as paredes pintadas. Veja o resultado.' : `${w.name}, pintada por inteiro`);
    celebrate($('#confetti'), [S.color.h, S.color.h, '#2b8fe0', S.color.h]);
    if (all) $('#finish').classList.add('pulse');
  } else if (pct < 0.9) w.pw.done = false;
}

// ---------- ferramenta 3D ----------
const toolPos = V(0, 1, 2), toolQ = new THREE.Quaternion(), mtx = new THREE.Matrix4();
let lastPoint = V();
function updateTool(dt) {
  for (const [k, t] of Object.entries(tools)) t.visible = k === S.tool && S.inside && !S.orbiting;
  const tool = tools[S.tool];
  ndc.set(S.mouse.x / innerWidth * 2 - 1, -(S.mouse.y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const n = hover ? hover.wall.normal.clone() : camera.getWorldDirection(V()).negate();
  const P = hover ? hover.point.clone() : ray.ray.at(camera.position.distanceTo(cam.tgt) * 0.8, V());
  const vel = P.clone().sub(lastPoint).divideScalar(Math.max(dt, 0.001)); lastPoint.copy(P);
  if (vel.length() > 30) vel.set(0, 0, 0);
  vel.addScaledVector(n, -vel.dot(n));
  motion.lerp(vel, 1 - Math.exp(-9 * dt));
  const sp = Math.min(1, motion.length() / 2.2), m = motion.lengthSq() > 1e-4 ? motion.clone().normalize() : V();
  const press = S.painting || fills.length ? 1 : 0;
  toolUniforms.uPress.value = damp(toolUniforms.uPress.value, press, 20, dt);
  const pr = toolUniforms.uPress.value;

  const q = new THREE.Quaternion().setFromRotationMatrix(hover ? hover.wall.mesh.matrixWorld : camera.matrixWorld);
  const X = V(Math.cos(S.rot), Math.sin(S.rot), 0).applyQuaternion(q);
  let Y, pos = P.clone();
  if (S.tool === 'rolo') {
    Y = n.clone().multiplyScalar(0.75).add(V(0, -0.75, 0)).addScaledVector(m, -0.3 * sp);
    pos.addScaledVector(n, tool.userData.radius + 0.004 + (1 - pr) * 0.06);
    tool.userData.spin.rotation.x += (hover ? motion.dot(Y.clone().normalize()) : 0) * dt / tool.userData.radius * pr;
  } else if (S.tool === 'borracha') {
    Y = n.clone().add(V(0, -0.12, 0));
    pos.addScaledVector(n, 0.004 + (1 - pr) * 0.07);
  } else if (S.tool === 'balde') {
    Y = V(0, 1, 0);
    X.set(1, 0, 0).applyQuaternion(camera.quaternion);
    pos.addScaledVector(n, 0.16);
  } else {
    Y = n.clone().multiplyScalar(0.72).add(V(0.22, -0.62, 0)).addScaledVector(m, -0.5 * sp * pr);
    pos.addScaledVector(n, pr * -0.004 + (1 - pr) * 0.075);
  }
  Y.normalize();
  X.addScaledVector(Y, -X.dot(Y)).normalize();
  mtx.makeBasis(X, Y, X.clone().cross(Y));
  toolQ.slerp(new THREE.Quaternion().setFromRotationMatrix(mtx), 1 - Math.exp(-18 * dt));
  if (pr > 0.5) toolPos.copy(pos); else toolPos.lerp(pos, 1 - Math.exp(-28 * dt));
  tool.position.copy(toolPos); tool.quaternion.copy(toolQ);

  if (hover && (S.tool === 'fino' || S.tool === 'largo')) {
    toolUniforms.uPlaneP.value.copy(hover.point); toolUniforms.uPlaneN.value.copy(n);
    toolUniforms.uBend.value.copy(motion).multiplyScalar(-0.028 * pr).clampLength(0, 0.045).add(V(0, -0.006, 0));
  } else {
    toolUniforms.uPlaneP.value.set(0, 0, -999); toolUniforms.uPlaneN.value.set(0, 0, 1);
    toolUniforms.uBend.value.set(0, -0.006, 0);
  }
}

// ---------- entrada ----------
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  if (S.mode !== 'paint' || wipeT >= 0) return;
  S.mouse.x = e.clientX; S.mouse.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  if (e.button === 2 || e.button === 1 || S.space) S.orbiting = { x: e.clientX, y: e.clientY };
  else if (e.button === 0) startStroke();
});
const moves = [];
addEventListener('pointermove', e => {
  S.inside = e.target === canvas || S.painting;
  if (S.painting) for (const c of (e.getCoalescedEvents?.() || [e])) moves.push([c.clientX, c.clientY]);
  if (S.orbiting) {
    S.yaw = clamp(S.yaw - (e.clientX - S.orbiting.x) * 0.004, -0.4, 0.4);
    S.pitch = clamp(S.pitch + (e.clientY - S.orbiting.y) * 0.003, -0.15, 0.4);
    S.orbiting = { x: e.clientX, y: e.clientY };
  }
  S.mouse.x = e.clientX; S.mouse.y = e.clientY;
});
const release = () => { flushMoves(1 / 60); endStroke(); S.orbiting = false; };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
addEventListener('blur', () => { release(); S.space = false; });
function flushMoves(dt) {
  if (!S.painting || S.tool === 'balde') { moves.length = 0; return; }
  const list = moves.length ? moves.splice(0) : [[S.mouse.x, S.mouse.y]];
  const each = dt / list.length;
  for (const [x, y] of list) { const h = castWall(x, y); if (h) paintTo(h, each); else last = null; }
}
addEventListener('wheel', e => {
  if (S.mode === 'hero') { S.userScrolled = true; S.pT = clamp(S.pT + e.deltaY * 0.00032); return; }
  // o resto da rolagem que derramou a lata não deve aproximar a sala
  if (S.mode !== 'paint' || e.target !== canvas) return;
  if (performance.now() < S.wheelLock) { S.wheelLock = Math.max(S.wheelLock, performance.now() + 300); return; }
  const h = castWall(e.clientX, e.clientY);
  if (h && e.deltaY < 0) S.focus = (S.focus || h.point.clone()).lerp(h.point, 0.4);
  S.zoom = clamp(S.zoom * Math.exp(e.deltaY * 0.0011), 0.34, 1.1);
}, { passive: true });
addEventListener('keydown', e => {
  if (e.code === 'Space') { S.space = true; if (S.mode === 'paint') e.preventDefault(); }
  if (S.mode === 'hero' && ['ArrowDown', 'PageDown'].includes(e.code)) { S.userScrolled = true; S.pT = clamp(S.pT + 0.12); }
  if (S.mode === 'hero' && ['ArrowUp', 'PageUp'].includes(e.code)) { S.userScrolled = true; S.pT = clamp(S.pT - 0.12); }
  if (S.mode !== 'paint') return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); endStroke(); undo(); }
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
  if (i >= 0) { endStroke(); setTool(Object.keys(TOOLS)[i]); }
});
addEventListener('keyup', e => { if (e.code === 'Space') S.space = false; });
addEventListener('resize', () => {
  renderer.setPixelRatio(DPR()); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

// ---------- telas ----------
let wipeT = -1, wipeFn = null;
function transition(fn) {
  if (wipeT >= 0) return;
  wipeT = 0; wipeFn = fn;
  wipe.u.uColor.value.set(S.color.h);
}
function setMode(m) {
  S.mode = m;
  S.wheelLock = performance.now() + 900;
  document.body.dataset.mode = m;
  hero.visible = m === 'hero';
  rooms.forEach((r, k) => r.group.visible = m === 'paint' && k === S.room);
  propCan.group.visible = m === 'paint';
  renderer.shadowMap.needsUpdate = true;
}
$('#start').onclick = () => transition(() => { setMode('paint'); setRoom(S.room); });
$('#home').onclick = () => transition(() => { endStroke(); S.p = S.pT = 0.2; setMode('hero'); });

// ---------- resultado ----------
const shots = [];
let shotSel = 0;
function capture(i) {
  const keep = { room: S.room, view: S.view };
  setRoom(i);
  const W = 2400, H = 1500;
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const c2 = camera.clone(); c2.aspect = W / H; c2.updateProjectionMatrix();
  const [p, t] = viewPose('tudo', W / H); c2.position.copy(p); c2.lookAt(t);
  renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, c2);
  const r = rooms[i];
  const used = [...new Set(r.walls.flatMap(w => [...w.pw.used]))].map(n => COLORS.find(c => c.n === n));
  const out = document.createElement('canvas'); out.width = W; out.height = H + 210;
  const g = out.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0, W, H);
  g.fillStyle = '#0a2a66'; g.fillRect(0, H, W, 210);
  g.drawImage(makeWhiteMark(), 64, H + 58, 220, 220 * wordmark.height / wordmark.width);
  let x = 370;
  g.textBaseline = 'middle';
  for (const c of used.slice(0, 6)) {
    g.fillStyle = c.h; g.beginPath(); g.arc(x + 26, H + 88, 26, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = '600 27px Nunito'; g.fillText(c.n, x + 66, H + 89);
    x += 100 + g.measureText(c.n).width;
    if (x > W - 320) break;
  }
  g.fillStyle = '#b9ccef'; g.font = '400 24px Nunito';
  g.fillText('Conceito de design, sem vínculo oficial com a Coral', 370, H + 160);
  renderer.setPixelRatio(DPR()); renderer.setSize(innerWidth, innerHeight, false);
  setRoom(keep.room); setView(keep.view, true);
  return { url: out.toDataURL('image/png'), used, room: r, walls: r.walls.map(w => ({ name: w.name, pct: w.pw.pct, used: [...w.pw.used] })) };
}
let whiteMark;
function makeWhiteMark() {
  if (whiteMark) return whiteMark;
  const c = document.createElement('canvas'); c.width = 660; c.height = Math.round(660 * wordmark.height / wordmark.width);
  const g = c.getContext('2d'); g.drawImage(wordmark, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return whiteMark = c;
}
function showShot(i) {
  shotSel = i;
  const s = shots[i];
  $('#shot').src = s.url;
  $('#ftitle').textContent = s.room.title;
  $('#used').innerHTML = s.used.length ? s.used.map(c =>
    `<li><i style="--c:${c.h}"></i><b>${c.n}</b><span>${s.walls.filter(w => w.used.includes(c.n)).map(w => w.name).join(', ')}</span></li>`).join('')
    : '<li><b>Nenhuma cor ainda</b><span>Volte e passe o pincel nas paredes.</span></li>';
  document.querySelectorAll('#thumbs button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
}
$('#finish').onclick = () => {
  endStroke(); $('#finish').classList.remove('pulse');
  while (fills.length || drips.length) updatePaintFx(0.1);
  uNow.value += 20;
  transition(() => {
    shots.length = 0;
    rooms.forEach((_, i) => shots.push(capture(i)));
    $('#thumbs').innerHTML = shots.map((s, i) => `<button data-i="${i}" aria-label="${s.room.name}"><img src="${s.url}" alt=""><span>${s.room.name}</span></button>`).join('');
    setMode('final');
    showShot(S.room);
  });
};
$('#thumbs').onclick = e => { const b = e.target.closest('button'); if (b) showShot(+b.dataset.i); };
$('#save').onclick = () => {
  const a = document.createElement('a');
  a.href = shots[shotSel].url; a.download = `coral-${shots[shotSel].room.id}.png`;
  document.body.append(a); a.click(); a.remove();
};
$('#back').onclick = () => transition(() => { setMode('paint'); setRoom(shotSel); });

// ---------- tela inicial ----------
const lidFrom = V(0, 0.575, 0), lidTo = V(-1.55, -1.09, -0.9);
const HK = [ // p, posição da câmera, alvo
  [0, V(0, 0.55, 3.55), V(0, 0.02, 0)],
  [0.2, V(0.1, 1.85, 2.75), V(-0.05, 0.22, 0)],
  [0.5, V(0, 0.75, 5.5), V(0, 0.0, 0)],
  [0.84, V(0.2, 1.6, 5.1), V(0.1, -0.3, 0)],
  [1, V(0.55, 0.35, 1.25), V(0.6, -1.12, 0.05)],
];
let autoT = 0;
function updateHero(t, dt) {
  if (!document.getElementById('splash')) autoT += dt;
  if (!S.userScrolled && autoT > 0.7 && S.pT < 0.2) S.pT = Math.min(0.2, S.pT + dt * 0.14);
  S.p = damp(S.p, S.pT, 5, dt);
  const p = S.p;
  const tilt = smooth(p, 0.27, 0.5);
  can.group.position.set(-0.6 * tilt, 0.5 * tilt + Math.sin(t * 1.1) * 0.015 * (1 - tilt), 0);
  can.group.rotation.set(0, (-0.12 + (S.mouse.x / innerWidth - 0.5) * 0.5) * (1 - tilt), -1.85 * tilt);
  can.handle.rotation.set(-0.32 - tilt * 0.5, 0, 0);
  const k = smooth(p, 0.035, 0.2), pop = smooth(p, 0.02, 0.07);
  can.lid.position.lerpVectors(lidFrom, lidTo, k);
  can.lid.position.y += Math.sin(Math.PI * k) * 0.85 + pop * 0.05 * (1 - k) + can.group.position.y * (1 - smooth(k, 0, 0.2));
  can.lid.rotation.set(k * Math.PI + Math.sin(Math.PI * k) * 0.5, 0, pop * 0.16 * (1 - k));
  [0.75, 0.55, 1, 0.45].forEach((s, i) => can.drips[i].userData.set(smooth(p, 0.1 + i * 0.025, 0.34 + i * 0.04) * s * (1 - 0.7 * tilt)));
  can.group.updateMatrixWorld(true);
  const lip = can.group.localToWorld(V(0.555, 0.575, 0));
  const dir = V(0, 1, 0).applyQuaternion(can.group.quaternion);
  pour.userData.update(t, dt, lip, dir, smooth(p, 0.42, 0.55), smooth(p, 0.9, 0.985), smooth(p, 0.52, 0.93));
  let i = 0; while (i < HK.length - 2 && p > HK[i + 1][0]) i++;
  const a = HK[i], b = HK[i + 1], u = smooth(p, a[0], b[0]);
  camera.position.lerpVectors(a[1], b[1], u);
  camera.lookAt(a[2].clone().lerp(b[2], u));
  floorShadow.material.opacity = 1 - smooth(p, 0.55, 0.75);
  $('#hero').classList.toggle('poured', p > 0.3);
  if (p > 0.975 && wipeT < 0) transition(() => { setMode('paint'); setRoom(S.room); S.p = S.pT = 0.2; });
}

// ---------- laço ----------
const clock = new THREE.Clock();
const cA = new THREE.Color(), cB = new THREE.Color();
let t = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 20);
  t += dt; uNow.value += dt; paint.time = uNow.value;
  accent.lerp(targetColor, 1 - Math.exp(-9 * dt));

  // dia e noite
  S.night = damp(S.night, S.nightT, 4, dt);
  const n = S.night, isHero = S.mode === 'hero';
  hemi.color.copy(cA.set(0xf4f7ff)).lerp(cB.set(0x3d528a), n);
  hemi.groundColor.copy(cA.set(0xb9a890)).lerp(accent, 0.3).lerp(cB.set(0x241d22), n * 0.8);
  hemi.intensity = isHero ? 0.7 : THREE.MathUtils.lerp(1.6, 0.6, n);
  sun.color.copy(cA.set(0xfff0da)).lerp(cB.set(0x86a2e8), n);
  sun.intensity = isHero ? 1.25 : THREE.MathUtils.lerp(1.2, 0.35, n);
  lamp.intensity = isHero ? 0 : n * 4.5;
  bounce.color.copy(accent);
  bounce.intensity = isHero ? 0 : THREE.MathUtils.lerp(1.3, 2.2, n);
  envMats.forEach(m => m.envMapIntensity = m.userData.env * (isHero ? 0.55 : 1 - 0.65 * n));
  backdrop.u.uNight.value = isHero ? 0 : n;
  backdrop.u.uTime.value = t; backdrop.u.uAspect.value = wipe.u.uAspect.value = camera.aspect;

  if (isHero) {
    sun.position.set(-3, 4, 4); sun.target.position.set(0, -0.3, 0);
    renderer.shadowMap.needsUpdate = false;
    updateHero(t, dt);
  } else if (S.mode === 'paint') {
    updateCamera(dt);
    camera.updateMatrixWorld();
    hover = S.inside ? castWall(S.mouse.x, S.mouse.y) : null;
    flushMoves(dt);
    updatePaintFx(dt);
    updateCoverage(dt);
    updateTool(dt);
  }

  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(scene, camera);
  if (S.mode === 'paint') { renderer.clearDepth(); renderer.render(toolScene, camera); }
  canvas.style.cursor = S.mode === 'paint' ? (S.orbiting ? 'grabbing' : hover ? 'none' : 'default') : 'default';

  if (wipeT >= 0) {
    const before = wipeT;
    wipeT += dt * 1.55;
    if (before < 1 && wipeT >= 1) { wipeT = 1; wipe.u.uP.value = 1; const f = wipeFn; wipeFn = null; f?.(); clock.getDelta(); }
    wipe.u.uP.value = wipeT;
    renderer.render(wipe.scene, orthoCam);
    if (wipeT >= 2) wipeT = -1;
  }
  requestAnimationFrame(frame);
}
setMode('hero');
renderer.shadowMap.needsUpdate = true;
requestAnimationFrame(frame);
ready = true;
window.__coral = {
  ready: () => ready, S, rooms, paint, setView, setRoom,
  go: m => { if (m === 'paint') { setMode('paint'); setRoom(S.room); } },
  hero: p => { S.userScrolled = true; S.p = S.pT = p; },
};
