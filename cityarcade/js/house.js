import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// dimensões do módulo (m)
export const W = 4.4, H = 2.3, D = 3.4, T = 0.15, BASE = 0.4, GAP = 0.05;
export const PART_KEYS = ['foundation', 'ground', 'upper', 'glass', 'interior', 'solar'];

const ss = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

function rrShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false); s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
const gcache = new Map();
function G(key, fn) { if (!gcache.has(key)) gcache.set(key, fn()); return gcache.get(key); }
const ringGeo = (w, h) => G('ring' + w + h, () => {
  const s = rrShape(w, h, 0.66);
  s.holes.push(rrShape(w - 2 * T, h - 2 * T, 0.5));
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.08);
});
const paneGeo = (w, h) => G('pane' + w + h, () =>
  new THREE.ExtrudeGeometry(rrShape(w - 2 * T + 0.08, h - 2 * T + 0.08, 0.54), { depth: 0.035, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.0175));
const rbox = (w, h, d, r = 0.05, seg = 3) => G(`rb${w}_${h}_${d}_${r}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) / 2 - 0.001)));

function solarTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#16264a'; g.fillRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, 'rgba(90,130,210,.35)'); gr.addColorStop(1, 'rgba(10,20,50,.1)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(190,205,235,.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * 256 / 6, 0); g.lineTo(i * 256 / 6, 256); g.stroke(); }
  for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(0, i * 25.6); g.lineTo(256, i * 25.6); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function curtainGeo() {
  return G('curtain', () => {
    const g = new THREE.PlaneGeometry(1.2, H - 0.45, 30, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 15) * 0.045 + Math.sin(p.getX(i) * 7 + 1) * 0.02);
    g.computeVertexNormals();
    return g;
  });
}

export const FRAME_COLORS = {
  graphite: { n: 'GRAFITE', c: 0x0c0c0e, add: 0 },
  pearl: { n: 'PÉROLA', c: 0xe9e9ea, add: 6000 },
  olive: { n: 'OLIVA', c: 0x3d4630, add: 9000 },
  navy: { n: 'MARINHO', c: 0x14233f, add: 9000 },
  bronze: { n: 'BRONZE', c: 0x5a4330, add: 12000 },
};
export const GLASS_TYPES = {
  clear: { n: 'CLARO', col: 0xffffff, att: 0xffffff, attd: 10, rough: 0.02, op: 0.2, add: 0 },
  smoke: { n: 'FUMÊ', col: 0xb9c1cb, att: 0x56626f, attd: 3.0, rough: 0.03, op: 0.42, add: 7000 },
  bronze: { n: 'BRONZE', col: 0xead2b6, att: 0xc99a64, attd: 3.2, rough: 0.03, op: 0.38, add: 9500 },
  frost: { n: 'FOSCO', col: 0xf2f6fa, att: 0xffffff, attd: 10, rough: 0.5, op: 0.7, add: 11000 },
};

export function createHouse(opts = {}) {
  const o = Object.assign({ modules: 4, low: false, frame: 'graphite', glass: 'clear', solar: true }, opts);
  const root = new THREE.Group();
  const parts = {};
  PART_KEYS.forEach(k => { parts[k] = new THREE.Group(); parts[k].name = k; root.add(parts[k]); });
  const items = [];
  const lights = [];
  let explode = 0;
  let clipPlane = null;

  const solarTex = solarTexture();
  const mats = {
    frame: new THREE.MeshPhysicalMaterial({ color: FRAME_COLORS[o.frame].c, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, ior: 1.45, thickness: 0.25, transmission: 1, transparent: false, envMapIntensity: 1.4, specularIntensity: 1, side: THREE.DoubleSide }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x9a9a9e, roughness: 0.85, metalness: 0, envMapIntensity: 0.6 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xc8a37a, roughness: 0.55, envMapIntensity: 0.7 }),
    curtain: new THREE.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x4a3a20, emissiveIntensity: 0.45, envMapIntensity: 0.5 }),
    sofa: new THREE.MeshStandardMaterial({ color: 0x8b8f96, roughness: 0.9, envMapIntensity: 0.5 }),
    terra: new THREE.MeshStandardMaterial({ color: 0xb5714b, roughness: 0.85, envMapIntensity: 0.5 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.8, envMapIntensity: 0.6 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8a6444, roughness: 0.6, envMapIntensity: 0.6 }),
    green: new THREE.MeshStandardMaterial({ color: 0x4d6a3c, roughness: 0.8 }),
    light: new THREE.MeshBasicMaterial({ color: 0xffe2b0 }),
    solar: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: solarTex, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 }),
    ghost: new THREE.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }),
  };
  mats.light.toneMapped = false;

  function applyGlass() {
    const t = GLASS_TYPES[o.glass], m = mats.glass;
    m.color.setHex(t.col); m.roughness = t.rough;
    if (o.low || o.simpleGlass) {
      m.transmission = 0; m.transparent = true; m.opacity = o.simpleGlass ? 0.2 : t.op; m.depthWrite = false; m.thickness = 0; m.envMapIntensity = o.simpleGlass ? 0.45 : 1.4; if (o.tint) m.color.setHex(o.tint);
    } else {
      m.transmission = 1; m.transparent = false; m.opacity = 1; m.depthWrite = true; m.thickness = 0.3;
      m.attenuationColor.setHex(t.att); m.attenuationDistance = t.attd;
    }
    m.needsUpdate = true;
  }
  applyGlass();

  function add(part, obj, cfg) {
    parts[part].add(obj);
    items.push(Object.assign({ obj, base: obj.position.clone(), lvl: 'ground', sep: null, mx: 0, dir: null, dist: 0, stage: 'none' }, cfg));
  }
  const mesh = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; return m; };

  function furniture(type, mat2) {
    const g = new THREE.Group();
    const put = (geo, m, x, y, z, rx = 0) => { const k = mesh(geo, m); k.position.set(x, y, z); k.rotation.x = rx; g.add(k); return k; };
    if (type === 'sofa') {
      put(rbox(2.3, 0.36, 0.95, 0.12, 4), mats.sofa, 0, 0.18, 0);
      put(rbox(2.3, 0.6, 0.26, 0.12, 4), mats.sofa, 0, 0.56, -0.38);
      put(rbox(0.3, 0.55, 0.95, 0.12, 4), mats.sofa, -1.0, 0.4, 0);
      put(rbox(0.3, 0.55, 0.95, 0.12, 4), mats.sofa, 1.0, 0.4, 0);
      put(rbox(0.5, 0.4, 0.14, 0.07, 3), mats.terra, -0.5, 0.55, -0.2, -0.25);
      put(rbox(1.5, 0.03, 1.0, 0.015, 2), mats.white, 0, 0.015, 1.05);
      put(rbox(0.9, 0.3, 0.55, 0.06, 3), mats.wood, 0.2, 0.15, 1.0);
    } else if (type === 'bed') {
      put(rbox(2.1, 0.3, 1.6, 0.08, 3), mats.wood, 0, 0.15, 0);
      put(rbox(2.0, 0.24, 1.5, 0.1, 4), mats.white, 0, 0.42, 0);
      put(rbox(0.62, 0.14, 0.36, 0.07, 3), mats.white, -0.45, 0.6, -0.5);
      put(rbox(0.62, 0.14, 0.36, 0.07, 3), mats.white, 0.45, 0.6, -0.5);
      put(rbox(2.1, 0.9, 0.1, 0.04, 3), mats.wood, 0, 0.5, -0.82);
      put(rbox(2.0, 0.07, 0.8, 0.03, 3), mats.terra, 0, 0.56, 0.35);
    } else if (type === 'table') {
      put(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 36), mats.white, 0, 0.74, 0);
      put(new THREE.CylinderGeometry(0.07, 0.1, 0.72, 16), mats.frame, 0, 0.36, 0);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; put(new THREE.CylinderGeometry(0.22, 0.2, 0.46, 20), i % 2 ? mats.terra : mats.sofa, Math.cos(a) * 0.95, 0.23, Math.sin(a) * 0.95); }
    } else {
      put(rbox(1.5, 0.05, 0.65, 0.02, 2), mats.wood, 0, 0.74, 0);
      put(rbox(0.05, 0.72, 0.55, 0.02, 2), mats.frame, -0.7, 0.36, 0);
      put(rbox(0.05, 0.72, 0.55, 0.02, 2), mats.frame, 0.7, 0.36, 0);
      put(rbox(0.5, 0.08, 0.5, 0.04, 3), mats.sofa, 0, 0.45, 0.7);
      put(rbox(0.5, 0.5, 0.07, 0.03, 3), mats.sofa, 0, 0.75, 0.93);
      put(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 18), mats.white, 1.05, 0.14, -0.4);
      put(new THREE.SphereGeometry(0.34, 16, 12), mats.green, 1.05, 0.52, -0.4);
    }
    return g;
  }

  function build() {
    items.length = 0; lights.length = 0;
    PART_KEYS.forEach(k => { const p = parts[k]; while (p.children.length) p.remove(p.children[0]); });
    const n = THREE.MathUtils.clamp(o.modules, 2, 5);
    const g = Math.ceil(n / 2), u = n - g;
    const step = W + GAP;
    const gx = i => (i - (g - 1) / 2) * step;
    const SHIFT = 1.1;
    const ux = j => (j - (u - 1) / 2) * step + SHIFT;
    const gy = BASE + H / 2, uy = BASE + H + H / 2 + 0.005;

    // fundação
    const fw = g * step + 1.0;
    const slab = mesh(rbox(fw, 0.4, D + 1.0, 0.14, 4), mats.concrete); slab.position.set(0, BASE / 2, 0);
    add('foundation', slab, { lvl: 'foundation' });
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([sx, sz]) => {
      const p = mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.75, 20), mats.concrete);
      p.position.set(sx * (fw / 2 - 0.7), -0.36, sz * (D / 2 - 0.1)); add('foundation', p, { lvl: 'foundation' });
    });
    const st = mesh(rbox(2.0, 0.2, 0.7, 0.08, 3), mats.concrete); st.position.set(gx(0) * 0.5 - 0.5, 0.1, D / 2 + 0.85); add('foundation', st, { lvl: 'foundation' });

    const mkModule = (level, idx, cx, cy, count) => {
      const first = idx === 0, last = idx === count - 1;
      const sepKey = level === 'ground' ? 'g' : 'u';
      const mxRel = level === 'ground' ? cx : cx - SHIFT;
      const fr = new THREE.Group(); fr.position.set(cx, cy, 0);
      const rf = mesh(ringGeo(W, H), mats.frame); rf.position.z = D / 2 - 0.08; fr.add(rf);
      const rb = mesh(ringGeo(W, H), mats.frame); rb.position.z = -D / 2 + 0.08; fr.add(rb);
      [-1, 1].forEach(s => { const re = mesh(ringGeo(D, H), mats.frame); re.rotation.y = Math.PI / 2; re.position.x = s * (W / 2 - 0.08); fr.add(re); });
      const roof = mesh(rbox(W - 0.1, 0.17, D - 0.1, 0.08, 4), mats.frame); roof.position.y = H / 2 - 0.085; fr.add(roof);
      const flo = mesh(rbox(W - 0.1, 0.17, D - 0.1, 0.08, 4), mats.frame); flo.position.y = -H / 2 + 0.085; fr.add(flo);
      const wood = mesh(rbox(W - 0.5, 0.05, D - 0.5, 0.02, 2), mats.floor); wood.position.y = -H / 2 + 0.2; fr.add(wood);
      add(level, fr, { lvl: level, sep: sepKey, mx: mxRel });

      // vidros
      const gl = (geo, x, y, z, ry, dir, dist) => {
        const m = mesh(geo, mats.glass, false); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 2;
        add('glass', m, { lvl: level, sep: sepKey, mx: mxRel, dir, dist, stage: 'glass' });
      };
      gl(paneGeo(W, H), cx, cy, D / 2 - 0.08, 0, new THREE.Vector3(0, 0, 1), 2.8);
      gl(paneGeo(W, H), cx, cy, -D / 2 + 0.08, Math.PI, new THREE.Vector3(0, 0, -1), 2.8);
      if (first) gl(paneGeo(D, H), cx - (W / 2 - 0.08), cy, 0, -Math.PI / 2, new THREE.Vector3(-1, 0, 0), 2.4);
      if (last) gl(paneGeo(D, H), cx + (W / 2 - 0.08), cy, 0, Math.PI / 2, new THREE.Vector3(1, 0, 0), 2.4);

      // interiores
      [-1, 1].forEach(s => {
        const c = new THREE.Mesh(curtainGeo(), mats.curtain); c.position.set(cx + s * (W / 2 - 0.95), cy, D / 2 - 0.42); c.castShadow = false;
        add('interior', c, { lvl: level, sep: sepKey, mx: mxRel, dir: new THREE.Vector3(0, 0.05, 1), dist: 1.6, stage: 'int' });
      });
      const type = (level === 'ground' ? ['sofa', 'table', 'bed', 'sofa'] : ['bed', 'desk', 'sofa', 'bed'])[idx % 4];
      const f = furniture(type); f.position.set(cx, cy - H / 2 + 0.225, -0.15);
      add('interior', f, { lvl: level, sep: sepKey, mx: mxRel, dir: new THREE.Vector3(0, 1, -0.25), dist: 1.3, stage: 'int' });
      const strip = new THREE.Mesh(rbox(W - 1.4, 0.04, 0.12, 0.015, 2), mats.light); strip.position.set(cx, cy + H / 2 - 0.2, 0.2);
      add('interior', strip, { lvl: level, sep: sepKey, mx: mxRel, dir: new THREE.Vector3(0, 1, 0), dist: 1.0, stage: 'int' });
      if (idx === 0) {
        const L = new THREE.PointLight(0xffc880, level === 'ground' ? 9 : 7, 9, 1.6); L.position.set(cx, cy + 0.5, 0.3);
        add('interior', L, { lvl: level, sep: sepKey, mx: mxRel, dir: new THREE.Vector3(0, 1, 0), dist: 1.0, stage: 'int' });
        lights.push(L);
      }
    };
    for (let i = 0; i < g; i++) mkModule('ground', i, gx(i), gy, g);
    for (let j = 0; j < u; j++) mkModule('upper', j, ux(j), uy, u);

    // solar
    for (let j = 0; j < u; j++) {
      const sg = new THREE.Group(); sg.position.set(ux(j), uy + H / 2 + 0.2, 0.0);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
        const p = mesh(rbox(1.32, 0.07, 1.42, 0.03, 2), mats.solar);
        p.position.set((a - 1) * 1.4, 0, (b - 0.5) * 1.5); p.rotation.x = -0.1; sg.add(p);
      }
      [-1.6, 1.6].forEach(x => { const l = mesh(rbox(0.1, 0.22, 2.9, 0.03, 2), mats.frame); l.position.set(x, -0.1, 0); sg.add(l); });
      add('solar', sg, { lvl: 'solar', sep: 'u', mx: ux(j) - SHIFT });
    }
    parts.solar.visible = o.solar;

    // marca partes e materiais
    PART_KEYS.forEach(k => parts[k].traverse(m => { m.userData.part = k; if (m.isMesh) m.userData.orig = m.material; }));
    applyClip();
    house.width = Math.max(fw, ux(u - 1) + W / 2 + 0.2 + Math.abs(0)) ;
    house.count = n; house.groundCount = g; house.upperCount = u;
    setExplode(explode, true);
    root.userData.meshes = [];
    root.traverse(m => { if (m.isMesh) root.userData.meshes.push(m); });
    ghostKey = undefined; setHighlight(null);
  }

  function applyClip() {
    Object.values(mats).forEach(m => { m.clippingPlanes = clipPlane ? [clipPlane] : null; m.needsUpdate = true; });
  }

  const sep = new THREE.Vector3(), tmp = new THREE.Vector3();
  function setExplode(t, force) {
    explode = t;
    const sS = ss(t, 0, 0.3), sU = ss(t, 0.12, 0.5), sG = ss(t, 0.3, 0.6), sGl = ss(t, 0.45, 0.8), sI = ss(t, 0.6, 0.92), sF = ss(t, 0.74, 1);
    const lvlY = { foundation: -2.6 * sF, ground: 0, upper: 3.5 * sU, solar: 3.5 * sU + 3.8 * sS };
    const sepS = { g: sG, u: sU > 0 ? Math.max(sG, sU * 0.4) : 0 };
    for (const it of items) {
      const p = it.obj.position;
      p.copy(it.base);
      p.y += lvlY[it.lvl];
      if (it.sep) p.x += it.mx * 0.4 * sG;
      if (it.dir) {
        const k = it.stage === 'glass' ? sGl : sI;
        p.addScaledVector(it.dir, it.dist * k);
      }
    }
  }

  let ghostKey = undefined;
  function setHighlight(key) {
    if (key === ghostKey) return; ghostKey = key;
    for (const m of root.userData.meshes || []) {
      m.material = (key && m.userData.part !== key) ? mats.ghost : m.userData.orig;
    }
  }

  function setClipY(y) { // y em coordenadas de mundo ou null
    clipPlane = y == null ? null : new THREE.Plane(new THREE.Vector3(0, -1, 0), y);
    applyClip();
  }

  const house = {
    root, parts, mats, items, lights, width: 12, count: 4, groundCount: 2, upperCount: 2,
    get explode() { return explode; },
    setExplode, setHighlight, setClipY, rebuild: build,
    setModules(n) { o.modules = n; build(); },
    setFrame(k) { o.frame = k; mats.frame.color.setHex(FRAME_COLORS[k].c); mats.frame.roughness = k === 'pearl' ? 0.3 : 0.28; mats.frame.metalness = k === 'pearl' ? 0.25 : 0.85; },
    setGlass(k) { o.glass = k; applyGlass(); },
    setSolar(b) { o.solar = b; parts.solar.visible = b; },
    setLow(b) { if (o.low === b) return; o.low = b; applyGlass(); },
    setQuality() {},
    partBox(key) { return new THREE.Box3().setFromObject(parts[key]); },
    opts: o,
  };
  build();
  return house;
}
