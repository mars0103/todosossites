/* =========================================================
   iFOOD MERCADO 3D | crowd.js
   Clientes e funcionários procedurais, desenhados com InstancedMesh
   (um draw call por peça do corpo, todos os personagens juntos).
   - caminhos em grafo de corredores (não atravessa gôndolas)
   - desvio simples entre pessoas e do jogador
   - paradas na prateleira (olhar, esticar o braço, pegar, pôr no carrinho/cesta),
     celular, conversa em pares, crianças acompanhando, fila e pagamento no caixa
   - funcionários de uniforme vermelho (caixa, retirada, reposição, hortifruti, padaria)
   ========================================================= */
import * as THREE from 'three';
import { L } from './layout.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

const SKIN = ['#f6d5bd', '#efc3a1', '#e0a982', '#c98a62', '#a8693f', '#7e4a2b', '#5b3520', '#3f2416'];
const HAIR = ['#14100e', '#241710', '#3b2615', '#5b3a1e', '#8a5a2b', '#b98a45', '#d9b56a', '#8d8d8d', '#d6d6d6', '#6e2a17', '#0c0c0c'];
const SHIRT = ['#2f6fed', '#1fa774', '#f2b705', '#ececf1', '#232736', '#7a3fb5', '#ef7b9a', '#f0833a', '#3aa0c9', '#8c1d2c', '#4b5563', '#8bc34a', '#ffd1dc', '#0f4c5c', '#b5651d', '#f7f1e3', '#2b8f8f', '#c0b9dd'];
const PANTS = ['#243b6b', '#2d2d33', '#5a4a3a', '#8a9bb5', '#1b1b1f', '#3b5b45', '#b8a58a', '#6b6b75', '#33415c', '#7a5c44'];
const SHOES = ['#f4f4f4', '#202020', '#7a4a2a', '#c93030', '#2b4c9b', '#e8d9b8'];
const PROD = ['#ffd23f', '#e8352e', '#2fa6e0', '#ffffff', '#3dbb6b', '#f58a2c', '#a64bd1', '#f4a8c4', '#8a5a33'];
const RED = '#EA1D2C', RED_D = '#B8101E';

