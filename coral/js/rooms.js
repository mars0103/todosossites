// Três cenários pintáveis: sala, quarto e fachada.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from './geo.js';
import { makeWallMaterial } from './paint.js';

const MODELS = ['modern_arm_chair_01', 'modern_coffee_table_01', 'side_table_01', 'potted_plant_02', 'potted_plant_04',
  'ceramic_vase_01', 'ceramic_vase_02', 'painted_wooden_nightstand', 'painted_wooden_bench', 'planter_box_01', 'planter_pot_clay'];

export async function loadRoomAssets() {
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader();
  const tex = async (name, srgb) => {
    const t = await tl.loadAsync(`./assets/tex/${name}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const [models, floor, floorN, floorR, plaster, grass, grassN, pave, paveN] = await Promise.all([
    Promise.all(MODELS.map(n => gl.loadAsync(`./assets/models/${n}/${n}.gltf`).then(g => [n, g.scene]))),
    tex('rectangular_parquet_Diffuse', true), tex('rectangular_parquet_nor_gl'), tex('rectangular_parquet_Rough'),
    tex('plastered_wall_04_nor_gl'), tex('leafy_grass_Diffuse', true), tex('leafy_grass_nor_gl'),
    tex('rectangular_paving_Diffuse', true), tex('rectangular_paving_nor_gl'),
  ]);
  return { models: Object.fromEntries(models), tex: { floor, floorN, floorR, plaster, grass, grassN, pave, paveN } };
}

// ---------- utilidades ----------
const std = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
function box(parent, w, h, d, mat, x, y, z, r = 0) {
  const m = new THREE.Mesh(r ? RoundedBoxGeometry(w, h, d, r) : new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

function outdoor(night) {
  return canvasTex(512, 640, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0, night ? '#07132e' : '#6fb1e8'); sky.addColorStop(1, night ? '#233a66' : '#d5ebf5');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (night) {
      g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = rnd(0.2, 0.9); g.fillRect(rnd(0, W), rnd(0, H * 0.55), 2, 2); }
      g.globalAlpha = 1; g.fillStyle = '#e8ecf4'; g.beginPath(); g.arc(W * 0.7, H * 0.18, 34, 0, 7); g.fill();
    } else {
      g.fillStyle = 'rgba(238,244,248,.85)';
      for (const [x, y, s] of [[110, 130, 1], [350, 220, .7]]) for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + rnd(-55, 55) * s, y + rnd(-12, 12) * s, rnd(24, 48) * s, rnd(16, 28) * s, 0, 0, 7); g.fill(); }
    }
    const hill = (y, amp, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.012 + y) * amp); g.lineTo(W, H); g.fill(); };
    hill(H * 0.66, 30, night ? '#132444' : '#7ea98a'); hill(H * 0.76, 22, night ? '#0d1b31' : '#4f8a63');
    for (let i = 0; i < 260; i++) { g.fillStyle = night ? `hsl(160 30% ${rnd(5, 11)}%)` : `hsl(${rnd(100, 140)} 34% ${rnd(22, 40)}%)`; g.beginPath(); g.arc(rnd(0, W), rnd(H * 0.8, H), rnd(12, 34), 0, 7); g.fill(); }
  });
}

function windowUnit(room, w, h, { curtain = false, shutters = false } = {}) {
  const g = new THREE.Group();
  const day = outdoor(false), night = outdoor(true);
  const gm = new THREE.MeshBasicMaterial({ map: day });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); glass.position.z = 0.012; g.add(glass);
  room.nightHooks.push(n => { gm.map = n ? night : day; });
  const fr = std(0xece9e2, 0.45);
  const t = 0.07;
  for (const s of [-1, 1]) { box(g, w + t * 2, t, 0.09, fr, 0, s * (h / 2 + t / 2), 0.045, 0.012); box(g, t, h, 0.09, fr, s * (w / 2 + t / 2), 0, 0.045, 0.012); }
  box(g, 0.035, h, 0.04, fr, 0, 0, 0.035); box(g, w, 0.035, 0.04, fr, 0, h * 0.14, 0.035);
  box(g, w + 0.28, 0.05, 0.18, fr, 0, -h / 2 - t - 0.01, 0.09, 0.012);
  if (curtain) {
    const cm = std(0xe4ddd0, 0.95, { side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(0.34, h + 0.75, 40, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 75) * 0.028);
      geo.computeVertexNormals();
      const c = new THREE.Mesh(geo, cm); c.position.set(s * (w / 2 + 0.2), -0.12, 0.17); c.castShadow = c.receiveShadow = true; g.add(c);
    }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, w + 0.95, 12).rotateZ(Math.PI / 2), std(0x2b3140, 0.35, { metalness: 0.7 }));
    rod.position.set(0, h / 2 + 0.27, 0.17); g.add(rod);
  }
  if (shutters) {
    const sm = std(0xf0ede6, 0.6);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.26);
      box(g, 0.3, h + 0.1, 0.04, sm, x, 0, 0.03, 0.008);
      for (let i = 0; i < 9; i++) box(g, 0.24, 0.035, 0.025, sm, x, -h / 2 + 0.12 + i * (h - 0.18) / 8, 0.056).rotation.x = -0.5;
    }
  }
  return g;
}

function lampShade(room, y, r, h) {
  const g = new THREE.Group();
  const m = std(0xefe4cc, 0.9, { side: THREE.DoubleSide, emissive: 0xffc57a, emissiveIntensity: 0.05 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 40, 1, true), m); s.position.y = y; g.add(s);
  room.nightHooks.push(n => { m.emissiveIntensity = n ? 0.85 : 0.05; });
  return g;
}
function floorLamp(room) {
  const g = lampShade(room, 1.55, 0.24, 0.3);
  const dark = std(0x2b3140, 0.35, { metalness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.45, 12), dark); pole.position.y = 0.73; pole.castShadow = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.035, 40), dark); base.position.y = 0.018; base.castShadow = true;
  g.add(pole, base); return g;
}
function tableLamp(room) {
  const g = lampShade(room, 0.37, 0.15, 0.19);
  const c = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.095, 0.07], [0.05, 0.17], [0.012, 0.22], [0.012, 0.3]].map(p => new THREE.Vector2(...p)), 32),
    new THREE.MeshPhysicalMaterial({ color: 0x0d4fa0, roughness: 0.25, clearcoat: 1 }));
  c.castShadow = true; g.add(c); return g;
}

function rug(w, d, base, line) {
  const t = canvasTex(1024, Math.round(1024 * d / w), (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,30,20'},${rnd(0.03, 0.12)})`; g.fillRect(rnd(0, W), rnd(0, H), rnd(2, 9), 2); }
    g.strokeStyle = line; g.lineWidth = 9; g.strokeRect(38, 38, W - 76, H - 76);
    g.lineWidth = 3; g.strokeRect(62, 62, W - 124, H - 124);
  });
  const m = new THREE.Mesh(RoundedBoxGeometry(w, 0.022, d, 0.01), std(0xc6c6c6, 0.98, { map: t }));
  // UV plana vista de cima
  const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 0.5 - p.getZ(i) / d);
  m.receiveShadow = true; return m;
}

