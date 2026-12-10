import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MATS } from './data.js';

export const PART_IDS = ['cabedal','overlay','swoosh','forro','cadarco','entressola','sola','detalhes'];
const NP = PART_IDS.length;
const SHOE_LEN = 3.2;

// componentes do GLB (ordenados por nº de vértices) -> categoria base da parte
const COMP_CAT = {
  0: 0,                                   // cabedal (+ forro por textura)
  1: 4, 9: 4, 10: 4, 11: 4, 16: 4, 17: 4, 23: 4, 24: 4,   // cadarço
  2: 5,                                   // entressola (+ sola por normal)
  3: 3,                                   // língua
  4: 7, 12: 7, 13: 7, 14: 7, 15: 7, 18: 7, 19: 7, 20: 7, 21: 7, 22: 7, // alça, ilhós, reforço traseiro
  5: 1, 6: 1, 7: 1, 8: 1                  // overlay
};

// regiões das decalques em coordenadas da geometria
const SW = { c: [-0.525, -0.03], s: [0.58, 0.243] };
const HEEL = { c: [-0.045, 0.05], s: [0.37, 0.16] };

// vistas (yaw, pitch, zoom)
export const VIEWS = {
  lateral: { yaw: 0.0,   pitch: 0.06, zoom: 1.0, n: 'Lateral' },
  frente:  { yaw: -1.25, pitch: 0.16, zoom: 1.0, n: 'Frente' },
  tras:    { yaw: 1.45,  pitch: 0.14, zoom: 1.1, n: 'Trás' },
  medial:  { yaw: Math.PI, pitch: 0.06, zoom: 1.0, n: 'Interna' },
  topo:    { yaw: -0.35, pitch: 1.0,  zoom: 0.95, n: 'Topo' },
  sola:    { yaw: 0.2,   pitch: -1.28, zoom: 0.92, n: 'Sola' }
};
export const PART_VIEW = {
  cabedal:    { yaw: -0.55, pitch: 0.18, zoom: 1.12 },
  overlay:    { yaw: -0.1,  pitch: 0.1,  zoom: 1.35 },
  swoosh:     { yaw: 0.35,  pitch: 0.08, zoom: 1.45 },
  forro:      { yaw: 0.95,  pitch: 0.55, zoom: 1.35 },
  cadarco:    { yaw: -0.5,  pitch: 0.62, zoom: 1.4 },
  entressola: { yaw: 0.3,   pitch: -0.05, zoom: 1.25 },
  sola:       VIEWS.sola,
  detalhes:   { yaw: 1.1,   pitch: 0.2,  zoom: 1.6 }
};

const hex2lin = (h) => new THREE.Color(h);

function makeFont(font, size) {
  return font === 'esporte' ? `italic 800 ${size}px "Barlow Condensed", sans-serif` : `${size}px Anton, sans-serif`;
}

// desenha o bordado (texto em ponto cheio) num canvas
function drawStitch(canvas, text, font, fit = 0.9) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  if (!text) return;
  let size = H * 0.62;
  g.font = makeFont(font, size);
  const w = g.measureText(text).width;
  if (w > W * fit) { size *= (W * fit) / w; g.font = makeFont(font, size); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cy = H / 2 + size * 0.04;
  // preenchimento + trama diagonal de pontos
  g.save();
  g.fillStyle = '#fff'; g.fillText(text, W / 2, cy);
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = Math.max(1, H / 150);
  const step = Math.max(3, H / 46);
  g.beginPath();
  for (let x = -H; x < W + H; x += step) { g.moveTo(x, 0); g.lineTo(x + H, H); }
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.beginPath();
  for (let x = -H + step / 2; x < W + H; x += step) { g.moveTo(x, 0); g.lineTo(x + H, H); }
  g.stroke();
  g.restore();
  // contorno sutil mais escuro na borda (relevo do fio)
  g.save(); g.globalCompositeOperation = 'source-atop';
  g.lineWidth = Math.max(2, H / 70); g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineJoin = 'round';
  g.strokeText(text, W / 2, cy); g.restore();
}

function drawSwoosh(canvas) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#fff';
  g.save();
  // desenho próprio (conceito): gancho arredondado à direita (dedo do pé), cauda afilada à esquerda (calcanhar)
  const sx = W / 1000, sy = H / 420;
  g.scale(sx, sy);
  g.beginPath();
  g.moveTo(20, 30);                                   // ponta da cauda (calcanhar)
  g.bezierCurveTo(200, 230, 430, 380, 700, 402);      // curva inferior
  g.bezierCurveTo(860, 414, 960, 300, 990, 150);      // gancho (dedo do pé)
  g.bezierCurveTo(930, 215, 850, 275, 730, 290);      // interna do gancho
  g.bezierCurveTo(500, 262, 230, 140, 20, 30);        // volta pela borda superior
  g.closePath();
  g.fill();
  g.restore();
}

