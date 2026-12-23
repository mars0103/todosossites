// Cabine 3D de um A320neo (3-3, 29 fileiras), assentos clicáveis, câmera que passeia até o assento
// e mostra a vista da janela. Cores dos bancos: azul, conforme relatos de passageiros (conceito).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROWS, rowLabel, SEAT_L, seatInfo } from './data.js';
import { loadImg, ASSET } from './plane.js';

const RI = 1.95, FLOOR = -0.85, X_FRONT = 12.8, X_BACK = -9.7;
const lerp = (a, b, t) => a + (b - a) * t;

// posições das fileiras
export const ROWX = []; { let x = 12.0; for (let k = 1; k <= ROWS; k++) { if (k > 1) x -= 0.72 + (k <= 5 ? 0.1 : 0) + ([16, 17].includes(rowLabel(k)) ? 0.16 : 0); ROWX[k] = x; } }
const COLZ = [-1.42, -0.96, -0.5, 0.5, 0.96, 1.42];

function band(x0, x1, p0, p1, nx = 2, np = 24, r = RI, inward = true) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= np; j++) {
    const x = lerp(x0, x1, i / nx), ph = lerp(p0, p1, j / np) * Math.PI / 180;
    pos.push(x, r * Math.cos(ph), r * Math.sin(ph)); uv.push(i / nx, j / np);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < np; j++) {
    const a = i * (np + 1) + j, b = a + 1, c = a + np + 1, d = c + 1;
    if (inward) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

function seatGeometry() {
  const parts = [];
  const box = (w, h, d, x, y, z, col, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1); g.rotateZ(rz); g.translate(x, y, z);
    const n = g.attributes.position.count; const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col; c[i * 3 + 1] = col; c[i * 3 + 2] = col; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  };
  // x = frente do assento. Largura em z.
  const round = (w, h, d, rad, x, y, z, col, rz = 0) => {
    // caixa arredondada simples
    const s = new THREE.Shape(); const hw = w / 2, hh = h / 2, r = Math.min(rad, hw, hh);
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r); s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh); s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r); s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(d - 0.04) / 2); // plano xy -> espessura em z
    // queremos: largura em z, altura em y, espessura em x
    g.rotateY(Math.PI / 2); g.rotateZ(rz); g.translate(x, y, z);
    const n = g.attributes.position.count; const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col; c[i * 3 + 1] = col; c[i * 3 + 2] = col; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g.toNonIndexed();
  };
  parts.push(round(0.43, 0.46, 0.1, 0.05, 0.02, -0.5, 0, 1, 0).toNonIndexed());
  // assento (almofada): largura em z=0.43, profundidade em x
  const cush = new THREE.BoxGeometry(0.46, 0.1, 0.43, 1, 1, 1); cush.translate(0.02, -0.5, 0);
  { const n = cush.attributes.position.count; const c = new Float32Array(n * 3).fill(1); cush.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const back = round(0.43, 0.66, 0.1, 0.07, -0.2, -0.12, 0, 1, 0.11); // encosto levemente inclinado
  const head = round(0.31, 0.2, 0.11, 0.06, -0.255, 0.26, 0, 1, 0.11);
  const armL = box(0.5, 0.05, 0.04, -0.0, -0.31, 0.235, 0.5), armR = box(0.5, 0.05, 0.04, -0.0, -0.31, -0.235, 0.5);
  const leg1 = box(0.05, 0.36, 0.05, -0.12, -0.67, 0.17, 0.35), leg2 = box(0.05, 0.36, 0.05, -0.12, -0.67, -0.17, 0.35);
  const base = box(0.3, 0.05, 0.38, -0.05, -0.56, 0, 0.45);
  const g = mergeGeometries([cush.toNonIndexed(), back, head, armL, armR, leg1, leg2, base].map(x => { if (x.index) x = x.toNonIndexed(); x.deleteAttribute('uv'); return x; }));
  g.computeVertexNormals();
  return g;
}