function artFrame(w, h, variant) {
  const g = new THREE.Group();
  const t = canvasTex(360, Math.round(360 * h / w), (c, W, H) => {
    c.fillStyle = '#efe9dc'; c.fillRect(0, 0, W, H);
    const blob = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x * W, y * H, r * W, 0, 7); c.fill(); };
    if (variant) { c.fillStyle = '#024a7f'; c.fillRect(W * 0.16, H * 0.46, W * 0.68, H * 0.38); blob(0.5, 0.46, 0.34, '#ad6c55'); c.fillStyle = '#efe9dc'; c.fillRect(W * 0.1, H * 0.47, W * 0.8, H * 0.035); blob(0.68, 0.2, 0.09, '#d9c15b'); }
    else { c.strokeStyle = '#0d4fa0'; c.lineWidth = W * 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.18, H * 0.72); c.bezierCurveTo(W * 0.35, H * 0.18, W * 0.62, H * 0.9, W * 0.82, H * 0.3); c.stroke(); blob(0.34, 0.24, 0.12, '#d9c15b'); blob(0.7, 0.76, 0.1, '#91a392'); }
  });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), std(0xffffff, 0.8, { map: t })); art.position.z = 0.022; g.add(art);
  const fm = std(0x9a6f47, 0.45);
  for (const s of [-1, 1]) { box(g, w, 0.032, 0.045, fm, 0, s * (h / 2 - 0.016), 0.022, 0.006); box(g, 0.032, h - 0.06, 0.045, fm, s * (w / 2 - 0.016), 0, 0.022, 0.006); }
  return g;
}

