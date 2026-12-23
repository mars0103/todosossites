// Decolagem cinematográfica: taxiamento, alinhamento, corrida, rotação, subida entre nuvens ao pôr do sol
// e chegada ao destino. Trajetória pré-calculada (determinística) e câmeras por planos.
import * as THREE from 'three';
import { makeEnv } from './plane.js';

const G = 4.12; // altura do centro da fuselagem com trem baixado
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export const T_TAKEOFF_END = 41, T_END = 52, T_ARR = 41;

export async function createFlight(renderer, plane, host) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.3, 80000);
  const api = { scene, camera, enabled: false, t: 0, playing: false, speed: 1, onEnd: null, onPhase: null };
  const sunDirSet = new THREE.Vector3(0.92, 0.13, -0.38).normalize();
  const sunDirDay = new THREE.Vector3(0.55, 0.62, -0.56).normalize();
  const sun = sunDirSet.clone();

  scene.fog = new THREE.FogExp2('#e79b72', 0.00019);
  const envSet = makeEnv(renderer, '#18306f', '#6b7fc2', '#ff9a58', '#5a5f7e');
  scene.environment = envSet; scene.environmentIntensity = 0.9;
  const dl = new THREE.DirectionalLight('#ffb27a', 3.4); dl.position.copy(sun).multiplyScalar(1000); scene.add(dl);
  const hemi = new THREE.HemisphereLight('#8c9bdc', '#4a3f4c', 1.1); scene.add(hemi);

  // ----- céu -----
  const skyU = { uSun: { value: sun }, uDay: { value: 0 } };
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform float uDay;
      void main(){ float h=vD.y; float s=max(dot(normalize(vD),normalize(uSun)),0.);
        vec3 zS=vec3(.05,.1,.32), mS=vec3(.26,.34,.72), hS=vec3(1.,.55,.28), bS=vec3(.9,.5,.4);
        vec3 zD=vec3(.1,.33,.85), mD=vec3(.42,.68,1.), hD=vec3(.86,.93,1.), bD=vec3(.75,.85,.98);
        vec3 z=mix(zS,zD,uDay), m=mix(mS,mD,uDay), hh=mix(hS,hD,uDay), b=mix(bS,bD,uDay);
        vec3 c= h>0. ? mix(hh,mix(m,z,smoothstep(.15,.75,h)),smoothstep(0.,.3,h)) : mix(hh,b,smoothstep(0.,-.2,h));
        c+=vec3(1.,.62,.3)*pow(s,6.)*mix(.55,.15,uDay)+vec3(1.,.8,.5)*pow(s,60.)*mix(.8,.3,uDay)+vec3(1.,.97,.9)*pow(s,2500.)*mix(5.,4.,uDay);
        gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>

        #include <colorspace_fragment> }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40000, 32, 20), skyM); scene.add(sky);

  // ----- chão -----
  const mkTex = (w, h, fn, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); fn(c, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (rep) t.repeat.set(...rep); return t; };
  let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grassT = mkTex(512, 512, (c, w, h) => { c.fillStyle = '#4f6a3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${40 + rnd() * 50},${70 + rnd() * 60},${30 + rnd() * 30},.35)`; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); } }, [300, 300]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1, color: '#c8b8a0' }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const asphT = mkTex(256, 256, (c, w, h) => { c.fillStyle = '#3a3d45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 40 + rnd() * 40; c.fillStyle = `rgba(${v},${v},${v + 4},.5)`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }, [60, 60]);
  const asph = new THREE.MeshStandardMaterial({ map: asphT, roughness: 0.82, color: '#9a9da8' });
  // pista (u ao longo do comprimento)
  const RL = 3400, RW = 60;
  const rwT = mkTex(2048, 1024, (c, w, h) => {
    c.fillStyle = '#3d4048'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40000; i++) { const v = 45 + rnd() * 35; c.fillStyle = `rgba(${v},${v},${v + 4},.55)`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    c.fillStyle = 'rgba(30,30,34,.35)'; c.fillRect(0, h * 0.42, w, h * 0.16); // faixa de borracha
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 10, w, 15); c.fillRect(0, h - 25, w, 15);
    c.fillRect(0, h / 2 - 7, w / 2, 15);
  }, [RL / 60, 1]);
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(RL, RW), new THREE.MeshStandardMaterial({ map: rwT, roughness: 0.78, color: '#bdbfc8' }));
  runway.rotation.x = -Math.PI / 2; runway.position.set(RL / 2, 0.04, 0); scene.add(runway);
  const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(RL + 100, 130), asph); shoulder.rotation.x = -Math.PI / 2; shoulder.position.set(RL / 2, 0.02, 0); asphT.repeat.set((RL + 100) / 30, 4); scene.add(shoulder);
  // cabeceira com faixas e número
  const rwyNum = { cv: document.createElement('canvas') };
  rwyNum.cv.width = 1024; rwyNum.cv.height = 1024;
  function drawThreshold(num) {
    const c = rwyNum.cv.getContext('2d'); c.clearRect(0, 0, 1024, 1024); c.fillStyle = '#e9e9e9';
    for (let i = 0; i < 12; i++) c.fillRect(70 + i * 76, 60, 44, 270);
    c.font = '700 330px Figtree, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, 512, 640);
    rwyNum.tex.needsUpdate = true;
  }
  rwyNum.tex = new THREE.CanvasTexture(rwyNum.cv); rwyNum.tex.anisotropy = 16; rwyNum.tex.colorSpace = THREE.SRGBColorSpace;
  const thr = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), new THREE.MeshBasicMaterial({ map: rwyNum.tex, transparent: true, opacity: 0.92, fog: true, depthWrite: false }));
  thr.rotation.set(-Math.PI / 2, 0, Math.PI / 2); thr.position.set(30, 0.09, 0); scene.add(thr);
  drawThreshold('27');
  api.setRunway = n => drawThreshold(n);

  // taxiway
  const taxiPts = [[-125, 100], [-98, 100], [-60, 93], [-24, 64], [8, 27], [34, 7], [64, 0]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const taxi = new THREE.CatmullRomCurve3(taxiPts, false, 'centripetal');
  const ribbon = (curve, w, y, mat, n = 80) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPointAt(t), tg = curve.getTangentAt(t); const nx = -tg.z, nz = tg.x; pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2); uv.push(0, t * 10, 1, t * 10); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, mat);
  };
  scene.add(ribbon(taxi, 26, 0.03, asph));
  scene.add(ribbon(taxi, 0.6, 0.06, new THREE.MeshBasicMaterial({ color: '#e2b72f' })));
  // pátio
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(520, 110), asph); apron.rotation.x = -Math.PI / 2; apron.position.set(-230, 0.03, 118); scene.add(apron);

  // terminal
  const winT = mkTex(1024, 128, (c, w, h) => { c.fillStyle = '#1a2a4a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { c.fillStyle = rnd() > 0.2 ? '#ffd9a0' : '#2a3d66'; c.fillRect(i * 16 + 2, 18, 12, 90); } }, [1, 1]);
  const term = new THREE.Group();
  const tb = new THREE.Mesh(new THREE.BoxGeometry(330, 22, 40), new THREE.MeshStandardMaterial({ color: '#d7dbe6', roughness: 0.5, metalness: 0.1 })); tb.position.set(-230, 11, 175); term.add(tb);
  const tg = new THREE.Mesh(new THREE.PlaneGeometry(330, 18), new THREE.MeshBasicMaterial({ map: winT, fog: true })); tg.position.set(-230, 11, 155.3); tg.rotation.y = Math.PI; term.add(tg);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(340, 3, 48), new THREE.MeshStandardMaterial({ color: '#0b2a70', roughness: 0.4 })); roof.position.set(-230, 23, 172); term.add(roof);
  for (let i = 0; i < 5; i++) { const jb = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 32), new THREE.MeshStandardMaterial({ color: '#cfd5e4', roughness: 0.5 })); jb.position.set(-340 + i * 70, 7, 140); term.add(jb); }
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 62, 16), new THREE.MeshStandardMaterial({ color: '#cdd2de', roughness: 0.6 })); tw.position.set(-20, 31, 190); term.add(tw);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(11, 7, 9, 16), new THREE.MeshBasicMaterial({ color: '#ffcf8a' })); cab.position.set(-20, 66, 190); term.add(cab);
  scene.add(term);
  // luzes de pátio
  const glowT = mkTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const lights = (pts, color, size, op = 1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowT, color, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op })); p.frustumCulled = false; scene.add(p); return p; };
  { const w = [], gr = [], rd = [], bl = [], mast = [];
    for (let x = 0; x <= RL; x += 60) { w.push(x, 0.5, RW / 2 + 1.5, x, 0.5, -RW / 2 - 1.5); }
    for (let x = 0; x <= RL; x += 30) w.push(x, 0.3, 0);
    for (let z = -26; z <= 26; z += 4) { gr.push(-1, 0.4, z); rd.push(RL + 1, 0.4, z); }
    for (let t = 0; t < 1; t += 0.03) { const p = taxi.getPointAt(t), tn = taxi.getTangentAt(t); bl.push(p.x - tn.z * 14, 0.5, p.z + tn.x * 14, p.x + tn.z * 14, 0.5, p.z - tn.x * 14); }
    for (let x = -380; x <= -80; x += 50) mast.push(x, 26, 120);
    lights(w, '#fff1d0', 3.2); lights(gr, '#35ff6f', 3.4); lights(rd, '#ff3030', 3.4); lights(bl, '#3a7bff', 3.4); lights(mast, '#ffd08a', 90, 0.8);
  }
  // montanhas distantes (volumes baixos azulados)
  { const mt = new THREE.MeshStandardMaterial({ color: '#6a6f92', roughness: 1, flatShading: true });
    for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 9000 + rnd() * 6000; const h = 500 + rnd() * 1400, w = 1600 + rnd() * 2400; const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6 + (rnd() * 3 | 0)), mt); m.position.set(Math.cos(a) * r + 1700, h / 2 - 20, Math.sin(a) * r); m.rotation.y = rnd() * 6; scene.add(m); } }
  // aviões estacionados (cópias da mesma malha)
  const parked = [];
  for (const [x, z] of [[-300, 124], [-215, 124]]) { const p = plane.group.clone(true); p.position.set(x, G, z); p.rotation.y = -Math.PI / 2; scene.add(p); parked.push(p); }

  // ----- nuvens -----
  const cloudU = { uTime: { value: 0 }, uTop: { value: 1 }, uDay: { value: 0 }, uSun: { value: sun } };
  const cMat = top => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { ...cloudU, uTopF: { value: top } },
    vertexShader: `varying vec2 vP; varying vec3 vW; void main(){ vP=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime,uTopF,uDay; varying vec2 vP; varying vec3 vW; uniform vec3 uSun;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.1; a*=.5; } return s; }
      void main(){ vec2 p=vW.xz*0.0016+vec2(uTime*0.01,0.)+uTopF*7.; float c=fbm(p); float a=smoothstep(.42,.7,c);
        float d=length(vW.xz-cameraPosition.xz); a*=smoothstep(20000.,6000.,d);
        vec3 lit=mix(vec3(1.,.78,.58),vec3(1.,.99,.97),uDay), sh=mix(vec3(.45,.4,.58),vec3(.7,.78,.92),uDay);
        vec3 col=mix(sh,lit,smoothstep(.45,.85,c)); col*=mix(.55,1.,uTopF);
        gl_FragColor=vec4(col,a*mix(.75,.95,uTopF));
#include <colorspace_fragment>
}`,
  });
  const cloudBase = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), cMat(0)); cloudBase.rotation.x = -Math.PI / 2;
  const cloudTop = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), cMat(1)); cloudTop.rotation.x = -Math.PI / 2;
  scene.add(cloudBase, cloudTop);
  // algumas "pelotas" em sprite
  const puffT = mkTex(256, 256, (c, w, h) => { for (let i = 0; i < 26; i++) { const x = 70 + rnd() * 116, y = 90 + rnd() * 80, r = 30 + rnd() * 50; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  const puffs = []; { const pm = new THREE.SpriteMaterial({ map: puffT, color: '#ffd5b0', transparent: true, depthWrite: false, fog: false, opacity: 0.8 }); for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(pm); s.scale.setScalar(260 + rnd() * 380); s.userData = { x: 900 + rnd() * 7000, z: -1800 + rnd() * 3600, dy: -30 + rnd() * 230 }; scene.add(s); puffs.push(s); } }

  // ----- trajetória -----
  const FPS = 60, N = Math.floor(T_END * FPS) + 2;
  const TR = { p: new Float32Array(N * 3), f: new Float32Array(N * 3), roll: new Float32Array(N), gear: new Float32Array(N), thr: new Float32Array(N), mode: new Uint8Array(N) };
  let cloudBaseY = 600, liftT = 18.4;
  (function simulate() {
    const dt = 1 / FPS; const A = 11, TAXI = 9, HOLD = 2, T0 = TAXI + HOLD; const x0 = 64;
    let x = x0, y = G, z = 0, v = 0, psi = 0, gam = 0, airborne = false;
    const rotStart = T0 + Math.sqrt(2 * 74 / A);
    const f = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const t = i * dt;
      let thr = 0, roll = 0, gear = 0, mode = 0;
      if (t < TAXI) { const u = ss(0, 1, t / TAXI); const p = taxi.getPointAt(u), tg = taxi.getTangentAt(u); x = p.x; z = p.z; y = G; f.copy(tg); f.y = 0; f.normalize(); thr = 0.15 + 0.1 * Math.sin(u * Math.PI); roll = 0; }
      else if (t < T0) { x = x0; z = 0; y = G; f.set(1, 0, 0); thr = 0.15 + 0.85 * ss(0, 1.6, t - TAXI) * 0.6; }
      else if (t < T_TAKEOFF_END) {
        const tau = t - T0; thr = 1;
        if (!airborne) {
          v = A * tau; x = x0 + 0.5 * A * tau * tau; y = G; z = 0;
          const th = t > rotStart ? 12 * Math.PI / 180 * ss(0, 1.8, t - rotStart) : 0;
          if (th > 4.2 * Math.PI / 180) { airborne = true; liftT = t; gam = 0; }
          f.set(Math.cos(th), Math.sin(th), 0);
        } else {
          const ta = t - liftT;
          v = lerp(76, 112, Math.min(1, ta / 22));
          const gt = 16 * Math.PI / 180 * ss(0, 3.5, ta); gam += (gt - gam) * 0.2;
          psi = 0.62 * ss(5, 17, ta); const dps = 0.62 * (ss(5, 17, ta + 0.02) - ss(5, 17, ta - 0.02)) / 0.04;
          y += v * Math.sin(gam) * dt; x += v * Math.cos(gam) * Math.cos(psi) * dt; z += v * Math.cos(gam) * Math.sin(psi) * dt;
          const th = Math.max(gam + 3.2 * Math.PI / 180, 4.2 * Math.PI / 180);
          f.set(Math.cos(th) * Math.cos(psi), Math.sin(th), Math.cos(th) * Math.sin(psi));
          roll = Math.atan(v * dps / 9.81) * 1.2;
          gear = ss(2.2, 4.2, ta);
        }
      } else {
        // chegada (planejamento separado)
        const u = (t - T_ARR) / (T_END - T_ARR);
        mode = 1; thr = 0.3; gear = 0;
        const tt = t - T_ARR; // 11 s: aproximação, toque aos ~6.6 s, desacelera
        const xt = 250; // toque
        let px; if (tt < 6.6) px = xt - (6.6 - tt) * 66; else px = xt + 66 * (tt - 6.6) - 0.5 * 9 * (tt - 6.6) ** 2;
        const hy = tt < 6.6 ? G + Math.pow((6.6 - tt) / 6.6, 1.3) * 34 : G;
        x = px; y = hy; z = 0; const dyd = tt < 6.6 ? -(hy - G) / Math.max(0.3, (6.6 - tt)) * 0.8 : 0;
        const pitch = tt < 6.6 ? (3 + 2 * (1 - tt / 6.6)) * Math.PI / 180 : lerp(3, -0.4, ss(6.6, 8, tt)) * Math.PI / 180;
        f.set(Math.cos(pitch), Math.sin(pitch), 0);
      }
      TR.p[i * 3] = x; TR.p[i * 3 + 1] = y; TR.p[i * 3 + 2] = z; TR.f[i * 3] = f.x; TR.f[i * 3 + 1] = f.y; TR.f[i * 3 + 2] = f.z;
      TR.roll[i] = roll; TR.gear[i] = gear; TR.thr[i] = thr; TR.mode[i] = mode;
    }
  })();
  const pAt = t => { const i = Math.min(N - 1, Math.floor(t * FPS)); return new THREE.Vector3(TR.p[i * 3], TR.p[i * 3 + 1], TR.p[i * 3 + 2]); };
  const altAt = t => TR.p[Math.min(N - 1, Math.floor(t * FPS)) * 3 + 1];
  cloudBaseY = altAt(35.2) - 25; cloudBase.position.y = cloudBaseY; cloudTop.position.y = cloudBaseY + 170;
  puffs.forEach(s => s.position.set(s.userData.x, cloudBaseY + 60 + s.userData.dy, s.userData.z));

  // ----- pose do avião -----
  const P = new THREE.Vector3(), F = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  const grp = plane.group, parts = plane.parts;
  scene.add(grp);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d'); const g = c.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })(), transparent: true, depthWrite: false, fog: true }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  function poseAt(t) {
    const i = Math.min(N - 2, Math.max(0, Math.floor(t * FPS))), fr = t * FPS - i;
    P.set(lerp(TR.p[i * 3], TR.p[i * 3 + 3], fr), lerp(TR.p[i * 3 + 1], TR.p[i * 3 + 4], fr), lerp(TR.p[i * 3 + 2], TR.p[i * 3 + 5], fr));
    F.set(lerp(TR.f[i * 3], TR.f[i * 3 + 3], fr), lerp(TR.f[i * 3 + 1], TR.f[i * 3 + 4], fr), lerp(TR.f[i * 3 + 2], TR.f[i * 3 + 5], fr)).normalize();
    X.copy(F); Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X);
    const r = lerp(TR.roll[i], TR.roll[i + 1], fr);
    const zr = Z.clone().multiplyScalar(Math.cos(r)).addScaledVector(Y, -Math.sin(r)), yr = Y.clone().multiplyScalar(Math.cos(r)).addScaledVector(Z, Math.sin(r));
    Y.copy(yr); Z.copy(zr);
    return { gear: lerp(TR.gear[i], TR.gear[i + 1], fr), thr: TR.thr[i], mode: TR.mode[i] };
  }
  const rel = (v, out = new THREE.Vector3()) => out.copy(P).addScaledVector(X, v[0]).addScaledVector(Y, v[1]).addScaledVector(Z, v[2]);

  let staticCam = {}; let lastShot = -1;
  const shots = [
    [0, 4.4, (t, lt) => { camera.fov = 26; camera.position.set(-78, 1.7, 40); camera.lookAt(rel([5, 2, 0])); }],
    [4.4, 9, (t, lt) => { camera.fov = 32; camera.position.set(118 + lt * 2.5, 1.2, -24); camera.lookAt(rel([2, 1.8, 0])); }],
    [9, 11.3, (t, lt) => { camera.fov = 28; camera.position.copy(rel([9.5 - lt * 0.6, -1.2, 16.5 - lt * 0.5])); camera.lookAt(rel([4.3, -1.6, 5.8])); }],
    [11.3, 15.4, (t, lt) => { camera.fov = 36; camera.position.set(P.x + 14 + lt * 6, 2.0, P.z + 17); camera.position.y += Math.sin(t * 40) * 0.015; camera.lookAt(rel([1, 1.6, 0])); }],
    [15.4, 20.8, (t, lt) => { camera.fov = 30; if (!staticCam.a) staticCam.a = pAt(15.4).add(new THREE.Vector3(290, 3 - G, 30)); camera.position.copy(staticCam.a); camera.lookAt(rel([0, 1.2, 0])); }],
    [20.8, 27, (t, lt) => { camera.fov = 38; const a = lt * 0.12; camera.position.copy(rel([-36 + lt, 7 - lt * 0.5, 20 + lt * 2.2])); camera.lookAt(rel([7, 0, 0])); }],
    [27, 33, (t, lt) => { camera.fov = 30; if (!staticCam.b) staticCam.b = pAt(27).add(new THREE.Vector3(250, -40, 55)); camera.position.copy(staticCam.b); camera.lookAt(rel([0, 0, 0])); }],
    [33, T_TAKEOFF_END, (t, lt) => { camera.fov = 34 + lt * 0.4; camera.position.copy(rel([-60 + lt * 2, 16 - lt * 0.6, -30 + lt * 4])); camera.lookAt(rel([30, 2, 0])); }],
    [T_ARR, T_ARR + 7.2, (t, lt) => { camera.fov = 30; camera.position.set(110, 2.1, 38); camera.lookAt(rel([0, 2 + Math.max(0, 8 - lt * 2), 0])); }],
    [T_ARR + 7.2, T_END + 1, (t, lt) => { camera.fov = 34; camera.position.set(150 + lt * 5, 2.4, 34); camera.lookAt(rel([0, 2, 0])); }],
  ];
  let fanAng = 0;
  let curMode = 0;
  function setMode(m) {
    if (m === curMode) return; curMode = m;
    const d = m === 1 ? 1 : 0;
    skyU.uDay.value = d; cloudU.uDay.value = d; skyU.uSun.value = d ? sunDirDay : sunDirSet; sun.copy(d ? sunDirDay : sunDirSet);
    dl.color.set(d ? '#fff3dc' : '#ffb27a'); dl.intensity = d ? 3.6 : 3.4; dl.position.copy(sun).multiplyScalar(1000);
    hemi.color.set(d ? '#9cc4ff' : '#8c9bdc'); hemi.groundColor.set(d ? '#5a6a4a' : '#4a3f4c'); hemi.intensity = d ? 1.35 : 1.1;
    scene.fog.color.set(d ? '#cfe2fb' : '#e79b72'); scene.fog.density = d ? 0.00012 : 0.00019;
    ground.material.color.set(d ? '#b8c8a0' : '#c8b8a0');
    cloudBase.visible = cloudTop.visible = !d; puffs.forEach(s => s.visible = !d);
    api.onPhase && api.onPhase(m === 1 ? 'arrival' : 'takeoff');
  }
  api.duration = T_END;
  api.seek = (t) => { api.t = t; render(0, t); };
  let phaseCb = 0;
  function render(dt, time) {
    const t = api.t; const ps = poseAt(Math.min(t, T_END));
    setMode(ps.mode);
    grp.position.copy(P); M.makeBasis(X, Y, Z); grp.quaternion.setFromRotationMatrix(M);
    // trem de pouso
    const u = ps.gear;
    if (parts.gearNose) { parts.gearNose.rotation.z = u * 1.2; parts.gearNose.scale.setScalar(Math.max(0.001, 1 - ss(0.6, 1, u))); parts.gearNose.visible = u < 0.98; }
    (parts.gearMain || []).forEach((g, i) => { g.scale.setScalar(Math.max(0.001, 1 - ss(0.5, 1, u))); g.rotation.x = (i ? -1 : 1) * -u * 1.3; g.visible = u < 0.98; });
    fanAng += dt * (8 + ps.thr * 90); parts.fans.forEach(f => f.rotation.x = fanAng);
    const blink = Math.sin(time * 9) > 0.92; parts.strobes.forEach(s => s.visible = blink || Math.sin(time * 3) > 0.9);
    // sombra
    const h = Math.max(0, P.y - G);
    shadow.position.set(P.x, 0.12, P.z); shadow.scale.set(40, 40, 1); shadow.material.opacity = 0.55 * Math.max(0, 1 - h / 120) * (t < T_TAKEOFF_END + 1 || ps.mode === 1 ? 1 : 0); shadow.rotation.z = Math.atan2(F.z, F.x);
    // câmera
    for (const [a, b, fn] of shots) if (t >= a && t < b) { if (lastShot !== a) { lastShot = a; staticCam = {}; } fn(t, t - a); break; }
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    cloudU.uTime.value = time;
    // nuvens somem quando a câmera está entre as camadas? (mantém)
    if (camera.position.y < 0.5) camera.position.y = 0.5;
  }
  api.update = (dt, time) => {
    if (api.playing) { api.t += dt * api.speed; if (api.t >= T_END) { api.t = T_END; api.playing = false; api.onEnd && api.onEnd(); } }
    render(dt, time);
  };
  api.play = () => { api.t = 0; lastShot = -1; api.playing = true; curMode = -1; };
  api.resize = (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); };
  api.parked = parked; api.cloudBaseY = () => cloudBaseY;
  render(0, 0);
  return api;
}
