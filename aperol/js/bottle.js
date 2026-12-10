// Garrafa Aperol procedural: forma real (perfil do modelo SketchUp) + foto do produto recortada como textura.
import * as THREE from 'three';
import { PROFILE } from './profile.js';

export const S = 3 / 14.75;       // polegadas -> unidades (garrafa com 3 de altura)
const ZC = 7.375;
const Y = z => (z - ZC) * S;
const B = PROFILE.body;
function rAt(z) {
  if (z <= B[0][0]) return B[0][1];
  for (let i = 1; i < B.length; i++) {
    if (z <= B[i][0]) { const a = B[i - 1], b = B[i]; const t = (z - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; }
  }
  return B[B.length - 1][1];
}
function section(z0, z1, scale = 1, pre = [], step = 0.1) {
  const pts = pre.map(([r, z]) => new THREE.Vector2(r * S * scale, Y(z)));
  pts.push(new THREE.Vector2(rAt(z0) * S * scale, Y(z0)));
  for (const [z, r] of B) if (z > z0 + 1e-3 && z < z1 - 1e-3) pts.push(new THREE.Vector2(r * S * scale, Y(z)));
  pts.push(new THREE.Vector2(rAt(z1) * S * scale, Y(z1)));
  return pts;
}

// ---------- texturas de rotulo (recortes da foto) ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function unwrap(img, srcCx, R, thetaMax, sy0, sy1, outW, outH, ctx, dx = 0, dy = 0) {
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const dth = (2 * thetaMax) / outW;
  for (let i = 0; i < outW; i++) {
    const th = -thetaMax + (i + 0.5) * dth;
    const sx = srcCx + R * Math.sin(th);
    const sw = Math.max(0.7, R * Math.cos(th) * dth * 1.0);
    ctx.drawImage(img, sx - sw / 2, sy0, sw, sy1 - sy0, dx + i, dy, 1.02, outH);
  }
}
function tex(c, aniso = 8) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export function buildLabelCanvases(img) {
  const rad = d => d * Math.PI / 180;
  // faixa azul APEROL: desentorta a inclinacao (~7.5 graus) e desembrulha o cilindro
  const tmp = canvas(img.width, img.height); const tc = tmp.getContext('2d');
  tc.translate(465, 745); tc.rotate(rad(7.2)); tc.translate(-465, -745); tc.drawImage(img, 0, 0);
  const band = canvas(1536, 512); const bc = band.getContext('2d');
  unwrap(tmp, 465, 160, rad(78), 668, 822, 1536, 512, bc);
  // painel verde "Aperitivo" + BARBIERI
  const panel = canvas(768, 1088); const pc = panel.getContext('2d');
  unwrap(img, 476, 160, rad(40.5), 818, 1152, 768, 1088, pc);
  // rotulo do gargalo (anel completo; frente = foto, verso = tipografia gerada)
  const neck = canvas(2048, 480); const nc = neck.getContext('2d');
  const g = nc.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#0f1a42'); g.addColorStop(0.5, '#1a2a63'); g.addColorStop(1, '#0f1a42');
  nc.fillStyle = g; nc.fillRect(0, 0, 2048, 480);
  nc.fillStyle = '#d9b24a'; nc.fillRect(0, 22, 2048, 5); nc.fillRect(0, 453, 2048, 5);
  nc.fillStyle = '#2d9a4b'; nc.fillRect(0, 0, 2048, 14); nc.fillRect(0, 466, 2048, 14);
  nc.save(); nc.fillStyle = '#ffd21f'; nc.textAlign = 'center'; nc.textBaseline = 'middle';
  for (const cx of [0, 2048]) { nc.save(); nc.translate(cx, 240); nc.scale(-1, 1); nc.font = '600 190px "Space Grotesk", sans-serif'; nc.fillText('APEROL', 0, -20); nc.font = '500 62px "Space Grotesk", sans-serif'; nc.fillStyle = '#e9d9a0'; nc.fillText('DAL 1919', 0, 120); nc.restore(); }
  nc.restore();
  const tmax = rad(88);
  const nw = Math.round(2048 * (2 * tmax) / (2 * Math.PI));
  const nsrc = canvas(nw, 480); unwrap(img, 453, 69, tmax, 94, 186, nw, 480, nsrc.getContext('2d'));
  nc.drawImage(nsrc, 1024 - nw / 2, 0);
  // contra-rotulo
  const back = canvas(1024, 768); const kc = back.getContext('2d');
  kc.fillStyle = '#f6efdc'; kc.fillRect(0, 0, 1024, 768);
  kc.strokeStyle = '#14204A'; kc.lineWidth = 8; kc.strokeRect(24, 24, 976, 720);
  kc.strokeStyle = '#2d9a4b'; kc.lineWidth = 3; kc.strokeRect(40, 40, 944, 688);
  kc.translate(1024, 0); kc.scale(-1, 1);
  kc.fillStyle = '#14204A'; kc.textAlign = 'center';
  kc.font = '600 100px "Space Grotesk", sans-serif'; kc.fillText('Aperol', 512, 170);
  kc.font = '500 50px "Space Grotesk", sans-serif'; kc.fillText('Aperitivo · poco alcolico', 512, 238);
  kc.fillStyle = '#e8501d'; kc.fillRect(412, 268, 200, 5);
  kc.fillStyle = '#14204A'; kc.font = '500 46px "Space Grotesk", sans-serif';
  kc.fillText('11% vol.  ·  700 ml', 512, 350);
  kc.fillText('Barbieri · Pádua · Itália', 512, 412);
  kc.font = '500 46px "Space Grotesk", sans-serif'; kc.fillStyle = '#9a6b1c'; kc.fillText('Ricetta originale del 1919', 512, 500);
  kc.fillStyle = '#14204A'; kc.font = '400 34px "Space Grotesk", sans-serif';
  kc.fillText('Beba com moderação.', 512, 590); kc.fillText('Proibido para menores de 18 anos.', 512, 640);
  for (let i = 0; i < 46; i++) { kc.fillStyle = '#14204A'; kc.fillRect(250 + i * 11 + (i % 3), 676, 4 + (i % 4), 36); }
  return { band, panel, neck, back };
}
function capTopTexture() {
  const c = canvas(256, 256); const x = c.getContext('2d');
  x.fillStyle = '#14204A'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#2d9a4b'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  x.fillStyle = '#ffd21f'; x.font = '700 62px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ap', 128, 120);
  x.fillStyle = '#e9d9a0'; x.font = '500 20px "Space Grotesk"'; x.fillText('1919', 128, 172);
  return tex(c);
}
function knurlBump() {
  const c = canvas(512, 8); const x = c.getContext('2d');
  for (let i = 0; i < 512; i++) { const v = 128 + 127 * Math.cos(i / 512 * Math.PI * 2 * 48); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}


function makeCondensation() {
  const N = 512, c = canvas(N, N), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighten';
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const drop = (px, py, rad) => {
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const cx = px + ox, cy = py + oy; if (cx + rad < 0 || cx - rad > N || cy + rad < 0 || cy - rad > N) continue;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, 'rgba(200,200,200,1)'); g.addColorStop(0.65, 'rgba(120,120,120,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill();
    }
  };
  for (let i = 0; i < 900; i++) drop(r() * N, r() * N, 1.6 + r() * r() * 4.5);
  for (let i = 0; i < 90; i++) drop(r() * N, r() * N, 5 + r() * 6);
  for (let i = 0; i < 14; i++) drop(r() * N, r() * N, 11 + r() * 7);
  const id = x.getImageData(0, 0, N, N), d = id.data, h = new Float32Array(N * N); for (let i = 0; i < N * N; i++) h[i] = d[i * 4] / 255;
  const out = x.createImageData(N, N), o = out.data;
  for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
    const dx = h[yy * N + ((xx + 1) % N)] - h[yy * N + ((xx - 1 + N) % N)], dy = h[((yy + 1) % N) * N + xx] - h[((yy - 1 + N) % N) * N + xx];
    let nx = -dx * 5, ny = dy * 5, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const k = (yy * N + xx) * 4;
    o[k] = (nx * 0.5 + 0.5) * 255; o[k + 1] = (ny * 0.5 + 0.5) * 255; o[k + 2] = (nz * 0.5 + 0.5) * 255; o[k + 3] = 255;
  }
  const nc = canvas(N, N); nc.getContext('2d').putImageData(out, 0, 0);
  const normal = new THREE.CanvasTexture(nc); normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.repeat.set(5, 3); normal.anisotropy = 8;
  const rc = canvas(4, 256), rx = rc.getContext('2d');
  for (let yy = 0; yy < 256; yy++) { const v = 1 - yy / 255; const t = Math.min(1, v / 0.5); const s = t * t * (3 - 2 * t); const rough = 0.04 + 0.2 * (1 - s); const g = Math.round(rough * 255); rx.fillStyle = `rgb(${g},${g},${g})`; rx.fillRect(0, yy, 4, 1); }
  const rough = new THREE.CanvasTexture(rc);
  return { normal, rough };
}
export function drawLogo(img, el) {
  const tmp = canvas(img.width, img.height), tc = tmp.getContext('2d'); tc.translate(465, 745); tc.rotate(7.2 * Math.PI / 180); tc.translate(-465, -745); tc.drawImage(img, 0, 0);
  el.getContext('2d').drawImage(tmp, 305, 668, 320, 154, 0, 0, el.width, el.height);
}

