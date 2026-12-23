// Mundo 3D: globo estilizado com dados abertos do Natural Earth (domínio público), nuvens em shader,
// atmosfera, pinos dos destinos, arco de voo animado e avião percorrendo a rota.
import * as THREE from 'three';
import { PLACES, distKm } from './data.js';

const D2R = Math.PI / 180;
export const toVec = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R), r * Math.cos(lat * D2R) * Math.cos(lon * D2R));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function inRing(r, lon, lat) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function bboxOf(poly) { let a = 180, b = -180, c = 90, d = -90; const r = poly[0]; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); b = Math.max(b, r[i]); c = Math.min(c, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; }

export async function createWorld(renderer, host) {
  const geo = await (await fetch(new URL('./geo.json', import.meta.url))).json();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);
  const W = 4096, H = 2048;

  // ---------- índice de regiões ----------
  const regions = []; // {kind,name,a3|uf,parts:[{poly,bbox}]}
  for (const c of geo.countries) regions.push({ kind: 'country', name: c.n, a3: c.a, parts: c.g.map(p => ({ poly: p, bb: bboxOf(p) })) });
  const states = geo.br.map(s => ({ kind: 'state', name: s.n, uf: s.a, a3: 'BRA', parts: s.g.map(p => ({ poly: p, bb: bboxOf(p) })) }));
  const partAt = (list, lon, lat) => {
    for (const r of list) for (const p of r.parts) {
      const b = p.bb; if (lon < b[0] || lon > b[1] || lat < b[2] || lat > b[3]) continue;
      if (inRing(p.poly[0], lon, lat)) return { region: r, part: p };
    }
    return null;
  };
  const regionAt = (lat, lon) => {
    const hit = partAt(regions, lon, lat);
    if (!hit) return null;
    if (hit.region.a3 === 'BRA') { const st = partAt(states, lon, lat); if (st) return st; }
    return hit;
  };
  for (const p of PLACES) {
    const hit = p.kind === 'br' ? states.find(s => s.uf === p.uf) : partAt(regions, p.lon, p.lat)?.region;
    p.region = hit || null;
    if (p.kind === 'br') p.hitPart = null; else { const h = partAt(regions, p.lon, p.lat); p.hitPart = h?.part || null; }
  }

  // ---------- texturas do globo ----------
  const X = lon => (lon + 180) / 360 * W, Y = lat => (90 - lat) / 180 * H;
  const pathPoly = (ctx, poly, sc = 1) => {
    for (const ring of poly) {
      ctx.moveTo(X(ring[0]) * sc, Y(ring[1]) * sc);
      for (let i = 2; i < ring.length; i += 2) ctx.lineTo(X(ring[i]) * sc, Y(ring[i + 1]) * sc);
      ctx.closePath();
    }
  };
  const colorCv = document.createElement('canvas'); colorCv.width = W; colorCv.height = H;
  {
    const c = colorCv.getContext('2d');
    const og = c.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, '#0a2767'); og.addColorStop(0.35, '#0d3d99'); og.addColorStop(0.5, '#0f48ad'); og.addColorStop(0.65, '#0d3d99'); og.addColorStop(1, '#0a2767');
    c.fillStyle = og; c.fillRect(0, 0, W, H);
    // manchas suaves no oceano (profundidade)
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      const x = rnd() * W, y = rnd() * H, r = 60 + rnd() * 260;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const lite = rnd() > 0.5; g.addColorStop(0, lite ? 'rgba(60,140,255,.10)' : 'rgba(0,10,50,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // graticula
    c.strokeStyle = 'rgba(160,200,255,.07)'; c.lineWidth = 1.2;
    for (let lo = -180; lo <= 180; lo += 15) { c.beginPath(); c.moveTo(X(lo), 0); c.lineTo(X(lo), H); c.stroke(); }
    for (let la = -75; la <= 75; la += 15) { c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); c.stroke(); }
    // brilho da plataforma continental
    const land = new Path2D();
    const addLand = poly => { for (const ring of poly) { land.moveTo(X(ring[0]), Y(ring[1])); for (let i = 2; i < ring.length; i += 2) land.lineTo(X(ring[i]), Y(ring[i + 1])); land.closePath(); } };
    for (const r of regions) if (r.a3 !== 'ATA') for (const p of r.parts) addLand(p.poly);
    c.save(); c.filter = 'blur(26px)'; c.fillStyle = 'rgba(40,130,255,.55)'; c.fill(land); c.restore();
    c.save(); c.filter = 'blur(9px)'; c.fillStyle = 'rgba(90,190,255,.55)'; c.fill(land); c.restore();
    // terra
    for (const r of regions) {
      if (r.a3 === 'ATA') { c.fillStyle = '#9db4d8'; } else c.fillStyle = r.a3 === 'BRA' ? '#aec9f0' : '#6a86bd';
      c.beginPath(); for (const p of r.parts) pathPoly(c, p.poly); c.fill('evenodd');
    }
    // relevo falso: ruído suave sobre terra
    c.save(); c.globalCompositeOperation = 'source-atop';
    c.restore();
    // fronteiras
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(70,100,170,.55)'; c.lineWidth = 1.5;
    for (const r of regions) { c.beginPath(); for (const p of r.parts) pathPoly(c, p.poly); c.stroke(); }
    c.strokeStyle = 'rgba(40,90,190,.7)'; c.lineWidth = 1.2;
    for (const r of states) { c.beginPath(); for (const p of r.parts) pathPoly(c, p.poly); c.stroke(); }
    // contorno do Brasil
    const br = regions.find(r => r.a3 === 'BRA');
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.6; c.beginPath(); for (const p of br.parts) pathPoly(c, p.poly); c.stroke();
    // ruído de terra (granulado fino)
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = ((i * 2654435761) >>> 24) / 255 - 0.5; d[i] += n * 5; d[i + 1] += n * 5; d[i + 2] += n * 5; }
    c.putImageData(img, 0, 0);
  }
  const colorTex = new THREE.CanvasTexture(colorCv); colorTex.colorSpace = THREE.SRGBColorSpace; colorTex.anisotropy = 16; colorTex.wrapS = THREE.RepeatWrapping;
  const maskCv = document.createElement('canvas'); maskCv.width = 2048; maskCv.height = 1024;
  {
    const c = maskCv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 1024); c.fillStyle = '#fff'; c.scale(0.5, 0.5);
    c.beginPath(); for (const r of regions) for (const p of r.parts) pathPoly(c, p.poly); c.fill('evenodd');
  }
  const maskTex = new THREE.CanvasTexture(maskCv); maskTex.wrapS = THREE.RepeatWrapping;
  const hlCv = document.createElement('canvas'); hlCv.width = 2048; hlCv.height = 1024;
  const hlCtx = hlCv.getContext('2d');
  const hlTex = new THREE.CanvasTexture(hlCv); hlTex.colorSpace = THREE.SRGBColorSpace; hlTex.wrapS = THREE.RepeatWrapping;

  const globe = new THREE.Group(); scene.add(globe);
  const sunDir = new THREE.Vector3(-0.55, 0.38, 0.75).normalize();
  const globeMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: colorTex }, mask: { value: maskTex }, hl: { value: hlTex }, sunDir: { value: sunDir }, camPos: { value: camera.position } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map, mask, hl; uniform vec3 sunDir, camPos; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec2 uv=vec2(vUv.x+0.25,vUv.y);
        vec3 N=normalize(vN), V=normalize(camPos-vW), L=normalize(sunDir);
        float diff=smoothstep(-0.45,0.85,dot(N,L));
        vec3 col=texture2D(map,uv).rgb; float land=texture2D(mask,uv).r;
        col*=0.3+0.74*diff;
        vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),260.)*(1.-land);
        col+=vec3(.75,.88,1.)*sp*0.55;
        float fr=pow(1.-max(dot(N,V),0.),2.6); col+=vec3(.16,.42,1.)*fr*0.8;
        vec4 h=texture2D(hl,uv); col=mix(col,h.rgb*(0.7+0.6*diff),h.a);
        gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>

        #include <colorspace_fragment>
      }`,
  });
  const globeMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 110), globeMat); globe.add(globeMesh);

  // nuvens
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, sunDir: { value: sunDir } },
    vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uFade; uniform vec3 sunDir; varying vec3 vP; varying vec3 vN;
      float h3(vec3 p){ p=fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p*=2.1; a*=.5; } return s; }
      void main(){
        vec3 p=normalize(vP)*4.2+vec3(uTime*0.01,uTime*0.004,0.);
        float n=fbm(p); float cov=smoothstep(.6,.82,n);
        float diff=smoothstep(-0.3,0.8,dot(normalize(vN),normalize(sunDir)));
        vec3 col=mix(vec3(.55,.66,.9),vec3(1.,.99,.97),diff);
        gl_FragColor=vec4(col,cov*0.55*uFade);
#include <colorspace_fragment>

      }`,
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 64), cloudMat); globe.add(clouds);

  // atmosfera
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.2, 64, 48), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vN; void main(){ float i=pow(max(0.,0.74-dot(vN,vec3(0.,0.,1.))),4.2)*0.85; gl_FragColor=vec4(vec3(.25,.55,1.)*i,i);
#include <colorspace_fragment>
}`,
  }));
  scene.add(atmo);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.045, 64, 48), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-max(dot(vN,vV),0.),4.); gl_FragColor=vec4(vec3(.3,.6,1.)*f*0.16,f*0.16);
#include <colorspace_fragment>
}`,
  }));
  scene.add(halo);

  // fundo: gradiente azul rico + estrelas
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d');
    const g = c.createRadialGradient(512, 560, 40, 512, 512, 760);
    g.addColorStop(0, '#12388f'); g.addColorStop(0.35, '#0a2060'); g.addColorStop(0.7, '#051238'); g.addColorStop(1, '#020819');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 1024);
    let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 80 + rnd() * 260; const gg = c.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, rnd() > 0.5 ? 'rgba(50,110,255,.07)' : 'rgba(0,200,255,.045)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(x - r, y - r, r * 2, r * 2); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  }
  const starGeo = new THREE.BufferGeometry(); { const p = []; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1400; i++) { const v = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(40 + rnd() * 20); p.push(v.x, v.y, v.z); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#cfe0ff', size: 0.12, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(stars);

  // ---------- pinos ----------
  const nP = PLACES.length;
  const pinPos = new Float32Array(nP * 3), pinCol = new Float32Array(nP * 3), pinSize = new Float32Array(nP), pinState = new Float32Array(nP);
  const cBr = new THREE.Color('#0a3cc0'), cIntl = new THREE.Color('#ffb02e'), cCon = new THREE.Color('#9fd0ff');
  PLACES.forEach((p, i) => {
    const v = toVec(p.lat, p.lon, 1.006); pinPos.set([v.x, v.y, v.z], i * 3);
    const col = p.kind === 'br' ? cBr : p.c ? cIntl : cCon; pinCol.set([col.r, col.g, col.b], i * 3);
    pinSize[i] = p.kind === 'br' ? 1 : 1.25; p.i = i; p.vec = v.clone().normalize();
  });
  const pinGeo = new THREE.BufferGeometry();
  pinGeo.setAttribute('position', new THREE.BufferAttribute(pinPos, 3));
  pinGeo.setAttribute('color', new THREE.BufferAttribute(pinCol, 3));
  pinGeo.setAttribute('size', new THREE.BufferAttribute(pinSize, 1));
  pinGeo.setAttribute('state', new THREE.BufferAttribute(pinState, 1));
  const pinMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `attribute float size; attribute float state; attribute vec3 color; varying vec3 vC; varying float vS;
      uniform float uScale; void main(){ vC=color; vS=state; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
      gl_PointSize=14.*size*uScale*(1.+state*0.7)*pow(3.4/ -mv.z,0.55); }`,
    fragmentShader: `varying vec3 vC; varying float vS; uniform float uTime;
      void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2.; if(d>1.) discard;
        float core=smoothstep(.52,.46,d); float ring=smoothstep(.9,.84,d)-smoothstep(.62,.56,d); float glow=smoothstep(1.,.5,d)*.35;
        vec3 c=vC; if(vS>1.5){ c=vec3(.15,.95,.5);} else if(vS>.9){ c=vec3(1.,.69,.18);} 
        vec3 col=mix(vec3(1.),c,core); float a=max(max(core,ring),glow);
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`,
  });
  const pins = new THREE.Points(pinGeo, pinMat); globe.add(pins);
  const lSun = new THREE.DirectionalLight('#fff0dd', 2.4); lSun.position.set(-0.55, 0.38, 0.75).multiplyScalar(10); scene.add(lSun);
  scene.add(new THREE.HemisphereLight('#bcd2ff', '#16307a', 1.2));

  // anéis nos pontos selecionados
  const mkRing = col => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.021, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; globe.add(m); return m;
  };
  const ringO = mkRing('#35ff8c'), ringD = mkRing('#ffb02e');
  const placeRing = (m, p) => { m.position.copy(p.vec).multiplyScalar(1.007); m.lookAt(p.vec.clone().multiplyScalar(2)); m.visible = true; };

  // ---------- rota ----------
  const routeG = new THREE.Group(); globe.add(routeG);
  let route = null, planeObj = null, planeScale = 0.0042;
  const arcMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uProg: { value: 0 }, uGhost: { value: 0.0 }, uTime: { value: 0 } },
    vertexShader: `varying float vU; void main(){ vU=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float vU; uniform float uProg,uGhost,uTime;
      void main(){ float on=step(vU,uProg); float tail=smoothstep(uProg-0.5,uProg,vU);
        float a=max(uGhost*(0.5+0.5*step(0.5,fract(vU*70.-uTime*0.6))), on*(0.25+0.75*tail));
        vec3 c=mix(vec3(1.,.55,.1),vec3(1.,.9,.55),tail); gl_FragColor=vec4(c*a,a);
#include <colorspace_fragment>
}`,
  });
  function buildRoute(a, b) {
    clearRoute();
    const va = toVec(a.lat, a.lon, 1), vb = toVec(b.lat, b.lon, 1);
    const om = va.angleTo(vb), pts = [];
    const hmax = 0.03 + 0.2 * (om / Math.PI) ** 0.8;
    const n = 180;
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = Math.sin(om);
      const p = om < 1e-4 ? va.clone() : va.clone().multiplyScalar(Math.sin((1 - t) * om) / s).add(vb.clone().multiplyScalar(Math.sin(t * om) / s));
      p.normalize().multiplyScalar(1.012 + hmax * Math.pow(Math.sin(Math.PI * t), 0.85)); pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.0028 + om * 0.0006, 6, false), arcMat);
    routeG.add(tube);
    route = { a, b, curve, om, tube, km: distKm(a, b) };
    if (planeObj) { routeG.add(planeObj); }
    arcMat.uniforms.uGhost.value = 0.55; arcMat.uniforms.uProg.value = 0;
  }
  function clearRoute() {
    if (route) { routeG.remove(route.tube); route.tube.geometry.dispose(); route = null; }
    if (planeObj) planeObj.visible = false;
    arcMat.uniforms.uProg.value = 0; arcMat.uniforms.uGhost.value = 0;
  }
  function setPlane(obj) { planeObj = obj; obj.scale.setScalar(planeScale); obj.visible = false; routeG.add(obj); }
  const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
  function placePlane(t) {
    if (!route || !planeObj) return;
    const p = route.curve.getPoint(t), tg = route.curve.getTangent(Math.min(0.999, t));
    _y.copy(p).normalize(); _x.copy(tg).addScaledVector(_y, -tg.dot(_y)).normalize(); _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z); planeObj.quaternion.setFromRotationMatrix(_m);
    planeObj.position.copy(p); planeObj.visible = true;
    return p;
  }

  // ---------- câmera e rotação ----------
  const st = { lat: -12, lon: -50, dist: 8.5, tLat: -14, tLon: -52, tDist: 4.3, vLat: 0, vLon: 0, auto: true, userT: 0 };
  const _q = new THREE.Euler();
  function applyView() {
    globe.rotation.set(st.lat * D2R, -st.lon * D2R, 0, 'XYZ');
    stars.rotation.y = -st.lon * D2R * 0.15; stars.rotation.x = st.lat * D2R * 0.1;
    camera.position.set(0, 0, st.dist); camera.lookAt(0, 0, 0);
    cloudMat.uniforms.uFade.value = THREE.MathUtils.smoothstep(st.dist, 1.9, 3.0) * 0.9 + 0.1;
  }
  function focus(lat, lon, dist, instant = false) {
    st.tLat = THREE.MathUtils.clamp(lat, -75, 75); st.tLon = lon; if (dist) st.tDist = dist;
    st.auto = false; st.vLat = st.vLon = 0; st.follow = true;
    if (instant) { st.lat = st.tLat; st.lon = st.tLon; st.dist = st.tDist; }
  }
  // ---------- interação ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4();
  function pickPoint(cx, cy) {
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    globe.updateMatrixWorld(); inv.copy(globe.matrixWorld).invert();
    const o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv);
    const b = o.dot(d), c = o.dot(o) - 1, disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc); const p = o.addScaledVector(d, t);
    return { lat: Math.asin(THREE.MathUtils.clamp(p.y, -1, 1)) / D2R, lon: Math.atan2(p.x, p.z) / D2R, v: p.clone().normalize() };
  }
  let hover = { pin: null, reg: null }, sel = { o: null, d: null };
  const api = { enabled: false, onPick: null, onHover: null };
  function pinAt(pt) {
    let best = null, bd = 1e9;
    const lim = Math.max(0.017, 0.012 * st.dist) * 1.7; // raio angular aproximado
    for (const p of PLACES) { const d = p.vec.distanceTo(pt.v); if (d < lim && d < bd) { bd = d; best = p; } }
    return best;
  }
  function placesIn(reg) { return PLACES.filter(p => (reg.region.kind === 'state' ? p.kind === 'br' && p.uf === reg.region.uf : p.kind === 'intl' && p.region && p.region.a3 === reg.region.a3 && (!p.hitPart || p.hitPart === reg.part))); }
  function drawHL() {
    hlCtx.clearRect(0, 0, 2048, 1024);
    const sc = 0.5;
    const draw = (parts, fill, stroke, lw) => { hlCtx.beginPath(); for (const p of parts) pathPoly(hlCtx, p.poly, sc); hlCtx.fillStyle = fill; hlCtx.strokeStyle = stroke; hlCtx.lineWidth = lw; hlCtx.fill('evenodd'); hlCtx.stroke(); };
    const regionParts = p => p.kind === 'br' ? p.region?.parts : (p.hitPart ? [p.hitPart] : p.region?.parts);
    if (sel.o) { const rp = regionParts(sel.o); if (rp) draw(rp, 'rgba(53,255,140,.30)', 'rgba(53,255,140,.95)', 2.2); }
    if (sel.d) { const rp = regionParts(sel.d); if (rp) draw(rp, 'rgba(255,176,46,.34)', 'rgba(255,200,90,.98)', 2.2); }
    if (hover.reg) draw([hover.reg.part], 'rgba(255,255,255,.20)', 'rgba(255,255,255,.95)', 2);
    hlTex.needsUpdate = true;
  }
  let hoverT = 0;
  function doHover(x, y) {
    const pt = pickPoint(x, y);
    let pin = null, reg = null;
    if (pt) { pin = pinAt(pt); const r = regionAt(pt.lat, pt.lon); if (r && (placesIn(r).length)) reg = r; }
    let ch = false;
    if (pin !== hover.pin) { hover.pin = pin; ch = true; }
    const rk = reg ? reg.part : null; if (rk !== (hover.reg ? hover.reg.part : null)) { hover.reg = reg; ch = true; drawHL(); }
    if (ch) { updatePinState(); api.onHover && api.onHover(pin, reg, pt); }
    return { pt, pin, reg };
  }
  function updatePinState() {
    const s = pinGeo.attributes.state.array; s.fill(0);
    if (sel.o) s[sel.o.i] = 2; if (sel.d) s[sel.d.i] = 1;
    if (hover.pin && !s[hover.pin.i]) s[hover.pin.i] = 0.6 > 0 ? 0.5 : 0;
    pinGeo.attributes.state.needsUpdate = true;
  }
  const cv = renderer.domElement;
  let drag = null;
  cv.addEventListener('pointerdown', e => { if (!api.enabled) return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); st.auto = false; st.follow = false; });
  cv.addEventListener('pointermove', e => {
    if (!api.enabled) return;
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.1 * st.dist / 4.3 * (1 / (innerHeight / 900));
      st.lon -= dx * k * 0.5; st.lat += dy * k * 0.5; st.lat = THREE.MathUtils.clamp(st.lat, -80, 80); st.vLon = -dx * k * 0.5; st.vLat = dy * k * 0.5; st.tLon = st.lon; st.tLat = st.lat;
    } else if (performance.now() - hoverT > 30) { hoverT = performance.now(); doHover(e.clientX, e.clientY); }
  });
  cv.addEventListener('pointerup', e => {
    if (!api.enabled) return;
    const was = drag; drag = null;
    if (was && was.moved < 6) {
      const h = doHover(e.clientX, e.clientY);
      let place = h.pin;
      if (!place && h.reg) { const c = placesIn(h.reg); place = c.sort((a, b) => a.vec.distanceTo(h.pt.v) - b.vec.distanceTo(h.pt.v))[0]; }
      api.onPick && api.onPick(place || null, h);
    } else if (was) { st.tLon = st.lon; st.tLat = st.lat; }
  });
  cv.addEventListener('pointerleave', () => { if (hover.pin || hover.reg) { hover = { pin: null, reg: null }; drawHL(); updatePinState(); api.onHover && api.onHover(null, null); } });
  cv.addEventListener('wheel', e => { if (!api.enabled) return; e.preventDefault(); st.tDist = THREE.MathUtils.clamp(st.tDist * (1 + Math.sign(e.deltaY) * 0.09), 1.5, 6); st.follow = true; }, { passive: false });

  // ---------- rótulos HTML ----------
  const labHost = host; const labs = new Map();
  const labFor = p => { let el = labs.get(p); if (!el) { el = document.createElement('div'); el.className = 'plab'; el.textContent = p.name; labHost.appendChild(el); labs.set(p, el); } return el; };
  const _v = new THREE.Vector3();
  function updateLabels() {
    const want = new Set();
    if (api.enabled || api.showLabels) {
      if (st.dist < 3.0) for (const p of PLACES) want.add(p);
      if (hover.pin) want.add(hover.pin); if (sel.o) want.add(sel.o); if (sel.d) want.add(sel.d);
    }
    for (const [p, el] of labs) if (!want.has(p)) el.style.display = 'none';
    for (const p of want) {
      const el = labFor(p);
      _v.copy(p.vec).applyMatrix4(globe.matrixWorld.clone().setPosition(0, 0, 0)); // normal em mundo
      const wp = p.vec.clone().multiplyScalar(1.01).applyMatrix4(globe.matrixWorld);
      const facing = _v.dot(camera.position.clone().normalize());
      if (facing < 0.28) { el.style.display = 'none'; continue; }
      wp.project(camera);
      el.style.display = 'block';
      el.style.transform = `translate(${(wp.x * 0.5 + 0.5) * innerWidth}px, ${(-wp.y * 0.5 + 0.5) * innerHeight}px) translate(10px,-50%)`;
      el.classList.toggle('sel', p === sel.o || p === sel.d || p === hover.pin);
      el.style.opacity = Math.min(1, (facing - 0.28) * 4);
    }
  }

  // ---------- atualização ----------
  let flight = null;
  function playRoute(dur = 5.2, onDone, onProg) {
    if (!route) return; flight = { t: 0, dur, onDone, onProg }; planeObj.visible = true; arcMat.uniforms.uGhost.value = 0.5;
    st.auto = false; st.follow = false;
  }
  function frameRoute(instant) {
    if (!route) return;
    const mid = route.a.vec.clone().add(route.b.vec).normalize();
    const lat = Math.asin(mid.y) / D2R, lon = Math.atan2(mid.x, mid.z) / D2R;
    const km = route.km; const dist = THREE.MathUtils.clamp(2.9 + km / 9000 * 2.6, 3.0, 5.6);
    focus(lat, lon, dist, instant);
  }
  function update(dt, time) {
    cloudMat.uniforms.uTime.value = time; arcMat.uniforms.uTime.value = time; pinMat.uniforms.uTime.value = time;
    pinMat.uniforms.uScale.value = innerHeight / 900;
    if (st.auto && api.enabled && !drag) { st.lon += dt * 2.2; st.tLon = st.lon; }
    // inércia
    if (drag === null && !st.follow) { st.lon += st.vLon; st.lat = THREE.MathUtils.clamp(st.lat + st.vLat, -80, 80); st.vLon *= 0.92; st.vLat *= 0.92; st.tLon = st.lon; st.tLat = st.lat; }
    if (st.follow) {
      const k = 1 - Math.pow(0.0009, dt);
      let dl = st.tLon - st.lon; dl = ((dl + 540) % 360) - 180;
      st.lon += dl * k; st.lat += (st.tLat - st.lat) * k;
    }
    st.dist += (st.tDist - st.dist) * (1 - Math.pow(0.002, dt));
    if (flight) {
      flight.t += dt; const u = Math.min(1, flight.t / flight.dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const p = placePlane(e);
      arcMat.uniforms.uProg.value = e;
      if (p) { // câmera segue de leve
        const q = p.clone().normalize(); const lat = Math.asin(q.y) / D2R, lon = Math.atan2(q.x, q.z) / D2R;
        const mid = route.a.vec.clone().add(route.b.vec).normalize(); const mlat = Math.asin(mid.y) / D2R, mlon = Math.atan2(mid.x, mid.z) / D2R;
        let dl = lon - mlon; dl = ((dl + 540) % 360) - 180;
        st.tLat = THREE.MathUtils.clamp(lerp(mlat, lat, 0.55), -75, 75); st.tLon = mlon + dl * 0.55; st.follow = true;
      }
      flight.onProg && flight.onProg(e);
      if (u >= 1) { const f = flight; flight = null; arcMat.uniforms.uProg.value = 1; f.onDone && f.onDone(); }
    } else if (route && planeObj && planeObj.visible) {
      // avião parado no destino, apontado pra frente
    }
    applyView();
    scene.updateMatrixWorld(true);
    updateLabels();
  }
  function setSelection(o, d) {
    sel.o = o; sel.d = d;
    if (o) placeRing(ringO, o); else ringO.visible = false;
    if (d) placeRing(ringD, d); else ringD.visible = false;
    updatePinState(); drawHL();
  }
  function pulse(time) {
    for (const [m] of [[ringO], [ringD]]) { if (!m.visible) continue; const s = 1 + ((time * 0.9) % 1) * 2.4; m.scale.setScalar(s); m.material.opacity = 1 - ((time * 0.9) % 1); }
  }
  const baseUpdate = update;
  function updateAll(dt, time) { baseUpdate(dt, time); pulse(time); }
  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  applyView();
  Object.assign(api, { scene, camera, update: updateAll, resize, focus, setSelection, buildRoute, clearRoute, playRoute, frameRoute, setPlane, placePlane, st, get route() { return route; }, drawHL, planeScale });
  return api;
}
