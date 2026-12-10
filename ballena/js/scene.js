// Cena 3D do conceito Ballena. Three.js r160. v3: a baleia chega ao México, a garrafa de morango vira doce de leite e as 4 garrafas fecham a história.
// Tudo é função determinística do estado S (guiado pelo scroll): rolar para trás desfaz a animação.
import * as THREE from 'three';
import { loadLabel } from './label.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mkCanvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const canvasTex = (w, h, fn, srgb = true, rep) => { const t = new THREE.CanvasTexture(mkCanvas(w, h, fn)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
function normalFrom(cv, strength = 2, rep) {
  const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  const out = mkCanvas(w, h, () => { }), oc = out.getContext('2d'), od = oc.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4;
    od.data[k] = (-dx / l * 0.5 + 0.5) * 255; od.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; od.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; od.data[k + 3] = 255;
  }
  oc.putImageData(od, 0, 0);
  const t = new THREE.CanvasTexture(out); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
function spring(st, target, k, z, dt) { const c = 2 * z * Math.sqrt(k); let t = dt; while (t > 0) { const h = Math.min(t, 1 / 120); st.v += (-k * (st.x - target) - c * st.v) * h; st.x += st.v * h; t -= h; } return st.x; }
const SP = (x = 0) => ({ x, v: 0 });

// ---- medidas da garrafa (raio do corpo = 1), ajustadas pelo usuário: NÃO alterar ----
const LIP_Y = 5.6, WALL = 0.075;
const SH0 = 3.4, SH1 = 4.55, RN = 0.375;
const OUT = (() => {
  const o = [[0.001, 0], [0.82, 0], [0.89, 0.03], [0.917, 0.12], [0.925, 0.3], [0.96, 1.8], [1, SH0]];
  for (let i = 1; i <= 64; i++) { const t = i / 64; const u = Math.pow(t, 1.3); const S5 = u * u * u * (u * (u * 6 - 15) + 10); o.push([RN + (1 - RN) * (1 - S5), SH0 + (SH1 - SH0) * t]); }
  o.push([RN, LIP_Y - 0.4], [RN + 0.015, LIP_Y - 0.2], [RN + 0.04, LIP_Y - 0.12], [RN + 0.04, LIP_Y - 0.03], [RN + 0.02, LIP_Y - 0.003]);
  const d = [o[0]]; for (let i = 1; i < o.length; i++) { const a = o[i - 1], b = o[i]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let k = 1; k <= n; k++) d.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  return d;
})();
const spline2 = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getSpacedPoints(n);
const inR = (r, y) => Math.max(0.001, r - (y < 0.2 ? 0 : WALL));
const outR = y => { for (let i = 1; i < OUT.length; i++) if (OUT[i][1] >= y) { const a = OUT[i - 1], b = OUT[i]; return lerp(a[0], b[0], (y - a[1]) / Math.max(1e-4, b[1] - a[1])); } return RN; };
const LAB_L = 2.699, LAB_H = 3.28;
export const SLOTS = ['m']; // garrafa principal: morango -> doce de leite
const FLAVOR_COL = { m: 0xf4b400 };

