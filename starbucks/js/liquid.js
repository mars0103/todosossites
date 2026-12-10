// Volume líquido em shader: camadas com fronteiras orgânicas (domain warping + fbm), difusão no tempo,
// plumas de café, veios de calda, espuma aerada, ondas que propagam e menisco.
import * as THREE from 'three';

export const NB = 14;
const NOISE = /* glsl */`
float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
uniform vec4 uWave; // x ondas, y slosh, w tempo
uniform float uRad;
float surfOff(vec2 xz){ float r=clamp(length(xz)/uRad,0.,1.);
  float ripple = uWave.x*sin(r*15. - uWave.w*7.)*(1.-.55*r);
  float tilt = uWave.y*0.07*(xz.x/uRad)*sin(uWave.w*4.6) + uWave.y*0.04*(xz.y/uRad)*cos(uWave.w*3.7);
  float men = 0.03*smoothstep(.86,1.,r);
  return ripple+tilt+men; }
`;
const VERT_SIDE = /* glsl */`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`;
const VERT_CAP = /* glsl */`uniform float uSurf; uniform float uDome; varying vec3 vP; varying float vR;
${NOISE}
void main(){ vec3 p = position; p.xz *= uRad; vR = length(position.xz); float r2 = vR*vR;
  p.y = uSurf + surfOff(p.xz) + uDome*(1.-r2)*(1.-r2*.6); vP = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */`
