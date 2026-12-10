// Cena 3D do conceito Guaraná Jesus. Three.js r160.
// Silhueta e tampa vêm do GLB original ("guarana_jesus (1).glb", intocado). Materiais, rótulo 360°, líquido,
// condensação, gelo, copo, fio de refrigerante e ingredientes são construídos aqui.
// Tudo é função do estado S (guiado pelo scroll): rolar para trás desfaz a animação.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; });

// ---- perfil externo da garrafa extraído do GLB: [raio normalizado, y local do modelo] ----
const PROF = [[0.001, -5.15], [0.026, -5.15], [0.19, -5.18], [0.276, -5.22], [0.4, -5.27], [0.566, -5.29], [0.606, -5.24], [0.731, -5.12], [0.797, -5.02], [0.887, -4.86], [0.944, -4.72], [0.99, -4.47], [0.998, -4.19], [0.965, -3.78], [0.906, -3.42], [0.88, -3.05], [0.89, -2.71], [0.914, -2.35], [0.931, -2.04], [0.949, -1.92], [0.961, -1.67], [0.978, -1.48], [0.987, -1.35], [0.989, -1.15], [0.975, -1.10], [0.975, 1.16], [1.0, 1.39], [1.0, 1.47], [0.987, 1.57], [0.96, 1.73], [0.945, 1.85], [0.917, 2.08], [0.889, 2.21], [0.869, 2.31], [0.85, 2.42], [0.829, 2.52], [0.815, 2.60], [0.797, 2.68], [0.784, 2.73], [0.759, 2.83], [0.731, 2.92], [0.693, 3.04], [0.645, 3.18], [0.603, 3.30], [0.553, 3.42], [0.518, 3.51], [0.468, 3.63], [0.42, 3.74], [0.37, 3.85], [0.311, 3.97], [0.285, 4.04], [0.28, 4.15], [0.336, 4.17], [0.374, 4.23], [0.374, 4.27], [0.33, 4.30], [0.285, 4.31]];
const YK = 0.6862, YC = 3.52;
const Y = l => (l + 5.29) * YK - YC;          // y local do modelo -> y da cena (centro da garrafa = 0)
const NECK_Y = Y(4.31);                        // boca
const FILL_Y = Y(3.30);                        // nível do refrigerante em pé
const LAB0 = Y(-1.07), LAB1 = Y(1.07);
const rAt = y => { for (let i = 6; i < PROF.length; i++) { const b = PROF[i]; if (Y(b[1]) >= y) { const a = PROF[i - 1]; return lerp(a[0], b[0], clamp((y - Y(a[1])) / Math.max(1e-4, Y(b[1]) - Y(a[1])), 0, 1)); } } return 0.28; };

