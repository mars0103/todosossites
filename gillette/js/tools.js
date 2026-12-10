import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RAZORS, FOAMS, COMBS } from './config.js';

// Convenção do referencial local de cada ferramenta: origem no ponto de contato,
// +Z para fora da pele, +Y sentido do movimento, +X ao longo da lâmina.
const M = {};
function mats() {
  if (M.chrome) return M;
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 1, roughness: 0.16 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0xf2f6fb, metalness: 1, roughness: 0.12 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.2, roughness: 0.38 });
  M.black = new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.1, roughness: 0.5 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.85 });
  M.white = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.35 });
  M.lubra = new THREE.MeshStandardMaterial({ color: 0xe9f1fb, roughness: 0.55 });
  M.blue = new THREE.MeshStandardMaterial({ color: 0x1746c9, roughness: 0.28, metalness: 0.1 });
  M.blueDark = new THREE.MeshStandardMaterial({ color: 0x0b2a86, roughness: 0.3, metalness: 0.1 });
  M.orange = new THREE.MeshStandardMaterial({ color: 0xf06a14, roughness: 0.32 });
  M.grey = new THREE.MeshStandardMaterial({ color: 0xaab0b9, roughness: 0.42, metalness: 0.4 });
  M.silverGrip = new THREE.MeshStandardMaterial({ color: 0xc9cdd3, roughness: 0.45, metalness: 0.5 });
  M.cyan = new THREE.MeshStandardMaterial({ color: 0x66b6ee, roughness: 0.3 });
  M.foamBlob = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  return M;
}

function gripBump() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d8d8d8';
  for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 30, y + 16); g.lineTo(x + 16, y + 30); g.lineTo(x + 2, y + 16); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 9); t.colorSpace = THREE.NoColorSpace; return t;
}
function ribBump() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#707070'; g.fillRect(0, 0, 16, 64); g.fillStyle = '#e0e0e0'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 16, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); t.colorSpace = THREE.NoColorSpace; return t;
}

function lathe(pts, seg = 28) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }

const LIFT = 0.0;
const ANG = 0.62; // inclinação do cabo em relação à pele (rad)

function cartridge(cfg) {
  const m = mats(), g = new THREE.Group(), W = cfg.w, n = cfg.lam;
  const frameMat = cfg.id === 'fusion5' ? m.orange : cfg.id === 'presto' ? m.blueDark : m.dark;
  const guardMat = cfg.id === 'fusion5' ? m.blue : cfg.id === 'carbono' ? m.black : cfg.id === 'presto' ? m.blue : m.cyan;
  const lubraMat = cfg.id === 'carbono' ? new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.6 }) : cfg.id === 'fusion5' ? m.white : cfg.id === 'presto' ? new THREE.MeshStandardMaterial({ color: 0x9fd0f4, roughness: 0.5 }) : m.lubra;
  const rail = new RoundedBoxGeometry(0.026, 0.15, 0.04, 3, 0.01);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(rail, frameMat); r.position.set(s * (W / 2), 0, 0.03); r.castShadow = true; g.add(r); }
  const front = new THREE.Mesh(new RoundedBoxGeometry(W, 0.036, 0.03, 3, 0.012), guardMat); front.position.set(0, 0.066, 0.016); front.castShadow = true; g.add(front);
  // microtensores (aletas)
  const fin = new THREE.BoxGeometry(0.006, 0.02, 0.012); const fins = new THREE.InstancedMesh(fin, m.rubber, 26);
  const mat4 = new THREE.Matrix4(); for (let i = 0; i < 26; i++) { mat4.makeTranslation(-W * 0.45 + i * (W * 0.9 / 25), 0.082, 0.014); fins.setMatrixAt(i, mat4); } g.add(fins);
  const rear = new THREE.Mesh(new RoundedBoxGeometry(W, 0.034, 0.042, 3, 0.012), frameMat); rear.position.set(0, -0.066, 0.026); rear.castShadow = true; g.add(rear);
  const strip = new THREE.Mesh(new RoundedBoxGeometry(W - 0.05, 0.022, 0.012, 2, 0.005), lubraMat); strip.position.set(0, -0.062, 0.05); g.add(strip);
  // base escura sob as lâminas e as lâminas
  const plate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.1, 0.004), m.black); plate.position.set(0, 0, 0.012); g.add(plate);
  const sp = cfg.lam === 5 ? 0.0135 : 0.0215;
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * sp, b = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.0065, 0.0028), m.steel); b.position.set(0, y, 0.0175 + i * 0.0014); b.rotation.x = 0.26; g.add(b);
    const sup = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.01, 0.004), m.grey); sup.position.set(0, y - 0.004, 0.0165 + i * 0.0014); g.add(sup);
  }
  return g;
}

