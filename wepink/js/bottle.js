// Modelos 3D (unidade = diâmetro do frasco de body splash, D = 1 ≈ 4,6 cm)
// Proporções medidas nas fotos oficiais: corpo 2,52 D, rótulo 2,20 D (de 0,14 a 2,34 D), aro dourado 0,49 x 0,30 D,
// válvula transparente 0,28 D, tampa fosca 0,90 x 1,20 D apoiada logo acima do rótulo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './../vendor/addons/RoundedBoxGeometry.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
function lathe(pts, seg = 96) { const g = new THREE.LatheGeometry(pts, seg); g.computeVertexNormals(); return g; }
function arc(cx, cy, r, a0, a1, n = 8) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push(V2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } return o; }

export const DIMS = { R: 0.5, labelY0: 0.14, labelH: 2.2, body: 2.52, collarY0: 2.585, collarY1: 2.89, actY1: 3.33, capY0: 2.345, capY1: 3.53 };

// ---------- materiais compartilhados ----------
export function makeMaterials(envIntensity = 1) {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.1, transmission: 0.8, thickness: 0.08, ior: 1.52, specularIntensity: 1, envMapIntensity: 1.25 * envIntensity, side: THREE.FrontSide });
  const liquid = new THREE.MeshPhysicalMaterial({ color: 0xfff4f8, roughness: 0.02, transmission: 1, thickness: 0.9, ior: 1.36, attenuationColor: new THREE.Color('#ffe6f1'), attenuationDistance: 2.2, envMapIntensity: .8 });
  const frost = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, transmission: 0.7, thickness: 0.06, ior: 1.46, envMapIntensity: 1.1, specularIntensity: .9 });
  const clearPlastic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, transmission: 0.74, thickness: 0.12, ior: 1.49, envMapIntensity: 1.2 });
  const gold = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#e6c48d'), metalness: 1, roughness: 0.24, envMapIntensity: 1.35, clearcoat: .4, clearcoatRoughness: .2 });
  const tube = new THREE.MeshStandardMaterial({ color: 0xf6f2f4, roughness: .35, transparent: true, opacity: .55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a1d22, roughness: .5 });
  return { glass, liquid, frost, clearPlastic, gold, tube, dark };
}