function weave() {
  const t = canvasTex(128, 128, (c, W, H) => {
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const v = Math.random() < 0.5 ? 255 : 150; c.fillStyle = `rgba(${v},${v},${v},.45)`; const h = i % 2; c.fillRect(rnd(0, W), rnd(0, H), h ? 6 : 1.5, h ? 1.5 : 6); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t;
}
function sofa() {
  const g = new THREE.Group(), map = weave();
  const fab = std(0x2c4268, 1, { map, bumpMap: map, bumpScale: 1.4, envMapIntensity: 0.4 }), fab2 = std(0x354e78, 1, { map, bumpMap: map, bumpScale: 1.4, envMapIntensity: 0.4 }), leg = std(0x8a5f3c, 0.45);
  box(g, 2.5, 0.2, 0.95, fab, 0, 0.24, 0, 0.07);
  for (const s of [-1, 1]) {
    box(g, 0.24, 0.46, 0.98, fab, s * 1.23, 0.4, 0, 0.11);
    box(g, 0.98, 0.18, 0.76, fab2, s * 0.555, 0.42, 0.08, 0.085);
    const b = box(g, 1.04, 0.5, 0.24, fab2, s * 0.56, 0.68, -0.27, 0.115); b.rotation.x = -0.14;
    for (const z of [-0.38, 0.38]) box(g, 0.06, 0.14, 0.06, leg, s * 1.18, 0.07, z, 0.015);
  }
  box(g, 2.42, 0.5, 0.18, fab, 0, 0.55, -0.39, 0.08);
  for (const [x, c, rz] of [[-0.82, 0xa98a34, 0.12], [0.8, 0xb9b2a3, -0.1]]) {
    const p = box(g, 0.44, 0.4, 0.14, std(c, 1, { map, bumpMap: map, bumpScale: 1, envMapIntensity: 0.35 }), x, 0.7, -0.08, 0.068); p.rotation.set(-0.3, 0, rz);
  }
  return g;
}

function makePlacer(assets, group) {
  return (name, { x = 0, y = 0, z = 0, ry = 0, w, h, sx = 1 }) => {
    const obj = assets.models[name].clone(true);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 0.45; } });
    const bb = new THREE.Box3().setFromObject(obj), size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const k = w ? w / size.x : h ? h / size.y : 1;
    obj.position.set(-c.x, -bb.min.y, -c.z);
    const holder = new THREE.Group(); holder.add(obj);
    holder.scale.set(k * sx, k, k); holder.rotation.y = ry; holder.position.set(x, y, z);
    group.add(holder);
    holder.userData.size = size.multiplyScalar(k);
    return holder;
  };
}