export const PART_INFO = [
  { id: 'cap', n: '01', name: 'Tampa', text: 'Alumínio azul-marinho, serrilhada, com selo verde.' },
  { id: 'neckLabel', n: '02', name: 'Rótulo do gargalo', text: 'APEROL · dal 1919.' },
  { id: 'neckGlass', n: '03', name: 'Gargalo', text: 'Vidro transparente que revela a cor.' },
  { id: 'liquid', n: '04', name: 'Líquido', text: 'Laranja amarga, ruibarbo, genciana e cinchona.' },
  { id: 'label', n: '05', name: 'Rótulo principal', text: 'Faixa azul, painel verde, Aperitivo.' },
  { id: 'bodyGlass', n: '06', name: 'Vidro do corpo', text: 'Barriga larga, ombros suaves.' },
  { id: 'base', n: '07', name: 'Base', text: 'Fundo grosso que segura a luz.' },
];

export function createBottle({ img, mobile = false }) {
  const root = new THREE.Group();
  const spin = new THREE.Group(); root.add(spin);
  const parts = {}; const pendingDrops = [];
  const lb = buildLabelCanvases(img);
  const T = { band: tex(lb.band), panel: tex(lb.panel), neck: tex(lb.neck), back: tex(lb.back) };

  const cond = makeCondensation();
  const mkGlass = (tint = 0xffffff, body = false) => {
    const m = mobile
      ? new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity: 0.08, roughness: 0.04, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.8, depthWrite: false })
      : new THREE.MeshPhysicalMaterial({ color: tint, transmission: 1, thickness: 0.14, ior: 1.5, roughness: body ? 1 : 0.03, roughnessMap: body ? cond.rough : null, normalMap: cond.normal, normalScale: new THREE.Vector2(0.9, 0.9), attenuationColor: new THREE.Color(0xb9e6c4), attenuationDistance: 1.1, side: THREE.DoubleSide, envMapIntensity: 0.9, specularIntensity: 1 });
    m.userData.base = new THREE.Color(tint); return m;
  };
  const add = (id, group, offset, anchor, mats) => {
    group.name = id; spin.add(group);
    parts[id] = { id, group, offset, anchor: anchor.clone(), mats, k: 1, kt: 1, hi: 0, hit: 0, meshes: [] };
    group.traverse(o => { if (o.isMesh) { parts[id].meshes.push(o); o.userData.partId = id; } });
  };
  const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts, seg);

  // ----- vidro: base / corpo / gargalo -----
  { // base
    const pts = section(0, 1.25, 1, [[0.0, 0.62], [0.7, 0.55], [1.25, 0.34], [1.62, 0.1]]);
    const m = mkGlass(0xf3fff6); const g = new THREE.Group(); g.add(new THREE.Mesh(lathe(pts), m));
    // fundo mais grosso: disco de vidro esverdeado
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * S, 1.7 * S, 0.5 * S, 64), mkGlass(0xd9f5de)); puck.position.y = Y(0.42); g.add(puck);
    add('base', g, -2.6, new THREE.Vector3(1.8 * S, Y(0.6), 0), [m, puck.material]);
  }
  { const m = mkGlass(0xffffff, true); const g = new THREE.Group(); g.add(new THREE.Mesh(lathe(section(1.25, 9.5)), m));
    add('bodyGlass', g, -1.4, new THREE.Vector3(rAt(7) * S, Y(7.8), 0), [m]); }
  { const m = mkGlass(); const g = new THREE.Group(); g.add(new THREE.Mesh(lathe(section(9.5, 14.3)), m));
    add('neckGlass', g, 2.5, new THREE.Vector3(0.75 * S, Y(11.6), 0), [m]); }


  // ----- gotas grandes escorrendo pelo vidro (instanciadas, com rastro) -----
  const NDR = mobile ? 14 : 32;
  const dI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.5, envMapIntensity: 3.5, depthWrite: false }), NDR);
  const tI = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.09, envMapIntensity: 2, depthWrite: false }), NDR);
  dI.frustumCulled = tI.frustumCulled = false; 
  const dr = []; for (let i = 0; i < NDR; i++) dr.push({ z: 2.2 + Math.random() * 6.6, th: Math.random() * 6.283, sp: 0.35 + Math.random() * 0.7, k: 0.5 + Math.random() * 1.3, ph: Math.random() * 6, r: 0.011 + Math.random() * 0.014, len: Math.random() * 0.8 });
  const dq = new THREE.Quaternion(), de = new THREE.Euler(), dpv = new THREE.Vector3(), dsv = new THREE.Vector3(), dm4 = new THREE.Matrix4();
  const stepDrops = (t, dt) => {
    dr.forEach((s, i) => {
      const v = 0.12 + 0.88 * Math.max(0, Math.sin(t * s.k + s.ph)); s.z -= v * dt * s.sp; s.len = Math.min(2.2, s.len + v * dt * s.sp * 0.8);
      if (s.z < 1.9) { s.z = 8.4 + Math.random() * 0.8; s.th = Math.random() * 6.283; s.len = 0; s.sp = 0.35 + Math.random() * 0.7; }
      const R = (s.z > 1.8 && s.z < 7.5 ? 1.905 : rAt(s.z)) * S + 0.004; const y = Y(s.z);
      de.set(0, s.th, 0); dq.setFromEuler(de);
      dpv.set(Math.sin(s.th) * R, y, Math.cos(s.th) * R); dsv.set(s.r, s.r * 1.55, s.r * 0.55); dm4.compose(dpv, dq, dsv); dI.setMatrixAt(i, dm4);
      const L = s.len * S; dpv.set(Math.sin(s.th) * (R - 0.001), y + L / 2, Math.cos(s.th) * (R - 0.001)); dsv.set(s.r * 0.38, Math.max(L, 0.001), s.r * 0.2); dm4.compose(dpv, dq, dsv); tI.setMatrixAt(i, dm4);
    });
    dI.instanceMatrix.needsUpdate = tI.instanceMatrix.needsUpdate = true;
  };

  // ----- liquido (shader: Beer-Lambert, bolhas, caucticas, slosh) -----
  const liqU = { uTime: { value: 0 }, uWob: { value: 0 }, uBlob: { value: 0 }, uK: { value: 1 }, uHi: { value: 0 } };
  {
    const zb = 10.75; const pts = [new THREE.Vector2(0, Y(0.55))]; const inner = section(0.6, zb, 0.93);
    inner.forEach(p => pts.push(new THREE.Vector2(p.x - 0.01 * S, p.y)));
    pts.push(new THREE.Vector2(0, Y(zb)));
    const lm = new THREE.ShaderMaterial({
      uniforms: liqU,
      vertexShader: `uniform float uTime,uWob,uBlob; varying vec3 vObj; varying vec3 vN; varying vec3 vW;
        float hh(vec3 p){ return sin(p.x*23.+uTime*7.)*sin(p.y*19.-uTime*5.)*sin(p.z*21.+uTime*6.); }
        void main(){ vec3 p=position; float d=(hh(p)*0.6+sin(p.y*9.+uTime*3.)*0.4)*uWob*uBlob; p+=normal*d;
          vObj=p; vN=normalize(normalMatrix*normal); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime,uK,uHi; varying vec3 vObj; varying vec3 vN; varying vec3 vW;
        float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float bub(vec2 uv,float sd){ vec2 id=floor(uv); vec2 f=fract(uv)-.5; float r=hash(id+sd); vec2 off=(vec2(hash(id+sd+3.1),hash(id+sd+7.7))-.5)*.5; float d=length(f-off); float sz=.09+.1*hash(id+sd+1.3);
          return step(.7,r)*(smoothstep(sz,sz*.6,d)*.35+smoothstep(sz*1.1,sz*.9,d)*smoothstep(sz*.6,sz,d)*.7); }
        void main(){ vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float nv=abs(dot(N,V));
          float th=max(0.12,2.*0.36*nv); vec3 sig=vec3(0.55,2.9,8.5); vec3 tr=exp(-sig*th*1.35);
          vec3 col=tr*vec3(1.1,0.8,0.65)+vec3(0.05,0.004,0.0);
          float t=clamp((vObj.y+1.45)/2.2,0.,1.); float ang=atan(vObj.x,vObj.z);
          vec2 cu=vec2(ang*2.2,vObj.y*5.);
          float cs=pow(abs(sin(cu.x*3.+sin(cu.y*2.+uTime*.8))*sin(cu.y*2.2+uTime*.6+sin(cu.x*2.))),5.)*(1.-t);
          col+=vec3(1.,.7,.15)*cs*0.55;
          vec2 uv=vec2(ang*3.4,vObj.y*17.-uTime*1.5); float b=bub(uv,0.)+0.8*bub(uv*1.7+vec2(5.,0.)-vec2(0.,uTime*0.9),4.);
          col+=vec3(1.,.85,.55)*b*0.9;
          vec3 L=normalize(vec3(-.5,.8,.6)); float sp=pow(max(dot(N,normalize(L+V)),0.),70.); col+=sp*vec3(1.,.97,.9)*1.1;
          col+=pow(1.-nv,3.)*vec3(1.,.5,.1)*0.22;
          col*=uK; col+=vec3(1.,.35,.05)*uHi*0.2; gl_FragColor=vec4(col,1.); }`,
    });
    const surfU = { uTime: liqU.uTime, uTX: { value: 0 }, uTZ: { value: 0 }, uAmp: { value: 0 }, uK: liqU.uK, uHi: liqU.uHi };
    const sm = new THREE.ShaderMaterial({
      uniforms: surfU, side: THREE.DoubleSide,
      vertexShader: `uniform float uTime,uTX,uTZ,uAmp; varying vec2 vXY; varying vec3 vW2;
        void main(){ vXY=position.xy; vec3 p=position; float r=length(p.xy); p.z=uTX*p.x+uTZ*p.y+uAmp*sin(r*18.-uTime*8.)*(1.-r*.55)*.5+0.002*sin(p.x*9.+uTime*2.)*cos(p.y*8.-uTime*1.7);
          vec4 w=modelMatrix*vec4(p,1.); vW2=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uK,uHi; varying vec2 vXY; varying vec3 vW2;
        void main(){ if(length(vXY)>1.) discard; vec3 N=normalize(cross(dFdx(vW2),dFdy(vW2))); if(N.y<0.) N=-N; vec3 V=normalize(cameraPosition-vW2);
          float f=pow(1.-max(dot(N,V),0.),3.); vec3 L=normalize(vec3(-.5,.8,.6)); float sp=pow(max(dot(N,normalize(L+V)),0.),90.);
          vec3 col=vec3(1.,.42,.03)*(0.9+0.3*dot(N,L))+vec3(0.35,0.8,0.85)*f*0.5+sp*vec3(1.); col*=uK; col+=vec3(1.,.35,.05)*uHi*0.2; gl_FragColor=vec4(col,1.); }`,
    });
    lm.userData.isLiq = true; sm.userData.isLiq = true;
    const g = new THREE.Group(); const body = new THREE.Mesh(lathe(pts, 72), lm); g.add(body);
    const rS = rAt(10.97) * S * 0.93;
    const men = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 22, 22), sm);
    men.rotation.x = -Math.PI / 2; men.scale.set(rS, rS, 1); men.position.y = Y(zb) + 0.045; g.add(men);
    add('liquid', g, 1.05, new THREE.Vector3(rAt(5) * S * 0.9, Y(5), 0), [lm, sm]);
    parts.liquid.men = men; parts.liquid.surfU = surfU;
  }

  // ----- rotulos -----
  {
    const R = 1.9 * S; const g = new THREE.Group();
    const lab = (map, h, ts, tl, y) => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide, envMapIntensity: 0.7, normalMap: cond.normal, normalScale: new THREE.Vector2(0.45, 0.45), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      m.userData.base = new THREE.Color(0xffffff);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h * S, 96, 1, true, ts, tl), m); mesh.position.y = y; g.add(mesh); return m;
    };
    const d = a => a * Math.PI / 180;
    const m1 = lab(T.band, 1.8, d(-78), d(156), Y(6.43));
    const m2 = lab(T.panel, 3.76, d(-40.5), d(81), Y(3.66));
    const m3 = lab(T.back, 3.4, d(180 - 52), d(104), Y(4.1));
    // arremate: pequenas linhas douradas nas bordas (visual)
    add('label', g, -0.45, new THREE.Vector3(R, Y(6.4), 0), [m1, m2, m3]);
  }
  {
    const R = 0.735 * S * 1.0; const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ map: T.neck, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide, envMapIntensity: 0.8 }); m.userData.base = new THREE.Color(0xffffff);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.08 * S, 72, 1, true, -Math.PI, Math.PI * 2), m); mesh.position.y = Y(13.17); g.add(mesh);
    add('neckLabel', g, 3.1, new THREE.Vector3(R, Y(13.17), 0), [m]);
  }

  // ----- tampa -----
  {
    const g = new THREE.Group();
    const pts = [[0.70, 13.74], [0.745, 13.78], [0.745, 14.5], [0.725, 14.66], [0.6, 14.75], [0, 14.75]].map(([r, z]) => new THREE.Vector2(r * S, Y(z)));
    const geo = lathe(pts, 192); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      if (y > Y(13.9) && y < Y(14.6)) { const a = Math.atan2(x, z); const k = 1 + 0.016 * Math.cos(a * 54); p.setX(i, x * k); p.setZ(i, z * k); }
    }
    geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0x14204A, metalness: 0.55, roughness: 0.34, side: THREE.DoubleSide, envMapIntensity: 1.2 }); m.userData.base = new THREE.Color(0x14204A);
    g.add(new THREE.Mesh(geo, m));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.752 * S, 0.034 * S, 12, 96), new THREE.MeshStandardMaterial({ color: 0x2e9c4c, roughness: 0.4, metalness: 0.3 }));
    ring.material.userData.base = new THREE.Color(0x2e9c4c); ring.rotation.x = Math.PI / 2; ring.position.y = Y(13.8); g.add(ring);
    const topm = new THREE.MeshStandardMaterial({ map: capTopTexture(), roughness: 0.4, metalness: 0.3 }); topm.userData.base = new THREE.Color(0xffffff);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.6 * S, 48), topm); top.rotation.x = -Math.PI / 2; top.position.y = Y(14.755); g.add(top);
    add('cap', g, 3.9, new THREE.Vector3(0.74 * S, Y(14.3), 0), [m, ring.material, topm]);
  }

  // base de emissivos
  for (const p of Object.values(parts)) for (const m of p.mats) { if (m.isShaderMaterial) continue; if (!m.userData.base) m.userData.base = m.color.clone(); m.userData.hasEmi = !!m.emissive; if (m.emissive) m.userData.emi0 = m.emissive.clone(), m.userData.emiI = m.emissiveIntensity; }

  const api = {
    root, spin, parts, explode: 0, hover: null, selected: null, wob: { x: 0, z: 0, vx: 0, vz: 0, a: 0, py: 0 },
    setExplode(e) { api.explode = e; for (const p of Object.values(parts)) p.group.position.y = p.offset * 0.5 * e; },
    setHover(id) { api.hover = id; },
    anchorWorld(id, out = new THREE.Vector3()) { const p = parts[id]; return p.group.localToWorld(out.copy(p.anchor)); },
    partWorldCenter(id, out = new THREE.Vector3()) { const p = parts[id]; const box = new THREE.Box3().setFromObject(p.group); return box.getCenter(out); },
    time: 0,
    update(dt, yawRate = 0, scrollVel = 0, expVel = 0) {
      api.time += dt; const t = api.time;
      const a = api.hover;
      for (const p of Object.values(parts)) {
        p.kt = a && a !== p.id ? 0.3 : 1; p.hit = a === p.id ? 1 : 0;
        p.k += (p.kt - p.k) * Math.min(1, dt * 8); p.hi += (p.hit - p.hi) * Math.min(1, dt * 8);
        for (const m of p.mats) {
          if (m.isShaderMaterial) { liqU.uK.value = p.k; liqU.uHi.value = p.hi; continue; }
          if (m.userData.base) m.color.copy(m.userData.base).multiplyScalar(p.k);
          if (m.userData.hasEmi && m.emissive) {
            if (m.userData.emi0 && m.userData.emi0.getHex() !== 0) { m.emissiveIntensity = m.userData.emiI * p.k + p.hi * 0.4; }
            else { m.emissive.setRGB(1, 0.33, 0.08); m.emissiveIntensity = p.hi * 0.22; }
          }
        }
      }
      // fisica do liquido: molas amortecidas excitadas por rotacao, scroll e montagem
      const w = api.wob; const yacc = THREE.MathUtils.clamp((yawRate - (w.py || 0)) / Math.max(dt, 1e-3), -60, 60); w.py = yawRate;
      w.vz += (-w.z * 30 - w.vz * 1.5 + yawRate * 1.1 + yacc * 0.012) * dt; w.z += w.vz * dt;
      w.vx += (-w.x * 30 - w.vx * 1.5 + scrollVel * 0.5 + expVel * 1.2 + Math.sin(t * 1.3) * 0.01) * dt; w.x += w.vx * dt;
      w.a = Math.min(1, w.a * Math.exp(-dt * 0.7) + (Math.abs(yawRate) * 0.05 + Math.abs(scrollVel) * 0.3 + Math.abs(expVel) * 0.8) * dt * 2);
      const su = parts.liquid.surfU; su.uTX.value = THREE.MathUtils.clamp(w.x * 0.2, -0.05, 0.05); su.uTZ.value = THREE.MathUtils.clamp(w.z * 0.2, -0.05, 0.05); su.uAmp.value = 0.004 + w.a * 0.03;
      liqU.uTime.value = t; liqU.uWob.value = 0.006 + w.a * 0.06 + Math.abs(w.x) * 0.1; liqU.uBlob.value = THREE.MathUtils.smoothstep(api.explode, 0.25, 0.9);
      const men = parts.liquid.men; men.rotation.z = THREE.MathUtils.clamp(w.z * 0.03, -0.05, 0.05);
    },
  };
  api.setExplode(0);
  return api;
}