// material do rótulo com troca animada (varredura diagonal ao redor do frasco)
export function makeLabelMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.15, specularIntensity: .6 });
  m.userData.u = { map2: { value: null }, mr2: { value: null }, uMix: { value: 0 }, uEdge: { value: new THREE.Color('#ffd1ea') } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D map2; uniform sampler2D mr2; uniform float uMix; uniform vec3 uEdge;
float wipeK(vec2 uv){ float s = fract(uv.x + 0.25) + (uv.y - .5) * .18; float e = uMix * 1.36 - .18; return 1.0 - smoothstep(e - .012, e + .012, s); }`)
      .replace('#include <map_fragment>', `
float wk = wipeK(vMapUv);
vec4 sampledDiffuseColor = mix(texture2D(map2, vMapUv), texture2D(map, vMapUv), wk);
diffuseColor *= sampledDiffuseColor;`)
      .replace('#include <roughnessmap_fragment>', `
float roughnessFactor = roughness;
vec4 texelRoughness = mix(texture2D(mr2, vRoughnessMapUv), texture2D(roughnessMap, vRoughnessMapUv), wk);
roughnessFactor *= texelRoughness.g;`)
      .replace('#include <metalnessmap_fragment>', `
float metalnessFactor = metalness;
vec4 texelMetalness = mix(texture2D(mr2, vMetalnessMapUv), texture2D(metalnessMap, vMetalnessMapUv), wk);
metalnessFactor *= texelMetalness.b;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float e = uMix * 1.36 - .18; float s = fract(vMapUv.x + 0.25) + (vMapUv.y - .5) * .18; float band = (1. - smoothstep(0., .03, abs(s - e))) * step(.001, uMix) * step(uMix, .999); totalEmissiveRadiance += uEdge * band * 1.6; }`);
  };
  m.customProgramCacheKey = () => 'wplabel';
  return m;
}
export function makeMRTexture(canvas, aniso) {
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = THREE.RepeatWrapping; return t;
}
export function makeColorTexture(canvas, aniso) {
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = THREE.RepeatWrapping; return t;
}

// ---------- body splash ----------
export function buildSplash(mats, labelMat) {
  const g = new THREE.Group(); g.name = 'splash';
  const R = 0.5, T = 0.022;
  // vidro (PET) com espessura: perfil fechado externo + interno
  const outer = [V2(0, 0.018), V2(0.36, 0.006), ...arc(0.44, 0.06, 0.06, -Math.PI / 2, 0, 6).slice(0), V2(R, 0.9), V2(R, 2.33), V2(0.497, 2.39), V2(0.482, 2.44), V2(0.462, 2.49), V2(0.42, 2.515), V2(0.3, 2.53), V2(0.21, 2.545), V2(0.195, 2.56), V2(0.195, 2.62)];
  const inner = [V2(0.195 - T * .8, 2.62), V2(0.195 - T * .8, 2.555), V2(0.29, 2.512), V2(0.41, 2.495), V2(0.45, 2.465), V2(0.475, 2.4), V2(R - T, 2.33), V2(R - T, 0.9), ...arc(0.44, 0.06 + T, 0.06 - T, 0, -Math.PI / 2, 6).slice(0), V2(0.36, 0.006 + T * 1.6), V2(0, 0.04)];
  const bottle = new THREE.Mesh(lathe([...outer, ...inner]), mats.glass); bottle.name = 'glass'; g.add(bottle);
  // líquido (até logo abaixo do topo do rótulo)
  const lq = [V2(0, 0.045), V2(0.36, 0.034), ...arc(0.44, 0.065 + T, 0.045, -Math.PI / 2, 0, 5), V2(R - T - 0.004, 0.9), V2(R - T - 0.004, 2.27), V2(0, 2.27)];
  const liquid = new THREE.Mesh(lathe(lq, 64), mats.liquid); liquid.name = 'liquid'; g.add(liquid);
  // tubo pescador
  const dip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.55, 12, 1, true), mats.tube); dip.position.y = 0.06 + 2.55 / 2; dip.rotation.z = .006; g.add(dip);
  // rótulo (sleeve) – cilindro aberto, um pouco maior que o corpo
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0035, R + 0.0035, DIMS.labelH, 160, 1, true), labelMat);
  lab.position.y = DIMS.labelY0 + DIMS.labelH / 2;
  // UV: three mapeia u=0 em +Z? Rotaciona para a frente do rótulo (u = .5) ficar em +Z (câmera)
  lab.rotation.y = Math.PI; lab.name = 'label'; g.add(lab);
  // aro dourado com leve chanfro e frisos
  const cp = [V2(0.15, DIMS.collarY1 - 0.01), V2(0.228, DIMS.collarY1), ...arc(0.228, DIMS.collarY1 - 0.016, 0.016, Math.PI / 2, 0, 4), V2(0.244, DIMS.collarY1 - 0.03), V2(0.244, DIMS.collarY0 + 0.02), V2(0.236, DIMS.collarY0), V2(0.2, DIMS.collarY0)];
  const collar = new THREE.Mesh(lathe(cp, 96), mats.gold); collar.name = 'collar'; g.add(collar);
  // válvula (atuador) transparente
  const act = new THREE.Group(); act.name = 'actuator';
  const ap = [V2(0, DIMS.collarY1 - 0.005), V2(0.165, DIMS.collarY1 - 0.005), V2(0.165, 3.04), V2(0.142, 3.055), V2(0.14, 3.29), ...arc(0.11, 3.30, 0.03, 0, Math.PI / 2, 5), V2(0, 3.33)];
  act.add(new THREE.Mesh(lathe(ap, 64), mats.clearPlastic));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 24), new THREE.MeshStandardMaterial({ color: 0xf3eef0, roughness: .3, transparent: true, opacity: .7 })); stem.position.y = 3.07; act.add(stem);
  const nozzle = new THREE.Mesh(new THREE.CircleGeometry(0.024, 24), mats.dark); nozzle.position.set(0, 3.2, 0.1415); act.add(nozzle);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .2, transparent: true, opacity: .6 })); ring.position.copy(nozzle.position); act.add(ring);
  g.add(act);
  // tampa fosca: sólido fechado (parede + topo) para refração correta
  const c0 = DIMS.capY0, c1 = DIMS.capY1, cr = 0.45, w = 0.03;
  const capPts = [V2(cr - w, c0), V2(cr, c0), V2(cr, c1 - 0.05), ...arc(cr - 0.05, c1 - 0.05, 0.05, 0, Math.PI / 2, 6), V2(0, c1), V2(0, c1 - 0.055), V2(cr - w - 0.02, c1 - 0.055), ...arc(cr - w - 0.02, c1 - 0.075, 0.02, Math.PI / 2, 0, 3), V2(cr - w, c0 + 0.01)];
  const cap = new THREE.Mesh(lathe(capPts, 96), mats.frost); cap.name = 'cap'; g.add(cap);
  g.userData = { label: lab, cap, actuator: act, nozzleLocal: new THREE.Vector3(0, 3.2, 0.15) };
  return g;
}

// ---------- body cream (bisnaga) ----------
// em pé sobre a tampa flip-top (como nas fotos oficiais); topo crimpado e achatado
export function buildTube(mats, labelMat, sealColor = '#999') {
  const g = new THREE.Group();
  const L = 3.55, r0 = 0.52, halfW = 0.7, segU = 96, segV = 64;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= segV; j++) {
    const v = j / segV, y = 0.62 + v * L;
    const s = THREE.MathUtils.smoothstep(v, 0.0, 1.0);
    const a = THREE.MathUtils.lerp(r0, halfW, Math.pow(s, .8)), b = THREE.MathUtils.lerp(r0, 0.012, Math.pow(s, 1.25));
    for (let i = 0; i <= segU; i++) {
      const u = i / segU, ph = (u - .5) * Math.PI * 2; // u = .5 => frente (+z), u cresce para +x
      pos.push(Math.sin(ph) * a, y, Math.cos(ph) * b);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) { const a = j * (segU + 1) + i, b2 = a + segU + 1; idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, labelMat); g.add(body);
  // solda serrilhada no topo
  const seal = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.02, 0.16, 0.03), new THREE.MeshPhysicalMaterial({ color: sealColor, roughness: .4, clearcoat: .6 })); seal.position.y = 0.62 + L - 0.02; g.add(seal); g.userData.seal = seal;
  // tampa flip-top
  const capP = [V2(0, 0), V2(0.5, 0), ...arc(0.47, 0.03, 0.03, -Math.PI / 2, 0, 3), V2(0.5, 0.52), V2(0.53, 0.56), V2(0.53, 0.62), V2(0, 0.62)];
  g.add(new THREE.Mesh(lathe(capP, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .35, transmission: .6, thickness: .4, envMapIntensity: 1 })));
  return g;
}

// ---------- perfume 100 ml (frasco retangular Fatal) ----------
export function buildFlacon(mats, glassColor, stickerTex, stickerMR, capColor) {
  const g = new THREE.Group();
  const W = 1.25, H = 2.55, Dp = 0.72;
  const glassM = new THREE.MeshPhysicalMaterial({ color: glassColor, roughness: .02, transmission: glassColor === 'black' ? 0 : .92, thickness: 0.7, ior: 1.5, attenuationColor: new THREE.Color(glassColor === 'black' ? '#000' : glassColor), attenuationDistance: .55, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.4 });
  if (glassColor === 'black') { glassM.color.set('#0b0a0c'); glassM.roughness = .06; }
  const bodyM = new THREE.Mesh(new RoundedBoxGeometry(W, H, Dp, 6, 0.06), glassM); bodyM.position.y = H / 2; g.add(bodyM);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshPhysicalMaterial({ map: stickerTex, roughnessMap: stickerMR, metalnessMap: stickerMR, roughness: 1, metalness: 1, envMapIntensity: 1 }));
  st.position.set(0, H * 0.55, Dp / 2 + 0.002); g.add(st);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 32), mats.gold); neck.position.y = H + 0.11; g.add(neck);
  const capM = new THREE.MeshPhysicalMaterial({ color: capColor, roughness: .08, transmission: capColor === '#0b0a0c' ? 0 : .5, thickness: .5, clearcoat: 1, clearcoatRoughness: .05, attenuationColor: new THREE.Color(capColor), attenuationDistance: .3 });
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.5, 0.62, 4, 0.05), capM); cap.position.y = H + 0.22 + 0.25; g.add(cap);
  const capTop = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.12, 0.5, 3, 0.03), capM); capTop.position.y = H + 0.22 + 0.55; g.add(capTop);
  return g;
}
// ---------- perfume Bomb One (esfera) ----------
export function buildSphereBottle(mats, printTex) {
  const g = new THREE.Group();
  const r = 0.95;
  const m = new THREE.MeshPhysicalMaterial({ color: '#f0188a', roughness: .38, transmission: .35, thickness: 1.2, attenuationColor: new THREE.Color('#ff1b8d'), attenuationDistance: .7, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: 1.1, sheen: .4, sheenColor: new THREE.Color('#ff9ccf') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), m); s.position.y = r * .97; g.add(s);
  const pr = new THREE.Mesh(new THREE.SphereGeometry(r + 0.003, 64, 32, Math.PI / 2 - .55, 1.1, Math.PI / 2 - .3, .6), new THREE.MeshStandardMaterial({ map: printTex, transparent: true, roughness: .3, metalness: .2 }));
  pr.position.copy(s.position); g.add(pr);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.3, 32), new THREE.MeshPhysicalMaterial({ color: '#ff3fa0', roughness: .2, metalness: .6 })); neck.position.y = r * 1.92 + 0.12; g.add(neck);
  const capM = new THREE.MeshPhysicalMaterial({ color: '#b5126b', roughness: .3, transmission: .3, thickness: .4, clearcoat: .5 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 8), capM); cap.position.y = r * 1.92 + 0.48; g.add(cap);
  const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.18, 8), capM); cap2.position.y = r * 1.92 + 0.22; g.add(cap2);
  return g;
}

// ---------- caixa wepink ----------
export function buildBox(lidTex, lidMR) {
  const g = new THREE.Group();
  const W = 7.6, Dz = 4.9, H = 1.15, t = 0.09;
  const paper = new THREE.MeshPhysicalMaterial({ color: '#ec0a80', roughness: .62, sheen: .5, sheenColor: new THREE.Color('#ff7cc0'), sheenRoughness: .5 });
  const inside = new THREE.MeshPhysicalMaterial({ color: '#ffc3e0', roughness: .85, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .35 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, t, Dz, 2, 0.03), paper); base.position.y = t / 2; g.add(base);
  const mkWall = (w, d, x, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, H, d, 2, 0.03), [paper, paper, paper, paper, paper, paper]); m.position.set(x, H / 2, z); g.add(m); };
  mkWall(W, t, 0, Dz / 2 - t / 2); mkWall(W, t, 0, -Dz / 2 + t / 2); mkWall(t, Dz, W / 2 - t / 2, 0); mkWall(t, Dz, -W / 2 + t / 2, 0);
  // forro acetinado com leve ondulação (papel de seda)
  const fg = new THREE.PlaneGeometry(W - 2 * t, Dz - 2 * t, 120, 80); const pa = fg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, Math.sin(x * 2.1 + Math.sin(y * 1.7) * 1.4) * 0.035 + Math.sin(y * 3.3 + x * .6) * 0.02); }
  fg.computeVertexNormals();
  const liner = new THREE.Mesh(fg, inside); liner.rotation.x = -Math.PI / 2; liner.position.y = t + 0.06; g.add(liner);
  // tampa (pivô na borda de trás)
  const lid = new THREE.Group(); lid.position.set(0, H, -Dz / 2);
  const lidMat = new THREE.MeshPhysicalMaterial({ map: lidTex, roughnessMap: lidMR, metalnessMap: lidMR, roughness: 1, metalness: 1, sheen: .4, sheenColor: new THREE.Color('#ff8cc8') });
  const lidTop = new THREE.Mesh(new RoundedBoxGeometry(W + 0.16, 0.1, Dz + 0.16, 2, 0.03), [paper, paper, lidMat, paper, paper, paper]);
  lidTop.position.set(0, 0.05, Dz / 2); lid.add(lidTop);
  const skirtF = new THREE.Mesh(new RoundedBoxGeometry(W + 0.16, 0.5, 0.08, 2, 0.02), paper); skirtF.position.set(0, -0.2, Dz + 0.08); lid.add(skirtF);
  const skirtL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.5, Dz + 0.16, 2, 0.02), paper); skirtL.position.set(-W / 2 - 0.08, -0.2, Dz / 2); lid.add(skirtL);
  const skirtR = skirtL.clone(); skirtR.position.x = W / 2 + 0.08; lid.add(skirtR);
  lid.rotation.x = -2.25; g.add(lid);
  g.userData = { lid, W, Dz, H, t };
  return g;
}
