// Núcleo 3D: renderer, ambiente (reflexos de estúdio), pós-processamento, materiais e utilidades.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const T = THREE;
export const core = {};

const DPR = Math.min(window.devicePixelRatio || 1, 1.5);

export function initCore(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(DPR);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06080d);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 400);
  camera.position.set(0, 14, 30);
  scene.add(camera);

  // ---------- ambiente de estúdio para reflexos (softboxes quentes em sala escura)
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0x07080c, side: THREE.BackSide }));
  room.position.y = 8; env.add(room);
  const panel = (w, h, col, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); env.add(m); return m;
  };
  panel(16, 7, '#ffe6c2', 2.6, [0, 20, 2], [0, 0, 0]);        // softbox superior
  panel(46, 46, '#ffeedd', 0.55, [0, 26, 0], [0, 0, 0]);      // teto difuso
  panel(2.2, 18, '#fff0d8', 6.5, [-18, 6, 6], [0, 3, 0]);     // tira esquerda
  panel(2.2, 18, '#ffd7a0', 4.5, [18, 6, -5], [0, 3, 0]);     // tira direita
  panel(1.2, 14, '#ffffff', 6, [8, 7, 18], [0, 3, 0]);        // tira frontal fina (brilho)
  panel(14, 3, '#8ea6ff', 0.9, [0, 4, -24], [0, 3, 0]);       // contraluz frio
  panel(34, 22, '#ffe3bd', 0.85, [0, 6, 28], [0, 3, 0]);        // rebatedor frontal amplo
  panel(40, 40, '#2a1d10', 0.55, [0, -6, 0], [0, 10, 0]);     // rebatimento quente do chão
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(env, 0.025);
  scene.environment = envRT.texture;
  // cubo para as gemas (refração falsa)
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
  const genv = env.clone();
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, e = -0.2 + Math.random() * 1.3, r = 12;
    const p = [Math.cos(a) * Math.cos(e) * r, 3 + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + Math.random() * 2.5, 0.8 + Math.random() * 4), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.08 + Math.random() * 0.08, 0.25, 0.6).multiplyScalar(2 + Math.random() * 5), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 3, 0); genv.add(m);
  }
  cubeCam.position.set(0, 3, 0); cubeCam.update(renderer, genv);

  // ---------- luzes
  const hemi = new THREE.HemisphereLight(0x8a94a8, 0x1a120a, 0.3); scene.add(hemi);
  const key = new THREE.SpotLight(0xffe2b8, 2600, 0, 0.42, 0.85, 2);
  key.position.set(8, 34, 16); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 10; key.shadow.camera.far = 70;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xb8c4e0, 0.22); rim.position.set(-10, 8, -20); scene.add(rim);

  // ---------- fundo (preso à câmera): degradê navy, brilho quente e bokeh
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uWarm: { value: 0.6 }, uBokeh: { value: 1 }, uDamask: { value: 0 }, uTex: { value: null }, uFocus: { value: new THREE.Vector2(0.62, 0.5) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime,uAspect,uWarm,uBokeh,uDamask; uniform sampler2D uTex; uniform vec2 uFocus;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
      void main(){
        vec2 p = vUv; vec2 q = (p-uFocus)*vec2(uAspect,1.);
        float r = length(q);
        vec3 deep = vec3(0.012,0.016,0.028);
        vec3 navy = vec3(0.040,0.052,0.085);
        vec3 col = mix(navy, deep, smoothstep(0.05, 1.05, r));
        col += vec3(0.20,0.12,0.045) * uWarm * exp(-r*r*5.5) * 0.55;
        // bokeh de oficina
        for(int i=0;i<9;i++){
          float fi=float(i);
          vec2 c = vec2(h(vec2(fi,1.7)), 0.25+0.6*h(vec2(fi,8.3)));
          c.x += 0.01*sin(uTime*0.15+fi);
          float rad = 0.025+0.05*h(vec2(fi,3.1));
          float d = length((p-c)*vec2(uAspect,1.));
          float b = smoothstep(rad, rad*0.82, d) * (0.6+0.4*h(vec2(fi,5.)));
          vec3 bc = mix(vec3(1.,.62,.28), vec3(.55,.62,.9), step(.72,h(vec2(fi,9.))));
          col += bc * b * 0.035 * uBokeh;
        }
        if(uDamask>0.){ vec3 d = texture2D(uTex, p*vec2(uAspect,1.)*1.6).rgb; col += (d-0.06)*uDamask; }
        col += (h(p*vec2(1913.,1171.)+uTime)-.5)*0.006;
        gl_FragColor = vec4(col,1.);
      }`
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat);
  bg.renderOrder = -10; bg.frustumCulled = false; bg.position.z = -300;
  camera.add(bg);

  // ---------- pós: bloom em meia resolução + MSAA
  const rt = new THREE.WebGLRenderTarget(innerWidth * DPR, innerHeight * DPR, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(DPR);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.3, 0.5, 1.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  Object.assign(core, { renderer, scene, camera, composer, bloom, key, hemi, rim, bg, bgMat, envTex: envRT.texture, cube: cubeRT.texture, dpr: DPR });
  resize();
  addEventListener('resize', resize);
  return core;
}

function resize() {
  const { renderer, camera, composer, bloom, bg, bgMat } = core;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.setSize(w / 2, h / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const hh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 300;
  bg.scale.set(hh * camera.aspect * 1.02, hh * 1.02, 1);
  bgMat.uniforms.uAspect.value = camera.aspect;
}

// ---------- materiais
export const GOLD = {
  amarelo: { name: 'Ouro amarelo 18k', color: '#F5C766', raw: '#8C6A3A', sw: ['#8A6A26', '#F3D98B', '#C9A24B'] },
  branco: { name: 'Ouro branco 18k', color: '#E9E8E4', raw: '#8E8676', sw: ['#8f8f8c', '#f4f4f1', '#c9c8c2'] },
  rose: { name: 'Ouro rosé 18k', color: '#F4BBA4', raw: '#8A5640', sw: ['#8a5038', '#f6c7ad', '#d48d6c'] },
};

let roughTex = null;
function scratchTex() {
  if (roughTex) return roughTex;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const v = 120 + Math.random() * 135 | 0;
    g.strokeStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.4})`;
    g.lineWidth = Math.random() * 1.4 + 0.3;
    const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * Math.PI, l = 10 + Math.random() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  roughTex = new THREE.CanvasTexture(c);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(3, 3);
  return roughTex;
}