export class Shoe {
  constructor(canvas, stageEl, { dpr = 2 } = {}) {
    this.canvas = canvas; this.stage = stageEl;
    this.maxDpr = dpr;
    this.ready = false;
    this.colors = PART_IDS.map(() => new THREE.Color('#fff'));
    this.target = PART_IDS.map(() => new THREE.Color('#fff'));
    this.matKeys = {};
    this.orbit = { yaw: -2.6, pitch: 0.1, zoom: 0.92, ty: 0, tp: 0.1, tz: 1.0, vy: 0, vp: 0, drag: false, idle: 0, auto: false };
    this.spin = 0;
    this.threadHex = '#121212';
    this.onFrame = null;
    this.clock = new THREE.Clock();
    this.pickCbs = [];
    this.anchors = {};
    this.hl = { id: null, v: 0 };
  }

  async load(url, onProgress) {
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
    R.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(R);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

    const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(2.5, 4.5, 4); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xfff1e6, 1.6); rim.position.set(-4, 2.5, -3.5); this.scene.add(rim);
    const fill = new THREE.DirectionalLight(0xdfe9ff, 0.5); fill.position.set(-3, 1, 4); this.scene.add(fill);

    const gltf = await new GLTFLoader().loadAsync(url, (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); });
    let src; gltf.scene.traverse((o) => { if (o.isMesh) src = o; });
    const geo = src.geometry.clone();
    const m0 = src.material;
    this.buildParts(geo, m0);

    // material
    const mat = this.mat = new THREE.MeshPhysicalMaterial({
      map: m0.map, normalMap: m0.normalMap, aoMap: m0.aoMap, roughnessMap: m0.roughnessMap, metalnessMap: m0.metalnessMap,
      roughness: 1, metalness: 1, envMapIntensity: 1.0,
      sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(1, 1, 1),
      clearcoat: 1, clearcoatRoughness: 0.28
    });
    for (const t of [mat.map, mat.normalMap, mat.aoMap]) if (t) t.anisotropy = R.capabilities.getMaxAnisotropy();
    this.setupDecals();
    this.patchMaterial(mat);

    const mesh = this.mesh = new THREE.Mesh(geo, mat);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, ctr = bb.getCenter(new THREE.Vector3());
    const s = SHOE_LEN / (bb.max.x - bb.min.x);
    this.s = s;
    mesh.position.set(-ctr.x, -ctr.y, -ctr.z);
    const pivot = this.pivot = new THREE.Group(); pivot.add(mesh);
    pivot.scale.setScalar(s);
    const root = this.root = new THREE.Group(); root.add(pivot);
    this.scene.add(root);
    this.hHalf = (bb.max.y - bb.min.y) * s / 2;
    this.center = ctr;

    // sombra de contato
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 256;
    const g = sc.getContext('2d'); const gr = g.createRadialGradient(256, 128, 6, 256, 128, 240);
    gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.45, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, .5); g.translate(0, 128); g.fillStyle = gr; g.fillRect(0, -128, 512, 512); g.restore();
    const shT = new THREE.CanvasTexture(sc); shT.colorSpace = THREE.SRGBColorSpace;
    const sh = this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, opacity: 0.8 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -this.hHalf - 0.03; sh.scale.set(SHOE_LEN * 1.28, SHOE_LEN * 0.62, 1);
    sh.renderOrder = -1;
    this.scene.add(sh);

    this.setupAnchors(geo);
    this.bindPointer();
    for (let i = 0; i < NP; i++) this.setColor(PART_IDS[i], '#888888', false);
    this.applyMats();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.stage);
    this.ready = true;
    R.setAnimationLoop(() => this.frame());
  }

  // ---------- partição do modelo ----------
  buildParts(geo, m0) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index.array, n = P.count;
    const key = (i) => Math.round(P.getX(i) * 1e5) + ',' + Math.round(P.getY(i) * 1e5) + ',' + Math.round(P.getZ(i) * 1e5);
    const par = [...Array(n).keys()];
    const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const un = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
    const mp = new Map();
    for (let i = 0; i < n; i++) { const k = key(i); if (mp.has(k)) un(i, mp.get(k)); else mp.set(k, i); }
    for (let t = 0; t < I.length; t += 3) { un(I[t], I[t + 1]); un(I[t], I[t + 2]); }
    const cnt = new Map(); for (let i = 0; i < n; i++) { const r = f(i); cnt.set(r, (cnt.get(r) || 0) + 1); }
    const roots = [...cnt.keys()].sort((a, b) => cnt.get(b) - cnt.get(a));
    const idx = new Map(roots.map((r, i) => [r, i]));
    const comp = new Uint8Array(n); for (let i = 0; i < n; i++) comp[i] = idx.get(f(i));
    const part = new Float32Array(n);
    for (let i = 0; i < n; i++) part[i] = COMP_CAT[comp[i]] ?? 0;

    // luma média da textura por componente (para normalizar o detalhe)
    const img = m0.map.image; const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    this.texData = cx.getImageData(0, 0, cv.width, cv.height); this.texW = cv.width; this.texH = cv.height;
    const sample = (i) => {
      const x = Math.min(this.texW - 1, Math.max(0, Math.floor(U.getX(i) * this.texW)));
      const y = Math.min(this.texH - 1, Math.max(0, Math.floor((1 - U.getY(i)) * this.texH)));
      const o = (y * this.texW + x) * 4, d = this.texData.data;
      const lin = (v) => Math.pow(v / 255, 2.2);
      const r = lin(d[o]), g = lin(d[o + 1]), b = lin(d[o + 2]);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      return { l: 0.2126 * r + 0.7152 * g + 0.0722 * b, s: (mx - mn) / Math.max(mx, 1e-3) };
    };
    this.sampleTex = sample;
    const sum = new Float64Array(roots.length), c2 = new Uint32Array(roots.length);
    let up = 0, upn = 0, li = 0, lin_ = 0;
    for (let i = 0; i < n; i++) {
      const s = sample(i);
      if (comp[i] === 0) { if (s.s > 0.3) { up += s.l; upn++; } else if (s.s < 0.15) { li += s.l; lin_++; } }
      else { sum[comp[i]] += s.l; c2[comp[i]]++; }
    }
    const ref = new Float32Array(n);
    for (let i = 0; i < n; i++) ref[i] = comp[i] === 0 ? 1 : Math.max(0.02, sum[comp[i]] / Math.max(1, c2[comp[i]]));
    this.refUp = Math.max(0.02, up / Math.max(1, upn)); this.refLin = Math.max(0.02, (li + (sum[3] || 0)) / Math.max(1, lin_ + (c2[3] || 0)));
    for (let i = 0; i < n; i++) { if (comp[i] === 3) ref[i] = this.refLin; if (comp[i] === 22) ref[i] = -1; }
    geo.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
    geo.setAttribute('aRef', new THREE.BufferAttribute(ref, 1));
    this.comp = comp; this.partAttr = part;
  }

  setupDecals() {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.cvSw = mk(1024, 430); drawSwoosh(this.cvSw);
    this.cvHeel = mk(1024, 420); this.cvTon = mk(1024, 420);
    const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return t; };
    this.tSw = T(this.cvSw); this.tHeel = T(this.cvHeel); this.tTon = T(this.cvTon);
    // ruído para o grão (couro/camurça)
    const N = 256, d = new Uint8Array(N * N * 4);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const base = new Float32Array(N * N); for (let i = 0; i < base.length; i++) base[i] = rnd();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = base[y * N + x], b = base[((y + 1) % N) * N + x], c = base[y * N + (x + 1) % N], e = base[((y + 1) % N) * N + (x + 1) % N];
      const v = (a * 2 + b + c + e * 0.5) / 4.5; const o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = v * 255; d[o + 3] = 255;
    }
    const nt = this.tNoise = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true;
    this.tongue = { c: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), h: new THREE.Vector3(1, 0, 0), s: new THREE.Vector2(0.3, 0.14) };
  }

  patchMaterial(mat) {
    const U = this.U = {
      uCol: { value: PART_IDS.map(() => new THREE.Color()) },
      uMatA: { value: PART_IDS.map(() => new THREE.Vector4(1, 1, 1, 0)) },
      uMatB: { value: PART_IDS.map(() => new THREE.Vector4(0, 0, 0, 0)) },
      uRefUp: { value: this.refUp }, uRefLin: { value: this.refLin },
      tSw: { value: this.tSw }, tHeel: { value: this.tHeel }, tTon: { value: this.tTon }, tNoise: { value: this.tNoise },
      uSwOn: { value: 1 }, uSwC: { value: new THREE.Vector2(...SW.c) }, uSwS: { value: new THREE.Vector2(...SW.s) },
      uSwMetal: { value: 0 },
      uThread: { value: new THREE.Color('#121212') },
      uHeelC: { value: new THREE.Vector2(...HEEL.c) }, uHeelS: { value: new THREE.Vector2(...HEEL.s) },
      uHeelOn: { value: 0 }, uTonOn: { value: 0 },
      uTonC: { value: this.tongue.c }, uTonN: { value: this.tongue.n }, uTonH: { value: this.tongue.h }, uTonS: { value: this.tongue.s },
      uHL: { value: new THREE.Vector2(-1, 0) }   // parte em destaque, intensidade
    };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute float aPart; attribute float aRef;
varying float vPart; varying float vRef; varying vec3 vOP; varying vec3 vON;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vPart = aPart; vRef = aRef; vOP = position; vON = normal;`);
      const nm = THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * normK;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vPart; varying float vRef; varying vec3 vOP; varying vec3 vON;
uniform vec3 uCol[${NP}]; uniform vec4 uMatA[${NP}]; uniform vec4 uMatB[${NP}];
uniform float uRefUp, uRefLin;
uniform sampler2D tSw, tHeel, tTon, tNoise;
uniform float uSwOn, uSwMetal, uHeelOn, uTonOn;
uniform vec2 uSwC, uSwS, uHeelC, uHeelS, uTonS, uHL;
uniform vec3 uThread, uTonC, uTonN, uTonH;
vec3 perturbH( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
  vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) ); vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
  vec3 R1 = cross( vSigmaY, surf_norm ); vec3 R2 = cross( surf_norm, vSigmaX );
  float fDet = dot( vSigmaX, R1 ) * faceDirection;
  vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
  return normalize( abs( fDet ) * surf_norm - vGrad );
}`)
        .replace('#include <map_fragment>', `
vec4 texel = texture2D( map, vMapUv );
float lumT = dot( texel.rgb, vec3(.2126,.7152,.0722) );
float mxT = max(texel.r, max(texel.g, texel.b)); float mnT = min(texel.r, min(texel.g, texel.b));
float satT = (mxT - mnT) / max(mxT, 1e-3);
int pidA = int(vPart + .5); int pidB = pidA; float pw = 0.; float refv = vRef;
if (pidA == 0) { pidB = 3; pw = 1. - smoothstep(.10, .30, satT); refv = mix(uRefUp, uRefLin, pw); }
else if (pidA == 5) { pidB = 6; pw = 1. - smoothstep(-.64, -.50, vON.y); }
float detA = uMatA[pidA].z, detB = uMatA[pidB].z;
float dT = clamp(lumT / max(refv, 1e-3), 0., 2.4);
vec3 colM = mix(uCol[pidA], uCol[pidB], pw);
float detMix = (vRef < 0.) ? 0. : mix(detA, detB, pw);
vec3 colR = colM * mix(1., dT, detMix);
// decalques
float swA = 0.; float heelA = 0.; float tonA = 0.;
vec3 swRGB = vec3(1.);
float sideK = smoothstep(.45, .72, abs(vON.z));
vec2 su = (vOP.xy - uSwC) / uSwS + .5;
vec4 swT = texture2D(tSw, clamp(su, 0., 1.));
float inSw = step(0., su.x) * step(su.x, 1.) * step(0., su.y) * step(su.y, 1.);
swA = swT.a * inSw * sideK * (1. - pw) * (pidA == 0 ? 1. : 0.) * uSwOn;
vec2 hu = vec2((vOP.z - uHeelC.x) / uHeelS.x, (vOP.y - uHeelC.y) / uHeelS.y) + .5;
vec4 heelT = texture2D(tHeel, clamp(hu, 0., 1.));
float inH = step(0., hu.x) * step(hu.x, 1.) * step(0., hu.y) * step(hu.y, 1.);
float heelOK = smoothstep(.15, .5, -vON.x) * step(vOP.x, -.5) * ((pidA == 0 || pidA == 7) ? 1. : 0.) * (1. - pw);
heelA = heelT.a * inH * heelOK * uHeelOn;
vec3 tp = vOP - uTonC; vec2 tu = vec2(-tp.z / uTonS.x, dot(tp, uTonH) / uTonS.y) + .5;
vec4 tonT = texture2D(tTon, clamp(tu, 0., 1.));
float inT = step(0., tu.x) * step(tu.x, 1.) * step(0., tu.y) * step(tu.y, 1.);
float tonOK = smoothstep(.55, .85, dot(normalize(vON), uTonN)) * ((pidA == 3 || (pidA == 0 && pw > .5)) ? 1. : 0.);
tonA = tonT.a * inT * tonOK * uTonOn;
float embA = max(heelA, tonA);
vec3 colF = mix(colR, uCol[2], swA);
colF = mix(colF, uThread * (heelA > tonA ? heelT.rgb : tonT.rgb), embA);
diffuseColor.rgb = colF;
float hDec = swA * .35 + embA * 1.0;
float grainC = mix(uMatA[pidA].w, uMatA[pidB].w, pw), grainF = mix(uMatB[pidA].w, uMatB[pidB].w, pw);
float nz1 = texture2D(tNoise, vMapUv * 70.).r, nz2 = texture2D(tNoise, vMapUv * 380.).r;
hDec += (nz1 - .5) * grainC * .55 + (nz2 - .5) * grainF * .8;
float normK = mix(uMatA[pidA].y, uMatA[pidB].y, pw);
float hlK = (uHL.x > -.5 && (abs(uHL.x - float(pidA)) < .5)) ? uHL.y : 0.;
`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float rgA = uMatA[pidA].x, rgB = uMatA[pidB].x;
float rtA = rgA < 0. ? roughnessFactor : rgA + (roughnessFactor - .5) * .12;
float rtB = rgB < 0. ? roughnessFactor : rgB + (roughnessFactor - .5) * .12;
roughnessFactor = clamp(mix(rtA, rtB, pw), .04, 1.);
roughnessFactor = mix(roughnessFactor, uSwMetal > .5 ? .28 : roughnessFactor, swA);
roughnessFactor = mix(roughnessFactor, .82, embA);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = mix(uMatB[pidA].z, uMatB[pidB].z, pw);
metalnessFactor = mix(metalnessFactor, uSwMetal * .92, swA);
metalnessFactor *= (1. - embA);`)
        .replace('#include <normal_fragment_maps>', nm + `
normal = perturbH( -vViewPosition, normal, vec2( dFdx(hDec), dFdy(hDec) ) * .22, faceDirection );`)
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_SHEEN
material.sheenColor = mix(vec3(1.), diffuseColor.rgb, .6) * mix(uMatB[pidA].x, uMatB[pidB].x, pw) * (1. - embA);
#endif
#ifdef USE_CLEARCOAT
material.clearcoat = mix(uMatB[pidA].y, uMatB[pidB].y, pw) * (1. - embA) * (1. - swA * .7);
#endif`)
        .replace('#include <opaque_fragment>', `
totalEmissiveRadiance += vec3(0.);
outgoingLight += diffuseColor.rgb * hlK * .22;
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'nikebyyou-v3';
  }

  // ---------- âncoras para as tags ----------
  setupAnchors(geo) {
    const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, comp = this.comp;
    const best = (filter, score) => { let bi = -1, bs = -1e9; for (let i = 0; i < n; i++) { if (!filter(i)) continue; const s = score(i); if (s > bs) { bs = s; bi = i; } } return bi; };
    const px = (i) => P.getX(i), py = (i) => P.getY(i), pz = (i) => P.getZ(i), ny = (i) => N.getY(i), nz = (i) => N.getZ(i);
    const A = {};
    A.cabedal = best((i) => comp[i] === 0 && pz(i) > 0.2 && nz(i) > 0.6 && this.sampleTex(i).s > 0.4, (i) => -Math.hypot(px(i) - 0.55, py(i) + 0.06));
    // overlay lateral (+z)
    A.overlay = best((i) => [5, 6, 7, 8].includes(comp[i]) && nz(i) > 0.5 && pz(i) > 0, (i) => pz(i) - Math.abs(px(i) - 0.05));
    A.swoosh = best((i) => comp[i] === 0 && nz(i) > 0.7 && pz(i) > 0, (i) => -Math.hypot(px(i) - (SW.c[0] + 0.12), py(i) - (SW.c[1] - 0.02)));
    A.forro = best((i) => comp[i] === 3, (i) => py(i) - Math.abs(pz(i)) * 0.5);
    A.cadarco = best((i) => comp[i] === 1 && pz(i) > -0.02, (i) => py(i) + (nz(i) > 0 ? 0.05 : 0) - Math.abs(px(i) - 0.1) * 0.4);
    A.entressola = best((i) => comp[i] === 2 && nz(i) > 0.7 && ny(i) > -0.3, (i) => -Math.hypot(px(i) - 0.55, py(i) + 0.4));
    A.sola = best((i) => comp[i] === 2 && ny(i) < -0.55 && ny(i) > -0.9 && pz(i) > 0.08, (i) => -Math.hypot(px(i) - 0.45, py(i) + 0.5));
    A.detalhes = best((i) => comp[i] === 4, (i) => py(i));
    this.anchors = {};
    for (const k in A) { const i = A[k]; this.anchors[k] = { p: new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)), n: new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i)) }; }

    // língua: normal média da parte alta
    let top = -9; for (let i = 0; i < n; i++) if (comp[i] === 3) top = Math.max(top, py(i));
    const sel = []; for (let i = 0; i < n; i++) if (comp[i] === 3 && py(i) > top - 0.16 && N.getY(i) > -0.2) sel.push(i);
    const c = new THREE.Vector3(), nn = new THREE.Vector3();
    sel.forEach((i) => { c.x += px(i); c.y += py(i); c.z += pz(i); nn.x += N.getX(i); nn.y += N.getY(i); nn.z += N.getZ(i); });
    c.multiplyScalar(1 / sel.length); nn.normalize();
    nn.z = 0; nn.normalize();
    this.tongue.c.copy(c); this.tongue.n.copy(nn);
    this.tongue.h.set(0, 0, 1).cross(nn).normalize(); // aponta "para cima" ao longo da língua
    if (this.tongue.h.y < 0) this.tongue.h.negate();
    this.tongue.s.set(0.25, 0.15);
    this.tongue.c.addScaledVector(this.tongue.h, -0.03);
  }

  // ---------- API ----------
  setColor(part, hex, animate = true) {
    const i = PART_IDS.indexOf(part); this.target[i].set(hex);
    if (!animate) { this.colors[i].copy(this.target[i]); this.U.uCol.value[i].copy(this.colors[i]); }
    if (part === 'swoosh') this.U.uCol.value[2].copy(this.colors[2]);
  }
  setMat(part, key) { this.matKeys[part] = key; this.applyMats(); }
  applyMats() {
    const base = { cabedal: 'mesh', overlay: 'couro', swoosh: 'estampado', forro: 'tecido', cadarco: 'tecido', entressola: 'mesh', sola: 'fosco', detalhes: 'fosco' };
    // entressola/sola: espuma usa textura própria (mesh = detalhe cheio); sola mais lisa
    PART_IDS.forEach((p, i) => {
      let k = this.matKeys[p] || base[p];
      if (p === 'swoosh') { this.U.uSwMetal.value = k === 'metal' ? 1 : 0; k = 'estampado'; }
      const m = MATS[k] || MATS.base;
      this.U.uMatA.value[i].set(...m.a); this.U.uMatB.value[i].set(...m.b);
    });
    // ajustes fixos das partes sem escolha de material
    const set = (p, a, b) => { const i = PART_IDS.indexOf(p); this.U.uMatA.value[i].set(...a); this.U.uMatB.value[i].set(...b); };
    set('cadarco', [0.85, 0.7, 0.8, 0], [0.15, 0, 0, 0.1]);
    set('entressola', [-1, 1, 1, 0], [0, 0, 0, 0]);
    set('sola', [0.72, 0.6, 0.55, 0], [0, 0.15, 0, 0]);
  }
  setSwoosh(on) { this.U.uSwOn.value = on ? 1 : 0; }
  setEmbroidery({ txt, place, thread, font }) {
    this.threadHex = thread; this.U.uThread.value.set(thread);
    const t = (txt || '').toUpperCase();
    drawStitch(this.cvHeel, t, font, 0.92); drawStitch(this.cvTon, t, font, 0.92);
    this.tHeel.needsUpdate = true; this.tTon.needsUpdate = true;
    this.U.uHeelOn.value = t && (place === 'calcanhar' || place === 'ambos') ? 1 : 0;
    this.U.uTonOn.value = t && (place === 'lingua' || place === 'ambos') ? 1 : 0;
  }
  highlight(part) { this.hl.id = part ? PART_IDS.indexOf(part) : null; this.hlTarget = part ? 1 : 0; }
  stopAuto() { this.orbit.auto = false; }

  goTo(v, dur = 1.1, ease = 'power3.inOut') {
    const o = this.orbit; o.auto = false; o.vy = o.vp = 0;
    // yaw mais curto
    let dy = (v.yaw - o.ty); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const gsap = window.gsap;
    const to = { ty: o.ty + dy, tp: v.pitch, tz: v.zoom ?? 1 };
    if (gsap) { gsap.killTweensOf(o); o.busy = true; gsap.to(o, { ...to, duration: dur, ease, onComplete: () => { o.busy = false; } }); }
    else Object.assign(o, to);
  }
  spin360() {
    const o = this.orbit; o.auto = false; o.vy = 0; const gsap = window.gsap;
    if (!gsap) return;
    gsap.killTweensOf(o); o.busy = true;
    gsap.to(o, { ty: o.ty + Math.PI * 2, tp: 0.12, tz: 1, duration: 2.6, ease: 'power3.inOut', onComplete: () => { o.busy = false; } });
  }
  zoomBy(k) { const o = this.orbit; o.tz = Math.min(2.2, Math.max(0.7, o.tz * k)); }

  intro() {
    const o = this.orbit; const gsap = window.gsap;
    o.ty = o.yaw = -2.6 - 3.0; o.tp = o.pitch = 0.1;
    o.busy = true;
    gsap.to(o, { ty: 0.0, duration: 2.4, ease: 'expo.out', onComplete: () => { o.busy = false; o.auto = true; } });
    gsap.fromTo(o, { zoom: 0.8, tz: 0.8 }, { zoom: 1, tz: 1, duration: 2.2, ease: 'power3.out' });
  }

  bindPointer() {
    const c = this.canvas, o = this.orbit; let sx = 0, sy = 0, lx = 0, ly = 0, moved = 0, pid = -1; const pts = new Map(); let pinch0 = 0, z0 = 1;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { o.drag = true; sx = lx = e.clientX; sy = ly = e.clientY; moved = 0; o.vy = o.vp = 0; o.auto = false; window.gsap && window.gsap.killTweensOf(o); o.busy = false; o.ty = o.yaw; o.tp = o.pitch; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = o.tz; }
    });
    c.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); o.tz = Math.min(2.2, Math.max(0.7, z0 * d / pinch0)); return; }
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      const touch = e.pointerType === 'touch';
      o.ty += dx * 0.0085; o.vy = dx * 0.0085;
      if (!touch) { o.tp = Math.max(-1.4, Math.min(1.05, o.tp + dy * 0.006)); o.vp = dy * 0.006; }
      o.idle = 0;
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size === 0) { o.drag = false; if (moved < 6) this.pick(e); }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 0.93 : 1.07); } }, { passive: false });
    c.addEventListener('dblclick', () => this.goTo(VIEWS.lateral));
  }

  pick(e) {
    if (!this.ready) return;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.camera);
    this.root.updateMatrixWorld(true);
    const hit = rc.intersectObject(this.mesh, false)[0];
    if (!hit) return;
    const f = hit.face, a = f.a, geo = this.mesh.geometry;
    let cat = this.partAttr[a];
    const s = this.sampleTex(a);
    const p = hit.point.clone(); this.mesh.worldToLocal(p);
    const nl = f.normal;
    if (cat === 0) {
      const su = [(p.x - SW.c[0]) / SW.s[0] + .5, (p.y - SW.c[1]) / SW.s[1] + .5];
      if (Math.abs(nl.z) > .5 && su[0] > 0 && su[0] < 1 && su[1] > 0 && su[1] < 1) {
        const cv = this.cvSw, px = cv.getContext('2d').getImageData(Math.floor(su[0] * cv.width), Math.floor((1 - su[1]) * cv.height), 1, 1).data;
        if (px[3] > 40 && this.U.uSwOn.value > .5) cat = 2; else if (s.s < 0.2) cat = 3;
      } else if (s.s < 0.2) cat = 3;
    }
    if (cat === 5 && nl.y < -0.6) cat = 6;
    this.pickCbs.forEach((cb) => cb(PART_IDS[cat], hit));
  }
  onPick(cb) { this.pickCbs.push(cb); }

  resize() {
    const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }

  fitDist() {
    const a = this.camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const side = a > 1.55 ? 1.3 : a > 1 ? 1.24 : 1.1;
    const dW = (SHOE_LEN * side) / (2 * t * a);
    const dH = (SHOE_LEN * 0.62) / (2 * t);
    return Math.max(dW, dH);
  }

  frame() {
    const dt = Math.min(0.05, this.clock.getDelta()), o = this.orbit;
    // cores
    const k = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < NP; i++) { this.colors[i].lerp(this.target[i], k); this.U.uCol.value[i].copy(this.colors[i]); }
    // realce da parte
    if (this.hl.id !== null) { this.U.uHL.value.set(this.hl.id, 0); }
    if (this.hlTarget !== undefined) { this.hl.v += ((this.hlTarget ?? 0) - this.hl.v) * (1 - Math.exp(-dt * 10)); this.U.uHL.value.set(this.hl.id ?? -1, this.hl.v * (0.6 + 0.4 * Math.sin(this.clock.elapsedTime * 4))); if (this.hlTarget === 0 && this.hl.v < 0.01) this.hl.id = null; }
    // órbita
    if (!o.busy) {
      if (!o.drag) {
        o.idle += dt;
        if (o.auto && o.idle > 0.0) o.ty += dt * 0.38;
        if (Math.abs(o.vy) > 0.0001) { o.ty += o.vy * 0.9; o.vy *= Math.exp(-dt * 3.2); }
        if (Math.abs(o.vp) > 0.0001) { o.tp = Math.max(-1.4, Math.min(1.05, o.tp + o.vp * 0.9)); o.vp *= Math.exp(-dt * 3.2); }
      }
    }
    const kk = o.drag ? 1 - Math.exp(-dt * 28) : 1 - Math.exp(-dt * 12);
    const direct = o.busy; // gsap já anima os alvos; aplica suave
    o.yaw += (o.ty - o.yaw) * (direct ? 1 - Math.exp(-dt * 40) : kk);
    o.pitch += (o.tp - o.pitch) * (direct ? 1 - Math.exp(-dt * 40) : kk);
    o.zoom += (o.tz - o.zoom) * (1 - Math.exp(-dt * 8));
    this.root.rotation.set(o.pitch, o.yaw, 0, 'XYZ');
    const d = this.fitDist() / o.zoom;
    this.camera.position.set(0, 0.05, d); this.camera.lookAt(0, 0, 0);
    // sombra
    const cp = Math.cos(o.pitch);
    this.shadow.material.opacity = 0.85 * Math.max(0, cp * cp * cp);
    this.shadow.rotation.z = o.yaw; // elipse acompanha a rotação
    const asp = 1 + (0) ;
    this.shadow.position.y = -this.hHalf * Math.max(.2, cp) - 0.05;
    this.renderer.render(this.scene, this.camera);
    if (this.onFrame) this.onFrame(dt);
  }

  // posições de tags na tela
  tagPositions() {
    const out = []; if (!this.ready) return out;
    this.root.updateMatrixWorld(true);
    const m = this.mesh.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), n = new THREE.Vector3();
    const camPos = this.camera.position;
    for (const id of PART_IDS) {
      const a = this.anchors[id]; if (!a) continue;
      v.copy(a.p).applyMatrix4(m); n.copy(a.n).applyMatrix3(nm).normalize();
      const toCam = camPos.clone().sub(v).normalize();
      const facing = n.dot(toCam);
      const p = v.clone().project(this.camera);
      out.push({ id, x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, f: facing });
    }
    return out;
  }

  // imagem para o pôster / resumo
  snapshot(w = 1400, h = 900, view = { yaw: -0.5, pitch: 0.16, zoom: 1.0 }) {
    const R = this.renderer, o = this.orbit;
    const save = { yaw: o.yaw, pitch: o.pitch, zoom: o.zoom, aspect: this.camera.aspect, size: R.getSize(new THREE.Vector2()), dpr: R.getPixelRatio() };
    const keep = this.colors.map((c) => c.clone());
    for (let i = 0; i < NP; i++) { this.colors[i].copy(this.target[i]); this.U.uCol.value[i].copy(this.target[i]); }
    R.setPixelRatio(1); R.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.root.rotation.set(view.pitch, view.yaw, 0, 'XYZ');
    const d = this.fitDist() / view.zoom; this.camera.position.set(0, 0.05, d); this.camera.lookAt(0, 0, 0);
    const sp = this.shadow.material.opacity; this.shadow.material.opacity = 0.85; this.shadow.rotation.z = view.yaw;
    R.render(this.scene, this.camera);
    const url = R.domElement.toDataURL('image/png');
    this.shadow.material.opacity = sp;
    for (let i = 0; i < NP; i++) { this.colors[i].copy(keep[i]); this.U.uCol.value[i].copy(keep[i]); }
    R.setPixelRatio(save.dpr); R.setSize(save.size.x, save.size.y, false); this.camera.aspect = save.aspect; this.camera.updateProjectionMatrix();
    return url;
  }
}
