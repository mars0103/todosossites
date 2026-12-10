/* studio.js: visão 3D do montador (órbita, ângulos, cenários, reflexo no piso, sombra de contato). */
import * as THREE from 'three';
import { makeSky } from './world.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrapPI = a => Math.atan2(Math.sin(a), Math.cos(a));

function radialTex(inner, outer, size = 256, shape = 'circle') {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); gr.addColorStop(0, inner); gr.addColorStop(.55, shape === 'floor' ? inner : inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shadowTex() {
  const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(48, 70, S - 96, S - 140, 40); g.fill();
  g.filter = 'blur(5px)'; g.globalAlpha = .55; g.beginPath(); g.roundRect(70, 90, S - 140, S - 180, 28); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}

function studioEnv(renderer, tint) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint.room), side: THREE.BackSide })); room.position.y = 8; s.add(room);
  const strip = (w, h, x, y, z, rx, ry, rz, I, col = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); s.add(m); };
  strip(14, 5, 0, 15.5, 0, Math.PI / 2, 0, 0, 4.2);                       // softbox de teto
  strip(2.4, 12, -13, 7, 0, 0, Math.PI / 2, 0, 6);                         // tira lateral esq.
  strip(2.4, 12, 13, 7, 0, 0, -Math.PI / 2, 0, 6);                         // tira lateral dir.
  strip(10, 2.2, 0, 6, 15, 0, Math.PI, 0, 2.2, tint.accent);
  strip(10, 2.2, 0, 6, -15, 0, 0, 0, 2.2, '#ffffff');
  strip(6, 6, 9, 3, 13, 0, Math.PI * .8, 0, 1.6, tint.accent);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(s, .02, .1, 100); pm.dispose(); return rt.texture;
}

export const SCENARIOS = [
  { id: 'claro', name: 'Claro', bg: '#e5e8ec', floor: '#e5e8ec', room: '#cdd2d9', accent: '#ffffff', fa: .74, exposure: 1.0 },
  { id: 'cinza', name: 'Cinza', bg: '#b7bdc6', floor: '#b7bdc6', room: '#8b929c', accent: '#ffffff', fa: .72, exposure: 1.05 },
  { id: 'dia', name: 'Entardecer', bg: null, floor: '#c9ccd1', sky: 'dia', fa: .78, exposure: 1.0 }
];