export function makeGold(kind = 'amarelo') {
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(GOLD[kind].color), metalness: 1, roughness: 0.1,
    roughnessMap: scratchTex(), envMapIntensity: 1.25, clearcoat: 0.25, clearcoatRoughness: 0.08,
  });
  m.userData.kind = kind;
  return m;
}
// estado de acabamento: 0 = bruto/fosco, 1 = espelhado
export function setFinish(mat, f, kind) {
  const k = kind || mat.userData.kind;
  const c0 = new THREE.Color(GOLD[k].raw), c1 = new THREE.Color(GOLD[k].color);
  mat.color.copy(c0).lerp(c1, Math.min(1, f * 1.25));
  mat.roughness = THREE.MathUtils.lerp(0.62, 0.075, f);
  mat.clearcoat = THREE.MathUtils.lerp(0, 0.3, f);
  mat.envMapIntensity = THREE.MathUtils.lerp(0.7, 1.3, f);
}

export function steel(rough = 0.28, col = 0x9a9ea6) {
  return new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: rough, envMapIntensity: 0.9 });
}
export function matte(col, rough = 0.8, metal = 0) {
  return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
}
// textura de grão (ruído) compartilhada: fibras do veludo, poros da grafite, aço fundido
let _grain = null;
export function grain() {
  if (_grain) return _grain;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 145 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  _grain = new THREE.CanvasTexture(c); _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping; _grain.repeat.set(6, 6); _grain.anisotropy = 4;
  return _grain;
}
export function velvet(col = 0x060607) {
  // veludo preto: base quase preta, brilho de fibra (sheen) só nos ângulos rasantes, micro-relevo
  return new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.95, metalness: 0, sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color(0x3b3542), envMapIntensity: 0.25, bumpMap: grain(), bumpScale: 0.6, roughnessMap: grain() });
}