// ---------- casca pintável ----------
function shell(room, assets, paint, uNow, { W, D, Hb, Hs, names, excluded, base }) {
  const defs = [
    { id: 'esq', name: names[0], w: D, h: Hs, pos: [-W / 2, Hs / 2, D / 2], ry: Math.PI / 2, ex: excluded[0] },
    { id: 'fundo', name: names[1], w: W, h: Hb, pos: [0, Hb / 2, 0], ry: 0, ex: excluded[1] },
    { id: 'dir', name: names[2], w: D, h: Hs, pos: [W / 2, Hs / 2, D / 2], ry: -Math.PI / 2, ex: excluded[2] },
  ];
  const edge = std(0xe7e2d8, 0.8);
  room.walls = defs.map(d => {
    const pw = paint.createWall(d.w, d.h, d.ex);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), makeWallMaterial(pw, base, assets.tex.plaster, uNow));
    mesh.position.set(...d.pos); mesh.rotation.y = d.ry; mesh.receiveShadow = true;
    mesh.material.envMapIntensity = 0.25;
    room.group.add(mesh);
    // espessura atrás da parede
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.ry);
    const slab = box(room.group, d.w + (d.id === 'fundo' ? 0.3 : 0), d.h, 0.14, edge, d.pos[0] - n.x * 0.072, d.pos[1], d.pos[2] - n.z * 0.072);
    slab.rotation.y = d.ry; slab.castShadow = false;
    const wall = { id: d.id, name: d.name, mesh, pw, w: d.w, h: d.h, normal: n };
    mesh.userData.wall = wall;
    // coloca um objeto na parede em coordenadas locais (x da esquerda, y do chão)
    wall.mount = (obj, x, y, off = 0) => {
      const local = new THREE.Vector3(x - d.w / 2, y - d.h / 2, off);
      obj.position.copy(mesh.localToWorld(local)); obj.rotation.y = d.ry; room.group.add(obj);
    };
    mesh.updateMatrixWorld(true);
    return wall;
  });
}

function pedestal(room, W, D) {
  box(room.group, W + 0.3, 0.3, D + 0.16, std(0x10285c, 0.55), 0, -0.153, D / 2 - 0.07, 0.03).castShadow = false;
}

function indoorFloor(room, assets, W, D) {
  const t = assets.tex;
  const clone = x => { const c = x.clone(); c.repeat.set(W / 2.2, D / 2.2); c.needsUpdate = true; return c; };
  const f = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: clone(t.floor), normalMap: clone(t.floorN), roughnessMap: clone(t.floorR), roughness: 0.85, envMapIntensity: 0.4 }));
  f.position.set(0, 0.004, D / 2); f.receiveShadow = true; room.group.add(f);
}

function baseboards(room, W, D, skipRight) {
  const m = std(0xf0ede6, 0.5);
  box(room.group, W, 0.09, 0.025, m, 0, 0.049, 0.0125);
  box(room.group, 0.025, 0.09, D, m, -W / 2 + 0.0125, 0.049, D / 2);
  if (skipRight) { const [a, b] = skipRight; box(room.group, 0.025, 0.09, a, m, W / 2 - 0.0125, 0.049, a / 2); box(room.group, 0.025, 0.09, D - b, m, W / 2 - 0.0125, 0.049, (D + b) / 2); }
  else box(room.group, 0.025, 0.09, D, m, W / 2 - 0.0125, 0.049, D / 2);
}

function doorUnit(w, h, color) {
  const g = new THREE.Group();
  const fr = std(0xf0ede6, 0.45), leaf = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5 });
  box(g, w, h, 0.05, leaf, 0, h / 2, 0.025, 0.008);
  for (const [py, ph] of [[h * 0.27, h * 0.36], [h * 0.73, h * 0.38]]) box(g, w * 0.68, ph, 0.03, leaf, 0, py, 0.052, 0.012);
  for (const s of [-1, 1]) box(g, 0.08, h + 0.08, 0.09, fr, s * (w / 2 + 0.04), h / 2 + 0.04, 0.045, 0.012);
  box(g, w + 0.16, 0.08, 0.09, fr, 0, h + 0.04, 0.045, 0.012);
  const brass = std(0xc9a45c, 0.25, { metalness: 0.95 });
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 16), brass); k.position.set(w * 0.36, h * 0.47, 0.095); g.add(k);
  return g;
}

