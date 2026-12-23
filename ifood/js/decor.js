/* =========================================================
   iFOOD MERCADO 3D | decor.js
   Detalhes do mercado: portas, caixas, retirada, hortifruti, padaria,
   geladeiras, paletes com caixas, etiquetas de preço, cartazes e dutos.
   Chamado por buildShell/buildGondolas em main.js (antes do mergeStatic).
   ========================================================= */
import * as THREE from 'three';
import { L } from './layout.js';

export function buildDecor(api) {
  const { scene, stdMat, box, colliders, canvasTex, hangSign, promoSignTex, BRAND, WORLD, AISLE_X, G, SHELF_Y, rng } = api;
  const R = rng(99), rnd = () => R();
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const red = stdMat(BRAND.blue, { roughness: 0.45 }), redD = stdMat(BRAND.blueD, { roughness: 0.5 }), white = stdMat('#fdf1f2', { roughness: 0.5 });
  const amber = stdMat(BRAND.orange, { roughness: 0.45 }), dark = stdMat('#25252c', { roughness: 0.55 }), steel = stdMat('#b9bec7', { roughness: 0.35, metalness: 0.6 });
  const wood = stdMat('#caa270', { roughness: 0.75 }), woodD = stdMat('#a77d4d', { roughness: 0.8 });
  const addCollider = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });
  const sf = (w, h, d, mat, x, y, z, shadow = true) => box(w, h, d, mat, x, y, z, scene, shadow);

  /* ---------- portas (entrada à esquerda, saída à direita) ---------- */
  function doorSign(text, sub) {
    return canvasTex(512, 160, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#f2303f'); gr.addColorStop(1, '#c8121f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = BRAND.amber; g.fillRect(0, h - 14, w, 14);
      g.fillStyle = '#fff'; g.font = '800 82px "Baloo 2", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2 - 20, 68, w - 140);
      g.fillStyle = '#fff'; g.beginPath(); const ax = sub > 0 ? w - 64 : 64; g.moveTo(ax - 22 * sub, 68); g.lineTo(ax, 68); g.lineTo(ax, 44); g.lineTo(ax + 34 * sub, 76); g.lineTo(ax, 108); g.lineTo(ax, 84); g.lineTo(ax - 22 * sub, 84); g.closePath(); g.fill();
    }, { aniso: 8 });
  }
  function door(side, zc, half, text, dirSign) {
    const x = side < 0 ? WORLD.x0 : WORLD.x1, inx = -side; // direção para dentro
    const z0 = zc - half, z1 = zc + half;
    [z0 - 0.07, z1 + 0.07].forEach((z) => sf(0.3, 2.65, 0.14, red, x + inx * 0.12, 1.325, z, false));
    sf(0.3, 0.16, half * 2 + 0.28, redD, x + inx * 0.12, 2.65, zc, false);
    sf(0.34, 0.07, half * 2 + 0.28, amber, x + inx * 0.12, 2.5, zc, false);
    sf(1.3, 0.02, half * 2, stdMat('#5b1118', { roughness: 0.9 }), x + inx * 0.9, 0.012, zc, false);        // capacho
    sf(0.9, 0.03, half * 2 + 0.3, stdMat('#cfc8c9', { roughness: 0.8 }), x - inx * 1.2, 0.015, zc, false);   // calçada
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshBasicMaterial({ map: doorSign(text, dirSign) }));
    sg.position.set(x + inx * 0.3, 2.95, zc); sg.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(sg);
    // cenário do lado de fora (luz do dia)
    const out = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshBasicMaterial({ color: '#e7f0f6', fog: false }));
    out.position.set(x - inx * 6.5, 4, zc); out.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(out);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 26), new THREE.MeshBasicMaterial({ color: '#d7d1d2', fog: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(x - inx * 3.4, 0.006, zc); scene.add(ground);
  }
  door(-1, L.entry.z, L.entry.half, 'Entrada', 1);
  door(1, L.exit.z, L.exit.half, 'Saída', -1);

  /* ---------- caixas ---------- */
  function laneSignTex(n) {
    return canvasTex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2303f'); gr.addColorStop(1, '#c8121f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = BRAND.amber; g.fillRect(0, h - 22, w, 22);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px "Baloo 2", Arial, sans-serif'; g.fillText('CAIXA', w / 2, 52);
      g.font = '800 150px "Baloo 2", Arial, sans-serif'; g.fillText(String(n), w / 2, 142);
    }, { aniso: 8 });
  }
  const C = L.checkout, rubber = stdMat('#1a1a1f', { roughness: 0.9 });
  const posScreen = new THREE.MeshStandardMaterial({ color: '#13203a', emissive: '#4aa8ff', emissiveIntensity: 0.9, roughness: 0.3 });
  const termScreen = new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#7fc4ff', emissiveIntensity: 0.7, roughness: 0.3 });
  C.zs.forEach((zj, n) => {
    const bx0 = C.belt[0], bx1 = C.belt[1], bc = (bx0 + bx1) / 2, bl = bx1 - bx0;
    sf(bl, 0.74, 0.72, red, bc, 0.37, zj); sf(bl + 0.04, 0.03, 0.78, white, bc, 0.755, zj); sf(bl - 0.1, 0.02, 0.6, rubber, bc, 0.775, zj);
    [-1, 1].forEach((s) => sf(bl - 0.1, 0.035, 0.05, amber, bc, 0.78, zj + s * 0.32, false));
    sf(0.04, 0.18, 0.78, white, bx0 - 0.02, 0.84, zj, false);                                        // divisor de pedidos
    const cx = (C.cab[0] + C.cab[1]) / 2;
    sf(C.cab[1] - C.cab[0], 0.98, 1.0, white, cx, 0.49, zj); sf(C.cab[1] - C.cab[0] + 0.04, 0.04, 1.04, red, cx, 0.99, zj);
    sf(0.34, 0.012, 0.22, dark, cx - 0.06, 1.015, zj, false);                                       // leitor
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.28), posScreen); scr.position.set(cx + 0.18, 1.2, zj + 0.3); scr.rotation.z = -0.25; scene.add(scr);
    sf(0.06, 0.18, 0.06, steel, cx + 0.2, 1.1, zj + 0.3, false);
    // maquininha do cliente
    sf(0.07, 0.86, 0.07, steel, C.custX + 0.72, 0.43, zj - 0.74, false);
    const tm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.22), termScreen); tm.position.set(C.custX + 0.72, 0.9, zj - 0.74); tm.rotation.x = -0.35; scene.add(tm);
    // cesta de sacolas
    sf(0.34, 0.26, 0.5, amber, C.cab[1] + 0.02, 1.1, zj - 0.52, false);
    addCollider(bx0 - 0.1, C.cab[1] + 0.05, zj - 0.55, zj + 0.55);
    // placa do caixa
    const tex = laneSignTex(n + 1), mat = new THREE.MeshBasicMaterial({ map: tex });
    const sy = 4.55, sx = C.custX + 1.6;
    sf(0.1, 0.9, 0.9, redD, sx, sy, zj, false);
    [1, -1].forEach((sd) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), mat); p.position.set(sx + sd * 0.052, sy, zj); p.rotation.y = sd * Math.PI / 2; scene.add(p); });
    [-0.3, 0.3].forEach((dz) => sf(0.03, 1.1, 0.03, stdMat('#5a2a30'), sx, 5.45, zj + dz, false));
  });

  /* ---------- balcão Retirada iFood ---------- */
  {
    const P = L.pickup, w = P.x1 - P.x0, cx = (P.x0 + P.x1) / 2;
    sf(w, 1.0, 0.72, red, cx, 0.5, P.z); sf(w + 0.06, 0.05, 0.8, white, cx, 1.02, P.z); sf(w - 0.2, 0.02, 0.5, dark, cx, 1.045, P.z - 0.05, false);
    sf(w, 0.08, 0.74, amber, cx, 0.1, P.z, false);
    addCollider(P.x0 - 0.1, P.x1 + 0.1, P.z - 0.45, P.z + 0.45);
    // sacolas prontas no balcão e na prateleira de trás
    const bagC = ['#EA1D2C', '#ffffff', '#FFC83D', '#EA1D2C', '#ffffff', '#B8101E'];
    for (let i = 0; i < 6; i++) sf(0.3, 0.42, 0.18, stdMat(bagC[i], { roughness: 0.6 }), P.x0 + 0.6 + i * 0.75, 1.27, P.z + 0.15, false);
    sf(w, 0.04, 0.4, white, cx, 1.9, P.z + 1.0, false); sf(w, 0.04, 0.4, white, cx, 1.4, P.z + 1.0, false);
    for (let i = 0; i < 8; i++) { sf(0.28, 0.36, 0.2, stdMat(bagC[i % 6], { roughness: 0.6 }), P.x0 + 0.4 + i * 0.62, 1.62, P.z + 1.0, false); sf(0.28, 0.36, 0.2, stdMat(bagC[(i + 2) % 6], { roughness: 0.6 }), P.x0 + 0.4 + i * 0.62, 2.12, P.z + 1.0, false); }
    const t = promoSignTex('Retirada iFood', false); hangSign(cx, 3.5, P.z + 0.2, 4.6, 0.8, t);
    [-1.8, 1.8].forEach((dx) => sf(0.03, 1.8, 0.03, stdMat('#5a2a30'), cx + dx, 5.1, P.z + 0.2, false));
  }

  /* ---------- hortifruti e padaria ---------- */
  const prodSph = [], prodLong = [];   // {x,y,z,sx,sy,sz,ry,col} | {x,y,z,r,l,rz,ry,col}
  function bin(cx, cz, floorY, bw, bd, wallH, mat) {
    sf(bw, 0.03, bd, mat, cx, floorY - 0.015, cz, false);
    [-1, 1].forEach((s) => { sf(0.025, wallH, bd, mat, cx + s * (bw / 2 - 0.0125), floorY + wallH / 2, cz, false); sf(bw, wallH, 0.025, mat, cx, floorY + wallH / 2, cz + s * (bd / 2 - 0.0125), false); });
  }
  function fillGrid(cx, cz, floorY, bw, bd, ds, col, o = {}) {
    const iw = bw - 0.09, id = bd - 0.09, nx = Math.max(1, Math.floor(iw / ds)), nz = Math.max(1, Math.floor(id / ds));
    for (let layer = 0; layer < (o.layers || 2); layer++) {
      const ox = layer ? ds / 2 : 0, cxn = layer ? nx - 1 : nx, czn = layer ? nz - 1 : nz;
      for (let i = 0; i < cxn; i++) for (let j = 0; j < czn; j++) {
        const x = cx - iw / 2 + ds / 2 + ox + i * ds + (rnd() - 0.5) * 0.012, z = cz - id / 2 + ds / 2 + (layer ? ds / 2 : 0) + j * ds + (rnd() - 0.5) * 0.012;
        const sy = (o.sy || 1) * ds, y = floorY + sy / 2 + layer * ds * 0.78;
        prodSph.push({ x, y, z, sx: ds * (o.sx || 1), sy, sz: ds * (o.sz || 1), col: o.vary ? o.vary(col) : col });
      }
    }
  }
  function freshStand(cfg, kind) {
    const { x, z, w, d } = cfg, bw = (w - 0.12) / 4;
    sf(w, 0.5, d, wood, x, 0.25, z); sf(w + 0.06, 0.04, d + 0.06, woodD, x, 0.52, z, false);
    sf(w, 0.2, d / 2, wood, x, 0.62, z - d / 4, false);
    addCollider(x - w / 2 - 0.05, x + w / 2 + 0.05, z - d / 2 - 0.05, z + d / 2 + 0.05);
    const tray = stdMat(kind === 'produce' ? '#9c7a4c' : '#b98d57', { roughness: 0.85 });
    for (let row = 0; row < 2; row++) for (let c = 0; c < 4; c++) {
      const cx = x - w / 2 + 0.06 + bw * (c + 0.5), cz = z + (row === 0 ? d / 4 : -d / 4), fy = row === 0 ? 0.54 : 0.74, bd = d / 2 - 0.06;
      bin(cx, cz, fy, bw - 0.03, bd, row === 0 ? 0.16 : 0.2, tray);
      if (kind === 'produce') {
        const spec = [
          [['#d62828', 0.085, {}], ['#f58a07', 0.09, {}], ['#e8d63a', 0.078, { sx: 0.8, sz: 0.8, sy: 1.15 }], ['#c9222b', 0.085, {}]],
          [['#6fbf4a', 0.17, { layers: 1 }], ['#a97c50', 0.088, { sy: 0.8 }], ['#d19a45', 0.086, {}], ['banana']],
        ][row][c];
        if (spec[0] === 'banana') {
          for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 5 - layer; i++) for (let j = 0; j < 4; j++) prodLong.push({ x: cx - 0.3 + i * 0.15 + layer * 0.07, y: fy + 0.04 + layer * 0.055, z: cz - 0.22 + j * 0.14 + (rnd() - 0.5) * 0.02, r: 0.03, l: 0.14, rz: Math.PI / 2 + (rnd() - 0.5) * 0.2, ry: (rnd() - 0.5) * 0.5, col: '#f4d03f' });
        } else fillGrid(cx, cz, fy, bw - 0.03, bd, spec[1], spec[0], spec[2]);
      } else {
        const bake = [
          [['#d89a4b', 0.115, { sy: 0.62, sx: 1.25 }], ['#e0a64a', 0.1, { sy: 0.5, sx: 1.4 }], ['#c98a3f', 0.1, { sy: 0.8 }], ['#f1d9a8', 0.13, { sy: 0.7 }]],
          [['bag'], ['bag'], ['#e3c28a', 0.11, { sy: 0.7, sx: 1.5, sz: 1.1 }], ['bag']],
        ][row][c];
        if (bake[0] === 'bag') { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) prodLong.push({ x: cx - 0.3 + i * 0.085, y: fy + 0.3, z: cz - 0.2 + j * 0.13 + (rnd() - 0.5) * 0.03, r: 0.034, l: 0.46, rz: (rnd() - 0.5) * 0.18, ry: 0, rx: (rnd() - 0.5) * 0.18, col: pick(['#caa05a', '#d6ad66', '#c29550']) }); }
        else fillGrid(cx, cz, fy, bw - 0.03, bd, bake[1], bake[0], bake[2]);
      }
    }
    const t = promoSignTex(kind === 'produce' ? 'Hortifruti' : 'Padaria', false);
    hangSign(x, 3.7, z, 3.4, 0.82, t); [-1.3, 1.3].forEach((dx) => sf(0.03, 2.0, 0.03, stdMat('#5a2a30'), x + dx, 5.0, z, false));
  }
  freshStand(L.produce, 'produce'); freshStand(L.bakery, 'bakery');
  {
    const sph = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.55 }), Math.max(1, prodSph.length));
    const lg = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.5, 1, 3, 8), new THREE.MeshStandardMaterial({ roughness: 0.6 }), Math.max(1, prodLong.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    prodSph.forEach((o, i) => { q.setFromEuler(e.set(0, rnd() * 6.28, 0)); m.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(o.sx, o.sy, o.sz)); sph.setMatrixAt(i, m); c.set(o.col); const k = 0.9 + rnd() * 0.2; c.multiplyScalar(k); sph.setColorAt(i, c); });
    prodLong.forEach((o, i) => { q.setFromEuler(e.set(o.rx || 0, o.ry, o.rz)); m.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(o.r * 2, o.l / 2 + o.r * 0.0, o.r * 2)); lg.setMatrixAt(i, m); c.set(o.col); lg.setColorAt(i, c); });
    [sph, lg].forEach((mm) => { mm.castShadow = false; mm.receiveShadow = true; mm.userData.keep = true; scene.add(mm); });
  }

  /* ---------- geladeiras na parede do fundo ---------- */
  function fridgeTex(seed) {
    const rr = rng(seed), pk = (a) => a[Math.floor(rr() * a.length)];
    return canvasTex(256, 640, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f6fbff'); bg.addColorStop(1, '#dce9f2'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const sets = [['#ffffff', '#2f6fed', '#e8352e'], ['#f4a8c4', '#ffffff', '#c93a73'], ['#ffd23f', '#f2b705', '#fff1b5'], ['#f58a2c', '#3dbb6b', '#ffe0b0'], ['#ffffff', '#e8352e', '#ffd23f'], ['#c8e6ff', '#2fa6e0', '#ffffff']];
      const shelves = 5, sh = (h - 60) / shelves;
      for (let s = 0; s < shelves; s++) {
        const y0 = 36 + s * sh, set = pk(sets); let x = 16;
        while (x < w - 30) {
          const pw = 26 + Math.floor(rr() * 20), ph = 50 + Math.floor(rr() * 36), col = pk(set);
          g.fillStyle = col; g.beginPath(); g.roundRect(x, y0 + sh - 14 - ph, pw, ph, 5); g.fill();
          g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y0 + sh - 14 - ph + 3, 5, ph - 6);
          g.fillStyle = pk(set); g.fillRect(x, y0 + sh - 14 - ph, pw, 10);
          x += pw + 4 + Math.floor(rr() * 5);
        }
        g.fillStyle = '#b8c4cf'; g.fillRect(8, y0 + sh - 14, w - 16, 7); g.fillStyle = '#ffffff'; g.fillRect(8, y0 + sh - 14, w - 16, 2);
      }
      g.fillStyle = '#4a4a52'; g.fillRect(0, 0, w, 14); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(0, h - 12, w, 12);
      const sheen = g.createLinearGradient(0, 0, w, h); sheen.addColorStop(0.15, 'rgba(255,255,255,0)'); sheen.addColorStop(0.3, 'rgba(255,255,255,.32)'); sheen.addColorStop(0.42, 'rgba(255,255,255,0)'); sheen.addColorStop(0.7, 'rgba(255,255,255,.12)'); sheen.addColorStop(0.8, 'rgba(255,255,255,0)');
      g.fillStyle = sheen; g.fillRect(0, 0, w, h);
    }, { aniso: 8 });
  }
  const fMats = [11, 23, 37, 51].map((sd) => { const t = fridgeTex(sd); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.2 }); });
  {
    const fz = L.fridgeZ, fw = 1.3, n = 31, x0 = -(n - 1) / 2 * fw;
    sf(n * fw, 0.25, 0.86, dark, 0, 0.125, fz + 0.01, false);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * fw;
      sf(fw - 0.02, 2.05, 0.8, stdMat('#34303a', { roughness: 0.6 }), x, 1.27, fz, false);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.1, 1.82), fMats[(i * 7 + Math.floor(i / 3)) % 4]); d.position.set(x, 1.2, fz + 0.405); scene.add(d);
    }
    sf(n * fw, 0.34, 0.86, redD, 0, 2.5, fz + 0.01, false); sf(n * fw, 0.05, 0.9, amber, 0, 2.32, fz + 0.015, false);
    const led = new THREE.Mesh(new THREE.BoxGeometry(n * fw - 0.2, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.4, 2.6) })); led.position.set(0, 2.3, fz + 0.45); scene.add(led);
    addCollider(-n * fw / 2, n * fw / 2, fz - 0.45, fz + 0.45);
    const t1 = promoSignTex('Frios e Laticínios', false), t2 = promoSignTex('Congelados', false);
    [[-13.5, t1], [13.5, t2]].forEach(([x, t]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.07), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, 3.9, fz - 0.4); scene.add(m); });
  }

  /* ---------- caixas de papelão e paletes ---------- */
  function cartonTex() {
    return canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${90 + rnd() * 40},${60 + rnd() * 30},30,${0.05 + rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 1); }
      g.fillStyle = '#d9b784'; g.fillRect(0, h / 2 - 7, w, 14); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h / 2 - 7, w, 1.5); g.fillRect(0, h / 2 + 5.5, w, 1.5);
      g.fillStyle = '#f4f0ea'; g.fillRect(18, 22, 40, 30); g.fillStyle = '#222'; for (let i = 0; i < 16; i++) g.fillRect(22 + i * 2.1, 40, 1 + (i % 3 === 0 ? 1 : 0), 9);
      g.fillStyle = BRAND.blue; g.fillRect(70, 26, 40, 16);
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
    });
  }
  const cartons = [];
  function pallet(x, z, ry, layers, cols, rows, cw, ch, cd) {
    const pw = cols * cw + 0.06, pd = rows * cd + 0.06;
    const c = Math.cos(ry), s = Math.sin(ry);
    const wp = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const slat = (lx, lz, w, d) => { const [px, pz] = wp(lx, lz); const m = box(ry ? d : w, 0.14, ry ? w : d, woodD, px, 0.07, pz, scene, false); return m; };
    for (let i = -1; i <= 1; i++) slat(i * (pw / 2 - 0.06), 0, 0.1, pd);
    const top = box(Math.abs(ry) > 1 ? pd : pw, 0.025, Math.abs(ry) > 1 ? pw : pd, wood, x, 0.15, z, scene, false);
    for (let l = 0; l < layers; l++) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lx = -pw / 2 + 0.03 + cw * (i + 0.5) + (rnd() - 0.5) * 0.01, lz = -pd / 2 + 0.03 + cd * (j + 0.5) + (rnd() - 0.5) * 0.01; const [px, pz] = wp(lx, lz);
      cartons.push({ x: px, y: 0.165 + ch * (l + 0.5), z: pz, ry: ry + (rnd() - 0.5) * 0.05, sx: cw - 0.01, sy: ch - 0.005, sz: cd - 0.01, k: 0.9 + rnd() * 0.18 });
    }
    return [pw, pd];
  }
  // reposição: três paletes na parede esquerda do fundo
  [-36.2, -37.8, -39.4].forEach((z, i) => { pallet(-20.3, z, Math.PI / 2, 2 + (i % 2), 2, 2, 0.5, 0.3, 0.42); });
  addCollider(-20.95, -19.75, -40.1, -35.5);
  // pilhas de ofertas em frente às pontas de gôndola 2 e 4
  [AISLE_X[1], AISLE_X[3]].forEach((gx) => { pallet(gx, -8.85, 0, 3, 2, 2, 0.5, 0.3, 0.42); addCollider(gx - 0.62, gx + 0.62, -9.6, -8.1); });
  // caixas empilhadas ao lado das geladeiras e dois paletes junto à parede direita
  pallet(20.2, -38.6, -Math.PI / 2, 3, 2, 2, 0.5, 0.3, 0.42); addCollider(19.55, 20.95, -39.4, -37.8);
  {
    const tex = cartonTex();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), cartons.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    cartons.forEach((o, i) => { q.setFromEuler(e.set(0, o.ry, 0)); m.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(o.sx, o.sy, o.sz)); im.setMatrixAt(i, m); c.setScalar(o.k); im.setColorAt(i, c); });
    im.castShadow = true; im.receiveShadow = true; im.userData.keep = true; scene.add(im);
  }

  /* ---------- etiquetas de preço nas bordas das prateleiras ---------- */
  {
    const step = 0.37, cnt = []; const len = Math.abs(G.z0 - G.z1);
    const tags = [];
    AISLE_X.forEach((gx) => [-1, 1].forEach((side) => SHELF_Y.forEach((y) => { for (let z = G.z0 - 0.2; z > G.z1 + 0.2; z -= step) tags.push([gx + side * 0.708, y - 0.03, z + (rnd() - 0.5) * 0.06]); })));
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.05, 0.075), new THREE.MeshBasicMaterial({ color: 0xffffff }), tags.length);
    const m = new THREE.Matrix4(), c = new THREE.Color(), cols = ['#ffffff', '#ffffff', '#fff2a0', '#ffffff', '#ffd0d4', '#ffffff'];
    tags.forEach((t, i) => { m.makeTranslation(t[0], t[1], t[2]); im.setMatrixAt(i, m); c.set(cols[Math.floor(rnd() * cols.length)]); im.setColorAt(i, c); });
    im.userData.keep = true; scene.add(im);
  }

  /* ---------- cartazes de oferta no topo das gôndolas ---------- */
  function posterTex(i) {
    const specs = [['#FFC83D', '#B8101E', 'LEVE 3', 'PAGUE 2'], ['#EA1D2C', '#ffffff', 'OFERTA', 'DO DIA'], ['#ffffff', '#EA1D2C', '2 por', 'R$ 10'], ['#FFC83D', '#B8101E', 'ATÉ 30%', 'DE DESCONTO'], ['#EA1D2C', '#FFC83D', 'CUPOM', 'PEDE30']];
    const [bg, fg, a, b] = specs[i % 5];
    return canvasTex(512, 336, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = fg; g.globalAlpha = 0.16; g.beginPath(); g.arc(w - 40, 30, 190, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 112px "Baloo 2", Arial, sans-serif'; g.fillText(a, w / 2, 112, w - 50);
      g.font = '800 78px "Baloo 2", Arial, sans-serif'; g.fillText(b, w / 2, 218, w - 50);
      g.fillStyle = bg === '#EA1D2C' ? '#FFC83D' : BRAND.blue; g.fillRect(0, h - 30, w, 30);
      g.fillStyle = bg === '#EA1D2C' ? '#8A0B16' : '#fff'; g.font = '800 24px "Baloo 2", Arial, sans-serif'; g.fillText('iFood Mercado', w / 2, h - 14);
    }, { aniso: 8 });
  }
  AISLE_X.forEach((gx, i) => {
    [[G.z0 + 0.12, 0], [G.z1 - 0.12, Math.PI]].forEach(([z, ry], k) => {
      const tex = posterTex(i + k * 2);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.945), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(gx, 3.3, z); m.rotation.y = ry; scene.add(m);
      sf(1.5, 0.05, 0.05, redD, gx, 2.8, z - (k ? -0.01 : 0.01), false); sf(1.5, 0.05, 0.05, redD, gx, 3.78, z - (k ? -0.01 : 0.01), false);
      [-0.72, 0.72].forEach((dx) => sf(0.04, 1.02, 0.04, steel, gx + dx, 3.3, z - (k ? -0.01 : 0.01), false));
      sf(0.06, 0.4, 0.06, steel, gx, 2.6, z - (k ? -0.02 : 0.02), false);
    });
  });

  /* ---------- dutos e tubulação no teto ---------- */
  {
    const duct = stdMat('#c9c4c8', { roughness: 0.45, metalness: 0.55 });
    [0, -24, -36].forEach((z, i) => {
      const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 41.6, 16), duct); cy.rotation.z = Math.PI / 2; cy.position.set(0, 5.28, z); scene.add(cy);
      for (let x = -18; x <= 18; x += 6) sf(0.05, 0.4, 0.05, stdMat('#5a5058'), x, 5.62, z, false);
      for (let x = -19.5; x <= 19.5; x += 3) sf(0.05, 0.3, 0.52, stdMat('#aaa5ab', { roughness: 0.4, metalness: 0.5 }), x, 5.28, z, false);
    });
  }

  /* ---------- sinalização de piso molhado ---------- */
  {
    const yel = stdMat('#ffd21f', { roughness: 0.5 });
    [-1, 1].forEach((s) => { const m = box(0.3, 0.6, 0.02, yel, -19.2, 0.3, 2.6 + s * 0.0, scene, false); m.rotation.x = s * 0.24; m.position.z = 2.6 + s * 0.13; m.userData.keep = false; });
    addCollider(-19.5, -18.9, 2.3, 2.9);
  }
  return { fridgeMats: fMats };
}

/* Sombras de contato pintadas no piso (AO falso). Retorna lista de retângulos [x0,x1,z0,z1,intensidade]. */
export function floorAO(AISLE_X, G, ISLANDS) {
  const r = [];
  AISLE_X.forEach((gx) => r.push([gx - 1.05, gx + 1.05, G.z1 - 0.1, G.z0 + 0.1, 0.34]));
  ISLANDS.forEach((s) => r.push([s.x - 1.95, s.x + 1.95, s.z - 1.1, s.z + 1.1, 0.34]));
  const C = L.checkout;
  C.zs.forEach((z) => r.push([C.belt[0] - 0.1, C.cab[1] + 0.1, z - 0.6, z + 0.6, 0.3]));
  r.push([L.pickup.x0, L.pickup.x1, L.pickup.z - 0.5, L.pickup.z + 0.5, 0.3]);
  [L.produce, L.bakery].forEach((s) => r.push([s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2, 0.32]));
  r.push([-21, 21, L.fridgeZ - 0.5, L.fridgeZ + 0.65, 0.3]);
  r.push([-20.9, -19.7, -40.2, -35.4, 0.3]);
  return r;
}
