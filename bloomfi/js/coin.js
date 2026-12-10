import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeRenderer, makeEnv, loopWhenVisible, flowerShape, heightToNormal, isMobile, reduced, clamp, lerp, smooth } from './common.js';

export const LAYERS = {
  plate: { z: 3.5, title: 'Placa frontal', label: 'Paridade 1:1 com USD', side: 1, anchor: [0.95, 0.75], d: [150, -60],
    desc: 'Cada USD Bloom é lastreado 1 para 1 em dinheiro e títulos curtos do Tesouro, mantidos em custodiantes regulados.', metric: ['1 : 1', 'paridade com o USD, resgate 24/7'] },
  ring: { z: 1.75, title: 'Anel serrilhado', label: 'Auditoria on-chain', side: -1, anchor: [-1.48, 0.25], d: [70, -150],
    desc: 'As reservas são atestadas a cada bloco e publicadas on-chain. Qualquer pessoa pode verificar que o anel está intacto.', metric: ['A cada bloco', 'prova de reservas'] },
  engine: { z: 0.1, title: 'Motor de rendimento', label: 'Rendimento automático', side: 1, anchor: [1.0, -0.45], d: [150, 105],
    desc: 'Um rotor de estratégias auditadas aloca, colhe e capitaliza em protocolos DeFi sem nenhuma ação sua.', metric: ['8,4%', 'APY médio, capitalizado automaticamente'] },
  core: { z: -1.6, title: 'Cofre de liquidez', label: 'Liquidez instantânea', side: -1, anchor: [-0.22, 0.22], d: [-150, 105],
    desc: 'Um núcleo de cristal com reservas ociosas mantém os resgates instantâneos, sem carência e sem fila.', metric: ['< 1 s', 'tempo médio de resgate'] },
  back: { z: -3.5, title: 'Placa traseira', label: '100% no piloto automático', side: 1, anchor: [1.0, -0.9], d: [150, 70],
    desc: 'Sem rebalancear, sem resgatar recompensas, sem gas. Seu saldo simplesmente cresce em segundo plano.', metric: ['0 cliques', 'para continuar rendendo'] },
};
const ORDER = ['plate', 'ring', 'engine', 'core', 'back'];

