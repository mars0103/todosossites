/* cars.js: único módulo que cria/carrega os carros.
   Contrato do carro (igual para o placeholder procedural e para os GLB processados):
     car.root     Group  origem no chão, centro do entre-eixos, frente = +Z, X = esquerda
     car.chassis  Group  carroceria (recebe pitch/roll/heave da suspensão)
     car.wheels   [{pivot, spin, front, left, hub}]  ordem fl, fr, rl, rr; pivot esterça (Y), spin gira (X)
     car.dims     {L, W, H, wb, track, wr, frontZ, rearZ}
   GLB processados (tools/process-models) ficam em models/<id>.glb com nós nomeados
   body, wheel_fl, wheel_fr, wheel_rl, wheel_rr e materiais com prefixo paint/glass/head/tail/tire/rim/dark/trim. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SRGB = THREE.SRGBColorSpace;

/* ---------- textura de flake metálico (normal map ruidoso, bem sutil) ---------- */
let _flake;
function flakeMap() {
  if (_flake) return _flake;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), id = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const nx = 128 + (Math.random() - .5) * 90, ny = 128 + (Math.random() - .5) * 90;
    id.data[i * 4] = nx; id.data[i * 4 + 1] = ny; id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
  t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; _flake = t; return t;
}

export function paintMaterial(hex = '#888888', type = 'metal') {
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex), metalness: type === 'metal' ? .72 : .38, roughness: type === 'metal' ? .34 : .3,
    clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: 1.0,
    normalMap: flakeMap(), normalScale: new THREE.Vector2(.07, .07)
  });
  m.name = 'paint_concept';
  return m;
}

const std = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: .6, metalness: 0 }, o));

/* ---------- placeholder procedural ---------- */
const SPEC = {
  seal5: { // sedã
    L: 4.78, W: 1.84, H: 1.50, wb: 2.72, rear: 1.0, wr: .335, belt: 1.0, track: 1.58, ww: .225,
    top: [[0, .46], [0, .84], [.18, 1.0], [1.35, 1.01], [3.3, .99], [4.35, .84], [4.78, .64], [4.78, .42]],
    glass: [[1.30, 1.0], [1.88, 1.47], [2.92, 1.47], [3.4, 1.0]]
  },
  seagull: { // hatch pequeno
    L: 3.78, W: 1.72, H: 1.58, wb: 2.50, rear: .72, wr: .30, belt: .94, track: 1.50, ww: .185,
    top: [[0, .52], [0, .9], [.1, .95], [3.0, .93], [3.55, .80], [3.78, .62], [3.78, .44]],
    glass: [[.45, .94], [.62, 1.55], [2.35, 1.57], [3.0, .94]]
  },
  seal06gt: { // hatch/crossover esportivo
    L: 4.80, W: 1.88, H: 1.50, wb: 2.79, rear: 1.0, wr: .345, belt: 1.0, track: 1.60, ww: .235,
    top: [[0, .5], [0, .88], [.15, 1.02], [3.45, 1.0], [4.4, .84], [4.8, .62], [4.8, .42]],
    glass: [[.85, 1.0], [1.5, 1.48], [2.95, 1.5], [3.45, 1.0]]
  }
};

function sideShape(spec, mid) {
  const { rear, wb, wr } = spec, gr = .17, ar = wr + .07, cy = wr;
  const s = new THREE.Shape(), z0 = -mid;
  const P = (z, y) => [z - mid, y];
  const top = spec.top;
  let first = P(...top[0]); s.moveTo(first[0], first[1]);
  for (let i = 1; i < top.length; i++) { const p = P(...top[i]); s.lineTo(p[0], p[1]); }
  // base da frente para trás
  const axles = [rear + wb, rear];
  for (const cz of axles) {
    s.lineTo(cz - mid + ar, gr);
    for (let a = 0; a <= 14; a++) { const t = (a / 14) * Math.PI; s.lineTo(cz - mid + Math.cos(t) * ar, cy + Math.sin(t) * (ar)); }
    s.lineTo(cz - mid - ar, gr);
  }
  s.lineTo(first[0], gr); s.closePath();
  return s;
}

function extrudeX(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2); // shape x -> +z (frente), depth -> x
  return g;
}

