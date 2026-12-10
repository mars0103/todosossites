import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let LOGO_D = null;
export async function loadLogoPath() {
  const t = await (await fetch('img/logo-globoplay.svg')).text();
  LOGO_D = /<path d="([^"]+)"/.exec(t)[1];
  return LOGO_D;
}

// ---------- rótulos desenhados em canvas ----------
const cache = new Map();
function label(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2); g.scale(size / 128, size / 128);
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}
const ICON = {
  power: (g) => { g.beginPath(); g.arc(0, 4, 34, -Math.PI * 0.32, Math.PI * 1.32 + 0.0, false); g.stroke(); g.beginPath(); g.moveTo(0, -42); g.lineTo(0, 2); g.stroke(); },
  mute: (g) => { g.beginPath(); g.moveTo(-40, -14); g.lineTo(-22, -14); g.lineTo(0, -34); g.lineTo(0, 34); g.lineTo(-22, 14); g.lineTo(-40, 14); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(16, -16); g.lineTo(42, 16); g.moveTo(42, -16); g.lineTo(16, 16); g.stroke(); },
  guide: (g) => { for (const [x, y] of [[-24, -24], [6, -24], [-24, 6], [6, 6]]) { g.beginPath(); g.roundRect(x, y, 18, 18, 4); g.fill(); } },
  home: (g) => { g.beginPath(); g.moveTo(-38, 4); g.lineTo(0, -34); g.lineTo(38, 4); g.stroke(); g.beginPath(); g.moveTo(-26, -2); g.lineTo(-26, 34); g.lineTo(26, 34); g.lineTo(26, -2); g.stroke(); },
  back: (g) => { g.beginPath(); g.moveTo(-14, -30); g.lineTo(-38, -8); g.lineTo(-14, 14); g.stroke(); g.beginPath(); g.moveTo(-36, -8); g.lineTo(10, -8); g.quadraticCurveTo(40, -8, 40, 18); g.quadraticCurveTo(40, 36, 18, 36); g.lineTo(-4, 36); g.stroke(); },
  info: (g) => { g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); g.beginPath(); g.arc(0, -20, 5.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 24); g.stroke(); },
  plus: (g) => { g.lineWidth = 12; g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.moveTo(0, -30); g.lineTo(0, 30); g.stroke(); },
  minus: (g) => { g.lineWidth = 12; g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.stroke(); },
  chup: (g) => { g.lineWidth = 12; g.beginPath(); g.moveTo(-32, 14); g.lineTo(0, -18); g.lineTo(32, 14); g.stroke(); },
  chdown: (g) => { g.lineWidth = 12; g.beginPath(); g.moveTo(-32, -14); g.lineTo(0, 18); g.lineTo(32, -14); g.stroke(); },
  del: (g) => { g.beginPath(); g.moveTo(-42, 0); g.lineTo(-18, -28); g.lineTo(40, -28); g.lineTo(40, 28); g.lineTo(-18, 28); g.closePath(); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-4, -12); g.lineTo(22, 12); g.moveTo(22, -12); g.lineTo(-4, 12); g.stroke(); },
  tri: (rot) => (g) => { g.rotate(rot); g.beginPath(); g.moveTo(0, -30); g.lineTo(30, 20); g.lineTo(-30, 20); g.closePath(); g.fill(); },
};
const txt = (s, px = 74) => (g) => { g.font = `700 ${px}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 4); };

function pillLabel() {
  const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, (H - 4) / 2); g.clip();
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#ff3a5e'); gr.addColorStop(0.5, '#fb0234'); gr.addColorStop(1, '#c4002a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const hl = g.createLinearGradient(0, 0, 0, H); hl.addColorStop(0, 'rgba(255,255,255,0.30)'); hl.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(0, 0, W, H);
  if (LOGO_D) { const s = 330 / 400; g.save(); g.translate((W - 400 * s) / 2, (H - 86 * s) / 2 + 2); g.scale(s, s); g.fillStyle = '#fff'; g.fill(new Path2D(LOGO_D)); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function roundBtnGeo(r, h) {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r, h * 0.55)];
  const rim = Math.min(r * 0.35, h * 0.45);
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push(new THREE.Vector2(r - rim + Math.cos(a) * rim, h * 0.55 + Math.sin(a) * (h * 0.45))); }
  pts.push(new THREE.Vector2(0, h));
  const g = new THREE.LatheGeometry(pts, 40); g.rotateX(Math.PI / 2); return g;
}

function sectorGeo(r0, r1, a0, a1, depth) {
  const s = new THREE.Shape(), n = 14;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = Math.cos(a) * r1, y = Math.sin(a) * r1; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 3, curveSegments: 6 });
}

export function buildRemote() {
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const W = 1.2, Ln = 4.7, DEP = 0.2, BEV = 0.07, TOP = DEP + BEV;

  // corpo: retângulo arredondado com cintura leve
  const sh = new THREE.Shape(); const hw = W / 2, hl = Ln / 2, rtop = 0.34, rbot = 0.4;
  sh.moveTo(-hw + rtop, hl); sh.lineTo(hw - rtop, hl); sh.quadraticCurveTo(hw, hl, hw, hl - rtop);
  sh.lineTo(hw - 0.015, -hl + rbot); sh.quadraticCurveTo(hw - 0.015, -hl, hw - 0.015 - rbot, -hl);
  sh.lineTo(-hw + 0.015 + rbot, -hl); sh.quadraticCurveTo(-hw + 0.015, -hl, -hw + 0.015, -hl + rbot);
  sh.lineTo(-hw, hl - rtop); sh.quadraticCurveTo(-hw, hl, -hw + rtop, hl);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: DEP, bevelEnabled: true, bevelThickness: BEV, bevelSize: 0.07, bevelSegments: 8, curveSegments: 24 });
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x0d0e11, roughness: 0.42, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.28, envMapIntensity: 0.7 });
  const bodyMesh = new THREE.Mesh(bg, bodyMat); bodyMesh.userData.body = true; body.add(bodyMesh);

  // placa frontal preta brilhante
  const plateS = new THREE.Shape(); const pw = hw - 0.06, ph = hl - 0.08, pr = 0.3;
  plateS.moveTo(-pw + pr, ph); plateS.lineTo(pw - pr, ph); plateS.quadraticCurveTo(pw, ph, pw, ph - pr); plateS.lineTo(pw, -ph + pr); plateS.quadraticCurveTo(pw, -ph, pw - pr, -ph);
  plateS.lineTo(-pw + pr, -ph); plateS.quadraticCurveTo(-pw, -ph, -pw, -ph + pr); plateS.lineTo(-pw, ph - pr); plateS.quadraticCurveTo(-pw, ph, -pw + pr, ph);
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(plateS, 20), new THREE.MeshPhysicalMaterial({ color: 0x060708, roughness: 0.3, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.55 }));
  plate.position.z = TOP + 0.0015; body.add(plate);

  // LED infravermelho
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.0, 0.04), toneMapped: false }));
  led.position.set(0, hl - 0.07, TOP + 0.004); body.add(led);

  const buttons = new Map(); const pickables = [];
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x1c1d21, roughness: 0.55, metalness: 0.05, clearcoat: 0.2, clearcoatRoughness: 0.55, envMapIntensity: 0.55 });
  const rubberD = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.5, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.55 });
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xd1022b, roughness: 0.32, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: 0x4a0010, envMapIntensity: 1.1 });
  const pillTex = pillLabel();
  
  function add(id, geo, mat, x, y, o = {}) {
    const grp = new THREE.Group(); grp.position.set(x, y, TOP + 0.003); body.add(grp);
    const mesh = new THREE.Mesh(geo, mat.clone ? mat : mat); mesh.userData.btn = id; grp.add(mesh); pickables.push(mesh);
    let decalMat = null;
    if (o.tex) {
      decalMat = new THREE.MeshBasicMaterial({ map: o.tex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(o.glow ?? 0.85, o.glow ?? 0.85, o.glow ?? 0.85) });
      const dm = new THREE.Mesh(new THREE.PlaneGeometry(o.ds, o.ds), decalMat);
      dm.position.set(o.dx || 0, o.dy || 0, o.dz); dm.rotation.z = o.drot || 0; dm.renderOrder = 5; grp.add(dm);
    }
    buttons.set(id, { id, grp, mesh, decalMat, base: grp.position.z, p: 0, down: false, glow: 0, hover: 0, baseGlow: o.glow ?? 0.85, mat: mesh.material });
    return grp;
  }

  const rb = (id, tex, x, y, r, mat = rubber, h = 0.075, glow) => add(id, roundBtnGeo(r, h), mat, x, y, { tex, ds: r * 1.35, dz: h + 0.002, glow });
  const bx = (id, tex, x, y, w, h, mat = rubber, d = 0.075, rad = 0.05, ds, glow) => {
    const geo = new RoundedBoxGeometry(w, h, d * 2, 5, rad); geo.translate(0, 0, 0);
    return add(id, geo, mat, x, y, { tex, ds: ds || Math.min(w, h) * 0.8, dz: d + 0.002, glow });
  };
  // posição: para RoundedBox centrado, sobe d para a base ficar no plano

  // topo
  rb('power', label('power', 128, ICON.power), -0.36, 1.98, 0.13, redMat, 0.08, 1.0);
  rb('guide', label('guide', 128, ICON.guide), 0.36, 1.98, 0.13, rubber, 0.08);
  // botão Globoplay
  { const geo = new RoundedBoxGeometry(0.88, 0.25, 0.16, 5, 0.12); add('gp', geo, redMat, 0, 1.62, { tex: pillTex, ds: 0.84, dz: 0.082, glow: 1.0 }); const dm = buttons.get('gp').grp.children[1]; dm.geometry = new THREE.PlaneGeometry(0.84, 0.21); }

  // D-pad
  const ringR0 = 0.225, ringR1 = 0.51, gap = 0.06;
  const dirs = [['right', 0], ['up', Math.PI / 2], ['left', Math.PI], ['down', -Math.PI / 2]];
  for (const [id, ang] of dirs) {
    const geo = sectorGeo(ringR0 + 0.012, ringR1, ang - Math.PI / 4 + gap / 2, ang + Math.PI / 4 - gap / 2, 0.05);
    const mr = (ringR0 + ringR1) / 2 + 0.005, rot = { right: Math.PI / 2, up: 0, left: -Math.PI / 2, down: Math.PI }[id];
    add(id, geo, rubberD, 0, 0.86, { tex: label('tri' + id, 128, ICON.tri(rot)), ds: 0.16, dz: 0.075, dx: Math.cos(ang) * mr, dy: Math.sin(ang) * mr, glow: 0.8 });
  }
  for (const [id] of dirs) buttons.get(id).grp.position.set(0, 0.86, TOP + 0.003);
  rb('ok', label('ok', 128, txt('OK', 66)), 0, 0.86, 0.2, rubber, 0.085, 1.0);

  // linha voltar / home / info
  rb('back', label('back', 128, ICON.back), -0.36, 0.14, 0.135);
  rb('home', label('home', 128, ICON.home), 0, 0.14, 0.135);
  rb('info', label('info', 128, ICON.info), 0.36, 0.14, 0.135);

  // gangorras volume / canal
  const rock = (idU, idD, x, texU, texD) => {
    bx(idU, texU, x, -0.30, 0.28, 0.31, rubber, 0.05, 0.07, 0.19);
    bx(idD, texD, x, -0.63, 0.28, 0.31, rubber, 0.05, 0.07, 0.19);
  };
  rock('volup', 'voldown', -0.36, label('plus', 128, ICON.plus), label('minus', 128, ICON.minus));
  rock('chup', 'chdown', 0.36, label('chup', 128, ICON.chup), label('chdown', 128, ICON.chdown));
  rb('mute', label('mute', 128, ICON.mute), 0, -0.465, 0.125);

  // numérico
  const cols = [-0.36, 0, 0.36], rows = [-1.1, -1.36, -1.62, -1.88];
  const digits = [['n1', '1'], ['n2', '2'], ['n3', '3'], ['n4', '4'], ['n5', '5'], ['n6', '6'], ['n7', '7'], ['n8', '8'], ['n9', '9'], ['dash', null], ['n0', '0'], ['del', null]];
  digits.forEach(([id, ch], i) => {
    const x = cols[i % 3], y = rows[Math.floor(i / 3)];
    const tex = id === 'dash' ? label('dash', 128, ICON.minus) : id === 'del' ? label('del', 128, ICON.del) : label('d' + ch, 128, txt(ch, 80));
    bx(id, tex, x, y, 0.3, 0.215, rubber, 0.045, 0.06, 0.2);
  });

  // legendas fixas VOL / CH
  const fixed = (key, s, x, y) => {
    const t = label(key, 128, txt(s, 34));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(0.5, 0.5, 0.52) }));
    m.position.set(x, y, TOP + 0.003); body.add(m);
  };
  fixed('lvol', 'VOL', -0.36, -0.465); fixed('lch', 'CANAL', 0.36, -0.465);

  // botões Globoplay: fix de geometria do pill (RoundedBox centrado -> metade sobe)
  buttons.get('gp').mesh.position.z = 0.0;

  // centraliza o pivô do controle no centro do corpo
  body.position.set(0, 0, -TOP / 2);

  // ------- estado e animação -------
  const api = {
    group, body, pickables, buttons, led, bodyMesh,
    hover: null,
    setHover(id) { api.hover = id; },
    press(id, down) { const b = buttons.get(id); if (!b) return; b.down = down; if (down) b.glow = 1; },
    flash(id) { const b = buttons.get(id); if (b) { b.down = true; b.glow = 1; setTimeout(() => (b.down = false), 110); } },
    ledFlash: 0,
    worldPos(id, out = new THREE.Vector3()) { const b = buttons.get(id); return (b.grp.children[1] || b.grp).getWorldPosition(out); },
    update(dt) {
      for (const b of buttons.values()) {
        const target = b.down ? 1 : 0;
        b.p += (target - b.p) * Math.min(1, dt * 34);
        b.glow += (0 - b.glow) * Math.min(1, dt * 5.5);
        const hv = api.hover === b.id ? 1 : 0; b.hover += (hv - b.hover) * Math.min(1, dt * 14);
        b.grp.position.z = b.base - b.p * 0.04 + b.hover * 0.006;
        if (b.decalMat) { const v = b.baseGlow + b.hover * 0.45 + b.glow * 2.4 + b.p * 0.6; b.decalMat.color.setRGB(v, v * (1 - b.glow * 0.2), v * (1 - b.glow * 0.35)); }
        if (b.mat.emissive && b.id !== 'power') b.mat.emissiveIntensity = 1;
      }
      api.ledFlash *= Math.exp(-dt * 7);
      led.material.color.setRGB(0.25 + api.ledFlash * 9, 0.0 + api.ledFlash * 0.5, 0.04 + api.ledFlash * 0.9);
      // botão power respira quando a TV está desligada
    },
  };
  // cada botão precisa de material próprio para o brilho de hover não vazar
  for (const b of buttons.values()) { if (b.mesh.material !== redMat) { b.mesh.material = b.mesh.material.clone(); b.mat = b.mesh.material; } }
  return api;
}
