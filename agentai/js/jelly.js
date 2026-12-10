// Água-viva bioluminescente 100% procedural (Three.js r160)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ shaders */
const BELL_VS = /* glsl */`
uniform float uTime; uniform float uPulse;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vH; varying float vA;
void main(){
  vec3 p = position;
  float h = clamp(p.y / 1.45, 0.0, 1.0);
  float ang = atan(p.z, p.x);
  float rim = pow(1.0 - h, 4.0);
  float k = 1.0 + 0.12 * uPulse * (1.0 - 0.5 * h) + rim * 0.035 * sin(ang * 14.0 + uTime * 2.0 + uPulse);
  p.xz *= k;
  p.y *= 1.0 - 0.06 * uPulse;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz; vP = position; vH = h; vA = ang;
  gl_Position = projectionMatrix * mv;
}`;
const BELL_FS = /* glsl */`
uniform float uTime; uniform float uBright; uniform float uPulse;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vH; varying float vA;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(vV);
  float fres = pow(1.0 - abs(dot(n, v)), 2.2);
  float canals = pow(abs(sin(vA * 4.0)), 26.0) * smoothstep(0.97, 0.12, vH);
  float mott = 0.5 + 0.5 * sin(vP.x * 8.0 + sin(vP.y * 6.0 + uTime * 0.3) * 2.0) * sin(vP.z * 8.0 + vP.y * 3.0);
  float rimGlow = pow(1.0 - vH, 6.0);
  float spec = pow(max(dot(n, normalize(vec3(0.4, 0.9, 0.5))), 0.0), 10.0);
  vec3 col = mix(vec3(0.42, 0.012, 0.006), vec3(1.0, 0.09, 0.035), fres);
  float a = fres * 0.8 + 0.05 + 0.08 * mott + canals * 0.26 + rimGlow * 0.5 + uPulse * 0.03;
  col += vec3(1.0, 0.3, 0.22) * spec * 0.22 + vec3(1.0, 0.22, 0.08) * canals * 0.5;
  gl_FragColor = vec4(col * a * uBright, 1.0);
}`;
const GLOW_VS = /* glsl */`
varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
const GLOW_FS = /* glsl */`
uniform vec3 uColor; uniform float uBright; uniform float uTime; uniform float uPulse; uniform float uOff; uniform float uBase;
varying vec3 vN; varying vec3 vV;
void main(){
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
  float br = uBase + 1.25 * f;
  br *= 0.85 + 0.2 * uPulse + 0.08 * sin(uTime * 2.3 + uOff);
  gl_FragColor = vec4(uColor * br * uBright, 1.0);
}`;
const STRAND_VS = /* glsl */`
attribute float aT; attribute float aPh; attribute float aSd; attribute float aSide;
uniform float uTime; uniform float uPulse; uniform float uAmp;
varying float vT; varying float vPh; varying float vSide;
void main(){
  vec3 p = position;
  float w = aT;
  p.xz *= 1.0 + 0.12 * uPulse * (1.0 - w) * (1.0 - w);
  float amp = uAmp * pow(w, 1.3) * (0.5 + aSd);
  p.x += sin(w * 6.0 - uTime * 0.9 + aPh) * amp;
  p.z += cos(w * 5.0 - uTime * 0.75 + aPh * 1.7) * amp;
  p.x += sin(w * 9.0 - uTime * 1.9 + aPh * 0.3) * amp * 0.25;
  p.y -= uPulse * 0.18 * w * (1.0 - w);
  vT = w; vPh = aPh; vSide = aSide;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const STRAND_FS = /* glsl */`
uniform float uTime; uniform float uBright; uniform float uAlpha;
varying float vT; varying float vPh; varying float vSide;
void main(){
  float fade = 1.0 - smoothstep(0.5, 1.0, vT);
  float trav = pow(0.5 + 0.5 * sin(vT * 16.0 - uTime * 2.2 + vPh), 5.0);
  vec3 c = mix(vec3(1.0, 0.05, 0.02), vec3(0.5, 0.008, 0.005), vT);
  c += vec3(0.9, 0.12, 0.06) * trav * 0.7;
  float a = fade * (0.38 + trav * 0.45) * uAlpha;
  gl_FragColor = vec4(c * a * uBright, 1.0);
}`;
const RIBBON_FS = /* glsl */`
uniform float uTime; uniform float uBright; uniform float uAlpha;
varying float vT; varying float vPh; varying float vSide;
void main(){
  float fade = 1.0 - smoothstep(0.7, 1.0, vT);
  float trav = pow(0.5 + 0.5 * sin(vT * 11.0 - uTime * 1.6 + vPh), 4.0);
  vec3 c = mix(vec3(1.0, 0.05, 0.02), vec3(0.5, 0.008, 0.005), vT * 0.8);
  c += vec3(0.9, 0.12, 0.06) * trav * 0.4;
  float a = (0.16 + 0.75 * pow(abs(vSide), 2.2)) * fade * uAlpha * (0.7 + trav * 0.6);
  gl_FragColor = vec4(c * a * uBright, 1.0);
}`;
const PTS_VS = /* glsl */`
attribute float aPh; uniform float uTime; uniform float uScale; uniform float uSize; uniform float uSc;
varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.65 + 0.35 * sin(uTime * 3.0 + aPh * 6.2831);
  gl_PointSize = uSize * uSc * uScale / -mv.z * tw;
  vA = tw;
  gl_Position = projectionMatrix * mv;
}`;
const PTS_FS = /* glsl */`
uniform float uBright; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 2.0);
  gl_FragColor = vec4(vec3(1.0, 0.38, 0.22) * a * 1.6 * uBright * vA, 1.0);
}`;
const SNOW_VS = /* glsl */`
attribute float aPh; attribute vec3 aDrift; uniform float uTime; uniform float uScale; uniform vec3 uBox;
varying float vA;
void main(){
  vec3 p = position;
  p.y = mod(p.y - uTime * aDrift.y + uBox.y * 0.5, uBox.y) - uBox.y * 0.5;
  p.x += sin(uTime * 0.2 * aDrift.x + aPh * 6.2831) * 0.6;
  p.z += cos(uTime * 0.17 * aDrift.z + aPh * 9.0) * 0.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float d = -mv.z;
  gl_PointSize = (0.05 + aPh * 0.05) * uScale / d;
  vA = smoothstep(26.0, 6.0, d) * (0.35 + aPh * 0.65);
  gl_Position = projectionMatrix * mv;
}`;
const SNOW_FS = /* glsl */`
uniform float uBright; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vec3(1.0, 0.42, 0.32) * a * vA * 0.55 * uBright, 1.0);
}`;
const MIST_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const MIST_FS = `
uniform float uBright; uniform float uTime; varying vec2 vUv;
void main(){
  vec2 c = vUv - 0.5;
  float d = length(c * vec2(1.0, 1.15));
  float a = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 2.4);
  a *= 0.85 + 0.15 * sin(uTime * 0.5 + c.x * 3.0);
  gl_FragColor = vec4(vec3(0.9, 0.05, 0.015) * a * 0.17 * uBright, 1.0);
}`;

/* ---------------------------------------------------------------- builders */
function makeStrands(count, segs, radial, rnd, cfg) {
  const pos = [], aT = [], aPh = [], aSd = [], idx = [];
  const tmpT = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  for (let k = 0; k < count; k++) {
    const th = rnd() * Math.PI * 2;
    const rr = cfg.r0 * (0.8 + rnd() * 0.2);
    const L = cfg.lmin + rnd() * (cfg.lmax - cfg.lmin);
    const ph = rnd() * 6.283, sd = rnd();
    const twist = (rnd() - 0.5) * 1.3;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      const r = rr * (1 - 0.55 * Math.pow(s, 0.8)) + 0.05 * Math.sin(s * 9 + ph) * s;
      const a = th + twist * s;
      pts.push(new THREE.Vector3(Math.cos(a) * r, -L * s, Math.sin(a) * r));
    }
    const base = pos.length / 3;
    if (radial === 0) {
      pts.forEach((p, i) => { pos.push(p.x, p.y, p.z); aT.push(i / segs); aPh.push(ph); aSd.push(sd);
        if (i < segs) idx.push(base + i, base + i + 1); });
    } else {
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        tmpT.subVectors(pts[Math.min(i + 1, segs)], pts[Math.max(i - 1, 0)]).normalize();
        n.crossVectors(tmpT, z); if (n.lengthSq() < 1e-4) n.set(1, 0, 0); n.normalize();
        b.crossVectors(tmpT, n).normalize();
        const rho = cfg.rho0 + (cfg.rho1 - cfg.rho0) * s;
        for (let j = 0; j < radial; j++) {
          const f = (j / radial) * Math.PI * 2;
          pos.push(pts[i].x + (n.x * Math.cos(f) + b.x * Math.sin(f)) * rho,
                   pts[i].y + (n.y * Math.cos(f) + b.y * Math.sin(f)) * rho,
                   pts[i].z + (n.z * Math.cos(f) + b.z * Math.sin(f)) * rho);
          aT.push(s); aPh.push(ph); aSd.push(sd);
        }
      }
      for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
        const a = base + i * radial + j, bb = base + i * radial + (j + 1) % radial, c = a + radial, d = bb + radial;
        idx.push(a, bb, c, bb, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  g.setAttribute('aPh', new THREE.Float32BufferAttribute(aPh, 1));
  g.setAttribute('aSd', new THREE.Float32BufferAttribute(aSd, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(new Array(aT.length).fill(0), 1));
  g.setIndex(idx);
  return g;
}

function makeArms(rnd, segs = 70) {
  const pos = [], aT = [], aPh = [], aSd = [], aSide = [], idx = [];
  const cols = 7;
  for (let k = 0; k < 4; k++) {
    const th0 = k * Math.PI / 2 + Math.PI / 4, ph = rnd() * 6.28, L = 2.5 + rnd() * 0.6;
    const base = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      const th = th0 + s * 2.4;
      const r = 0.3 * (1 - s * 0.35) + 0.05 * Math.sin(s * 7 + ph);
      const cx = Math.cos(th) * r, cy = 0.15 - L * s, cz = Math.sin(th) * r;
      const wdt = (0.11 + 0.1 * Math.sin(s * 10 + k)) * (1 - 0.55 * s) + 0.05;
      const dx = Math.cos(th), dz = Math.sin(th);
      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1;
        const ruf = Math.cos(u * Math.PI) * 0.05 + Math.sin(s * 40 + u * 3) * 0.015 * Math.abs(u);
        pos.push(cx + dx * u * wdt - dz * ruf, cy + Math.sin(s * 30 + u * 2) * 0.02 * Math.abs(u), cz + dz * u * wdt + dx * ruf);
        aT.push(s); aPh.push(ph); aSd.push(0.8); aSide.push(u);
      }
    }
    for (let i = 0; i < segs; i++) for (let c = 0; c < cols - 1; c++) {
      const a = base + i * cols + c, b = a + 1, cc = a + cols, d = b + cols;
      idx.push(a, b, cc, b, d, cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  g.setAttribute('aPh', new THREE.Float32BufferAttribute(aPh, 1));
  g.setAttribute('aSd', new THREE.Float32BufferAttribute(aSd, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(aSide, 1));
  g.setIndex(idx);
  return g;
}

/* -------------------------------------------------------------------- cena */
export function createScene(canvas, opts = {}) {
  const mobile = !!opts.mobile, reduce = !!opts.reduce;
  const rnd = mulberry32(11);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  const pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(pr);
  const scene = new THREE.Scene();
  const FOV = 38, CAMZ = 10;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAMZ);

  // uniformes compartilhados
  const U = { uTime: { value: 0 }, uPulse: { value: 0 }, uScale: { value: 500 }, uSc: { value: 1 } };
  const mats = {}; // materiais por parte, para realce
  const addMat = (key, m) => { (mats[key] = mats[key] || []).push(m); return m; };
  const bright = () => ({ uBright: { value: 1 } });

  const jelly = new THREE.Group(); scene.add(jelly);
  const parts = {};
  const mkPart = (key, label, dir, anchor) => {
    const group = new THREE.Group(); jelly.add(group);
    parts[key] = { key, label, dir: new THREE.Vector3(...dir), anchor: new THREE.Vector3(...anchor), group, bright: 1, tgt: 1, proxy: null };
    return parts[key];
  };
  const proxies = [];
  const addProxy = (part, mesh) => { mesh.visible = false; mesh.userData.part = part.key; part.group.add(mesh); proxies.push(mesh); };

  /* 1. sino */
  const prof = [];
  for (let i = 0; i <= 56; i++) {
    const f = i / 56, phi = f * Math.PI / 2;
    const flare = 1 + 0.05 * Math.pow(1 - f, 6);
    prof.push(new THREE.Vector2(Math.max(0.001, 1.5 * Math.cos(phi) * flare), 1.45 * Math.pow(Math.sin(phi), 0.9)));
  }
  const bellGeo = new THREE.LatheGeometry(prof, 128);
  const bellMat = addMat('bell', new THREE.ShaderMaterial({
    uniforms: { ...U, ...bright() }, vertexShader: BELL_VS, fragmentShader: BELL_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  }));
  const pBell = mkPart('bell', 'Orchestrator', [0, 2.1, 0], [1.05, 0.95, 0.35]);
  const bell = new THREE.Mesh(bellGeo, bellMat); pBell.group.add(bell);
  bell.userData.part = 'bell'; proxies.push(bell);

  /* 2. anel nervoso */
  const pRim = mkPart('rim', 'Guardrails', [0.0, 0.85, 0.55], [1.5, 0, 0.1]);
  const glowMat = (color, base, off = 0) => ({ uniforms: { ...U, ...bright(), uColor: { value: new THREE.Color(...color) }, uOff: { value: off }, uBase: { value: base } }, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const ringMat = addMat('rim', new THREE.ShaderMaterial(glowMat([0.85, 0.07, 0.025], 0.55)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.028, 10, 160), ringMat);
  ring.rotation.x = Math.PI / 2; pRim.group.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.012, 8, 160), ringMat); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.05; pRim.group.add(ring2);
  const nPts = mobile ? 44 : 72;
  const rp = [], rph = [];
  for (let i = 0; i < nPts; i++) { const a = (i / nPts) * Math.PI * 2; rp.push(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5); rph.push(rnd()); }
  const rpg = new THREE.BufferGeometry(); rpg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rpg.setAttribute('aPh', new THREE.Float32BufferAttribute(rph, 1));
  const rpm = addMat('rim', new THREE.ShaderMaterial({ uniforms: { ...U, ...bright(), uSize: { value: 0.1 } }, vertexShader: PTS_VS, fragmentShader: PTS_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pRim.group.add(new THREE.Points(rpg, rpm));
  addProxy(pRim, new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.2, 6, 24).rotateX(Math.PI / 2)));
  pRim.pulseXZ = 1;

  /* 3. gônadas (trevo) */
  const pGon = mkPart('gon', 'Memory', [0, -0.55, 0], [0.75, 0.65, 0.4]);
  const gonMat = addMat('gon', new THREE.ShaderMaterial(glowMat([0.95, 0.09, 0.03], 0.55, 1.7)));
  const lobes = new THREE.Group(); lobes.position.y = 0.62; pGon.group.add(lobes);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 14, 56), gonMat);
    m.scale.set(1, 1.25, 0.8);
    m.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
    m.rotation.set(Math.PI / 2 - 0.35, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = -a + Math.PI / 2;
    lobes.add(m);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), gonMat); lobes.add(core);
  pGon.lobes = lobes;
  addProxy(pGon, new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8)));
  pGon.proxy0 = proxies[proxies.length - 1]; pGon.proxy0.position.y = 0.62;

  /* 4. braços orais */
  const pArm = mkPart('arms', 'Tools', [0, -1.95, 0.4], [0.55, -1.2, 0.3]);
  const armMat = addMat('arms', new THREE.ShaderMaterial({
    uniforms: { ...U, ...bright(), uAmp: { value: 0.16 }, uAlpha: { value: 1.0 } }, vertexShader: STRAND_VS, fragmentShader: RIBBON_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  }));
  pArm.group.add(new THREE.Mesh(makeArms(rnd, mobile ? 50 : 80), armMat));
  addProxy(pArm, new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 2.6, 8, 1, true).translate(0, -1.2, 0)));

  /* 5. tentáculos */
  const pTen = mkPart('tent', 'Integrations', [0, -3.6, 0], [0.8, -2.8, 0.3]);
  const nLines = mobile ? 64 : 120, nTubes = mobile ? 9 : 18;
  const strandU = (alpha, amp) => ({ ...U, ...bright(), uAmp: { value: amp }, uAlpha: { value: alpha } });
  const lineMat = addMat('tent', new THREE.ShaderMaterial({ uniforms: strandU(1.0, 0.3), vertexShader: STRAND_VS, fragmentShader: STRAND_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const lg = makeStrands(nLines, 56, 0, rnd, { r0: 1.5, lmin: 3.2, lmax: 5.6 });
  pTen.group.add(new THREE.LineSegments(lg, lineMat));
  const tubeMat = addMat('tent', new THREE.ShaderMaterial({ uniforms: strandU(1.0, 0.26), vertexShader: STRAND_VS, fragmentShader: STRAND_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const tg = makeStrands(nTubes, 60, 4, rnd, { r0: 1.45, lmin: 3.0, lmax: 4.6, rho0: 0.026, rho1: 0.004 });
  pTen.group.add(new THREE.Mesh(tg, tubeMat));
  addProxy(pTen, new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.7, 4.4, 10, 1, true).translate(0, -2.3, 0)));

  /* neve marinha */
  const nSnow = mobile ? 380 : 900;
  const box = new THREE.Vector3(26, 16, 18);
  const sp = [], sph = [], sdr = [];
  for (let i = 0; i < nSnow; i++) { sp.push((rnd() - 0.5) * box.x, (rnd() - 0.5) * box.y, (rnd() - 0.5) * box.z - 2); sph.push(rnd()); sdr.push(0.5 + rnd(), 0.08 + rnd() * 0.22, 0.5 + rnd()); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aPh', new THREE.Float32BufferAttribute(sph, 1)); sg.setAttribute('aDrift', new THREE.Float32BufferAttribute(sdr, 3));
  const snowMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...bright(), uBox: { value: box } }, vertexShader: SNOW_VS, fragmentShader: SNOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const snow = new THREE.Points(sg, snowMat); snow.frustumCulled = false; scene.add(snow);

  /* névoa / glow de fundo */
  const mistMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...bright() }, vertexShader: MIST_VS, fragmentShader: MIST_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), mistMat); mist.position.z = -3.5; scene.add(mist);

  /* pós-processamento */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), mobile ? 0.5 : 0.6, 0.5, 0.2);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* estado */
  const view = {
    t: { x: 0.42, y: 0.2, s: 1.1, rz: -0.24, bright: 0, cam: 0 },
    c: { x: 0.42, y: 0.2, s: 1.1, rz: -0.24, bright: 0, cam: 0 }
  };
  const state = { ex: 0, hover: null, sel: null, yaw: 0, yawV: 0, dragging: false, mx: 0, my: 0, active: true, selMix: 0, time: 0, ready: false };
  const mouse = { x: 0, y: 0 };
  let W = 1, H = 1;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    composer.setPixelRatio(pr); composer.setSize(W, H);
    bloom.setSize(W * pr, H * pr);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    U.uScale.value = H * pr * 0.5 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 0.5;
  }
  resize();

  const ray = new THREE.Raycaster(); const v2 = new THREE.Vector2();
  function pick(clientX, clientY) {
    v2.set((clientX / W) * 2 - 1, -(clientY / H) * 2 + 1);
    ray.setFromCamera(v2, camera);
    const hits = ray.intersectObjects(proxies, false);
    return hits.length ? hits[0].object.userData.part : null;
  }
  const _v = new THREE.Vector3();
  function project(key, outPx) {
    const p = parts[key];
    _v.copy(p.anchor); p.group.localToWorld(_v);
    const wz = _v.clone(); _v.project(camera);
    outPx.x = (_v.x * 0.5 + 0.5) * W; outPx.y = (-_v.y * 0.5 + 0.5) * H; outPx.vis = _v.z < 1;
    outPx.world = wz;
    return outPx;
  }

  const look = new THREE.Vector3();
  const lookT = new THREE.Vector3();
  const _f = new THREE.Vector3();

  function frame(dt, timeRaw) {
    dt = Math.min(dt, 0.05);
    const time = timeRaw * (reduce ? 0.35 : 1);
    state.time = time;
    U.uTime.value = time;
    const pulse = (Math.sin(time * 1.9) + 0.3 * Math.sin(time * 3.8 + 0.6)) / 1.2;
    U.uPulse.value = pulse;

    // suaviza view
    const k = 1 - Math.exp(-dt * 3.2);
    for (const key in view.t) view.c[key] += (view.t[key] - view.c[key]) * k;
    const c = view.c;
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMZ, halfW = halfH * camera.aspect;
    const u = Math.min(halfH, halfW * (mobile || camera.aspect < 0.9 ? 1.15 : 1.7)) / 3.3;
    const sc = c.s * u;
    jelly.scale.setScalar(sc); U.uSc.value = sc;

    // mouse
    mouse.x += (state.mx - mouse.x) * (1 - Math.exp(-dt * 3));
    mouse.y += (state.my - mouse.y) * (1 - Math.exp(-dt * 3));

    // arrasto: inércia
    if (!state.dragging) { state.yaw += state.yawV * dt; state.yawV *= Math.exp(-dt * 2.2); if (state.ex < 0.05 && state.selMix < 0.05) state.yaw *= Math.exp(-dt * 0.8); }
    const bob = Math.sin(time * 1.9 - 1.2) * 0.1;
    jelly.position.set(c.x * halfW, c.y * halfH + bob * sc, 0);
    jelly.rotation.set(-mouse.y * 0.1, state.yaw + mouse.x * 0.28 + Math.sin(time * 0.22) * 0.18 + state.ex * 0.55, c.rz + Math.sin(time * 0.31) * 0.03);

    // explosão
    const ex = state.ex, ee = ex * ex * (3 - 2 * ex);
    const active = state.sel || state.hover;
    for (const key in parts) {
      const p = parts[key];
      p.group.position.copy(p.dir).multiplyScalar(ee);
      p.tgt = (active && ex > 0.15) ? (key === active ? 2.0 : 0.3) : 1;
      p.bright += (p.tgt - p.bright) * (1 - Math.exp(-dt * 8));
      (mats[key] || []).forEach(m => { m.uniforms.uBright.value = p.bright * c.bright; });
    }
    parts.rim.group.scale.set(1 + 0.12 * pulse, 1, 1 + 0.12 * pulse);
    parts.rim.group.rotation.y += dt * 0.15 * (0.2 + ex);
    parts.gon.lobes.scale.set(1 + 0.1 * pulse, 1, 1 + 0.1 * pulse);
    parts.gon.lobes.rotation.y += dt * (0.12 + 0.3 * ex);
    snowMat.uniforms.uBright.value = c.bright * 0.9;
    mistMat.uniforms.uBright.value = c.bright * (active ? 0.6 : 1);
    mist.position.set(jelly.position.x * 0.9, jelly.position.y - 0.5 * sc, -3.5);
    mist.scale.setScalar(Math.max(0.5, sc * 0.55) * (0.9 + ex * 0.2));

    // seleção: aproxima a câmera
    state.selMix += ((state.sel ? 1 : 0) - state.selMix) * (1 - Math.exp(-dt * 3));
    const sm = state.selMix;
    camera.position.set(mouse.x * 0.45, mouse.y * 0.28, CAMZ);
    lookT.set(0, 0, 0);
    if (state.sel && parts[state.sel]) {
      jelly.updateMatrixWorld(true);
      _f.copy(parts[state.sel].anchor).multiplyScalar(0.4); parts[state.sel].group.localToWorld(_f);
      look.lerp(_f, 1 - Math.exp(-dt * 4));
    } else look.lerp(lookT, 1 - Math.exp(-dt * 3));
    camera.position.x += look.x * sm * 0.7;
    camera.position.y += look.y * sm * 0.7;
    camera.position.z = CAMZ - 3.8 * sm;
    camera.lookAt(look.x * sm, look.y * sm, 0);
    bloom.strength = (mobile ? 0.5 : 0.6) * (0.9 + 0.1 * c.bright);
    camera.updateMatrixWorld(true);
    if (state.active) { composer.render(dt); state.ready = true; }
  }

  return { renderer, scene, camera, jelly, parts, view, state, frame, resize, pick, project, bloom };
}