// ---------- gema facetada com refração falsa e dispersão
export function gemMaterial(tint = [1, 1, 1], disp = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uCube: { value: core.cube }, uTint: { value: new THREE.Vector3(...tint) }, uDisp: { value: disp }, uBoost: { value: 1 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform samplerCube uCube; uniform vec3 uTint; uniform float uDisp, uBoost; varying vec3 vW;
      vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      void main(){
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
        vec3 v = normalize(vW - cameraPosition);
        if(dot(n,v)>0.) n=-n;
        vec3 r = reflect(v, n);
        vec3 j = (h3(floor(n*23.)+7.)-.5)*1.6;           // "rebatimentos internos" por faceta
        vec3 rr = normalize(refract(v, n, 1./2.40) + j);
        vec3 rg = normalize(refract(v, n, 1./2.43) + j);
        vec3 rb = normalize(refract(v, n, 1./2.46) + j);
        vec3 inner = vec3(textureCube(uCube, mix(rg,rr,uDisp)).r, textureCube(uCube, rg).g, textureCube(uCube, mix(rg,rb,uDisp)).b);
        float fr = 0.17 + 0.83*pow(1.-max(dot(-v,n),0.), 5.);
        vec3 refl = textureCube(uCube, r).rgb;
        vec3 col = inner*uTint*1.35 + refl*fr*1.1;
        col += uTint*0.05;
        gl_FragColor = vec4(col*uBoost, 1.);
      }`
  });
}
export const GEMS = {
  diamante: { name: 'Diamante', tint: [1, 1, 1], disp: 1, sw: '#e9eef5' },
  esmeralda: { name: 'Esmeralda', tint: [0.08, 0.7, 0.32], disp: 0.3, sw: '#1f9a5a' },
  rubi: { name: 'Rubi', tint: [0.95, 0.06, 0.16], disp: 0.3, sw: '#b3122c' },
  safira: { name: 'Safira', tint: [0.12, 0.26, 1.0], disp: 0.3, sw: '#1f3fae' },
};

// ---------- metal derretido (emissivo animado)
export function moltenMaterial(opts = {}) {
  return new THREE.ShaderMaterial({
    transparent: !!opts.transparent, depthWrite: !opts.transparent,
    uniforms: { uTime: { value: 0 }, uHeat: { value: 1 }, uFlow: { value: opts.flow || 0 }, uAlpha: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uTime,uHeat,uFlow,uAlpha;
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),
              c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec2 uv = vUv*vec2(3.,3.) + vec2(0., -uTime*uFlow);
        float f = fbm(uv*2.2 + vec2(uTime*.25, uTime*.18));
        float fres = pow(1.-abs(dot(normalize(vN),normalize(vV))), 2.);
        float t = clamp(uHeat*(.75+.45*f) - fres*.25, 0., 1.2);
        vec3 c = mix(vec3(.35,.03,0.), vec3(1.6,.42,.05), smoothstep(.0,.55,t));
        c = mix(c, vec3(2.3,1.35,.42), smoothstep(.55,1.05,t));
        gl_FragColor = vec4(c*(.55+uHeat*.6), uAlpha);
      }`
  });
}

