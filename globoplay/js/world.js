import * as THREE from 'three';

export const GLOBE_R = 2.3;

// ---------- máscara de terra (polígonos grosseiros, lon/lat) ----------
const LAND = [
  // América do Norte
  [[-168,65],[-155,71],[-125,70],[-95,70],[-85,66],[-78,62],[-65,60],[-56,52],[-66,45],[-70,42],[-76,35],[-81,30],[-80,25],[-83,29],[-90,30],[-97,26],[-97,20],[-90,18],[-88,15],[-83,10],[-78,8],[-85,10],[-92,14],[-105,20],[-110,24],[-114,30],[-117,33],[-124,40],[-124,48],[-130,54],[-140,60],[-152,59],[-165,55],[-158,58]],
  // América do Sul
  [[-77,8],[-72,12],[-62,11],[-52,5],[-50,0],[-44,-2],[-35,-5],[-35,-9],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-35],[-57,-39],[-65,-41],[-66,-47],[-69,-51],[-68,-55],[-73,-52],[-75,-45],[-73,-37],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0]],
  // África
  [[-17,21],[-10,30],[-5,36],[10,37],[20,33],[32,31],[35,28],[43,12],[51,12],[44,0],[40,-10],[40,-16],[35,-25],[32,-29],[27,-34],[20,-35],[17,-30],[12,-17],[13,-8],[9,-1],[9,4],[-5,5],[-13,8],[-17,14]],
  // Eurásia
  [[-10,36],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[10,57],[5,61],[15,68],[25,71],[40,68],[60,70],[80,73],[110,77],[140,72],[170,70],[180,66],[165,60],[155,57],[142,52],[135,43],[129,36],[126,38],[121,40],[122,30],[120,24],[108,21],[106,10],[100,13],[103,2],[98,8],[98,16],[92,22],[88,22],[80,15],[77,8],[73,17],[67,25],[57,25],[56,27],[48,30],[50,26],[56,24],[59,22],[52,16],[44,13],[35,28],[34,31],[36,36],[28,36],[26,40],[23,38],[20,40],[14,45],[16,41],[12,38],[8,44],[3,43],[-6,36]],
  // Austrália
  [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[135,-34],[131,-31],[115,-34]],
  // Groenlândia
  [[-55,60],[-45,60],[-20,70],[-20,80],[-60,82],[-72,78]],
  // Reino Unido / Irlanda
  [[-6,50],[2,51],[0,56],[-3,59],[-6,57],[-10,54]],
  // Japão
  [[130,31],[135,34],[141,38],[142,44],[140,41],[136,36],[131,34]],
  // Indonésia (Sumatra, Bornéu)
  [[95,5],[104,-2],[106,-6],[100,-1]],[[109,1],[117,7],[118,1],[114,-3],[110,-3]],
  // Madagascar, Nova Zelândia
  [[44,-25],[50,-15],[49,-12],[44,-17]],[[172,-34],[178,-38],[174,-42],[171,-45],[167,-46],[172,-40]],
  // Antártida
  [[-180,-72],[-120,-74],[-60,-75],[0,-70],[60,-68],[120,-66],[180,-72],[180,-90],[-180,-90]],
];

function landTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.filter = 'blur(2.2px)';
  g.fillStyle = '#fff';
  for (const poly of LAND) {
    g.beginPath();
    poly.forEach(([lo, la], i) => {
      const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

const GLOBE_VS = /* glsl */`
varying vec3 vPos; varying vec3 vN; varying vec3 vW; varying vec3 vNV;
void main(){
  vPos = position;
  vN = normalize(mat3(modelMatrix) * normal);
  vNV = normalize(normalMatrix * normal);
  vec4 w = modelMatrix * vec4(position,1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const GLOBE_FS = /* glsl */`
precision highp float;
#define PI 3.14159265359
uniform float uTime, uTv, uFlat, uOn, uPulse, uNoise, uMixAB, uR, uSel, uPrev;
uniform vec2 uRes;
uniform sampler2D uLand, uTexA, uTexB;
uniform vec4 uKBA, uKBB;
uniform vec3 uCam;
varying vec3 vPos; varying vec3 vN; varying vec3 vW; varying vec3 vNV;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 S(vec3 c){ return pow(c, vec3(2.2)); }
vec2 cover(vec2 uv, float aspect){ // cobre 16:9
  float ia = 16.0/9.0;
  if(aspect > ia) uv.y = (uv.y-0.5)*(ia/aspect)+0.5; else uv.x = (uv.x-0.5)*(aspect/ia)+0.5;
  return uv;
}
vec3 tvSample(vec2 uv){
  vec2 ua = (uv-0.5)/uKBA.z + 0.5 + uKBA.xy;
  vec2 ub = (uv-0.5)/uKBB.z + 0.5 + uKBB.xy;
  vec3 a = texture2D(uTexA, ua).rgb, b = texture2D(uTexB, ub).rgb;
  return mix(a,b,uMixAB);
}
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vW);
  float ndv = clamp(dot(N,V),0.0,1.0);
  float fres = pow(1.0-ndv, 3.0);

  // ---- mundo pontilhado ----
  vec3 p = normalize(vPos);
  float rows = 128.0;
  float lat = asin(clamp(p.y,-1.0,1.0));
  float ry = floor((lat/PI+0.5)*rows);
  float latC = ((ry+0.5)/rows-0.5)*PI;
  float cols = max(3.0, floor(rows*2.0*cos(latC)));
  float lon = atan(p.x,p.z);
  float cx = floor((lon/(2.0*PI)+0.5)*cols);
  float lonC = ((cx+0.5)/cols-0.5)*2.0*PI;
  vec3 cc = vec3(cos(latC)*sin(lonC), sin(latC), cos(latC)*cos(lonC));
  float d = length(p-cc)*uR;
  float cell = PI*uR/rows;
  float land = texture2D(uLand, vec2(lonC/(2.0*PI)+0.5, latC/PI+0.5)).r;
  float lm = smoothstep(0.30,0.62,land);
  float rad = cell*mix(0.13,0.40,lm);
  float aa = max(fwidth(d),0.0008);
  float dotm = smoothstep(rad+aa, rad-aa, d);
  float h = hash(vec2(cx,ry));

  vec3 L1 = normalize(vec3(-0.9,0.45,0.7));   // luz de recorte vermelho-rosa
  vec3 L2 = normalize(vec3(0.8,0.5,0.4));      // luz fria/âmbar
  float dl1 = max(dot(N,L1),0.0), dl2 = max(dot(N,L2),0.0);
  vec3 lightCol = S(vec3(1.0,0.16,0.30))*dl1*1.5 + S(vec3(1.0,0.62,0.45))*dl2*0.9 + 0.10;

  vec3 landCol = mix(S(vec3(1.0,0.30,0.45)), S(vec3(1.0,0.86,0.88)), h*h);
  vec3 seaCol  = S(vec3(0.55,0.05,0.16));
  vec3 dotCol  = mix(seaCol, landCol, lm) * lightCol * mix(0.55,1.6,lm);
  float tw = (lm>0.6 && h>0.945) ? (0.5+0.5*sin(uTime*2.3+h*80.0)) : 0.0;
  dotCol += S(vec3(1.0,0.82,0.86))*tw*3.2*lm;

  // base de vidro escuro
  vec3 base = S(vec3(0.030,0.012,0.028));
  base += S(vec3(0.5,0.02,0.12))*dl1*0.10 + S(vec3(0.2,0.1,0.25))*dl2*0.04;
  // grade lat/lon
  float gl = abs(fract(lon*24.0/(2.0*PI)+0.5)-0.5), gt = abs(fract(lat*12.0/PI+0.5)-0.5);
  float grid = (1.0-smoothstep(0.0,0.025,gl*1.0)) + (1.0-smoothstep(0.0,0.025,gt));
  base += S(vec3(0.9,0.2,0.35))*grid*0.045*(0.4+0.6*ndv);

  vec3 col = base + dotCol*dotm;
  // borda atmosférica
  col += (S(vec3(1.0,0.14,0.32))*0.9 + S(vec3(1.0,0.55,0.35))*0.35*dl2) * fres * 0.85;
  // pulso do controle (onda a partir do centro visível)
  float ang = acos(clamp(dot(N, normalize(vec3(0.0,0.0,1.0))),-1.0,1.0));
  float w = exp(-pow((ang - uPulse*2.4)*7.0, 2.0)) * (1.0-uPulse) * step(0.001,uPulse);
  col += S(vec3(1.0,0.3,0.45))*w*1.6;
  // seleção: brilho quente
  col += S(vec3(1.0,0.2,0.35))*uSel*0.06*(0.5+fres);

  col *= mix(0.07, 1.0, uOn);

  // ---- janela de pre-visualizacao + modo TV (o mundo vira a tela) ----
  float pm = uPrev*(1.0-uTv);
  if(pm > 0.001 || uTv > 0.001){
    vec3 nv = normalize(vNV);
    float kk = mix(0.7, 1.0, uTv);
    vec2 lens = nv.xy/vec2(1.7778*kk, kk) + 0.5;
    vec2 flt = cover(gl_FragCoord.xy/uRes, uRes.x/uRes.y);
    vec2 uv = mix(lens, flt, uFlat);
    vec3 img = tvSample(uv);
    float n = hash(gl_FragCoord.xy + fract(uTime)*91.7);
    img = mix(img, vec3(n)*0.9, clamp(uNoise,0.0,1.0));
    img *= 0.965 + 0.035*sin(gl_FragCoord.y*1.9);
    float vig = mix(smoothstep(0.0,0.55,nv.z), 1.0, uFlat);
    img *= mix(0.45,1.0,vig);
    img += S(vec3(1.0,0.5,0.6))*fres*0.4*(1.0-uFlat);
    img += vec3(0.05)*pow(max(dot(reflect(-V,N),L2),0.0),24.0)*(1.0-uFlat);
    // mascara retangular arredondada da janela
    vec2 q = abs(uv-0.5)-vec2(0.5)+0.045;
    float sd = length(max(q,0.0))+min(max(q.x,q.y),0.0)-0.045;
    float inside = 1.0-smoothstep(-0.004,0.004,sd);
    float edge = exp(-abs(sd)*70.0);
    vec3 win = mix(col*0.55, img*(0.9+0.1*(1.0-uNoise)), inside);
    win += (S(vec3(1.0,0.95,0.97))*0.9+S(vec3(1.0,0.1,0.3))*0.5)*edge*0.7;
    col = mix(col, win, pm);
    col = mix(col, img, uTv);
  }
  gl_FragColor = vec4(col,1.0);
}`;

const ATMO_VS = /* glsl */`
varying vec3 vNV;
void main(){ vNV = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const ATMO_FS = /* glsl */`
precision highp float;
uniform float uOn; uniform float uTime; varying vec3 vNV;
vec3 S(vec3 c){ return pow(c, vec3(2.2)); }
void main(){
  float i = pow(max(0.0, 0.74 - dot(vNV, vec3(0.0,0.0,1.0))), 3.2);
  vec3 c = mix(S(vec3(1.0,0.10,0.28)), S(vec3(1.0,0.50,0.38)), smoothstep(0.1,0.6,vNV.y*0.5+0.5)) * i * 0.55;
  gl_FragColor = vec4(c*uOn, 1.0);
}`;

const BG_FS = /* glsl */`
precision highp float;
uniform float uTime, uOn; varying vec3 vDir;
vec3 S(vec3 c){ return pow(c, vec3(2.2)); }
float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d = normalize(vDir);
  vec3 col = S(vec3(0.012,0.008,0.014));
  // lóbulos de luz da marca, atrás do mundo
  float a = max(dot(d, normalize(vec3(-0.12,0.02,-1.0))),0.0);
  float b = max(dot(d, normalize(vec3(0.55,-0.30,-1.0))),0.0);
  float c2 = max(dot(d, normalize(vec3(-0.5,0.4,-1.0))),0.0);
  col += S(vec3(0.95,0.04,0.22))*pow(a,70.0)*0.16*(0.1+0.9*uOn);
  col += S(vec3(0.55,0.08,0.5))*pow(b,90.0)*0.10*(0.1+0.9*uOn);
  col += S(vec3(0.9,0.25,0.2))*pow(c2,120.0)*0.05*uOn;
  col += S(vec3(0.02,0.01,0.025))*(0.5+0.5*d.y);
  col += (hash(d*500.0+uTime*0.0)-0.5)*0.004; // dither
  gl_FragColor = vec4(max(col,0.0),1.0);
}`;

function ringTube(R, color) {
  const geo = new THREE.TorusGeometry(R, 0.008, 6, 320);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uSel: { value: 0 }, uC: { value: new THREE.Color(color) }, uSpeed: { value: 0.3 } },
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `precision highp float; uniform float uTime,uOn,uSel,uSpeed; uniform vec3 uC; varying vec3 vP;
      void main(){ float a=atan(vP.y,vP.x); float comet=pow(max(0.0,0.5+0.5*sin(a*1.0-uTime*uSpeed)),24.0);
      float v=(0.10+0.55*uSel)+comet*(0.7+uSel*0.8); gl_FragColor=vec4(uC*v*uOn,1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = Math.PI / 2; // torus fica no plano XZ, como o anel de telas
  return m;
}

function sprites(count, rMin, rMax, size, colorA, colorB, tw) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seed = new Float32Array(count);
  const ca = new THREE.Color(colorA), cb = new THREE.Color(colorB), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = rMin + (rMax - rMin) * Math.cbrt(Math.random());
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(t), r * u * (rMin > 20 ? 1 : 0.6), r * s * Math.sin(t)], i * 3);
    c.copy(ca).lerp(cb, Math.random()); col.set([c.r, c.g, c.b], i * 3); seed[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: size }, uPR: { value: 1 }, uOn: { value: 0 }, uTw: { value: tw } },
    vertexShader: `attribute float seed; attribute vec3 color; uniform float uTime,uSize,uPR,uTw; varying vec3 vC; varying float vA;
      void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv;
      float tw=0.55+0.45*sin(uTime*(0.6+seed*1.8)*uTw+seed*40.0); vA=tw;
      gl_PointSize=uSize*uPR*(0.6+seed)*(18.0/-mv.z)*(0.6+0.4*tw); }`,
    fragmentShader: `precision highp float; uniform float uOn; varying vec3 vC; varying float vA;
      void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q); float a=smoothstep(0.5,0.0,d); a*=a; gl_FragColor=vec4(vC*a*vA*uOn,1.0); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

