/* Leonida em 3D, PRIMEIRA PESSOA (three.js r160 local). Cidade tropical ao pôr do sol, 9 bairros, missões em colunas de luz,
   carro do Duo (F), minimapa, GPS, procurado (viaturas-coruja, helicóptero, sirene suave). Tudo mesclado/instanciado para 60 fps. */
import * as THREE from 'three';

const G = window.G;
const { $ } = G;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(2026);
const C = h => new THREE.Color(h);
const mixC = (a, b, t) => C(a).lerp(C(b), t);

/* ---------- layout (metros). x leste, z sul. Origem no centro do QG ---------- */
const CELL = 200, AVW = 16, STW = 10, HALF = 300, BEACH = 32;
const cellCenter = d => ({ x: -CELL + d.col * CELL, z: -CELL + d.row * CELL });
const avLine = k => -HALF + k * CELL;

/* ---------- gerador de geometria mesclada ---------- */
class Mesh2 {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; this.vc = 0; }
  quad(a, b, c, d, n, c0, c1, uv) { // a,b embaixo, c,d em cima. c0 cor embaixo, c1 cor em cima
    const base = this.vc, vs = [a, b, c, d], cs = [c0, c0, c1, c1];
    for (let k = 0; k < 4; k++) { this.p.push(vs[k][0], vs[k][1], vs[k][2]); this.n.push(n[0], n[1], n[2]); this.c.push(cs[k].r, cs[k].g, cs[k].b); this.uv.push(uv[k][0], uv[k][1]); }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); this.vc += 4;
  }
  flat(x0, z0, x1, z1, y, col, uvs) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], col, col, uvs || [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  box(x0, y0, z0, x1, y1, z1, col, opt = {}) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0, top = opt.roof || this, ws = opt.ws || 9, hs = opt.hs || 8.4, uo = opt.uo || 0;
    const dark = col.clone().multiplyScalar(opt.bot === undefined ? .62 : opt.bot);
    const U = (len) => [[uo, 0], [uo + len / ws, 0], [uo + len / ws, h / hs], [uo, h / hs]];
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], dark, col, U(w));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], dark, col, U(w));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], dark, col, U(d));
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], dark, col, U(d));
    if (!opt.noTop) top.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], col, col, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.vc > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
}

/* ---------- texturas por canvas (preenchimento sólido) ---------- */
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, opt = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.aniso || 8; if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const FONT = '"Bungee","Nunito","Yu Gothic","Malgun Gothic",sans-serif';
function fitText(c, text, maxW, size, font) { let s = size; c.font = s + 'px ' + (font || FONT); while (c.measureText(text).width > maxW && s > 10) { s -= 2; c.font = s + 'px ' + (font || FONT); } return s; }
function neonText(c, text, x, y, maxW, size, col, glow) {
  fitText(c, text, maxW, size); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = glow || col; c.shadowBlur = size * .35; c.fillStyle = col; c.fillText(text, x, y); c.shadowBlur = 0; c.fillStyle = '#ffffff'; c.globalAlpha = .55; c.fillText(text, x, y); c.globalAlpha = 1;
}

const SIGNS = {
  es: ['TAPAS', 'CAFÉ', 'CERVEZA', 'HOTEL SOL', 'CHURROS', 'FARMACIA'], fr: ['BOULANGERIE', 'CAFÉ DE PARIS', 'FROMAGE', 'PÂTISSERIE', 'BISTRO', 'LIBRAIRIE'],
  de: ['BIERHAUS', 'BRATWURST', 'BAHNHOF', 'APOTHEKE', 'BÄCKEREI', 'KINO'], it: ['PIZZERIA', 'GELATO', 'TRATTORIA', 'CAFFÈ', 'OSTERIA', 'FARMACIA'],
  jp: ['ラーメン', 'RAMEN', 'すし', 'SUSHI', '居酒屋', 'カフェ'], kr: ['김치', 'KIMCHI', '노래방', '카페', '치킨', '편의점'],
  en: ['TEA ROOMS', 'FISH & CHIPS', 'PUB', 'BOOKSHOP', 'HOTEL', 'BAKERY'], hub: ['DUO FM', 'FLIPERAMA', 'LEARN', 'STREAK', 'XP', 'CORUJA'], shop: ['DUO MOTORS', 'AUTO', 'CARROS', 'SEMINOVOS', 'OFICINA', 'TURBO']
};
let signAtlas, signRects = {}; // por distrito: lista de [u0,v0,u1,v1]
function buildSignAtlas() {
  const c = cvs(2048, 2048), x = c.getContext('2d'); x.fillStyle = '#0e0526'; x.fillRect(0, 0, 2048, 2048);
  let slot = 0;
  G.districts.forEach(d => {
    signRects[d.id] = [];
    SIGNS[d.id].forEach((t, k) => {
      const col = slot % 4, row = Math.floor(slot / 4), X = col * 512, Y = row * 128; slot++;
      const neon = k % 2 ? d.c2 : d.neon;
      x.fillStyle = '#12062e'; rr(x, X + 4, Y + 4, 504, 120, 18); x.fill();
      x.strokeStyle = neon; x.lineWidth = 6; x.shadowColor = neon; x.shadowBlur = 16; rr(x, X + 8, Y + 8, 496, 112, 16); x.stroke(); x.shadowBlur = 0;
      neonText(x, t, X + 256, Y + 66, 450, 70, '#ffffff', neon);
      signRects[d.id].push([X / 2048, 1 - (Y + 128) / 2048, (X + 512) / 2048, 1 - Y / 2048]);
    });
  });
  signAtlas = tex(c, { aniso: 8 });
}

function flagCanvas(c, code, x, y, w, h) { const im = G.flagImg[code]; if (im && im.width) { c.drawImage(im, x, y, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(x, y, w, h); } }
function splitName(name) { const w = name.split(' '); if (w.length === 3) return [w[0] + ' ' + w[1], w[2]]; if (w.length === 2) return w; return [name]; }
function pillarTexture(d) {
  const c = cvs(512, 960), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, '#1d0a40'); g.addColorStop(1, '#0c0322'); x.fillStyle = g; x.fillRect(0, 0, 512, 960);
  x.strokeStyle = d.neon; x.lineWidth = 18; x.shadowColor = d.neon; x.shadowBlur = 26; rr(x, 20, 20, 472, 920, 40); x.stroke(); x.shadowBlur = 0;
  if (d.code) flagCanvas(x, d.code, 56, 70, 400, 267);
  const ls = d.name.split(' '); ls.forEach((l, i) => neonText(x, l, 256, 420 + i * 112, 450, 104, '#ffffff', d.neon));
  neonText(x, d.lang.toUpperCase(), 256, 420 + ls.length * 112 + 36, 420, 52, d.c2, d.c2);
  x.strokeStyle = d.c2; x.lineWidth = 8; x.beginPath(); x.moveTo(80, 890); x.lineTo(432, 890); x.stroke();
  return tex(c);
}
function archTexture(left, right, flip) {
  const c = cvs(1024, 256), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#1d0a40'); g.addColorStop(1, '#0c0322'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = '#ff3d9a'; x.lineWidth = 10; x.shadowColor = '#ff3d9a'; x.shadowBlur = 20; rr(x, 10, 10, 1004, 236, 28); x.stroke(); x.shadowBlur = 0;
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(512, 36); x.lineTo(512, 220); x.stroke();
  [[left, 0, '◀'], [right, 512, '▶']].forEach(([d, X, ar]) => {
    if (!d) return; if (d.code) flagCanvas(x, d.code, X + 50, 70, 120, 80);
    const ls = splitName(d.name); ls.forEach((l, i) => neonText(x, l, X + (d.code ? 330 : 256), 128 + (i - (ls.length - 1) / 2) * 62, 300, 52, '#ffffff', d.neon));
    neonText(x, d.lang.toUpperCase(), X + 256, 222, 300, 22, d.c2, d.c2);
    x.fillStyle = d.neon; x.font = '36px ' + FONT; x.textAlign = 'center'; x.fillText(ar, X + (X ? 478 : 36), 128);
  });
  return tex(c, { aniso: 4 });
}

/* ---------- estado ---------- */
let renderer, scene, camera, sky, skyMat, stars, sea, glitter, sunDir;
let ready = false, running = false, last = 0, time = 0, locked = false;
const markers = [], agents = [], chasers = [], colliders = [], palmSpots = [];
const P = { x: -200, z: 244, y: 0, vy: 0, body: 0, yaw: 0, pitch: -.2, vx: 0, vz: 0, bob: 0, roll: 0, car: false, speed: 0 };
const car = { x: -186, z: 248, yaw: Math.PI / 2, v: 0, steer: 0, group: null, wheelNode: null };
let camMode = (() => { try { return localStorage.getItem('duolingo-vi:cam') === 'fp' ? 'fp' : 'tp'; } catch (e) { return 'tp'; } })(); let duo = null, snapCam = true; const tpPos = new THREE.Vector3();
const keys = {}; let sim = null, nearM = null, nearCar = false, zoneId = null, objective = null, dragging = false, chaseCd = 8, idleT = 0, shakeT = 0;
let heli = null, spot = null, beam = null, redL, bluL, hemi, sun, bobAmp = 0, pr = 1, ftAvg = 8, ftN = 0;
let miniBase, mctx;
const mkMats = {};
const BLD = []; // para minimapa

/* ---------- construção do mundo ---------- */
async function build() {
  try { await Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('900 20px Nunito')]); } catch (e) { }
  await Promise.all(Object.values(G.flagImg).map(i => i.decode ? i.decode().catch(() => { }) : 0));

  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
  pr = Math.min(devicePixelRatio || 1, 1.5); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe0508f, 60, 520); scene.background = C(0xe0508f);
  camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .1, 1800); camera.rotation.order = 'YXZ'; scene.add(camera);
  sunDir = new THREE.Vector3(-.5, .13, -.85).normalize();

  hemi = new THREE.HemisphereLight(0xffa0c8, 0x3a1a66, 1.15); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xff9a5a, 1.7); sun.position.copy(sunDir).multiplyScalar(100); scene.add(sun);
  redL = new THREE.PointLight(0xff2244, 0, 0, 2); bluL = new THREE.PointLight(0x2266ff, 0, 0, 2); scene.add(redL, bluL);

  buildSky(); buildSea(); buildSignAtlas();
  buildCity(); buildMarkers(); buildTraffic(); buildHeli(); buildPlayerCar(); buildDuo(); placeDuo(); buildMini();
  const d = G.districts; // pilares
  ready = true;
}