function buildPlaceholder(id) {
  const spec = SPEC[id], mid = spec.rear + spec.wb / 2;
  const root = new THREE.Group(), chassis = new THREE.Group(); root.add(chassis);
  const mats = {
    paint: paintMaterial('#888', 'metal'),
    glass: new THREE.MeshPhysicalMaterial({ name: 'glass_ph', color: '#0b1118', roughness: .04, metalness: .0, transmission: 0, transparent: true, opacity: .82, envMapIntensity: 1.6, clearcoat: 1, depthWrite: false }),
    head: std('#cfd8e6', { emissive: '#ffffff', emissiveIntensity: .0, roughness: .2 }),
    tail: std('#4a0508', { emissive: '#ff1c25', emissiveIntensity: .25, roughness: .3 }),
    tire: std('#101012', { roughness: .85 }),
    rim: std('#9a9ea6', { roughness: .28, metalness: .9 }),
    dark: std('#0b0c0e', { roughness: .7 })
  };
  mats.paint.name = 'paint'; mats.glass.name = 'glass'; mats.head.name = 'head'; mats.tail.name = 'tail'; mats.tire.name = 'tire'; mats.rim.name = 'rim'; mats.dark.name = 'dark';
  const bevel = .05;
  const body = new THREE.Mesh(extrudeX(sideShape(spec, mid), spec.W, bevel), mats.paint); body.name = 'body_lower'; chassis.add(body);
  // cabine (vidro) + teto
  const gs = new THREE.Shape(); spec.glass.forEach(([z, y], i) => i ? gs.lineTo(z - mid, y) : gs.moveTo(z - mid, y)); gs.closePath();
  const gw = spec.W * .84, cab = new THREE.Mesh(extrudeX(gs, gw, .035), mats.glass); cab.name = 'glass_cabin'; cab.renderOrder = 2; chassis.add(cab);
  const gl = spec.glass, rz0 = gl[1][0] - mid, rz1 = gl[2][0] - mid;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(gw * .98, .035, rz1 - rz0 + .05), mats.paint); roof.position.set(0, gl[1][1] + .002, (rz0 + rz1) / 2); chassis.add(roof);
  // faróis e lanternas
  const hl = new THREE.BoxGeometry(.46, .075, .06);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(hl, mats.head); h.position.set(s * (spec.W / 2 - .30), .76, spec.L - mid - .02); h.rotation.y = s * .0; h.name = 'head_' + s; chassis.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(.44, .07, .06), mats.tail); t.position.set(s * (spec.W / 2 - .30), .88, -mid + .02); t.name = 'tail_' + s; chassis.add(t);
  }
  const grill = new THREE.Mesh(new THREE.BoxGeometry(.7, .13, .05), mats.dark); grill.position.set(0, .56, spec.L - mid - .005); chassis.add(grill);
  // rodas
  const wheels = [], zf = spec.wb / 2, zr = -spec.wb / 2, tx = spec.track / 2;
  const tireG = new THREE.CylinderGeometry(spec.wr, spec.wr, spec.ww, 40); tireG.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(spec.wr * .66, spec.wr * .66, spec.ww + .01, 32); rimG.rotateZ(Math.PI / 2);
  const spokeG = new THREE.BoxGeometry(spec.ww + .02, spec.wr * .12, spec.wr * 1.1);
  const order = [['fl', 1, zf, true], ['fr', -1, zf, true], ['rl', 1, zr, false], ['rr', -1, zr, false]];
  for (const [n, sx, z, front] of order) {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(sx * tx, spec.wr, z); pivot.name = 'wheel_' + n; spin.name = 'spin';
    spin.add(new THREE.Mesh(tireG, mats.tire), new THREE.Mesh(rimG, mats.rim));
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(spokeG, mats.rim); sp.rotation.x = k * Math.PI * 2 / 5; spin.add(sp); }
    // espelha para o lado direito ficar com a face externa certa (cilindros simétricos, não precisa)
    pivot.add(spin); root.add(pivot);
    wheels.push({ pivot, spin, front, left: sx > 0, hub: pivot.position.clone() });
  }
  const dims = { L: spec.L, W: spec.W, H: spec.H, wb: spec.wb, track: spec.track, wr: spec.wr, frontZ: spec.L - mid, rearZ: -mid };
  return { root, chassis, wheels, dims, mats, roles: { paint: [mats.paint], glass: [mats.glass], head: [mats.head], tail: [mats.tail], rim: [mats.rim], tire: [mats.tire] }, placeholder: true };
}

