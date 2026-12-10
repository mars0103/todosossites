import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const Q = { low: false, locked: false, listeners: new Set() };
export function setLow(v) {
  if (Q.low === v) return; Q.low = v;
  Q.listeners.forEach(fn => fn(v));
}

export class Stage {
  constructor(canvas, { alpha = true, fov = 30, bloom = false, shadows = false, exposure = 1 } = {}) {
    this.canvas = canvas; this.host = canvas.parentElement; this.alpha = alpha;
    this.useBloom = bloom; this.useShadows = shadows;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
    const r = this.renderer;
    r.setClearColor(0x000000, alpha ? 0 : 1);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.localClippingEnabled = true;
    r.shadowMap.enabled = shadows && !Q.low; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);
    const pm = new THREE.PMREMGenerator(r);
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pm.dispose();
    this.visible = false; this.w = 1; this.h = 1; this.updates = [];
    this.pr = 1;
    this._io = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }, { rootMargin: '80px' });
    this._io.observe(this.host);
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.host);
    this.composer = null;
    this.resize(true);
    Q.listeners.add(() => this.applyQuality());
    this.applyQuality();
  }
  initComposer() {
    const r = this.renderer;
    const c = new EffectComposer(r);
    c.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.6, 0.88);
    c.addPass(this.bloomPass);
    c.addPass(new OutputPass());
    this.composer = c;
    c.setPixelRatio(this.pr); c.setSize(this.w, this.h);
  }
  applyQuality() {
    this.pr = Q.low ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.shadowMap.enabled = this.useShadows && !Q.low;
    this.scene.traverse(m => { if (m.material) { const a = Array.isArray(m.material) ? m.material : [m.material]; a.forEach(x => x.needsUpdate = true); } });
    this.resize(true);
  }
  resize(force) {
    const w = Math.max(2, this.host.clientWidth), h = Math.max(2, this.host.clientHeight);
    if (!force && w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h); }
    this.onResize && this.onResize(w, h);
  }
  render() {
    if (this.composer && this.useBloom && !Q.low) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}

// ---- texturas procedurais ----
export function asphaltTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#6d7077'; g.fillRect(0, 0, 512, 512);
  const id = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 34; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function streakTexture(kind) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 0);
  const col = { dark: '10,10,12', amber: '255,176,70', white: '255,255,255', blue: '120,170,230' }[kind];
  const a = kind === 'dark' ? 0.9 : 0.85;
  gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.25, `rgba(${col},${a * 0.5})`); gr.addColorStop(0.7, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr;
  const vg = g.createLinearGradient(0, 0, 0, 64); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(kind === 'dark' ? 0.3 : 0.5, 'rgba(0,0,0,1)'); vg.addColorStop(kind === 'dark' ? 0.72 : 0.5, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillRect(0, 0, 1024, 64);
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg; g.fillRect(0, 0, 1024, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

// ---- rua / cenário ----
function palm(x, z, h, s = 1) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25 * s, h * 0.4, 0), new THREE.Vector3(0.1 * s, h * 0.75, 0), new THREE.Vector3(0.5 * s, h, 0)]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0x8c6b4a, roughness: 0.9 }));
  trunk.castShadow = true; g.add(trunk);
  const fg = new THREE.PlaneGeometry(0.55, 3.2, 1, 10); fg.translate(0, 1.6, 0);
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -y * y * 0.09); const wv = 1 - Math.abs(y - 1.6) / 3; p.setX(i, p.getX(i) * (0.4 + wv)); }
  fg.computeVertexNormals();
  const fm = new THREE.MeshStandardMaterial({ color: 0x5a7a3a, roughness: 0.8, side: THREE.DoubleSide });
  const top = new THREE.Vector3(0.5 * s, h, 0);
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(fg, fm); f.position.copy(top);
    f.rotation.set(-1.15 + (i % 3) * 0.25, (i / 9) * Math.PI * 2, 0, 'YXZ'); f.rotation.order = 'YXZ'; f.castShadow = true; g.add(f);
  }
  g.position.set(x, 0, z); return g;
}
function bush(x, z, r) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: 0x4a6a3a, roughness: 0.9, flatShading: true }));
  m.position.set(x, r * 0.7, z); m.scale.y = 0.8; m.castShadow = true; return m;
}