// ---------- sala ----------
function sala(assets, paint, uNow) {
  const room = { id: 'sala', name: 'Sala', title: 'Sua sala', group: new THREE.Group(), nightHooks: [] };
  const W = 6.4, D = 4.2, H = 3;
  shell(room, assets, paint, uNow, {
    W, D, Hb: H, Hs: H, base: 0xd9d4ca, names: ['Esquerda', 'Fundo', 'Direita'],
    excluded: [[[1.9, 0.9, 1.4, 1.5]], [], [[2.1, 0, 1.1, 2.3]]],
  });
  pedestal(room, W, D); indoorFloor(room, assets, W, D); baseboards(room, W, D, [2.05, 3.15]);
  const g0 = room.group;
  const [L, B, R] = room.walls;
  L.mount(windowUnit(room, 1.3, 1.4, { curtain: true }), 2.6, 1.65);
  R.mount(doorUnit(0.95, 2.18, 0xe9e4da), 2.6, 0);
  const put = makePlacer(assets, room.group);
  const r = rug(3.5, 2.3, '#a99c86', '#0d4fa0'); r.position.set(0, 0.016, 1.95); room.group.add(r);
  const so = sofa(); so.position.set(0, 0, 0.62); g0.add(so);
  put('modern_coffee_table_01', { z: 2.05, h: 0.39, ry: Math.PI / 2 });
  put('ceramic_vase_01', { x: 0.28, y: 0.39, z: 2.03, h: 0.34 });
  put('potted_plant_04', { x: -0.3, y: 0.39, z: 2.1, h: 0.24 });
  put('modern_arm_chair_01', { x: -2.15, z: 2.15, ry: 1.0, h: 0.92 });
  put('side_table_01', { x: 1.75, z: 0.42, h: 0.55 });
  put('ceramic_vase_02', { x: 1.75, y: 0.55, z: 0.42, h: 0.32 });
  put('potted_plant_02', { x: 2.65, z: 0.55, h: 1.25 });
  const fl = floorLamp(room); fl.position.set(-1.8, 0, 0.42); room.group.add(fl);
  [-0.42, 0.42].forEach((x, i) => { const a = artFrame(0.54, 0.72, i); a.position.set(x, 1.91, 0); g0.add(a); });
  B.excluded = []; B.pw.excluded = [[W / 2 - 0.69, 1.55, 0.54, 0.72], [W / 2 + 0.15, 1.55, 0.54, 0.72]];
  room.lamp = [-1.8, 1.5, 0.55];
  room.can = [2.2, 0, 3.2];
  return room;
}