function buildSky() {
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: sunDir } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun;
      vec3 ramp(float h){
        vec3 c0=vec3(1.0,.80,.36), c1=vec3(1.0,.40,.42), c2=vec3(.92,.16,.58), c3=vec3(.42,.10,.66), c4=vec3(.07,.02,.2);
        vec3 c=mix(c0,c1,smoothstep(0.0,.07,h)); c=mix(c,c2,smoothstep(.07,.2,h)); c=mix(c,c3,smoothstep(.2,.42,h)); c=mix(c,c4,smoothstep(.42,.9,h)); return c; }
      void main(){
        vec3 d = normalize(vD); float h = max(d.y, 0.0);
        vec3 col = ramp(h);
        if (d.y < 0.0) col = mix(ramp(0.0), vec3(.88,.31,.56), smoothstep(0.0,-.2,d.y));
        float ang = acos(clamp(dot(d, normalize(uSun)),-1.,1.));
        col += vec3(1.0,.45,.3) * exp(-ang*5.0) * .55 + vec3(1.0,.8,.4) * exp(-ang*14.0) * .5;
        float r = .115;
        if (ang < r) {
          float t = clamp((uSun.y/length(uSun) - d.y)/(2.0*r*.9) + .5, 0., 1.); // 0 topo, 1 base
          vec3 sc = mix(vec3(1.0,.93,.45), vec3(1.0,.28,.62), smoothstep(.1,.95,t));
          float band = fract(t*11.0); float cut = (t > .45) ? step(band, (t-.45)*1.15) : 0.0;
          col = mix(col, sc, (1.0-cut) * smoothstep(r, r-.006, ang));
        }
        gl_FragColor = vec4(col,1.0);
      }`
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), skyMat); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = R(), v = Math.pow(R(), .8) * .95 + .05, a = u * TAU, rr_ = Math.sqrt(1 - v * v); pos[i * 3] = Math.cos(a) * rr_ * 900; pos[i * 3 + 1] = v * 900; pos[i * 3 + 2] = Math.sin(a) * rr_ * 900; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.frustumCulled = false; scene.add(stars);
}

function buildSea() {
  const c = cvs(256, 256), x = c.getContext('2d'); x.fillStyle = '#1a2d86'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { x.strokeStyle = R() < .5 ? 'rgba(120,210,255,.35)' : 'rgba(255,110,200,.3)'; x.lineWidth = 1 + R() * 2; const a = R() * 256, b = R() * 256, l = 8 + R() * 22; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b); x.stroke(); }
  const t = tex(c, { repeat: true }); t.repeat.set(70, 70);
  sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ map: t, color: 0xb0b8ff })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.6; scene.add(sea); sea.userData.t = t;
  const gc = cvs(64, 256), gx = gc.getContext('2d'); const gg = gx.createLinearGradient(0, 0, 0, 256); gg.addColorStop(0, 'rgba(255,230,120,0)'); gg.addColorStop(.5, 'rgba(255,170,90,.55)'); gg.addColorStop(1, 'rgba(255,230,120,.95)');
  gx.fillStyle = gg; gx.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) { gx.fillStyle = 'rgba(255,255,255,' + (.2 + R() * .5) + ')'; gx.fillRect(R() * 64, R() * 256, 2 + R() * 12, 2); }
  glitter = new THREE.Mesh(new THREE.PlaneGeometry(260, 1500), new THREE.MeshBasicMaterial({ map: tex(gc, { aniso: 2 }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glitter.rotation.x = -Math.PI / 2; glitter.rotation.z = Math.atan2(sunDir.x, sunDir.z) + Math.PI; glitter.position.y = -.3; glitter.renderOrder = 1; scene.add(glitter);
}

function addLamp(arr, x, z) { arr.push([x, z]); }

function buildCity() {
  const walls = new Mesh2(), roofs = new Mesh2(), ground = new Mesh2(), neon = new Mesh2(), signs = new Mesh2(), plazaM = new Mesh2();
  const lamps = [];
  const asphalt = C(0x2b2250), sideCol = C(0x5a4a8a);
  const L = HALF;
  // chão base: asfalto + areia + praia
  ground.flat(-L - BEACH - 8, -L - BEACH - 8, L + BEACH + 8, L + BEACH + 8, -.05, C(0xf0c68a));
  ground.flat(-L, -L, L, L, 0, asphalt);
  // avenidas
  const stripeY = C(0xffc800), stripeW = C(0xf0e8ff), edge = C(0xff3d9a);
  for (let k = 0; k < 4; k++) {
    const a = avLine(k);
    // linhas centrais tracejadas
    for (let t = -L; t < L; t += 8) { neon.flat(a - .15, t, a + .15, t + 4, .05, stripeY); neon.flat(-L + 0, 0, 0, 0, 0, stripeY); }
    for (let t = -L; t < L; t += 8) neon.flat(t, a - .15, t + 4, a + .15, .05, stripeY);
    // bordas neon rosa
    neon.flat(a - AVW / 2, -L, a - AVW / 2 + .22, L, .06, edge); neon.flat(a + AVW / 2 - .22, -L, a + AVW / 2, L, .06, edge);
    neon.flat(-L, a - AVW / 2, L, a - AVW / 2 + .22, .06, edge); neon.flat(-L, a + AVW / 2 - .22, L, a + AVW / 2, .06, edge);
  }
  // faixas de pedestre nos cruzamentos
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const cx = avLine(i), cz = avLine(j);
    for (let s = -6; s <= 6; s += 2) {
      neon.flat(cx + s - .5, cz - AVW / 2 - 5, cx + s + .5, cz - AVW / 2 - 2, .05, stripeW); neon.flat(cx + s - .5, cz + AVW / 2 + 2, cx + s + .5, cz + AVW / 2 + 5, .05, stripeW);
      neon.flat(cx - AVW / 2 - 5, cz + s - .5, cx - AVW / 2 - 2, cz + s + .5, .05, stripeW); neon.flat(cx + AVW / 2 + 2, cz + s - .5, cx + AVW / 2 + 5, cz + s + .5, .05, stripeW);
    }
  }

  const sd = []; // lotes para letreiros
  G.districts.forEach(d => {
    const { x: cx, z: cz } = cellCenter(d);
    const ground0 = mixC(d.c1, '#2a1c55', .72), side = mixC(d.c1, '#50408a', .5);
    // ruas internas
    ground.flat(cx - 92, cz - STW / 2, cx + 92, cz + STW / 2, .01, asphalt); ground.flat(cx - STW / 2, cz - 92, cx + STW / 2, cz + 92, .01, asphalt);
    for (let t = -90; t < 90; t += 6) { neon.flat(cx + t, cz - .1, cx + t + 3, cz + .1, .05, C(0xffffff).multiplyScalar(.7)); neon.flat(cx - .1, cz + t, cx + .1, cz + t + 3, .05, C(0xffffff).multiplyScalar(.7)); }
    // quarteirões
    const pal = [C(d.c1), C(d.c2), mixC(d.c1, '#ffffff', .4), mixC(d.c2, '#ffffff', .35), mixC(d.c1, '#2a1650', .35), C(0xe9defa)];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const bx0 = sx < 0 ? cx - 92 : cx + STW / 2, bx1 = sx < 0 ? cx - STW / 2 : cx + 92, bz0 = sz < 0 ? cz - 92 : cz + STW / 2, bz1 = sz < 0 ? cz - STW / 2 : cz + 92;
      walls.box(bx0, 0, bz0, bx1, .25, bz1, side, { noTop: true });
      ground.flat(bx0, bz0, bx1, bz1, .26, d.id === 'hub' ? C(0x1c8c48) : ground0);
      // palmeiras nas calçadas
      palmSpots.push([bx0 + 3, bz0 + 3], [bx1 - 3, bz1 - 3], [(bx0 + bx1) / 2, bz0 + 3], [bx0 + 3, (bz0 + bz1) / 2]);
      if (d.id === 'hub') { palmSpots.push([bx0 + 25, bz0 + 25], [bx1 - 25, bz1 - 25], [bx0 + 25, bz1 - 25], [bx1 - 25, bz0 + 25], [(bx0 + bx1) / 2, (bz0 + bz1) / 2]); continue; }
      // lotes 2x2
      const gap = 4, inset = 3, lw = (bx1 - bx0 - 2 * inset - gap) / 2, ld = (bz1 - bz0 - 2 * inset - gap) / 2;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const fx = .78 + R() * .22, fz = .78 + R() * .22;
        const x0 = bx0 + inset + a * (lw + gap) + (a ? 0 : lw * (1 - fx)) * 0, z0 = bz0 + inset + b * (ld + gap);
        const w = lw * fx, dd = ld * fz, ox = x0 + (a ? (lw - w) : 0), oz = z0 + (b ? (ld - dd) : 0);
        const tall = R() < .16; const H = tall ? 38 + R() * 26 : 10 + R() * 22;
        const col = pal[Math.floor(R() * pal.length)].clone();
        walls.box(ox, .25, oz, ox + w, H, oz + dd, col, { roof: roofs, uo: R() });
        colliders.push([ox - .4, oz - .4, ox + w + .4, oz + dd + .4]);
        BLD.push([ox, oz, w, dd, d]);
        // neon no topo
        if (R() < .5) { const nc = C(R() < .5 ? d.neon : d.c2); const y = H + .01, t = .35; neon.box(ox, y, oz, ox + w, y + t, oz + t, nc, { noTop: false }); neon.box(ox, y, oz + dd - t, ox + w, y + t, oz + dd, nc); neon.box(ox, y, oz, ox + t, y + t, oz + dd, nc); neon.box(ox + w - t, y, oz, ox + w, y + t, oz + dd, nc); }
        // letreiro: face voltada para a rua mais próxima
        if (R() < .85) {
          const faceX = R() < .5, sgnx = a ? 1 : -1, sgnz = b ? 1 : -1; // lote a=0 fica no lado leste/oeste do quarteirão
          const lot = { d, ox, oz, w, dd, H, faceX, sgnx: (sx < 0 ? (a ? 1 : -1) : (a ? 1 : -1)), sgnz: (b ? 1 : -1) };
          sd.push({ d, ox, oz, w, dd, H, faceX, side: faceX ? (a ? 1 : -1) : (b ? 1 : -1) });
        }
        // janelas no térreo neon
      }
    }
    // praça central
    plazaM.flat(cx - 13, cz - 13, cx + 13, cz + 13, .27, mixC(d.c1, '#3a2870', .45));
    const rim = C(d.neon);
    neon.box(cx - 13, .27, cz - 13, cx + 13, .5, cz - 12.6, rim); neon.box(cx - 13, .27, cz + 12.6, cx + 13, .5, cz + 13, rim); neon.box(cx - 13, .27, cz - 13, cx - 12.6, .5, cz + 13, rim); neon.box(cx + 12.6, .27, cz - 13, cx + 13, .5, cz + 13, rim);
    // lampadas ao longo das ruas internas
    for (const o of [-60, -30, 30, 60]) { lamps.push([cx + o, cz - 6.5], [cx + o, cz + 6.5], [cx - 6.5, cz + o], [cx + 6.5, cz + o]); }
  });
  // lampadas nas avenidas
  for (let k = 0; k < 4; k++) for (let t = -L + 20; t < L; t += 40) { lamps.push([t, avLine(k) - 10], [avLine(k) + 10, t]); palmSpots.push([t + 10, avLine(k) + 11], [avLine(k) - 11, t + 20]); }
  // palmeiras na praia
  for (let i = 0; i < 90; i++) { const s = Math.floor(R() * 4), t = -L + 10 + R() * (2 * L - 20), o = L + 6 + R() * 18; palmSpots.push(s === 0 ? [t, -o] : s === 1 ? [t, o] : s === 2 ? [-o, t] : [o, t]); }

  // materiais de parede/janela
  const wc = cvs(256, 256), wx = wc.getContext('2d'); wx.fillStyle = '#ffffff'; wx.fillRect(0, 0, 256, 256);
  const ec = cvs(256, 256), ex = ec.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const X = i * 64 + 12, Y = j * 64 + 12; wx.fillStyle = '#3a2b66'; wx.fillRect(X, Y, 40, 38); wx.fillStyle = '#6a5aa0'; wx.fillRect(X, Y, 40, 6);
    if (R() < .58) { ex.fillStyle = ['#ffd96a', '#ff8ad0', '#7be7ff', '#ffb870'][Math.floor(R() * 4)]; ex.fillRect(X + 2, Y + 2, 36, 34); }
  }
  const wt = tex(wc, { repeat: true }), et = tex(ec, { repeat: true });
  const wallMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: wt, emissive: 0xffffff, emissiveMap: et, emissiveIntensity: 1.1 });
  const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // vertex colors dos neons devem ficar brilhantes: escala 1
  [[walls, wallMat], [roofs, roofMat], [ground, groundMat], [plazaM, groundMat]].forEach(([m, mat]) => { const me = new THREE.Mesh(m.build(), mat); me.frustumCulled = false; scene.add(me); });
  const nm = new THREE.Mesh(neon.build(), neonMat); nm.frustumCulled = false; scene.add(nm);

  // letreiros em fachadas
  const sg = new Mesh2(); sg.quadsUV = [];
  sd.forEach(s => {
    const rects = signRects[s.d.id], r = rects[Math.floor(R() * rects.length)], W = 8, Hh = 2, y = 5 + R() * Math.min(10, s.H - 8);
    if (s.H < 10) return;
    const off = .12, u = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], white = C(0xffffff);
    let a, b, c, d2, n;
    if (s.faceX) { const x = s.side > 0 ? s.ox + s.w + off : s.ox - off, zc = s.oz + s.dd / 2 + (R() - .5) * (s.dd - W) * .6; const z0 = zc - W / 2, z1 = zc + W / 2;
      if (s.side > 0) { a = [x, y, z1]; b = [x, y, z0]; c = [x, y + Hh, z0]; d2 = [x, y + Hh, z1]; n = [1, 0, 0]; } else { a = [x, y, z0]; b = [x, y, z1]; c = [x, y + Hh, z1]; d2 = [x, y + Hh, z0]; n = [-1, 0, 0]; } }
    else { const z = s.side > 0 ? s.oz + s.dd + off : s.oz - off, xc = s.ox + s.w / 2 + (R() - .5) * (s.w - W) * .6; const x0 = xc - W / 2, x1 = xc + W / 2;
      if (s.side > 0) { a = [x0, y, z]; b = [x1, y, z]; c = [x1, y + Hh, z]; d2 = [x0, y + Hh, z]; n = [0, 0, 1]; } else { a = [x1, y, z]; b = [x0, y, z]; c = [x0, y + Hh, z]; d2 = [x1, y + Hh, z]; n = [0, 0, -1]; } }
    sg.quad(a, b, c, d2, n, white, white, u);
  });
  const sm = new THREE.Mesh(sg.build(), new THREE.MeshBasicMaterial({ map: signAtlas, vertexColors: true })); sm.frustumCulled = false; scene.add(sm);

  // postes de luz (instanciado)
  const lg = new THREE.CylinderGeometry(.12, .16, 7, 5); lg.translate(0, 3.5, 0);
  const lamp = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ color: 0x3a2d66 }), lamps.length);
  const hg = new THREE.SphereGeometry(.55, 8, 6); const head = new THREE.InstancedMesh(hg, new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), lamps.length);
  const m4 = new THREE.Matrix4();
  lamps.forEach((l, i) => { m4.makeTranslation(l[0], 0, l[1]); lamp.setMatrixAt(i, m4); m4.makeTranslation(l[0], 7.3, l[1]); head.setMatrixAt(i, m4); });
  scene.add(lamp, head);

  buildPalms(); buildLandmarks(); buildArches();
  // colisão da praça (pilar)
  G.districts.forEach(d => { const { x, z } = cellCenter(d); if (d.id === 'hub') colliders.push([x - 9.5, z - 9.5, x + 9.5, z + 9.5]); else colliders.push([x - 8.4, z - 1.2, x + 8.4, z + 1.2], [x - 1.2, z - 8.4, x + 1.2, z + 8.4]); });
}

function buildPalms() {
  const m = new Mesh2(); const trunk = C(0x6b4226), tr2 = C(0x8a5a30), H = 9;
  // tronco curvo (6 segmentos, 5 lados)
  const seg = 6; let prev = null;
  for (let s = 0; s <= seg; s++) {
    const t = s / seg, r = lerp(.32, .16, t), cx = Math.sin(t * 1.3) * 1.1, y = t * H, ring = [];
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ring.push([cx + Math.cos(a) * r, y, Math.sin(a) * r]); }
    if (prev) for (let k = 0; k < 5; k++) { const k2 = (k + 1) % 5; const a0 = prev[k], a1 = prev[k2], b1 = ring[k2], b0 = ring[k]; const nx = Math.cos((k + .5) / 5 * TAU), nz = Math.sin((k + .5) / 5 * TAU); m.quad(a0, a1, b1, b0, [nx, 0, nz], s % 2 ? trunk : tr2, s % 2 ? trunk : tr2, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    prev = ring;
  }
  // folhas: 8 folhas arqueadas, faixas duplas (double sided via duas faces)
  const topX = Math.sin(1.3) * 1.1, g1 = C(0x14a64a), g2 = C(0x0b7a38), g3 = C(0x7cf08a);
  for (let f = 0; f < 8; f++) {
    const a = f / 8 * TAU + .2, ca = Math.cos(a), sa = Math.sin(a), len = 5.4, segs = 4; let pl = null;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, out = t * len, y = H + Math.sin(t * 1.6) * 1.6 - t * t * 2.6, w = .85 * Math.sin((1 - t * .85) * 1.4) + .06;
      const px = topX + ca * out, pz = sa * out, nx = -sa * w, nz = ca * w; const cur = [[px + nx, y, pz + nz], [px - nx, y, pz - nz]];
      if (pl) { const col = (f % 2 ? g1 : g2).clone().lerp(g3, t * .4); for (const flip of [0, 1]) { const A = pl[0], B = pl[1], Cc = cur[1], D = cur[0]; if (!flip) m.quad(A, B, Cc, D, [0, 1, 0], col, col, [[0, 0], [1, 0], [1, 1], [0, 1]]); else m.quad(B, A, D, Cc, [0, -1, 0], col, col, [[0, 0], [1, 0], [1, 1], [0, 1]]); } }
      pl = cur;
    }
  }
  const spots = palmSpots.filter(([x, z]) => !(Math.abs(x) < 3 && Math.abs(z) < 3)); // evita bloquear spawn
  const im = new THREE.InstancedMesh(m.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach(([x, z], i) => { q.setFromAxisAngle(up, R() * TAU); const k = .85 + R() * .45; s.set(k, k, k); p.set(x, x < -HALF - 2 || x > HALF + 2 || z < -HALF - 2 || z > HALF + 2 ? -.05 : .25, z); m4.compose(p, q, s); im.setMatrixAt(i, m4); });
  im.frustumCulled = false; scene.add(im);
}

function buildLandmarks() {
  // pilares de bairro com placa 4 faces + anel neon; hub: fonte + Duo gigante; loja: carros de vitrine
  G.districts.forEach(d => {
    const { x, z } = cellCenter(d); const g = new THREE.Group(); g.position.set(x, 0, z);
    if (d.id === 'hub') {
      const fm = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.6, .9, 28), new THREE.MeshLambertMaterial({ color: 0x6a4ad0 })); fm.position.y = .75; g.add(fm);
      const wm = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, .1, 28), new THREE.MeshBasicMaterial({ color: 0x2bb7f6 })); wm.position.y = 1.2; g.add(wm); g.userData.water = wm;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 2.4, 16), new THREE.MeshLambertMaterial({ color: 0xff3d9a })); ped.position.y = 1.5; g.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(10, .22, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff5fc2 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.4; g.add(ring);
      const t = new THREE.TextureLoader().load('assets/duo-base.png'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(10, 12.7), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 })); sp.position.y = 9.4; g.add(sp); g.userData.billboard = sp;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: pillarSignStrip(d), transparent: true })); sg.position.y = 17; g.add(sg); g.userData.strip = sg;
    } else {
      const t = pillarTexture(d); const side = new THREE.MeshBasicMaterial({ color: 0x14062e }); const face = new THREE.MeshBasicMaterial({ map: t });
      for (const rot of [0, Math.PI / 2]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(16, 30, 1.6), [side, side, side, side, face, face]); pil.position.y = 15; pil.rotation.y = rot; g.add(pil); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(9.2, .35, 6, 36), new THREE.MeshBasicMaterial({ color: C(d.neon) })); ring.rotation.x = Math.PI / 2; ring.position.y = 30.6; g.add(ring); g.userData.ring = ring;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(9.2, .25, 6, 36), new THREE.MeshBasicMaterial({ color: C(d.c2) })); ring2.rotation.x = Math.PI / 2; ring2.position.y = .6; g.add(ring2);
      if (d.id === 'shop') [[-8, 0xff3d9a], [8, 0x58cc02]].forEach(([dx, col]) => { const c = makeCar(col, true); c.position.set(dx, .27, 8); c.rotation.y = dx > 0 ? .5 : -.5; g.add(c); });
    }
    scene.add(g); (buildLandmarks.list = buildLandmarks.list || []).push(g);
  });
}
function pillarSignStrip(d) { const c = cvs(1024, 256), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#1d0a40'); g.addColorStop(1, '#0c0322'); x.fillStyle = g; rr(x, 6, 6, 1012, 244, 30); x.fill(); x.strokeStyle = '#ff3d9a'; x.lineWidth = 10; x.shadowColor = '#ff3d9a'; x.shadowBlur = 18; rr(x, 10, 10, 1004, 236, 28); x.stroke(); x.shadowBlur = 0; neonText(x, 'QG DO DUO', 512, 112, 900, 110, '#ffffff', '#ff5fc2'); neonText(x, 'ESTUDE. DESPISTE A CORUJA.', 512, 206, 900, 36, '#ffd96a', '#ffd96a'); return tex(c); }

function buildArches() {
  const dn = id => G.districts.find(d => d.col === id[0] && d.row === id[1]);
  const pillM = new THREE.MeshLambertMaterial({ color: 0x2a1c55 }), neonM = new THREE.MeshBasicMaterial({ color: 0xff3d9a });
  const geo = new THREE.BoxGeometry(1.6, 9, 1.6), beam = new THREE.BoxGeometry(24, .9, 1.6), plane = new THREE.PlaneGeometry(20, 5);
  const mk = (x, z, alongX, A, B) => { // alongX: avenida corre no eixo x (borda horizontal), A norte, B sul | senão A oeste, B leste
    const g = new THREE.Group(); g.position.set(x, 0, z); if (!alongX) g.rotation.y = Math.PI / 2;
    // g local: avenida corre ao longo de x local? não: o arco atravessa a avenida, pilares ficam nos lados da pista
    const p1 = new THREE.Mesh(geo, pillM), p2 = new THREE.Mesh(geo, pillM); p1.position.set(0, 4.5, -12); p2.position.set(0, 4.5, 12);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .9, 25.6), neonM); top.position.y = 9.4;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.7, .25, 24), new THREE.MeshBasicMaterial({ color: 0xffc800 })); trim.position.y = 8.85;
    g.add(p1, p2, top, trim);
    // placa: duas faces. Local: eixo da avenida = x local (viaja ao longo de x); lados = z local
    // vista de -x (olhando +x): esquerda = -z... definimos pelo mundo abaixo
    const faces = [[-1, 0], [1, 0]]; // normal local x
    faces.forEach(([nx]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: null }));
      m.position.set(nx * .95, 12.4, 0); m.rotation.y = nx > 0 ? Math.PI / 2 : -Math.PI / 2; m.userData.nx = nx; g.add(m);
    });
    scene.add(g); return g;
  };
  // bordas horizontais (avenidas ao longo de x) em z = avLine(1|2), entre linhas de células
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const A = dn([c, r]), B = dn([c, r + 1]); // A norte, B sul
    const g = mk(-CELL + c * CELL, avLine(r + 1), true, A, B);
    // arco cruza a avenida? avenida corre em x; viajantes passam ao longo de x, então o arco fica transversal: pilares em z = +-12, rotação para que a placa olhe ao longo de x
    g.rotation.y = 0; // local x = mundo x
    g.children.filter(m => m.userData.nx).forEach(m => {
      const nx = m.userData.nx; // visto de nx<0 (oeste, olhando leste): norte à esquerda; visto de leste: sul à esquerda
      m.material.map = nx < 0 ? archTexture(A, B) : archTexture(B, A); m.material.needsUpdate = true;
    });
  }
  // bordas verticais (avenidas ao longo de z) em x = avLine(1|2)
  for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
    const W = dn([c, r]), E = dn([c + 1, r]);
    const g = mk(avLine(c + 1), -CELL + r * CELL, false, W, E);
    g.rotation.y = Math.PI / 2; // local x -> mundo -z; local z -> mundo x
    // vista do lado local -x = mundo +z (sul olhando norte): esquerda=oeste; vista local +x = mundo -z (norte olhando sul): esquerda=leste
    g.children.filter(m => m.userData.nx).forEach(m => { const nx = m.userData.nx; m.material.map = nx < 0 ? archTexture(W, E) : archTexture(E, W); m.material.needsUpdate = true; });
  }
}


/* ---------- Duo 3D (visto de costas na terceira pessoa) ---------- */
function buildDuo() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const M = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .42 }), B = c => new THREE.MeshBasicMaterial({ color: c });
  const sph = new THREE.SphereGeometry(1, 22, 16);
  const green = M(0x58cc02), lime = M(0x89e219), dark = M(0x3d9a00), orange = M(0xff9600);
  const torso = new THREE.Mesh(sph, green); torso.scale.set(.54, .64, .47); torso.position.y = .84; body.add(torso);
  const head = new THREE.Mesh(sph, lime); head.scale.set(.56, .4, .48); head.position.y = 1.3; body.add(head);
  [-1, 1].forEach(sx => { const e = new THREE.Mesh(new THREE.ConeGeometry(.11, .3, 6), dark); e.position.set(sx * .3, 1.68, 0); e.rotation.z = -sx * .45; body.add(e); });
  [-1, 1].forEach(sx => { const w = new THREE.Mesh(sph, M(0xffffff)); w.scale.set(.15, .17, .06); w.position.set(sx * .2, 1.33, -.42); body.add(w); const pu = new THREE.Mesh(sph, B(0x14062e)); pu.scale.set(.06, .08, .03); pu.position.set(sx * .2, 1.33, -.475); body.add(pu); });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.1, .2, 8), orange); beak.rotation.x = -Math.PI / 2; beak.position.set(0, 1.2, -.52); body.add(beak);
  const lens = M(0x12062b), frame = B(0xff3d9a);
  [-1, 1].forEach(sx => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .17, .05), lens); l.position.set(sx * .2, 1.33, -.485); body.add(l);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(.33, .025, .06), frame); fr.position.set(sx * .2, 1.425, -.485); body.add(fr);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .78), frame); arm.position.set(sx * .45, 1.38, -.12); arm.rotation.y = -sx * .1; body.add(arm);
  });
  const br = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, .06), frame); br.position.set(0, 1.4, -.49); body.add(br);
  const jacket = new THREE.Mesh(sph, M(0xff3d9a)); jacket.scale.set(.56, .38, .49); jacket.position.y = .6; body.add(jacket);
  const jt = new THREE.Mesh(new THREE.TorusGeometry(.4, .06, 8, 22), M(0xb02dff)); jt.rotation.x = Math.PI / 2; jt.position.y = .95; jt.scale.set(1.05, 1, .9); body.add(jt);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(.28, .025, 6, 20, Math.PI), B(0xffc800)); chain.position.set(0, .98, -.3); chain.rotation.set(0, 0, Math.PI); body.add(chain);
  const pc = cvs(256, 256), px = pc.getContext('2d'); px.fillStyle = '#12062b'; px.beginPath(); px.arc(128, 128, 120, 0, TAU); px.fill(); px.strokeStyle = '#ffc800'; px.lineWidth = 14; px.stroke(); px.shadowColor = '#58cc02'; px.shadowBlur = 20; px.fillStyle = '#58cc02'; px.font = '900 150px Nunito'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText('D', 128, 136); px.shadowBlur = 0; px.fillStyle = '#ff3d9a'; px.font = '34px Bungee'; px.fillText('VI', 128, 214);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: tex(pc, { aniso: 4 }), transparent: true })); patch.position.set(0, .7, .478); body.add(patch);
  [0, 1, 2].forEach(i => [-1, 1].forEach(sx => { const f = new THREE.Mesh(new THREE.BoxGeometry(.2, .045, .03), dark); f.position.set(sx * .09, 1.36 - i * .13, .455 - i * .01); f.rotation.z = -sx * .55; body.add(f); }));
  const tail = new THREE.Group(); tail.position.set(0, .4, .42); body.add(tail);
  [-.5, 0, .5].forEach(r => { const t = new THREE.Mesh(sph, dark); t.scale.set(.1, .03, .32); t.rotation.set(-.35, r * .9, r); t.position.set(r * .22, 0, .16); tail.add(t); });
  const wings = [-1, 1].map(sx => { const w = new THREE.Group(); w.position.set(sx * .5, 1.02, .02); const m = new THREE.Mesh(sph, dark); m.scale.set(.1, .36, .22); m.position.set(sx * .05, -.3, 0); w.add(m); body.add(w); return w; });
  const phone = new THREE.Group(); const pb = new THREE.Mesh(new THREE.BoxGeometry(.1, .17, .02), M(0x12062b)); phone.add(pb); const ps = new THREE.Mesh(new THREE.PlaneGeometry(.085, .15), B(0x58cc02)); ps.position.z = -.012; ps.rotation.y = Math.PI; phone.add(ps);
  phone.position.set(.06, -.5, -.2); phone.rotation.set(-.5, 0, 0); wings[1].add(phone);
  const feet = [-1, 1].map(sx => { const f = new THREE.Mesh(sph, orange); f.scale.set(.17, .06, .24); f.position.set(sx * .2, .07, -.05); g.add(f); return f; });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), shadowMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; g.add(sh);
  g.visible = false; scene.add(g);
  duo = { g, body, wings, feet, tail, phone, shadow: sh, phase: 0, seated: false, amp: 0 };
}
function placeDuo() {
  if (!duo) return; const par = P.car ? car.group : scene; if (duo.g.parent !== par) par.add(duo.g);
  duo.g.visible = camMode === 'tp'; duo.seated = P.car;
  if (P.car) { duo.g.position.set(-.45, .78, .46); duo.g.rotation.set(0, 0, 0); duo.g.scale.setScalar(.7); duo.shadow.visible = false; } else { duo.g.scale.setScalar(1); duo.shadow.visible = true; }
  duo.phone.visible = !P.car;
}
function animDuo(dt, spd, air, run) {
  if (!duo || !duo.g.visible) return;
  const d = duo; d.phase += dt * (spd * 1.9 + .01); const target = clamp(spd / 5.6, 0, 1.5); d.amp = lerp(d.amp, d.seated ? 0 : target, Math.min(1, dt * 10));
  const A = d.amp, ph = d.phase, bt = time, fast = run && spd > 7;
  d.body.position.y = d.seated ? 0 : (air ? .06 : Math.abs(Math.sin(ph)) * .06 * A + Math.sin(bt * 2) * .008);
  d.body.rotation.z = d.seated ? 0 : Math.sin(ph) * .07 * A;
  d.body.rotation.x = d.seated ? 0 : -(fast ? .2 : .1) * Math.min(1, A) - (air ? .05 : 0);
  d.body.scale.y = 1 + Math.sin(bt * 2) * .012 * (1 - Math.min(1, A));
  d.tail.rotation.x = Math.sin(ph * 2) * .12 * A; d.tail.rotation.y = Math.sin(ph) * .2 * A;
  if (air) {
    d.feet.forEach((f, i) => { f.position.y = .2; f.position.z = -.05 + (i ? .12 : -.12); });
    d.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (1.0 + Math.sin(bt * 30) * .3); w.rotation.x = 0; });
  } else {
    d.feet.forEach((f, i) => { const o = i ? Math.PI : 0; f.position.z = -.05 + Math.sin(ph + o) * .3 * A; f.position.y = .07 + Math.max(0, Math.cos(ph + o)) * .15 * A; });
    d.wings.forEach((w, i) => { const sg = i ? -1 : 1; w.rotation.z = sg * (.12 + (fast ? .35 : .08) * A + Math.sin(bt * 1.5 + i) * .03); w.rotation.x = Math.sin(ph + (i ? 0 : Math.PI)) * .6 * A * (i ? .5 : 1); });
  }
}

/* ---------- carros ---------- */
const carGeo = {};
function makeCar(color, convertible, opts = {}) {
  const g = new THREE.Group();
  carGeo.body = carGeo.body || new THREE.BoxGeometry(1.9, .55, 4.2); carGeo.cab = carGeo.cab || new THREE.BoxGeometry(1.6, .5, 2.0); carGeo.wheel = carGeo.wheel || new THREE.CylinderGeometry(.38, .38, .3, 10).rotateZ(Math.PI / 2);
  carGeo.lamp = carGeo.lamp || new THREE.BoxGeometry(.5, .16, .08);
  const bm = new THREE.MeshLambertMaterial({ color }); const body = new THREE.Mesh(carGeo.body, bm); body.position.y = .62; g.add(body);
  if (!convertible) { const cab = new THREE.Mesh(carGeo.cab, new THREE.MeshLambertMaterial({ color: opts.cab || 0x1c1436 })); cab.position.set(0, 1.12, .25); g.add(cab); }
  else { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, .12), bm); sp.position.set(0, 1.0, .9); g.add(sp); }
  const wm = new THREE.MeshLambertMaterial({ color: 0x14102a });
  [[-.95, -1.35], [.95, -1.35], [-.95, 1.35], [.95, 1.35]].forEach(([x, z]) => { const w = new THREE.Mesh(carGeo.wheel, wm); w.position.set(x, .38, z); g.add(w); });
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), tl = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
  [-.55, .55].forEach(x => { const a = new THREE.Mesh(carGeo.lamp, hl); a.position.set(x, .72, -2.11); g.add(a); const b = new THREE.Mesh(carGeo.lamp, tl); b.position.set(x, .72, 2.11); g.add(b); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8), shadowMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = -.2; g.add(sh);
  g.userData.body = bm; return g;
}
let _shm; function shadowMat() { if (!_shm) { const c = cvs(64, 64), x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); _shm = new THREE.MeshBasicMaterial({ map: tex(c, { aniso: 1 }), transparent: true, depthWrite: false }); } return _shm; }

function buildPlayerCar() {
  const g = makeCar(0xff3d9a, true); car.group = g;
  // painel/volante/capô visíveis
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.7, .16, .5), new THREE.MeshLambertMaterial({ color: 0x1c1436 })); dash.position.set(0, .92, -.95); g.add(dash);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc800 }); const stripe = new THREE.Mesh(new THREE.BoxGeometry(.3, .02, 4.0), gold); stripe.position.set(0, .91, 0); g.add(stripe);
  const wheel = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 6, 18), new THREE.MeshLambertMaterial({ color: 0xf4ecff })); wheel.add(rim);
  const hub = new THREE.Mesh(new THREE.CircleGeometry(.07, 10), new THREE.MeshBasicMaterial({ color: 0x58cc02, side: THREE.DoubleSide })); wheel.add(hub);
  wheel.position.set(-.45, 1.08, -.55); wheel.rotation.x = -1.05; g.add(wheel); car.wheelNode = wheel;
  // banco
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.7, .25, .6), new THREE.MeshLambertMaterial({ color: 0x58cc02 })); seat.position.set(-.45, .85, .5); g.add(seat);
  const seat2 = seat.clone(); seat2.position.x = .45; g.add(seat2);
  // Duo no banco do carona
  const t = new THREE.TextureLoader().load('assets/duo-joinha.png'); t.colorSpace = THREE.SRGBColorSpace;
  const duo = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05, side: THREE.DoubleSide })); duo.position.set(.5, 1.45, .45); g.add(duo); car.duo = duo;
  // marcador sobre o carro (seta)
  g.position.set(car.x, .27, car.z); g.rotation.y = car.yaw; scene.add(g);
}

/* ---------- trânsito e viaturas-coruja em grade de avenidas ---------- */
function mkAgent(chaser, i) {
  const col = chaser ? 0x58cc02 : [0xff4b4b, 0xffc800, 0x1cb0f6, 0xce82ff, 0xffffff, 0xff9600][i % 6];
  const g = makeCar(col, false, { cab: chaser ? 0xf4ecff : 0x1c1436 });
  let lights = null;
  if (chaser) {
    const rm = new THREE.MeshBasicMaterial({ color: 0xff2244 }), bm = new THREE.MeshBasicMaterial({ color: 0x2266ff });
    const a = new THREE.Mesh(new THREE.BoxGeometry(.7, .2, .3), rm), b = new THREE.Mesh(new THREE.BoxGeometry(.7, .2, .3), bm); a.position.set(-.4, 1.46, .25); b.position.set(.4, 1.46, .25); g.add(a, b); lights = [rm, bm];
    const d = new THREE.Mesh(new THREE.CircleGeometry(.5, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); d.position.set(0, .65, -2.12); g.add(d);
  }
  scene.add(g);
  const ax = R() < .5 ? 'x' : 'z', k = Math.floor(R() * 4), dir = R() < .5 ? 1 : -1, p = -HALF + R() * 2 * HALF;
  return { g, chaser, axis: ax, k, dir, p, speed: chaser ? 22 : 8 + R() * 9, x: 0, z: 0, yaw: 0, lights, init: false };
}
function buildTraffic() { for (let i = 0; i < 22; i++) agents.push(mkAgent(false, i)); }
function agentTarget(a) { // posição alvo na faixa
  const c = avLine(a.k);
  if (a.axis === 'x') return [a.p, c + (a.dir > 0 ? 4 : -4)]; return [c + (a.dir > 0 ? -4 : 4), a.p];
}
function stepAgent(a, dt) {
  const prev = a.p; a.p += a.dir * a.speed * dt;
  // cruzamentos
  for (let j = 0; j < 4; j++) { const cj = avLine(j); if ((prev - cj) * (a.p - cj) <= 0 && prev !== a.p) {
    let turn = null;
    if (a.chaser) { // vira em direção ao jogador
      const tx = P.car ? car.x : P.x, tz = P.car ? car.z : P.z, c = avLine(a.k);
      const toward = a.axis === 'x' ? Math.sign(tz - c) : Math.sign(tx - c);
      if (Math.abs(a.axis === 'x' ? tz - c : tx - c) > 30 && R() < .75) turn = toward || 1;
    } else if (R() < .3) turn = R() < .5 ? 1 : -1;
    if (turn !== null) { const nk = j; const oldK = a.k; if (!(oldK === 0 && turn < 0) && !(oldK === 3 && turn > 0)) { a.axis = a.axis === 'x' ? 'z' : 'x'; a.p = avLine(oldK); a.k = nk; a.dir = turn; } }
    break; } }
  if (a.p > HALF + 10) { a.p = HALF + 10; a.dir = -1; } if (a.p < -HALF - 10) { a.p = -HALF - 10; a.dir = 1; }
  const [tx, tz] = agentTarget(a);
  if (!a.init) { a.x = tx; a.z = tz; a.init = true; }
  const nx = lerp(a.x, tx, Math.min(1, dt * 3)), nz = lerp(a.z, tz, Math.min(1, dt * 3));
  const dx = nx - a.x, dz = nz - a.z; if (dx * dx + dz * dz > 1e-6) { const ty = Math.atan2(-dx, -dz); a.yaw += angDiff(a.yaw, ty) * Math.min(1, dt * 6); }
  a.x = nx; a.z = nz; a.g.position.set(a.x, .27, a.z); a.g.rotation.y = a.yaw;
}

function buildHeli() {
  const g = new THREE.Group(); const gm = new THREE.MeshLambertMaterial({ color: 0x58cc02 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 5), gm)); const tail = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, 5.5), gm); tail.position.set(0, .3, 5); g.add(tail);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.6), new THREE.MeshBasicMaterial({ color: 0x9fe9ff })); gl.position.set(0, .3, -2); g.add(gl);
  const rot = new THREE.Mesh(new THREE.BoxGeometry(11, .08, .45), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .6 })); rot.position.y = 1.3; g.add(rot); heli = { g, rot, x: 0, z: 0, y: 38 }; g.scale.setScalar(1.6);
  const r2 = rot.clone(); r2.rotation.y = Math.PI / 2; rot.add(r2);
  const rl = new THREE.Mesh(new THREE.SphereGeometry(.3, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2244 })); rl.position.set(0, -1.1, 0); g.add(rl); heli.rl = rl;
  g.visible = false; scene.add(g);
  const sc = cvs(128, 128), x = sc.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.45, 'rgba(210,230,255,.5)'); gr.addColorStop(1, 'rgba(180,200,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  spot = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: tex(sc, { aniso: 1 }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); spot.rotation.x = -Math.PI / 2; spot.visible = false; spot.position.y = .3; scene.add(spot);
  beam = new THREE.Mesh(new THREE.ConeGeometry(9, 1, 16, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.visible = false; scene.add(beam);
}

/* ---------- marcadores de missão (colunas de luz) ---------- */
function markerIcon(m) {
  const c = cvs(128, 128), x = c.getContext('2d'); x.clearRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(16,6,40,.9)'; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill(); x.strokeStyle = m.type === 'mission' ? '#ffc800' : '#ffffff'; x.lineWidth = 7; x.stroke();
  if (m.type === 'mission') { flagCanvas(x, m.d.code, 28, 34, 72, 48); x.fillStyle = '#ffc800'; x.beginPath(); x.arc(98, 96, 20, 0, TAU); x.fill(); x.fillStyle = '#12062b'; x.font = '900 26px Nunito'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(G.missions.filter(q => q.d === m.d.id).indexOf(m.m) + 1, 98, 97); }
  else { x.fillStyle = '#fff'; x.font = '900 60px Nunito'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.type === 'shop' ? '$' : m.type === 'radio' ? '♫' : '?', 64, 68); }
  return tex(c, { aniso: 4 });
}
function buildMarkers() {
  G.districts.forEach(d => {
    const { x: cx, z: cz } = cellCenter(d);
    if (d.id === 'hub') { markers.push({ x: cx - 45, z: cz, type: 'credits', d, title: 'Fliperama do Duo', sub: 'Créditos' }, { x: cx + 45, z: cz, type: 'radio', d, title: 'Rádio Duo FM', sub: 'Ligar/desligar' }); }
    else if (d.id === 'shop') markers.push({ x: cx + 45, z: cz, type: 'shop', d, title: 'Duo Motors', sub: 'Loja' });
    else { const slots = d.id === 'en' ? [[-62, 0], [-34, 0], [34, 0], [62, 0], [0, -52], [0, 52]] : [[-45, 0], [45, 0]]; G.missions.filter(m => m.d === d.id).forEach((m, i) => markers.push({ x: cx + slots[i][0], z: cz + slots[i][1], type: 'mission', m, d, title: m.title, sub: d.name })); }
  });
  G.markers = markers;
  const cg = new THREE.CylinderGeometry(2.4, 2.4, 40, 20, 1, true); cg.translate(0, 20, 0); const rg = new THREE.RingGeometry(2.1, 2.7, 28); rg.rotateX(-Math.PI / 2);
  markers.forEach(m => {
    const col = m.type === 'mission' ? 0xffc800 : m.type === 'shop' ? 0xff9600 : m.type === 'radio' ? 0xff3d9a : 0x1cb0f6;
    m.col = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    m.ringM = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, side: THREE.DoubleSide, fog: false });
    m.colM = new THREE.Mesh(cg, m.col); m.ringMesh = new THREE.Mesh(rg, m.ringM);
    m.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerIcon(m), fog: false, depthWrite: false })); m.sprite.scale.set(3.4, 3.4, 1);
    m.colM.position.set(m.x, .05, m.z); m.ringMesh.position.set(m.x, .12, m.z); m.sprite.position.set(m.x, 4.6, m.z);
    scene.add(m.colM, m.ringMesh, m.sprite);
  });
}
function refreshMarkers() { markers.forEach(m => { const done = m.type === 'mission' && G.state.done[m.m.id]; const col = done ? 0x58cc02 : m.type === 'mission' ? 0xffc800 : m.type === 'shop' ? 0xff9600 : m.type === 'radio' ? 0xff3d9a : 0x1cb0f6; m.col.color.setHex(col); m.ringM.color.setHex(col); }); }

/* ---------- minimapa ---------- */
const MS = .68, MR = 380;
function buildMini() {
  const S = Math.round(MR * 2 * MS); miniBase = cvs(S, S); const x = miniBase.getContext('2d');
  const P2 = (v) => (v + MR) * MS;
  x.fillStyle = '#1a3aa0'; x.fillRect(0, 0, S, S);
  x.fillStyle = '#f0c68a'; x.fillRect(P2(-HALF - BEACH), P2(-HALF - BEACH), (HALF + BEACH) * 2 * MS, (HALF + BEACH) * 2 * MS);
  x.fillStyle = '#2b2250'; x.fillRect(P2(-HALF), P2(-HALF), HALF * 2 * MS, HALF * 2 * MS);
  G.districts.forEach(d => { const { x: cx, z: cz } = cellCenter(d); x.fillStyle = mixC(d.c1, '#2a1c55', .55).getStyle(); x.fillRect(P2(cx - 92), P2(cz - 92), 184 * MS, 184 * MS); x.fillStyle = '#2b2250'; x.fillRect(P2(cx - 5), P2(cz - 92), 10 * MS, 184 * MS); x.fillRect(P2(cx - 92), P2(cz - 5), 184 * MS, 10 * MS); if (d.id === 'hub') { x.fillStyle = '#1c8c48'; x.fillRect(P2(cx - 92), P2(cz - 92), 184 * MS, 184 * MS); x.fillStyle = '#2b2250'; x.fillRect(P2(cx - 5), P2(cz - 92), 10 * MS, 184 * MS); x.fillRect(P2(cx - 92), P2(cz - 5), 184 * MS, 10 * MS); } });
  BLD.forEach(([ox, oz, w, d, dis]) => { x.fillStyle = C(dis.c1).getStyle(); x.globalAlpha = .9; x.fillRect(P2(ox), P2(oz), w * MS, d * MS); }); x.globalAlpha = 1;
  mctx = $('#mini').getContext('2d');
}
const MINI = 200;
function drawMini() {
  const c = mctx, cx = MINI / 2, cy = MINI / 2, px = P.car ? car.x : P.x, pz = P.car ? car.z : P.z, yaw = P.car ? car.yaw + (P.yaw - car.yaw - lookRel()) * 0 : P.yaw;
  const useYaw = P.car ? car.yaw : P.yaw;
  c.clearRect(0, 0, MINI, MINI); c.save(); c.beginPath(); c.arc(cx, cy, MINI / 2 - 2, 0, TAU); c.clip();
  c.fillStyle = '#1a3aa0'; c.fillRect(0, 0, MINI, MINI);
  c.translate(cx, cy); c.rotate(useYaw); c.translate(-px * MS, -pz * MS); c.drawImage(miniBase, -MR * MS, -MR * MS);
  const dot = (x, z, col, r) => { c.fillStyle = col; c.strokeStyle = '#12062b'; c.lineWidth = 2; c.beginPath(); c.arc(x * MS, z * MS, r, 0, TAU); c.fill(); c.stroke(); };
  markers.forEach(m => { const done = m.type === 'mission' && G.state.done[m.m.id]; dot(m.x, m.z, m.type === 'mission' ? (done ? '#58CC02' : '#ffc800') : m.type === 'shop' ? '#ff9600' : m.type === 'radio' ? '#ff3d9a' : '#1cb0f6', 5); });
  chasers.forEach(a => dot(a.x, a.z, Math.sin(time * 3) > 0 ? '#ff3355' : '#3377ff', 4));
  if (!P.car) dot(car.x, car.z, '#ff3d9a', 3.5);
  if (heli && heli.g.visible) dot(heli.x, heli.z, '#58cc02', 4);
  c.restore();
  // seta do jogador (sempre para cima)
  c.save(); c.translate(cx, cy); c.fillStyle = '#fff'; c.strokeStyle = '#ff3d9a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -10); c.lineTo(-7, 8); c.lineTo(0, 4); c.lineTo(7, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
  // objetivo fora do círculo: seta na borda
  if (objective) { const dx = objective.x - px, dz = objective.z - pz; const sx = dx * Math.cos(useYaw) - dz * Math.sin(useYaw), sy = dx * Math.sin(useYaw) + dz * Math.cos(useYaw); const d = Math.hypot(sx, sy) * MS; if (d > MINI / 2 - 12) { const a = Math.atan2(sy, sx); c.save(); c.translate(cx + Math.cos(a) * (MINI / 2 - 10), cy + Math.sin(a) * (MINI / 2 - 10)); c.rotate(a); c.fillStyle = '#ffc800'; c.strokeStyle = '#12062b'; c.lineWidth = 2; c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
}
function lookRel() { return 0; }

/* ---------- física e entrada ---------- */
function hitBuilding(x, z, r) { for (const b of colliders) { if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return b; } return null; }
function resolve(x, z, r) { // empurra para fora das caixas (retorna [x,z,bateu])
  let hit = false;
  for (const b of colliders) {
    if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) {
      const cx = clamp(x, b[0], b[2]), cz = clamp(z, b[1], b[3]); let dx = x - cx, dz = z - cz; let d = Math.hypot(dx, dz);
      if (d < 1e-4) { const l = x - b[0], rr_ = b[2] - x, t = z - b[1], bt = b[3] - z, m = Math.min(l, rr_, t, bt); if (m === l) x = b[0] - r; else if (m === rr_) x = b[2] + r; else if (m === t) z = b[1] - r; else z = b[3] + r; }
      else { const k = (r - d) / d; x += dx * k; z += dz * k; }
      hit = true;
    }
  }
  const lim = HALF + BEACH; x = clamp(x, -lim, lim); z = clamp(z, -lim, lim);
  return [x, z, hit];
}

const inp = () => { const s = sim && sim.until > time ? sim : null; return s; };
function axis() {
  const s = inp(); if (s && s.move) return { f: s.move[0], r: s.move[1], run: !!s.run, jump: !!s.jump, brake: !!s.brake };
  const f = (keys.w || keys.ArrowUp ? 1 : 0) - (keys.s || keys.ArrowDown ? 1 : 0), r = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
  return { f, r, run: !!keys.Shift, jump: !!keys[' '], brake: !!keys[' '] };
}

function lookDelta(dx, dy) {
  P.yaw -= dx * .0023; P.pitch = camMode === 'tp' ? clamp(P.pitch - dy * .0023, -1.0, .7) : clamp(P.pitch - dy * .0023, -1.45, 1.45);
}

function step(dt) {
  time += dt; idleT += dt; shakeT = Math.max(0, shakeT - dt);
  const lvl = G.wanted(), a = axis(), s = inp();
  if (s && s.look) { lookDelta(-s.look[0] * dt * 60, -s.look[1] * dt * 60); }
  if (((time * .5) | 0) !== (((time - dt) * .5) | 0)) pickObjective();
  let px, pz;
  if (!P.car) {
    const sp = a.run ? 10 : 5.6, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tx = fx * a.f + rx * a.r, tz = fz * a.f + rz * a.r; const l = Math.hypot(tx, tz); if (l > 1) { tx /= l; tz /= l; }
    if (camMode === 'tp') { if (l > .1) P.body += angDiff(P.body, Math.atan2(-tx, -tz)) * Math.min(1, dt * 11); } else P.body = P.yaw;
    P.vx = lerp(P.vx, tx * sp, Math.min(1, dt * 9)); P.vz = lerp(P.vz, tz * sp, Math.min(1, dt * 9));
    let [nx, nz] = resolve(P.x + P.vx * dt, P.z + P.vz * dt, .5); P.x = nx; P.z = nz;
    if (a.jump && P.y <= 0.001) P.vy = 5.2; P.vy -= 14 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0;
    const spd = Math.hypot(P.vx, P.vz); P.speed = spd; P.bob += dt * (spd * 1.55 + .01); bobAmp = lerp(bobAmp, P.y > 0 ? 0 : Math.min(1, spd / 5.6), Math.min(1, dt * 8));
    px = P.x; pz = P.z;
  } else {
    const f = a.f, r = a.r; const acc = f > 0 ? 17 : f < 0 ? (car.v > 0 ? 34 : 10) : 0;
    car.v += acc * Math.sign(f || 0) * dt * (f < 0 && car.v > 0 ? 1 : 1);
    if (!f) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 6 * dt);
    if (a.brake) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 40 * dt);
    car.v = clamp(car.v, -9, G.state.goldCar ? 40 : 34);
    car.steer = lerp(car.steer, -r, Math.min(1, dt * 6));
    car.yaw += car.steer * Math.min(1, Math.abs(car.v) / 8) * Math.sign(car.v || 1) * 1.15 * dt;
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    const [nx, nz, hit] = resolve(car.x + fx * car.v * dt, car.z + fz * car.v * dt, 1.7);
    if (hit && Math.abs(car.v) > 8) { G.shake(); G.audio.play('bad'); shakeT = .4; car.v *= -.35; } else if (hit) car.v *= .6;
    car.x = nx; car.z = nz; car.group.position.set(car.x, .27, car.z); car.group.rotation.y = car.yaw; car.wheelNode.rotation.z = car.steer * 2.2;
    P.x = car.x; P.z = car.z; px = car.x; pz = car.z; P.speed = Math.abs(car.v); bobAmp = lerp(bobAmp, Math.min(.4, Math.abs(car.v) / 60), dt * 4); P.bob += dt * Math.abs(car.v) * .9;
  }
  // câmera: terceira pessoa (padrão) ou primeira pessoa
  const tp = camMode === 'tp';
  let yaw = P.yaw, pitch = P.pitch, camX = px, camZ = pz, camY = 1.65 + P.y;
  if (P.car && !tp) { const ox = -.45, oz = .45, ca = Math.cos(car.yaw), sa = Math.sin(car.yaw); camX = car.x + ox * ca + oz * sa; camZ = car.z - ox * sa + oz * ca; camY = 1.5; yaw = car.yaw + P.yawRel; }
  const bob = tp ? 0 : Math.sin(P.bob) * .05 * bobAmp, sway = tp ? 0 : Math.cos(P.bob * .5) * .02 * bobAmp;
  const rollT = tp ? (P.car ? car.steer * .02 : 0) : (P.car ? car.steer * .05 : -(a.r) * .012 * Math.min(1, P.speed / 5));
  P.roll = lerp(P.roll, rollT, Math.min(1, dt * 6));
  let shx = 0, shy = 0; if (lvl >= 4 && !G.reduced) { shx = Math.sin(time * 31) * .0016 * (lvl - 3); shy = Math.cos(time * 27) * .0016 * (lvl - 3); } if (shakeT > 0 && !G.reduced) { shx += Math.sin(time * 60) * .01 * shakeT; shy += Math.cos(time * 53) * .01 * shakeT; }
  if (tp) {
    const hy = P.car ? 1.5 : 1.5 + P.y * .8, dist = P.car ? 7.8 : 3.3, side = P.car ? 0 : .55;
    if (P.car) { yaw = car.yaw + P.yawRel; pitch = P.pitch - .2; }
    const cp = Math.cos(pitch), fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp, rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let d = dist;
    for (let q = .6; q <= dist; q += .3) { const k2 = Math.min(1, q / 1.5) * side; if (hitBuilding(px - fx * q + rx * k2, pz - fz * q + rz * k2, .4)) { d = Math.max(.8, q - .5); break; } }
    const k3 = d / dist * side;
    const cx = px - fx * d + rx * k3, cz = pz - fz * d + rz * k3, cy = Math.max(.45, hy - fy * d);
    if (snapCam) { tpPos.set(cx, cy, cz); snapCam = false; } else { const kk = 1 - Math.exp(-dt * (P.car ? 9 : 16)); tpPos.x = lerp(tpPos.x, cx, kk); tpPos.y = lerp(tpPos.y, cy, kk); tpPos.z = lerp(tpPos.z, cz, kk); }
    camera.position.copy(tpPos); camera.rotation.set(pitch + shy, yaw + shx, P.roll);
  } else { camera.position.set(camX + (P.car ? 0 : Math.cos(yaw) * sway), camY + bob, camZ); camera.rotation.set(pitch + shy, yaw + shx, P.roll); }
  camera.fov = lerp(camera.fov, (tp ? 68 : 75) + (P.car ? clamp(Math.abs(car.v) - 10, 0, 24) * .35 : (a.run && P.speed > 7 ? 4 : 0)), Math.min(1, dt * 4)); camera.updateProjectionMatrix();
  if (duo) { duo.g.visible = tp; if (!P.car) { duo.g.position.set(P.x, P.y, P.z); duo.g.rotation.set(0, P.body, 0); } animDuo(dt, P.car ? 0 : P.speed, !P.car && P.y > .05, a.run); }

  // céu e mar seguem a câmera
  sky.position.copy(camera.position); stars.position.copy(camera.position); glitter.position.x = camera.position.x; glitter.position.z = camera.position.z - 0; sea.position.x = Math.round(camera.position.x / 10) * 10 * 0 + camera.position.x * 0; sea.userData.t.offset.x = time * .004; sea.userData.t.offset.y = time * .003;
  stars.material.opacity = clamp((time - 1) / 22, 0, .9);
  // zona
  const col = Math.floor((px + HALF) / CELL), row = Math.floor((pz + HALF) / CELL);
  const z = (col >= 0 && col < 3 && row >= 0 && row < 3) ? G.districts.find(d => d.col === col && d.row === row) : null, zid = z ? z.id : 'sea';
  if (zid !== zoneId) { zoneId = zid; onZone(z); }
  // marcadores
  nearM = null; let nd = 4.6;
  markers.forEach((m, i) => {
    const d = Math.hypot(m.x - px, m.z - pz); if (d < nd) { nd = d; nearM = m; }
    const pul = (Math.sin(time * 3.2 + i) + 1) / 2; m.col.opacity = .22 + pul * .14; m.ringMesh.scale.setScalar(1 + pul * .12); m.sprite.position.y = 4.6 + Math.sin(time * 2 + i) * .35;
    const done = m.type === 'mission' && G.state.done[m.m.id]; m.sprite.visible = true; m.col.opacity *= done ? .6 : 1;
  });
  nearCar = !P.car && Math.hypot(car.x - P.x, car.z - P.z) < 5.5;
  const pm = $('#w-prompt');
  if (nearM) { if (pm.hidden || pm.dataset.k !== 'm') { pm.hidden = false; pm.dataset.k = 'm'; pm.querySelector('kbd').textContent = 'E'; } $('#wp-t').textContent = nearM.title; $('#wp-d').textContent = (nearM.type === 'mission' ? (G.state.done[nearM.m.id] ? 'Jogar de novo · ' : 'Missão · ') : '') + nearM.sub; }
  else if (nearCar) { pm.hidden = false; pm.dataset.k = 'c'; pm.querySelector('kbd').textContent = 'F'; $('#wp-t').textContent = 'Entrar no carro do Duo'; $('#wp-d').textContent = 'Conversível'; }
  else if (P.car) { pm.hidden = false; pm.dataset.k = 'c'; pm.querySelector('kbd').textContent = 'F'; $('#wp-t').textContent = 'Sair do carro'; $('#wp-d').textContent = Math.round(Math.abs(car.v) * 3.6) + ' km/h'; }
  else if (!pm.hidden) pm.hidden = true;
  // mundo vivo
  agents.forEach(ag => stepAgent(ag, dt));
  const want = lvl >= 3 ? lvl - 2 : 0;
  while (chasers.length < want) { const ag = mkAgent(true, chasers.length); ag.speed = 20 + lvl * 1.5; chasers.push(ag); agents.push(ag); }
  while (chasers.length > want) { const ag = chasers.pop(); scene.remove(ag.g); agents.splice(agents.indexOf(ag), 1); }
  chaseCd -= dt;
  chasers.forEach(ag => {
    const ph = Math.sin(time * 2.4 + ag.p); ag.lights[0].color.setRGB(.15 + (ph * .5 + .5) * .85, .02, .08); ag.lights[1].color.setRGB(.05, .15 + (.5 - ph * .5) * .5, .3 + (.5 - ph * .5) * .7);
    const d = Math.hypot(ag.x - px, ag.z - pz); if (d < 6 && chaseCd <= 0 && Math.abs(P.y) < 3) { chaseCd = 6; caught(ag); }
  });
  // helicóptero
  if (heli) {
    const on = lvl >= 4; heli.g.visible = on; spot.visible = on; beam.visible = on;
    if (on) {
      const tx = px + Math.cos(time * .5) * 26, tz = pz + Math.sin(time * .5) * 26 - 8; heli.x = lerp(heli.x || tx, tx, Math.min(1, dt * .9)); heli.z = lerp(heli.z || tz, tz, Math.min(1, dt * .9));
      heli.g.position.set(heli.x, 36 + Math.sin(time * 1.3) * 1.5, heli.z); heli.g.rotation.y = Math.atan2(-(px - heli.x), -(pz - heli.z)) + Math.PI; heli.rot.rotation.y += dt * 25;
      const sx = px + Math.sin(time * 1.1) * 3, sz = pz + Math.cos(time * .9) * 3; spot.position.set(sx, .35, sz); spot.material.opacity = lvl === 5 ? .85 : .55;
      const hp = heli.g.position; beam.position.copy(hp); const dir = new THREE.Vector3(sx - hp.x, -hp.y, sz - hp.z), len = dir.length(); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize()); beam.scale.set(1, len, 1);
    }
  }
  // sirene suave refletindo nas fachadas
  if (lvl > 0) { const per = [0, 5, 4.2, 3.4, 2.8, 2.4][lvl], ph = (time / per) * TAU, amp = lvl * 480; const fx = -Math.sin(camera.rotation.y), fz = -Math.cos(camera.rotation.y);
    redL.position.set(camera.position.x + fx * 14 - fz * 16, 7, camera.position.z + fz * 14 + fx * 16); bluL.position.set(camera.position.x + fx * 14 + fz * 16, 7, camera.position.z + fz * 14 - fx * 16);
    redL.intensity = amp * (.5 + .5 * Math.sin(ph)); bluL.intensity = amp * (.5 + .5 * Math.sin(ph + Math.PI)); }
  else { redL.intensity = 0; bluL.intensity = 0; }
  // landmarks animados
  (buildLandmarks.list || []).forEach(g => { if (g.userData.billboard) { g.userData.billboard.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z); g.userData.strip.rotation.y = g.userData.billboard.rotation.y; } if (g.userData.ring) g.userData.ring.rotation.z = time * .6; });
  if (car.duo) car.duo.visible = true;
  // mensagens ambientes do Duo
  if (idleT > 30 && lvl > 0 && !G.ui.blocking()) { idleT = 0; G.notify({ title: 'DUO · agora', body: G.rand(G.wantedMsgs[lvl]), lvl }); }
  updateGPS(px, pz, yaw);
}
P.yawRel = 0;

function updateGPS(px, pz, yaw) {
  const el = $('#w-gps'); if (!objective) { el.hidden = true; return; } el.hidden = false;
  const dx = objective.x - px, dz = objective.z - pz, d = Math.hypot(dx, dz); const bearing = Math.atan2(-dx, -dz); const rel = angDiff(yaw, bearing);
  el.querySelector('svg').style.transform = 'rotate(' + (-rel * 180 / Math.PI) + 'deg)'; el.querySelector('span').textContent = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
}

function caught(ag) {
  G.shake(); shakeT = .6; G.flash('rgba(255,61,154,.35)'); G.audio.play('bad');
  const el = $('#w-chase'); el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); setTimeout(() => el.hidden = true, 2200);
  G.notify({ title: 'DUO · te alcançou', body: G.rand(['Peguei! Agora é só uma missãozinha.', 'Boa corrida. Que tal estudar em vez de correr?', 'A coruja venceu. Entre numa coluna de luz amarela.']), img: 'duo-ameaca', lvl: 4 });
  ag.p = clamp((R() < .5 ? -1 : 1) * 280, -HALF, HALF);
}

function onZone(z) {
  const name = z ? z.name : 'PRAIA DE LEONIDA', lang = z ? z.lang : 'Mar aberto';
  $('#zn-name').textContent = name; $('#zn-lang').textContent = lang; $('#mini-label').textContent = name; $('#zn-flag').innerHTML = z ? G.flagSVG(z.code) : '';
  const w = $('#w-zone'); w.style.setProperty('--zc', z ? z.neon : '#7be7ff'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
}

function pickObjective() {
  let best = null, bd = 1e9; const px = P.car ? car.x : P.x, pz = P.car ? car.z : P.z;
  const open = markers.filter(m => m.type === 'mission' && !G.state.done[m.m.id]), eng = open.filter(m => m.d.id === 'en');
  if (eng.length) best = eng.sort((a, b) => G.missions.indexOf(a.m) - G.missions.indexOf(b.m))[0];
  else open.forEach(m => { const d = Math.hypot(m.x - px, m.z - pz); if (d < bd) { bd = d; best = m; } });
  objective = best; refreshMarkers();
  $('#w-obj-t').textContent = best ? 'Objetivo: ' + best.title + ' · ' + best.d.lang : 'Tudo feito! Refaça missões e mantenha a ofensiva.';
}
G.pickObjective = pickObjective;

function activate(m) {
  if (!m) return; G.audio.play('click'); try { document.exitPointerLock(); } catch (e) { }
  if (m.type === 'mission') G.lesson.start(m.m.id); else if (m.type === 'shop') G.ui.open('shop'); else if (m.type === 'credits') G.ui.open('credits'); else if (m.type === 'radio') $('#b-radio').click();
}
function toggleCam(m) { camMode = m || (camMode === 'tp' ? 'fp' : 'tp'); try { localStorage.setItem('duolingo-vi:cam', camMode); } catch (e) { } snapCam = true; if (camMode === 'tp' && !P.car) P.pitch = clamp(P.pitch, -1, .6); placeDuo(); const el = $('#w-camtag'); if (el) { el.textContent = camMode === 'tp' ? 'CÂMERA: TERCEIRA PESSOA' : 'CÂMERA: PRIMEIRA PESSOA'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); } }
function toggleCar() {
  if (P.car) { P.car = false; P.body = car.yaw; snapCam = true; placeDuo(); const ca = Math.cos(car.yaw), sa = Math.sin(car.yaw); const [x, z] = resolve(car.x - 2.8 * ca, car.z + 2.8 * sa, .6); P.x = x; P.z = z; P.yaw = car.yaw + P.yawRel; car.v = 0; P.vx = P.vz = 0; }
  else if (nearCar) { P.car = true; P.yawRel = 0; P.pitch = -.05; car.v = 0; snapCam = true; placeDuo(); G.audio.play('start'); G.notify({ title: 'CARRO DO DUO', body: 'W acelera, S ré, A/D vira, Espaço freia, F sai. O Duo no banco do carona não paga pedágio.', img: 'duo-joinha', ms: 4200 }); }
}
function teleport(x, z, yaw, pitch) { snapCam = true; if (P.car) { car.x = x; car.z = z; if (yaw !== undefined) car.yaw = yaw; car.v = 0; } else { P.x = x; P.z = z; P.vx = P.vz = 0; if (yaw !== undefined) { P.yaw = yaw; P.body = yaw; } } if (pitch !== undefined) P.pitch = pitch; }
G.flyToMarker = function (m) {
  snapCam = true; if (P.car) toggleCar(); const dx = m.x - 0, toward = Math.atan2(-(0), 1); P.x = m.x; P.z = m.z + 9; P.yaw = Math.PI; P.pitch = -.08; P.vx = P.vz = 0; G.flash('rgba(255,200,0,.25)'); G.audio.play('honk');
  G.notify({ title: 'TÁXI DO DUO', body: 'Corrida de graça. O Duo dirigiu. Ninguém sobreviveu para contar o preço.', img: 'duo-base', ms: 3000 });
};

/* ---------- loop ---------- */
function loop(t) {
  if (!running) return; requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  if (!ready) return;
  if (G.ui.blocking()) { if (document.pointerLockElement) document.exitPointerLock(); return; }
  step(dt); renderer.render(scene, camera); drawMini();
  const hint = $('#w-hint'); hint.hidden = locked || !$('#w-prompt').hidden || (time > 40 && hint.dataset.s === '1'); if (locked) hint.dataset.s = '1';
  if (G.fpsOn) { G.ft = G.ft || []; G.ft.push(dt * 1000); }
  // pixel ratio adaptativo
  ftAvg = lerp(ftAvg, dt * 1000, .03); ftN++; if (ftN % 90 === 0) { if (ftAvg > 12.5 && pr > .8) { pr = Math.max(.75, pr - .25); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); } }
}
function resize() { if (!renderer) return; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }

G.map = {
  P, markers, car,
  async init() {
    await build(); addEventListener('resize', resize); pickObjective();
    const cv = $('#gl');
    addEventListener('keydown', e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!running || G.ui.blocking()) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
      if (!keys[k]) { if ((k === 'e' || k === 'Enter') && nearM) activate(nearM); if (k === 'f' && (nearCar || P.car) && !nearM) toggleCar(); else if (k === 'f' && P.car) toggleCar(); if (k === 'm') G.ui.open('missions'); if (k === 'v' || k === 'c') toggleCam(); }
      keys[k] = true;
    });
    addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    cv.addEventListener('click', () => { if (!G.ui.blocking() && !locked) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } } });
    document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; });
    document.addEventListener('mousemove', e => { if (G.ui.blocking() || !running) return; if (locked) { if (P.car) { P.yawRel = clamp(P.yawRel - e.movementX * .0023, -1.9, 1.9); P.pitch = clamp(P.pitch - e.movementY * .0023, -.9, .7); } else lookDelta(e.movementX, e.movementY); } else if (dragging) { if (P.car) { P.yawRel = clamp(P.yawRel - e.movementX * .0023, -1.9, 1.9); P.pitch = clamp(P.pitch - e.movementY * .0023, -.9, .7); } else lookDelta(e.movementX, e.movementY); } });
    cv.addEventListener('mousedown', () => { dragging = true; }); addEventListener('mouseup', () => { dragging = false; });
    $('#w-prompt').onclick = () => { if (nearM) activate(nearM); else if (nearCar || P.car) toggleCar(); };
    // recentra a visão no carro quando acelera
    window.__duo = {
      sim(o) { sim = { move: o.move || [0, 0], look: o.look || null, run: o.run, jump: o.jump, brake: o.brake, until: time + (o.secs || .5) }; if (o.look) { /* aplicado a cada passo */ } },
      tp: teleport, car() { toggleCar(); }, state: () => ({ cam: camMode, body: P.body, x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch, car: P.car, carPos: [car.x, car.z], lvl: G.wanted(), speed: P.speed }),
      cam(m) { toggleCam(m); return camMode; }, chasers: () => chasers, duo: () => duo, look(dyaw, dpitch) { P.yaw += dyaw; P.pitch = clamp(P.pitch + dpitch, -1.45, 1.45); }, setYaw(y, p, b) { P.yaw = y; P.body = b === undefined ? y : b; snapCam = true; if (p !== undefined) P.pitch = p; }, get ready() { return ready; },
      markers, heli: () => heli, renderer: () => renderer, G
    };
  },
  start() { if (running) return; running = true; last = performance.now(); zoneId = null; pickObjective(); requestAnimationFrame(loop); },
  stop() { running = false; for (const k in keys) keys[k] = false; try { document.exitPointerLock(); } catch (e) { } },
  teleport: (x, z) => teleport(x, z),
  get ready() { return ready; }
};