export function buildRazor(cfg) {
  const m = mats(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(cartridge(cfg));
  const pivot = new THREE.Vector3(0, -0.10, 0.05);
  const joint = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.05, 3, 0.02), cfg.id === 'presto' ? m.blueDark : m.black); joint.position.set(0, -0.1, 0.04); joint.castShadow = true; body.add(joint);
  const h = new THREE.Vector3(0, -Math.cos(ANG), Math.sin(ANG));
  const hg = new THREE.Group(); hg.position.copy(pivot); hg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), h); body.add(hg);
  const prof = (arr) => lathe(arr, 32);
  let neck, grip, mid;
  if (cfg.id === 'mach3' || cfg.id === 'carbono') {
    neck = new THREE.Mesh(prof([[0.001, 0], [0.026, 0.0], [0.034, 0.05], [0.046, 0.12], [0.048, 0.15]]), m.black);
    const bump = gripBump();
    grip = new THREE.Mesh(prof([[0.048, 0.15], [0.052, 0.2], [0.058, 0.45], [0.054, 0.75], [0.05, 1.05], [0.044, 1.14], [0.03, 1.18], [0.001, 1.19]]),
      new THREE.MeshStandardMaterial({ color: cfg.id === 'carbono' ? 0x1a1c20 : 0xcfd3d9, metalness: cfg.id === 'carbono' ? 0.3 : 0.55, roughness: cfg.id === 'carbono' ? 0.45 : 0.4, bumpMap: bump, bumpScale: 2.2 }));
    mid = new THREE.Mesh(prof([[0.0565, 0.22], [0.059, 0.24], [0.059, 0.26], [0.0565, 0.28]]), cfg.id === 'carbono' ? m.chrome : m.dark);
  } else if (cfg.id === 'fusion5') {
    neck = new THREE.Mesh(prof([[0.001, 0], [0.026, 0.0], [0.034, 0.05], [0.044, 0.12], [0.046, 0.15]]), m.chrome);
    grip = new THREE.Mesh(prof([[0.046, 0.15], [0.05, 0.2], [0.056, 0.45], [0.052, 0.8], [0.046, 1.1], [0.03, 1.16], [0.001, 1.17]]), new THREE.MeshStandardMaterial({ color: 0x1b43c2, roughness: 0.3, metalness: 0.15, bumpMap: ribBump(), bumpScale: 1.2 }));
    mid = new THREE.Mesh(prof([[0.0545, 0.3], [0.058, 0.32], [0.058, 0.34], [0.0545, 0.36]]), m.chrome);
  } else {
    neck = new THREE.Mesh(prof([[0.001, 0], [0.024, 0.0], [0.03, 0.05], [0.04, 0.12], [0.042, 0.15]]), m.white);
    grip = new THREE.Mesh(prof([[0.042, 0.15], [0.045, 0.3], [0.05, 0.55], [0.046, 0.85], [0.04, 1.0], [0.03, 1.04], [0.001, 1.05]]), new THREE.MeshStandardMaterial({ color: 0xdfe3e9, roughness: 0.38, metalness: 0.2 }));
    grip.scale.set(1.5, 1, 0.7); neck.scale.set(1.4, 1, 0.75);
    mid = new THREE.Mesh(prof([[0.0475, 0.42], [0.051, 0.44], [0.051, 0.74], [0.0475, 0.76]]), new THREE.MeshStandardMaterial({ color: 0x6aa6e0, roughness: 0.35 })); mid.scale.set(1.5, 1, 0.7);
  }
  for (const x of [neck, grip, mid]) { x.castShadow = true; hg.add(x); }
  // espuma/sujeira acumulada no cabeçote
  const clogMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf1f3f7, roughness: 0.85 }));
  clogMesh.scale.set(0.001, 0.001, 0.001); clogMesh.position.set(0, 0.075, 0.035); body.add(clogMesh);
  const clog2 = clogMesh.clone(); clog2.position.set(0.09, 0.07, 0.03); body.add(clog2); const clog3 = clogMesh.clone(); clog3.position.set(-0.1, 0.07, 0.03); body.add(clog3);
  root.userData = { clog: [clogMesh, clog2, clog3], clogMat: clogMesh.material, body };
  root.setClog = (v, dirty) => {
    const s = Math.max(0.001, v); clogMesh.scale.set(0.11 * s, 0.045 * s, 0.03 * s); clog2.scale.set(0.05 * s, 0.03 * s, 0.025 * s); clog3.scale.set(0.045 * s, 0.028 * s, 0.022 * s); clogMesh.visible = clog2.visible = clog3.visible = v > 0.03;
    const c = 0.94 - 0.38 * dirty; clogMesh.material.color.setRGB(c, c * 0.99, c * 1.01);
  };
  return root;
}