// ---------- quarto ----------
function quarto(assets, paint, uNow) {
  const room = { id: 'quarto', name: 'Quarto', title: 'Seu quarto', group: new THREE.Group(), nightHooks: [] };
  const W = 5.6, D = 4.1, H = 3;
  shell(room, assets, paint, uNow, {
    W, D, Hb: H, Hs: H, base: 0xd9d4ca, names: ['Esquerda', 'Cabeceira', 'Direita'],
    excluded: [[], [], [[1.25, 0.9, 1.4, 1.5]]],
  });
  pedestal(room, W, D); indoorFloor(room, assets, W, D); baseboards(room, W, D);
  const [, , R] = room.walls;
  R.mount(windowUnit(room, 1.3, 1.4, { curtain: true }), 1.95, 1.65);
  const g = room.group, put = makePlacer(assets, g);
  const r = rug(3.3, 2.4, '#aea390', '#75684f'); r.position.set(0, 0.016, 2.2); g.add(r);
  // cama
  const map = weave();
  const cloth = c => std(c, 1, { map, bumpMap: map, bumpScale: 1, envMapIntensity: 0.35 });
  const wood = std(0x7a5132, 0.5, { envMapIntensity: 0.4 }), linen = cloth(0xd8d2c5), duvet = cloth(0x223a66), pil = cloth(0xdfdacf), throwM = cloth(0x9c7c3e);
  box(g, 1.9, 1.15, 0.1, wood, 0, 0.6, 0.09, 0.045);
  box(g, 1.86, 0.24, 2.1, wood, 0, 0.21, 1.18, 0.03);
  for (const sx of [-0.85, 0.85]) for (const z of [0.25, 2.12]) box(g, 0.07, 0.1, 0.07, wood, sx, 0.05, z);
  box(g, 1.78, 0.22, 2.02, linen, 0, 0.43, 1.18, 0.09);
  box(g, 1.86, 0.16, 1.38, duvet, 0, 0.53, 1.53, 0.075);
  box(g, 1.82, 0.07, 0.26, linen, 0, 0.605, 0.88, 0.032);
  box(g, 1.9, 0.045, 0.42, throwM, 0, 0.615, 1.85, 0.02);
  for (const sx of [-0.43, 0.43]) { const p = box(g, 0.72, 0.2, 0.4, pil, sx, 0.64, 0.4, 0.095); p.rotation.x = -0.42; }
  const c = box(g, 0.44, 0.3, 0.13, cloth(0x0d4fa0), 0.05, 0.67, 0.66, 0.062); c.rotation.x = -0.35;
  for (const sx of [-1.35, 1.35]) {
    const n = put('painted_wooden_nightstand', { x: sx, z: 0.33, h: 0.58 });
    const l = tableLamp(room); l.position.set(sx, n.userData.size.y, 0.33); g.add(l);
  }
  [-0.42, 0.42].forEach((x, i) => { const a = artFrame(0.5, 0.68, 1 - i); a.position.set(x, 1.89, 0); g.add(a); });
  room.walls[1].pw.excluded = [[W / 2 - 0.67, 1.55, 0.5, 0.68], [W / 2 + 0.17, 1.55, 0.5, 0.68]];
  put('modern_arm_chair_01', { x: -2.0, z: 2.5, ry: 1.15, h: 0.9 });
  put('potted_plant_02', { x: -2.3, z: 0.55, h: 1.15 });
  room.lamp = [1.35, 1.1, 0.55];
  room.can = [2.0, 0, 3.1];
  return room;
}