function guilloche(size, text) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const m = size / 2;
  x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
  // anéis
  for (let r = 0.2; r < 0.98; r += 0.022) {
    const g = x.createRadialGradient(m, m, r * m - 5, m, m, r * m + 5);
    g.addColorStop(0, '#808080'); g.addColorStop(0.5, '#d0d0d0'); g.addColorStop(1, '#808080');
    x.strokeStyle = g; x.lineWidth = 6; x.beginPath(); x.arc(m, m, r * m, 0, 7); x.stroke();
  }
  // roseta
  x.strokeStyle = '#303030'; x.lineWidth = 2;
  for (let k = 0; k < 90; k++) {
    x.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = i / 120 * Math.PI * 2;
      const r = m * (0.62 + 0.1 * Math.sin(a * 9 + k / 90 * Math.PI * 2));
      const px = m + Math.cos(a + k * 0.07) * r, py = m + Math.sin(a + k * 0.07) * r;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.stroke();
  }
  // miolo liso
  x.fillStyle = '#808080'; x.beginPath(); x.arc(m, m, m * 0.5, 0, 7); x.fill();
  if (text) {
    x.fillStyle = '#f0f0f0'; x.font = `700 ${size * 0.075}px "Plus Jakarta Sans", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const t = text + '  ·  ';
    const n = 32;
    for (let i = 0; i < n; i++) {
      x.save(); x.translate(m, m); x.rotate(i / n * Math.PI * 2); x.translate(0, -m * 0.7); x.fillText(t[i % t.length], 0, 0); x.restore();
    }
    x.font = `800 ${size * 0.3}px "Plus Jakarta Sans", sans-serif`; x.fillText('$', m, m + size * 0.01);
  }
  return c;
}

function gearGeometry(teeth, rOut, rIn, hole, depth) {
  const s = new THREE.Shape();
  const d = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * d;
    const pts = [[rIn, 0], [rOut, 0.14], [rOut, 0.5], [rIn, 0.66]];
    for (const [r, f] of pts) { const aa = a + f * d; const px = Math.cos(aa) * r, py = Math.sin(aa) * r; (i === 0 && f === 0) ? s.moveTo(px, py) : s.lineTo(px, py); }
  }
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 12 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function initCoin(canvas, host) {
  const renderer = makeRenderer(canvas, { exposure: 1.3 });
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = 1;
  // fundo em gradiente radial
  const bg = document.createElement('canvas'); bg.width = bg.height = 512;
  const bx = bg.getContext('2d'); const gr = bx.createRadialGradient(256, 230, 20, 256, 256, 380);
  gr.addColorStop(0, '#3b3486'); gr.addColorStop(0.5, '#211d52'); gr.addColorStop(1, '#0f0d27');
  bx.fillStyle = gr; bx.fillRect(0, 0, 512, 512);
  const bgTex = new THREE.CanvasTexture(bg); bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight('#cfc8ff', '#201a4a', 0.9));
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(4, 5, 8); scene.add(key);
  const rimL = new THREE.DirectionalLight('#8d78ff', 2.0); rimL.position.set(-6, 2, -5); scene.add(rimL);

  const steel = (color, rough = 0.26, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 2.2, ...extra });
  const glowMat = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false }); m.color.setRGB(r, g, b); return m; };

  const root = new THREE.Group(); scene.add(root);
  const L = {}; // key -> { group, z }
  const mk = k => { const g = new THREE.Group(); g.userData.layer = k; root.add(g); L[k] = { group: g, z: LAYERS[k].z, mats: new Set(), meshes: [] }; return g; };

  // (a) placa frontal
  {
    const g = mk('plate');
    const nm = heightToNormal(guilloche(isMobile ? 512 : 1024), 3.2);
    const mat = steel('#b0b3f5', 0.34, { normalMap: nm, normalScale: new THREE.Vector2(1.1, 1.1) });
    const disc = new THREE.CylinderGeometry(1.5, 1.5, 0.1, 96); disc.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(disc, mat));
    const tor = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.04, 14, 96), steel('#c1bdf8', 0.18)); tor.position.z = 0.05; g.add(tor);
    const fl = new THREE.ExtrudeGeometry(flowerShape(7, 0.92, 0.32, 140), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 40 });
    const fm = new THREE.Mesh(fl, steel('#c5c0fb', 0.16)); fm.position.z = 0.05; g.add(fm);
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16), steel('#e4e0ff', 0.1)); ctr.position.z = 0.14; ctr.scale.z = 0.5; g.add(ctr);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.014, 8, 96), glowMat(0.8, 0.7, 1.3)); inner.position.z = 0.055; g.add(inner);
  }
  // (b) anel serrilhado
  {
    const g = mk('ring');
    const sh = new THREE.Shape(); const n = 120, d = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * d;
      [[1.5, 0], [1.56, 0.12], [1.56, 0.5], [1.5, 0.62]].forEach(([r, f], j) => { const aa = a + f * d; const px = Math.cos(aa) * r, py = Math.sin(aa) * r; (i === 0 && j === 0) ? sh.moveTo(px, py) : sh.lineTo(px, py); });
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, 1.32, 0, Math.PI * 2, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    geo.translate(0, 0, -0.21);
    g.add(new THREE.Mesh(geo, steel('#8c91e6', 0.34)));
    for (const zz of [0.24, -0.24]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.012, 8, 120), glowMat(0.7, 0.6, 1.3)); t.position.z = zz; g.add(t); }
  }
  // (c) engine
  const gears = [];
  const rotor = new THREE.Group();
  {
    const g = mk('engine');
    const disc = new THREE.CylinderGeometry(1.27, 1.27, 0.06, 80); disc.rotateX(Math.PI / 2); disc.translate(0, 0, -0.08);
    g.add(new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: '#1f1b4a', metalness: 0.7, roughness: 0.4, envMapIntensity: 0.9 })));
    const bigG = new THREE.Mesh(gearGeometry(16, 0.62, 0.5, 0.3, 0.14), steel('#c0bcff', 0.26)); g.add(bigG); gears.push({ m: bigG, s: 0.5 });
    const sg = gearGeometry(9, 0.29, 0.22, 0.07, 0.12);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3;
      const m = new THREE.Mesh(sg, steel('#9e9af0', 0.3)); m.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0); g.add(m);
      gears.push({ m, s: -0.5 * 16 / 9 * (i % 2 ? 1 : 1) });
    }
    const gl = new THREE.Mesh(new THREE.TorusGeometry(1.17, 0.022, 8, 96), glowMat(0.9, 0.7, 1.5)); gl.position.z = 0.0; g.add(gl);
    const bx = new THREE.BoxGeometry(0.05, 0.16, 0.05);
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2;
      const m = new THREE.Mesh(bx, glowMat(1.0, 0.8, 1.7)); m.position.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.07); m.rotation.z = a; rotor.add(m);
    }
    g.add(rotor);
  }
  // (d) núcleo
  const coreInner = { m: null };
  {
    const g = mk('core');
    const out = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), new THREE.MeshPhysicalMaterial({
      color: '#e0d6ff', transmission: 1, thickness: 0.7, roughness: 0.04, ior: 1.5, metalness: 0,
      attenuationColor: new THREE.Color('#8b6cf0'), attenuationDistance: 0.9, envMapIntensity: 1.6,
    }));
    g.add(out);
    const inn = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), glowMat(1.4, 1.0, 2.6)); g.add(inn); coreInner.m = inn;
    const hal = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.01, 8, 64), glowMat(1.2, 0.9, 2.4)); hal.rotation.x = 1.2; g.add(hal); coreInner.hal = hal;
  }
  // (e) placa traseira
  {
    const g = mk('back');
    const nm = heightToNormal(guilloche(isMobile ? 512 : 1024, 'USD BLOOM'), 3.4);
    const mat = steel('#a1a5f0', 0.34, { normalMap: nm, normalScale: new THREE.Vector2(1.3, 1.3) });
    const disc = new THREE.CylinderGeometry(1.5, 1.5, 0.1, 96); disc.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(disc, mat));
    const tor = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.04, 14, 96), steel('#a9a5ee', 0.2)); tor.position.z = -0.05; g.add(tor);
    g.rotation.y = Math.PI;
  }
  // coleta materiais/meshes
  for (const k of ORDER) L[k].group.traverse(o => {
    if (o.isMesh) { o.userData.layer = k; L[k].meshes.push(o); L[k].mats.add(o.material); }
  });
  for (const k of ORDER) for (const m of L[k].mats) { m.userData.baseEm = m.emissive ? m.emissive.clone() : null; m.userData.isBasic = m.isMeshBasicMaterial; if (m.isMeshBasicMaterial) m.userData.baseCol = m.color.clone(); }

  // partículas ao redor
  {
    const n = isMobile ? 80 : 220, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 2.5 + Math.random() * 5; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (Math.random() - 0.5) * 7; pos[i * 3 + 2] = Math.sin(a) * r * 1.3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#b9aaff', size: 0.045, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    scene.add(pts); coreInner.pts = pts;
  }

  // composer
  let composer = null;
  if (!isMobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.95));
    composer.addPass(new OutputPass());
  }

  // estado
  const S = { ex: 0, exT: 0, progress: 0, hover: null, selected: null, yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0, dist: 13, tz: 0, force: null };
  const labelsEl = host.querySelector('.coin-labels');
  const labelEls = {};
  for (const k of ORDER) {
    const d = LAYERS[k];
    const el = document.createElement('button');
    el.className = 'lbl'; el.dataset.layer = k; el.type = 'button';
    el.innerHTML = `<i class="dot"></i><i class="line"></i><span class="tx"><em>0${ORDER.indexOf(k) + 1}</em>${d.label}</span>`;
    el.addEventListener('click', e => { e.stopPropagation(); select(k === S.selected ? null : k); });
    el.addEventListener('pointerenter', () => { S.hover = k; updateCard(); });
    el.addEventListener('pointerleave', () => { if (S.hover === k) { S.hover = null; updateCard(); } });
    labelsEl.appendChild(el); labelEls[k] = el;
  }
  const cardEl = host.querySelector('.coin-card');
  function updateCard() {
    const k = S.hover || S.selected;
    cardEl.classList.toggle('on', !!k);
    if (k) {
      const d = LAYERS[k];
      cardEl.querySelector('h4').textContent = d.title;
      cardEl.querySelector('p').textContent = d.desc;
      cardEl.querySelector('.m b').textContent = d.metric[0];
      cardEl.querySelector('.m span').textContent = d.metric[1];
      cardEl.querySelector('.idx').textContent = `0${ORDER.indexOf(k) + 1} / 05`;
    }
    for (const kk of ORDER) { labelEls[kk].classList.toggle('active', kk === k); labelEls[kk].classList.toggle('sel', kk === S.selected); }
  }
  function select(k) { S.selected = k; updateCard(); }

  // raycast + drag
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  const allMeshes = ORDER.flatMap(k => L[k].meshes);
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(allMeshes, false);
    return h.length ? h[0].object.userData.layer : null;
  }
  let dragging = false, moved = 0, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; S.yawVel = 0; S.pitchVel = 0; canvas.setPointerCapture(e.pointerId); canvas.dataset.drag = '1'; });
  canvas.addEventListener('pointermove', e => {
    if (dragging) {
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      S.yaw += dx * 0.006; S.pitch = clamp(S.pitch + dy * 0.004, -0.6, 0.6); S.yawVel = dx * 0.006; S.pitchVel = dy * 0.004;
    } else if (e.pointerType !== 'touch') {
      const k = pick(e);
      if (k !== S.hover) { S.hover = k; updateCard(); canvas.style.cursor = k ? 'pointer' : ''; }
    }
  });
  const end = e => {
    if (!dragging) return; dragging = false; delete canvas.dataset.drag;
    if (moved < 6) { const k = pick(e); select(k && k !== S.selected ? k : null); }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { dragging = false; delete canvas.dataset.drag; });
  canvas.addEventListener('pointerleave', () => { if (!dragging && S.hover) { S.hover = null; updateCard(); } });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(1); composer.setSize(w, h); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  const v = new THREE.Vector3();
  const em = new THREE.Color('#9d8cff');
  let T = 0;
  loopWhenVisible(host, (dt) => {
    T += dt;
    const exT = S.force != null ? S.force : S.exT;
    S.ex += (exT - S.ex) * Math.min(1, dt * 7);
    const ex = S.ex;
    S.yaw += S.yawVel; S.pitch = clamp(S.pitch + S.pitchVel, -0.6, 0.6);
    S.yawVel *= 0.93; S.pitchVel *= 0.93;
    const aspect = camera.aspect, narrow = aspect < 0.9;
    // posição das camadas
    for (const k of ORDER) L[k].group.position.z = L[k].z * ex;
    // câmera
    const e = ex * ex * (3 - 2 * ex);
    root.rotation.x = narrow ? -Math.PI / 2 : 0; // mobile: empilha as camadas na vertical
    const yaw = narrow ? 0.5 + S.yaw : lerp(0.28, 1.0, e) + S.yaw;
    const pitch = narrow ? lerp(0.95, 0.3, e) + S.pitch : lerp(0.14, 0.26, e) + S.pitch;
    let dist = narrow ? lerp(13, 18.5, e) : lerp(11.5, 15, e);
    let tz = 0;
    if (S.selected) { tz = L[S.selected].z * ex; dist = (narrow ? 9 : 6.2); }
    S.tz += (tz - S.tz) * Math.min(1, dt * 4); S.dist += (dist - S.dist) * Math.min(1, dt * 4);
    if (narrow) {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * S.dist, S.tz + Math.sin(pitch) * S.dist, Math.cos(yaw) * Math.cos(pitch) * S.dist);
      camera.lookAt(0, S.tz + 1.1, 0);
    } else {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * S.dist, Math.sin(pitch) * S.dist, S.tz + Math.cos(yaw) * Math.cos(pitch) * S.dist);
      camera.lookAt(0, 0, S.tz);
    }
    root.updateMatrixWorld(true);
    // animações internas
    const spin = T * (0.7 + ex * 1.6);
    for (const g of gears) g.m.rotation.z = spin * g.s;
    rotor.rotation.z = -spin * 0.8;
    coreInner.m.rotation.y = T * 0.8; coreInner.m.rotation.x = T * 0.5;
    const pulse = 1 + Math.sin(T * 2.2) * 0.08; coreInner.m.scale.setScalar(pulse);
    coreInner.hal.rotation.z = T * 0.6;
    coreInner.pts.rotation.y = T * 0.03;
    L.core.group.position.y = Math.sin(T * 1.4) * 0.05 * ex;
    // destaque / translucidez
    const active = S.hover || S.selected;
    for (const k of ORDER) {
      const want = (!active || active === k) ? 1 : 0.16;
      const glow = active === k ? 0.22 : 0;
      for (const m of L[k].mats) {
        m.opacity += (want - m.opacity) * Math.min(1, dt * 9);
        const tr = m.opacity < 0.985; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        if (m.userData.baseEm && !m.userData.isBasic) { m.emissive.copy(m.userData.baseEm).lerp(em, 0); m.emissiveIntensity = 1; if (glow) m.emissive.copy(em).multiplyScalar(glow); else m.emissive.copy(m.userData.baseEm); }
      }
    }
    // rótulos
    const w = host.clientWidth, h = host.clientHeight;
    const sc = narrow ? 0.5 : 1;
    const vis = smooth(0.35, 0.75, ex);
    for (const k of ORDER) {
      const d = LAYERS[k]; const el = labelEls[k];
      v.set(narrow ? 0 : d.anchor[0], narrow ? 0 : d.anchor[1], L[k].z * ex); root.localToWorld(v); v.project(camera);
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      let dx = d.d[0] * sc * (narrow ? 0.62 : 1); const dy = narrow ? -6 : d.d[1] * sc;
      if (narrow) dx = (ORDER.indexOf(k) % 2 ? -1 : 1) * 56;
      const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      el.style.setProperty('--x', sx.toFixed(1) + 'px'); el.style.setProperty('--y', sy.toFixed(1) + 'px');
      el.style.setProperty('--len', len.toFixed(1) + 'px'); el.style.setProperty('--ang', ang.toFixed(4) + 'rad');
      el.style.setProperty('--dx', dx.toFixed(1) + 'px'); el.style.setProperty('--dy', dy.toFixed(1) + 'px');
      el.dataset.side = dx < 0 ? 'l' : 'r';
      el.style.opacity = (vis * (!active || active === k ? 1 : 0.35)).toFixed(3);
      el.style.pointerEvents = vis > 0.6 ? 'auto' : 'none';
    }
    host.style.setProperty('--ex', ex.toFixed(3));
    composer ? composer.render() : renderer.render(scene, camera);
  });

  return {
    S, select, LAYERS, ORDER,
    setProgress(p) { S.progress = p; S.exT = smooth(0.06, 0.82, p); },
    force(v) { S.force = v; },
  };
}
