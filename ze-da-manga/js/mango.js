// Manga 3D: modelo GLB do Matheus (texturas originais), casca por máscara (pintura via raycast/UV), tirinhas por bochecha e caroço.
import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MG, setProfile, rxAt, rzAt, stripGeometry, mangoGeometry, prof, yOf, seededRandom } from './geo.js';
import { fleshTexture } from './textures.js';

export const CUT_Z = [-0.64, -0.32, 0, 0.32, 0.64];
const ZB = [-0.95, ...CUT_Z, 0.95];
const MS = 768; // lado da máscara

const GLSL_HSV = `
vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }
vec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }
vec3 gradeSkin(vec3 rgb, vec2 uv, vec4 u){
  // ajuste contínuo: u.x troca vermelho por verde-amarelado sem cortes, u.y exposição
  vec3 g = rgb;
  g.g = mix(rgb.g, max(rgb.r, rgb.g), u.x);
  g.r = mix(rgb.r, min(rgb.r, rgb.g) * 1.04, u.x);
  g *= u.y;
  float stem = step(0.53, uv.x) * step(uv.x, 0.61) * step(0.28, uv.y) * step(uv.y, 0.36);
  return mix(g, rgb, stem);
}`;

export class Mango {
  constructor(fx) {
    this.fx = fx;
    this.group = new THREE.Group();
    this.pivot = new THREE.Group(); this.group.add(this.pivot);
    this.def = null;
    this.maskCv = document.createElement('canvas'); this.maskCv.width = this.maskCv.height = MS;
    this.maskCtx = this.maskCv.getContext('2d', { willReadFrequently: true }); this.clearMask();
    this.maskTex = new THREE.CanvasTexture(this.maskCv); this.maskTex.flipY = false; this.maskTex.generateMipmaps = false; this.maskTex.minFilter = THREE.LinearFilter;
    this.uni = { maskMap: { value: this.maskTex }, fleshMap: { value: null }, uWipe: { value: 0 }, uHue: { value: new THREE.Vector4(0, 0.17, 1, 1) }, uTop: { value: 1.3 }, uH: { value: 2.6 } };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial());
    this.pivot.add(this.mesh);
    this.fleshMat = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide, vertexColors: true, bumpScale: 0.8, emissive: 0xffffff, emissiveIntensity: 0.22 });
    this.pitMat = new THREE.MeshStandardMaterial({ color: 0xe9d9a2, roughness: 0.7 });
    this.slabMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4, metalness: 0, envMapIntensity: 0.4, emissive: 0xffffff, emissiveIntensity: 0.22 });
    this.stripGroup = new THREE.Group(); this.pivot.add(this.stripGroup); this.stripGroup.visible = false;
    this.strips = []; this.plus = [];
    this.pool = []; this.poolNext = 0;
    this.guides = []; this.cutDone = []; this.offs = Array.from({ length: 6 }, () => ({ v: 0 }));
    this.peeled = false; this.allCut = false; this.covered = 0; this.lastCov = 0; this.valid = 1;
    this.gridW = 128;
  }

  clearMask() { this.maskCtx.fillStyle = '#000'; this.maskCtx.fillRect(0, 0, MS, MS); }

  /* ---- carregar o GLB original (sem recomprimir texturas) ---- */
  async load(url = 'assets/mango.glb') {
    const gltf = await new GLTFLoader().loadAsync(url);
    let src = null; gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
    // eixo maior -> y, haste (x negativo, fora do corpo) para cima, centraliza e escala para ~2,5 de altura
    const P = geo.attributes.position, v = new THREE.Vector3();
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, minz = 1e9, maxz = -1e9;
    const body = [], U0 = geo.attributes.uv; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const su = U0.getX(i), sv = U0.getY(i); if (!(su > 0.53 && su < 0.61 && sv > 0.28 && sv < 0.36)) { body.push(i); minx = Math.min(minx, v.x); maxx = Math.max(maxx, v.x); miny = Math.min(miny, v.y); maxy = Math.max(maxy, v.y); minz = Math.min(minz, v.z); maxz = Math.max(maxz, v.z); } }
    const s = 2.5 / (maxx - minx), cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, cz = (minz + maxz) / 2;
    const M = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().set(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)).multiply(new THREE.Matrix4().makeTranslation(-cx, -cy, -cz));
    geo.applyMatrix4(M); geo.computeBoundingBox();
    // perfil medido (meia-largura em x e z por faixa de altura)
    const N = 24, rx = new Array(N + 1).fill(0), rz = new Array(N + 1).fill(0), H = 2.5, P2 = geo.attributes.position;
    for (const i of body) { v.fromBufferAttribute(P2, i); const t = v.y / H + 0.5, k = Math.round(t * N); if (k >= 0 && k <= N) { rx[k] = Math.max(rx[k], Math.abs(v.x)); rz[k] = Math.max(rz[k], Math.abs(v.z)); } }
    const sm = a => a.map((_, i) => { const p = a[Math.max(0, i - 1)], n = a[Math.min(N, i + 1)]; return Math.max(a[i], (p + a[i] * 2 + n) / 4) * 0.97; });
    setProfile(sm(sm(rx)).map((x, i) => i === 0 || i === N ? 0 : x), sm(sm(rz)).map((x, i) => i === 0 || i === N ? 0 : x), H);
    MG.XP = Math.min(0.3, MG.RX * 0.36);
    const zs = MG.RZ / 0.9; CUT_Z.splice(0, 5, ...[-0.64, -0.32, 0, 0.32, 0.64].map(k => k * zs)); ZB.splice(0, 7, -0.95 * zs, ...CUT_Z, 0.95 * zs);
    // UV: densidade (uv por unidade do mundo) e raster de texels válidos
    const uv = geo.attributes.uv, idx = geo.index.array, Pw = geo.attributes.position; let sa = 0, ua = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < idx.length; i += 3) {
      a.fromBufferAttribute(Pw, idx[i]); b.fromBufferAttribute(Pw, idx[i + 1]); c.fromBufferAttribute(Pw, idx[i + 2]); sa += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
      const u0 = uv.getX(idx[i]), v0 = uv.getY(idx[i]), u1 = uv.getX(idx[i + 1]), v1 = uv.getY(idx[i + 1]), u2 = uv.getX(idx[i + 2]), v2 = uv.getY(idx[i + 2]);
      ua += Math.abs((u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)) / 2;
    }
    this.uvPerWorld = Math.sqrt(ua / sa);
    const G = this.gridW, vc = document.createElement('canvas'); vc.width = vc.height = G; const vx = vc.getContext('2d'); vx.fillStyle = '#fff'; vx.strokeStyle = '#fff'; vx.lineWidth = 1.2;
    for (let i = 0; i < idx.length; i += 3) { vx.beginPath(); for (let k = 0; k < 3; k++) { const px = uv.getX(idx[i + k]) * G, py = uv.getY(idx[i + k]) * G; k ? vx.lineTo(px, py) : vx.moveTo(px, py); } vx.closePath(); vx.fill(); vx.stroke(); }
    const vd = vx.getImageData(0, 0, G, G).data; this.validMap = new Uint8Array(G * G); this.valid = 0; for (let i = 0; i < G * G; i++) { const gx = (i % G) / G, gy = Math.floor(i / G) / G; const stemR = gx > 0.52 && gx < 0.62 && gy > 0.27 && gy < 0.37; if (vd[i * 4] > 128 && !stemR) { this.validMap[i] = 1; this.valid++; } }
    this.covCv = document.createElement('canvas'); this.covCv.width = this.covCv.height = G; this.covCtx = this.covCv.getContext('2d', { willReadFrequently: true });
    // material original do GLB (texturas intactas)
    const mat = src.material; mat.side = THREE.DoubleSide; mat.metalness = 0; mat.envMapIntensity = 0.45;
    this.baseMap = mat.map; if (mat.map) mat.map.anisotropy = 8;
    this.installSkin(mat, true);
    this.mesh.geometry = geo; this.mesh.material = mat; this.skinMat = mat;
    this.uni.uTop.value = H / 2 + 0.06; this.uni.uH.value = H + 0.12;
    this.makePeels(); this.buildGuides();
    return this;
  }

  // casca com máscara (descascar) ou só a gradação de cor (fitas)
  installSkin(mat, withMask) {
    const uni = this.uni;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uHue = uni.uHue;
      if (withMask) Object.assign(sh.uniforms, { maskMap: uni.maskMap, fleshMap: uni.fleshMap, uWipe: uni.uWipe, uTop: uni.uTop, uH: uni.uH });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vObjY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjY = position.y;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform vec4 uHue; varying float vObjY;\n${withMask ? 'uniform sampler2D maskMap; uniform sampler2D fleshMap; uniform float uWipe; uniform float uTop; uniform float uH;' : ''}\nfloat gPm; vec3 gFl;\n${GLSL_HSV}`)
        .replace('#include <map_fragment>', `
          vec4 sk = texture2D(map, vMapUv);
          vec3 skin = gradeSkin(sk.rgb, vMapUv, uHue);
          ${withMask ? `
          vec4 fl = texture2D(fleshMap, vMapUv * 3.0); gFl = fl.rgb;
          float mk = texture2D(maskMap, vMapUv).r;
          float wp = smoothstep(0.0, 0.14, uWipe * 1.16 - (uTop - vObjY) / uH);
          float pm = max(smoothstep(0.46, 0.56, mk), wp);
          float edge = smoothstep(0.30, 0.46, mk) * (1.0 - smoothstep(0.46, 0.62, mk));
          vec3 col = mix(skin, fl.rgb * 1.08, pm);
          col = mix(col, vec3(0.86, 0.9, 0.45), edge * 0.45 * (1.0 - pm));
          col *= 1.0 - edge * 0.1; gPm = pm; diffuseColor.rgb *= col;` : 'gPm = 0.0; diffuseColor.rgb *= skin;'}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.3, gPm);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n ${withMask ? 'totalEmissiveRadiance += gFl * 0.14 * gPm;' : ''}`);
    };
    mat.customProgramCacheKey = () => withMask ? 'mango-skin-m' : 'mango-skin-g';
    mat.needsUpdate = true;
  }

  setType(def) {
    this.def = def;
    this.fleshTex?.dispose(); this.fleshTex = fleshTexture(def); this.uni.fleshMap.value = this.fleshTex;
    this.uni.uHue.value.set(...def.hue);
    this.fleshMat.map = this.fleshTex; this.fleshMat.bumpMap = this.fleshTex; this.fleshMat.emissiveMap = this.fleshTex; this.slabMat.map = this.fleshTex; this.slabMat.emissiveMap = this.fleshTex;
    this.fleshMat.needsUpdate = true; this.slabMat.needsUpdate = true;
    this.onChange?.();
  }

  reset() {
    this.clearMask(); this.maskTex.needsUpdate = true;
    this.covered = 0; this.lastCov = 0; this.uni.uWipe.value = 0; this.peeled = false; this.allCut = false; this.finishing = false;
    this.mesh.visible = true; this.stripGroup.visible = false;
    this.cutDone = []; this.offs.forEach(o => o.v = 0);
    this.guides.forEach(g => { g.visible = false; });
    this.pivot.rotation.set(0, 0, 0);
    this.clearStrips();
  }
  clearStrips() { this.strips.forEach(s => { s.removeFromParent(); }); this.strips = []; this.plus = []; this.stripGroup.clear(); }

  /* ---- descascar ---- */
  get progress() {
    if (this.peeled) return 1;
    const now = performance.now();
    if (now - this.lastCov > 110 && this.validMap) {
      this.lastCov = now; const G = this.gridW; this.covCtx.clearRect(0, 0, G, G); this.covCtx.drawImage(this.maskCv, 0, 0, G, G);
      const d = this.covCtx.getImageData(0, 0, G, G).data; let c = 0; for (let i = 0; i < G * G; i++) if (this.validMap[i] && d[i * 4] > 120) c++; this.covered = c;
    }
    return Math.min(1, this.covered / this.valid / 0.74);
  }

  paintUV(uv, strength = 1) {
    const ctx = this.maskCtx, base = 0.17 * strength * this.uvPerWorld * MS, cx = uv.x * MS, cy = uv.y * MS;
    for (let k = 0; k < 3; k++) {
      const jx = (Math.random() - 0.5) * base * 0.6, jy = (Math.random() - 0.5) * base * 0.6, r = base * (0.75 + Math.random() * 0.35);
      const g = ctx.createRadialGradient(cx + jx, cy + jy, 0, cx + jx, cy + jy, r);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.96)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + jx, cy + jy, r, 0, 6.3); ctx.fill();
    }
    this.maskTex.needsUpdate = true;
  }
  finishPeel(dur = 0.9, cb) {
    const o = { v: this.uni.uWipe.value };
    gsap.to(o, { v: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => { this.uni.uWipe.value = o.v; this.onChange?.(); },
      onComplete: () => { this.peeled = true; this.onChange?.(); cb?.(); } });
  }

  makePeels() {
    const geo0 = new THREE.PlaneGeometry(0.1, 0.6, 1, 12), P = geo0.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = y * 5.5; P.setXYZ(i, P.getX(i) + Math.sin(a) * 0.05, y * 0.8, Math.cos(a) * 0.05 - 0.05); }
    geo0.computeVertexNormals();
    for (let i = 0; i < 18; i++) {
      const geo = geo0.clone(), mat = new THREE.MeshStandardMaterial({ map: this.baseMap, roughness: 0.55, side: THREE.DoubleSide }); this.installSkin(mat, false);
      const m = new THREE.Mesh(geo, mat); m.visible = false; this.pool.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), life: 0, rest: 0 });
    }
    if (this.peelParent) this.pool.forEach(p => this.peelParent.add(p.m));
  }
  attachPeels(parent) { this.peelParent = parent; this.pool.forEach(p => parent.add(p.m)); }
  spawnPeel(worldPos, normal, floorY, uv) {
    const p = this.pool[this.poolNext]; this.poolNext = (this.poolNext + 1) % this.pool.length; if (!p) return;
    p.m.visible = true; p.m.scale.setScalar(0.8 + Math.random() * 0.6);
    if (uv) { const A = p.m.geometry.attributes.uv; for (let i = 0; i < A.count; i++) A.setXY(i, uv.x + (Math.random() - 0.5) * 0.004, uv.y + (Math.random() - 0.5) * 0.004); A.needsUpdate = true; }
    p.m.position.copy(this.peelParent.worldToLocal(worldPos.clone()));
    p.v.copy(normal).multiplyScalar(0.9).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8));
    p.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    p.life = 2.2; p.rest = 0; p.floor = floorY + 0.03;
    p.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  }
  updatePeels(dt) {
    let busy = false;
    for (const p of this.pool) {
      if (!p.m.visible) continue; busy = true;
      if (p.rest > 0) { p.rest -= dt; p.m.scale.multiplyScalar(1 - dt * 2.2); if (p.rest <= 0 || p.m.scale.x < 0.06) p.m.visible = false; continue; }
      p.v.y -= 7 * dt; p.m.position.addScaledVector(p.v, dt);
      p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
      if (p.m.position.y < p.floor) { p.m.position.y = p.floor; p.rest = 1.1; p.m.rotation.x = Math.PI / 2; }
    }
    return busy;
  }

  /* ---- cortar ---- */
  buildStrips() {
    this.clearStrips();
    const pivot = this.pivot;
    for (const s of [1, -1]) {
      for (let g = 0; g < 6; g++) {
        const geo = stripGeometry(ZB[g], ZB[g + 1], s);
        const m = new THREE.Mesh(geo, this.fleshMat);
        m.position.copy(geo.userData.center); m.userData = { g, s, home: geo.userData.center.clone() };
        this.stripGroup.add(m); this.strips.push(m); if (s === 1) this.plus.push(m);
      }
    }
    // laje central + caroço
    const slab = new THREE.Mesh(mangoGeometry(48, 40, MG.XP / MG.RX), this.slabMat);
    const pit = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), this.pitMat); pit.scale.set(MG.XP + 0.04, MG.H * 0.39, MG.RZ * 0.46); pit.position.y = -0.05;
    this.slab = slab; this.pit = pit; this.stripGroup.add(slab, pit);
    this.mesh.visible = false; this.stripGroup.visible = true;
    this.offs.forEach(o => o.v = 0); this.cutDone = [];
  }
  buildGuides() {
    this.guides.forEach(g => g.removeFromParent()); this.guides = [];
    for (let k = 0; k < CUT_Z.length; k++) {
      const z = CUT_Z[k], n = 15, geo = new THREE.CapsuleGeometry(0.016, 0.085, 2, 6), mat = new THREE.MeshBasicMaterial({ color: 0x3a1c0c, transparent: true, opacity: 0.85 });
      const im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) {
        const t = 0.1 + 0.8 * (i / (n - 1)), rz = rzAt(t), qq = z / rz, x = rz > 1e-3 && Math.abs(qq) < 1 ? rxAt(t) * Math.sqrt(1 - qq * qq) : 0;
        if (x < MG.XP + 0.03) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); continue; }
        p.set(x + 0.012, yOf(t), z); q.identity(); m.compose(p, q, s); im.setMatrixAt(i, m);
      }
      im.visible = false; im.frustumCulled = false; this.pivot.add(im); this.guides.push(im);
    }
  }
  showGuides(on) { this.guides.forEach((g, k) => { g.visible = on && !this.cutDone[k]; }); }
  relayout(animate = true) {
    const d = 0.17, n = this.strips.length;
    const target = [0, 0, 0, 0, 0, 0];
    for (let g = 0; g < 6; g++) { let v = 0; CUT_Z.forEach((_, k) => { if (this.cutDone[k]) v += g <= k ? -d / 2 : d / 2; }); target[g] = v; }
    target.forEach((tv, g) => {
      const o = this.offs[g];
      gsap.to(o, { v: tv, duration: animate ? 0.55 : 0, ease: 'back.out(2)', onUpdate: () => {
        this.strips.forEach(m => { if (m.userData.g === g) m.position.z = m.userData.home.z + o.v; });
        this.guides.forEach((gd, k) => { gd.position.z = (this.offs[k].v + this.offs[k + 1].v) / 2; });
        this.onChange?.();
      } });
    });
  }
  cutLine(k) {
    if (this.cutDone[k]) return false; this.cutDone[k] = true; this.guides[k].visible = false; this.relayout(true);
    return true;
  }
  get cutCount() { return this.cutDone.filter(Boolean).length; }
}
