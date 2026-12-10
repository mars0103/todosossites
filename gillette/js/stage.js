import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const FOV = 24;
const HEAD_C = new THREE.Vector3(0, 0.0, 0);

function tileTexture() {
  const W = 2048, H = 1536, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#10194a'; g.fillRect(0, 0, W, H);
  const tw = 256, th = 128;
  for (let y = 0, r = 0; y < H; y += th, r++) for (let x = -(r % 2) * tw / 2; x < W; x += tw) {
    const l = Math.random(); const base = 22 + l * 14;
    const gr = g.createLinearGradient(x, y, x + tw, y + th); gr.addColorStop(0, `rgb(${base - 6},${base + 4},${base * 2.5})`); gr.addColorStop(1, `rgb(${base - 10},${base},${base * 2.2})`);
    g.fillStyle = gr; g.fillRect(x + 3, y + 3, tw - 6, th - 6);
    const hl = g.createLinearGradient(x, y, x, y + th); hl.addColorStop(0, 'rgba(255,255,255,0.10)'); hl.addColorStop(0.15, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(x + 3, y + 3, tw - 6, th - 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function mirrorTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 640); gr.addColorStop(0, '#2f4f8c'); gr.addColorStop(0.5, '#1a2c66'); gr.addColorStop(1, '#0d1740'); g.fillStyle = gr; g.fillRect(0, 0, 512, 640);
  const lamp = (x, y, r, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(255,236,205,${a})`); rg.addColorStop(1, 'rgba(255,236,205,0)'); g.fillStyle = rg; g.fillRect(0, 0, 512, 640); };
  lamp(80, 90, 210, 0.55); lamp(450, 60, 150, 0.3); lamp(260, 640, 280, 0.22);
  g.fillStyle = 'rgba(255,255,255,0.045)'; g.beginPath(); g.moveTo(0, 520); g.lineTo(512, 160); g.lineTo(512, 260); g.lineTo(0, 640); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rrShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }

export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.cb = opts; this.dirty = true; this.raf = 0; this.frameMs = []; this.low = matchMedia('(max-width:820px)').matches;
    this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
    if (!gl) throw new Error('sem webgl2');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.88;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0x0a1033, 1);
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 1.5); this.dpr = this.maxDpr; r.setPixelRatio(this.dpr);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
    this.frame = { cx: 0, cy: 0, w: 0, h: 0 }; this.camYaw = 0;
    this.buildEnv(); this.buildLights(); this.buildRoom();
    this.t0 = performance.now(); this.last = this.t0;
    this.fpsEl = null; if (/[?&]fps=1/.test(location.search)) { this.fpsEl = document.createElement('div'); this.fpsEl.className = 'fps'; document.body.appendChild(this.fpsEl); this.fc = 0; this.ft = performance.now(); }
    this.resize(); addEventListener('resize', () => this.resize());
  }

  buildEnv() {
    const env = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 20), new THREE.MeshBasicMaterial({ color: 0x0b1235, side: THREE.BackSide })); env.add(room);
    const panel = (w, h, c, k, pos, look) => { const m = new THREE.MeshBasicMaterial({ color: c }); m.color.multiplyScalar(k); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(...pos); p.lookAt(...look); env.add(p); };
    panel(8, 4, 0xfff1e0, 14, [-3, 6.5, 4], [0, 0, 0]);       // softbox superior esquerda (quente)
    panel(2, 8, 0xbcd8ff, 7, [7, 1, 3], [0, 0, 0]);            // faixa direita (fria)
    panel(1.4, 9, 0xfff4e6, 8, [-7.5, 1, 1], [0, 0, 0]);       // faixa esquerda
    panel(10, 3, 0x2f6bff, 2.5, [0, 2, -9], [0, 0, 0]);        // fundo azul
    panel(8, 2, 0xe9efff, 3, [0, -5, 4], [0, 0, 0]);            // rebatedor inferior
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.035).texture; pm.dispose();
    this.scene.environmentIntensity = 0.34;
  }

  buildLights() {
    const key = this.key = new THREE.DirectionalLight(0xfff0de, 2.4); key.position.set(-4.6, 4.6, 4.2); key.target.position.set(0, -0.2, 0);
    key.castShadow = true; key.shadow.mapSize.set(this.low ? 1024 : 2048, this.low ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
    const sc = key.shadow.camera; sc.left = -3.2; sc.right = 3.2; sc.top = 3.2; sc.bottom = -3.2; sc.near = 3; sc.far = 18; this.scene.add(key, key.target);
    const fill = this.fill = new THREE.DirectionalLight(0x8db4ff, 0.6); fill.position.set(5, 0.5, 4); this.scene.add(fill);
    const rim = this.rim = new THREE.DirectionalLight(0xa8ccff, 1.6); rim.position.set(3.5, 3, -4.5); this.scene.add(rim);
    this.scene.add(new THREE.HemisphereLight(0x9db4ff, 0x16204f, 0.15));
  }

  buildRoom() {
    const wallT = tileTexture(); wallT.repeat.set(1, 1);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.28, metalness: 0.0, bumpMap: wallT, bumpScale: 0.6, envMapIntensity: 0.7 })); wall.position.set(0, 0, -3.6); wall.receiveShadow = true; this.scene.add(wall);
    // espelho com moldura cromada
    const mt = mirrorTexture(), mw = 3.9, mh = 4.8, mz = -3.4;
    const mirror = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(mw, mh, 0.5), 24), new THREE.MeshBasicMaterial({ map: mt })); mirror.position.set(0, 0.1, mz);
    const uvA = mirror.geometry.attributes.uv, pA = mirror.geometry.attributes.position; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, pA.getX(i) / mw + 0.5, pA.getY(i) / mh + 0.5);
    this.scene.add(mirror);
    const fs = rrShape(mw + 0.22, mh + 0.22, 0.6); fs.holes.push(new THREE.Path(rrShape(mw, mh, 0.5).getPoints(24).reverse()));
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: 0xcfd6e2, metalness: 1, roughness: 0.2 }));
    frame.position.set(0, 0.1, mz - 0.02); frame.castShadow = true; frame.receiveShadow = true; this.scene.add(frame);
    // prateleira / bancada
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(7, 0.16, 1.3, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0x0c1230, roughness: 0.22, metalness: 0.3 })); shelf.position.set(0, -3.5, -2.9); shelf.receiveShadow = true; this.scene.add(shelf);
  }

  // área da tela (px) onde a cabeça deve ficar
  setFrame(cx, cy, w, h) { this.frame = { cx, cy, w, h }; this.resize(); }

  resize() {
    const W = innerWidth, H = innerHeight; this.W = W; this.H = H;
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(W, H, false); this.canvas.style.width = W + 'px'; this.canvas.style.height = H + 'px';
    const f = this.frame.w ? this.frame : { cx: W / 2, cy: H / 2, w: W, h: H };
    const cam = this.camera, tanH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), headH = 3.0, headW = 2.5;
    const dH = headH * H / (2 * tanH * f.h), dW = headW * H / (2 * tanH * f.w); const d = Math.max(dH, dW, 4.5);
    cam.aspect = W / H; cam.position.set(Math.sin(this.camYaw) * d, 0.12, Math.cos(this.camYaw) * d); cam.lookAt(HEAD_C);
    cam.clearViewOffset(); const dx = f.cx - W / 2, dy = f.cy - H / 2; cam.setViewOffset(W, H, -dx, -dy, W, H);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.dist = d; this.invalidate();
  }

  invalidate() { this.dirty = true; if (!this.raf) this.raf = requestAnimationFrame(t => this.loop(t)); }

  loop(t) {
    this.raf = 0; const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    const anim = this.cb.update ? this.cb.update(dt, t / 1000) : false; if (anim) this.dirty = true;
    if (this.dirty) {
      this.dirty = false;
      this.cb.beforeRender?.();
      this.renderer.render(this.scene, this.camera);
      this.cb.rendered?.();
      this.measure(t);
    }
    if (this.dirty || anim) this.raf = requestAnimationFrame(tt => this.loop(tt));
  }

  measure(t) {
    if (this.fpsEl) { this.fc++; if (t - this.ft > 500) { this.fpsEl.textContent = Math.round(this.fc * 1000 / (t - this.ft)) + ' fps · dpr ' + this.dpr.toFixed(2); this.fc = 0; this.ft = t; } }
    if (this._pt) { const ms = t - this._pt; if (ms < 80) { this.frameMs.push(ms); if (this.frameMs.length > 50) { const a = this.frameMs.reduce((x, y) => x + y) / this.frameMs.length; this.frameMs.length = 0; if (a > 19 && this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.15); this.resize(); } } } }
    this._pt = t;
  }

  // posição do ponteiro em coordenadas NDC
  ndc(x, y) { return new THREE.Vector2(x / this.W * 2 - 1, -(y / this.H * 2 - 1)); }
}