/* ---------- Car ---------- */
export class Car {
  constructor(id, parts) {
    Object.assign(this, parts); this.id = id;
    this.lightsOn = false; this.braking = false; this.paint = null;
    this.spots = [];
    const d = this.dims;
    for (const s of [-1, 1]) {
      const sp = new THREE.SpotLight('#f4f8ff', 0, 60, .5, .6, 1.2);
      sp.position.set(s * (d.W / 2 - .3), .76, d.frontZ - .1); sp.target.position.set(s * .5, .2, d.frontZ + 14);
      this.chassis.add(sp, sp.target); this.spots.push(sp);
    }
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    // vidros por último
    this.root.traverse(o => { if (o.isMesh && (Array.isArray(o.material) ? o.material : [o.material]).some(m => this.roles.glass.includes(m))) { o.castShadow = false; o.renderOrder = 2; } });
    this.setLights(false);
  }
  setPaint(hex, type = 'metal') {
    const t = type === 'metal' ? .72 : .38, r = type === 'metal' ? .34 : .3;
    const cc = new THREE.Color(hex), lum = .2126 * cc.r + .7152 * cc.g + .0722 * cc.b;
    for (const m of this.roles.paint) { m.color.set(hex); m.metalness = t; m.roughness = r; m.envMapIntensity = lum < .08 ? .62 : lum < .3 ? .85 : 1; m.needsUpdate = true; }
    this.paint = hex;
  }
  setRimColor(hex) { // null = original
    this.rimOrig = this.rimOrig || this.roles.rim.map(m => ({ c: m.color.clone(), m: m.metalness, r: m.roughness }));
    this.roles.rim.forEach((m, i) => { if (!hex) { m.color.copy(this.rimOrig[i].c); m.metalness = this.rimOrig[i].m; m.roughness = this.rimOrig[i].r; } else { m.color.set(hex); m.metalness = .85; m.roughness = .3; } });
  }
  setGlassTint(dark) { for (const m of this.roles.glass) { m.opacity = dark ? .94 : (m.userData.op0 ?? (m.userData.op0 = m.opacity)); if (!m.userData.op0) m.userData.op0 = .82; if (!dark) m.opacity = m.userData.op0; } }
  setLights(on) {
    this.lightsOn = on; this.spots.forEach(s => s.intensity = on ? 70 : 0);
    this.roles.head.forEach(m => { if (m.emissive) { m.emissive.set('#e8f1ff'); m.emissiveIntensity = on ? 3.2 : 0; } });
    this._tail();
  }
  setBrake(b) { this.braking = b; this._tail(); }
  _tail() { this.roles.tail.forEach(m => { if (m.emissive) { m.emissive.set('#ff1c25'); m.emissiveIntensity = this.braking ? 4 : (this.lightsOn ? 1.6 : .3); } }); }
  setSteer(a) { for (const w of this.wheels) if (w.front) w.pivot.rotation.y = a; }
  spinWheels(rad) { for (const w of this.wheels) w.spin.rotation.x += rad; }
}

const _loader = new GLTFLoader();
const _cache = {};

function matRole(name) {
  const n = (name || '').toLowerCase();
  if (/^paint/.test(n)) return 'paint'; if (/^glass/.test(n)) return 'glass'; if (/^head/.test(n)) return 'head';
  if (/^tail/.test(n)) return 'tail'; if (/^tire/.test(n)) return 'tire'; if (/^rim/.test(n)) return 'rim'; return null;
}

async function fromGLB(id, url, meta) {
  const gltf = await _loader.loadAsync(url);
  const root = new THREE.Group(), chassis = new THREE.Group(); root.add(chassis);
  const scene = gltf.scene, wheels = [], byName = {};
  scene.traverse(o => { if (o.name) byName[o.name] = o; });
  const roles = { paint: [], glass: [], head: [], tail: [], rim: [], tire: [] };
  const sharedPaint = paintMaterial('#888888', 'metal'); roles.paint.push(sharedPaint);
  const seen = new Set();
  scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = true;
    const arr = Array.isArray(o.material) ? o.material : [o.material];
    const nm = arr.map(m => {
      const r = matRole(m.name);
      if (r === 'paint') return sharedPaint;
      if (!seen.has(m)) {
        seen.add(m); if (r) roles[r].push(m);
        if (r === 'glass') { m.transparent = true; m.depthWrite = false; m.envMapIntensity = 1.6; m.roughness = .04; m.metalness = 0; m.userData.op0 = m.opacity; }
        if (r === 'tire') { m.envMapIntensity = .5; }
        if (r === 'rim') { m.envMapIntensity = .9; m.color.set('#4b4f56'); m.metalness = .8; m.roughness = .42; }
        if (m.map) { m.map.anisotropy = 8; }
      }
      return m;
    });
    o.material = Array.isArray(o.material) ? nm : nm[0];
  });
  for (const n of ['fl', 'fr', 'rl', 'rr']) {
    const piv = byName['wheel_' + n]; if (!piv) continue;
    const hub = piv.position.clone(), front = n[0] === 'f', left = n[1] === 'l';
    const spin = new THREE.Group(); spin.name = 'spin';
    [...piv.children].forEach(c => spin.add(c)); piv.add(spin);
    piv.removeFromParent(); root.add(piv);
    wheels.push({ pivot: piv, spin, front, left, hub });
  }
  [...scene.children].forEach(c => { if (!/^wheel_/.test(c.name)) chassis.add(c); });
  return { root, chassis, wheels, dims: meta.dims, mats: {}, roles, placeholder: false, hasInterior: !!meta.hasInterior };
}

export async function loadCar(id, onInfo) {
  if (_cache[id]) return _cache[id];
  let meta = null;
  try { const r = await fetch('models/manifest.json', { cache: 'no-cache' }); if (r.ok) meta = (await r.json())[id] || null; } catch (e) { /* sem manifesto */ }
  let parts;
  if (meta) {
    try { parts = await fromGLB(id, 'models/' + meta.file, meta); } catch (e) { console.warn('GLB falhou, usando placeholder', id, e); }
  }
  if (!parts) parts = buildPlaceholder(id);
  const car = new Car(id, parts);
  onInfo && onInfo({ placeholder: parts.placeholder });
  _cache[id] = car; return car;
}

export const hasRealModels = async () => { try { const r = await fetch('models/manifest.json', { cache: 'no-cache' }); return r.ok; } catch (e) { return false; } };