export function buildStreet(stage, { sun = true } = {}) {
  const sc = stage.scene;
  const root = new THREE.Group(); sc.add(root);
  const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 0.6 });
  // calçada + quintal + rua
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(90, 9), std(0xd9cdb6, 1)); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.01, -1.6); yard.receiveShadow = true; root.add(yard);
  const side = new THREE.Mesh(new THREE.BoxGeometry(90, 0.14, 1.6), std(0xcfcfcf, 0.9)); side.position.set(0, 0.07, 3.8); side.receiveShadow = true; root.add(side);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 26), new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.75, envMapIntensity: 0.5 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 17.5); road.receiveShadow = true; root.add(road);
  const dashM = new THREE.MeshBasicMaterial({ color: 0xf2f2ee });
  const dashes = [];
  for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.2), dashM); d.rotation.x = -Math.PI / 2; d.position.set(-48 + i * 6.4, 0.012, 9.2); root.add(d); dashes.push(d); }
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.12), dashM); edge.rotation.x = -Math.PI / 2; edge.position.set(0, 0.012, 5.2); root.add(edge);
  // muro branco
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf5f4f0, roughness: 0.7, envMapIntensity: 0.7 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(70, 2.4, 0.3), wallM); wall.position.set(0, 1.2, -4.6); wall.castShadow = wall.receiveShadow = true; root.add(wall);
  const wall2 = new THREE.Mesh(new THREE.BoxGeometry(12, 1.1, 0.3), wallM); wall2.position.set(8, 0.55, 2.3); wall2.castShadow = wall2.receiveShadow = true; root.add(wall2);
  // vizinhos ao fundo
  [[-13.5, 6.5, 3.3, 5, 0xe9dcc2], [14, 8, 3.6, 5, 0xf0e8d8], [-26, 8, 3, 5, 0xe2d6bd]].forEach(([x, w, h, d, c]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, 0.85)); b.position.set(x, h / 2, -8.2); b.castShadow = b.receiveShadow = true; root.add(b);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.3, 0.1), new THREE.MeshStandardMaterial({ color: 0x28384f, roughness: 0.2, metalness: 0.5 })); win.position.set(x, h * 0.55, -8.2 + d / 2 + 0.03); root.add(win);
  });
  // vegetação
  const pa = [palm(-13.5, -3.4, 4.2, 1), palm(10.4, -3.2, 3.9, 1)]; pa.forEach(x => x.scale.setScalar(0.85)); root.add(...pa);
  [[-6.8, 0.6, 0.7], [-10.5, 0.2, 0.9], [7.2, -0.8, 0.8], [10.2, 0.4, 0.6], [-5.6, -2.4, 0.55], [12.2, -1.8, 0.9]].forEach(([x, z, r]) => root.add(bush(x, z, r)));

  // luz
  const hemi = new THREE.HemisphereLight(0xcfe2ff, 0xe0cfb0, 0.55); sc.add(hemi);
  let dir = null;
  if (sun) {
    dir = new THREE.DirectionalLight(0xffe2bf, 3.2); dir.position.set(-9, 11, 10);
    dir.castShadow = true; dir.shadow.mapSize.set(1536, 1536);
    const sh = dir.shadow.camera; sh.left = -16; sh.right = 16; sh.top = 14; sh.bottom = -8; sh.near = 1; sh.far = 45; dir.shadow.bias = -0.0004; dir.shadow.normalBias = 0.04;
    dir.target.position.set(0, 0, 0); sc.add(dir, dir.target);
  }
  // streaks (motion blur da rua)
  const streaks = [];
  const mk = (kind, y, z, w, hgt, speed, off) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ map: streakTexture(kind), transparent: true, depthWrite: false, opacity: 1 }));
    m.position.set(0, y, z); m.renderOrder = 5; m.material.toneMapped = false; root.add(m); streaks.push({ m, speed, off, w });
  };
  mk('dark', 0.4, 10.8, 34, 1.2, 3.2, 0);
  mk('dark', 0.2, 9.0, 24, 0.7, -2.4, 0.4);
  mk('amber', 0.12, 9.4, 22, 0.14, 6, 0.1);
  mk('amber', 0.5, 9.8, 18, 0.09, -5, 0.7);
  mk('white', 0.06, 8.8, 30, 0.08, 7, 0.55);
  mk('blue', 0.24, 10.2, 22, 0.08, 4, 0.2);
  mk('white', 0.28, 10.4, 20, 0.06, -6, 0.9);
  const speedK = { v: 1 };
  return {
    root, streaks, dir, speedK,
    update(t) {
      for (const s of streaks) {
        const range = 56;
        s.m.position.x = ((t * s.speed * speedK.v * 2 + s.off * range) % range) - range / 2;
        if (s.speed < 0) s.m.position.x = -((((-t * s.speed * speedK.v * 2) + s.off * range) % range) - range / 2);
      }
    },
  };
}