// ---------- shaders ----------
// líquido translúcido: profundidade por ângulo, reflexos de estúdio e bolhas de gás subindo
const LIQ_V = `varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL;
void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`;
const LIQ_F = `uniform float uTime,uFizz,uLevel,uAlpha; varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float bubbles(vec2 p,float sp,float dens){ p.y-=uTime*sp; vec2 i=floor(p); float col=h(vec2(i.x,7.0)); p.y-=uTime*sp*col*0.7; i=floor(p); vec2 f=fract(p)-0.5; float r=h(i); if(r>dens) return 0.0;
  vec2 o=(vec2(h(i+3.1),h(i+9.7))-0.5)*0.55; o.x+=sin(uTime*3.0+r*40.0)*0.06; float s=0.07+0.13*h(i+5.5); float d=length(f-o)/s;
  float ring=smoothstep(1.0,0.82,d)*smoothstep(0.45,0.9,d); float dot_=smoothstep(0.4,0.0,length((f-o)/s-vec2(-0.3,0.35))); return ring*0.75+dot_; }
void main(){
  if(vW.y>uLevel) discard;
  vec3 N=normalize(vN), V=normalize(vV);
  if(!gl_FrontFacing){ float k=smoothstep(uLevel-1.4,uLevel,vW.y); vec3 s=mix(vec3(0.72,0.03,0.30),vec3(1.0,0.42,0.64),k); gl_FragColor=vec4(s,uAlpha); return; }
  float nv=clamp(dot(N,V),0.0,1.0);
  vec3 c=mix(vec3(0.36,0.0,0.13),vec3(0.74,0.02,0.30),smoothstep(0.05,0.66,nv));
  c=mix(c,vec3(0.94,0.13,0.42),smoothstep(0.66,1.0,nv)*0.75);
  c+=vec3(0.24,0.02,0.07)*exp(-pow((N.x-0.34)*3.2,2.0));
  c+=vec3(1.0,0.72,0.84)*exp(-pow((N.x+0.62)*13.0,2.0))*0.30;
  c+=vec3(1.0,0.60,0.80)*exp(-pow((N.x-0.80)*18.0,2.0))*0.38;
  c*=0.76+0.30*smoothstep(-3.6,2.2,vL.y);
  c+=vec3(0.22,0.02,0.07)*smoothstep(-2.7,-3.45,vL.y)*nv;
  float a=atan(vL.x,vL.z);
  float b=bubbles(vec2(a*7.0,vL.y*7.0),2.2,0.30)+bubbles(vec2(a*13.0+3.0,vL.y*13.0),3.6,0.22)*0.7;
  c=mix(c,vec3(1.0,0.80,0.89),clamp(b*uFizz*(0.35+0.55*nv),0.0,0.85));
  float top=smoothstep(uLevel-0.075,uLevel-0.005,vW.y); c=mix(c,vec3(1.0,0.62,0.78),top*0.85);
  gl_FragColor=vec4(c,uAlpha);
}`;
// casca de PET / vidro: quase invisível de frente, reflexos de softbox e borda em fresnel
const GLASS_F = `uniform float uAlpha,uBase,uTint; varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL;
void main(){
  vec3 N=normalize(vN), V=normalize(vV); if(!gl_FrontFacing) N=-N;
  float nv=clamp(abs(dot(N,V)),0.0,1.0); float fr=pow(1.0-nv,2.6);
  vec3 R=reflect(-V,N);
  float soft=smoothstep(0.10,0.0,abs(R.x+0.72))*smoothstep(-0.9,0.2,R.y+0.5);
  float thin=exp(-pow((R.x-0.86)*20.0,2.0));
  float thin2=exp(-pow((R.x+0.42)*34.0,2.0))*0.6;
  float topl=smoothstep(0.55,0.95,R.y)*0.6;
  float hl=soft*0.55+thin*0.8+thin2+topl;
  if(!gl_FrontFacing) hl*=0.25;
  float al=clamp(uBase+fr*0.55+hl*0.7,0.0,0.92);
  vec3 col=mix(mix(vec3(1.0,0.84,0.90),vec3(0.80,0.93,1.0),uTint),vec3(1.0),clamp(hl*1.3,0.0,1.0));
  gl_FragColor=vec4(col,al*uAlpha);
}`;
// gotas de condensação: lente de água (borda escura, crescente claro embaixo, ponto de luz em cima)
const DROP_V = `attribute float aSeed; uniform float uWet; varying vec3 vN; varying vec3 vV;
void main(){ float g=smoothstep(aSeed*0.8,aSeed*0.8+0.2,uWet); vec4 p=instanceMatrix*vec4(position*g,1.0); vec4 mv=modelViewMatrix*p; vV=-mv.xyz; vN=normalize(normalMatrix*mat3(instanceMatrix)*(normal/vec3(1.0,1.0,0.30))); gl_Position=projectionMatrix*mv; }`;
const DROP_F = `uniform float uAlpha; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N=normalize(vN), V=normalize(vV); float nv=clamp(dot(N,V),0.0,1.0);
  float spec=pow(max(dot(N,normalize(vec3(-0.45,0.62,0.64))),0.0),38.0);
  float cres=pow(max(dot(N,normalize(vec3(0.28,-0.66,0.70))),0.0),9.0);
  float rim=smoothstep(0.80,0.22,nv);
  vec3 col=mix(vec3(0.36,0.0,0.18),vec3(1.0,0.93,0.97),clamp(spec*1.6+cres*0.9,0.0,1.0));
  float al=clamp(rim*0.56+spec*1.5+cres*0.75+0.05,0.0,0.97);
  gl_FragColor=vec4(col,al*uAlpha);
}`;
const BUB_V = `varying vec2 vU; varying float vA; void main(){ vU=uv*2.0-1.0; vec4 c=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0); float s=length(instanceMatrix[0].xyz); c.xy+=position.xy*s; vA=1.0; gl_Position=projectionMatrix*c; }`;
const BUB_F = `uniform float uAlpha; varying vec2 vU;
void main(){ float d=length(vU); if(d>1.0) discard; float ring=smoothstep(0.55,0.97,d)*smoothstep(1.0,0.93,d); float hl=smoothstep(0.34,0.0,length(vU-vec2(-0.34,0.38))); float a=ring*0.75+hl*0.9+0.05; gl_FragColor=vec4(mix(vec3(1.0,0.78,0.88),vec3(1.0),hl),a*uAlpha); }`;