export function buildWorld(scene, ringDefs) {
  const world = new THREE.Group();
  scene.add(world);

  // fundo
  const bg = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); }',
    fragmentShader: BG_FS,
  }));
  bg.renderOrder = -100; bg.frustumCulled = false;
  scene.add(bg);

  // globo
  const land = landTexture();
  const gu = {
    uTime: { value: 0 }, uTv: { value: 0 }, uFlat: { value: 0 }, uOn: { value: 0 }, uPulse: { value: 0 }, uNoise: { value: 0 },
    uMixAB: { value: 0 }, uR: { value: GLOBE_R }, uSel: { value: 0 }, uPrev: { value: 0 }, uRes: { value: new THREE.Vector2(1440, 900) },
    uLand: { value: land }, uTexA: { value: null }, uTexB: { value: null },
    uKBA: { value: new THREE.Vector4(0, 0, 1, 0) }, uKBB: { value: new THREE.Vector4(0, 0, 1, 0) }, uCam: { value: new THREE.Vector3() },
  };
  const globeMat = new THREE.ShaderMaterial({ uniforms: gu, vertexShader: GLOBE_VS, fragmentShader: GLOBE_FS });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R, 128, 80), globeMat);
  globe.rotation.y = 0.87; // Brasil de frente
  world.add(globe);

  const atmo = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R * 1.16, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uOn: { value: 0 }, uTime: { value: 0 } }, vertexShader: ATMO_VS, fragmentShader: ATMO_FS,
  }));
  world.add(atmo);

  // anéis (grupos inclinados) — tiles são posicionados no espaço do mundo usando ring.matrixWorld
  const rings = ringDefs.map((def) => {
    const g = new THREE.Group();
    g.rotation.set(def.tilt[0], 0, def.tilt[1]);
    const tube = ringTube(def.R, def.color);
    tube.material.uniforms.uSpeed.value = def.cometSpeed;
    g.add(tube);
    world.add(g);
    return { group: g, tube, def };
  });

  const stars = sprites(1800, 45, 85, 2.2, 0xffffff, 0xffb5c8, 1.0);
  scene.add(stars);
  const dust = sprites(700, 3.2, 9.5, 1.6, 0xff3a62, 0xffd0c0, 1.6);
  world.add(dust);

  return {
    world, globe, gu, atmo, rings, bg, stars, dust, land,
    update(t, dt, camera, pr) {
      gu.uTime.value = t; gu.uCam.value.copy(camera.position);
      atmo.material.uniforms.uTime.value = t;
      bg.material.uniforms.uTime.value = t;
      stars.material.uniforms.uTime.value = t; stars.material.uniforms.uPR.value = pr;
      dust.material.uniforms.uTime.value = t; dust.material.uniforms.uPR.value = pr;
      dust.rotation.y += dt * 0.02;
      for (const r of rings) r.tube.material.uniforms.uTime.value = t;
    },
    setOn(v) {
      gu.uOn.value = v; atmo.material.uniforms.uOn.value = v; bg.material.uniforms.uOn.value = v;
      stars.material.uniforms.uOn.value = 0.35 + 0.65 * v; dust.material.uniforms.uOn.value = v;
      for (const r of rings) r.tube.material.uniforms.uOn.value = v;
    },
  };
}
