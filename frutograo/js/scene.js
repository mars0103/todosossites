// Cena 3D procedural do conceito Fruto Grão. Three.js r160. Renderiza sob demanda.
// Abertura nova: um facão corta a embalagem ao meio e os grãos espirram. Depois segue a coreografia do Pilão.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const canvasTex = (w, h, fn, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// medidas da máquina (unidades locais)
const M = { SC: 0.75, TOP: 3.6, TRAY: -2.48, NOZ: 1.14, CZ: 0.45, KC: 1.3, BASE_Y: -3.13 };
// pacote
const PH = 4.7, PW = PH * (541 / 1100);
const cutJag = y => 0.028 * Math.sin(y * 2.7 + 0.6) + 0.014 * Math.sin(y * 7.3 + 1.2);
const bulge = (x, y) => { const u = x / (PW / 2), v = y / (PH / 2); return 0.42 * Math.pow(Math.max(0, 1 - u * u), 0.55) * (1 - 0.35 * v * v); };
// física dos grãos
const G = 17, REST = 0.42, DRAG = 1.5, TSPILL = 3.4, FLOOR_Y = -3.55;

export async function createStage(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  let dprMax = Math.min(window.devicePixelRatio || 1, 1.5), dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const key = new THREE.DirectionalLight(0xfff2e0, 2.4); key.position.set(-5, 9, 10); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffc89a, 1.2); rimL.position.set(8, 3, -6); scene.add(rimL);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2418, 0.4));

  const rig = new THREE.Group(); scene.add(rig);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1000);      // máquina engole o coador
  const linePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1000);  // linha de corte revelada pela ponta do facão

  // estado dirigido pela timeline
  const S = {
    t: 0, px: 0, py: 0,
    packY: -0.1, packS: 1,
    blade: 0, open: 0, away: 0, spill: 0, shake: 0, flash: 0, lines: 0,
    bf: 0, fy: -8, fs: 1.15, fx: 0, fRot: 0, fRock: 0,
    mY: -9.5, mDip: 0, knob: 0, light: 0,
    cupRise: 1, stream: 0, level: 0, steam: 0,
    camY: 0, pitch: 0.04, dist: 17, spread: 0, clip: 0,
  };

  // ---------- materiais ----------
  const mStd = (o) => new THREE.MeshStandardMaterial(o);
  const bodyM = mStd({ color: 0x2b2b2e, roughness: 0.34, metalness: 0.35, envMapIntensity: 1.2 });
  const bodyD = mStd({ color: 0x1a1a1c, roughness: 0.4, metalness: 0.3, envMapIntensity: 1.0 });
  const brasaM = mStd({ color: 0xff6a13, roughness: 0.32, metalness: 0.1, envMapIntensity: 1.1 });
  const creamM = mStd({ color: 0xf5efe6, roughness: 0.42, metalness: 0.02, envMapIntensity: 0.9 });
  const chromeM = mStd({ color: 0xffffff, roughness: 0.14, metalness: 1, envMapIntensity: 1.3 });
  const darkM = mStd({ color: 0x141414, roughness: 0.55, metalness: 0.1 });
  const goldM = mStd({ color: 0xc9a227, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1 });
  const ceramic = mStd({ color: 0xf5efe6, roughness: 0.18, metalness: 0, envMapIntensity: 1.0 });

  // ---------- grãos (spill + queda no coador) ----------
  const N = 240;
  const beanGeo = (() => {
    const g = new THREE.SphereGeometry(0.5, 28, 20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const l = Math.hypot(x, y, z) || 1; const nx = x / l, ny = y / l, nz = z / l;
      const w = Math.max(0, ny);
      const zo = nz - 0.1 * Math.sin(nx * 3.4);
      const grv = Math.exp(-(zo * zo) / 0.018) * w * (1 - nx * nx * 0.55);
      x = nx * 0.5; y = ny * 0.33 - grv * 0.15; z = nz * 0.25;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal, map = new Map();
    for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(4) + '|' + p.getY(i).toFixed(4) + '|' + p.getZ(i).toFixed(4); (map.get(k) || map.set(k, []).get(k)).push(i); }
    map.forEach(a => { if (a.length > 1) { let x = 0, y = 0, z = 0; a.forEach(i => { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }); const l = Math.hypot(x, y, z) || 1; a.forEach(i => n.setXYZ(i, x / l, y / l, z / l)); } });
    return g;
  })();
  const beanMat = mStd({ color: 0xffffff, roughness: 0.38, metalness: 0.0, envMapIntensity: 0.9, clippingPlanes: [plane] });
  const beans = new THREE.InstancedMesh(beanGeo, beanMat, N);
  beans.frustumCulled = false; rig.add(beans);
  const R = rng(7), B = [];
  const FR = 1.1, FH = 2.2;
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1;
    const x0 = (R() * 1.1 - 0.55), y0 = -1.9 + R() * 3.2, z0 = -0.25 - R() * 0.75;
    const o = Math.abs(x0) > 0.05 ? Math.sign(x0) : side;
    const b = {
      x0, y0, z0,
      vx: (o * 0.35 + side * 0.65) * (1.3 + 8.2 * Math.pow(R(), 0.8)),
      vy: -1.2 + R() * 6.8 + (1 - Math.abs(x0)) * 1.2,
      vz: 0.4 + R() * 5.2,
      dl: R() * 0.32 + (2.2 - y0) * 0.04,
      sh: 0.27 + R() * 0.2,
      sp: 0.27 + R() * 0.07,
      d: R() * 0.46,
      q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28)),
      ax: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
      spin: (R() - 0.5) * 16,
      gx: (R() - 0.5) * 1.5, gy: 0.9 + R() * 1.6, gz: (R() - 0.5) * 1.0,
      px: 0, py: 0, pz: 0, xr: 0, yr: 0, zr: 0,
    };
    b.xr = b.x0 + b.vx / DRAG; b.zr = b.z0 + b.vz / DRAG;
    b.yr = FLOOR_Y + 0.2265 * b.zr + 0.55 * Math.exp(-Math.pow(b.xr / 3.2, 2)) * R() + R() * 0.12;
    for (let k = 0; k < 40; k++) {
      const r = (FR - 0.17) * Math.sqrt(R()), th = R() * 6.283;
      const ytop = 0.5 * (1 - (r / FR) * (r / FR)) * 1.1 - 0.02;
      const y = -0.85 + (ytop + 0.85) * Math.pow(R(), 0.45);
      const rmax = y < 0 ? FR * (1 + y / FH) - 0.17 : FR - 0.17;
      if (r <= rmax) { b.px = Math.cos(th) * r; b.pz = Math.sin(th) * r * 0.95; b.py = y; break; }
    }
    beans.setColorAt(i, col.setHSL(0.04 + R() * 0.025, 0.5 + R() * 0.2, 0.045 + R() * 0.05));
    B.push(b);
  }
  beans.instanceColor.needsUpdate = true;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function yAt(b, tt) {
    let y = b.y0, v = b.vy, t = tt; const yf = b.yr;
    for (let k = 0; k < 5; k++) {
      const th = (v + Math.sqrt(v * v + 2 * G * (y - yf))) / G;
      if (t < th) return y + v * t - 0.5 * G * t * t;
      t -= th; v = -(v - G * th) * REST; y = yf; if (v < 0.7) return yf;
    }
    return yf;
  }
  function updateBeans() {
    const bf = S.bf, fs = S.fs, tau = S.spill * TSPILL;
    for (let i = 0; i < N; i++) {
      const b = B[i];
      const tt = tau - b.dl;
      const tb = clamp((bf - b.d) / 0.54, 0, 1);
      const e1 = smooth(tb / 0.5), e2 = clamp((tb - 0.5) / 0.5, 0, 1);
      const gx = S.fx + b.gx, gy = S.fy + b.gy, gz = b.gz;
      const px = S.fx + fs * b.px, py = S.fy + fs * b.py, pz = fs * b.pz;
      let x, y, z, sc, ang;
      const sat = tt > 0 ? (1 - Math.exp(-DRAG * tt)) / DRAG : 0;
      if (tb <= 0) {
        if (tt <= 0) { x = b.x0; y = b.y0; z = b.z0; }
        else { x = b.x0 + b.vx * sat; z = b.z0 + b.vz * sat; y = yAt(b, tt); }
        sc = b.sh;
      } else if (tb < 0.5) { x = lerp(b.xr, gx, e1); y = lerp(b.yr, gy, e1) + Math.sin(e1 * Math.PI) * 1.2; z = lerp(b.zr, gz, e1); sc = lerp(b.sh, b.sh * 0.55, e1); }
      else { x = lerp(gx, px, e2); y = lerp(gy, py, e2 * e2); z = lerp(gz, pz, e2); sc = lerp(b.sh * 0.55, b.sp * fs, e2); }
      if (tb >= 1) { x = px; y = py; z = pz; sc = b.sp * fs; }
      const tr = tt > 0 ? (1 - Math.exp(-1.3 * tt)) / 1.3 : 0;
      ang = (tr + bf * 1.2) * b.spin;
      _q2.setFromAxisAngle(b.ax, ang); _q.copy(b.q0).multiply(_q2);
      _p.set(x, y, z); _s.set(sc, sc, sc);
      _m.compose(_p, _q, _s); beans.setMatrixAt(i, _m);
    }
    beans.instanceMatrix.needsUpdate = true;
  }

  // ---------- pacote (foto real, cortado em duas metades) ----------
  const pack = new THREE.Group(); rig.add(pack);
  const texLoader = new THREE.TextureLoader();
  const packTex = await new Promise(r => texLoader.load('assets/pack-hero.png', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; r(t); }));
  const silTex = await (async () => {
    const img = await loadImg('assets/pack-hero.png');
    return canvasTex(img.width, img.height, (c, w, h) => { c.drawImage(img, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#b4b6bb'; c.fillRect(0, 0, w, h); });
  })();
  const frontMat = mStd({ map: packTex, emissiveMap: packTex, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.38, metalness: 0.05, envMapIntensity: 0.7, alphaTest: 0.5, side: THREE.FrontSide });
  frontMat.alphaToCoverage = true;
  const backMat = mStd({ map: silTex, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.3, alphaTest: 0.5, side: THREE.BackSide });
  function halfGeo(side) {
    const nx = 14, ny = 36, pos = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, y = (v - 0.5) * PH;
      for (let i = 0; i <= nx; i++) {
        const s = i / nx, xo = side * PW / 2, xg = lerp(xo, cutJag(y), s);
        pos.push(xg - xo, y, bulge(xg, y)); uv.push((xg + PW / 2) / PW, v);
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (side < 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const halves = [-1, 1].map(side => {
    const piv = new THREE.Group(); piv.position.x = side * PW / 2; pack.add(piv);
    const g = halfGeo(side);
    piv.add(new THREE.Mesh(g, frontMat)); piv.add(new THREE.Mesh(g, backMat));
    return piv;
  });
  // linha de corte brilhante (revelada pela ponta do facão)
  const seamGeo = new THREE.PlaneGeometry(0.075, PH - 0.05, 1, 36);
  { const p = seamGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, cutJag(y), y, bulge(cutJag(y), y) + 0.02); } }
  const seamMat = new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: [linePlane] });
  const seam = new THREE.Mesh(seamGeo, seamMat); pack.add(seam);

  // ---------- facão (procedural) ----------
  const bladeRoot = new THREE.Group(); rig.add(bladeRoot);
  const bladeSpin = new THREE.Group(); bladeRoot.add(bladeSpin); // gira o modelo para a pose final
  const LB = 4.5, WM = 1.3, TM = 0.05;
  const brushed = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, w, h); const r = rng(11);
    for (let i = 0; i < 900; i++) { const y = r() * h, l = 80 + r() * 700, x = r() * w, g = 90 + (r() * 110) | 0; c.strokeStyle = `rgba(${g},${g},${g},${0.12 + r() * 0.3})`; c.lineWidth = 0.5 + r() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (r() - 0.5) * 1.5); c.stroke(); }
  }, false);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  const bladeMat = mStd({ color: 0xffffff, vertexColors: true, metalness: 1, roughness: 0.42, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25, envMapIntensity: 2.6, side: THREE.DoubleSide });
  {
    const nu = 56, nv = 14, pos = [], uv = [], colr = [], idx = [];
    const wAt = u => { if (u < 0.85) return WM * (0.64 + 0.36 * smooth(u / 0.8)); const k = (u - 0.85) / 0.15; return WM * Math.pow(Math.max(0, 1 - k * k), 0.62); };
    const thick = (u, v) => { let t = TM * (1.3 - 0.55 * u); const e = Math.min(1, v / 0.3); t *= Math.pow(e, 1.25) * 0.97 + 0.03; t *= 1 + 0.3 * smooth((v - 0.8) / 0.2); const gv = (v - 0.62) / 0.07; t *= 1 - 0.28 * Math.exp(-gv * gv) * Math.min(1, u * 5) * (1 - smooth((u - 0.8) / 0.12)); return t; };
    const rowTop = [], rowBot = [];
    for (const sgn of [1, -1]) for (let j = 0; j <= nu; j++) for (let k = 0; k <= nv; k++) {
      const u = j / nu, v = k / nv, w = wAt(u);
      pos.push(-LB * (1 - u), -w * (1 - v), sgn * thick(u, v)); uv.push(u * 2.2, v);
      const edge = 1 - smooth(v / 0.16), spine = smooth((v - 0.85) / 0.15);
      const sh = 0.78 + 0.22 * Math.sin(u * 5 + v * 3);
      const c = clamp(0.95 * sh + edge * 0.45 - spine * 0.15, 0, 1.4); colr.push(c, c, c * 1.02);
    }
    const per = (nu + 1) * (nv + 1);
    for (let s = 0; s < 2; s++) for (let j = 0; j < nu; j++) for (let k = 0; k < nv; k++) {
      const a = s * per + j * (nv + 1) + k, b = a + (nv + 1), c = a + 1, d = b + 1;
      if (s === 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    for (let j = 0; j < nu; j++) { // dorso
      const A = per + j * (nv + 1) + nv, Bq = A + (nv + 1), C = j * (nv + 1) + nv, D = C + (nv + 1);
      idx.push(A, C, Bq, Bq, C, D);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx); g.computeVertexNormals();
    bladeSpin.add(new THREE.Mesh(g, bladeMat));
    // cabo de madeira + rebites
    const woodTex = canvasTex(512, 128, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6b3c1a'); gr.addColorStop(0.5, '#8a5127'); gr.addColorStop(1, '#5a3014'); c.fillStyle = gr; c.fillRect(0, 0, w, h); const r = rng(5);
      for (let i = 0; i < 160; i++) { const y = r() * h; c.strokeStyle = r() < 0.5 ? `rgba(40,18,6,${0.15 + r() * 0.3})` : `rgba(190,120,60,${0.1 + r() * 0.2})`; c.lineWidth = 0.6 + r() * 2.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 10, w * 0.6, y + (r() - 0.5) * 10, w, y + (r() - 0.5) * 8); c.stroke(); }
    });
    const woodM = mStd({ map: woodTex, roughness: 0.52, metalness: 0, envMapIntensity: 0.9 });
    const hl = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.46, 0.24, 5, 0.1), woodM); hl.position.set(-LB - 1.0, -0.3, 0); bladeSpin.add(hl);
    const pom = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.62, 0.3, 5, 0.12), woodM); pom.position.set(-LB - 1.95, -0.3, 0); bladeSpin.add(pom);
    const bol = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.66, 0.28, 3, 0.05), goldM); bol.position.set(-LB - 0.05, -0.31, 0); bladeSpin.add(bol);
    [0.5, 1.0, 1.5].forEach(o => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.3, 16), chromeM); r.rotation.x = Math.PI / 2; r.position.set(-LB - o - 0.1, -0.3, 0); bladeSpin.add(r); [-1, 1].forEach(sg => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), chromeM); h.scale.z = 0.4; h.position.set(-LB - o - 0.1, -0.3, sg * 0.15); bladeSpin.add(h); }); });
  }
  bladeRoot.visible = false;
  // linhas de velocidade 3D
  const streakGeo = new THREE.PlaneGeometry(1, 1); streakGeo.translate(0, 0.5, 0);
  const RS = rng(91);
  const streaks = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(streakGeo, new THREE.MeshBasicMaterial({ color: 0xfff1de, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.visible = false; rig.add(m);
    return { m, ox: (RS() - 0.5) * 2.2, oz: 0.2 + RS() * 1.4, oy: RS() * 1.5, len: 1.8 + RS() * 3.6, w: 0.015 + RS() * 0.035 };
  });
  const qZ = new THREE.Quaternion(), qY = new THREE.Quaternion(), qR = new THREE.Quaternion(), AX = new THREE.Vector3(0, 0, 1), AY = new THREE.Vector3(0, 1, 0);
  const bp = { x: 0, y: 9, z: 0.3, tilt: 0, yaw: -1.2, sf: 0 };
  function bladePose(s) {
    if (s < 0.5) { const a = s / 0.5; bp.x = 2.7 * Math.pow(1 - a, 2) + 0.05; bp.y = lerp(9.5, 3.15, a * a * 0.55 + a * 0.45); bp.z = 0.3 + 1.6 * (1 - a) * (1 - a); bp.tilt = 0.62 * (1 - a) * (1 - a); bp.yaw = lerp(-1.1, -0.55, a); bp.sf = smooth(a * 2.2) * 1; }
    else if (s < 1) { const a = (s - 0.5) / 0.5; bp.x = 0.05; bp.y = lerp(3.15, -2.95, a); bp.z = 0.3; bp.tilt = 0; bp.yaw = -0.55; bp.sf = 0.3 * (1 - a) + 0.1; }
    else { const a = clamp((s - 1) / 0.7, 0, 1); bp.x = 0.05 + a * 0.4; bp.y = lerp(-2.95, -13, a * a); bp.z = 0.3 + a * 0.8; bp.tilt = -0.25 * a; bp.yaw = -0.55; bp.sf = 0.7 * Math.sin(Math.min(1, a * 1.3) * Math.PI) ; }
  }

  // ---------- coador de papel ----------
  const filter = new THREE.Group(); rig.add(filter);
  const filterMat = mStd({ color: 0xffffff, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.75, clippingPlanes: [plane] });
  {
    const nT = 110, nY = 30, pos = [], idx = [];
    for (let j = 0; j <= nY; j++) {
      const u = j / nY;
      for (let i = 0; i < nT; i++) {
        const th = i / nT * Math.PI * 2;
        const base = FR * Math.pow(1 - u, 0.9);
        const amp = 0.075 * Math.pow(1 - u, 1.3);
        const r = base * (1 + amp * Math.sin(th * 20 + u * 1.2) + 0.012 * Math.sin(th * 7));
        const y = -u * FH + (j === 0 ? 0.045 * Math.sin(th * 20 + 0.8) : 0);
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      }
    }
    for (let j = 0; j < nY; j++) for (let i = 0; i < nT; i++) { const a = j * nT + i, b = j * nT + (i + 1) % nT, c = (j + 1) * nT + i, d = (j + 1) * nT + (i + 1) % nT; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    filter.add(new THREE.Mesh(g, filterMat));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(FR * 0.995, 0.012, 6, 120), filterMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; rim.material = mStd({ color: 0xf8f1e4, roughness: 0.9, clippingPlanes: [plane] }); filter.add(rim);
  }
  filter.visible = false;

  // ---------- máquina (cores Fruto Grão) ----------
  const machine = new THREE.Group(); machine.scale.setScalar(M.SC); rig.add(machine);
  const rb = (w, h, d, r, mat, x, y, z, par = machine) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), mat); m.position.set(x, y, z); par.add(m); return m; };
  rb(5.0, 0.55, 3.6, 0.2, bodyM, 0, -2.85, -0.15);
  rb(5.03, 0.1, 3.63, 0.04, chromeM, 0, -2.72, -0.15);
  rb(4.6, 5.9, 1.2, 0.35, bodyD, 0, 0.35, -2.0);
  rb(4.64, 0.12, 1.23, 0.04, creamM, 0, 0.12, -2.0);
  rb(4.64, 0.05, 1.24, 0.02, brasaM, 0, -0.1, -2.0);
  rb(4.8, 1.9, 3.0, 0.5, bodyM, 0, 2.65, 0);
  rb(4.9, 0.3, 3.1, 0.14, brasaM, 0, 1.97, 0);
  [-1, 1].forEach(sx => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 40), chromeM); d.rotation.z = Math.PI / 2; d.position.set(sx * 2.43, 2.75, 0); machine.add(d); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.17, 32), brasaM); c.rotation.z = Math.PI / 2; c.position.set(sx * 2.43, 2.75, 0); machine.add(c); });
  const trayTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#0d0d0d'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a9aa3'; for (let i = 0; i < 16; i++) c.fillRect(0, i * 16 + 3, w, 6); }, true);
  const tray = rb(4.5, 0.12, 3.0, 0.05, chromeM, 0, M.TRAY - 0.06, 0.1);
  const grill = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.6), mStd({ map: trayTex, roughness: 0.35, metalness: 0.7 })); grill.rotation.x = -Math.PI / 2; grill.position.set(0, M.TRAY + 0.002, 0.1); machine.add(grill);
  [-2.0, 2.0].forEach(x => [-1.5, 1.2].forEach(z => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 16), darkM); f.position.set(x, -3.2, z); machine.add(f); }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.13, 16, 72), brasaM); ring.rotation.x = Math.PI / 2; ring.position.set(0, M.TOP + 0.01, M.CZ); machine.add(ring);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.95, 48), mStd({ color: 0x060606, roughness: 0.9 })); hole.rotation.x = -Math.PI / 2; hole.position.set(0, M.TOP + 0.005, M.CZ); machine.add(hole);
  rb(4.3, 1.12, 0.08, 0.12, creamM, 0, 2.65, 1.5);
  const logoImg = await loadImg('assets/logo-black.png');
  const logoTex = canvasTex(512, 512, (c, w, h) => { c.drawImage(logoImg, 0, 0, w, h); });
  const logoM = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })); logoM.position.set(-1.45, 2.66, 1.55); machine.add(logoM);
  const knobs = [];
  [0.55, 1.55].forEach((x, k) => {
    const g = new THREE.Group(); g.position.set(x, 2.78, 1.54); g.rotation.x = Math.PI / 2; machine.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.06, 32), chromeM); g.add(base);
    const kb = new THREE.Group(); g.add(kb);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.26, 32), brasaM); body.position.y = 0.14; kb.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 32), chromeM); cap.position.y = 0.29; kb.add(cap);
    const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), darkM); ptr.position.set(0, 0.3, -0.12); kb.add(ptr);
    knobs.push(kb);
  });
  const lampM = mStd({ color: 0x331008, emissive: 0xff6a13, emissiveIntensity: 0, roughness: 0.2 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lampM); lamp.position.set(1.05, 2.3, 1.56); lamp.scale.z = 0.5; machine.add(lamp);
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 24), chromeM); lampRing.position.copy(lamp.position); machine.add(lampRing);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 32), chromeM); spout.position.set(0, 1.54, M.CZ); machine.add(spout);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 24), chromeM); noz.position.set(0, 1.29, M.CZ); machine.add(noz);
  const blob = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(10,4,0,.65)'); g.addColorStop(0.6, 'rgba(10,4,0,.25)'); g.addColorStop(1, 'rgba(10,4,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false);
  const blobMat = () => new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const sh1 = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), blobMat()); sh1.rotation.x = -Math.PI / 2; sh1.position.set(0, M.BASE_Y - 0.12, -0.1); machine.add(sh1);
  machine.visible = false;

  // ---------- xícara + pires ----------
  const cupG = new THREE.Group(); cupG.scale.setScalar(M.KC); machine.add(cupG);
  const spl = pts => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(36);
  const outer = spl([[0.001, 0], [0.4, 0], [0.47, 0.03], [0.62, 0.2], [0.82, 0.55], [0.92, 0.9], [0.96, 1.16]]);
  const innerPts = [[0.9, 1.15], [0.87, 0.9], [0.77, 0.55], [0.6, 0.22], [0.4, 0.12], [0.001, 0.1]];
  const inner = spl(innerPts);
  const rimP = [new THREE.Vector2(0.972, 1.175), new THREE.Vector2(0.95, 1.19), new THREE.Vector2(0.92, 1.185), new THREE.Vector2(0.9, 1.165)];
  const cup = new THREE.Mesh(new THREE.LatheGeometry([...outer, ...rimP, ...inner], 80), ceramic); cup.position.y = 0.09; cupG.add(cup);
  const innerR = y => { const a = innerPts.slice().reverse(); if (y <= a[0][1]) return a[0][0]; for (let i = 1; i < a.length; i++) if (y <= a[i][1]) { const t = (y - a[i - 1][1]) / (a[i][1] - a[i - 1][1]); return lerp(a[i - 1][0], a[i][0], t); } return a[a.length - 1][0]; };
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.07, 14, 32, Math.PI * 1.22), ceramic); handle.position.set(1.04, 0.09 + 0.62, 0); handle.rotation.z = -Math.PI * 0.61; cupG.add(handle);
  const saucerPts = spl([[0.001, 0], [0.5, 0], [1.2, 0.09], [1.58, 0.2], [1.64, 0.26]]).concat([new THREE.Vector2(1.6, 0.285), new THREE.Vector2(1.5, 0.25)], spl([[1.4, 0.2], [0.9, 0.12], [0.55, 0.095], [0.001, 0.09]]));
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 96), ceramic); cupG.add(saucer);
  const spoon = new THREE.Group(); spoon.position.set(0.55, 0.3, 1.18); spoon.rotation.set(0, -0.35, 0); cupG.add(spoon);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 1.0, 12), chromeM); sh.rotation.z = Math.PI / 2; sh.position.x = 0.5; spoon.add(sh);
  const sb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 12), chromeM); sb.scale.set(1, 0.28, 0.7); sb.position.x = -0.12; spoon.add(sb);
  const cubeM = mStd({ color: 0xf1e7d6, roughness: 0.9 });
  [[-0.85, 0.35, 1.0, 0.4], [-0.58, 0.35, 1.13, -0.3], [-0.74, 0.55, 1.06, 0.1]].forEach(([x, y, z, r]) => { const c = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.22, 0.22, 2, 0.035), cubeM); c.position.set(x, y - 0.06, z); c.rotation.y = r; cupG.add(c); });
  const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6 / M.KC, 3.6 / M.KC), blobMat()); sh2.rotation.x = -Math.PI / 2; sh2.position.y = 0.004; cupG.add(sh2);

  const R2 = rng(33);
  const cremaTex = canvasTex(512, 512, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#d29a55'); g.addColorStop(0.5, '#b57535'); g.addColorStop(0.82, '#8a4a1d'); g.addColorStop(0.95, '#c48a4c'); g.addColorStop(1, '#5a2c10');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const a = R2() * 6.283, r = Math.sqrt(R2()) * w * 0.47; const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = 1 + R2() * R2() * 7; c.fillStyle = R2() < 0.55 ? `rgba(240,200,140,${0.1 + R2() * 0.25})` : `rgba(70,28,8,${0.1 + R2() * 0.25})`; c.beginPath(); c.arc(x, y, s, 0, 6.283); c.fill(); }
    for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(240,195,130,.14)'; c.lineWidth = 10 + R2() * 14; c.beginPath(); c.arc(w / 2 + (R2() - 0.5) * 80, h / 2 + (R2() - 0.5) * 80, 40 + i * 38, R2() * 6, R2() * 6 + 2.4); c.stroke(); }
    const d = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 40); d.addColorStop(0, 'rgba(60,24,6,.55)'); d.addColorStop(1, 'rgba(60,24,6,0)'); c.fillStyle = d; c.fillRect(0, 0, w, h);
  });
  const surfM = mStd({ map: cremaTex, roughness: 0.32, metalness: 0, envMapIntensity: 0.8 });
  const surf = new THREE.Mesh(new THREE.CircleGeometry(1, 72), surfM); surf.rotation.x = -Math.PI / 2; cup.add(surf); surf.visible = false;
  const rippleMats = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xf0cf9a, transparent: true, opacity: 0, depthWrite: false }));
  const ripples = rippleMats.map(m => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), m); r.rotation.x = -Math.PI / 2; cup.add(r); r.visible = false; return r; });
  const steamTex = canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false);
  const steams = [];
  for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false, color: 0xfff3e2 })); sp.visible = false; cupG.add(sp); steams.push({ sp, k: i / 7, x: (i % 3 - 1) * 0.22 + (Math.sin(i * 2.1) * 0.1), sx: 0.7 + (i % 2) * 0.3 }); }
  cupG.visible = false;

  const streamGeo = new THREE.CylinderGeometry(0.06, 0.042, 1, 20, 1, true); streamGeo.translate(0, -0.5, 0);
  const streamMat = mStd({ color: 0x2b1207, roughness: 0.08, metalness: 0.0, envMapIntensity: 2.0 });
  const stream = new THREE.Mesh(streamGeo, streamMat); stream.position.set(0, M.NOZ, M.CZ); machine.add(stream); stream.visible = false;
  cupG.position.set(0, M.TRAY, M.CZ);

  // ---------- render ----------
  let dirty = true;
  const tmp = new THREE.Vector3();
  function fitFor() {
    const aspect = camera.aspect, vw = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * S.dist * aspect;
    return clamp(0.95 * vw / 5.1, 0.3, 1);
  }
  function apply() {
    const fit = fitFor(); rig.scale.setScalar(fit);
    const tY = S.camY;
    const shk = S.shake, ph = S.blade * 170 + S.open * 90;
    camera.position.set(Math.sin(ph) * shk * 0.2, tY + Math.sin(S.pitch) * S.dist + Math.cos(ph * 1.3) * shk * 0.16, Math.cos(S.pitch) * S.dist);
    camera.lookAt(0, tY, 0);
    // pacote em duas metades
    const pv = S.away < 0.999 && S.packY < 9;
    pack.visible = pv;
    if (pv) {
      const sw = 1 - clamp(S.blade * 2.2, 0, 1), op = S.open, aw = S.away;
      pack.position.set(0, S.packY + Math.sin(S.t * 1.1) * 0.08 * sw, 0); pack.scale.setScalar(S.packS);
      pack.rotation.set(S.py * -0.1 * sw + Math.sin(S.t * 0.9) * 0.03 * sw, (Math.sin(S.t * 0.7) * 0.16 + S.px * 0.28) * sw, Math.sin(S.t * 0.6) * 0.025 * sw);
      const jx = S.shake * 0.05 * Math.sin(ph * 2.1), jy = S.shake * 0.05 * Math.cos(ph * 1.7);
      halves.forEach((h, i) => {
        const sd = i ? 1 : -1;
        h.position.set(sd * (PW / 2 + op * 1.55 + aw * 9) + jx, -aw * aw * 3.5 + jy, -op * 0.4);
        h.rotation.set(aw * 1.4 * sd, -sd * (op * 0.62 + aw * 0.3), -sd * (op * 0.1 + aw * 0.9));
      });
      // linha de corte
      bladePose(S.blade);
      const tipY = bp.y - S.packY;
      tmp.set(0, bp.y, 0); rig.localToWorld(tmp);
      linePlane.constant = -tmp.y;
      seam.visible = S.blade > 0.5 && S.open < 0.02;
      seamMat.opacity = seam.visible ? Math.min(1, (S.blade - 0.5) * 8) * (1 - S.open * 50) : 0;
    }
    // facão + linhas de velocidade
    bladePose(S.blade);
    const bv = S.blade > 0.001 && S.blade < 1.699;
    bladeRoot.visible = bv;
    if (bv) {
      bladeRoot.position.set(bp.x, bp.y, bp.z);
      qZ.setFromAxisAngle(AX, -Math.PI / 2); qY.setFromAxisAngle(AY, bp.yaw); qR.setFromAxisAngle(AX, bp.tilt);
      bladeRoot.quaternion.copy(qR).multiply(qY).multiply(qZ);
    }
    streaks.forEach((s, i) => {
      const on = bv && bp.sf > 0.04; s.m.visible = on;
      if (on) { s.m.position.set(bp.x + s.ox + (bp.x > 0.3 ? 0.6 : 0), bp.y + s.oy + 0.2, bp.z + s.oz); s.m.rotation.z = bp.tilt; s.m.scale.set(s.w, s.len * (0.4 + bp.sf), 1); s.m.material.opacity = 0.55 * bp.sf * (0.5 + 0.5 * ((i * 7) % 5) / 4); }
    });
    // máquina
    machine.visible = S.mY > -9.4;
    machine.position.set(0, S.mY + S.mDip, 0);
    knobs.forEach((k, i) => { k.rotation.y = S.knob * (i ? -0.8 : 1); });
    lampM.emissiveIntensity = S.light * (0.7 + 0.3 * Math.sin(S.t * 6));
    machine.updateMatrixWorld(true);
    tmp.set(0, M.TOP + 0.02, 0); machine.localToWorld(tmp);
    const clipOn = S.clip > 0.5;
    plane.constant = clipOn ? -tmp.y : 1000;
    const inside = S.clip > 0.5 && S.fy < tmp.y - 0.8;
    filter.visible = S.fy > -7.9 && !inside;
    filter.position.set(S.fx, S.fy, 0); filter.scale.setScalar(S.fs);
    filter.rotation.set(0, S.fRot, S.fRock);
    beans.visible = !inside; if (beans.visible) updateBeans();
    const cr = S.cupRise;
    cupG.visible = cr < 0.999;
    if (cupG.visible) {
      cupG.position.set(0, M.TRAY - cr * 7.5, M.CZ + cr * 3.0);
      cupG.rotation.x = cr * 0.35;
      const lvY = 0.14 + S.level * 0.88;
      surf.visible = S.level > 0.003;
      if (surf.visible) { const r = innerR(lvY) - 0.012; surf.position.y = lvY; surf.scale.set(r, r, r); }
      const len = Math.max(0, (M.NOZ - (cupG.position.y + M.KC * (0.09 + lvY))) * S.stream);
      stream.visible = S.stream > 0.002 && cr < 0.05;
      if (stream.visible) { const w = Math.min(1, S.stream * 4); const wob = 1 + 0.07 * Math.sin(S.t * 38); stream.scale.set(w * wob, len, w * wob); }
      const hit = stream.visible && S.stream > 0.97 && surf.visible;
      ripples.forEach((r, i) => { r.visible = hit; if (hit) { const f = (S.t * 0.8 + i * 0.5) % 1; const s0 = innerR(lvY) * 0.5 * f + 0.04; r.position.y = lvY + 0.004; r.scale.set(s0, s0, s0); rippleMats[i].opacity = (1 - f) * 0.55 * (1 - f); } });
      steams.forEach(o => { const on = S.steam > 0.01; o.sp.visible = on; if (on) { const f = (S.t * 0.22 + o.k) % 1; o.sp.position.set(o.x + Math.sin(f * 6 + o.k * 9) * 0.12, 0.09 + lvY + 0.1 + f * 1.7, 0.1); const s = (0.5 + f * 1.1) * o.sx; o.sp.scale.set(s, s, 1); o.sp.material.opacity = S.steam * Math.sin(Math.PI * f) * 0.3; } });
      sh2.material.opacity = 1 - cr;
    } else { stream.visible = false; }
  }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  let acc = 0, cnt = 0;
  const api = {
    S, renderer, scene, camera, rig,
    get dpr() { return dpr; },
    invalidate() { dirty = true; },
    resize,
    render(force) { if (!dirty && !force) return false; dirty = false; apply(); try { renderer.render(scene, camera); } catch (e) { dirty = true; return false; } return true; },
    perf(dt) { cnt++; if (dt > 22 && dt < 120) acc++; if (cnt >= 60) { const slow = acc / cnt; acc = 0; cnt = 0; if (slow > 0.5 && dpr > 0.8) { dpr = Math.max(0.8, +(dpr - 0.25).toFixed(2)); resize(); } } },
    warm() {
      const vis = [machine, cupG, surf, stream, filter, bladeRoot, seam, ...ripples, ...steams.map(o => o.sp), ...streaks.map(s => s.m)];
      vis.forEach(o => o.visible = true); try { renderer.compile(scene, camera); } catch (e) { } dirty = true;
    },
    dispose() { renderer.dispose(); },
  };
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
  resize();
  return api;
}