export async function createStage(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // cores do rótulo fiéis
  renderer.setClearColor(0x000000, 0);
  const maxAn = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1.6, 0.5, 120);

  { // estúdio para reflexos nos materiais PBR (rótulo e tampa)
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 30, 40), new THREE.MeshBasicMaterial({ color: 0x2a1822, side: THREE.BackSide })));
    const panel = (w, h, col, I, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
    panel(5, 16, 0xffffff, 2.2, -13, 3, 8, 0.9);
    panel(2, 16, 0xffd8e8, 3.0, 12, 2, -2, -1.4);
    panel(12, 8, 0xffffff, 1.0, 0, 6, 16, 0);
    panel(16, 10, 0xffffff, 1.3, 0, 14, 0, 0, Math.PI / 2);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a5070, 1.55));
  const key = new THREE.DirectionalLight(0xfff4ea, 1.45); key.position.set(-5, 6, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb0d4, 0.8); rim.position.set(8, 2, -4); scene.add(rim);

  const S = {
    t: 0, px: 0, py: 0, dist: 21, camAz: 0, pitch: 0.02, roll: 0, sx: 0.46, sy: -0.08, ia: 0, userYaw: 0,
    bx: 0, by: 0, bs: 1, yaw: -0.18, tilt: 0, lift: 0, cap: 0, bvis: 1, beat: 0, shadow: 0,
    wet: 0.42, fizz: 0.75, ice: 0, bub: 0, ing: 0, ingA: 0, ring: 0, ringR: 0, crown: 0, burst: 0,
    gvis: 0, glevel: 0, pour: 0, extraIce: 0,
  };

  const gltf = await new GLTFLoader().loadAsync('guarana_jesus%20(1).glb');
  gltf.scene.updateMatrixWorld(true);
  let capSrc = null; gltf.scene.traverse(o => { if (o.isMesh && o.material.name === 'material_2') capSrc = o; });

  const texOf = async (src, srgb = true) => { const t = new THREE.Texture(await loadImg(src)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAn; t.needsUpdate = true; return t; };
  const [labelT, ringT, crownT, canT, guaT, ...cravoT] = await Promise.all(['label', 'ring', 'crown', 'canela', 'guarana', 'cravo1', 'cravo2', 'cravo3', 'cravo4'].map(n => texOf(`assets/${n}.webp`)));

  // ---------- garrafa ----------
  const bottle = new THREE.Group(), spin = new THREE.Group(); bottle.add(spin); scene.add(bottle);
  const V2 = (r, y) => new THREE.Vector2(r, y);
  const shellPts = PROF.map(p => V2(p[0], Y(p[1])));
  const shellGeo = new THREE.LatheGeometry(shellPts, 128); shellGeo.computeVertexNormals();
  const liqPts = []; for (const p of PROF) { if (p[1] > 3.9) break; liqPts.push(V2(Math.max(0.001, p[0] * 0.962), Y(p[1]) + (p[1] < -4.4 ? 0.035 : 0))); }
  const liqGeo = new THREE.LatheGeometry(liqPts, 128);
  const lu = () => ({ uTime: { value: 0 }, uFizz: { value: 0.7 }, uLevel: { value: 99 }, uAlpha: { value: 1 } });
  const liqM = new THREE.ShaderMaterial({ vertexShader: LIQ_V, fragmentShader: LIQ_F, uniforms: lu(), side: THREE.DoubleSide });
  const liquid = new THREE.Mesh(liqGeo, liqM); spin.add(liquid);
  const glassMat = (base, tint = 0, side = THREE.FrontSide) => new THREE.ShaderMaterial({ vertexShader: LIQ_V, fragmentShader: GLASS_F, uniforms: { uAlpha: { value: 1 }, uBase: { value: base }, uTint: { value: tint } }, transparent: true, depthWrite: false, side });
  const shellM = glassMat(0.07);
  const shell = new THREE.Mesh(shellGeo, shellM); shell.renderOrder = 2; spin.add(shell);

  const labGeo = new THREE.CylinderGeometry(0.983, 0.983, LAB1 - LAB0, 160, 1, true, -Math.PI / 2, Math.PI * 2);
  const labM = new THREE.MeshStandardMaterial({ map: labelT, roughness: 0.38, metalness: 0, envMapIntensity: 0.28, side: THREE.DoubleSide });
  // o rótulo já vem iluminado no tom certo; um pouco de emissivo mantém azul e rosa fiéis no lado de sombra
  labM.emissive = new THREE.Color(0xffffff); labM.emissiveMap = labelT; labM.emissiveIntensity = 0.3; labM.color.setScalar(0.68);
  const label = new THREE.Mesh(labGeo, labM); label.position.y = (LAB0 + LAB1) / 2; spin.add(label);

  // tampa: geometria original do GLB, arredondada (o modelo era levemente oval) e em plástico branco
  const capG = new THREE.Group(); spin.add(capG);
  if (capSrc) {
    const g = capSrc.geometry.clone().applyMatrix4(capSrc.matrixWorld);
    g.computeBoundingBox(); const bb = g.boundingBox, rx = (bb.max.x - bb.min.x) / 2, rz = (bb.max.z - bb.min.z) / 2;
    g.applyMatrix4(new THREE.Matrix4().makeScale(0.33 / rx, 0.4, 0.33 / rz)); g.translate(0, 0.11, 0); g.computeVertexNormals();
    capG.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf3e9ee, roughness: 0.38, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide })));
  }

  // ---------- condensação ----------
  const dropGeo = new THREE.SphereGeometry(1, 14, 10);
  const dropU = { uWet: { value: 0 }, uAlpha: { value: 1 } };
  const dropM = new THREE.ShaderMaterial({ vertexShader: DROP_V, fragmentShader: DROP_F, uniforms: dropU, transparent: true, depthWrite: false });
  const _o = new THREE.Object3D(), _n = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _v = new THREE.Vector3();
  const placeDrop = (o, y, a, sz, stretch = 1) => {
    const onLab = y > LAB0 && y < LAB1, r = (onLab ? 0.986 : rAt(y)) + sz * 0.06;
    const slope = (rAt(y + 0.05) - rAt(y - 0.05)) / 0.1;
    _n.set(Math.sin(a), onLab ? 0 : -slope, Math.cos(a)).normalize();
    o.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    o.rotation.set(0, a, 0); o.rotateX(onLab ? 0 : Math.atan(slope)); o.scale.set(sz, sz * stretch, sz * 0.5); o.updateMatrix();
  };
  const ND = 1900, drops = new THREE.InstancedMesh(dropGeo.clone(), dropM, ND);
  { const R = rng(11), seed = new Float32Array(ND);
    for (let i = 0; i < ND; i++) {
      let y = lerp(-3.1, 2.45, R()); const onLab = y > LAB0 && y < LAB1; if (onLab && R() < 0.62) y = R() < 0.5 ? lerp(-3.1, LAB0, R()) : lerp(LAB1, 2.45, R());
      const big = R(); const sz = big > 0.98 ? 0.048 + R() * 0.026 : big > 0.88 ? 0.027 + R() * 0.02 : 0.009 + R() * 0.015;
      placeDrop(_o, y, R() * Math.PI * 2, sz, 1 + R() * 0.35); drops.setMatrixAt(i, _o.matrix); seed[i] = big > 0.9 ? 0.35 + R() * 0.65 : R();
    }
    drops.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  }
  drops.frustumCulled = false; drops.renderOrder = 3; spin.add(drops);
  const NS = 16, slideGeo = dropGeo.clone(); slideGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(NS).fill(0.7), 1));
  const slides = new THREE.InstancedMesh(slideGeo, dropM, NS); slides.frustumCulled = false; slides.renderOrder = 3; spin.add(slides);
  const SL = (() => { const R = rng(5); return Array.from({ length: NS }, () => ({ a: R() * Math.PI * 2, y0: lerp(-0.4, 2.4, R()), len: 0.7 + R() * 1.2, sp: 0.05 + R() * 0.07, ph: R(), sz: 0.035 + R() * 0.02 })); })();

  // ---------- sombra ----------
  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(30,0,20,.75)'); gr.addColorStop(0.45, 'rgba(30,0,20,.32)'); gr.addColorStop(1, 'rgba(30,0,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const mkShadow = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; scene.add(m); return m; };
  const shadow = mkShadow(), gShadow = mkShadow();

  // ---------- gelo ----------
  const iceGeo = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1, 14, 14, 14), p = g.attributes.position, h = 0.5, r = 0.15, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.set(clamp(v.x, r - h, h - r), clamp(v.y, r - h, h - r), clamp(v.z, r - h, h - r)); v.sub(c).normalize().multiplyScalar(r).add(c);
      const w = 1 + 0.035 * Math.sin(v.x * 11 + v.y * 7) * Math.sin(v.y * 9 + v.z * 13) + 0.02 * Math.sin(v.z * 23 + v.x * 17); v.multiplyScalar(w); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  })();
  const iceM = new THREE.ShaderMaterial({
    vertexShader: LIQ_V, transparent: true, depthWrite: false, uniforms: { uAlpha: { value: 1 } },
    fragmentShader: `uniform float uAlpha; varying vec3 vN; varying vec3 vV; varying vec3 vL;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){ vec3 N=normalize(vN+0.18*vec3(n(vL*7.0)-0.5,n(vL*7.0+9.0)-0.5,0.0)),V=normalize(vV); float nv=clamp(dot(N,V),0.0,1.0); float fr=pow(1.0-nv,2.0);
      float s=pow(max(dot(N,normalize(vec3(-0.5,0.7,0.5))),0.0),22.0)+pow(max(dot(N,normalize(vec3(0.7,0.1,0.7))),0.0),40.0)*0.7;
      float core=smoothstep(0.52,0.85,n(vL*4.0))*0.45;
      vec3 col=mix(vec3(0.74,0.88,1.0),vec3(1.0),clamp(s+fr*0.6+core,0.0,1.0));
      gl_FragColor=vec4(col,clamp(0.17+fr*0.55+s*0.8+core*0.4,0.0,0.93)*uAlpha); }`,
  });
  const ICE = (() => { const R = rng(21), pos = [[-2.5, 2.7, 0.4], [3.1, 2.7, -1.2], [-2.1, -2.6, 1.2], [2.7, -0.9, 1.4], [-3.3, 0.1, -2.4], [4.6, 0.7, -2.0], [-1.9, 3.3, -2.2], [1.9, -3.1, -1.0], [5.9, -2.6, -3.5], [-4.6, 3.9, -4], [3.8, 3.9, -3]];
    return pos.map(p => { const m = new THREE.Mesh(iceGeo, iceM); m.renderOrder = 4; m.visible = false; scene.add(m); return { m, p, s: 0.62 + R() * 0.45, r: [R() * 6, R() * 6, R() * 6], w: [(R() - 0.5) * 0.5, (R() - 0.5) * 0.6, (R() - 0.5) * 0.4], ph: R() * 6, d: R() * 0.4 }; }); })();

  // ---------- bolhas de gás no ar ----------
  const NB = 110, bubU = { uAlpha: { value: 0 } };
  const bubs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BUB_V, fragmentShader: BUB_F, uniforms: bubU, transparent: true, depthWrite: false }), NB);
  bubs.frustumCulled = false; bubs.renderOrder = 5; scene.add(bubs);
  const BD = (() => { const R = rng(8); return Array.from({ length: NB }, () => ({ x: (R() - 0.5) * 18, z: -6 + R() * 8.5, y: R() * 14, sp: 0.5 + R() * 1.4, s: 0.025 + Math.pow(R(), 3) * 0.16, ph: R() * 6 })); })();

  // ---------- ingredientes (fotos recortadas) em órbita ----------
  const sprite = (tex, w) => { const im = tex.image; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * im.height / im.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, depthWrite: false })); m.visible = false; scene.add(m); return m; };
  const ING = [];
  const addIng = (tex, w, a, r, y, rot, d, grp) => ING.push({ m: sprite(tex, w), a, r, y, rot, d, grp });
  // grupo 0 cravo, 1 canela, 2 guaraná: cada um ganha destaque na sua palavra
  for (let i = 0; i < 11; i++) addIng(cravoT[i % 4], 0.78 + (i % 3) * 0.2, i * 0.571 + 0.2, 2.3 + (i % 4) * 0.45, -2.9 + (i * 2.37) % 5.8, i * 1.7, (i % 5) * 0.08, 0);
  [[0.9, 2.5, 1.7, 0.35], [3.2, 2.9, -1.7, -0.5], [5.1, 2.4, 0.2, 2.1], [2.1, 3.7, -0.3, 1.2], [4.3, 3.6, 2.5, -1.1]].forEach((c, i) => addIng(canT, 1.9 - (i > 2 ? 0.4 : 0), c[0], c[1], c[2], c[3], i * 0.07, 1));
  [[1.7, 2.55, -1.35, -0.2], [4.6, 2.8, 1.55, 0.25], [0.1, 3.5, 0.9, 0.1]].forEach((c, i) => addIng(guaT, 1.85 - i * 0.2, c[0], c[1], c[2], c[3], i * 0.1, 2));

  // ---------- splash: anel de líquido e coroa ----------
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, ringT.image.height / ringT.image.width), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ring.material.color.setRGB(1.5, 1.35, 1.45); const ring2 = ring.clone(); ring2.material = ring.material.clone(); ring.renderOrder = ring2.renderOrder = 6; scene.add(ring, ring2);
  const crown = sprite(crownT, 6.6); crown.renderOrder = 7; crown.material.alphaTest = 0.01;

  // gotas de splash em 3D (explosão rosa)
  const NSP = 150, spM = new THREE.MeshStandardMaterial({ color: 0xe8166e, roughness: 0.08, metalness: 0, emissive: 0x6a0030, envMapIntensity: 1.6 });
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), spM, NSP); spray.frustumCulled = false; scene.add(spray);
  const SP = (() => { const R = rng(77); return Array.from({ length: NSP }, () => { const a = R() * Math.PI * 2, u = R() * 2 - 1, v = 3.2 + R() * 6; const k = Math.sqrt(1 - u * u); return { vx: Math.cos(a) * k * v, vy: u * v * 0.8 + 1.5, vz: Math.sin(a) * k * v * 0.7, s: 0.025 + Math.pow(R(), 3) * 0.14 }; }); })();

  // ---------- copo, refrigerante, gelo e fio ----------
  const glass = new THREE.Group(); scene.add(glass); glass.visible = false;
  const GH = 3.3, gOut = [[0.001, 0], [0.9, 0], [0.98, 0.03], [1.01, 0.1], [1.12, 1.4], [1.27, GH - 0.04], [1.265, GH], [1.24, GH + 0.012], [1.21, GH - 0.01], [1.09, 1.4], [0.97, 0.42], [0.9, 0.36], [0.001, 0.34]].map(p => V2(p[0], p[1]));
  const gMat = glassMat(0.05, 1, THREE.DoubleSide);
  const gMesh = new THREE.Mesh(new THREE.LatheGeometry(gOut, 96), gMat); gMesh.renderOrder = 8; glass.add(gMesh);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.245, 0.022, 10, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); rimT.rotation.x = Math.PI / 2; rimT.position.y = GH; glass.add(rimT);
  const gLiqM = new THREE.ShaderMaterial({ vertexShader: LIQ_V, fragmentShader: LIQ_F, uniforms: lu(), side: THREE.DoubleSide, transparent: true });
  gLiqM.uniforms.uAlpha.value = 0.9;
  const gLiq = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.36], [0.89, 0.37], [0.955, 0.44], [1.075, 1.4], [1.195, GH - 0.06]].map(p => V2(p[0], p[1])), 96), gLiqM); gLiq.renderOrder = 4; glass.add(gLiq);
  const surf = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xff6aa3, transparent: true, opacity: 0.92 })); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 5; glass.add(surf);
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd3e4, transparent: true, opacity: 0.85 }), 150); foam.renderOrder = 6; glass.add(foam);
  const FO = (() => { const R = rng(14); return Array.from({ length: 150 }, () => ({ a: R() * Math.PI * 2, r: Math.sqrt(R()), e: R() < 0.7, s: 0.02 + R() * 0.045 })); })();
  const gIce = [[-0.35, 0.1, 0.1], [0.38, 0.25, -0.2], [0.05, -0.55, 0.35], [-0.3, -1.1, -0.2], [0.35, -1.45, 0.15]].map((p, i) => { const m = new THREE.Mesh(iceGeo, iceM); m.scale.setScalar(0.68); m.renderOrder = 7; glass.add(m); return { m, p, i }; });
  const extra = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(iceGeo, iceM); m.scale.setScalar(0.62); m.renderOrder = 7; m.visible = false; glass.add(m); return { m, t0: -1, x: [0.2, -0.42, 0.45, -0.1][i], z: [0.3, 0.1, -0.1, -0.4][i] }; });
  let exN = 0;
  const gbubs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BUB_V, fragmentShader: BUB_F, uniforms: { uAlpha: { value: 0.9 } }, transparent: true, depthWrite: false }), 60); gbubs.frustumCulled = false; gbubs.renderOrder = 9; glass.add(gbubs);

  const NRG = 56, NR = 12;
  const str = (() => {
    const pos = new Float32Array(NRG * NR * 3), nor = new Float32Array(NRG * NR * 3), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const idx = []; for (let j = 0; j < NRG - 1; j++) for (let i = 0; i < NR; i++) { const a = j * NR + i, b = j * NR + (i + 1) % NR, c = a + NR, d = b + NR; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ vertexShader: LIQ_V, fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec3 N=normalize(vN),V=normalize(vV); float nv=clamp(dot(N,V),0.0,1.0); vec3 c=mix(vec3(0.74,0.0,0.31),vec3(1.0,0.30,0.60),smoothstep(0.0,0.8,nv)); c+=vec3(0.35,0.1,0.2)*pow(nv,6.0); float s=pow(max(dot(N,normalize(vec3(-0.55,0.35,0.75))),0.0),30.0); c+=vec3(1.0,0.86,0.93)*s*1.1; c+=vec3(1.0,0.7,0.85)*exp(-pow((N.x-0.75)*9.0,2.0))*0.45; c+=vec3(1.0,0.6,0.8)*pow(max(sin(vW.y*9.0+uTime*16.0+vW.x*4.0),0.0),6.0)*0.22; gl_FragColor=vec4(c,0.93); }`, uniforms: { uTime: { value: 0 } }, transparent: true });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; scene.add(mesh); return { mesh, pos, nor, g, m };
  })();

  // ---------- util ----------
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const setI = (mesh, i, x, y, z, sx, sy = sx, sz = sx) => { _m4.compose(_p.set(x, y, z), _q.identity(), _s.set(sx, sy, sz)); mesh.setMatrixAt(i, _m4); };

  let W = 1, H = 1;
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; }

  function render() {
    const t = S.t;
    // câmera
    const az = S.camAz + S.px * 0.07, pit = S.pitch - S.py * 0.035;
    camera.position.set(Math.sin(az) * Math.cos(pit) * S.dist, Math.sin(pit) * S.dist, Math.cos(az) * Math.cos(pit) * S.dist);
    camera.up.set(Math.sin(S.roll), Math.cos(S.roll), 0); camera.lookAt(0, 0, 0);
    camera.setViewOffset(W, H, -S.sx * W / 2, S.sy * H / 2, W, H);
    camera.updateMatrixWorld();

    // garrafa
    const beat = S.beat > 0.01 ? Math.pow(Math.max(0, Math.cos((t % 0.8) / 0.8 * Math.PI)), 6) * S.beat : 0;
    const idle = (1 - S.shadow) * (1 - S.gvis) * Math.sin(t * 1.1) * 0.07;
    bottle.visible = S.bvis > 0.5;
    bottle.position.set(S.bx, S.by + idle + beat * 0.16, 0); bottle.scale.setScalar(S.bs * (1 + beat * 0.018));
    bottle.rotation.z = S.tilt + beat * 0.012;
    spin.rotation.y = S.yaw + S.userYaw + S.px * 0.18;
    // nível do líquido (superfície sempre horizontal; ao servir, o nível acompanha a boca)
    const ct = Math.cos(S.tilt);
    const upLevel = bottle.position.y + FILL_Y * S.bs * (1 - 0.1 * S.glevel);
    const mouthY = bottle.position.y + ct * NECK_Y * S.bs;
    const pk = smooth((S.tilt - 0.5) / 1.15);
    liqM.uniforms.uLevel.value = Math.abs(S.tilt) < 0.45 ? upLevel + 0.6 * Math.abs(Math.sin(S.tilt)) : lerp(upLevel + 0.26, mouthY + 0.2, pk);
    liqM.uniforms.uTime.value = t; liqM.uniforms.uFizz.value = S.fizz + S.burst * 0.3;
    dropU.uWet.value = S.wet;
    // gotas que escorrem
    for (let i = 0; i < NS; i++) { const d = SL[i], k = (t * d.sp + d.ph) % 1; const y = d.y0 - d.len * k * k; placeDrop(_o, y, d.a, d.sz * Math.min(1, k * 6) * (1 - smooth((k - 0.9) / 0.1)) * (S.wet > 0.7 ? 1 : 0.001), 1.6); slides.setMatrixAt(i, _o.matrix); }
    slides.instanceMatrix.needsUpdate = true;
    // tampa: desrosqueia, sobe e sai de cena
    const c = S.cap; capG.position.y = smooth(c / 0.5) * 0.5 + smooth((c - 0.5) / 0.5) * 2.2; capG.position.x = smooth((c - 0.5) / 0.5) * 3.5; capG.rotation.y = smooth(c / 0.5) * Math.PI * 5; capG.visible = c < 0.99;

    shadow.material.opacity = S.shadow; shadow.visible = S.shadow > 0.01 && bottle.visible;
    shadow.position.set(S.bx + 0.35, S.by - YC * S.bs + 0.03, 0); shadow.scale.set(4.8 * S.bs, 2.6 * S.bs, 1);

    // gelo no ar
    for (const o of ICE) {
      const k = smooth((S.ice - o.d) / 0.6); o.m.visible = k > 0.002 && k < 0.999 || (S.ice >= 0.999 && S.ice < 1.5);
      if (!o.m.visible) continue;
      const fall = (1 - k) * 11;
      o.m.position.set(o.p[0] + Math.sin(t * 0.5 + o.ph) * 0.14, o.p[1] + fall + Math.sin(t * 0.8 + o.ph) * 0.22 - smooth(S.ice - 1) * 15, o.p[2]);
      o.m.rotation.set(o.r[0] + t * o.w[0] + fall * 0.3, o.r[1] + t * o.w[1], o.r[2] + t * o.w[2]); o.m.scale.setScalar(o.s);
    }
    // bolhas no ar
    bubU.uAlpha.value = S.bub; bubs.visible = S.bub > 0.01;
    if (bubs.visible) { for (let i = 0; i < NB; i++) { const b = BD[i]; const y = ((b.y + t * b.sp) % 14) - 7; setI(bubs, i, b.x + Math.sin(t * 1.7 + b.ph) * 0.12, y, b.z, b.s); } bubs.instanceMatrix.needsUpdate = true; }

    // ingredientes em órbita (o grupo em destaque chega mais perto e cresce)
    for (const g of ING) {
      const k = smooth((S.ing - g.d) / 0.55); g.m.visible = k > 0.002 && S.ing < 1.99; if (!g.m.visible) continue;
      const out = smooth(S.ing - 1); // 1 -> 2: espalha e sai
      const focus = Math.max(0, 1 - Math.abs((S.focus || 0) - g.grp));
      const a = g.a + S.ingA + t * 0.07, r = g.r * (1 + (1 - k) * 2.6 + out * 3);
      g.m.position.set(Math.sin(a) * r, g.y + Math.sin(t * 0.9 + g.a * 3) * 0.14 + (1 - k) * (g.y > 0 ? 3 : -3), Math.cos(a) * r);
      g.m.quaternion.copy(camera.quaternion); g.m.rotateZ(g.rot + Math.sin(t * 0.4 + g.a) * 0.15 + S.ingA * 0.4);
      g.m.scale.setScalar((0.78 + focus * 0.5) * (0.4 + 0.6 * k));
      const camD = g.m.position.distanceTo(camera.position); g.m.material.opacity = k * clamp((camD - (S.dist - 3.6)) / 1.2 + 0.35, 0, 1);
    }

    // anel de líquido
    const rg = S.ring; ring.visible = ring2.visible = rg > 0.002 && rg < 0.998;
    if (ring.visible) {
      const al = smooth(rg / 0.18) * (1 - smooth((rg - 0.7) / 0.3)), sc = 5.0 + 6.5 * (1 - Math.pow(1 - rg, 2.2));
      ring.position.set(S.bx, -0.5 + rg * 0.5, 0); ring.rotation.set(-1.3, 0.12, 0.4 + rg * 2.6); ring.scale.setScalar(sc); ring.material.opacity = al;
      ring2.position.set(S.bx, 1.2 - rg * 0.4, 0); ring2.rotation.set(-1.78, -0.2, 2.8 - rg * 2.2); ring2.scale.setScalar(sc * 0.72); ring2.material.opacity = al * 0.9;
    }
    // coroa quando a garrafa "cai" no líquido
    const cr = S.crown; crown.visible = cr > 0.002 && cr < 0.998;
    if (crown.visible) { const g = 1 - Math.pow(1 - cr, 3); crown.position.set(S.bx, S.by - YC * S.bs + 0.7 + g * 0.5, 1.6); crown.quaternion.copy(camera.quaternion); crown.scale.set(0.75 + g * 1.35, 0.25 + g * 1.35 - smooth((cr - 0.5) / 0.5) * 0.5, 1); crown.material.opacity = smooth(cr / 0.12) * (1 - smooth((cr - 0.55) / 0.45)); }
    // spray de gotas
    const bu = S.burst; spray.visible = bu > 0.002 && bu < 0.998;
    if (spray.visible) {
      const tt = bu * 1.25, fade = 1 - smooth((bu - 0.6) / 0.4);
      const oy = S.cap > 0.3 && Math.abs(S.tilt) < 0.2 ? S.by + NECK_Y * S.bs : S.by - 0.4, k = S.cap > 0.3 ? 0.5 : 1;
      for (let i = 0; i < NSP; i++) { const p = SP[i], sc = p.s * fade * k; setI(spray, i, S.bx + p.vx * tt * k, oy + (S.cap > 0.3 ? Math.abs(p.vy) : p.vy) * tt * k - 3.4 * tt * tt, p.vz * tt * k, sc, sc * (1 + Math.min(1.2, Math.abs(p.vy - 6.8 * tt) * 0.12)), sc); }
      spray.instanceMatrix.needsUpdate = true;
    }

    // copo
    const gv = S.gvis; glass.visible = gv > 0.002; gShadow.visible = glass.visible;
    const GX = -2.05, GY = -4.1;
    str.mesh.visible = false;
    if (glass.visible) {
      glass.position.set(GX - (1 - gv) * 7, GY, 0.2); gShadow.position.set(glass.position.x + 0.2, GY + 0.01, 0.2); gShadow.scale.set(4.4, 2.2, 1); gShadow.material.opacity = 0.75 * gv;
      const lv = 0.37 + S.glevel * (GH - 0.88); const rl = lerp(0.9, 1.19, clamp((lv - 0.36) / (GH - 0.36), 0, 1));
      gLiq.visible = surf.visible = foam.visible = S.glevel > 0.005;
      gLiqM.uniforms.uLevel.value = GY + lv; gLiqM.uniforms.uTime.value = t; gLiqM.uniforms.uFizz.value = 1;
      surf.position.y = lv; surf.scale.setScalar(rl - 0.005);
      const fz = Math.max(S.pour, 0.35);
      for (let i = 0; i < 150; i++) { const f = FO[i], r = (f.e ? 0.9 + 0.08 * f.r : f.r * 0.8) * rl; setI(foam, i, Math.cos(f.a) * r, lv + 0.01, Math.sin(f.a) * r, f.s * (f.e ? 1 : fz * (0.6 + 0.4 * Math.sin(t * 5 + i)))); }
      foam.instanceMatrix.needsUpdate = true;
      for (const o of gIce) { const rest = 0.74 + o.i * 0.1 + (o.p[1] + 1.45) * 0.35; const fl = Math.max(rest, lv + 0.02 + o.p[1] * 0.2); o.m.position.set(o.p[0], fl + Math.sin(t * 1.6 + o.i) * 0.025 * S.glevel, o.p[2]); o.m.rotation.set(o.i * 1.3 + Math.sin(t * 0.7 + o.i) * 0.06, o.i * 2.1 + S.glevel * 1.2, o.i * 0.7); }
      for (const e of extra) { if (e.t0 < 0) { e.m.visible = false; continue; } const a = t - e.t0; e.m.visible = true; const rest = Math.max(lv + 0.22, 2.1); const fall = Math.min(1, a / 0.55); const y = lerp(7.2, rest, fall * fall) + (a > 0.55 ? Math.sin((a - 0.55) * 9) * 0.22 * Math.exp(-(a - 0.55) * 3) : 0); e.m.position.set(e.x, y, e.z); e.m.rotation.set(a < 0.55 ? a * 7 : 3.85, e.x * 5, a < 0.55 ? a * 4 : 2.2); }
      let n = 0; for (let i = 0; i < 60; i++) { const b = BD[i], span = Math.max(0.05, lv - 0.42); const k = (t * b.sp * 0.55 + b.ph) % 1; const a = b.ph * 17, r = (0.2 + (i % 7) / 9) * rl * 0.95; setI(gbubs, n++, Math.cos(a) * r, 0.42 + k * span, Math.abs(Math.sin(a)) * r + 0.1, S.glevel > 0.04 ? 0.018 + (i % 5) * 0.008 : 0.0001); }
      gbubs.instanceMatrix.needsUpdate = true;

      if (S.pour > 0.01) {
        const sn = Math.sin(S.tilt), mx = bottle.position.x - sn * NECK_Y * S.bs + ct * 0.2 * S.bs, my = bottle.position.y + ct * NECK_Y * S.bs + sn * 0.2 * S.bs;
        const ex = glass.position.x + 0.25, ey = GY + lv, A = [mx, my, 0], C = [lerp(mx, ex, 0.85), my + 0.15, 0.1], B = [ex, ey, 0.2];
        str.mesh.visible = true; str.m.uniforms.uTime.value = t;
        const head = smooth(S.pour / 0.5), tail = 0;
        const pts = [];
        for (let j = 0; j < NRG; j++) { const u = lerp(tail, head, j / (NRG - 1)); const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; pts.push([a * A[0] + b * C[0] + d * B[0], a * A[1] + b * C[1] + d * B[1], a * A[2] + b * C[2] + d * B[2]]); }
        const thick = S.pour < 0.5 ? 1 : smooth(S.pour * 1.4);
        for (let j = 0; j < NRG; j++) {
          const p0 = pts[Math.max(0, j - 1)], p1 = pts[Math.min(NRG - 1, j + 1)];
          let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
          let n1x = -ty, n1y = tx, n1z = 0; const l1 = Math.hypot(n1x, n1y) || 1; n1x /= l1; n1y /= l1;
          const n2x = ty * n1z - tz * n1y, n2y = tz * n1x - tx * n1z, n2z = tx * n1y - ty * n1x;
          const u = j / (NRG - 1), rad = lerp(0.2, 0.13, u) * thick * S.bs * (1 + 0.14 * Math.sin(u * 28 - t * 19) * u);
          for (let i = 0; i < NR; i++) { const ph = i / NR * Math.PI * 2, cc = Math.cos(ph), ss = Math.sin(ph), k = (j * NR + i) * 3; const nx = n1x * cc + n2x * ss, ny = n1y * cc + n2y * ss, nz = n1z * cc + n2z * ss; str.pos[k] = pts[j][0] + nx * rad; str.pos[k + 1] = pts[j][1] + ny * rad; str.pos[k + 2] = pts[j][2] + nz * rad; str.nor[k] = nx; str.nor[k + 1] = ny; str.nor[k + 2] = nz; }
        }
        str.g.attributes.position.needsUpdate = true; str.g.attributes.normal.needsUpdate = true;
      }
    } else { gShadow.visible = false; if (exN) { exN = 0; extra.forEach(e => e.t0 = -1); } }

    renderer.render(scene, camera);
  }

  // compila tudo e envia texturas durante o splash (sem engasgos depois)
  function warm() {
    [labelT, ringT, crownT, canT, guaT, ...cravoT].forEach(t => renderer.initTexture(t));
    const keep = { ...S };
    Object.assign(S, { ice: 1, bub: 1, ing: 1, ring: 0.5, crown: 0.4, burst: 0.4, gvis: 1, glevel: 0.5, pour: 1, wet: 1, tilt: 1.8 });
    extra[0].t0 = 0; resize(); render(); extra[0].t0 = -1;
    Object.assign(S, keep); render();
  }
  const addIce = () => { if (exN >= extra.length) { exN = 0; extra.forEach(e => e.t0 = -1); } extra[exN++].t0 = S.t; };

  resize();
  return { S, render, resize, warm, addIce, dpr, renderer };
}