export function createCrowd(env) {
  const { scene, colliders, rng, AISLE_X, ISLANDS, onScan } = env;
  const R = rng(4242), rnd = () => R();
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const chance = (p) => rnd() < p;

  /* ------------------------------------------------------------------
     1. Grafo de circulação
     ------------------------------------------------------------------ */
  const nodes = [];
  const addNode = (x, z) => { nodes.push({ x, z, adj: [] }); return nodes.length - 1; };
  const link = (a, b) => { if (a === b) return; const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); nodes[a].adj.push([b, d]); nodes[b].adj.push([a, d]); };
  const chain = (ids) => { for (let i = 0; i < ids.length - 1; i++) link(ids[i], ids[i + 1]); };
  const sortedByX = (m) => [...m.entries()].sort((p, q) => p[0] - q[0]).map((e) => e[1]);

  const { lanesX, LZ, ZF, ZB, ZR, ZI, conn } = L;
  const laneN = lanesX.map((x) => LZ.map((z) => addNode(x, z)));
  laneN.forEach((col) => chain(col));
  // linha da frente das gôndolas
  const rowF = new Map(); lanesX.forEach((x, j) => rowF.set(x, laneN[j][0])); conn.forEach((x) => rowF.set(x, addNode(x, ZF)));
  chain(sortedByX(rowF));
  // linha do fundo
  chain(laneN.map((col) => col[LZ.length - 1]));
  // colunas livres (frente da loja) e atrás das ilhas
  const colX = [lanesX[0], ...conn, lanesX[5]];
  const rowI = new Map(), rowR = new Map();
  colX.forEach((x) => {
    const top = rowF.get(x), mid = addNode(x, ZI), bot = addNode(x, ZR);
    link(top, mid); link(mid, bot); rowI.set(x, mid); rowR.set(x, bot);
  });
  const islandXs = []; ISLANDS.forEach((is) => [-1, 1].forEach((s) => islandXs.push(is.x + s * 1.0)));
  islandXs.forEach((x) => { rowI.set(x, addNode(x, ZI)); rowR.set(x, addNode(x, ZR)); });
  const PA = addNode(L.produce.x, ZI), PB = addNode(L.bakery.x, ZI); rowI.set(L.produce.x, PA); rowI.set(L.bakery.x, PB);
  const qaX = L.checkout.custX - L.checkout.step * 4; // 6.1: aproximação das filas
  rowR.set(qaX, addNode(qaX, ZR));
  chain(sortedByX(rowI)); chain(sortedByX(rowR));
  const qApp = L.checkout.zs.map((z) => addNode(qaX, z));
  link(rowR.get(qaX), qApp[0]); link(qApp[0], qApp[1]); link(qApp[1], qApp[2]);
  // entrada, retirada e reposição
  const E0 = addNode(-19.4, L.entry.z), E1 = addNode(-17.0, L.entry.z), PK = addNode(-13.8, 8.4), DEP = addNode(L.depot.x, L.depot.z);
  link(E0, E1); link(E1, rowR.get(lanesX[0])); link(E1, PK); link(DEP, laneN[0][LZ.length - 1]);

  function route(from, to) {
    if (from === to) return [to];
    const n = nodes.length, dist = new Float32Array(n).fill(1e9), prev = new Int16Array(n).fill(-1), done = new Uint8Array(n);
    dist[from] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1, best = 1e9; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === to) break; done[u] = 1;
      for (const [v, w] of nodes[u].adj) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    const out = []; for (let c = to; c !== -1; c = prev[c]) out.push(c); out.reverse();
    return out[0] === from ? out : [to];
  }
  const nodePts = (ids) => ids.map((i) => ({ x: nodes[i].x, z: nodes[i].z }));

  /* ------------------------------------------------------------------
     2. Pontos de parada (prateleiras, ilhas, hortifruti, padaria)
     ------------------------------------------------------------------ */
  const stops = [];
  const addStop = (o) => { o.occ = null; stops.push(o); return o; };
  for (let j = 0; j < 6; j++) for (let k = 1; k < LZ.length - 1; k++) {
    if (j >= 1) addStop({ node: laneN[j][k], x: AISLE_X[j - 1] + 1.25, z: LZ[k] + (rnd() - 0.5) * 0.9, yaw: -Math.PI / 2, kind: 'shelf', reach: 0.64, h0: 0.3, h1: 1.85 });
    if (j <= 4) addStop({ node: laneN[j][k], x: AISLE_X[j] - 1.25, z: LZ[k] + (rnd() - 0.5) * 0.9, yaw: Math.PI / 2, kind: 'shelf', reach: 0.64, h0: 0.3, h1: 1.85 });
  }
  ISLANDS.forEach((is) => [-1, 1].forEach((s) => {
    addStop({ node: rowR.get(is.x + s), x: is.x + s, z: 3.55, yaw: Math.PI, kind: 'island', reach: 0.62, h0: 0.9, h1: 1.2 });
    addStop({ node: rowI.get(is.x + s), x: is.x + s, z: ZI, yaw: 0, kind: 'island', reach: 0.62, h0: 0.9, h1: 1.2 });
  }));
  [[PA, L.produce], [PB, L.bakery]].forEach(([nd, st]) => [-0.9, 0.9].forEach((dx) => addStop({ node: nd, x: st.x + dx, z: -0.5, yaw: Math.PI, kind: 'fresh', reach: 0.66, h0: 0.9, h1: 1.1 })));
  const stopPickup = { node: PK, x: -13.8, z: 9.0, yaw: 0, occ: null };
  const free = (s) => !s.occ;
  const randStop = () => {
    const w = chance(0.18) ? stops.filter((s) => free(s) && (s.kind === 'island' || s.kind === 'fresh')) : stops.filter((s) => free(s) && s.kind === 'shelf');
    return w.length ? pick(w) : null;
  };

  /* ------------------------------------------------------------------
     3. Malhas instanciadas
     ------------------------------------------------------------------ */
  const NS = 28, NK = 5, NR = 2;                   // clientes, crianças, entregadores
  const staffSpec = [
    { kind: 'cashier', lane: 0 }, { kind: 'cashier', lane: 1 }, { kind: 'cashier', lane: 2 },
    { kind: 'pickup' }, { kind: 'stocker' }, { kind: 'stocker' }, { kind: 'fresh', st: L.produce }, { kind: 'fresh', st: L.bakery },
  ];
  const N = NS + NK + NR + staffSpec.length;
  const STATIC_CARTS = 9, STATIC_BASKETS = 7;

  const UP = new THREE.Vector3(0, 1, 0);
  const Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  const matCloth = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.6, vertexColors: true });

  const CAPS = new THREE.CapsuleGeometry(0.5, 1, 3, 8);
  const SPH = new THREE.SphereGeometry(0.5, 12, 9);
  const SPH_S = new THREE.SphereGeometry(0.5, 8, 6);
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const HAIRCAP = new THREE.SphereGeometry(0.5, 12, 8, 0, TAU, 0, 1.95);

  function mk(geo, mat, count, o = {}) {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.receiveShadow = !!o.receive; m.userData.keep = true;
    for (let i = 0; i < count; i++) m.setMatrixAt(i, Z0);
    if (o.color !== false) { const c = new THREE.Color(o.defColor || '#ffffff'); for (let i = 0; i < count; i++) m.setColorAt(i, c); }
    if (o.order) m.renderOrder = o.order;
    scene.add(m); return m;
  }
  const M = {
    torso: mk(CAPS, matCloth, N, { receive: true }), pelvis: mk(SPH, matCloth, N, { receive: true }),
    neck: mk(CAPS, matSkin, N), head: mk(SPH, matSkin, N, { receive: true }), eye: mk(SPH_S, new THREE.MeshBasicMaterial({ color: 0xffffff }), N * 2, { defColor: '#1a1214' }),
    hairCap: mk(HAIRCAP, matCloth, N, { receive: true }), hairLong: mk(CAPS, matCloth, N), hairBun: mk(SPH, matCloth, N), brim: mk(BOX, matCloth, N),
    upper: mk(CAPS, matCloth, N * 2, { receive: true }), fore: mk(CAPS, matCloth, N * 2, { receive: true }), hand: mk(SPH_S, matSkin, N * 2),
    thigh: mk(CAPS, matCloth, N * 2, { receive: true }), shin: mk(CAPS, matCloth, N * 2, { receive: true }), shoe: mk(BOX, matShoe, N * 2),
    bag: mk(BOX, matCloth, N), basket: mk(BOX, matCloth, N + STATIC_BASKETS), phone: mk(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff }), N, { defColor: '#cfe4ff' }),
    held: mk(BOX, matCloth, N * 1), beltItem: mk(BOX, matCloth, 36),
  };
  // carrinhos (quadro metálico + grade com alpha) e conteúdo
  function mergeParts(parts) {
    const pos = [], nor = [], uv = [], col = [], idx = []; let off = 0;
    parts.forEach(({ geo, color, m }) => {
      const g = geo.clone(); if (m) g.applyMatrix4(m);
      const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, c = new THREE.Color(color);
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); uv.push(U.getX(i), U.getY(i)); col.push(c.r, c.g, c.b); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.array[i] + off); else for (let i = 0; i < P.count; i++) idx.push(i + off);
      off += P.count;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  }
  const tb = (w, h, d, x, y, z, color) => ({ geo: new THREE.BoxGeometry(w, h, d), color, m: new THREE.Matrix4().makeTranslation(x, y, z) });
  const tw = (x, z) => ({ geo: new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10).rotateZ(Math.PI / 2), color: '#2a2a30', m: new THREE.Matrix4().makeTranslation(x, 0.055, z) });
  const cartFrameGeo = mergeParts([
    tb(0.56, 0.025, 0.9, 0, 0.34, 0, '#9aa3b0'),                                                  // fundo do cesto
    tb(0.026, 0.026, 0.92, 0.27, 0.86, 0, '#cfd6e0'), tb(0.026, 0.026, 0.92, -0.27, 0.86, 0, '#cfd6e0'), // aros superiores
    tb(0.56, 0.026, 0.026, 0, 0.86, 0.46, '#cfd6e0'), tb(0.56, 0.026, 0.026, 0, 0.86, -0.46, '#cfd6e0'),
    tb(0.03, 0.55, 0.03, 0.27, 0.6, -0.46, '#cfd6e0'), tb(0.03, 0.55, 0.03, -0.27, 0.6, -0.46, '#cfd6e0'),
    tb(0.03, 0.55, 0.03, 0.27, 0.6, 0.46, '#cfd6e0'), tb(0.03, 0.55, 0.03, -0.27, 0.6, 0.46, '#cfd6e0'),
    tb(0.03, 0.03, 0.32, 0.22, 0.98, -0.62, '#cfd6e0'), tb(0.03, 0.03, 0.32, -0.22, 0.98, -0.62, '#cfd6e0'), // hastes do pegador
    { geo: new THREE.CylinderGeometry(0.02, 0.02, 0.6, 10).rotateZ(Math.PI / 2), color: RED, m: new THREE.Matrix4().makeTranslation(0, 1.0, -0.62) },
    tb(0.03, 0.03, 0.9, 0.22, 0.2, 0, '#8d96a4'), tb(0.03, 0.03, 0.9, -0.22, 0.2, 0, '#8d96a4'), tb(0.03, 0.16, 0.03, 0.22, 0.27, -0.4, '#8d96a4'), tb(0.03, 0.16, 0.03, -0.22, 0.27, -0.4, '#8d96a4'),
    tb(0.03, 0.16, 0.03, 0.22, 0.27, 0.4, '#8d96a4'), tb(0.03, 0.16, 0.03, -0.22, 0.27, 0.4, '#8d96a4'),
    tw(0.22, 0.4), tw(-0.22, 0.4), tw(0.22, -0.4), tw(-0.22, -0.4),
    tb(0.2, 0.05, 0.02, 0, 0.84, -0.47, RED_D),                                                  // plaquinha no pegador
  ]);
  const gridTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.strokeStyle = '#e4eaf3'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 128; i += 32) { g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); } g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  })();
  const gridGeo = (() => {
    const mk4 = (w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); g.rotateY(ry); g.translate(x, y, z); return g; };
    const gs = [mk4(0.56, 0.5, 0, 0.6, 0.46, 0), mk4(0.56, 0.5, 0, 0.6, -0.46, 0), mk4(0.92, 0.5, 0.28, 0.6, 0, Math.PI / 2), mk4(0.92, 0.5, -0.28, 0.6, 0, Math.PI / 2)];
    return mergeParts(gs.map((geo) => ({ geo, color: '#ffffff' })));
  })();
  const gridMat = new THREE.MeshStandardMaterial({ map: gridTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.4, vertexColors: true });
  const NC = N + STATIC_CARTS;
  M.cartFrame = mk(cartFrameGeo, matMetal, NC, { color: false }); M.cartGrid = mk(gridGeo, gridMat, NC, { color: false });
  M.cartItem = mk(BOX, matCloth, N * 6);
  // sombras de contato (blob)
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(40,10,14,.55)'); gr.addColorStop(0.55, 'rgba(40,10,14,.28)'); gr.addColorStop(1, 'rgba(40,10,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  M.blob = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: false }), N + NC, { color: false, order: 6 });
  M.blob.material.polygonOffset = true; M.blob.material.polygonOffsetFactor = -2;

  const setC = (mesh, i, hex) => { mesh.setColorAt(i, _col.set(hex)); };
  const _col = new THREE.Color();

  // carrinhos parados (corrais) e cestas empilhadas
  (function staticProps() {
    const q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
    let ci = N;
    const putCart = (x, z, yaw, lift = 0) => { q.setFromAxisAngle(UP, yaw); m.compose(p.set(x, lift, z), q, s); M.cartFrame.setMatrixAt(ci, m); M.cartGrid.setMatrixAt(ci, m); ci++; };
    for (let k = 0; k < 5; k++) putCart(-20.2 + k * 0.07, 8.4 + k * 0.62, Math.PI / 2 - 0.02 + k * 0.01);   // corral da entrada (aninhados)
    for (let k = 0; k < 4; k++) putCart(20.0 - k * 0.07, 0.4 + k * 0.62, -Math.PI / 2 + 0.03 * k);            // corral da saída
    // cestas empilhadas em um suporte perto da entrada
    for (let k = 0; k < STATIC_BASKETS; k++) { q.setFromAxisAngle(UP, 0.05 * k); m.compose(p.set(-19.6, 0.12 + k * 0.1, 12 - 1.2), q, s.set(0.38, 0.18, 0.28)); M.basket.setMatrixAt(N + k, m); setC(M.basket, N + k, k % 3 === 2 ? '#1d1d22' : RED); }
    // sombras dos carrinhos parados
    for (let i = 0; i < 9; i++) {
      const cx = i < 5 ? -20.2 + i * 0.07 : 20.0 - (i - 5) * 0.07, cz = i < 5 ? 8.4 + i * 0.62 : 0.4 + (i - 5) * 0.62;
      q.setFromAxisAngle(UP, i < 5 ? Math.PI / 2 : -Math.PI / 2); m.compose(p.set(cx, 0.012, cz), q, s.set(0.9, 1, 1.25)); M.blob.setMatrixAt(N + N + i, m);
    }
    M.cartFrame.instanceMatrix.needsUpdate = M.cartGrid.instanceMatrix.needsUpdate = M.basket.instanceMatrix.needsUpdate = true; M.basket.instanceColor.needsUpdate = true;
  })();

  /* ------------------------------------------------------------------
     4. Agentes
     ------------------------------------------------------------------ */
  const agents = [];
  const V3 = () => new THREE.Vector3();
  function makeAgent(kind, extra = {}) {
    const a = Object.assign({
      i: agents.length, kind, active: false, zeroed: false, st: 'away', sub: '', t: 0, timer: 0,
      x: 0, z: 0, yaw: 0, spd: 0, gait: rnd() * TAU, stride: 0, c: 1, sn: 0, scale: 1, build: 1, headS: 1,
      path: [], pi: 0, node: 0, stop: null, stopsLeft: 0, lane: null,
      hasCart: false, cart: { x: 0, z: 0, yaw: 0 }, park: 0, parkT: 0, cartSide: 1, fill: 0, fillShown: 0, basket: false, carry: '',
      look: {}, armP: [V3(), V3()], armD: [V3(), V3()], lean: 0, dLean: 0, hip: 0.92, dHip: 0.92, hy: 0, dHy: 0, hp: 0, dHp: 0,
      phone: 0, held: 0, heldArm: 0, heldPos: V3(), leader: null, buddy: null, group: -1, lookAt: false, lookT: 0, stuck: 0, fixed: false, sway: rnd() * 9, idleStagger: (rnd() - 0.5) * 0.12,
      pick: null, popT: new Float32Array(6),
    }, extra);
    agents.push(a); for (const q of [a.armP, a.armD]) { q[0].set(0.25, 0.85, 0.05); q[1].set(-0.25, 0.85, 0.05); } return a;
  }
  const shoppers = [], kids = [], riders = [], staff = [];
  for (let i = 0; i < NS; i++) shoppers.push(makeAgent('shopper'));
  for (let i = 0; i < NK; i++) kids.push(makeAgent('kid'));
  for (let i = 0; i < NR; i++) riders.push(makeAgent('rider'));
  staffSpec.forEach((s) => staff.push(makeAgent(s.kind, { spec: s })));

  function dress(a) {
    const k = a.kind, i = a.i, lk = a.look = {};
    const staffy = k === 'cashier' || k === 'pickup' || k === 'stocker' || k === 'fresh';
    lk.skin = pick(SKIN); lk.hair = pick(HAIR);
    lk.shirt = staffy ? RED : k === 'rider' ? RED : pick(SHIRT);
    lk.pants = staffy ? '#26262e' : pick(PANTS); lk.shoe = pick(SHOES);
    const r = rnd();
    lk.style = k === 'kid' ? pick(['cap', 'cap', 'long', 'bun', 'curl']) : r < 0.36 ? 'cap' : r < 0.6 ? 'long' : r < 0.74 ? 'bun' : r < 0.84 ? 'curl' : r < 0.92 ? 'bald' : 'cap';
    if (a.kind === 'cashier' || a.kind === 'pickup' || a.kind === 'fresh' || a.kind === 'stocker') lk.style = pick(['cap', 'long', 'bun', 'cap']);
    lk.hat = k === 'rider' || (staffy && (k === 'stocker' || k === 'fresh') );     // boné vermelho
    lk.longSleeve = !staffy && chance(0.3); lk.shorts = (k === 'kid' || (!staffy && chance(0.18)));
    lk.bag = k === 'rider' ? 'rider' : (k === 'shopper' ? pick(['none', 'none', 'shoulder', 'shoulder', 'back']) : 'none');
    lk.bagC = pick(['#2b2b33', '#8a4b2a', '#d9b36a', '#2f6fed', '#c0392b', '#e8e8ee']);
    a.scale = k === 'kid' ? 0.58 + rnd() * 0.08 : 0.94 + rnd() * 0.13; a.build = 0.92 + rnd() * 0.3; a.headS = k === 'kid' ? 1.22 : 1;
    if (k === 'kid') a.build = 0.9;
    setC(M.torso, i, lk.shirt); setC(M.pelvis, i, lk.pants); setC(M.neck, i, lk.skin); setC(M.head, i, lk.skin);
    setC(M.hairCap, i, lk.hat ? RED : lk.hair); setC(M.hairLong, i, lk.hair); setC(M.hairBun, i, lk.hair); setC(M.brim, i, RED_D);
    for (let s = 0; s < 2; s++) {
      setC(M.upper, i * 2 + s, lk.shirt); setC(M.fore, i * 2 + s, lk.longSleeve || k === 'rider' ? lk.shirt : lk.skin); setC(M.hand, i * 2 + s, lk.skin);
      setC(M.thigh, i * 2 + s, lk.shorts ? lk.pants : lk.pants); setC(M.shin, i * 2 + s, lk.shorts ? lk.skin : lk.pants); setC(M.shoe, i * 2 + s, lk.shoe);
    }
    setC(M.bag, i, lk.bag === 'rider' ? RED : lk.bagC);
    setC(M.basket, i, RED); setC(M.held, i, pick(PROD));
    for (let q = 0; q < 6; q++) setC(M.cartItem, i * 6 + q, pick(PROD));
    for (const m of [M.torso, M.pelvis, M.neck, M.head, M.hairCap, M.hairLong, M.hairBun, M.brim, M.upper, M.fore, M.hand, M.thigh, M.shin, M.shoe, M.bag, M.basket, M.held, M.cartItem]) m.instanceColor.needsUpdate = true;
  }
  agents.forEach(dress);

  /* ------------------------------------------------------------------
     5. Caixas (filas) e utilidades de estado
     ------------------------------------------------------------------ */
  const CO = L.checkout;
  const lanes = CO.zs.map((z, n) => ({ n, z, q: [], belt: [], scanT: 0, cashier: null, beepT: 0 }));
  const slotPos = (lane, idx) => ({ x: CO.custX - CO.step * idx, z: lane.z });
  staff.forEach((s) => { if (s.kind === 'cashier') lanes[s.spec.lane].cashier = s; });

  function setCartAttached(a) { a.cart.x = a.x + Math.sin(a.yaw) * 0.85; a.cart.z = a.z + Math.cos(a.yaw) * 0.85; a.cart.yaw = a.yaw; }
  function respawnLook(a) {
    dress(a);
    a.hasCart = a.kind === 'shopper' && chance(0.55); a.basket = a.kind === 'shopper' && !a.hasCart && chance(0.8);
    a.vk = 0.85 + rnd() * 0.35; a.fill = 0; a.fillShown = 0; a.carry = ''; a.park = a.parkT = 0; a.held = 0; a.phone = 0; a.cartSide = chance(0.5) ? 1 : -1; a.popT.fill(1);
  }
  function planTo(a, goalNode, finalPts = []) {
    const ids = route(a.node, goalNode), pts = nodePts(ids); a.path = pts.concat(finalPts); a.pi = 0;
    if (a.path.length > 1 && Math.hypot(a.path[0].x - a.x, a.path[0].z - a.z) < 0.4) a.pi = 1;
  }
  function chooseStop(a) {
    const s = randStop(); if (!s) { a.st = 'idle'; a.t = 0; return; }
    a.stop = s; s.occ = a; a.st = 'walk'; a.goal = 'stop'; planTo(a, s.node, [{ x: s.x, z: s.z }]); a.node = s.node;
  }
  function releaseStop(a) { if (a.stop) { a.stop.occ = null; a.stop = null; } }
  function goCheckout(a) {
    const open = lanes.filter((l) => l.q.length < 5).sort((p, q) => p.q.length - q.q.length);
    if (!open.length) { a.stopsLeft = 1; chooseStop(a); return; }
    const lane = open[0]; a.lane = lane; lane.q.push(a);
    a.st = 'walk'; a.goal = 'queue'; planTo(a, qApp[lane.n]); a.node = qApp[lane.n];
  }
  function spawnShopper(a, instant) {
    respawnLook(a);
    a.active = true; a.zeroed = false; a.node = E0; a.x = -22.8; a.z = L.entry.z + (rnd() - 0.5) * 0.8; a.yaw = Math.PI / 2; a.spd = 1; a.stopsLeft = ri(2, 4); a.lane = null; a.stop = null; a.pick = null;
    a.st = 'walk'; a.goal = 'enter'; a.path = [{ x: -19.4, z: L.entry.z }, { x: -17.0, z: L.entry.z }]; a.pi = 0; a.node = E1;
    setCartAttached(a);
    if (a.hasCart) { /* pega carrinho do corral: já entra com ele */ }
  }
  function spawnRider(a) {
    respawnLook(a); a.hasCart = a.basket = false;
    a.active = true; a.zeroed = false; a.x = -22.8; a.z = L.entry.z + (rnd() - 0.5) * 0.6; a.yaw = Math.PI / 2; a.spd = 1.2; a.node = E1; a.stop = stopPickup; stopPickup.occ = a;
    a.st = 'walk'; a.goal = 'pickup'; a.path = [{ x: -19.4, z: L.entry.z }, { x: -17.0, z: L.entry.z }]; a.pi = 0; planFromNode(a, PK, [{ x: stopPickup.x, z: stopPickup.z }]);
  }
  function planFromNode(a, goalNode, finalPts) { const ids = route(a.node, goalNode); a.path = a.path.slice(a.pi).concat(nodePts(ids.slice(1)), finalPts); a.pi = 0; a.node = goalNode; }
  function despawn(a) {
    a.active = false; a.st = 'away'; a.timer = a.kind === 'rider' ? 18 + rnd() * 30 : 2.5 + rnd() * 9; releaseStop(a);
    if (a.lane) { const q = a.lane.q.indexOf(a); if (q >= 0) a.lane.q.splice(q, 1); a.lane = null; }
  }

  /* ------------------------------------------------------------------
     6. Movimento
     ------------------------------------------------------------------ */
  function steer(a, tx, tz, dt, vmax, final) {
    const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz), diff = angDiff(want, a.yaw);
    a.yaw += clamp(diff, -4.2 * dt, 4.2 * dt);
    let v = vmax * clamp(1.15 - Math.abs(diff) / 1.1, 0, 1);
    if (final) v *= clamp(d / 0.9, 0.22, 1);
    a.spd += (v - a.spd) * clamp(dt * 5, 0, 1);
    a.x += Math.sin(a.yaw) * a.spd * dt; a.z += Math.cos(a.yaw) * a.spd * dt;
    return d;
  }
  function followPath(a, dt, vmax) {
    const wp = a.path[a.pi]; if (!wp) return true;
    const last = a.pi === a.path.length - 1;
    const d = steer(a, wp.x, wp.z, dt, vmax, last);
    if (d < (last ? 0.12 : 0.5)) { a.pi++; a.stuck = 0; if (a.pi >= a.path.length) return true; }
    return false;
  }
  function stand(a, dt, yaw) { // desacelera e gira no lugar
    a.spd += (0 - a.spd) * clamp(dt * 7, 0, 1);
    if (yaw !== undefined) a.yaw += clamp(angDiff(yaw, a.yaw), -3.4 * dt, 3.4 * dt);
    a.x += Math.sin(a.yaw) * a.spd * dt; a.z += Math.cos(a.yaw) * a.spd * dt;
  }
  const speedOf = (a) => (a.kind === 'kid' ? 1.5 : a.hasCart ? 1.0 : 1.2) * (a.vk || 1);

  /* ------------------------------------------------------------------
     7. Poses desejadas
     ------------------------------------------------------------------ */
  const SH = (sx, b) => [sx * 0.2 * b, 1.4, 0];
  function restArms(a, swing) {
    for (let s = 0; s < 2; s++) {
      const sx = s === 0 ? 1 : -1, b = a.build, ang = (s === 0 ? swing : -swing);
      a.armD[s].set(sx * (0.2 * b + 0.045), 1.4 - 0.56 * Math.cos(ang), 0.56 * Math.sin(ang) + 0.01);
    }
  }
  function basketArm(a) { return a.cartSide > 0 ? 1 : 0; }  // braço que carrega a cesta (oposto ao do carrinho)
  function setBasketPose(a, s) { const sx = s === 0 ? 1 : -1; a.armD[s].set(sx * 0.3, 0.78, 0.1); }
  function pushPose(a) { for (let s = 0; s < 2; s++) { const sx = s === 0 ? 1 : -1; a.armD[s].set(sx * 0.22, 0.99, 0.3); } a.dLean = 0.1; }
  function walkPose(a, dt) {
    const amp = clamp(a.spd / 1.3, 0, 1);
    if (a.spd > 0.05) a.gait += dt * (a.spd / 1.4) * TAU;
    a.stride += (0.3 * amp - a.stride) * clamp(dt * 8, 0, 1);
    restArms(a, Math.sin(a.gait) * 0.5 * amp);
    a.dLean = 0.05 * amp; a.dHip = 0.9 + 0.012 * Math.abs(Math.cos(a.gait)) * amp;
    if (a.hasCart && a.park < 0.6) pushPose(a);
    else if (a.basket && a.carry !== 'bag') setBasketPose(a, basketArm(a));
    else if (a.carry === 'bag') setBasketPose(a, 1);
  }
  function idlePose(a, dt, t) {
    a.stride += (0 - a.stride) * clamp(dt * 6, 0, 1);
    restArms(a, Math.sin(t * 0.8 + a.sway) * 0.04);
    a.dLean = 0.02 + Math.sin(t * 0.7 + a.sway) * 0.012; a.dHip = 0.92;
    if (a.hasCart && a.park < 0.6) pushPose(a); else if (a.basket && a.carry !== 'bag') setBasketPose(a, basketArm(a)); else if (a.carry === 'bag') setBasketPose(a, 1);
  }
  const cartLocal = (a, y) => [a.cartSide * 0.78, y, 0.1];

  /* Roteiro de uma parada na prateleira */
  const PICK_STAGES = ['look', 'reach', 'grab', 'bring', 'place', 'rest'];
  function newPick(a, stop) {
    const h = lerp(stop.h0, stop.h1, rnd()), sx = a.hasCart ? a.cartSide : (rnd() < 0.5 ? 1 : -1);
    a.pick = { s: 0, t: 0, h, sx, dur: [0.8 + rnd() * 1.6, 0.8, 0.5, 0.7, 0.85, 0.45], lat: (rnd() - 0.5) * 0.16, doneItem: false };
    if (a.basket && !a.hasCart && sx === (basketArm(a) === 0 ? 1 : -1)) a.pick.sx = -a.pick.sx;
  }
  function pickPose(a, dt, stop) {
    const p = a.pick; p.t += dt; const dur = p.dur[p.s];
    const s = p.sx > 0 ? 0 : 1, o = 1 - s, sx = p.sx;
    const low = clamp((0.95 - p.h) / 0.6, 0, 1), crouch = low * (stop.kind === 'shelf' ? 1 : 0);
    const reachT = [sx * 0.12 + p.lat, p.h, stop.reach];
    const bringT = [sx * 0.1, 1.2, 0.3];
    const placeT = a.hasCart ? cartLocal(a, 1.0) : [(basketArm(a) === 0 ? 1 : -1) * 0.26 * 0.9, 1.0, 0.14];
    a.heldArm = s;
    let u = clamp(p.t / dur, 0, 1), e = smooth(u);
    idlePose(a, dt, performance.now() / 1000);
    const setArm = (i, from, to, k) => a.armD[i].set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
    const rest = [sx * 0.26, 0.82, 0.04];
    a.dHip = 0.92 - 0.3 * crouch * (p.s >= 1 && p.s <= 3 ? 1 : 0.2); a.dLean = 0.06 + 0.5 * crouch * (p.s >= 1 && p.s <= 3 ? 1 : 0.2) + (stop.kind !== 'shelf' ? 0.22 * (p.s >= 1 && p.s <= 3 ? 1 : 0) : 0);
    if (p.s === 0) { a.dHy = Math.sin(performance.now() / 520 + a.sway) * 0.55; a.dHp = clamp((1.55 - p.h) * 0.25, -0.2, 0.5); }
    else if (p.s === 1) { setArm(s, rest, reachT, e); a.dHy = 0; a.dHp = clamp((1.55 - p.h) * 0.28, -0.25, 0.55); }
    else if (p.s === 2) { setArm(s, reachT, [reachT[0], reachT[1] + 0.02, reachT[2] - 0.06], e); a.held = 1; a.dHp = clamp((1.55 - p.h) * 0.28, -0.25, 0.55); }
    else if (p.s === 3) { setArm(s, [reachT[0], reachT[1], reachT[2] - 0.06], bringT, e); a.held = 1; a.dHp = 0.38; a.dHy = 0; if (!a.hasCart && a.basket) setBasketPose(a, basketArm(a)); }
    else if (p.s === 4) {
      setArm(s, bringT, placeT, e); a.held = 1; a.dHp = 0.5; a.dHy = a.cartSide * -0.3 * (a.hasCart ? 1 : 0);
      if (u > 0.62 && !p.doneItem) { p.doneItem = true; a.held = 0; if (a.hasCart && a.fill < 6) { a.popT[a.fill] = 0; } a.fill = Math.min(a.fill + 1, 12); }
      if (p.doneItem) a.held = 0;
    }
    else { setArm(s, placeT, rest, e); a.dHp = 0; }
    if (p.s >= 1 && p.s <= 4) a.held = p.s === 1 ? (u > 0.9 ? 1 : 0) : (p.doneItem ? 0 : 1);
    // cesta pendurada no outro braço
    if (a.basket && !a.hasCart && a.carry !== 'bag') setBasketPose(a, basketArm(a));
    if (u >= 1) { p.s++; p.t = 0; if (p.s >= PICK_STAGES.length) { a.pick = null; return true; } }
    return false;
  }

  /* ------------------------------------------------------------------
     8. Máquina de estados
     ------------------------------------------------------------------ */
  const player = { x: 0, z: 9 };
  let T = 0;
  function nearPlayerLook(a, dt) {
    a.lookT -= dt; if (a.lookT <= 0) { a.lookT = 2 + rnd() * 5; a.lookAt = chance(0.5); }
    const dx = player.x - a.x, dz = player.z - a.z, d = Math.hypot(dx, dz);
    if (a.lookAt && d < 6 && d > 0.5) { const rel = angDiff(Math.atan2(dx, dz), a.yaw); if (Math.abs(rel) < 1.9) { a.dHy = clamp(rel, -0.9, 0.9); a.dHp = 0.02; return; } }
  }
  function stepShopper(a, dt) {
    const sp = speedOf(a);
    switch (a.st) {
      case 'walk': {
        a.parkT = 0; a.park += (0 - a.park) * clamp(dt * 7, 0, 1); if (a.park < 0.02) a.park = 0;
        let arrived = false;
        if (a.park < 0.35) arrived = followPath(a, dt, sp); else stand(a, dt);
        walkPose(a, dt); a.dHy = 0; a.dHp = 0; nearPlayerLook(a, dt);
        if (arrived) {
          if (a.goal === 'stop') { a.st = 'stop'; a.sub = 'arrive'; a.t = 0; }
          else if (a.goal === 'queue') { a.st = 'queue'; a.t = 0; }
          else if (a.goal === 'enter') { chooseStop(a); }
          else if (a.goal === 'chat') { a.st = 'chat'; a.t = 0; a.sub = 'wait'; }
          else if (a.goal === 'exit') { despawn(a); }
          else if (a.goal === 'pickup') { a.st = 'special'; a.sub = 'wait'; a.t = 0; }
          else if (a.goal === 'leave') { despawn(a); }
        }
        break;
      }
      case 'stop': {
        const s = a.stop; a.t += dt;
        if (a.sub === 'arrive') {
          stand(a, dt, s.yaw); idlePose(a, dt, T); a.dHy = 0; a.dHp = 0;
          if (a.hasCart) a.parkT = 1;
          if (a.t > 0.5 && Math.abs(angDiff(s.yaw, a.yaw)) < 0.1 && (!a.hasCart || a.park > 0.9)) {
            const r = rnd();
            if (r < 0.16) { a.sub = 'phone'; a.t = 0; a.dur = 4 + rnd() * 3.5; }
            else if (r < 0.28) { a.sub = 'think'; a.t = 0; a.dur = 2.4 + rnd() * 1.5; a.after = 'pick'; }
            else { a.sub = 'pick'; a.picks = chance(0.35) ? 2 : 1; newPick(a, s); }
          }
        } else if (a.sub === 'pick') {
          stand(a, dt, s.yaw);
          if (pickPose(a, dt, s)) { a.picks--; if (a.picks > 0) newPick(a, s); else { a.sub = 'leave'; a.t = 0; } }
        } else if (a.sub === 'phone') {
          stand(a, dt, s.yaw); idlePose(a, dt, T); const sx = -1;
          a.armD[1].set(-0.1, 1.32, 0.3); a.armD[0].set(0.1, 1.2, 0.28); a.phone = 1; a.dHp = 0.5; a.dHy = Math.sin(T * 0.7 + a.sway) * 0.15;
          if (a.t > a.dur) { a.phone = 0; a.sub = chance(0.6) ? 'pick' : 'leave'; a.t = 0; if (a.sub === 'pick') { a.picks = 1; newPick(a, s); } }
        } else if (a.sub === 'think') {
          stand(a, dt, s.yaw); idlePose(a, dt, T); a.armD[1].set(-0.04, 1.5, 0.14); a.armD[0].set(0.14, 1.12, 0.22); a.dHp = 0.15; a.dHy = Math.sin(T * 0.8 + a.sway) * 0.3; a.dLean = 0.0;
          if (a.t > a.dur) { a.sub = 'pick'; a.picks = 1; newPick(a, s); a.t = 0; }
        } else if (a.sub === 'leave') {
          stand(a, dt, s.yaw); idlePose(a, dt, T); a.dHp = 0; a.parkT = 0;
          if (a.t > 0.4 && a.park < 0.12) {
            releaseStop(a); a.stopsLeft--;
            if (a.stopsLeft > 0) chooseStop(a); else goCheckout(a);
          }
        }
        if (a.sub !== 'phone') a.phone = 0;
        if (a.sub === 'arrive' || a.sub === 'think' || a.sub === 'phone' || a.sub === 'leave') nearPlayerLook(a, dt);
        break;
      }
      case 'chat': {
        const b = a.buddy, pr = a.pair; a.t += dt;
        const face = pr.faceYaw[a.pairIdx];
        stand(a, dt, face); idlePose(a, dt, T);
        if (a.hasCart) a.parkT = 1;
        if (a.sub === 'wait') { if (b.st === 'chat' && Math.abs(angDiff(face, a.yaw)) < 0.2 && b.sub !== 'walk') { if (!pr.t0) pr.t0 = T; } if (pr.t0) { a.sub = 'talk'; } }
        if (a.sub === 'talk') {
          const tt = T - pr.t0, speaker = Math.floor(tt / 3.3) % 2 === a.pairIdx;
          const g = Math.sin(tt * 4.2 + a.pairIdx);
          if (speaker) { a.armD[0].set(0.2, 1.22 + g * 0.1, 0.34); a.armD[1].set(-0.2, 1.18 - g * 0.08, 0.3); a.dHy = Math.sin(tt * 2) * 0.12; a.dHp = 0.03 + g * 0.05; }
          else { a.dHp = 0.12 + Math.max(0, Math.sin(tt * 2.6)) * 0.12; a.dHy = 0; if (chance(0.0)) a.phone = 0; }
          if (tt > pr.dur) { a.parkT = 0; a.sub = 'done'; }
        }
        if (a.sub === 'done') { if (a.park < 0.15 && b.sub !== 'talk') { a.pair = null; a.buddy = null; a.stopsLeft = ri(1, 3); chooseStop(a); } }
        break;
      }
      case 'queue': {
        const lane = a.lane, idx = lane.q.indexOf(a), sp2 = slotPos(lane, idx);
        a.park += (0 - a.park) * clamp(dt * 7, 0, 1);
        const d = Math.hypot(sp2.x - a.x, sp2.z - a.z);
        if (d > 0.1) { steer(a, sp2.x, sp2.z, dt, 1.0, true); walkPose(a, dt); }
        else { stand(a, dt, Math.PI / 2); idlePose(a, dt, T); a.t += dt; a.dHy = Math.sin(T * 0.4 + a.sway) * 0.3; if (a.chatPhone === undefined) a.chatPhone = chance(0.4); if (a.chatPhone && idx > 0) { a.armD[1].set(-0.1, 1.3, 0.3); a.armD[0].set(0.1, 1.2, 0.28); a.phone = 1; a.dHp = 0.5; } else a.phone = 0; }
        if (a.hasCart) { a.cart.x = a.x + Math.sin(a.yaw) * 0.85; a.cart.z = a.z + Math.cos(a.yaw) * 0.85; a.cart.yaw = a.yaw; }
        if (idx === 0 && d < 0.15 && !lane.paying && Math.abs(angDiff(Math.PI / 2, a.yaw)) < 0.15) { lane.paying = a; a.st = 'pay'; a.t = 0; a.sub = 'unload'; a.cyc = 0; a.nItems = clamp(a.fill || ri(2, 4), 2, 5); a.phone = 0; a.chatPhone = undefined; }
        break;
      }
      case 'pay': {
        const lane = a.lane; a.t += dt; stand(a, dt, Math.PI / 2); idlePose(a, dt, T);
        if (a.hasCart) { a.cart.x = a.x + Math.sin(a.yaw) * 0.85; a.cart.z = a.z + Math.cos(a.yaw) * 0.85; a.cart.yaw = a.yaw; }
        const src = a.hasCart ? [0.0, 0.98, 0.62] : [-0.28, 0.82, 0.14], belt = [0.12, 0.94, 1.15];
        if (a.sub === 'unload') {
          const CY = 1.25, p = (a.t - a.cyc * CY) / CY; a.dLean = 0.3; a.dLean = 0.28;
          if (p >= 1) { a.cyc++; a.t = a.cyc * CY; }
          if (a.cyc >= a.nItems) { a.sub = 'scan'; a.t = 0; }
          else {
            const e = 0.5 - 0.5 * Math.cos(clamp(p, 0, 1) * TAU), s = a.hasCart ? 0 : 0;
            const arm = a.cyc % 2; a.heldArm = arm; const sx = arm === 0 ? 1 : -1;
            a.armD[arm].set(lerp(src[0] + sx * 0.0, belt[0] + sx * 0.12, e), lerp(src[1], belt[1], e), lerp(src[2], belt[2], e));
            a.held = p > 0.1 && p < 0.52 ? 1 : 0; a.dHp = 0.3; a.dHy = lerp(0, -0.2, e);
            if (p > 0.5 && !a._dropped) { a._dropped = true; if (lane.belt.length < 8) lane.belt.push({ t: 0, c: pick(PROD) }); if (a.fill > 0) a.fill--; }
            if (p < 0.5) a._dropped = false;
          }
        } else if (a.sub === 'scan') {
          a.dHp = 0.2; a.dHy = 0;
          if (lane.belt.length === 0 && a.t > 1.3) { a.sub = 'tap'; a.t = 0; }
        } else if (a.sub === 'tap') {
          const e = smooth(a.t / 0.7), back = smooth((a.t - 1.9) / 0.6);
          const tgt = [0.62, 1.04, 0.66]; a.armD[0].set(lerp(0.26, tgt[0], e - back), lerp(0.85, tgt[1], e - back), lerp(0.1, tgt[2], e - back)); a.armD[1].set(-0.25, 0.85, 0.08);
          a.phone = e > 0.4 && back < 0.5 ? 1 : 0; a.heldArm = 0; a.dLean = 0.2 * e; a.dHp = 0.3;
          if (a.t > 0.9 && !a._paid) { a._paid = true; lane.scanT = 0; onScan && onScan(CO.custX + 0.7, lane.z, true); }
          if (a.t > 2.6) { a._paid = false; a.phone = 0; finishPay(a); }
        }
        break;
      }
      case 'exit': { // depois de pagar: sai empurrando o carrinho
        a.park = 0; const arrived = followPath(a, dt, sp); walkPose(a, dt); a.dHy = 0; a.dHp = 0;
        if (arrived) despawn(a);
        break;
      }
      case 'special': { // entregador na retirada
        a.t += dt; stand(a, dt, 0); idlePose(a, dt, T);
        if (a.sub === 'wait') { if (a.t > 2.2) { a.sub = 'take'; a.t = 0; } }
        else if (a.sub === 'take') {
          const e = smooth(a.t / 0.9), back = smooth((a.t - 1.5) / 0.9); a.armD[0].set(0.28, 1.08, 0.58 * (e - back) + 0.1); a.dLean = 0.15 * e; a.dHp = 0.3;
          if (a.t > 1.2) a.carry = 'bag';
          if (a.t > 2.6) { a.sub = 'go'; a.t = 0; releaseStop(a); a.st = 'walk'; a.goal = 'leave'; a.node = PK; a.path = []; a.pi = 0; planFromNode(a, E1, [{ x: -19.4, z: L.entry.z }, { x: -23.6, z: L.entry.z }]); }
        }
        break;
      }
    }
    if (a.kind === 'shopper' && !a.pairRest) { /* nada */ }
  }
  function finishPay(a) {
    const lane = a.lane; lane.q.shift(); lane.paying = null; a.lane = null; a.fill = 0; a._dropped = false;
    if (!a.hasCart) { a.carry = 'bag'; }
    const zg = lane.z - 1.25;
    a.st = 'exit'; a.path = [{ x: CO.custX, z: zg }, { x: CO.exitX, z: zg }, { x: CO.exitX, z: CO.exitZ }, { x: 23.4, z: CO.exitZ }]; a.pi = 0; a.goal = 'exit'; a.parkT = 0; a.park = 0;
  }

  /* Crianças: acompanham o responsável */
  function stepKid(a, dt, T) {
    const p = a.leader;
    if (!p.active) { if (a.active) { a.active = false; } return; }
    if (!a.active) { a.active = true; a.zeroed = false; respawnLook(a); a.x = p.x - 0.7; a.z = p.z - 0.2; a.hasCart = a.basket = false; a.spd = 0; }
    const off = p.st === 'walk' || p.st === 'exit' ? [0.75, -0.55] : [-p.cartSide * 0.9 + 0.2, -0.8];
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    const tx = p.x + off[0] * c + off[1] * s, tz = p.z - off[0] * s + off[1] * c;
    const d = Math.hypot(tx - a.x, tz - a.z);
    if (d > 0.18) { steer(a, tx, tz, dt, clamp(0.6 + d * 1.4, 0.6, 2.4), true); walkPose(a, dt); a.dHy = 0; }
    else { stand(a, dt, p.yaw + 0.6); idlePose(a, dt, T); a.dHy = Math.sin(T * 0.6 + a.sway) * 0.4; a.dHip = 0.92 + Math.abs(Math.sin(T * 3 + a.sway)) * (p.st === 'stop' ? 0.012 : 0); a.dHp = 0.1; }
    a.st = 'kid';
  }

  /* Funcionários */
  function stepStaff(a, dt, T) {
    const sp = a.spec;
    if (a.kind === 'cashier') {
      const lane = lanes[sp.lane]; a.x = CO.cashierX; a.z = lane.z; a.yaw = -Math.PI / 2; a.spd = 0;
      idlePose(a, dt, T);
      const busy = lane.belt.length > 0 || (lane.paying && lane.paying.sub !== 'tap');
      if (lane.belt.length) {
        lane.scanT += dt; const ph = lane.scanT / 1.25, e = 0.5 - 0.5 * Math.cos((ph % 1) * TAU);
        a.armD[0].set(lerp(0.15, 0.12, e), lerp(1.0, 1.0, e), lerp(0.95, 0.5, e)); a.armD[1].set(-0.25, 0.9, 0.3);
        a.held = (ph % 1) < 0.55 ? 1 : 0; a.heldArm = 0; a.dLean = 0.3; a.dHp = 0.35; a.dHy = Math.sin(T * 1.2) * 0.1;
        if (Math.floor(ph) !== a._lastBeep) { a._lastBeep = Math.floor(ph); onScan && onScan(CO.belt[1] + 0.3, lane.z, false); }
      } else {
        a.held = 0; a.dHp = 0.05; a.dHy = lane.paying ? 0.1 : Math.sin(T * 0.5 + a.sway) * 0.5; a.dLean = 0.04;
        a.armD[0].set(0.22, 0.98, 0.3); a.armD[1].set(-0.22, 0.98, 0.3);
      }
      // anda a esteira
      for (let i = lane.belt.length - 1; i >= 0; i--) { const b = lane.belt[i]; b.t += dt * 0.28; if (b.t >= 1) lane.belt.splice(i, 1); }
      return;
    }
    if (a.kind === 'pickup') {
      a.x = -13.8; a.z = 11.38; a.yaw = Math.PI; a.spd = 0; idlePose(a, dt, T);
      const r = riders.find((q) => q.active && q.st === 'special' && q.sub !== 'go');
      if (r) { const e = 0.5 - 0.5 * Math.cos(clamp((r.t - 0.4) / 2.0, 0, 1) * TAU); a.armD[1].set(-0.26, 1.06, 0.2 + 0.5 * e); a.armD[0].set(0.22, 0.98, 0.3); a.dLean = 0.2 * e; a.dHp = 0.2; a.dHy = Math.sin(T) * 0.1; a.held = e > 0.3 ? 1 : 0; a.heldArm = 1; }
      else { a.armD[0].set(0.18, 1.0, 0.34); a.armD[1].set(-0.12, 1.18, 0.3); a.phone = 1; a.dHp = 0.5; a.dHy = Math.sin(T * 0.4) * 0.2; a.dLean = 0.05; }
      if (r) a.phone = 0;
      return;
    }
    if (a.kind === 'fresh') {
      const st = sp.st; a.x = st.x + Math.sin(a.i) * 0.9; a.z = st.z - st.d / 2 - 0.85; a.yaw = 0; a.spd = 0; idlePose(a, dt, T);
      const ph = (T * 0.35 + a.i) % 1, e = 0.5 - 0.5 * Math.cos(ph * TAU * 2);
      a.armD[0].set(0.2 + e * 0.1, 0.98, 0.52 + 0.28 * e); a.armD[1].set(-0.22, 1.0 - e * 0.05, 0.4 + 0.3 * (1 - e)); a.dLean = 0.2; a.dHp = 0.4; a.dHy = Math.sin(T * 0.7 + a.i) * 0.5; a.held = ph < 0.3 ? 1 : 0; a.heldArm = 0; a.dHip = 0.92;
      return;
    }
    if (a.kind === 'stocker') {
      a.t += dt;
      switch (a.st) {
        case 'walk': {
          const arrived = followPath(a, dt, 1.15); walkPose(a, dt); a.dHy = 0;
          if (a.carry === 'carton') { a.held = 2; a.heldArm = 0; a.armD[0].set(0.24, 1.0, 0.4); a.armD[1].set(-0.24, 1.0, 0.4); a.dLean = -0.05; }
          if (arrived) { if (a.goal === 'stop') { a.st = 'stop'; a.sub = 'arrive'; a.t = 0; } else { a.st = 'load'; a.t = 0; } }
          break;
        }
        case 'stop': {
          const s = a.stop; stand(a, dt, s.yaw); idlePose(a, dt, T);
          if (a.sub === 'arrive') { a.held = 2; a.armD[0].set(0.24, 1.0, 0.4); a.armD[1].set(-0.24, 1.0, 0.4); if (a.t > 0.8) { a.sub = 'work'; a.t = 0; a.work = ri(5, 8); } }
          else {
            a.held = 0; a.carry = ''; a.dHip = 0.62; a.dLean = 0.55; a.dHp = 0.3;
            const ph = (a.t * 0.8) % 1, e = 0.5 - 0.5 * Math.cos(ph * TAU), h = 0.55 + 0.4 * (Math.floor(a.t * 0.8) % 3) / 2;
            a.armD[0].set(0.2, lerp(0.7, h, e), lerp(0.25, 0.62, e)); a.armD[1].set(-0.2, lerp(0.7, h + 0.1, 1 - e), lerp(0.25, 0.6, 1 - e));
            a.dHy = Math.sin(a.t * 0.9) * 0.4; a.held = (ph < 0.5) ? 1 : 0; a.heldArm = 0;
            if (a.t > a.work * 1.25) { releaseStop(a); a.st = 'walk'; a.goal = 'depot'; a.node = a.stop ? a.stop.node : a.node; planTo(a, DEP, [{ x: L.depot.x, z: L.depot.z }]); a.node = DEP; }
          }
          break;
        }
        case 'load': {
          stand(a, dt, -Math.PI / 2); idlePose(a, dt, T);
          const e = smooth(a.t / 1.2); a.armD[0].set(0.24, lerp(0.8, 1.0, e), lerp(0.55, 0.4, e)); a.armD[1].set(-0.24, lerp(0.8, 1.0, e), lerp(0.55, 0.4, e)); a.dLean = 0.3 * (1 - e); a.held = e > 0.5 ? 2 : 0;
          if (a.t > 1.8) { a.carry = 'carton'; const s = randStop(); if (s) { a.stop = s; s.occ = a; a.st = 'walk'; a.goal = 'stop'; a.node = DEP; planTo(a, s.node, [{ x: s.x, z: s.z }]); a.node = s.node; } else { a.t = 0; } }
          break;
        }
      }
    }
  }

  /* ------------------------------------------------------------------
     9. Pares, grupos e distribuição inicial
     ------------------------------------------------------------------ */
  function startShopperAtStop(a, stop, stage) {
    respawnLook(a); a.active = true; a.zeroed = false; a.stop = stop; stop.occ = a; a.node = stop.node; a.x = stop.x; a.z = stop.z; a.yaw = stop.yaw; a.stopsLeft = ri(1, 3); a.spd = 0; a.lane = null;
    a.st = 'stop'; a.sub = 'arrive'; a.t = 0; a.fill = a.hasCart ? ri(1, 5) : 0; a.popT.fill(1);
    if (a.hasCart) { a.park = 1; a.parkT = 1; }
    a.t = 0.5 + rnd() * 3; a.sub = 'arrive';
  }
  function startWalking(a) {
    respawnLook(a); a.active = true; a.zeroed = false; const nid = Math.floor(rnd() * nodes.length); a.node = nid; a.x = nodes[nid].x; a.z = nodes[nid].z; a.yaw = rnd() * TAU; a.stopsLeft = ri(1, 3); a.spd = 1; a.lane = null; a.fill = a.hasCart ? ri(0, 4) : 0; a.popT.fill(1);
    const s = randStop(); if (s) { a.stop = s; s.occ = a; a.st = 'walk'; a.goal = 'stop'; planTo(a, s.node, [{ x: s.x, z: s.z }]); a.node = s.node; }
    setCartAttached(a);
  }
  function startQueue(a, lane, paying) {
    respawnLook(a); a.hasCart = chance(0.6); a.basket = !a.hasCart; a.active = true; a.zeroed = false; a.lane = lane; lane.q.push(a);
    const idx = lane.q.length - 1, sp = slotPos(lane, idx); a.x = sp.x; a.z = sp.z; a.yaw = Math.PI / 2; a.spd = 0; a.st = 'queue'; a.fill = a.hasCart ? ri(3, 7) : 0; a.popT.fill(1); a.park = 0; setCartAttached(a); a.node = qApp[lane.n];
    if (paying) { a.st = 'queue'; }
  }
  function initial() {
    const free0 = shoppers.slice();
    const take = () => free0.shift();
    // pares conversando
    const chatSpots = [[2, 3], [4, 5], [1, 6]];
    for (let n = 0; n < 3; n++) {
      const A = take(), B = take(); A.pair = B.pair = { t0: 0, dur: 14 + rnd() * 10, faceYaw: [0, Math.PI] }; A.pairIdx = 0; B.pairIdx = 1; A.buddy = B; B.buddy = A;
      const [j, k] = chatSpots[n], x = lanesX[j] + (n % 2 ? 1.5 : -1.5), z = LZ[k] + 0.2;
      [[A, 0, z], [B, 1, z + 1.25]].forEach(([q, ix, zz]) => {
        respawnLook(q); q.active = true; q.zeroed = false; q.x = x + (ix ? 0.3 : -0.1); q.z = zz + (ix ? 2 : -2); q.yaw = ix ? Math.PI : 0; q.node = laneN[j][k]; q.spd = 0.9; q.fill = q.hasCart ? ri(0, 3) : 0; q.popT.fill(1);
        q.st = 'walk'; q.goal = 'chat'; q.path = [{ x, z: zz }]; q.pi = 0; q.sub = 'walk'; setCartAttached(q);
      });
    }
    // alguns já parados na prateleira, outros andando e três filas
    for (let n = 0; n < 9; n++) { const a = take(), s = randStop(); if (s) startShopperAtStop(a, s); else startWalking(a); }
    lanes.forEach((l, n) => { for (let q = 0; q < [3, 2, 1][n]; q++) { const a = take(); startQueue(a, l); } });
    while (free0.length) { const a = take(); if (free0.length % 2) startWalking(a); else a.timer = 1 + rnd() * 8; }
    // quem está na frente da fila já começa a descarregar
    lanes.forEach((l) => { const a = l.q[0]; if (a) { a.st = 'queue'; } });
    // crianças com responsáveis
    const parents = shoppers.filter((s) => s.active && !s.buddy && s.st !== 'queue');
    kids.forEach((k, i) => { k.leader = parents[i % parents.length]; k.active = false; });
    // entregadores
    riders.forEach((r, i) => { r.timer = 3 + i * 9; });
    // funcionários
    staff.forEach((s) => {
      s.active = true; s.zeroed = false; respawnLook(s); s.hasCart = s.basket = false; s.fixed = s.kind !== 'stocker';
      if (s.kind === 'stocker') {
        const st = randStop(); if (st) { s.stop = st; st.occ = s; s.node = st.node; s.x = st.x; s.z = st.z; s.yaw = st.yaw; s.st = 'stop'; s.sub = 'work'; s.t = rnd() * 4; s.work = 7; s.carry = ''; }
      }
    });
    // o segundo repositor parte do depósito
    const s2 = staff.filter((s) => s.kind === 'stocker')[1]; if (s2) { releaseStop(s2); s2.x = L.depot.x; s2.z = L.depot.z; s2.node = DEP; s2.st = 'load'; s2.t = 0; s2.sub = ''; }
    kids.forEach((k) => { const p = k.leader; if (p) { k.x = p.x - 0.7; k.z = p.z - 0.4; k.yaw = p.yaw; k.active = true; k.zeroed = false; respawnLook(k); k.hasCart = k.basket = false; } });
    // coloca os que começam no caixa em frente a fila e os primeiros pagando
    lanes.forEach((l) => { const a = l.q[0]; if (a) { a.st = 'queue'; a.t = 0; } });
  }
  initial();

  /* ------------------------------------------------------------------
     10. Atualização por quadro: lógica, separação, colisão e desenho
     ------------------------------------------------------------------ */
  function resolve(a) {
    for (const b of colliders) {
      const cx = clamp(a.x, b.x0, b.x1), cz = clamp(a.z, b.z0, b.z1), dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz, r = 0.26;
      if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2); a.x = cx + dx / d * r; a.z = cz + dz / d * r; }
    }
  }
  const spawnTimers = [];
  function update(dt, now, px, pz) {
    dt = Math.min(dt, 0.05); T += dt; player.x = px; player.z = pz;
    // lógica
    for (const a of agents) {
      if (!a.active) {
        if (a.kind === 'kid') { stepKid(a, dt, T); continue; }
        if (a.kind === 'shopper' || a.kind === 'rider') { a.timer -= dt; if (a.timer <= 0 && a.st === 'away') { if (a.kind === 'rider') spawnRider(a); else spawnShopper(a); } }
        continue;
      }
      a.held = 0; a.phone = 0;
      if (a.kind === 'shopper') stepShopper(a, dt);
      else if (a.kind === 'rider') stepShopper(a, dt);
      else if (a.kind === 'kid') stepKid(a, dt, T);
      else stepStaff(a, dt, T);
    }
    // separação entre pessoas e do jogador
    const act = agents.filter((a) => a.active);
    for (let i = 0; i < act.length; i++) {
      const a = act[i];
      const pdx = a.x - px, pdz = a.z - pz, pd = Math.hypot(pdx, pdz);
      if (pd < 0.95 && pd > 1e-4 && !a.fixed) { const k = (0.95 - pd); a.x += pdx / pd * k * Math.min(1, dt * 9); a.z += pdz / pd * k * Math.min(1, dt * 9); }
      for (let j = i + 1; j < act.length; j++) {
        const b = act[j]; if ((a.leader === b || b.leader === a) || (a.leader && a.leader === b.leader)) continue;
        if (a.fixed && b.fixed) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, rr = 0.62;
        if (d2 < rr * rr && d2 > 1e-6) {
          if ((a.st === 'chat' && a.buddy === b)) continue;
          const d = Math.sqrt(d2), push = (rr - d) * 0.5 * Math.min(1, dt * 8);
          const wa = a.fixed ? 0 : (a.spd > 0.3 ? 1 : 0.35), wb = b.fixed ? 0 : (b.spd > 0.3 ? 1 : 0.35), sw = wa + wb || 1;
          a.x -= dx / d * push * 2 * wa / sw; a.z -= dz / d * push * 2 * wa / sw; b.x += dx / d * push * 2 * wb / sw; b.z += dz / d * push * 2 * wb / sw;
        }
      }
      if (!a.fixed) resolve(a);
      // detecção de travamento
      if (a.st === 'walk') { a._px = a._px === undefined ? a.x : a._px; a._pz = a._pz === undefined ? a.z : a._pz; a.stuck += dt; if (Math.hypot(a.x - a._px, a.z - a._pz) > 0.35) { a.stuck = 0; a._px = a.x; a._pz = a.z; } else if (a.stuck > 4) { a.stuck = 0; a.pi = Math.min(a.pi + 1, a.path.length - 1); a._px = a.x; a._pz = a.z; } }
    }
    // chat: carrinhos acompanham
    draw(dt);
  }

  /* ---- desenho ---- */
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _d = new THREE.Vector3(), _pole = new THREE.Vector3(), _k = new THREE.Vector3(), _up = new THREE.Vector3();
  function ik(S, Tg, L1, L2, pole, outE, outT) {
    _d.subVectors(Tg, S); let len = _d.length(); const lmax = L1 + L2 - 0.004, lmin = Math.abs(L1 - L2) + 0.03;
    len = clamp(len, lmin, lmax); _d.normalize();
    const x = (len * len + L1 * L1 - L2 * L2) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    _pole.copy(pole); _pole.addScaledVector(_d, -_pole.dot(_d)); if (_pole.lengthSq() < 1e-6) _pole.set(0, 0, -1); _pole.normalize();
    outE.copy(S).addScaledVector(_d, x).addScaledVector(_pole, h); outT.copy(S).addScaledVector(_d, len);
  }
  // pontos locais -> mundo
  const P = { hip: [V3(), V3()], knee: [V3(), V3()], ank: [V3(), V3()], sh: [V3(), V3()], el: [V3(), V3()], wr: [V3(), V3()], pel: V3(), neck: V3(), head: V3(), foot: [V3(), V3()], tgt: V3(), tmp: V3() };
  const poleA = [V3(), V3()], poleL = new THREE.Vector3(0, 0, 1);
  poleA[0].set(0.5, -0.4, -0.8); poleA[1].set(-0.5, -0.4, -0.8);
  function W(a, v, out) { out.set(a.x + (v.x * a.c + v.z * a.sn) * a.scale, v.y * a.scale, a.z + (-v.x * a.sn + v.z * a.c) * a.scale); return out; }
  function WV(a, x, y, z, out) { out.set(a.x + (x * a.c + z * a.sn) * a.scale, y * a.scale, a.z + (-x * a.sn + z * a.c) * a.scale); return out; }
  function putSeg(mesh, idx, A, B, rx, rz) {
    const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, len = Math.hypot(dx, dy, dz) || 1e-4;
    _k.set(dx / len, dy / len, dz / len); _q.setFromUnitVectors(UP, _k);
    _m.compose(_p.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), _q, _s.set(rx * 2, (len + rx + rz) / 2, rz * 2)); mesh.setMatrixAt(idx, _m);
  }
  const headLocal = {
    head: new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), new THREE.Quaternion(), new THREE.Vector3(0.2, 0.235, 0.22)),
    cap: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.012, -0.012), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.38), new THREE.Vector3(0.222, 0.255, 0.238)),
    curl: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.02, -0.01), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.3), new THREE.Vector3(0.3, 0.3, 0.3)),
    long: new THREE.Matrix4().compose(new THREE.Vector3(0, -0.11, -0.075), new THREE.Quaternion(), new THREE.Vector3(0.215, 0.17, 0.15)),
    bun: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.125, -0.1), new THREE.Quaternion(), new THREE.Vector3(0.1, 0.1, 0.1)),
    brim: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.055, 0.118), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.18), new THREE.Vector3(0.2, 0.014, 0.1)),
    eyeL: new THREE.Matrix4().compose(new THREE.Vector3(0.04, 0.012, 0.098), new THREE.Quaternion(), new THREE.Vector3(0.026, 0.03, 0.02)),
    eyeR: new THREE.Matrix4().compose(new THREE.Vector3(-0.04, 0.012, 0.098), new THREE.Quaternion(), new THREE.Vector3(0.026, 0.03, 0.02)),
  };
  const _hm = new THREE.Matrix4(), _pm = new THREE.Matrix4(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3(), handW = [new THREE.Vector3(), new THREE.Vector3()];
  const headPart = (mesh, idx, key, show = true) => { if (!show) { mesh.setMatrixAt(idx, Z0); return; } _pm.multiplyMatrices(_hm, headLocal[key]); mesh.setMatrixAt(idx, _pm); };
  const _bq = new THREE.Quaternion();

  function drawAgent(a, dt) {
    const i = a.i, b = a.build, s = a.scale, k = 1 - Math.exp(-dt * 13);
    a.c = Math.cos(a.yaw); a.sn = Math.sin(a.yaw);
    for (let q = 0; q < 2; q++) a.armP[q].lerp(a.armD[q], k);
    a.lean += (a.dLean - a.lean) * k; a.hip += (a.dHip - a.hip) * k; a.hy += (a.dHy - a.hy) * clamp(dt * 9, 0, 1); a.hp += (a.dHp - a.hp) * clamp(dt * 9, 0, 1);
    a.phoneA = (a.phoneA || 0) + (a.phone - (a.phoneA || 0)) * clamp(dt * 12, 0, 1);
    // carrinho acompanha
    if (a.hasCart) {
      a.park += (a.parkT - a.park) * clamp(dt * 3.2, 0, 1);
      if (a.st === 'chat' || a.st === 'stop' || a.park > 0.01 && a.st !== 'queue' && a.st !== 'pay') {
        const e = smooth(a.park);
        const att = { x: a.x + Math.sin(a.yaw) * 0.85, z: a.z + Math.cos(a.yaw) * 0.85, yaw: a.yaw };
        const side = a.cartSide, cx = a.x + (side * 0.95 * a.c), cz = a.z + (-side * 0.95 * a.sn), cy = a.yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (side > 0 ? 0 : Math.PI);
        // eixo longo do carrinho paralelo à prateleira
        const parkYaw = a.yaw + Math.PI / 2;
        a.cart.x = lerp(att.x, cx, e); a.cart.z = lerp(att.z, cz, e); a.cart.yaw = att.yaw + angDiff(parkYaw, att.yaw) * e;
      } else if (a.st === 'walk' || a.st === 'exit') { a.cart.x = a.x + Math.sin(a.yaw) * 0.85; a.cart.z = a.z + Math.cos(a.yaw) * 0.85; a.cart.yaw = a.yaw; }
    }
    // pelve, tronco, cabeça
    const hipY = a.hip, lean = a.lean, cl = Math.cos(lean), sl = Math.sin(lean);
    const hipZ = hipY < 0.8 ? -0.1 * (0.92 - hipY) / 0.3 : 0;
    P.pel.set(0, hipY, hipZ);
    const NK_ = 0.52, SHK = 0.47;
    P.neck.set(0, hipY + cl * NK_, hipZ + sl * NK_);
    const hl = lean + a.hp, hcx = Math.sin(hl) * 0.15, hcy = Math.cos(hl) * 0.15;
    P.head.set(0, P.neck.y + hcy, P.neck.z + hcx);
    _e.set(0, a.yaw, 0, 'YXZ'); _bq.setFromEuler(_e);
    // tronco
    W(a, _k.set(0, hipY + cl * 0.02, hipZ + sl * 0.02), _d); W(a, P.neck, _up);
    _e.set(lean, a.yaw, 0, 'YXZ'); _q3.setFromEuler(_e);
    {
      const A = _d, B = _up, len = A.distanceTo(B), rx = 0.165 * b * s, rz = 0.105 * b * s;
      _m.compose(_p.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), _q3, _s.set(rx * 2, (len + rx + rz) / 2, rz * 2)); M.torso.setMatrixAt(i, _m);
    }
    _m.compose(W(a, _k.set(0, hipY - 0.02, hipZ), _p), _bq, _s.set(0.36 * b * s, 0.26 * s, 0.25 * b * s)); M.pelvis.setMatrixAt(i, _m);
    // cabeça e partes
    W(a, P.head, _p); _e.set(lean + a.hp, a.yaw + a.hy, 0, 'YXZ'); _q.setFromEuler(_e);
    _hm.compose(_p, _q, _s.set(s * a.headS, s * a.headS, s * a.headS));
    headPart(M.head, i, 'head'); headPart(M.eye, i * 2, 'eyeL'); headPart(M.eye, i * 2 + 1, 'eyeR');
    const st = a.look.style, hat = a.look.hat;
    headPart(M.hairCap, i, st === 'curl' && !hat ? 'curl' : 'cap', hat || st !== 'bald');
    headPart(M.hairLong, i, 'long', st === 'long' && !hat); headPart(M.hairBun, i, 'bun', st === 'bun' && !hat); headPart(M.brim, i, 'brim', !!hat);
    W(a, P.neck, T1); W(a, _k.set(0, P.neck.y + 0.07 * cl, P.neck.z + 0.07 * sl), T2); putSeg(M.neck, i, T1, T2, 0.045 * s, 0.045 * s);
    // pernas (IK com pés no chão)
    const amp = a.stride, crouch = clamp((0.92 - hipY) / 0.3, 0, 1);
    for (let sd = 0; sd < 2; sd++) {
      const sx = sd === 0 ? 1 : -1, ph = a.gait + (sd ? Math.PI : 0);
      const fz = amp * Math.cos(ph) + (sd ? -1 : 1) * a.idleStagger * (1 - amp / 0.3 > 0 ? 1 : 0) * 0.5, lift = 0.085 * (amp / 0.3) * Math.max(0, -Math.sin(ph));
      P.foot[sd].set(sx * 0.1 * b, 0.07 + lift, fz + crouch * 0.08);
      P.hip[sd].set(sx * 0.095 * b, hipY - 0.03, hipZ);
      ik(P.hip[sd], P.foot[sd], 0.45, 0.43, poleL, P.knee[sd], P.ank[sd]);
    }
    for (let sd = 0; sd < 2; sd++) {
      W(a, P.hip[sd], T1); W(a, P.knee[sd], T2); W(a, P.ank[sd], T3);
      putSeg(M.thigh, i * 2 + sd, T1, T2, 0.078 * b * s, 0.078 * b * s); putSeg(M.shin, i * 2 + sd, T2, T3, 0.058 * b * s, 0.058 * b * s);
      _m.compose(WV(a, P.ank[sd].x, P.ank[sd].y - 0.03, P.ank[sd].z + 0.055, _p), _bq, _s.set(0.09 * s * b, 0.06 * s, 0.23 * s)); M.shoe.setMatrixAt(i * 2 + sd, _m);
    }
    // braços
    for (let sd = 0; sd < 2; sd++) {
      const sx = sd === 0 ? 1 : -1;
      P.sh[sd].set(sx * 0.2 * b, hipY + cl * SHK, hipZ + sl * SHK);
      _pole.set(sx * 0.4, -0.45, -0.8);
      ik(P.sh[sd], a.armP[sd], 0.3, 0.29, _pole, P.el[sd], P.wr[sd]);
      W(a, P.sh[sd], T1); W(a, P.el[sd], T2); W(a, P.wr[sd], handW[sd]);
      putSeg(M.upper, i * 2 + sd, T1, T2, 0.045 * b * s, 0.045 * b * s); putSeg(M.fore, i * 2 + sd, T2, handW[sd], 0.038 * b * s, 0.038 * b * s);
      _m.compose(handW[sd], _bq, _s.set(0.085 * s, 0.085 * s, 0.085 * s)); M.hand.setMatrixAt(i * 2 + sd, _m);
    }
    // acessórios no corpo
    const bg = a.look.bag;
    if (bg === 'shoulder') { _m.compose(WV(a, 0.27 * b, hipY + 0.0, hipZ, _p), _bq, _s.set(0.075 * s, 0.22 * s, 0.26 * s)); M.bag.setMatrixAt(i, _m); }
    else if (bg === 'back') { WV(a, 0, hipY + 0.36 * cl, hipZ - 0.17 + sl * 0.36, _p); _e.set(lean, a.yaw, 0, 'YXZ'); _q3.setFromEuler(_e); _m.compose(_p, _q3, _s.set(0.3 * s, 0.38 * s, 0.14 * s)); M.bag.setMatrixAt(i, _m); }
    else if (bg === 'rider') { WV(a, 0, hipY + 0.4, hipZ - 0.27 + sl * 0.2, _p); _e.set(lean, a.yaw, 0, 'YXZ'); _q3.setFromEuler(_e); _m.compose(_p, _q3, _s.set(0.46 * s, 0.44 * s, 0.4 * s)); M.bag.setMatrixAt(i, _m); }
    else M.bag.setMatrixAt(i, Z0);
    // celular e item na mão
    if (a.phoneA > 0.5) { const hh = handW[1]; _m.compose(_p.copy(hh).add(_k.set(a.sn * 0.03 * s, 0.07 * s, a.c * 0.03 * s)), _q3.setFromEuler(_e.set(-0.25, a.yaw, 0, 'YXZ')), _s.set(0.075 * s, 0.15 * s, 0.012 * s)); M.phone.setMatrixAt(i, _m); } else M.phone.setMatrixAt(i, Z0);
    if (a.held === 1) { const hh = handW[a.heldArm]; _m.compose(_p.copy(hh).add(_k.set(0, 0.06 * s, 0)), _bq, _s.set(0.1 * s, 0.17 * s, 0.07 * s)); M.held.setMatrixAt(i, _m); }
    else if (a.held === 2) { _p.copy(handW[0]).add(handW[1]).multiplyScalar(0.5); _p.y += 0.02; _m.compose(_p, _bq, _s.set(0.42 * s, 0.28 * s, 0.3 * s)); M.held.setMatrixAt(i, _m); }
    else M.held.setMatrixAt(i, Z0);
    // cesta ou sacola pendurada
    if ((a.basket && !a.hasCart) || a.carry === 'bag') {
      const arm = a.carry === 'bag' ? 1 : basketArm(a), hh = handW[arm];
      if (a.carry === 'bag') { setC(M.basket, i, a.look.bagC === '#e8e8ee' ? '#ffd23f' : '#f4f4f4'); M.basket.instanceColor.needsUpdate = true; _m.compose(_p.copy(hh).add(_k.set(0, -0.17 * s, 0)), _bq, _s.set(0.26 * s, 0.32 * s, 0.14 * s)); }
      else _m.compose(_p.copy(hh).add(_k.set(0, -0.12 * s, 0)), _bq, _s.set(0.38 * s, 0.19 * s, 0.27 * s));
      M.basket.setMatrixAt(i, _m);
    } else M.basket.setMatrixAt(i, Z0);
    // carrinho
    if (a.hasCart) {
      _q.setFromAxisAngle(UP, a.cart.yaw); _m.compose(_p.set(a.cart.x, 0, a.cart.z), _q, _s.set(1, 1, 1)); M.cartFrame.setMatrixAt(i, _m); M.cartGrid.setMatrixAt(i, _m);
      const cc = Math.cos(a.cart.yaw), ss = Math.sin(a.cart.yaw);
      for (let n = 0; n < 6; n++) {
        if (n >= a.fill) { M.cartItem.setMatrixAt(i * 6 + n, Z0); continue; }
        a.popT[n] = Math.min(1, a.popT[n] + dt * 5);
        const col = n % 3, row = Math.floor(n / 3), lx = -0.17 + col * 0.17, lz = -0.2 + row * 0.26, sc = smooth(a.popT[n]);
        const wx = a.cart.x + lx * cc + lz * ss, wz = a.cart.z - lx * ss + lz * cc;
        _q.setFromAxisAngle(UP, a.cart.yaw + n * 0.7); _m.compose(_p.set(wx, 0.4 + 0.1 * sc, wz), _q, _s.set(0.13 * sc, 0.2 * sc, 0.1 * sc)); M.cartItem.setMatrixAt(i * 6 + n, _m);
      }
      _q.setFromAxisAngle(UP, a.cart.yaw); M.blob.setMatrixAt(N + i, _m.compose(_p.set(a.cart.x, 0.012, a.cart.z), _q, _s.set(0.85, 1, 1.25)));
    } else {
      M.cartFrame.setMatrixAt(i, Z0); M.cartGrid.setMatrixAt(i, Z0); for (let n = 0; n < 6; n++) M.cartItem.setMatrixAt(i * 6 + n, Z0); M.blob.setMatrixAt(N + i, Z0);
    }
    M.blob.setMatrixAt(i, _m.compose(_p.set(a.x, 0.012, a.z), _q.identity(), _s.set(0.78 * s * b, 1, 0.78 * s)));
  }
  function zeroAgent(a) {
    const i = a.i;
    for (const m of [M.torso, M.pelvis, M.neck, M.head, M.hairCap, M.hairLong, M.hairBun, M.brim, M.bag, M.basket, M.phone, M.held, M.cartFrame, M.cartGrid]) m.setMatrixAt(i, Z0);
    for (let s = 0; s < 2; s++) for (const m of [M.upper, M.fore, M.hand, M.thigh, M.shin, M.shoe, M.eye]) m.setMatrixAt(i * 2 + s, Z0);
    for (let n = 0; n < 6; n++) M.cartItem.setMatrixAt(i * 6 + n, Z0);
    M.blob.setMatrixAt(i, Z0); M.blob.setMatrixAt(N + i, Z0);
  }
  const _bq2 = new THREE.Quaternion();
  function drawBelts() {
    const q = _bq2.identity(); let n = 0;
    lanes.forEach((l) => l.belt.forEach((b) => { if (n >= 36) return; const x = lerp(CO.belt[0] + 0.15, CO.belt[1] - 0.1, b.t); _m.compose(_p.set(x, 0.9, l.z + ((n * 37) % 5 - 2) * 0.03), q, _s.set(0.12, 0.16, 0.1)); M.beltItem.setMatrixAt(n, _m); setC(M.beltItem, n, b.c); n++; }));
    for (; n < 36; n++) M.beltItem.setMatrixAt(n, Z0);
    M.beltItem.instanceColor.needsUpdate = true;
  }
  function draw(dt) {
    for (const a of agents) {
      if (a.active) { a.zeroed = false; drawAgent(a, dt); }
      else if (!a.zeroed) { zeroAgent(a); a.zeroed = true; }
    }
    drawBelts();
    for (const k in M) { const m = M[k]; m.instanceMatrix.needsUpdate = true; }
    M.cartItem.instanceMatrix.needsUpdate = true;
  }

  // primeiro quadro
  const info = () => ({ agents: agents.length, active: agents.filter((a) => a.active).length, states: agents.reduce((o, a) => { const k = a.active ? a.st + (a.sub ? ':' + a.sub : '') : 'away'; o[k] = (o[k] || 0) + 1; return o; }, {}), queues: lanes.map((l) => l.q.length) });
  return { update, agents, lanes, info, meshes: M, nodes };
}