// ---------- faíscas / partículas (pool)
export function makeSparks(max = 600) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uScale: { value: innerHeight * 0.5 } },
    vertexShader: `attribute float size; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uScale/ -mv.z; gl_Position=projectionMatrix*mv; }`.replace('void main', 'uniform float uScale; void main'),
    fragmentShader: `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float a=smoothstep(.5,0.,length(d)); gl_FragColor=vec4(vC*a,a); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  const P = []; for (let i = 0; i < max; i++) P.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, s: 1, grav: 1, drag: 0 });
  let head = 0;
  const api = {
    obj: pts,
    emit(o, n, cfg = {}) {
      for (let k = 0; k < n; k++) {
        const p = P[head]; head = (head + 1) % max;
        const sp = (cfg.speed || 8) * (0.35 + Math.random() * 0.9);
        const d = cfg.dir || [0, 1, 0], spread = cfg.spread ?? 1;
        let vx = d[0] + (Math.random() - .5) * 2 * spread, vy = d[1] + (Math.random() - .5) * 2 * spread, vz = d[2] + (Math.random() - .5) * 2 * spread;
        const l = Math.hypot(vx, vy, vz) || 1;
        p.x = o.x + (Math.random() - .5) * (cfg.jitter || 0); p.y = o.y + (Math.random() - .5) * (cfg.jitter || 0); p.z = o.z + (Math.random() - .5) * (cfg.jitter || 0);
        p.vx = vx / l * sp; p.vy = vy / l * sp; p.vz = vz / l * sp;
        p.max = p.life = (cfg.life || 0.7) * (0.5 + Math.random() * 0.8);
        const c = cfg.color || [3, 1.6, 0.5];
        p.r = c[0]; p.g = c[1]; p.b = c[2]; p.s = (cfg.size || 0.25) * (0.5 + Math.random());
        p.grav = cfg.grav ?? 1; p.drag = cfg.drag || 0;
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        const p = P[i];
        if (p.life <= 0) { size[i] = 0; continue; }
        p.life -= dt;
        p.vy -= 22 * p.grav * dt;
        const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy *= dr; p.vz *= dr;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.02 && p.grav > 0) { p.y = 0.02; p.vy *= -0.3; p.vx *= .6; p.vz *= .6; }
        const k = Math.max(0, p.life / p.max);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        col[i * 3] = p.r * k; col[i * 3 + 1] = p.g * k * k; col[i * 3 + 2] = p.b * k * k * k;
        size[i] = p.s * (0.4 + 0.6 * k);
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true;
    },
    clear() { for (const p of P) p.life = 0; },
  };
  return api;
}

// ---------- textura: sombra de contato
let blobTex;
export function blob(w, h, op = 0.75) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.45, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1;
  return m;
}

// ---------- bancada de madeira escura com borda que some no fundo
export function makeBench(R = 60) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#3a2416'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 1024, v = Math.random();
    g.strokeStyle = v > .5 ? `rgba(20,10,5,${.15 + Math.random() * .3})` : `rgba(120,80,50,${.06 + Math.random() * .12})`;
    g.lineWidth = .5 + Math.random() * 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 6 + Math.sin(x * 0.03 + i * 3) * 1.5);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.2, 2.2); tex.anisotropy = 8;
  // alpha radial
  const a = document.createElement('canvas'); a.width = a.height = 256;
  const ga = a.getContext('2d'); const gr = ga.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.42, '#fff'); gr.addColorStop(1, '#000');
  ga.fillStyle = gr; ga.fillRect(0, 0, 256, 256);
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0x8a7a6a, roughness: 0.78, metalness: 0, alphaMap: new THREE.CanvasTexture(a), transparent: true, depthWrite: true, envMapIntensity: 0.35 });
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 64), mat);
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}

// ---------- textura de texto (gravação / mostrador)
export function textCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  return { c, g: c.getContext('2d'), tex };
}

export const clamp01 = v => Math.max(0, Math.min(1, v));
export const lerp = THREE.MathUtils.lerp;
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