// ---------- fachada ----------
function fachada(assets, paint, uNow) {
  const room = { id: 'fachada', name: 'Fachada', title: 'Sua fachada', group: new THREE.Group(), nightHooks: [] };
  const W = 7.2, D = 3.6, H = 3.1, Hs = 1.9;
  shell(room, assets, paint, uNow, {
    W, D, Hb: H, Hs, base: 0xd6d1c6, names: ['Muro esquerdo', 'Frente da casa', 'Muro direito'],
    excluded: [[], [[2.85, 0, 1.3, 2.35], [0.55, 0.9, 1.9, 1.35], [4.95, 0.9, 1.9, 1.35]], []],
  });
  pedestal(room, W, D);
  const g = room.group, put = makePlacer(assets, g), t = assets.tex;
  const tile = (x, rx, ry) => { const c = x.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2),
    std(0x8ba678, 0.95, { map: tile(t.grass, 4, 2), normalMap: tile(t.grassN, 4, 2) }));
  lawn.position.set(0, 0.004, D / 2); lawn.receiveShadow = true; g.add(lawn);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.35, D).rotateX(-Math.PI / 2),
    std(0xcfcfcf, 0.9, { map: tile(t.pave, 0.8, 2), normalMap: tile(t.paveN, 0.8, 2) }));
  path.position.set(-0.1, 0.012, D / 2); path.receiveShadow = true; g.add(path);
  const [L, B, R] = room.walls;
  B.mount(doorUnit(1.05, 2.22, 0x12356f), 3.5, 0);
  B.mount(windowUnit(room, 1.15, 1.15, { shutters: true }), 1.5, 1.56);
  B.mount(windowUnit(room, 1.15, 1.15, { shutters: true }), 5.9, 1.56);
  // telhado de telhas
  const roofT = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#5a2f22'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 42) {
      const gr = c.createLinearGradient(x, 0, x + 32, 0);
      const l = rnd(34, 46); gr.addColorStop(0, `hsl(16 52% ${l - 16}%)`); gr.addColorStop(0.5, `hsl(17 56% ${l + 6}%)`); gr.addColorStop(1, `hsl(16 52% ${l - 16}%)`);
      c.fillStyle = gr; c.beginPath(); c.roundRect(x + 1, y, 30, 40, [0, 0, 15, 15]); c.fill();
    }
  });
  const roof = box(g, W + 0.55, 0.09, 1.05, std(0xffffff, 0.75, { map: roofT }), 0, H + 0.2, -0.05);
  roof.rotation.x = 0.5;
  box(g, W + 0.55, 0.07, 0.08, std(0xf0ede6, 0.5), 0, H - 0.055, 0.42);
  box(g, W + 0.3, 0.1, 0.2, std(0xf0ede6, 0.5), 0, H + 0.02, -0.02);
  for (const w of [L, R]) {
    const cap = box(g, 0.24, 0.07, D + 0.02, std(0xe9e5dc, 0.7), w.mesh.position.x + w.normal.x * -0.06, Hs + 0.035, D / 2, 0.015);
    cap.castShadow = true;
  }
  // calçada de entrada, plantas e banco
  box(g, 1.5, 0.08, 0.45, std(0xbab4a8, 0.85), -0.1, 0.04, 0.23, 0.015);
  for (const [x, h] of [[-0.95, 0.85], [0.75, 0.85]]) {
    const pot = put('planter_pot_clay', { x, z: 0.34, h: 0.34 });
    put('potted_plant_02', { x, y: 0.06, z: 0.34, h });
    pot.renderOrder = 1;
  }
  for (const x of [-2.1]) for (const dx of [-0.32, 0.32]) {
    put('planter_box_01', { x: x + dx, z: 0.3, w: 0.62 });
    put('potted_plant_04', { x: x + dx, y: 0.16, z: 0.3, h: 0.42 });
  }
  put('painted_wooden_bench', { x: 2.3, z: 0.45, w: 1.25 });
  put('potted_plant_02', { x: -3.15, z: 0.5, h: 1.2 });
  put('potted_plant_02', { x: 3.15, z: 0.55, h: 1.05 });
  put('potted_plant_02', { x: -3.2, z: 2.6, h: 0.8 });
  // arandelas
  const glow = std(0xfff0cf, 0.4, { emissive: 0xffc57a, emissiveIntensity: 0.1 });
  room.nightHooks.push(n => { glow.emissiveIntensity = n ? 1.3 : 0.1; });
  for (const x of [-0.9, 0.7]) {
    box(g, 0.11, 0.2, 0.09, glow, x, 2.0, 0.07, 0.03);
    box(g, 0.16, 0.04, 0.14, std(0x2b3140, 0.35, { metalness: 0.7 }), x, 2.12, 0.08, 0.008);
  }
  room.lamp = [-0.1, 2.1, 0.55];
  room.can = [2.75, 0, 2.6];
  return room;
}

export function buildRooms(assets, paint, uNow) {
  const rooms = [sala(assets, paint, uNow), quarto(assets, paint, uNow), fachada(assets, paint, uNow)];
  for (const r of rooms) {
    r.W = r.walls[1].w; r.D = r.walls[0].w; r.H = r.walls[1].h; r.group.visible = false;
  }
  return rooms;
}