export async function createCabin(renderer, planeClone, envTex) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 900);
  scene.environment = envTex; scene.environmentIntensity = 0.55;
  const api = { scene, camera, enabled: false, onPick: null, onHover: null };

  // ----- céu e nuvens fora da janela -----
  const skyU = { uTime: { value: 0 }, uBright: { value: 0.2 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; uniform float uBright;
      void main(){ float h=vD.y;
        vec3 top=vec3(.05,.17,.46), mid=vec3(.28,.52,.92), hor=vec3(.62,.36,.26), low=vec3(.62,.72,.9);
        vec3 c=h>0.? mix(hor,mix(mid,top,smoothstep(.12,.7,h)),smoothstep(0.,.1,h)) : mix(hor,low,smoothstep(0.,-.25,h));
        vec3 sd=normalize(vec3(-.8,.22,.55)); float s=max(dot(vD,sd),0.); c+=vec3(1.,.8,.5)*pow(s,70.)*.5+vec3(1.,.95,.8)*pow(s,900.)*3.;
        c=mix(vec3(.004,.015,.06),c,uBright);
        gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>

        #include <colorspace_fragment> }`,
  }));
  scene.add(sky);
  const cloudFloor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uBright; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.07; a*=.5; } return s; }
      void main(){ vec2 p=vP*0.012+vec2(uTime*0.05,0.); float c=fbm(p); float a=smoothstep(.42,.75,c);
        vec3 col=mix(vec3(.72,.78,.95),vec3(1.,.97,.93),smoothstep(.5,.85,c)); col=mix(vec3(.004,.015,.06),col,uBright);
        float fade=smoothstep(800.,200.,length(vP)); gl_FragColor=vec4(col,a*fade*.95);
#include <colorspace_fragment>
}`,
  }));
  cloudFloor.rotation.x = -Math.PI / 2; cloudFloor.position.y = -70; scene.add(cloudFloor);

  // ----- avião (asas e motores) -----
  const plane = planeClone; scene.add(plane);
  plane.position.set(0, 0, 0);
  let fuselage = null; const hideWhenAerial = [];
  plane.traverse(o => { if (o.name === 'fuselage') fuselage = o; });
  // oculta tudo que não é asa/motor nem sharklet; identificar por posição
  const isKeep = o => { while (o && o !== plane) { if (o.userData && o.userData.keep) return true; o = o.parent; } return false; };
  plane.traverse(o => { if (o.isMesh && o !== fuselage && !isKeep(o)) hideWhenAerial.push(o); });
  // ----- casco interno -----
  const interior = new THREE.Group(); scene.add(interior);
  const insideOnly = new THREE.Group(); interior.add(insideOnly); // forro e bagageiros (só dentro)
  // parede lateral com janelas
  // faixa v: p0=28° .. p1=118°; janela em 82° => v=(82-28)/90=0.6
  const wallMat = (flip) => {
    const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 512; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#d6d9e0'); g.addColorStop(0.45, '#ebeae6'); g.addColorStop(1, '#b9c0cc'); c.fillStyle = g; c.fillRect(0, 0, 4096, 512);
    c.fillStyle = 'rgba(28,80,190,.9)'; c.fillRect(0, 372, 4096, 10); c.fillStyle = 'rgba(246,161,36,.95)'; c.fillRect(0, 384, 4096, 3);
    const L = X_FRONT - X_BACK, sx = 4096 / L, sy = 512 / 90;
    c.globalCompositeOperation = 'destination-out';
    for (let k = 1; k <= ROWS; k++) {
      const x = ROWX[k] - 0.02; const px = (x - X_BACK) * sx;
      const wy = (82 - 28) * sy, ww = 0.27 * sx, wh = 0.4 / (RI * Math.PI / 180) * sy;
      rrect(c, px - ww / 2, wy - wh / 2, ww, wh, 26); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // moldura (desenhada fora do buraco)
    c.strokeStyle = 'rgba(170,176,190,1)'; c.lineWidth = 6;
    for (let k = 1; k <= ROWS; k++) { const x = ROWX[k] - 0.02; const px = (x - X_BACK) * sx; const wy = (82 - 28) * sy, ww = 0.27 * sx, wh = 0.4 / (RI * Math.PI / 180) * sy; rrect(c, px - ww / 2 - 4, wy - wh / 2 - 4, ww + 8, wh + 8, 30); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.7, side: THREE.DoubleSide });
  };
  // u = x ao longo; para a faixa estibordo φ cresce de 28 a 118
  const wR = new THREE.Mesh(band(X_BACK, X_FRONT, 28, 118, 2, 24), wallMat()); interior.add(wR);
  const wL = new THREE.Mesh(band(X_BACK, X_FRONT, -28, -118, 2, 24), wallMat()); interior.add(wL);
  // piso com carpete e numeração
  const floorCv = document.createElement('canvas'); floorCv.width = 4096; floorCv.height = 1024; {
    const c = floorCv.getContext('2d'); c.fillStyle = '#0c2455'; c.fillRect(0, 0, 4096, 1024);
    const pal = ['#16b9e7', '#5162aa', '#3370b6', '#1f9aa7', '#199bd6']; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { c.fillStyle = pal[Math.floor(rnd() * 5)]; c.globalAlpha = 0.05 + rnd() * 0.09; const w = 10 + rnd() * 26; c.fillRect(rnd() * 4096, rnd() * 1024, w, w * (0.6 + rnd() * 0.8)); }
    c.globalAlpha = 1;
    const sx = 4096 / (X_FRONT - X_BACK);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, 512 - 0.27 * (1024 / 3.52), 4096, 0.54 * (1024 / 3.52));
  }
  const floorTex = new THREE.CanvasTexture(floorCv); floorTex.colorSpace = THREE.SRGBColorSpace; floorTex.anisotropy = 16;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X_FRONT - X_BACK, 3.52), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = Math.PI; floor.position.set((X_FRONT + X_BACK) / 2, FLOOR, 0); interior.add(floor);
  // numeração das fileiras (duas versões: leitura de trás para frente e vista de cima)
  const numMesh = ang => {
    const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 256; const g = cv.getContext('2d');
    g.font = '600 76px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(190,225,255,.9)';
    const sx = 4096 / (X_FRONT - X_BACK);
    for (let k = 1; k <= ROWS; k++) { g.save(); g.translate((X_FRONT - ROWX[k]) * sx, 128); g.rotate(ang); g.fillText(String(rowLabel(k)), 0, 0); g.restore(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(X_FRONT - X_BACK, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; m.position.set((X_FRONT + X_BACK) / 2, FLOOR + 0.004, 0); interior.add(m); return m;
  };
  const numObl = numMesh(-Math.PI / 2), numPlan = numMesh(Math.PI);
  numPlan.visible = false;
  // plano: rotação z = π inverte u/v; com rot.x=-π/2: u cresce em +x. Com z=π, u cresce em -x, ou seja: u=0 na frente. OK com px = (X_FRONT - x)*sx.

  // forro e luzes
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#e7eaf0', roughness: 0.8, side: THREE.DoubleSide });
  const ceil = new THREE.Mesh(band(X_BACK, X_FRONT, -30, 30, 2, 12), ceilMat); insideOnly.add(ceil);
  const stripGeo = new THREE.BoxGeometry(X_FRONT - X_BACK, 0.02, 0.1);
  const strip = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: '#8fc4ff' })); strip.position.set((X_FRONT + X_BACK) / 2, RI - 0.04, 0); insideOnly.add(strip);
  // bagageiros
  const binShape = new THREE.Shape(); binShape.moveTo(0.92, 1.72); binShape.lineTo(0.5, 1.5); binShape.lineTo(0.44, 1.1); binShape.lineTo(0.62, 1.12); binShape.lineTo(1.4, 1.1); binShape.lineTo(1.72, 1.16); binShape.lineTo(1.66, 1.55); binShape.closePath();
  const binGeo = new THREE.ExtrudeGeometry(binShape, { depth: X_FRONT - X_BACK - 0.4, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 });
  { const p = binGeo.attributes.position; for (let i = 0; i < p.count; i++) { const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i); p.setXYZ(i, sz + X_BACK + 0.2, sy, sx); } p.needsUpdate = true; binGeo.computeVertexNormals(); }
  const binCv = document.createElement('canvas'); binCv.width = 2048; binCv.height = 64; { const c = binCv.getContext('2d'); c.fillStyle = '#eceef2'; c.fillRect(0, 0, 2048, 64); c.fillStyle = 'rgba(40,60,100,.28)'; for (let k = 1; k <= ROWS + 1; k++) { c.fillRect(((X_FRONT - (ROWX[Math.min(k, ROWS)] + (k > ROWS ? -0.72 : 0.36)) - 0.2) / (X_FRONT - X_BACK)) * 2048, 0, 3, 64); } }
  const binMat = new THREE.MeshStandardMaterial({ color: '#e6e9ef', roughness: 0.55, metalness: 0.0 });
  const bR = new THREE.Mesh(binGeo, binMat); insideOnly.add(bR);
  const bL = bR.clone(); bL.scale.z = -1; insideOnly.add(bL);
  for (const sd of [1, -1]) { // luz sob o bagageiro
    const led = new THREE.Mesh(new THREE.BoxGeometry(X_FRONT - X_BACK - 0.6, 0.015, 0.03), new THREE.MeshBasicMaterial({ color: '#59a8ff' })); led.position.set((X_FRONT + X_BACK) / 2, 0.82, sd * 0.7); insideOnly.add(led);
  }
  // anteparas
  const [wordW, mosaic] = await Promise.all([loadImg(ASSET + 'azul-word-white.svg'), loadImg(ASSET + 'azul-mosaic.svg')]);
  const frontCv = document.createElement('canvas'); frontCv.width = 1400; frontCv.height = 900; {
    const c = frontCv.getContext('2d'); const g = c.createLinearGradient(0, 0, 1400, 900); g.addColorStop(0, '#0a2a72'); g.addColorStop(1, '#051a4e'); c.fillStyle = g; c.fillRect(0, 0, 1400, 900);
    c.globalAlpha = .55; c.drawImage(mosaic, 760, 140, 520, 510); c.globalAlpha = 1; c.drawImage(wordW, 150, 330, 520, 213);
  }
  const frontTex = new THREE.CanvasTexture(frontCv); frontTex.colorSpace = THREE.SRGBColorSpace; frontTex.anisotropy = 8;
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.25), new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.6, emissive: '#102a66', emissiveIntensity: 0.4, emissiveMap: frontTex }));
  frontWall.position.set(X_FRONT, 0.4, 0); frontWall.rotation.y = -Math.PI / 2; interior.add(frontWall);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.6), new THREE.MeshStandardMaterial({ color: '#cfd5df', roughness: 0.7 }));
  backWall.position.set(X_BACK, 0.35, 0); backWall.rotation.y = Math.PI / 2; interior.add(backWall);

  // luzes
  scene.add(new THREE.HemisphereLight('#dbe8ff', '#1a2c55', 0.9));
  const camLight = new THREE.PointLight('#fff4e0', 5, 12, 2); scene.add(camLight);
  const sun = new THREE.DirectionalLight('#ffd9a8', 2.2); sun.position.set(-30, 20, 40); scene.add(sun);

  // ----- assentos -----
  const sg = seatGeometry();
  const seatMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.46, metalness: 0.0 });
  const seatsData = []; for (let k = 1; k <= ROWS; k++) for (let c = 0; c < 6; c++) seatsData.push({ k, c, x: ROWX[k], z: COLZ[c], ...seatInfo(k, c) });
  const inst = new THREE.InstancedMesh(sg, seatMat, seatsData.length);
  const scrG = new THREE.PlaneGeometry(0.27, 0.17); scrG.rotateY(-Math.PI / 2); // virada para trás (-x)
  const scr = new THREE.InstancedMesh(scrG, new THREE.MeshBasicMaterial({ color: '#2a5fb4' }), seatsData.length);
  const padG = new THREE.PlaneGeometry(0.2, 0.22); padG.rotateX(-Math.PI / 2);
  const pad = new THREE.InstancedMesh(padG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }), seatsData.length);
  const _m = new THREE.Matrix4(), _c = new THREE.Color();
  const COL = { free: new THREE.Color('#1f55c4'), occ: new THREE.Color('#3b4660'), sel: new THREE.Color('#58ff9a'), hover: new THREE.Color('#5d8dff') };
  const state = { occ: new Set(), sel: [], hover: -1 };
  seatsData.forEach((s, i) => {
    _m.makeTranslation(s.x, 0, s.z); inst.setMatrixAt(i, _m);
    _m.makeTranslation(s.x - 0.262, -0.06, s.z); scr.setMatrixAt(i, _m);
    _m.makeTranslation(s.x + 0.03, -0.443, s.z); pad.setMatrixAt(i, _m);
    pad.setColorAt(i, _c.set(s.espaco ? '#16b9e7' : s.saida ? '#f6a124' : '#000000'));
    if (!s.espaco && !s.saida) { _m.makeScale(0, 0, 0); pad.setMatrixAt(i, _m); }
  });
  inst.instanceMatrix.needsUpdate = scr.instanceMatrix.needsUpdate = pad.instanceMatrix.needsUpdate = true; pad.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere(); inst.frustumCulled = false; scr.frustumCulled = false; pad.frustumCulled = false;
  interior.add(inst, scr, pad);
  function paintSeats() {
    seatsData.forEach((s, i) => {
      const occ = state.occ.has(s.id), sel = state.sel.includes(s.id);
      _c.copy(sel ? COL.sel : occ ? COL.occ : COL.free);
      if (!occ && !sel && i === state.hover) _c.lerp(COL.hover, 0.55).multiplyScalar(1.25);
      if (sel) _c.multiplyScalar(1.1);
      inst.setColorAt(i, _c);
    });
    inst.instanceColor.needsUpdate = true;
  }
  // halo do assento escolhido
  const halos = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.34, 40), new THREE.MeshBasicMaterial({ color: '#58ff9a', transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; interior.add(m); halos.push(m); }
  function paintHalos(t) {
    halos.forEach((h, i) => { const id = state.sel[i]; if (!id) { h.visible = false; return; } const s = seatsData.find(q => q.id === id); h.visible = true; h.position.set(s.x, FLOOR + 0.02, s.z); const u = (t * 0.8 + i * 0.2) % 1; h.scale.setScalar(1 + u * 0.9); h.material.opacity = 1 - u; });
  }

  // ----- câmera -----
  const cam = { mode: 'oblique', fx: 8, tfx: 8, view: 'map', pos: new THREE.Vector3(), look: new THREE.Vector3(), tPos: new THREE.Vector3(), tLook: new THREE.Vector3(), tFov: 42, seatId: null, fly: 0 };
  function setMapTargets() {
    if (cam.mode === 'plan') {
      cam.tPos.set(-0.3, 19.5, 0.01); cam.tLook.set(-0.3, 0, 0); cam.tFov = 38;
    } else {
      cam.tPos.set(cam.tfx - 5.2, 5.4, 0.6); cam.tLook.set(cam.tfx + 1.8, -0.6, 0); cam.tFov = 44;
    }
  }
  function setAerialLook(on) {
    insideOnly.visible = !on;
    if (fuselage) fuselage.visible = false;
    hideWhenAerial.forEach(o => o.visible = !on);
    skyU.uBright.value = on ? 0.04 : 1; camLight.intensity = on ? 7 : 0.3;
  }
  let insideMode = false;
  function seatEye(s) { const side = Math.sign(s.z); return new THREE.Vector3(s.x - 0.05, 0.08, s.z - side * 0.0); }
  function enterSeatView(s, toWindow = false) {
    cam.view = 'seat'; cam.seatId = s.id; cam.fly = 0;
    const side = Math.sign(s.z); const eye = seatEye(s);
    eye.y = 0.42; if (toWindow) { eye.z = side * 1.0; eye.x = s.x + 0.1; } cam.tPos.copy(eye); cam.tFov = toWindow ? 50 : 62;
    cam.tLook.copy(toWindow ? new THREE.Vector3(s.x - 0.02, 0.74, side * 1.95) : new THREE.Vector3(s.x + 8, 0.12, 0));
    cam.windowLook = toWindow;
  }
  function backToMap() { cam.view = 'map'; cam.seatId = null; setMapTargets(); }
  api.setMode = m => { cam.mode = m; numObl.visible = m !== 'plan'; numPlan.visible = m === 'plan'; if (cam.view === 'map') setMapTargets(); };
  api.scrollRows = d => { cam.tfx = THREE.MathUtils.clamp(cam.tfx + d, -7.5, 10.5); if (cam.view === 'map' && cam.mode === 'oblique') setMapTargets(); };
  api.gotoX = x => { cam.tfx = THREE.MathUtils.clamp(x, -7.5, 10.5); cam.mode = 'oblique'; backToMap(); };
  api.seatView = (id, win = false) => { const s = seatsData.find(q => q.id === id); if (s) enterSeatView(s, win); };
  api.lookWindow = (win) => { const s = seatsData.find(q => q.id === cam.seatId); if (s) enterSeatView(s, win); };
  api.backToMap = backToMap;
  api.seats = seatsData;
  api.setOccupied = set => { state.occ = set; paintSeats(); };
  api.setSelected = list => { state.sel = list.slice(); paintSeats(); };
  api.reset = () => { cam.mode = 'oblique'; cam.tfx = 8; cam.view = 'map'; cam.fx = 8; setMapTargets(); cam.pos.copy(cam.tPos); cam.look.copy(cam.tLook); camera.fov = cam.tFov; camera.updateProjectionMatrix(); setAerialLook(true); insideMode = false; };
  api.cam = cam;

  // ----- interação -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null, hoverT = 0;
  const pickSeat = (x, y) => {
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(inst, false)[0]; return h ? h.instanceId : -1;
  };
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (!api.enabled) return; down = { x: e.clientX, y: e.clientY, m: 0 }; });
  cv.addEventListener('pointermove', e => {
    if (!api.enabled) return;
    if (down) { const dx = e.clientX - down.x; down.m += Math.abs(dx) + Math.abs(e.clientY - down.y); down.x = e.clientX; down.y = e.clientY; if (cam.view === 'map' && cam.mode === 'oblique') api.scrollRows(dx * 0.03); else if (cam.view === 'map' && cam.mode === 'plan') { /* nada */ } return; }
    if (performance.now() - hoverT < 35) return; hoverT = performance.now();
    if (cam.view !== 'map') { if (state.hover !== -1) { state.hover = -1; paintSeats(); api.onHover && api.onHover(null, e); } return; }
    const i = pickSeat(e.clientX, e.clientY);
    if (i !== state.hover) { state.hover = i; paintSeats(); }
    api.onHover && api.onHover(i >= 0 ? { ...seatsData[i], occupied: state.occ.has(seatsData[i].id) } : null, e);
  });
  cv.addEventListener('pointerup', e => {
    if (!api.enabled || !down) return; const was = down; down = null;
    if (was.m < 6 && cam.view === 'map') { const i = pickSeat(e.clientX, e.clientY); if (i >= 0) api.onPick && api.onPick({ ...seatsData[i], occupied: state.occ.has(seatsData[i].id) }); }
  });
  cv.addEventListener('wheel', e => { if (!api.enabled) return; e.preventDefault(); api.scrollRows(Math.sign(e.deltaY) * 1.6); }, { passive: false });

  let tm = 0;
  api.update = (dt, time) => {
    tm = time; skyU.uTime.value = time;
    // suavização da câmera
    const k = 1 - Math.pow(cam.view === 'seat' ? 0.06 : 0.02, dt);
    cam.pos.lerp(cam.tPos, k); cam.look.lerp(cam.tLook, k);
    camera.fov += (cam.tFov - camera.fov) * k; camera.updateProjectionMatrix();
    camera.position.copy(cam.pos); camera.up.set(cam.mode === 'plan' && cam.view === 'map' ? 1 : 0, cam.mode === 'plan' && cam.view === 'map' ? 0 : 1, 0);
    camera.lookAt(cam.look);
    // plan view: frente do avião à direita, usar up = -z? ajustado abaixo
    if (cam.mode === 'plan' && cam.view === 'map') { camera.up.set(0, 0, -1); camera.lookAt(cam.look); }
    camLight.position.copy(cam.pos).add(new THREE.Vector3(0, 0.8, 0));
    // modo de dentro/fora
    const inside = cam.view === 'seat' || (cam.pos.y < 1.7 && Math.abs(cam.pos.z) < 1.8);
    if (inside !== insideMode) { insideMode = inside; setAerialLook(!inside); }
    plane.position.x = 0; plane.rotation.z = 0;
    paintHalos(time);
  };
  api.resize = (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); };
  api.fans = [];
  setAerialLook(true); setMapTargets(); cam.pos.copy(cam.tPos); cam.look.copy(cam.tLook); paintSeats();
  return api;
}