export class Studio {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, .1, 400);
    this.car = null; this.mirror = null; this.panel = 0; this.W = 1; this.H = 1;
    this.th = .75; this.ph = 1.38; this.rad = 7.2; this.tth = .75; this.tph = 1.38; this.trad = 7.2; this.minR = 3.2; this.maxR = 12;
    this.vel = 0; this.spin = false; this.idle = 0; this.dragging = false; this.tgtY = .62;
    this.envs = {}; this.sc = null;
    this.floorGrp = new THREE.Group(); this.scene.add(this.floorGrp);
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.position.y = .004; this.floorGrp.add(this.pool);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#000' }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.renderOrder = 1; this.floorGrp.add(this.floor);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: .78, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = .006; this.blob.renderOrder = 2; this.floorGrp.add(this.blob);
    this.key = new THREE.DirectionalLight('#ffffff', .0); this.scene.add(this.key);
    this.sky = null;
    this._bindInput();
  }
  _bindInput() {
    const el = this.r.domElement; let lx = 0, ly = 0, id = -1;
    el.addEventListener('pointerdown', e => { if (!this.active) return; this.dragging = true; id = e.pointerId; lx = e.clientX; ly = e.clientY; el.setPointerCapture(id); this.spin = false; this.onSpin && this.onSpin(false); document.body.classList.add('grabbing'); });
    el.addEventListener('pointermove', e => { if (!this.dragging || e.pointerId !== id) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; this.tth -= dx * .0075; this.th = this.tth; this.vel = -dx * .0075 * 60; this.tph = clamp(this.tph - dy * .004, .55, 1.52); this.idle = 0; });
    const up = e => { if (e.pointerId !== id) return; this.dragging = false; document.body.classList.remove('grabbing'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { if (!this.active) return; e.preventDefault(); this.trad = clamp(this.trad * (1 + Math.sign(e.deltaY) * .08), this.minR, this.maxR); this.idle = 0; }, { passive: false });
  }
  setScenario(id) {
    const sc = SCENARIOS.find(s => s.id === id) || SCENARIOS[0]; this.sc = sc;
    if (sc.sky) {
      if (!this.sky) { const { mesh } = makeSky('dia'); this.sky = mesh; this.scene.add(mesh); this.skyEnv = (() => { const pm = new THREE.PMREMGenerator(this.r), s = new THREE.Scene(); s.add(makeSky('dia').mesh); const t = pm.fromScene(s, 0, .1, 2000).texture; pm.dispose(); return t; })(); }
      this.sky.visible = true; this.scene.background = null; this.scene.environment = this.skyEnv; this.scene.fog = new THREE.Fog('#c9ccd1', 12, 27);
    } else {
      if (this.sky) this.sky.visible = false;
      if (!this.envs[id]) this.envs[id] = studioEnv(this.r, sc);
      this.scene.environment = this.envs[id]; this.scene.background = new THREE.Color(sc.bg);
      this.scene.fog = new THREE.Fog(sc.bg, 12, 27);
    }
    this.scene.environmentIntensity = sc.sky ? 1.1 : 1;
    this.r.toneMappingExposure = sc.exposure;
    // piso
    const fc = new THREE.Color(sc.floor);
    this.floor.material.color.copy(fc);
    const t = document.createElement('canvas'); t.width = t.height = 512; const g = t.getContext('2d'); const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    const gy = v => { const k = Math.round(255 * v); return `rgb(${k},${k},${k})`; }; const a0 = sc.fa ?? .5; gr.addColorStop(0, gy(a0)); gr.addColorStop(.35, gy(a0 + (1 - a0) * .45)); gr.addColorStop(.7, gy(a0 + (1 - a0) * .92)); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    this.floor.material.alphaMap = new THREE.CanvasTexture(t); this.floor.material.alphaMap.colorSpace = THREE.NoColorSpace; this.floor.material.needsUpdate = true; this.floor.scale.setScalar(1.3);
    this.pool.visible = false;
    this.floor.material.opacity = 1;
  }
  setCar(car) {
    if (this.car) { this.scene.remove(this.car.root); this.scene.remove(this.mirror); }
    this.car = car;
    // reseta posição/pose
    car.root.position.set(0, 0, 0); car.root.rotation.set(0, 0, 0); car.chassis.position.set(0, 0, 0); car.chassis.rotation.set(0, 0, 0); car.setSteer(0); car.setBrake(false);
    const d = car.dims; this.scene.add(car.root);
    const mir = car.root.clone(true); const lights = []; mir.traverse(o => { if (o.isLight) lights.push(o); }); lights.forEach(l => l.removeFromParent());
    this.mirror = new THREE.Group(); this.mirror.add(mir); this.mirror.scale.y = -1; this.mirror.traverse(o => { if (o.isMesh) { o.castShadow = false; } }); this.scene.add(this.mirror);
    this.mirrorSrc = car;
    this.blob.scale.set(d.W * 1.35, d.L * 1.12, 1); this.blob.position.z = (d.frontZ + d.rearZ) / 2; this.blob.rotation.z = 0;
    this.pool.scale.set(d.L * 2.4, d.L * 2.4, 1); this.pool.position.z = 0;
    this.trad = this.rad = d.L * 1.62 + 2.1; this.minR = d.L * .85 + 1; this.maxR = d.L * 3.2 + 3; this.tgtY = d.H * .42;
    this.syncMirror();
  }
  syncMirror() { // espelho recebe as mesmas poses de roda e carroceria (estático no montador)
    if (!this.car || !this.mirror) return;
    const a = []; this.car.root.traverse(o => { if (!o.isLight) a.push(o); }); const b = []; this.mirror.children[0].traverse(o => { if (!o.isLight) b.push(o); });
    for (let i = 0; i < Math.min(a.length, b.length); i++) { b[i].position.copy(a[i].position); b[i].quaternion.copy(a[i].quaternion); }
  }
  view(name) {
    this.spin = false; this.idle = 0;
    const m = { front: .0, side: Math.PI / 2, rear: Math.PI, three: .75 };
    let t = m[name]; const cur = this.tth; t = cur + wrapPI(t - cur); this.tth = t; this.tph = name === 'three' ? 1.38 : 1.46;
    this.trad = this.car ? this.car.dims.L * (name === 'side' ? 1.75 : 1.6) + 2.1 : 7;
  }
  setSpin(on) { this.spin = on; this.idle = 0; }
  resize(w, h, panel) { this.W = w; this.H = h; this.panel = panel; this.camera.aspect = w / h; this.camera.setViewOffset(w, h, panel / 2, 0, w, h); this.camera.updateProjectionMatrix(); }
  update(dt) {
    if (!this.car) return;
    if (!this.dragging) {
      if (this.spin) this.tth += dt * .55; else { this.idle += dt; if (this.idle > 7) this.tth += dt * .08; else { this.tth += this.vel * dt; this.vel *= Math.exp(-3.5 * dt); } }
    }
    this.th = damp(this.th, this.tth, this.dragging ? 40 : 5.5, dt); this.ph = damp(this.ph, this.tph, 6, dt); this.rad = damp(this.rad, this.trad, 5, dt);
    const sp = Math.sin(this.ph) * this.rad, cam = this.camera;
    cam.position.set(Math.sin(this.th) * sp, this.tgtY + Math.cos(this.ph) * this.rad * .9 + .35, Math.cos(this.th) * sp);
    cam.lookAt(0, this.tgtY, 0);
    if (this.sky) this.sky.position.copy(cam.position);
  }
  render() { this.r.render(this.scene, this.camera); }
}