export function buildStyler() {
  const m = mats(), root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a46b8, roughness: 0.32, metalness: 0.1 });
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.2, 0.09, 4, 0.03), m.dark); head.position.set(0, -0.06, 0.07); head.castShadow = true; root.add(head);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.008), m.steel); blade.position.set(0, 0.04, 0.03); root.add(blade);
  const handle = new THREE.Group(); handle.position.set(0, -0.14, 0.09); handle.rotation.x = -(Math.PI / 2 - ANG) + 0.0; root.add(handle);
  const hb = new THREE.Mesh(new RoundedBoxGeometry(0.2, 1.0, 0.13, 5, 0.06), bodyMat); hb.position.set(0, -0.5, 0); hb.castShadow = true; handle.add(hb);
  const panel = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.62, 0.02, 3, 0.01), m.rubber); panel.position.set(0, -0.5, 0.068); handle.add(panel);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), m.chrome); btn.rotation.x = Math.PI / 2; btn.position.set(0, -0.12, 0.075); handle.add(btn);
  handle.rotation.x = Math.PI - (Math.PI / 2 - ANG) - Math.PI / 2 + 0; handle.rotation.x = -0.2;
  // reposiciona o cabo para trás e para cima
  handle.position.set(0, -0.14, 0.09); handle.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -Math.cos(ANG), Math.sin(ANG)));
  // pente
  const combG = new THREE.Group(); root.add(combG);
  const combMat = new THREE.MeshStandardMaterial({ color: 0x5bb3f0, roughness: 0.3, transparent: true, opacity: 0.82 });
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.045, 0.1, 2, 0.008), combMat); plate.position.set(0, -0.0, 0.07); combG.add(plate);
  const tooth = new THREE.BoxGeometry(0.014, 0.12, 0.012); const teeth = new THREE.InstancedMesh(tooth, combMat, 20); const mm = new THREE.Matrix4();
  for (let i = 0; i < 20; i++) { mm.makeTranslation(-0.19 + i * 0.02, 0.08, 0.012); teeth.setMatrixAt(i, mm); } combG.add(teeth);
  root.userData = { combG, teeth, plate };
  root.setComb = (c) => { combG.visible = c.id !== 'pr'; const hgt = 0.01 + c.len * 3.2; teeth.scale.set(1, 1, 1); plate.position.z = 0.012 + c.len * 1.3 + 0.03; teeth.position.z = c.len * 1.3; };
  return root;
}

function orient(target, tip, D) {
  // coloca o bico (tip, no referencial do objeto, eixo longo +Y) na origem e o corpo na direção D (frente do rótulo +Z para a câmera)
  const y = D.clone().negate().normalize(), f = new THREE.Vector3(0, 0, 1); f.addScaledVector(y, -f.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, f).normalize();
  const w = new THREE.Group(); target.position.copy(tip).negate(); w.add(target); w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, f.clone().crossVectors(x, y).normalize()));
  // target.position está no referencial do objeto; precisa ser rotacionado junto -> aplicar translação dentro de w
  return w;
}