export async function createStage(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  let dprMax = Math.min(window.devicePixelRatio || 1, 2), dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.96;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // ambiente de estúdio HDR: caixas de luz suaves refletidas na garrafa
  {
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 30, 40), new THREE.MeshBasicMaterial({ color: 0x241a1e, side: THREE.BackSide })));
    const panel = (w, h, col, I, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
    panel(14, 9, 0xfff3e6, 2.4, -9, 8, 11, 0.6, -0.5);
    panel(7, 12, 0xff9fcb, 1.2, 14, 2, 4, -1.2);
    panel(3, 16, 0xffc44a, 1.8, -14, 3, -4, 1.3);
    panel(3, 15, 0xffffff, 3.0, 9, 4, -12, -0.4);
    panel(16, 10, 0xffffff, 1.4, 0, 16, 0, 0, Math.PI / 2);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, 0.02).texture; pm.dispose();
  }
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xfff1de, 1.5); key.position.set(-4, 14, 7); scene.add(key);
  const rimP = new THREE.DirectionalLight(0xff9ccd, 1.3); rimP.position.set(8, 3, -6); scene.add(rimP);
  const rimY = new THREE.DirectionalLight(0xffc94a, 0.9); rimY.position.set(-8, 1, -5); scene.add(rimY);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa0505a, 0.85));

  const S = {
    t: 0, px: 0, py: 0, camY: 0, camX: 0, camAz: 0, camRoll: 0, sweep: 0, sweepI: 0, dist: 17, pitch: 0.05, spin: 1, ia: 0,
    userYaw: { m: 0 },
    b: { m: { x: 0, y: -14, z: 0, s: 0.98, yaw: 0, tilt: 0, tiltEff: 0, pv: 2.8, cork: 1 } },
    // mapa 3D do Brasil (cena 0)
    mapRy: -0.3, mapRx: -0.9, mapX: 0, mapY: 0, mapS: 1, pin: 1, wrise: 0, wlaunch: 0, wW: 0.02, wbmin: 99, wbpush: 0,
    // baleia: modo manual (coordenadas de tela NDC) ou modo órbita (u de 0 a 1 em volta da garrafa)
    wv: 1, wm: 0, wnx: 0, wny: 0, wh: 0.5, wr: 0, wf: 1, wu: 0, bob: 1,
    spray: 0, spx: 0, spy: -0.55, dust: 0, dpx: 0.35, dpy: -0.5,
    gvis: 0, gx: -0.35, gy: -4.35, gs: 0.9, glevel: 0, pour: 0, ice: 0, cream: 0, cinn: 0, top: 0,
    morph: 0, rv: 0, rhead: 0, rtail: 0, melt: 0, cdrop: 0, burst: 0, berry: 0, drips: 0, halo: 0,
  };

  // ---------- materiais ----------
  const mStd = o => new THREE.MeshStandardMaterial(o);
  const mPhy = o => new THREE.MeshPhysicalMaterial(o);
  const noiseCv = (sz, n, seed = 5) => mkCanvas(sz, sz, (c, w, h) => { const R = rng(seed); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const g = 60 + R() * 140 | 0; c.fillStyle = `rgb(${g},${g},${g})`; const s = 0.6 + R() * 1.6; c.fillRect(R() * w, R() * h, s, s); } });
  const coatN = normalFrom(noiseCv(512, 60000), 1.4, [9, 16]);
  const swU = { uSw: { value: new THREE.Vector4(0, 2.5, 0, 0) } };
  const SWGLSL = `{ vec3 mvp = -vViewPosition; float swd = mvp.x + 0.4 * mvp.y - uSw.x; float swb = exp(-swd * swd * uSw.y) * uSw.z; float swf = 0.45 + 0.55 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 1.5); gl_FragColor.rgb += vec3(1.0, 0.86, 0.62) * swb * swf * 0.34; }`;
  const pinkM = mPhy({ color: 0xff98c6, roughness: 0.6, metalness: 0, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffc4de), envMapIntensity: 0.95, normalMap: coatN, normalScale: new THREE.Vector2(0.55, 0.55), side: THREE.DoubleSide });
  pinkM.onBeforeCompile = sh => { sh.uniforms.uSw = swU.uSw; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uSw;\nvoid main() {').replace('#include <dithering_fragment>', SWGLSL + '\n#include <dithering_fragment>'); };
  const capM = mPhy({ color: 0x1b1918, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.6 });
  const caramelDrop = mPhy({ color: 0xb9764a, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.5, sheenColor: new THREE.Color(0xffb27a), envMapIntensity: 1.6, emissive: 0x5a2c12, emissiveIntensity: 0.8 });
  const ribbonM = mPhy({ color: 0xcf8a58, roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.6, sheenColor: new THREE.Color(0xffb27a), sheenRoughness: 0.4, envMapIntensity: 1.5, emissive: 0x5a2c12, emissiveIntensity: 0.85 });

  // ---------- rótulos (arte dos PDFs oficiais; coco e chocolate derivados) ----------
  const maxAn = renderer.capabilities.getMaxAnisotropy();
  const imgs = await Promise.all(['ddl', 'mor'].map(loadLabel));
  const tex = {};
  ['ddl', 'mor'].forEach((n, i) => { const t = new THREE.Texture(imgs[i]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAn; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; tex[n] = t; });
  const labBase = { color: 0xffffff, transparent: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, normalMap: coatN, normalScale: new THREE.Vector2(0.4, 0.4) };
  const labPlain = t => mPhy({ ...labBase, map: t });
  const labU = { uMorph: { value: 0 }, uMap2: { value: tex.ddl } };
  const labMorph = mPhy({ ...labBase, map: tex.mor });
  labMorph.onBeforeCompile = sh => {
    sh.uniforms.uMorph = labU.uMorph; sh.uniforms.uMap2 = labU.uMap2; sh.uniforms.uSw = swU.uSw;
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', SWGLSL + '\n#include <dithering_fragment>');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform vec4 uSw; uniform float uMorph; uniform sampler2D uMap2;
      float mh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
      void main() {`).replace('#include <map_fragment>', `
      vec4 tA = texture2D(map, vMapUv); vec4 tB = texture2D(uMap2, vMapUv);
      vec2 q = (vMapUv - vec2(0.5, 0.56)) * vec2(1.0, 1.2);
      float nz = mn(vMapUv * 7.0) * 0.6 + mn(vMapUv * 19.0) * 0.4;
      float fr = length(q) * 1.5 + (nz - 0.5) * 0.55;
      float thr = uMorph * 1.55 - 0.1;
      float mm = 1.0 - smoothstep(thr - 0.06, thr + 0.06, fr);
      float aa = mix(tA.a, tB.a, mm);
      vec3 cc = (tA.rgb * tA.a * (1.0 - mm) + tB.rgb * tB.a * mm) / max(aa, 1e-4);
      float edge = (1.0 - abs(mm * 2.0 - 1.0)) * step(0.001, uMorph) * (1.0 - step(0.995, uMorph));
      cc = mix(cc, vec3(0.78, 0.42, 0.14), edge * 0.55);
      aa = max(aa, edge * 0.85);
      diffuseColor *= vec4(cc, aa);`);
  };

  // ---------- garrafa (mesma geometria ajustada pelo usuário; instâncias com rótulos diferentes) ----------
  const outer = spline2(OUT, 260);
  const innerPts = spline2(OUT, 260).map(p => new THREE.Vector2(inR(p.x, p.y), p.y < 0.2 ? p.y + 0.08 : p.y)).reverse();
  const shellGeo = new THREE.LatheGeometry([...outer, new THREE.Vector2(0.34, LIP_Y), new THREE.Vector2(0.29, LIP_Y - 0.02), ...innerPts], 96);
  const capGeo = new THREE.LatheGeometry([[0.001, 0], [0.37, 0], [0.4, 0.01], [0.41, 0.035], [0.41, 0.3], [0.403, 0.34], [0.375, 0.37], [0.32, 0.378], [0.001, 0.378]].map(p => new THREE.Vector2(p[0], p[1])), 96);
  const labGeo = new THREE.CylinderGeometry(1.004, 0.935, LAB_H, 120, 1, true, -LAB_L / 2, LAB_L);
  const blob = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(60,10,25,.55)'); g.addColorStop(0.6, 'rgba(60,10,25,.2)'); g.addColorStop(1, 'rgba(60,10,25,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false);
  const halo = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false);
  const bots = {}, HV = {};
  const labMat = { m: labMorph };
  for (const k of SLOTS) {
    const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
    spin.scale.set(1.09, 1, 1.09);
    spin.add(new THREE.Mesh(shellGeo, pinkM));
    const cap = new THREE.Mesh(capGeo, capM); cap.position.y = LIP_Y - 0.02; spin.add(cap);
    const lab = new THREE.Mesh(labGeo, labMat[k]); lab.position.y = 0.12 + LAB_H / 2; spin.add(lab);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: halo, color: FLAVOR_COL[k], transparent: true, depthWrite: false, opacity: 0 })); hm.renderOrder = -2; scene.add(hm);
    root.visible = false; scene.add(root);
    bots[k] = { root, spin, shadow, hm, cap };
    HV[k] = { h: SP(), sel: SP(), o: SP(), spin: SP(), spinT: 0 };
  }
  // escorridos de doce de leite no ombro (como na foto oficial), só na garrafa principal
  const RUNS = [{ a: -1.05, w: 0.1, len: 1.2 }, { a: 0.95, w: 0.12, len: 1.7 }].map(o => { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), caramelDrop); const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), caramelDrop); const top = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), caramelDrop); g.add(body, tip, top); g.visible = false; bots.m.spin.add(g); return { ...o, g, body, tip, top }; });

  // ---------- baleia (ilustração da marca, recortada, com profundidade: passa por trás e pela frente da garrafa) ----------
  const whaleImg = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/whale.png'; });
  // pixels de borda (meio transparentes) viram tinta preta: evita franja rosa ao mipmapar
  const whaleCv = mkCanvas(whaleImg.width, whaleImg.height, (c, w, h) => { c.drawImage(whaleImg, 0, 0); const id = c.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 250) { d[i] = 21; d[i + 1] = 15; d[i + 2] = 14; } c.putImageData(id, 0, 0); });
  const whaleTex = new THREE.CanvasTexture(whaleCv); whaleTex.colorSpace = THREE.SRGBColorSpace; whaleTex.anisotropy = maxAn; whaleTex.minFilter = THREE.LinearMipmapLinearFilter;
  const WASP = whaleImg.height / whaleImg.width;
  const whale = new THREE.Mesh(new THREE.PlaneGeometry(1, WASP), new THREE.MeshBasicMaterial({ map: whaleTex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false }));
  whale.visible = false; scene.add(whale);
  whale.renderOrder = 10;

  // ---------- mapa 3D do Brasil (contorno real: Natural Earth 1:50m; divisas estaduais simplificadas) ----------
  const BR = await (await fetch('js/brazil.json')).json();
  const LAT0 = -14, KX = Math.cos(LAT0 * Math.PI / 180), MK = 0.235, MDEPTH = 0.55;
  const proj = ([lo, la]) => [(lo + 54) * KX * MK, (la - LAT0) * MK];
  const mapShape = new THREE.Shape(); BR.outline.forEach((p, i) => { const q = proj(p); i ? mapShape.lineTo(q[0], q[1]) : mapShape.moveTo(q[0], q[1]); });
  const mapGeo = new THREE.ExtrudeGeometry(mapShape, { depth: MDEPTH, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 2, curveSegments: 1 });
  mapGeo.computeBoundingBox(); const mc = mapGeo.boundingBox.getCenter(new THREE.Vector3());
  const mapTopM = mPhy({ color: 0xf4b400, roughness: 0.5, metalness: 0, clearcoat: 0.15, envMapIntensity: 0.55 });
  const mapSideM = mPhy({ color: 0x9c2f63, roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color(0xffc4de), envMapIntensity: 0.8 });
  const mapMesh = new THREE.Mesh(mapGeo, [mapTopM, mapSideM]); mapMesh.position.set(-mc.x, -mc.y, 0);
  { const pos = []; BR.borders.forEach(r => { for (let i = 0; i < r.length - 1; i++) { const a2 = proj(r[i]), b2 = proj(r[i + 1]); pos.push(a2[0], a2[1], MDEPTH + 0.06, b2[0], b2[1], MDEPTH + 0.06); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mapMesh.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x7a4d00, transparent: true, opacity: 0.55 }))); }
  const spXY = proj(BR.sp); const spLocal = new THREE.Vector3(spXY[0], spXY[1], MDEPTH + 0.06);
  const pinRings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff4f8e, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(spLocal); mapMesh.add(m); return m; });
  const pinDot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4f8e })); pinDot.position.copy(spLocal); mapMesh.add(pinDot);
  const tiltG = new THREE.Group(), yawG = new THREE.Group(); tiltG.add(mapMesh); yawG.add(tiltG); scene.add(yawG); yawG.visible = false;
  const mapShadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.55 })); mapShadow.rotation.x = -Math.PI / 2; scene.add(mapShadow); mapShadow.visible = false;
  // ---------- morangos fotográficos (renders gerados e recortados; billboards só por fora da garrafa) ----------
  const berryImgs = await Promise.all([1, 2, 3, 4].map(i => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = `assets/berry${i}.png`; })));
  const berryTexs = berryImgs.map(im => { const cv = mkCanvas(im.width, im.height, (c, w, h) => { c.drawImage(im, 0, 0); const id = c.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 250) { d[i] = d[i] * 0.55 + 20; d[i + 1] = d[i + 1] * 0.35; d[i + 2] = d[i + 2] * 0.35; } c.putImageData(id, 0, 0); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAn; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
  const NB = 24, planeG = new THREE.PlaneGeometry(1, 1);
  const berryMs = berryTexs.map(t => { const m = new THREE.InstancedMesh(planeG, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.06, toneMapped: false, color: 0xf2e6e6 }), NB / 4); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
  const BD = (() => { const R = rng(31); return Array.from({ length: NB }, (_, i) => { const side = i % 2 ? 1 : -1, ph = i * 2.399; return { x: side * (2.8 + (i % 4) * 0.5 + R() * 0.4), y: 0.2 + R() * 5.4, z: -2.8 + R() * 3.6, s: 0.5 + R() * 0.35, ph: R() * 6, sp: 0.4 + R() * 0.6, dx: side, dz: Math.sin(ph) * 0.5, vy: 2 + R() * 4, vo: 2.5 + R() * 4.5, rot: R() * 6 }; }); })();
  // transformação local da garrafa principal (com inclinação em torno do centro) -> mundo
  const BC = 2.8, _ml = new THREE.Vector3();
  function mapLocal(x, y, z, o = _ml) { const m = S.b.m, T = m.tiltEff || 0, c = Math.cos(T), sn = Math.sin(T), sc = m.s, pv = m.pv || BC; o.set(m.x + sc * (c * x - sn * (y - pv)), m.y + sc * (pv + sn * x + c * (y - pv)), m.z + z * sc); return o; }

  // ---------- trilha de doce de leite (fita 3D que a baleia deixa ao circular a garrafa) ----------
  const NRG = 150, NR = 10;
  const rib = (() => {
    const pos = new Float32Array(NRG * NR * 3), nor = new Float32Array(NRG * NR * 3), uv = new Float32Array(NRG * NR * 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const idx = new Uint16Array((NRG - 1) * NR * 6); let ic = 0;
    for (let j = 0; j < NRG - 1; j++) for (let i = 0; i < NR; i++) { const a = j * NR + i, b = j * NR + (i + 1) % NR, c = (j + 1) * NR + i, d = (j + 1) * NR + (i + 1) % NR; idx[ic++] = a; idx[ic++] = b; idx[ic++] = c; idx[ic++] = b; idx[ic++] = d; idx[ic++] = c; }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(g, ribbonM); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
    return { mesh, pos, nor, uv, g };
  })();
  const RW = 2.7; // raio da órbita da baleia
  const bez = (A, C, B, t, o) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; o.x = a * A[0] + b * C[0] + c * B[0]; o.y = a * A[1] + b * C[1] + c * B[1]; o.z = a * A[2] + b * C[2] + c * B[2]; return o; };
  const orb = (s, o) => { const th = Math.PI + Math.PI * 2 * 2.5 * s, r = RW * (1 - 0.1 * s), y = lerp(5.6, 1.2, Math.pow(s, 0.85)); o.x = Math.cos(th) * r; o.y = y; o.z = Math.sin(th) * r; return o; };
  const _o1 = { x: 0, y: 0, z: 0 };
  function orbitPt(u, o) {
    if (u < 0.22) { orb(0, _o1); return bez([-9.5, 7.5, 2.5], [-6, 8.6, -2], [_o1.x, _o1.y, _o1.z], clamp(u / 0.22, 0, 1), o); }
    if (u < 0.82) return orb((u - 0.22) / 0.6, o);
    orb(1, _o1); return bez([_o1.x, _o1.y, _o1.z], [_o1.x + 1.5, _o1.y + 2, _o1.z + 2], [11, 8.2, 2.5], clamp((u - 0.82) / 0.18, 0, 1), o);
  }
  const _pA = { x: 0, y: 0, z: 0 }, _pB = { x: 0, y: 0, z: 0 }, _tt = new THREE.Vector3(), _n1 = new THREE.Vector3(), _n2 = new THREE.Vector3(), _ref = new THREE.Vector3(0, 1, 0), _ref2 = new THREE.Vector3(1, 0, 0);
  const rpts = Array.from({ length: NRG }, () => new THREE.Vector3()), rrad = new Float32Array(NRG);
  function updRibbon(head, tail, melt, bx, by, s) {
    const span = Math.max(1e-4, head - tail);
    for (let j = 0; j < NRG; j++) {
      const k = j / (NRG - 1), u = lerp(tail, head, k), lag = clamp((1 - k) * span / 0.3, 0, 1);
      orbitPt(u, _pA); let x = _pA.x, z = _pA.z; const y = _pA.y;
      if (u >= 0.2 && u < 0.86) { const rr = Math.hypot(x, z) || 1, tg = outR(clamp(y, 0.2, SH1)) * 1.09 + 0.14; const nr = lerp(lerp(rr, tg, smooth(lag * 1.6)), tg, melt); x *= nr / rr; z *= nr / rr; }
      mapLocal(x, y, z, rpts[j]);
      rrad[j] = 0.115 * s * smooth(k / 0.3) * (1 - 0.45 * smooth((k - 0.85) / 0.15)) * (1 - melt * 0.92);
    }
    for (let j = 0; j < NRG; j++) {
      const a = rpts[Math.max(0, j - 1)], b = rpts[Math.min(NRG - 1, j + 1)];
      _tt.subVectors(b, a).normalize(); _n1.crossVectors(_tt, Math.abs(_tt.y) > 0.95 ? _ref2 : _ref).normalize(); _n2.crossVectors(_tt, _n1);
      for (let i = 0; i < NR; i++) {
        const ph = i / NR * Math.PI * 2, c = Math.cos(ph), sn = Math.sin(ph), kk = (j * NR + i) * 3;
        const nx = _n1.x * c + _n2.x * sn, ny = _n1.y * c + _n2.y * sn, nz = _n1.z * c + _n2.z * sn;
        rib.pos[kk] = rpts[j].x + nx * rrad[j]; rib.pos[kk + 1] = rpts[j].y + ny * rrad[j]; rib.pos[kk + 2] = rpts[j].z + nz * rrad[j]; rib.nor[kk] = nx; rib.nor[kk + 1] = ny; rib.nor[kk + 2] = nz;
        rib.uv[(j * NR + i) * 2] = i / NR; rib.uv[(j * NR + i) * 2 + 1] = j * 0.2;
      }
    }
    rib.g.attributes.position.needsUpdate = true; rib.g.attributes.normal.needsUpdate = true; rib.g.attributes.uv.needsUpdate = true;
  }

  // ---------- partículas determinísticas (função da idade 0..1) ----------
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function mkBurst(n, geo, mat, seed, init) {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.visible = false; scene.add(m);
    const R = rng(seed), P = []; for (let i = 0; i < n; i++) P.push(init(R, i)); return { m, P, n };
  }
  function runBurst(b, age, dur, g, ox, oy, oz, sk, tilt = 0, vk = 1) {
    if (age <= 0.001 || age >= 0.999) { b.m.visible = false; return; }
    b.m.visible = true; const t = age * dur, fade = 1 - smooth((age - 0.55) / 0.45), ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i < b.n; i++) {
      const p = b.P[i], sc = p.s * fade * sk, px0 = p.x * ct - p.y * st, py0 = p.x * st + p.y * ct, vx0 = (p.vx * ct - p.vy * st) * vk, vy0 = (p.vx * st + p.vy * ct) * vk;
      _m4.compose(_p.set(ox + px0 + vx0 * t, oy + py0 + vy0 * t - 0.5 * g * t * t, oz + p.z + p.vz * t), _q.identity(), _s.set(sc, sc * (1 + Math.min(0.8, Math.abs(p.vy - g * t) * 0.05)), sc)); b.m.setMatrixAt(i, _m4);
    }
    b.m.instanceMatrix.needsUpdate = true;
  }
  const sphereG = new THREE.SphereGeometry(1, 10, 8);
  const sprayB = mkBurst(70, sphereG, new THREE.MeshBasicMaterial({ color: 0xeafffb }), 7, R => { const a = R() * 6.28, sp = 0.5 + R() * 2.4; return { x: (R() - 0.5) * 3, y: 0, z: (R() - 0.5) * 1.5, vx: Math.cos(a) * sp, vy: 4 + R() * 6.5, vz: Math.sin(a) * sp * 0.4, s: 0.03 + Math.pow(R(), 2) * 0.08 }; });
  const dustB = mkBurst(70, sphereG, new THREE.MeshBasicMaterial({ color: 0xf6d9a0 }), 9, R => { const a = R() * 6.28, sp = 1 + R() * 3.4; return { x: (R() - 0.5) * 2.4, y: 0, z: (R() - 0.5) * 1, vx: Math.cos(a) * sp, vy: 0.8 + R() * 2.2, vz: Math.sin(a) * sp * 0.3, s: 0.04 + R() * 0.09 }; });
  const dropB = mkBurst(90, sphereG, caramelDrop, 13, R => { const a = R() * 6.28, sp = 1.4 + R() * 3.4; return { x: Math.cos(a) * 1.1, y: (R() - 0.2) * 3, z: Math.sin(a) * 1.1, vx: Math.cos(a) * sp, vy: 1.2 + R() * 3.4, vz: Math.sin(a) * sp, s: 0.04 + Math.pow(R(), 2) * 0.12 }; });

  // =====================================================================
  // SERVIR NA TAÇA: líquido da taça (shader), fio viscoso com física de partículas, espuma, respingos, chantilly, canela, gelo
  // =====================================================================
  const CARAMEL = 0xb9764a, FINAL = new THREE.Color(0xd09660);
  const ING = [0xd48f1a, 0xf7e2bd, 0x86441a, 0xffffff, 0xe6cf9e];
  const rimU = { value: new THREE.Color(0xffd2e8) };
  const fresnelGlass = (o, a0, a1) => { const m = mPhy({ metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...o });
    m.onBeforeCompile = sh => { sh.uniforms.uRim = rimU; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {').replace('#include <dithering_fragment>', `float frG = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
      gl_FragColor.a = clamp(${a0.toFixed(2)} + frG * ${a1.toFixed(2)}, 0.0, 1.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uRim, clamp(frG * 0.75, 0.0, 0.75));
      #include <dithering_fragment>`); }; return m; };
  const crystalM = fresnelGlass({ color: 0xeef4ff, roughness: 0.02, envMapIntensity: 0.9 }, 0.07, 0.93);
  const liqUni = () => ({
    uB: { value: new Float32Array([1, 2, 3, 3.1, 3.2]) }, uC: { value: ING.map(c => new THREE.Color(c)) },
    uMix: { value: 0 }, uLevel: { value: 0 }, uTime: { value: 0 }, uFinal: { value: FINAL }, uAmp: { value: 0 }, uR: { value: 1 },
    uN: { value: new THREE.Vector3(0, 1, 0) }, uLN: { value: 0 }, uFoam: { value: 0 }, uFoamCol: { value: new THREE.Color(0xfff4e0) },
  });
  function liquidMat(uni, cap, solid, rough = 0.2) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni, { uCap: { value: cap ? 1 : 0 }, uSolid: { value: solid ? 1 : 0 } });
      sh.vertexShader = sh.vertexShader.replace('void main() {', `varying vec3 vLP; uniform float uTime; uniform float uAmp; uniform float uCap; uniform float uR;
        float hgt(vec2 q){ float l = length(q); float d = l * uR; float men = 0.05 * pow(smoothstep(0.78, 1.0, l), 2.0);
          float w = uAmp * 0.07 * sin(d * 15.0 - uTime * 8.0) * exp(-d * 1.4) + uAmp * 0.03 * sin(q.x * 7.0 + uTime * 5.0) * cos(q.y * 6.0 - uTime * 4.0) * (0.4 + l);
          return w + men; }
        void main() {`)
        .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal);
        if (uCap > 0.5) { float e = 0.03; float hx = hgt(position.xz + vec2(e, 0.0)) - hgt(position.xz - vec2(e, 0.0)); float hz = hgt(position.xz + vec2(0.0, e)) - hgt(position.xz - vec2(0.0, e)); objectNormal = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e))); }`)
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); vLP = position;
        if (uCap > 0.5) transformed.y += hgt(position.xz);`);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `vec3 gLiq;
        varying vec3 vLP; uniform float uMix; uniform float uLevel; uniform float uTime; uniform vec3 uFinal; uniform float uCap; uniform float uSolid;
        uniform vec3 uN; uniform float uLN; uniform float uFoam; uniform vec3 uFoamCol;
        float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){return nz(p)*0.55+nz(p*2.1+7.0)*0.3+nz(p*4.3+3.0)*0.15;}
        vec3 liq(vec3 p, float ph){
          float ang = atan(p.x, p.z);
          float vein = fbm(vec2(ang * 3.0 - uTime * 0.6, ph * 5.0 + uTime * 0.8));
          return uFinal * (0.9 + 0.2 * vein);
        }
        void main() {`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        if (uCap < 0.5 && dot(vLP, uN) > uLN) discard;
        float phv = uCap > 0.5 ? uLevel - 0.002 : dot(vLP, uN) / max(uN.y, 0.4);
        diffuseColor.rgb = liq(vLP, phv);
        if (uCap > 0.5 && uFoam > 0.01) {
          vec2 g = vLP.xz * 16.0; vec2 ig = floor(g), fg = fract(g); float dm = 9.0;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)); vec2 r = o + vec2(hsh(ig + o), hsh(ig + o + 11.0)) - fg; dm = min(dm, dot(r, r)); }
          float cell = smoothstep(0.34, 0.02, sqrt(dm)); float l = length(vLP.xz); float f = uFoam * (1.0 - smoothstep(0.15, 1.0, l) * 0.55);
          diffuseColor.rgb = mix(diffuseColor.rgb, uFoamCol * (0.82 + 0.25 * cell), f * (0.45 + 0.55 * cell));
        }
        gLiq = diffuseColor.rgb;`)
        .replace('#include <dithering_fragment>', `float frL = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
        gl_FragColor.rgb += gLiq * (0.04 + frL * 0.25);
        #include <dithering_fragment>`);
    };
    return m;
  }
  const capProfile = Array.from({ length: 29 }, (_, i) => new THREE.Vector2(i / 28, 0));
  function mkLiquid(profile, uni, solid = false) {
    const wall = new THREE.Mesh(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), 72), liquidMat(uni, false, solid));
    const cap = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 72), liquidMat(uni, true, solid, 0.1));
    wall.frustumCulled = false; cap.frustumCulled = false; return { wall, cap };
  }
  // ---------- taça coupe de cristal ----------
  const glassG = new THREE.Group(); scene.add(glassG); glassG.visible = false;
  const GO = [[0.001, 0], [0.64, 0], [0.68, 0.035], [0.6, 0.085], [0.22, 0.15], [0.075, 0.24], [0.052, 0.6], [0.05, 2.5], [0.07, 2.85], [0.2, 3.02], [0.6, 3.2], [0.95, 3.45], [1.09, 3.75], [1.12, 3.9]];
  const GOs = spline2(GO, 110); const GI = GOs.filter(p => p.y > 2.8).map(p => new THREE.Vector2(Math.max(0.001, p.x - 0.04), p.y - 0.035)).reverse();
  const coupe = new THREE.Mesh(new THREE.LatheGeometry([...GOs, new THREE.Vector2(1.11, 3.93), new THREE.Vector2(1.09, 3.945), ...GI], 110), crystalM); coupe.renderOrder = 5; glassG.add(coupe);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.105, 0.022, 10, 110), crystalM); rimT.rotation.x = Math.PI / 2; rimT.position.y = 3.93; glassG.add(rimT);
  const gProfile = GOs.filter(p => p.y > 2.98).map(p => [Math.max(0.001, p.x - 0.05), p.y - 0.04]); gProfile.unshift([0.001, 3.0]);
  const gU = liqUni(); gU.uMix.value = 1; gU.uLevel.value = 3.5;
  const gl = mkLiquid(gProfile, gU, true); glassG.add(gl.wall, gl.cap);
  const gRad = y => { for (let i = 1; i < gProfile.length; i++) if (gProfile[i][1] >= y) { const a = gProfile[i - 1], b = gProfile[i]; return lerp(a[0], b[0], (y - a[1]) / Math.max(1e-4, b[1] - a[1])); } return 1.0; };
  const gRuns = [0.4, 2.3, 3.9, 5.2].map((a, i) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 6, 10), caramelDrop); m.visible = false; glassG.add(m); return { m, a, y: 0, ph: i }; });
  const creamG = new THREE.Group(); const creamM = mPhy({ color: 0xf8f3ea, roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color(0xf4e9d8), envMapIntensity: 0.7, clearcoat: 0.08, clearcoatRoughness: 0.5, emissive: 0x6a6258, emissiveIntensity: 0.3 });
  { const rings = 26, seg = 48, prof = [[0.46, 0], [0.46, 0.06], [0.42, 0.16], [0.36, 0.2], [0.34, 0.25], [0.29, 0.32], [0.25, 0.38], [0.2, 0.46], [0.15, 0.52], [0.09, 0.58], [0.03, 0.63], [0.001, 0.65]];
    const pts = spline2(prof, rings); const pos = [], idx = [];
    for (let j = 0; j < pts.length; j++) for (let i = 0; i <= seg; i++) { const th = i / seg * Math.PI * 2, y = pts[j].y; const sh = 1 + 0.17 * Math.cos(9 * th + y * 11) * (1 - y * 0.7); pos.push(Math.cos(th) * pts[j].x * sh, y, Math.sin(th) * pts[j].x * sh); }
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    creamG.add(new THREE.Mesh(g, creamM)); }
  glassG.add(creamG); creamG.visible = false;
  const CIN = 300; const cinn = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mPhy({ color: 0x8a4b22, roughness: 0.9, sheen: 0.3 }), CIN); cinn.frustumCulled = false; glassG.add(cinn); cinn.visible = false;
  { const R = rng(31); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < CIN; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 0.9, s = 0.008 + Math.pow(R(), 2) * 0.03; q.setFromEuler(e.set(R() * 6, R() * 6, R() * 6)); m4.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), q, new THREE.Vector3(s, s * (0.5 + R()), s)); cinn.setMatrixAt(i, m4); } }
  const gshadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); gshadow.rotation.x = -Math.PI / 2; gshadow.position.y = 0.006; glassG.add(gshadow);
  // ---------- fio viscoso: cadeia de partículas balísticas + tubo contínuo ----------
  const NSM = 70, NRT = 12;
  const thr = (() => {
    const pos = new Float32Array(NSM * NRT * 3), nor = new Float32Array(NSM * NRT * 3), uv = new Float32Array(NSM * NRT * 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const idx = new Uint16Array(NSM * NRT * 6); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    const mesh = new THREE.Mesh(g, ribbonM); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
    return { mesh, P: [], acc: 0, lastFlow: false, impact: 0, pos, nor, uv, idx, g, hitX: 0 };
  })();
  const splash = (() => {
    const N = 90, m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mStd({ color: 0xffffff, roughness: 0.1, envMapIntensity: 1.6 }), N); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); scene.add(m);
    const D = Array.from({ length: N }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, life: 0 }));
    return { m, D, N, i: 0 };
  })();
  const _c = new THREE.Color();
  function spawnDrop(x, y, z, vx, vy, vz, s, col) { const d = splash.D[splash.i = (splash.i + 1) % splash.N]; Object.assign(d, { on: true, x, y, z, vx, vy, vz, s, life: 3 }); _c.set(col); splash.m.setColorAt(splash.i, _c); splash.m.instanceColor.needsUpdate = true; }
  const _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
  function updateSplash(dt, surfY) {
    for (let i = 0; i < splash.N; i++) {
      const d = splash.D[i];
      if (d.on) { d.vy -= 12 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.life -= dt; if (d.y < surfY && d.vy < 0 || d.life <= 0) d.on = false; }
      if (d.on) { _v.set(d.vx, d.vy, d.vz); const sp = _v.length(); _q.setFromUnitVectors(_up, _v.normalize()); const st = 1 + Math.min(1.2, sp * 0.18); _m4.compose(_p.set(d.x, d.y, d.z), _q, _s.set(d.s, d.s * st, d.s)); }
      else _m4.makeScale(0, 0, 0);
      splash.m.setMatrixAt(i, _m4);
    }
    splash.m.instanceMatrix.needsUpdate = true;
  }
  const _t = new THREE.Vector3(), _n1b = new THREE.Vector3(), _n2b = new THREE.Vector3(), _refb = new THREE.Vector3(0, 0, 1), _ref2b = new THREE.Vector3(1, 0, 0);
  function updateThread(cfg) {
    const { dt, T } = cfg, P = thr.P, g = 11;
    if (cfg.flow > 0.03) {
      thr.acc += dt * 85; const sp0 = (0.45 + 0.55 * cfg.flow);
      while (thr.acc >= 1) { thr.acc -= 1; P.push({ x: cfg.lx, y: cfg.ly, z: cfg.lz, vx: cfg.vx * sp0, vy: cfg.vy * sp0, vz: 0, r: cfg.baseR * (0.55 + 0.45 * cfg.flow), v0: Math.hypot(cfg.vx, cfg.vy) * sp0 + 0.3, link: thr.lastFlow, lb: false }); thr.lastFlow = true; }
    } else { thr.lastFlow = false; thr.acc = 0; }
    thr.impact *= Math.exp(-dt * 6); let kick = 0;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.vy -= g * dt; p.vx *= 1 - cfg.visc * 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (cfg.tx !== undefined && p.y < cfg.ly - 0.1) { const k = Math.min(1, 2.2 * dt); p.x += (cfg.tx - p.x) * k; p.z *= 1 - k; }
      if (p.y <= cfg.surfY) { kick += p.r * Math.abs(p.vy); const nxt = P[i + 1]; if (nxt && nxt.link) nxt.lb = true; thr.hitX = p.x;
        if (Math.random() < 0.18 * (1 - cfg.visc * 0.6)) { const a = Math.random() * 6.28, s = 0.4 + Math.random() * 0.9; spawnDrop(p.x, cfg.surfY + 0.02, p.z, Math.cos(a) * s, 1.6 + Math.random() * 1.8, Math.sin(a) * s, 0.012 + Math.random() * 0.02 + p.r * 0.2, cfg.col); }
        P.splice(i, 1); }
    }
    thr.impact += kick * 0.05;
    const pts = [];
    const n = P.length; if (n === 0) { thr.g.setDrawRange(0, 0); thr.mesh.visible = false; return; }
    const e = 0.16 + 0.3 * (1 - cfg.visc);
    if (P[0].lb) pts.push({ x: P[0].x + P[0].vx * 0.02, y: cfg.surfY, z: P[0].z, r: Math.max(0.012, P[0].r * 0.8), link: true });
    for (let i = 0; i < n; i++) {
      const p = P[i], sp = Math.hypot(p.vx, p.vy); let r = p.r * Math.pow(p.v0 / Math.max(sp, p.v0 * 0.5), e); r = Math.max(r, p.r * 0.32);
      const fromNew = n - 1 - i; if (thr.lastFlow && cfg.visc > 0.5) r *= 1 + 0.7 * Math.exp(-fromNew / 3.5); if (!thr.lastFlow) r *= smooth(fromNew / 9) * 0.92 + 0.08;
      let x = p.x, z = p.z; const h = p.y - cfg.surfY;
      if (cfg.coil > 0 && h < 1.5) { const am = cfg.coil * Math.pow(1 - clamp(h / 1.5, 0, 1), 1.2); const ph = T * 5.5 - h * 4.0; x += Math.cos(ph) * am; z += Math.sin(ph) * am; }
      x += Math.sin(T * 4 + p.y * 3) * 0.02 * cfg.visc;
      pts.push({ x, y: p.y, z, r, link: p.link || (i === 0 && pts.length > 0) });
    }
    const m = Math.min(pts.length, NSM); const pos = thr.pos, nor = thr.nor, uv = thr.uv, idx = thr.idx; let len = 0;
    for (let j = 0; j < m; j++) {
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(m - 1, j + 1)];
      _t.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = _t.length() || 1; _t.divideScalar(l);
      _n1b.crossVectors(_t, Math.abs(_t.z) > 0.9 ? _ref2b : _refb).normalize(); _n2b.crossVectors(_t, _n1b);
      if (j > 0) len += Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y);
      const pt = pts[j];
      for (let i = 0; i < NRT; i++) {
        const ph = i / NRT * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph), k = (j * NRT + i) * 3;
        const nx = _n1b.x * c + _n2b.x * s, ny = _n1b.y * c + _n2b.y * s, nz = _n1b.z * c + _n2b.z * s;
        pos[k] = pt.x + nx * pt.r; pos[k + 1] = pt.y + ny * pt.r; pos[k + 2] = pt.z + nz * pt.r; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
        uv[(j * NRT + i) * 2] = i / NRT; uv[(j * NRT + i) * 2 + 1] = len * 0.6;
      }
    }
    let ic = 0;
    for (let j = 0; j < m - 1; j++) { if (!pts[j + 1].link || pts[j + 1].r < 0.006) continue; for (let i = 0; i < NRT; i++) { const a = j * NRT + i, b = j * NRT + (i + 1) % NRT, c = (j + 1) * NRT + i, d = (j + 1) * NRT + (i + 1) % NRT; idx[ic++] = a; idx[ic++] = b; idx[ic++] = c; idx[ic++] = b; idx[ic++] = d; idx[ic++] = c; } }
    thr.g.attributes.position.needsUpdate = true; thr.g.attributes.normal.needsUpdate = true; thr.g.attributes.uv.needsUpdate = true; thr.g.index.needsUpdate = true; thr.g.setDrawRange(0, ic); thr.mesh.visible = ic > 0;
  }
  let ampG = 0, foamG = 0;
  const gxA = SP(-0.35), tiltA = SP(0), ckA = SP(1);
  // (bloco de servir inserido abaixo)
  const _tv = new THREE.Vector3(), _sp = new THREE.Vector3(), _sp2 = new THREE.Vector3(), _ba = new THREE.Vector3(), _bb = new THREE.Vector3(), _bab = new THREE.Vector3(), _bq = new THREE.Vector3(), _bc = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _zax = new THREE.Vector3(0, 0, 1);
  // ---------- estado dinâmico ----------
  let dirty = true, lastT = 0, hoverIdx = -1, selIdx = -1, warming = false;
  const halfH = () => S.dist * Math.tan(THREE.MathUtils.degToRad(14));

  function apply() {
    const T = S.t; let dt = clamp(T - lastT, 0, 0.05); if (lastT === 0 || dt === 0) dt = dt || 0.016; lastT = T;
    camera.position.set(S.camX + Math.sin(S.camAz) * Math.cos(S.pitch) * S.dist + S.px * 0.5, S.camY + Math.sin(S.pitch) * S.dist - S.py * 0.3, Math.cos(S.camAz) * Math.cos(S.pitch) * S.dist);
    camera.lookAt(S.camX, S.camY, 0); if (S.camRoll) camera.rotateZ(S.camRoll);
    { const swI = S.sweepI * Math.pow(Math.sin(Math.PI * clamp(S.sweep, 0, 1)), 0.7); swU.uSw.value.set((clamp(S.sweep, 0, 1) * 2 - 1) * 2.8, 2.5, swI, 0); rimP.intensity = 1.3 + 1.6 * swI; rimY.intensity = 0.9 + 1.0 * swI; }
    const hH = halfH(), hW = hH * camera.aspect;
    S.b.m.tiltEff = spring(tiltA, S.b.m.tilt, 60, 0.6, dt);
    // garrafas
    SLOTS.forEach((k, i) => {
      const b = S.b[k], n = bots[k], h = HV[k];
      n.root.visible = warming || b.y > -13;
      if (!n.root.visible) { n.shadow.visible = n.hm.visible = false; return; }
      spring(h.h, hoverIdx === i && S.ia > 0.5 ? 1 : 0, 70, 0.6, dt); spring(h.sel, selIdx === i ? 1 : 0, 55, 0.7, dt); spring(h.o, selIdx >= 0 && selIdx !== i ? 1 : 0, 55, 0.8, dt); spring(h.spin, h.spinT, 26, 0.55, dt);
      const lift = h.h.x * 0.34 + h.sel.x * 0.18, sc = b.s * (1 + 0.06 * h.h.x + 0.07 * h.sel.x - 0.04 * h.o.x);
      { const T0 = b.tiltEff || 0, pv = b.pv || BC; n.root.position.set(b.x + sc * pv * Math.sin(T0), b.y + lift + sc * pv * (1 - Math.cos(T0)), b.z + h.sel.x * 0.9); n.root.rotation.z = T0; } n.root.scale.setScalar(sc);
      { const ck = spring(ckA, b.cork === undefined ? 1 : b.cork, 90, 0.32, dt); n.cap.visible = ck > 0.002; n.cap.position.y = LIP_Y - 0.02 + (1 - ck) * 4.0; n.cap.rotation.y = (1 - clamp(ck, 0, 1)) * 2.0; n.cap.rotation.z = (1 - clamp(ck, 0, 1)) * 0.25; }
      n.spin.rotation.y = b.yaw + S.userYaw[k] + h.spin.x + S.px * 0.25 + Math.sin(T * 0.6 + i * 1.7) * 0.3 * S.spin * (1 - 0.8 * Math.min(1, h.h.x + h.sel.x));
      n.shadow.visible = Math.abs(b.tiltEff || 0) < 0.3; n.shadow.position.set(b.x, b.y + 0.02, b.z + h.sel.x * 0.9); n.shadow.scale.setScalar(3.6 * sc); n.shadow.material.opacity = 0.9 * (1 - clamp((b.y + 3 - 0.0) * 0.0, 0, 1));
      n.hm.visible = S.halo > 0.01; if (n.hm.visible) { n.hm.position.set(b.x, b.y + 2.5 * b.s, b.z - 2); n.hm.scale.setScalar(10 * b.s * (1 + 0.1 * h.h.x + 0.14 * h.sel.x)); n.hm.material.opacity = S.halo * (0.62 + 0.38 * h.h.x + 0.3 * h.sel.x - 0.25 * h.o.x); }
    });
    labU.uMorph.value = S.morph;
    // escorridos no ombro (garrafa principal)
    RUNS.forEach(o => { const on = S.drips > 0.01; o.g.visible = on; if (!on) return; const y0 = 3.4, len = o.len * smooth(S.drips), ytip = y0 - len, rad = 1.03; o.g.position.set(Math.sin(o.a) * rad, 0, Math.cos(o.a) * rad); o.g.rotation.set(0, o.a, 0);
      o.body.scale.set(o.w * 0.85, Math.max(0.001, len), o.w * 0.28); o.body.position.set(0, y0 - len / 2, 0); o.tip.scale.set(o.w, o.w * 1.5, o.w * 0.42); o.tip.position.set(0, ytip, 0); o.top.scale.set(o.w * 1.25, 0.1, o.w * 0.4); o.top.position.set(0, y0 + 0.02, 0); });
    // mapa 3D do Brasil
    yawG.visible = mapShadow.visible = warming || S.mapY > -11;
    if (yawG.visible) {
      yawG.rotation.y = S.mapRy; tiltG.rotation.x = S.mapRx; yawG.position.set(S.mapX, S.mapY, 0); yawG.scale.setScalar(S.mapS); yawG.updateMatrixWorld(true);
      pinRings.forEach((r, i) => { const ph = (T * 0.55 + i * 0.5) % 1; r.scale.setScalar(0.12 + ph * 0.75); r.material.opacity = (1 - ph) * 0.85 * S.pin; r.visible = S.pin > 0.01; }); pinDot.visible = S.pin > 0.01;
      mapShadow.position.set(S.mapX, S.mapY - 3.6 * S.mapS, -1); mapShadow.scale.setScalar(S.mapS);
    }
    // baleia
    whale.visible = warming || S.wv > 0.01;
    if (whale.visible) {
      let x, y, z = 0, W, rot = S.wr, fl = S.wf;
      if (S.wm > 1.5) {
        const sp = _sp.copy(spLocal); sp.z += S.wW * 0.42 + S.wrise; mapMesh.localToWorld(sp); const u = S.wlaunch;
        x = sp.x - 17 * u; y = sp.y + 9 * u + Math.sin(Math.PI * clamp(u, 0, 1)) * 3.5; z = sp.z + 2 * u; W = S.wW;
      } else if (S.wm > 0.5) {
        const m = S.b.m, u = clamp(S.wu, 0, 1), e = 0.004;
        orbitPt(u, _pA); orbitPt(Math.min(1, u + e), _pB); const a2 = { x: _pB.x, y: _pB.y }; orbitPt(Math.max(0, u - e), _pB);
        const dx = (a2.x - _pB.x) / (2 * e) / 10, dy = (a2.y - _pB.y) / (2 * e) / 10;
        mapLocal(_pA.x, _pA.y, _pA.z, _sp); x = _sp.x; y = _sp.y; z = _sp.z; W = 3.2 * m.s;
        fl = clamp(dx * 2.2, -1, 1); if (Math.abs(fl) < 0.12) fl = fl < 0 ? -0.12 : 0.12; rot = clamp(dy / (Math.abs(dx) + 1.5), -0.5, 0.5) * 0.7 * Math.sign(fl) + (m.tilt || 0);
      } else { x = S.camX + S.wnx * hW; y = S.camY + S.wny * hH; W = S.wh * 2 * hH / WASP; }
      y += Math.sin(T * 1.7) * 0.09 * S.bob; rot += Math.sin(T * 1.3) * 0.04 * S.bob;
      whale.material.depthTest = S.wm < 1.5;
      whale.position.set(x, y, z); whale.scale.set(W * fl, W, 1); whale.quaternion.copy(camera.quaternion); whale.rotateZ(rot);
    }
    // fita de doce de leite
    rib.mesh.visible = warming || S.rv > 0.01;
    if (rib.mesh.visible) { const m = S.b.m; updRibbon(clamp(S.rhead, 0, 1), clamp(S.rtail, 0, S.rhead - 0.001), S.melt, m.x, m.y, m.s); }
    // partículas
    if (S.wm > 1.5) { const o = _sp2.copy(spLocal).applyMatrix4(mapMesh.matrixWorld); runBurst(sprayB, S.spray, 2.4, 11, o.x, o.y + 0.1, o.z + 0.4, 0.38, 0, 0.45); }
    else runBurst(sprayB, S.spray, 2.4, 11, S.spx * hW, S.camY + S.spy * hH, 0.5, 1);
    runBurst(dustB, S.dust, 2.0, 5, S.dpx * hW, S.camY + S.dpy * hH, 0.5, 1);
    { const m = S.b.m; mapLocal(0, 2.4, 0, _sp); runBurst(dropB, S.cdrop, 2.2, 9, _sp.x, _sp.y, _sp.z, m.s, m.tilt || 0); }
    // ---------- taça ----------
    glassG.visible = warming || S.gvis > 0.001;
    let gsurf = -99;
    if (glassG.visible) {
      const gx = spring(gxA, S.gx, 55, 0.85, dt), gy = S.gy + (1 - smooth(S.gvis)) * -4; glassG.position.set(gx, gy, 0); glassG.scale.setScalar(S.gs);
      const lv = lerp(3.05, 3.7, S.glevel); gsurf = gy + lv * S.gs;
      gU.uLevel.value = lv; gU.uLN.value = lv; gU.uTime.value = T; gU.uN.value.set(0, 1, 0);
      const on = S.glevel > 0.003; gl.wall.visible = gl.cap.visible = on;
      if (on) { const r = gRad(lv) * 0.999; gl.cap.position.y = lv; gl.cap.scale.set(r, 1, r); gU.uR.value = r * S.gs; }
      creamG.visible = S.cream > 0.01; if (creamG.visible) { creamG.position.set(0, lv - 0.02, 0); creamG.scale.setScalar(smooth(S.cream) * 1.25); }
      cinn.visible = S.cinn > 0.01; if (cinn.visible) { cinn.position.y = lv + 0.012; cinn.scale.setScalar(smooth(S.cinn)); }
      gRuns.forEach((o, i) => { const act = false; o.m.visible = act; if (!act) { o.y = 0; return; }
        o.y = Math.min(0.55 + i * 0.12, o.y + dt * (0.1 - o.y * 0.12) * (1 - i * 0.1)); const y = lv - 0.02 - o.y, rad = gRad(y) * 0.985 - 0.02;
        o.m.position.set(Math.sin(o.a) * rad, y, Math.cos(o.a) * rad); o.m.rotation.set(0, o.a, -0.25); o.m.scale.set(1, 0.4 + o.y * 2.2, 0.55); });
    }
    // fio de doce de leite saindo da boca da garrafa inclinada
    if (S.pour > 0.01 && gsurf > -90) {
      const m = S.b.m; mapLocal(0, LIP_Y + 0.02, 0, _sp); const tl2 = m.tiltEff || 0;
      thr.mesh.material = ribbonM;
      updateThread({ dt, T, flow: smooth(S.pour), lx: _sp.x, ly: _sp.y, lz: 0, vx: -Math.sin(tl2) * 1.5, vy: Math.cos(tl2) * 1.5 - 0.4, baseR: 0.082, visc: 0.75, surfY: gsurf, coil: 0.045, col: CARAMEL });
      ampG += thr.impact * dt * 60 * 0.25; foamG = Math.min(0.8, foamG + thr.impact * 0.08);
    } else if (thr.P.length) updateThread({ dt, T, flow: 0, lx: 0, ly: 0, lz: 0, vx: 0, vy: 0, baseR: 0.05, visc: 0.8, surfY: gsurf, coil: 0.05, col: CARAMEL }); else thr.mesh.visible = false;
    ampG *= Math.exp(-dt * 1.4); foamG *= Math.exp(-dt * 0.35);
    gU.uAmp.value = Math.min(1.2, ampG); gU.uFoam.value = foamG * 0.45;
    updateSplash(dt, gsurf);
    // morangos fotográficos (billboards) sempre fora do corpo da garrafa
    const bOn = (S.berry > 0.01 || S.burst > 0.001) && S.burst < 0.999; berryMs.forEach(m => m.visible = warming || bOn);
    if (bOn || warming) {
      const m = S.b.m, t = S.burst * 2.4, fade = 1 - smooth((S.burst - 0.5) / 0.5);
      mapLocal(0, 0, 0, _ba); mapLocal(0, LIP_Y + 0.4, 0, _bb); _bab.subVectors(_bb, _ba); const ab2 = _bab.lengthSq();
      let bmin = 99, bpush = 0; const cnt4 = [0, 0, 0, 0];
      for (let i = 0; i < NB; i++) {
        const d = BD[i], fl = S.burst > 0.001 ? 0 : 1;
        mapLocal(d.x, d.y + Math.sin(T * 0.9 * d.sp + d.ph) * 0.18 * fl / m.s, d.z, _p);
        if (S.burst > 0.001) { _p.x += d.dx * d.vo * t; _p.z += d.dz * d.vo * t * 0.5; _p.y += d.vy * t - 0.5 * 9 * t * t; }
        const size = d.s * smooth(S.berry) * (S.burst > 0.001 ? fade : 1) * 1.15;
        _bq.subVectors(_p, _ba); const k = clamp(_bq.dot(_bab) / ab2, 0, 1); _bc.copy(_ba).addScaledVector(_bab, k);
        const need = outR(clamp(k * (LIP_Y + 0.4), 0.05, LIP_Y)) * 1.09 * m.s + size * 0.52 + 0.1;
        _bq.subVectors(_p, _bc); const dist = _bq.length(); bmin = Math.min(bmin, dist - need);
        if (dist < need) { bpush++; if (dist < 1e-4) _bq.set(1, 0, 0); else _bq.divideScalar(dist); _p.copy(_bc).addScaledVector(_bq, need); }
        _q2.setFromAxisAngle(_zax, d.rot + T * 0.25 * d.sp + t * 3 * (d.sp - 0.7)); _q.copy(camera.quaternion).multiply(_q2);
        _m4.compose(_p, _q, _s.set(size, size, 1)); const v = i % 4; berryMs[v].setMatrixAt(cnt4[v]++, _m4);
      }
      berryMs.forEach(mm => { mm.instanceMatrix.needsUpdate = true; }); S.wbmin = bmin; S.wbpush = bpush;
    }
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  let acc = 0, cnt = 0;
  const api = {
    S, renderer, scene, camera, tex, SLOTS,
    get dpr() { return dpr; },
    invalidate() { dirty = true; },
    resize,
    // posição na tela (px) do centro de cada garrafa e metade da largura
    screen(k) { const b = S.b[k], r = canvas.getBoundingClientRect(); _v.set(b.x, b.y + 2.6 * b.s, b.z).project(camera); const hh = halfH(), hw = hh * camera.aspect; return { x: (_v.x * 0.5 + 0.5) * r.width, y: (-_v.y * 0.5 + 0.5) * r.height, hw: 1.15 * b.s / hw * r.width / 2, hh: 2.9 * b.s / hh * r.height / 2, bottom: (-new THREE.Vector3(b.x, b.y, b.z).project(camera).y * 0.5 + 0.5) * r.height }; },
    projectPx(x, y, z = 0) { const r = canvas.getBoundingClientRect(); _v.set(x, y, z).project(camera); return { x: (_v.x * 0.5 + 0.5) * r.width, y: (-_v.y * 0.5 + 0.5) * r.height }; },
    pick(cx, cy) { const r = canvas.getBoundingClientRect(); let best = -1; SLOTS.forEach((k, i) => { if (S.b[k].y < -4) return; const s = api.screen(k); if (Math.abs(cx - r.left - s.x) < s.hw * 1.1 && Math.abs(cy - r.top - s.y) < s.hh * 1.05) best = i; }); return best; },
    setHover(i) { if (i !== hoverIdx && i >= 0) HV[SLOTS[i]].spinT += Math.PI * 2; hoverIdx = i; dirty = true; },
    setSelected(i) { selIdx = i; dirty = true; },
    get hover() { return hoverIdx; }, get selected() { return selIdx; },
    render() { dirty = false; apply(); try { renderer.render(scene, camera); } catch (e) { dirty = true; return false; } return true; },
    perf(dt) { cnt++; if (dt > 20.5 && dt < 120) acc++; if (cnt >= 60) { const slow = acc / cnt; acc = 0; cnt = 0; if (slow > 0.4 && dpr > 1) { dpr = Math.max(1, +(dpr - 0.25).toFixed(2)); resize(); } } },
    warm() {
      const num = o => { const r = {}; for (const k in o) if (typeof o[k] === 'number') r[k] = o[k]; return r; }; const keep = { ...num(S), b: Object.fromEntries(SLOTS.map(n => [n, num(S.b[n])])) }; warming = true; SLOTS.forEach((n, i) => Object.assign(S.b[n], { x: (i - 1.5) * 2.4, y: -3, s: 0.7 })); S.wm = 0; S.wv = 1; S.wnx = 0; S.wny = 0; S.wh = 0.3; S.halo = 0; S.gvis = 1; S.glevel = 1; S.cream = 1; S.cinn = 1; S.pour = 1; S.rv = 1; S.rhead = 0.5; S.rtail = 0.2; S.drips = 1; S.berry = 1; S.spray = S.dust = S.cdrop = 0.4; S.morph = 0.5;
      try { apply(); renderer.compile(scene, camera); renderer.render(scene, camera); } catch (e) { console.warn("warm", e); }
      warming = false; for (const key in keep) if (key !== 'b') S[key] = keep[key]; for (const n of SLOTS) Object.assign(S.b[n], keep.b[n]); lastT = 0; dirty = true;
    },
    setBg(r, g, b) { const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255; rimU.value.setHex(lum > 0.42 ? 0x4a2012 : 0xffd2e8); },
    dispose() { renderer.dispose(); },
  };
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
  resize();
  return api;
}