precision highp float;
uniform float uSurf; uniform float uDome; uniform float uBot; uniform float uTime; uniform int uN;
uniform vec4 uBand[${NB}]; // y0, y1, tipo, idade
uniform vec3 uCol[${NB}]; uniform vec3 uCol2[${NB}];
uniform float uCap; uniform vec3 uCam;
varying vec3 vP; varying float vR;
${NOISE}
// tipos: 0 leite, 1 café, 2 espuma, 3 chá, 4 calda, 5 batido
vec3 shade(vec3 p, vec3 N, vec3 V, out float gloss){
  float t = uTime;
  vec3 q = p*vec3(1.5,1.0,1.5);
  float w1 = fbm(q + vec3(0., t*.05, 0.));
  float w2 = fbm(q*1.8 + vec3(3.1, -t*.04, 7.3));
  float streak = fbm(vec3(p.x*2.7 + w2*.8, p.y*.55 + t*.03, p.z*2.7 + w1*.8) + 9.);
  float streak2 = fbm(vec3(p.x*2.2 - w1*.7, p.y*.5 - t*.025, p.z*2.2 + w2*.7) + 21.);
  vec3 col = uCol[0]; float kindAt = uBand[0].z; gloss = 0.;
  float prevKind = uBand[0].z;
  for(int i=0;i<${NB};i++){
    if(i>=uN) break;
    float y0=uBand[i].x, y1=uBand[i].y, kind=uBand[i].z, age=uBand[i].w;
    float tt = clamp((p.y-y0)/max(y1-y0,1e-3),0.,1.);
    vec3 bc = mix(uCol[i], uCol2[i], smoothstep(.15,1.,tt));
    if(kind>4.5){ // batido: marmoreado + cristais de gelo
      float sw = fbm(vec3(p.x*3.+w2*2., p.y*2.2+t*.02, p.z*3.-w1*2.));
      bc *= .88 + .26*sw; bc = mix(bc, vec3(1.), step(.86, noise(p*46.))*.5);
    }
    if(i==0){ col = bc; kindAt = kind; }
    else {
      float diff = 1.-exp(-age*.28);                       // difusão cresce com o tempo
      float soft = .035 + .085*diff;
      float amp = .06 + .16*diff;
      float d = p.y - y0 + (w1-.5)*amp;
      // café entra no leite em fios e nuvens
      if(kind>.5 && kind<1.5) d -= smoothstep(.5,.8,streak)*(.10+.5*(1.-exp(-age*.9)))*.9*(1.-.6*diff);
      // espuma e leite afundam em plumas suaves
      if(kind>1.5 && kind<2.5) d -= smoothstep(.55,.8,streak2)*.16*diff;
      // calda pesada sobe em veios pelas paredes
      if(prevKind>3.5 && prevKind<4.5){ float wall = smoothstep(.7,1.,length(p.xz)/uRad); d -= smoothstep(.5,.78,streak2)*(.12+.5*wall)*(1.-exp(-age*.7)); }
      float wgt = smoothstep(-soft, soft, d);
      col = mix(col, bc, wgt);
      if(wgt>.5){ kindAt = kind; }
    }
    prevKind = kind;
  }
  // brilho por tipo
  if(kindAt>.5&&kindAt<1.5) gloss=.9; else if(kindAt>3.5&&kindAt<4.5) gloss=1.; else if(kindAt>2.5&&kindAt<3.5) gloss=.6; else if(kindAt<.5) gloss=.35;
  // espuma aerada
  if(kindAt>1.5&&kindAt<2.5){ float b = noise(p*17.), b2 = noise(p*41.+3.); col *= .9+.16*b; col = mix(col, col*1.18, step(.8,b2)*.7); col = mix(col, col*.82, step(.9,noise(p*29.+8.))*.7); }
  return col;
}
void main(){
  vec3 p = vP; vec3 V = normalize(uCam - p);
  vec3 N; bool cap = uCap>.5;
  if(cap){ N = vec3(0.,1.,0.); }
  else {
    float lim = uSurf + surfOff(p.xz);
    if(p.y > lim) discard;
    N = normalize(vec3(p.x,0.,p.z));
    if(dot(N,V)<0.) N=-N;
  }
  vec3 pq = p; if(cap) pq.y = uSurf - .02;
  float gloss; vec3 col = shade(pq, N, V, gloss);
  float ndv = abs(dot(N,V));
  float rim = pow(1.-ndv, 2.4);
  // translucidez falsa: bordas finas mais claras e quentes, centro mais denso
  vec3 lite = col*1.35 + vec3(.05,.03,.02);
  col = mix(col, lite, rim*(.35+.4*gloss));
  vec3 L = normalize(vec3(.45,.8,.6)); vec3 H = normalize(L+V);
  float diff = .78 + .32*max(dot(N,L),0.);
  float spec = pow(max(dot(N,H),0.), 70.)*gloss;
  vec3 colo = col*diff*1.14 + vec3(1.,.97,.92)*spec*.9;
  if(cap){ float slope = length(vec2(dFdx(p.y),dFdy(p.y)))*55.; colo += vec3(1.)*clamp(slope,0.,1.)*.12*gloss; }
  else {
    // linha do menisco e topo
    float edge = 1.-smoothstep(0.,.035,(uSurf+surfOff(p.xz))-p.y);
    colo = mix(colo, colo*1.25+.04, edge*.6);
    // sombra suave no fundo do copo
    colo *= mix(.8,1., smoothstep(uBot, uBot+.5, p.y));
  }
  gl_FragColor = vec4(colo,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class LiquidVolume {
  constructor() {
    this.group = new THREE.Group();
    const u = this.uniforms = {
      uSurf: { value: 0 }, uDome: { value: 0 }, uBot: { value: 0 }, uTime: { value: 0 }, uN: { value: 0 }, uRad: { value: 1 },
      uBand: { value: Array.from({ length: NB }, () => new THREE.Vector4()) },
      uCol: { value: Array.from({ length: NB }, () => new THREE.Color()) }, uCol2: { value: Array.from({ length: NB }, () => new THREE.Color()) },
      uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uCap: { value: 0 }, uCam: { value: new THREE.Vector3() }
    };
    const side = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_SIDE, fragmentShader: FRAG, side: THREE.FrontSide, depthWrite: false });
    const capU = Object.assign({}, u, { uCap: { value: 1 } });
    const cap = new THREE.ShaderMaterial({ uniforms: capU, vertexShader: VERT_CAP, fragmentShader: FRAG, side: THREE.DoubleSide, depthWrite: false });
    this.sideMat = side; this.capMat = cap;
    this.side = new THREE.Mesh(new THREE.BufferGeometry(), side); this.side.frustumCulled = false;
    const ring = new THREE.RingGeometry(0.0001, 1, 72, 22); ring.rotateX(-Math.PI / 2);
    this.cap = new THREE.Mesh(ring, cap); this.cap.frustumCulled = false;
    this.group.add(this.side, this.cap); this.key = '';
  }
  setShape(rBot, rTop, yBot, yTop) {
    const key = [rBot, rTop, yBot, yTop].map(v => v.toFixed(3)).join('|'); if (key === this.key) return; this.key = key;
    this.side.geometry.dispose(); const g = new THREE.CylinderGeometry(rTop, rBot, yTop - yBot, 96, 1, true); g.translate(0, (yTop + yBot) / 2, 0); this.side.geometry = g;
    this.uniforms.uBot.value = yBot;
  }
  update({ bands, surf, rad, dome, time, wave, slosh, cam }) {
    const u = this.uniforms; u.uSurf.value = surf; u.uRad.value = rad; u.uDome.value = dome; u.uTime.value = time; u.uCam.value.copy(cam);
    u.uWave.value.set(wave, slosh, 0, time);
    const n = Math.min(NB, bands.length); u.uN.value = n;
    for (let i = 0; i < n; i++) { const b = bands[i]; u.uBand.value[i].set(b.y0, b.y1, b.kind, b.age); u.uCol.value[i].set(b.col); u.uCol2.value[i].set(b.col2); }
    this.capMat.uniforms.uCap.value = 1;
  }
}