export function buildCan(foamCfg, tex) {
  const m = mats(), r = 0.2, hgt = 1.0, can = new THREE.Group();
  const bodyCol = foamCfg.id === 'sens' ? 0x1d5a3a : foamCfg.id === 'carbono' ? 0x16214f : foamCfg.id === 'fusion' ? 0x1b2d63 : 0x1a4fa6;
  const back = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hgt, 40, 1), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.3, metalness: 0.7 })); back.position.y = hgt / 2 + 0.06; back.castShadow = true; can.add(back);
  const ang = Math.PI * 0.40, fg = new THREE.CylinderGeometry(r * 1.004, r * 1.004, hgt, 40, 1, true, -ang, ang * 2);
  const uv = fg.attributes.uv, pos = fg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + pos.getX(i) / (2 * r * 1.004 * Math.sin(ang)));
  const lbl = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); lbl.position.y = back.position.y; can.add(lbl);
  const shoulder = new THREE.Mesh(lathe([[r, 0], [r * 0.98, 0.05], [r * 0.82, 0.1], [r * 0.5, 0.14], [r * 0.38, 0.16], [0.001, 0.16]], 32), m.chrome); shoulder.position.y = hgt + 0.06; can.add(shoulder);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.4, 0.09, 24), m.black); cap.position.y = hgt + 0.2; can.add(cap);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.12, 0.07, 14), m.white); nozzle.position.y = hgt + 0.28; can.add(nozzle);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12), m.white); tube.rotation.z = Math.PI / 2; tube.position.set(0.05, hgt + 0.29, 0); can.add(tube);
  const root = new THREE.Group(); const D = new THREE.Vector3(0.5, 0.42, 0.75).normalize();
  const tip = new THREE.Vector3(0.1, hgt + 0.29, 0);
  const y = D.clone().negate(), f = new THREE.Vector3(0, 0, 1); f.addScaledVector(y, -f.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, f).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y).normalize()));
  can.quaternion.copy(q); can.position.copy(tip).applyQuaternion(q).negate(); root.add(can); root.userData = {}; return root;
}

export function buildBottle() {
  const m = mats(), g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1650c8, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.94, envMapIntensity: 1.6 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.72, 0.2, 6, 0.07), glass); body.position.set(0, 0.46, 0); body.castShadow = true;
  const liquid = new THREE.Mesh(new RoundedBoxGeometry(0.29, 0.5, 0.15, 4, 0.05), new THREE.MeshStandardMaterial({ color: 0x4ec3ff, roughness: 0.2, emissive: 0x0a4a88, emissiveIntensity: 0.5 })); liquid.position.set(0, 0.36, 0);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.1, 20), m.chrome); shoulder.position.set(0, 0.86, 0);
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 20), m.chrome); pump.position.set(0, 0.97, 0);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.05, 0.085, 3, 0.02), m.black); head.position.set(0.02, 1.05, 0);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 10), m.black); nozzle.rotation.z = Math.PI / 2; nozzle.position.set(0.1, 1.05, 0);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.4), new THREE.MeshBasicMaterial({ map: labelCanvas(), transparent: true, toneMapped: false })); label.position.set(0, 0.5, 0.1005);
  g.add(body, liquid, shoulder, pump, head, nozzle, label);
  const root = new THREE.Group(); const D = new THREE.Vector3(0.5, 0.42, 0.75).normalize(), tip = new THREE.Vector3(0.14, 1.05, 0);
  const y = D.clone().negate(), f = new THREE.Vector3(0, 0, 1); f.addScaledVector(y, -f.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, f).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y).normalize()));
  g.quaternion.copy(q); g.position.copy(tip).applyQuaternion(q).negate(); root.add(g); root.userData = {}; return root;
}
function labelCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 400; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.96)'; g.fillRect(14, 20, 228, 360); g.fillStyle = '#0a1a66'; g.fillRect(14, 20, 228, 110);
  g.fillStyle = '#fff'; g.font = 'italic 800 54px Jost, sans-serif'; g.textAlign = 'center'; g.fillText('Gillette', 128, 96);
  g.fillStyle = '#0a1a66'; g.font = '800 30px Jost, sans-serif'; g.fillText('PÓS-BARBA', 128, 200); g.font = '500 20px Jost, sans-serif'; g.fillStyle = '#44507f'; g.fillText('conforto e frescor', 128, 236);
  g.fillStyle = '#1a58e0'; g.beginPath(); g.arc(128, 310, 34, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 284); g.bezierCurveTo(150, 310, 150, 330, 128, 338); g.bezierCurveTo(106, 330, 106, 310, 128, 284); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildTowel() {
  const root = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d');
  g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, 512, 360);
  g.fillStyle = '#0d2a9a'; g.fillRect(0, 40, 512, 22); g.fillRect(0, 298, 512, 22); g.fillStyle = '#6cb5ec'; g.fillRect(0, 68, 512, 6); g.fillRect(0, 286, 512, 6);
  const id = g.getImageData(0, 0, 512, 360); for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 16; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(0.78, 0.54, 28, 20); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 9) * 0.012 + Math.cos(y * 11 + x * 3) * 0.012 + (1 - Math.cos(x * 3.4)) * 0.07 + Math.sin(y * 5 + x * 2) * 0.01); }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, bumpMap: t, bumpScale: 0.6 })); mesh.castShadow = true; mesh.position.z = 0.03;
  root.add(mesh); root.userData = { mesh }; return root;
}

