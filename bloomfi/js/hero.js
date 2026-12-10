import * as THREE from 'three';
import { makeRenderer, makeEnv, loopWhenVisible, flowerShape, mergeParts, isMobile, reduced, clamp, lerp } from './common.js';

// altura da colina (determinística, usada por chão, flores e moedas)
export function hillH(x, z) {
  return 1.1
    + 0.75 * Math.sin(x * 0.42 + 0.6) * Math.cos(z * 0.5 + 0.3)
    + 0.38 * Math.sin(x * 1.05 - z * 0.7)
    + 0.14 * Math.sin(x * 2.3 + z * 1.9)
    - 0.06 * z
    + 0.0045 * x * x;
}

const FLOWER_VS = /* glsl */`
attribute float aH; attribute float aPart;
uniform float uTime; uniform float uWind;
varying vec3 vCol; varying float vH; varying float vPart; varying vec3 vN; varying float vDepth; varying vec3 vV;
void main(){
  vec4 wp = instanceMatrix * vec4(position,1.0);
  float amt = aH*aH;
  float w = sin(uTime*1.25 + wp.x*0.5 + wp.z*0.33) + 0.5*sin(uTime*2.6 + wp.x*1.2 - wp.z*0.8);
  wp.x += w*0.075*amt*uWind;
  wp.z += cos(uTime*1.05 + wp.x*0.4)*0.045*amt*uWind;
  vec4 mv = viewMatrix * wp;
  vDepth = -mv.z;
  vV = normalize(-mv.xyz);
  vN = normalize(mat3(viewMatrix) * mat3(instanceMatrix) * normal);
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #else
    vCol = vec3(0.5);
  #endif
  vH = aH; vPart = aPart;
  gl_Position = projectionMatrix * mv;
}`;
const FLOWER_FS = /* glsl */`
uniform vec3 uFog; uniform float uNear; uniform float uFar; uniform vec3 uLight;
varying vec3 vCol; varying float vH; varying float vPart; varying vec3 vN; varying float vDepth; varying vec3 vV;
void main(){
  vec3 n = normalize(vN);
  float ndl = max(dot(n, normalize(uLight)), 0.0);
  float ao = mix(0.28, 1.0, smoothstep(0.0, 0.9, vH));
  vec3 base = vPart > 0.5 ? vCol : vCol * 0.7;
  vec3 col = base * (0.42 + 0.85*ndl) * ao;
  float fr = pow(1.0 - max(dot(n, vV), 0.0), 2.5);
  col += vec3(0.78,0.72,1.0) * fr * 0.28 * vPart;
  col += vCol * 0.12 * vPart;
  float f = smoothstep(uNear, uFar, vDepth);
  col = mix(col, uFog, f);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function initHero(canvas, host) {
  const renderer = makeRenderer(canvas, { exposure: 1.05 });
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  const fogCol = new THREE.Color('#c3c0ec');
  scene.fog = new THREE.Fog(fogCol, 14, 36);

  // céu em gradiente
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#7d8dd1') }, mid: { value: new THREE.Color('#b2b4e8') }, hor: { value: new THREE.Color('#d9d3f4') } },
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0); vec3 c=mix(hor,mid,smoothstep(0.0,0.22,h)); c=mix(c,top,smoothstep(0.2,0.75,h)); gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}',
  }));
  scene.add(sky);

  // chão
  const gGeo = new THREE.PlaneGeometry(64, 44, isMobile ? 90 : 150, isMobile ? 60 : 100);
  gGeo.rotateX(-Math.PI / 2);
  const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, hillH(gp.getX(i), gp.getZ(i) - 6) - 0.05);
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ color: '#3d3185', roughness: 1, metalness: 0 }));
  ground.position.z = -6;
  scene.add(ground);

  scene.add(new THREE.HemisphereLight('#dcd6ff', '#2b2360', 1.1));
  const sun = new THREE.DirectionalLight('#fff1e6', 2.2);
  sun.position.set(-5, 8, 6); scene.add(sun);
  const rim = new THREE.DirectionalLight('#9e8cff', 1.2);
  rim.position.set(6, 3, -6); scene.add(rim);

  // flores
  const uniforms = {
    uTime: { value: 0 }, uWind: { value: reduced ? 0.25 : 1 },
    uFog: { value: fogCol }, uNear: { value: 13 }, uFar: { value: 36 }, uLight: { value: new THREE.Vector3(-0.5, 0.8, 0.6) },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: FLOWER_VS, fragmentShader: FLOWER_FS, uniforms, side: THREE.DoubleSide });

  const stem = new THREE.CylinderGeometry(0.008, 0.02, 1, 4, 3, true); stem.translate(0, 0.5, 0);
  const bl = (r, x, y, z, sy = 0.85) => { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, sy, 1); g.translate(x, y, z); return g; };
  const flowerGeo = mergeParts([
    { geo: stem, part: 0 },
    { geo: bl(0.075, 0, 1.0, 0), part: 1 },
    { geo: bl(0.065, 0.05, 0.9, 0.03), part: 1 },
    { geo: bl(0.065, -0.05, 0.82, -0.03), part: 1 },
    { geo: bl(0.06, 0.03, 0.72, -0.05), part: 1 },
    { geo: bl(0.055, -0.04, 0.62, 0.04), part: 1 },
  ]);
  const blade = (lean, h) => { const g = new THREE.CylinderGeometry(0.004, 0.022, h, 3, 2, true); g.translate(0, h / 2, 0); g.rotateZ(lean); return g; };
  const grassGeo = mergeParts([
    { geo: blade(0.25, 1.0), part: 0 }, { geo: blade(-0.35, 0.85), part: 0 }, { geo: blade(0.05, 1.1), part: 0 },
  ]);

  const NF = isMobile ? 2600 : 6500, NG = isMobile ? 700 : 1800;
  const flowers = new THREE.InstancedMesh(flowerGeo, mat, NF);
  const grass = new THREE.InstancedMesh(grassGeo, mat, NG);
  flowers.frustumCulled = grass.frustumCulled = false;
  const pal = ['#5a3fc0', '#6e53d6', '#8a70e6', '#4b3aa6', '#a791f0', '#c9bcf8', '#7b5fe0'].map(c => new THREE.Color(c));
  const gold = ['#c9a86a', '#b89452', '#d9c08a', '#a8864a'].map(c => new THREE.Color(c));
  const d = new THREE.Object3D();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const place = (mesh, n, colors, sMin, sMax) => {
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * 40;
      const z = -11 + Math.pow(rnd(), 0.9) * 16;
      const y = hillH(x, z);
      const s = lerp(sMin, sMax, rnd());
      d.position.set(x, y - 0.04, z);
      d.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6.28, (rnd() - 0.5) * 0.35);
      d.scale.setScalar(s); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, colors[(rnd() * colors.length) | 0]);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(flowers, NF, pal, 0.5, 1.0);
  place(grass, NG, gold, 0.6, 1.3);
  scene.add(flowers, grass);

  // moedas
  function makeCoin() {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: '#b3b7f7', metalness: 0.75, roughness: 0.32, envMapIntensity: 2.6, emissive: '#3a3a9a', emissiveIntensity: 0.55 });
    const prof = [[0, 0.1], [1.18, 0.1], [1.25, 0.145], [1.5, 0.145], [1.56, 0.09], [1.56, -0.09], [1.5, -0.145], [1.25, -0.145], [1.18, -0.1], [0, -0.1]]
      .map(p => new THREE.Vector2(p[0], p[1]));
    const lathe = new THREE.LatheGeometry(prof, 96);
    lathe.rotateX(Math.PI / 2);
    steel.side = THREE.DoubleSide;
    g.add(new THREE.Mesh(lathe, steel));
    const rimG = new THREE.CylinderGeometry(1.575, 1.575, 0.16, 120, 1, true);
    rimG.rotateX(Math.PI / 2);
    const rp = rimG.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const a = Math.atan2(rp.getY(i), rp.getX(i));
      const k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 120 + 0.5);
      const m = (k % 2) ? 1.0 : 0.975;
      rp.setX(i, rp.getX(i) * m); rp.setY(i, rp.getY(i) * m);
    }
    rimG.computeVertexNormals();
    g.add(new THREE.Mesh(rimG, new THREE.MeshStandardMaterial({ color: '#8d92e4', metalness: 1, roughness: 0.35, flatShading: true, envMapIntensity: 2.0 })));
    const fl = new THREE.ExtrudeGeometry(flowerShape(7, 0.82, 0.3, 120), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 40 });
    const fm = new THREE.MeshStandardMaterial({ color: '#dedcff', metalness: 0.6, roughness: 0.3, envMapIntensity: 2.0, emissive: '#6a62c8', emissiveIntensity: 0.4 });
    const f1 = new THREE.Mesh(fl, fm); f1.position.z = 0.135; g.add(f1);
    const f2 = new THREE.Mesh(fl, fm); f2.position.z = -0.135; f2.rotation.y = Math.PI; g.add(f2);
    return g;
  }
  const coins = [];
  const defs = [[-4.7, -2.2, 1.0, 0.55, 0.0, 0.1], [4.9, -3.6, 1.12, -0.62, 0.0, -0.14]];
  for (const [x, z, s, ry, rx, rz] of defs) {
    const holder = new THREE.Group();
    const c = makeCoin(); holder.add(c);
    holder.scale.setScalar(s * 1.05);
    holder.position.set(x, hillH(x, z) + 1.05, z);
    holder.rotation.set(rx, ry, rz);
    holder.userData = { baseX: x, baseS: s * 1.05, baseY: holder.position.y, ry, vel: 0, phase: Math.random() * 6 };
    scene.add(holder); coins.push(holder);
  }

  // pólen
  const NP = isMobile ? 90 : 260;
  const pg = new THREE.BufferGeometry();
  const pp = new Float32Array(NP * 3), ps = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (rnd() - 0.5) * 24; pp[i * 3 + 1] = rnd() * 7; pp[i * 3 + 2] = -6 + rnd() * 14; ps[i] = 0.4 + rnd(); }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(ps, 1));
  const pollen = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aS; uniform float uTime; uniform float uPx; varying float vA;
      void main(){ vec3 p=position; p.y=mod(p.y+uTime*0.25*aS,7.0)+0.6; p.x+=sin(uTime*0.5*aS+p.z)*0.6; p.z+=cos(uTime*0.4*aS+p.x)*0.4;
        vec4 mv=modelViewMatrix*vec4(p,1.0); gl_PointSize=aS*7.0*uPx*(14.0/-mv.z); vA=smoothstep(0.0,1.0,aS)*(0.35+0.65*sin(uTime*aS*2.0+p.x)*0.5+0.5)*0.9; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,d)*vA; gl_FragColor=vec4(vec3(0.9,0.85,1.0),a); }`,
  }));
  scene.add(pollen);

  // interação
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }, { passive: true });
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let drag = null, lastX = 0, lastY = 0;
  const hit = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const c of coins) if (ray.intersectObject(c, true).length) return c;
    return null;
  };
  canvas.addEventListener('pointerdown', e => {
    const c = hit(e); if (!c) return;
    drag = c; lastX = e.clientX; lastY = e.clientY; c.userData.vel = 0;
    canvas.setPointerCapture(e.pointerId); canvas.dataset.drag = '1';
  });
  canvas.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - lastX; lastX = e.clientX; lastY = e.clientY;
      drag.rotation.y += dx * 0.012; drag.userData.vel = dx * 0.012;
    } else { canvas.style.cursor = hit(e) ? 'grab' : ''; }
  });
  const up = () => { drag = null; delete canvas.dataset.drag; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 52 : 36;
    const nr = w / h < 0.9;
    for (const c of coins) { c.position.x = c.userData.baseX * (nr ? 0.42 : 1); c.scale.setScalar(c.userData.baseS * (nr ? 0.8 : 1)); }
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let T = 0;
  const target = new THREE.Vector3();
  const intro = { v: 0 }; // 0..1 animação de entrada (controlada de fora)
  const api = { intro, canvas, renderer, scene, camera, coins };
  api.render = () => renderer.render(scene, camera);

  loopWhenVisible(host, (dt, t) => {
    T += dt * (reduced ? 0.3 : 1);
    uniforms.uTime.value = T; pollen.material.uniforms.uTime.value = T;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const sc = clamp(-host.getBoundingClientRect().top / host.clientHeight, 0, 1.2); // scroll
    const k = 1 - intro.v;
    const narrow = camera.aspect < 0.9;
    camera.position.set(mouse.x * 1.1, (narrow ? 3.4 : 2.3) + -mouse.y * 0.35 + sc * 0.8 + k * 1.5, (narrow ? 13.5 : 10.2) + k * 2.5 - sc * 1.0);
    target.set(mouse.x * 0.25, (narrow ? 2.4 : 2.9) + sc * 0.5 + k * 0.4, 0);
    camera.lookAt(target);
    for (const c of coins) {
      const u = c.userData;
      if (!drag || drag !== c) {
        u.vel *= 0.95;
        c.rotation.y += u.vel;
        let diff = u.ry - c.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        c.rotation.y += diff * 0.012;
      }
      c.position.y = u.baseY + Math.sin(T * 0.8 + u.phase) * 0.05 + (1 - intro.v) * -0.9;
    }
    renderer.render(scene, camera);
  });
  return api;
}
