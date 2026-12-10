/* world.js: céu procedural (usado também como ambiente de reflexo) e a cidade estilizada do test drive. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- céu ---------- */
export const SKY = {
  sunset: { top: '#0b1534', mid: '#38508f', hor: '#ff8a4a', low: '#f4c08a', ground: '#14171c', sunDir: new THREE.Vector3(-.72, .13, .68).normalize(), sun: '#ffc78a' },
  tarde: { top: '#4f86d6', mid: '#93b6e6', hor: '#ffcf9e', low: '#ffe6c8', ground: '#a3a8af', lowDark: 1, sunDir: new THREE.Vector3(-.72, .2, .66).normalize(), sun: '#ffdcae' },
  dia: { top: '#6c9be0', mid: '#a8c6ee', hor: '#f4e6d2', low: '#ece7df', ground: '#c9ccd1', lowDark: 1, sunDir: new THREE.Vector3(-.5, .38, .78).normalize(), sun: '#fff0d8' },
  dusk: { top: '#070d22', mid: '#1c2b5c', hor: '#c8587a', low: '#f09a78', ground: '#0e1014', sunDir: new THREE.Vector3(.5, .05, .86).normalize(), sun: '#ff9d8a' }
};
export function makeSky(k = 'sunset') {
  const P = SKY[k];
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.top) }, mid: { value: new THREE.Color(P.mid) }, hor: { value: new THREE.Color(P.hor) }, low: { value: new THREE.Color(P.low) }, gnd: { value: new THREE.Color(P.ground) }, lowDark: { value: P.lowDark ?? .35 }, sunDir: { value: P.sunDir }, sunCol: { value: new THREE.Color(P.sun) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }',
    fragmentShader: `varying vec3 vD; uniform vec3 top,mid,hor,low,gnd,sunCol,sunDir; uniform float lowDark;
      float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 d = normalize(vD); float h = d.y;
        float sd = max(dot(d, sunDir), 0.);
        vec3 c;
        if (h < 0.) { c = mix(low*lowDark, gnd, smoothstep(0., -.25, h)); }
        else {
          c = mix(hor, low, smoothstep(0., .035, h) * .55);
          c = mix(c, mid, smoothstep(.02, .32, h));
          c = mix(c, top, smoothstep(.28, .85, h));
          vec2 cp = d.xz / (h + .22) * 2.2; float cl = vn(cp*1.2)*.55 + vn(cp*2.9)*.3 + vn(cp*6.)*.15; cl = smoothstep(.5, .85, cl) * smoothstep(.0, .12, h) * (1. - smoothstep(.45, .9, h));
          c = mix(c, mix(hor*1.15, mid, .35) + sunCol*pow(sd, 6.)*.5, cl*.55);
        }
        c += sunCol * (pow(sd, 18.)*.55 + pow(sd, 220.)*1.2 + smoothstep(.9996, .9999, sd)*6.);
        c = pow(c, vec3(2.2));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); m.scale.setScalar(900); m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, P };
}

/* ---------- utilitários de textura ---------- */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (repeat) t.repeat.set(...repeat); return t;
}
function asphaltTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a5f68'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const v = 70 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 6},${Math.random() * .5})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  });
}
function lineTex(kind) {
  return canvasTex(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (kind === 'dash') { g.fillStyle = '#e8e2c8'; g.fillRect(w / 2 - 3, 8, 6, 56); }
    if (kind === 'solid') { g.fillStyle = '#e8e8e8'; g.fillRect(w / 2 - 3, 0, 6, h); }
    if (kind === 'zebra') { g.fillStyle = '#e8e8e8'; for (let i = 0; i < 6; i++) g.fillRect(4, i * 21 + 2, 56, 11); }
  });
}
function windowTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const cols = 4, rows = 4, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = '#232a36'; g.fillRect(c * cw + 10, r * ch + 10, cw - 20, ch - 26);
      g.fillStyle = 'rgba(140,170,210,.35)'; g.fillRect(c * cw + 10, r * ch + 10, cw - 20, 6);
    }
  });
  const e = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const cols = 4, rows = 4, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (Math.random() < .42) { g.fillStyle = Math.random() < .7 ? '#ffc880' : '#bcd8ff'; g.fillRect(c * cw + 10, r * ch + 10, cw - 20, ch - 26); }
  });
  e.colorSpace = THREE.SRGBColorSpace; return { map: t, emissive: e };
}

/* RNG determinístico para a cidade ser sempre a mesma */
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- cidade ---------- */
export function buildWorld(renderer) {
  const scene = new THREE.Scene();
  const { mesh: sky, P } = makeSky('tarde'); scene.add(sky);
  const fogCol = new THREE.Color('#e9dcc8');
  scene.fog = new THREE.FogExp2(fogCol, .0034);
  // ambiente de reflexo a partir do céu
  const pm = new THREE.PMREMGenerator(renderer); const envScene = new THREE.Scene(); envScene.add(makeSky('tarde').mesh);
  const env = pm.fromScene(envScene, 0, .1, 2000).texture; scene.environment = env; scene.environmentIntensity = .55; pm.dispose();

  const hemi = new THREE.HemisphereLight('#f0f1f5', '#a39a8e', 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2bc', 3.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 220; sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);
  const sunDir = P.sunDir.clone();

  const R = rng(7), HALF = 300, ROAD_W = 14, nodes = [-150, 0, 150];
  const colliders = { circles: [], boxes: [] };
  const asphalt = asphaltTex();

  // chão
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: '#8d939b', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; ground.receiveShadow = true; scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughness: .86, metalness: 0, envMapIntensity: .35 });
  const mkRoad = (cx, cz, w, d, rx, rz) => { const m = roadMat.clone(); m.map = asphalt.clone(); m.map.needsUpdate = true; m.map.repeat.set(rx, rz); const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); r.rotation.x = -Math.PI / 2; r.position.set(cx, 0, cz); r.receiveShadow = true; scene.add(r); return r; };
  const dashT = lineTex('dash'), solidT = lineTex('solid'), zebraT = lineTex('zebra');
  const lineMat = (t, rep) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1, rep); return new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, toneMapped: true, polygonOffset: true, polygonOffsetFactor: -2, color: '#d6d6d6' }); };
  const edges = [-300, ...nodes, 300];
  // segmentos de via (entre cruzamentos) nos dois sentidos
  for (const axis of ['z', 'x']) {
    for (const n of nodes) for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i], b = edges[i + 1], len = b - a - (i > 0 ? ROAD_W : 0) - (i < edges.length - 2 ? ROAD_W : 0);
      const s = a + (i > 0 ? ROAD_W / 2 : 0), c = s + len / 2;
      const ox = axis === 'z' ? n : c, oz = axis === 'z' ? c : n;
      const w = axis === 'z' ? ROAD_W : len, d = axis === 'z' ? len : ROAD_W;
      mkRoad(ox, oz, w, d, axis === 'z' ? 2 : len / 7, axis === 'z' ? len / 7 : 2);
      // linhas: centro tracejado e bordas
      const L = (w2, off, tex, rep, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, len), lineMat(tex, rep)); m.rotation.x = -Math.PI / 2; if (axis === 'x') m.rotation.z = Math.PI / 2; m.position.set(ox + (axis === 'z' ? off : 0), y, oz + (axis === 'x' ? off : 0)); scene.add(m); };
      L(.5, 0, dashT, len / 8, .02); L(.5, ROAD_W / 2 - .7, solidT, 1, .02); L(.5, -ROAD_W / 2 + .7, solidT, 1, .02);
    }
  }
  for (const nx of nodes) for (const nz of nodes) { // cruzamentos
    mkRoad(nx, nz, ROAD_W, ROAD_W, 2, 2).position.y = .004;
    for (const [dx, dz, rot] of [[0, ROAD_W / 2 + 1.6, 0], [0, -ROAD_W / 2 - 1.6, 0], [ROAD_W / 2 + 1.6, 0, 1], [-ROAD_W / 2 - 1.6, 0, 1]]) {
      const z = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W - 2, 3), lineMat(zebraT, 1)); z.material.map.repeat.set(1, 1);
      z.rotation.x = -Math.PI / 2; z.rotation.z = rot ? Math.PI / 2 : 0; if (rot) z.rotation.order = 'YXZ'; z.position.set(nx + dx, .02, nz + dz); scene.add(z);
    }
  }

  // calçadas (bordas elevadas) por quadra e prédios
  const wt = windowTex(); const bMat = new THREE.MeshStandardMaterial({ map: wt.map, emissiveMap: wt.emissive, emissive: '#ffffff', emissiveIntensity: .14, roughness: .62, metalness: .08, vertexColors: true, envMapIntensity: .8 });
  const bGeos = [], palette = ['#9aa3b2', '#b4a99b', '#8793a6', '#c1c4c9', '#a09c96', '#7f8da0', '#b8a898', '#99a7a8'];
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c9c5bd', roughness: .9 });
  const curbGeos = [], treeSpots = [], lampSpots = [], coneSpots = [];
  const blockEdges = [-300, ...nodes, 300];
  for (let i = 0; i < blockEdges.length - 1; i++) for (let j = 0; j < blockEdges.length - 1; j++) {
    const x0 = blockEdges[i] + ROAD_W / 2 + (i === 0 ? 0 : 0), x1 = blockEdges[i + 1] - ROAD_W / 2, z0 = blockEdges[j] + ROAD_W / 2, z1 = blockEdges[j + 1] - ROAD_W / 2;
    const ax0 = i === 0 ? -HALF + 6 : x0, ax1 = i === blockEdges.length - 2 ? HALF - 6 : x1, az0 = j === 0 ? -HALF + 6 : z0, az1 = j === blockEdges.length - 2 ? HALF - 6 : z1;
    const cx = (ax0 + ax1) / 2, cz = (az0 + az1) / 2, w = ax1 - ax0, d = az1 - az0;
    const curb = new THREE.BoxGeometry(w, .16, d); curb.translate(cx, .08, cz); curbGeos.push(curb);
    const park = (i + j) % 4 === 1;  // algumas quadras são praças com árvores
    const inset = 5.5;
    if (park) {
      for (let k = 0; k < 26; k++) treeSpots.push([ax0 + 4 + R() * (w - 8), az0 + 4 + R() * (d - 8), .9 + R() * .8]);
      continue;
    }
    // prédios na borda da quadra (anel), deixando o miolo livre
    const cnt = 7 + (R() * 4 | 0);
    for (let k = 0; k < cnt; k++) {
      const bw = 14 + R() * 20, bd = 14 + R() * 20, bh = 12 + Math.pow(R(), 1.6) * 70;
      const side = k % 4, t = R();
      let bx, bz;
      if (side === 0) { bx = ax0 + inset + bw / 2 + t * (w - 2 * inset - bw); bz = az0 + inset + bd / 2; }
      else if (side === 1) { bx = ax0 + inset + bw / 2 + t * (w - 2 * inset - bw); bz = az1 - inset - bd / 2; }
      else if (side === 2) { bx = ax0 + inset + bw / 2; bz = az0 + inset + bd / 2 + t * (d - 2 * inset - bd); }
      else { bx = ax1 - inset - bw / 2; bz = az0 + inset + bd / 2 + t * (d - 2 * inset - bd); }
      // evita sobreposição forte com os já criados deste quadra
      let ok = true; for (const o of colliders.boxes) if (o.blk === i * 10 + j && Math.abs((o.minX + o.maxX) / 2 - bx) < (o.maxX - o.minX) / 2 + bw / 2 - 2 && Math.abs((o.minZ + o.maxZ) / 2 - bz) < (o.maxZ - o.minZ) / 2 + bd / 2 - 2) { ok = false; break; }
      if (!ok) continue;
      const g = new THREE.BoxGeometry(bw, bh, bd); g.translate(bx, bh / 2, bz);
      // UV em metros -> janelas a cada ~3.6m x 3.4m
      const uv = g.attributes.uv, nrm = g.attributes.normal, pos = g.attributes.position;
      for (let v = 0; v < uv.count; v++) {
        const nx2 = Math.abs(nrm.getX(v)), ny = Math.abs(nrm.getY(v));
        const u = nx2 > .5 ? pos.getZ(v) : pos.getX(v), vv = pos.getY(v);
        if (ny > .5) uv.setXY(v, 0, 0); else uv.setXY(v, u / 14.4, vv / 13.6);
      }
      const col = new THREE.Color(palette[R() * palette.length | 0]); const arr = new Float32Array(g.attributes.position.count * 3); for (let v = 0; v < arr.length; v += 3) { arr[v] = col.r; arr[v + 1] = col.g; arr[v + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); bGeos.push(g);
      colliders.boxes.push({ minX: bx - bw / 2, maxX: bx + bw / 2, minZ: bz - bd / 2, maxZ: bz + bd / 2, blk: i * 10 + j });
    }
  }
  const curbMesh = new THREE.Mesh(mergeGeometries(curbGeos), curbMat); curbMesh.receiveShadow = true; scene.add(curbMesh);
  const bMesh = new THREE.Mesh(mergeGeometries(bGeos), bMat); bMesh.castShadow = true; bMesh.receiveShadow = true; scene.add(bMesh);

  // árvores ao longo das calçadas das avenidas
  for (const n of nodes) for (let t = -285; t < 285; t += 16) {
    if (nodes.some(m => Math.abs(t - m) < ROAD_W / 2 + 4)) continue;
    for (const s of [-1, 1]) { treeSpots.push([n + s * (ROAD_W / 2 + 2.2), t + R() * 3, .8 + R() * .5]); treeSpots.push([t + R() * 3, n + s * (ROAD_W / 2 + 2.2), .8 + R() * .5]); }
    if (Math.abs(t % 32) < 1) for (const s of [-1, 1]) { lampSpots.push([n + s * (ROAD_W / 2 + .8), t]); lampSpots.push([t, n + s * (ROAD_W / 2 + .8)]); }
  }
  // árvores: tronco + copa
  const trunkG = new THREE.CylinderGeometry(.16, .22, 2.2, 6); trunkG.translate(0, 1.1, 0);
  const crownG = new THREE.IcosahedronGeometry(1.5, 1); crownG.scale(1, 1.15, 1); crownG.translate(0, 3.4, 0);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: .95 }), treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, flatShading: true }), treeSpots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c3 = new THREE.Color();
  treeSpots.forEach(([x, z, s], i) => {
    m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s)); trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
    crowns.setColorAt(i, c3.set('#3f7a4a').offsetHSL((R() - .5) * .05, (R() - .5) * .1, (R() - .5) * .08));
    colliders.circles.push({ x, z, r: .4 * s, kind: 'tree' });
  });
  trunks.castShadow = crowns.castShadow = true; scene.add(trunks, crowns);
  // postes de luz
  const poleG = new THREE.CylinderGeometry(.07, .1, 7.4, 6); poleG.translate(0, 3.7, 0);
  const headG = new THREE.BoxGeometry(1.5, .12, .35); headG.translate(.7, 7.4, 0);
  const poles = new THREE.InstancedMesh(poleG, new THREE.MeshStandardMaterial({ color: '#2d3138', roughness: .6, metalness: .5 }), lampSpots.length);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshBasicMaterial({ color: '#fff2d8' }), lampSpots.length);
  lampSpots.forEach(([x, z], i) => { const toward = Math.atan2(-x, -z) + Math.PI / 2; m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.abs(x) > Math.abs(z) ? 0 : 0) + toward), new THREE.Vector3(1, 1, 1)); poles.setMatrixAt(i, m4); heads.setMatrixAt(i, m4); colliders.circles.push({ x, z, r: .18, kind: 'pole' }); });
  poles.castShadow = true; scene.add(poles, heads);

  // cones: slalom na rua inicial + espalhados
  const coneG = new THREE.ConeGeometry(.2, .6, 12); coneG.translate(0, .3, 0);
  const baseG = new THREE.BoxGeometry(.42, .04, .42); baseG.translate(0, .02, 0);
  const cg = mergeGeometries([coneG.toNonIndexed(), baseG.toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; }));
  for (let k = 0; k < 14; k++) coneSpots.push([(k % 2 ? 2.2 : -2.2) * (1 + (k % 4) * .1) + (k % 2 ? 0 : 0), -140 + k * 8]);
  for (let k = 0; k < 10; k++) coneSpots.push([-5 + k * 1.1, 24]);
  for (let k = 0; k < 24; k++) { const a = R() * 6.28, rr = 20 + R() * 100; coneSpots.push([Math.cos(a) * rr * 1.1 + 0, Math.sin(a) * rr]); }
  const cones = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: '#ff6a1a', roughness: .5, emissive: '#ff3a00', emissiveIntensity: .12 }), coneSpots.length);
  cones.castShadow = true; cones.frustumCulled = false; scene.add(cones);
  const coneList = coneSpots.map(([x, z]) => ({ x, z, ox: x, oz: z, y: 0, vx: 0, vz: 0, vy: 0, rx: 0, rz: 0, ax: 0, az: 0, moving: false, hit: false }));
  const _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion();
  const writeCone = (c, i) => { _e.set(c.rx, 0, c.rz); _q.setFromEuler(_e); _p.set(c.x, c.y, c.z); m4.compose(_p, _q, _s); cones.setMatrixAt(i, m4); };
  coneList.forEach(writeCone); cones.instanceMatrix.needsUpdate = true;
  // faixa lateral: manchas de faixas pintadas no sentido; muros de limite
  const wallMat = new THREE.MeshStandardMaterial({ color: '#7d848d', roughness: .9 });
  const wall = (cx, cz, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), wallMat); m.position.set(cx, 1.2, cz); m.castShadow = m.receiveShadow = true; scene.add(m); colliders.boxes.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 }); };
  wall(0, -HALF - 1, 2 * HALF + 4, 2); wall(0, HALF + 1, 2 * HALF + 4, 2); wall(-HALF - 1, 0, 2, 2 * HALF + 4); wall(HALF + 1, 0, 2, 2 * HALF + 4);

  // montanhas/silhueta distante (anel) para dar profundidade
  const skyline = new THREE.Group(); const sm = new THREE.MeshBasicMaterial({ color: '#a5b8d6', fog: true });
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, h = 20 + R() * 55, g = new THREE.ConeGeometry(30 + R() * 40, h, 5); const m = new THREE.Mesh(g, sm); m.position.set(Math.cos(a) * 560, h / 2 - 2, Math.sin(a) * 560); skyline.add(m); }
  scene.add(skyline);

  return {
    scene, sun, sunDir, colliders, cones, coneList, writeCone, HALF, fogCol,
    follow(x, z) { sun.target.position.set(x, 0, z); sun.position.set(x + sunDir.x * 120, sunDir.y * 120 + 20, z + sunDir.z * 120); sun.target.updateMatrixWorld(); sky.position.set(x, 0, z); }
  };
}