// partículas pequenas (fiapos de pelo e flocos de espuma)
export class Bits {
  constructor(max = 140) {
    this.max = max; this.n = 0;
    const g = new THREE.BoxGeometry(1, 1, 1); this.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true });
    this.mesh = new THREE.InstancedMesh(g, this.mat, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.p = Array.from({ length: max }, () => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3(), life: 0, s: new THREE.Vector3(1, 1, 1), c: new THREE.Color() }));
    this.head = 0; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
  }
  emit(pos, vel, kind) {
    const p = this.p[this.head]; this.head = (this.head + 1) % this.max; p.pos.copy(pos); p.vel.copy(vel); p.life = 1; p.spin.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    if (kind === 'hair') { p.s.set(0.02 + Math.random() * 0.02, 0.0028, 0.0028); p.c.setRGB(0.04, 0.025, 0.02); p.dur = 1.1; }
    else { const s = 0.012 + Math.random() * 0.016; p.s.set(s, s * 0.8, s * 0.7); p.c.setRGB(0.95, 0.96, 0.98); p.dur = 0.8; }
    this.n = Math.max(this.n, this.head === 0 ? this.max : this.head);
  }
  update(dt) {
    let alive = 0; const m = this._m;
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i]; if (p.life <= 0) { m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m); continue; }
      p.life -= dt / (p.dur || 1); p.vel.y -= 2.4 * dt; p.vel.multiplyScalar(1 - 1.5 * dt); p.pos.addScaledVector(p.vel, dt); p.rot.x += p.spin.x * dt; p.rot.y += p.spin.y * dt; p.rot.z += p.spin.z * dt;
      this._q.setFromEuler(p.rot); const k = Math.min(1, p.life * 3); m.compose(p.pos, this._q, new THREE.Vector3(p.s.x * k, p.s.y * k, p.s.z * k)); this.mesh.setMatrixAt(i, m);
      this.mesh.setColorAt(i, p.c); alive++;
    }
    this.mesh.count = this.max; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return alive > 0;
  }
}

// névoa do pós-barba / respingos
export class Mist {
  constructor() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.tex = new THREE.CanvasTexture(c); this.group = new THREE.Group(); this.items = [];
    for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, opacity: 0, color: 0xcfe6ff })); s.visible = false; this.group.add(s); this.items.push({ s, life: 0, vel: new THREE.Vector3() }); }
    this.i = 0;
  }
  emit(pos, vel) { const it = this.items[this.i]; this.i = (this.i + 1) % this.items.length; it.s.position.copy(pos); it.vel.copy(vel); it.life = 1; it.s.visible = true; it.s.scale.setScalar(0.06); }
  update(dt) { let any = false; for (const it of this.items) { if (it.life <= 0) continue; it.life -= dt * 1.6; if (it.life <= 0) { it.s.visible = false; continue; } any = true; it.s.position.addScaledVector(it.vel, dt); it.s.scale.setScalar(0.06 + (1 - it.life) * 0.28); it.s.material.opacity = Math.min(0.5, it.life * 0.7); } return any; }
}
