// Mundo continuo: ceu do por do sol, mar laranja, nevoa/nuvens, particulas, mundo liquido.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.25, 0.20, -1).normalize();

export const SKY_GLSL = /* glsl */`
uniform vec3 uSunDir; uniform float uDeep;
vec3 skyCol(vec3 d){
  float h = d.y;
  vec3 horizon = vec3(0.30, 0.78, 0.92);
  vec3 low = vec3(0.10, 0.55, 0.92);
  vec3 mid = vec3(0.03, 0.32, 0.86);
  vec3 top = vec3(0.01, 0.12, 0.58);
  vec3 c = mix(horizon, low, smoothstep(0.0, 0.10, h));
  c = mix(c, mid, smoothstep(0.08, 0.38, h));
  c = mix(c, top, smoothstep(0.35, 0.95, h));
  c = mix(c, vec3(0.02,0.25,0.55), smoothstep(0.0, -0.25, h));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  c += vec3(1.0, 0.95, 0.8) * pow(s, 40.0) * 0.22;
  float disc = smoothstep(0.99975, 0.99985, s);
  c = mix(c, vec3(1.0, 0.97, 0.85) * 2.2, disc);
  return c;
}`;

const NOISE_GLSL = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
`;

function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
}

function makeParticles({ count, box, center, size, speed, color, type, additive }) {
  const pos = new Float32Array(count * 3), r = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random(); for (let k = 0; k < 4; k++) r[i * 4 + k] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 500 }, uSize: { value: size }, uOpacity: { value: 1 }, uSpeed: { value: speed }, uBox: { value: new THREE.Vector3(...box) }, uCenter: { value: new THREE.Vector3(...center) }, uColor: { value: new THREE.Color(color) }, uType: { value: type } },
    vertexShader: `attribute vec4 aR; uniform float uTime,uScale,uSize,uOpacity,uSpeed; uniform vec3 uBox,uCenter; varying float vA; varying float vS;
      void main(){ vec3 p=position; p.y=fract(p.y+uTime*uSpeed*(0.4+aR.x)); vec3 w=(p-0.5)*uBox+uCenter;
        w.x+=sin(uTime*(0.4+aR.y)+aR.z*40.)*0.25; w.z+=cos(uTime*(0.35+aR.z)+aR.y*40.)*0.25;
        vec4 mv=viewMatrix*vec4(w,1.); float fade=smoothstep(0.,0.08,p.y)*smoothstep(1.,0.9,p.y);
        float ps=uSize*(0.35+aR.w*aR.w*1.4); gl_PointSize=clamp(ps*uScale/-mv.z,1.,96.); vS=aR.w;
        vA=fade*uOpacity*smoothstep(0.4,2.5,-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uType; varying float vA; varying float vS;
      void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p)*2.; if(d>1.) discard; float a;
        if(uType<0.5){ a=(smoothstep(1.,0.9,d)*(0.12+0.88*smoothstep(0.55,0.95,d)))+smoothstep(0.35,0.,length(p-vec2(-0.17,0.17)))*0.8; }
        else { a=pow(1.-d,2.2); }
        gl_FragColor=vec4(uColor*(0.9+0.4*vS),a*vA*(uType<0.5?0.7:0.9)); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}

function orangeSliceTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#ee7a12'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#fff0c4'; x.beginPath(); x.arc(128, 128, 114, 0, 7); x.fill();
  for (let i = 0; i < 10; i++) { x.save(); x.translate(128, 128); x.rotate(i / 10 * 6.2832); const g = x.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, '#ffd56e'); g.addColorStop(1, '#ff8d05'); x.fillStyle = g; x.beginPath(); x.moveTo(8, 0); x.arc(0, 0, 102, -0.27, 0.27); x.closePath(); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createWorld({ renderer, mobile = false, B }) {
  const scene = new THREE.Scene();
  const sunUniform = { value: SUN_DIR.clone() }; const deepU = { value: 0 };
  scene.fog = new THREE.FogExp2(0x2a8fe0, 0.0015);
  const W = {}; // pesos por capitulo (definidos em main)
  const clock = { t: 0 };

  // ---- ceu
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSunDir: sunUniform, uDeep: deepU },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 vD; ${SKY_GLSL} void main(){ gl_FragColor=vec4(skyCol(normalize(vD)),1.); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // ---- mar
  const seaMat = new THREE.ShaderMaterial({
    fog: false, uniforms: { uSunDir: sunUniform, uDeep: deepU, uTime: { value: 0 }, uAmp: { value: 1 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime,uAmp; varying vec3 vW; ${SKY_GLSL}
      vec3 waves(vec2 p, out float hh){ vec3 g=vec3(0.); hh=0.;
        vec4 k[6]; k[0]=vec4(0.8,0.6,0.55,0.9); k[1]=vec4(-0.5,0.9,0.9,1.2); k[2]=vec4(0.9,-0.3,1.4,1.6); k[3]=vec4(-0.9,-0.5,2.3,2.1); k[4]=vec4(0.3,-0.95,3.6,2.8); k[5]=vec4(-0.2,0.98,5.5,3.4);
        for(int i=0;i<6;i++){ vec2 d=normalize(k[i].xy); float f=k[i].z; float a=0.11/ (f*f*0.55+0.5); float ph=dot(d,p)*f+uTime*k[i].w*0.5; hh+=a*sin(ph); g.xy+=a*f*cos(ph)*d; }
        return g; }
      void main(){ vec3 V=vW-cameraPosition; float dist=length(V); V=normalize(-V);
        float hh; vec3 g=waves(vW.xz, hh); float att=exp(-dist*0.012)*uAmp;
        vec3 N=normalize(vec3(-g.x*att, 1., -g.y*att));
        float ndv=max(dot(N,V),0.); float F=0.03+0.97*pow(1.-ndv,4.0);
        vec3 R=reflect(-V,N); R.y=abs(R.y)+0.002;
        vec3 refl=skyCol(normalize(R));
        vec3 deep=vec3(0.0,0.10,0.34); vec3 shallow=vec3(0.03,0.50,0.80);
        vec3 body=mix(deep,shallow,smoothstep(-0.2,0.35,hh)*0.7+0.2);
        vec3 col=mix(body,refl,clamp(F*1.1,0.,1.)); float foam=smoothstep(0.17,0.27,hh)*att; col=mix(col,vec3(1.),foam*0.55);
        float sp=pow(max(dot(R,normalize(uSunDir)),0.),700.); col+=vec3(1.,0.97,0.85)*sp*4.*att;
        float fog=1.-exp(-dist*0.0045); vec3 hor=skyCol(normalize(vec3(V.x*-1.,0.0,V.z*-1.))); col=mix(col,hor,clamp(fog,0.,1.)*0.5);
        gl_FragColor=vec4(col,1.); }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), seaMat); sea.rotation.x = -Math.PI / 2;  sea.frustumCulled = false; scene.add(sea);

  // ---- camadas de nevoa/nuvem (planos com fbm)
  const cloudLayers = [];
  const layerY = [20, 15.5, 11.5, 8.8, 2.2];
  layerY.forEach((y, i) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uY: { value: y }, uOp: { value: 0 }, uSeed: { value: i * 13.7 }, uCol: { value: new THREE.Color(i === 4 ? 0xe8fbff : i % 2 ? 0xf4fdff : 0xffffff) } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime,uY,uOp,uSeed; uniform vec3 uCam; uniform vec3 uCol; varying vec3 vW; ${NOISE_GLSL}
        void main(){ vec2 p=vW.xz*0.018+vec2(uTime*0.006,uTime*0.003)+uSeed; float n=fbm(p+fbm(p*1.7)*0.8);
          float a=smoothstep(0.50,0.66,n); float dy=abs(uCam.y-uY); a*=smoothstep(0.3,3.5,dy);
          float dist=length(vW.xz-uCam.xz); a*=1.-smoothstep(90.,320.,dist); a*=smoothstep(2.,14.,dist);
          vec3 c=mix(vec3(0.62,0.82,0.9),uCol,smoothstep(0.5,0.8,n)); gl_FragColor=vec4(c,a*uOp*0.92); }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.renderOrder = 2 + i; mesh.frustumCulled = false; scene.add(mesh); cloudLayers.push(mesh);
  });

  // ---- sprites de nuvem volumetrica
  const stex = softTex(); const puffs = [];
  const cum = (() => { // cumulo: circulos agrupados, topo branco, base azulada
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blobs = []; for (let i = 0; i < 16; i++) { const t = i / 15; blobs.push([70 + t * 370 + (r() - .5) * 30, 150 - Math.sin(t * Math.PI) * 60 + (r() - .5) * 40, 38 + Math.sin(t * Math.PI) * 44 * (0.6 + r() * 0.6)]); }
    for (const [bx, by, br] of blobs) { const g = x.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; const sg = x.createLinearGradient(0, 40, 0, 200); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.55, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(110,170,205,.75)'); x.fillStyle = sg; x.fillRect(0, 0, 512, 256); x.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const horizon = [];
  const nPuff = mobile ? 6 : 12;
  for (let i = 0; i < nPuff; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cum, color: i % 7 === 3 ? 0xffb27a : 0xffffff, transparent: true, depthWrite: false, opacity: 0, fog: false }));
    const a = Math.random() * Math.PI * 2, rr = 12 + Math.random() * 30;
    s.position.set(Math.cos(a) * rr, 9 + Math.random() * 14, B.z + 10 - Math.random() * 40);
    const sc = 10 + Math.random() * 14; s.scale.set(sc * 2, sc, 1); s.renderOrder = 8; s.userData = { base: 0.9, drift: Math.random() * 6 }; scene.add(s); puffs.push(s);
  }
  for (let i = 0; i < (mobile ? 6 : 12); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cum, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
    const ang = (-0.9 + Math.random() * 1.8) - Math.PI / 2, d = 380 + Math.random() * 120;
    s.position.set(Math.cos(ang) * d, 12 + Math.random() * 55, Math.sin(ang) * d); const sc = 45 + Math.random() * 70; s.scale.set(sc * 2, sc, 1); s.renderOrder = -5; horizon.push(s); scene.add(s);
  }
  // brilho atras da garrafa
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, color: 0xff6a2b, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0, fog: false }));
  glow.position.copy(B); glow.scale.set(9, 9, 1); scene.add(glow);
  const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, color: 0xffc27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0, fog: false }));
  glow2.position.copy(B); glow2.scale.set(3.4, 3.4, 1); scene.add(glow2);
  // reflexo (coluna de brilho) do sol no mar: um sprite achatado no horizonte
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, color: 0xff8a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22, fog: false }));
  sunGlow.position.copy(SUN_DIR).multiplyScalar(800); sunGlow.scale.set(700, 350, 1); scene.add(sunGlow);

  horizon.forEach(s => s.visible = false); puffs.forEach(s => s.visible = false);
  // ---- particulas
  const P = mobile ? 0.45 : 1;
  const bubblesA = makeParticles({ count: 0, box: [7, 6, 5], center: [B.x, B.y + 0.3, B.z], size: 0.05, speed: 0.03, color: 0xffffff, type: 0 });
  const motes = makeParticles({ count: Math.round(420 * P), box: [60, 30, 90], center: [0, 12, B.z + 20], size: 0.09, speed: 0.01, color: 0xffd7a0, type: 1, additive: true });
  const bubblesL = makeParticles({ count: Math.round(380 * P), box: [16, 18, 16], center: [B.x, B.y, B.z], size: 0.3, speed: 0.07, color: 0xffe2b8, type: 0 });
  const motesL = makeParticles({ count: Math.round(300 * P), box: [20, 20, 20], center: [B.x, B.y, B.z], size: 0.12, speed: 0.02, color: 0xff6a10, type: 1, additive: true });
  const bubblesG = makeParticles({ count: 40, box: [3, 5, 3], center: [B.x, B.y + 1, B.z], size: 0.05, speed: 0.05, color: 0xffffff, type: 0 });
  const bokehL = makeParticles({ count: Math.round(34 * P), box: [16, 14, 16], center: [B.x, B.y, B.z], size: 1.5, speed: 0.012, color: 0xff4a08, type: 1, additive: true });
  scene.add(bubblesA, motes, bubblesL, motesL, bokehL);
  const partList = [bubblesA, motes, bubblesL, motesL];
  // botanicos, cascas e raizes flutuando no liquido
  const botMats = [new THREE.MeshStandardMaterial({ color: 0xff7a14, roughness: 0.4, emissive: 0xc02800, emissiveIntensity: 0.6 }), new THREE.MeshStandardMaterial({ color: 0x8a2a00, roughness: 0.6, emissive: 0x401000, emissiveIntensity: 0.5, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: 0xffa050, roughness: 0.5, emissive: 0x802000, emissiveIntensity: 0.5 })];
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.14, 0.18, 0, 0.5); leafShape.quadraticCurveTo(-0.14, 0.18, 0, 0);
  const botGeos = [new THREE.TorusGeometry(0.28, 0.014, 6, 18, 2.3), new THREE.ShapeGeometry(leafShape, 6), new THREE.CylinderGeometry(0.012, 0.03, 0.6, 6)];
  const botanicals = []; const nBot = mobile ? 14 : 36;
  for (let i = 0; i < nBot; i++) { const k = i % 3; const m = new THREE.Mesh(botGeos[k], botMats[k]); const a = Math.random() * 6.283, rr = 0.9 + Math.random() * 2.6; m.userData = { x: Math.cos(a) * rr, y: (Math.random() - 0.4) * 5, z: Math.sin(a) * rr, s: 1.3 + Math.random() * 1.4, rx: Math.random() * 6, ry: Math.random() * 6, sp: 0.1 + Math.random() * 0.25, ph: Math.random() * 6 }; m.visible = false; scene.add(m); botanicals.push(m); }

  // ---- fatias de laranja e cubos de gelo flutuando (instanciados)
  const nF = mobile ? 14 : 34;
  const sliceTex = orangeSliceTex();
  const sliceGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.07, 36);
  const sliceMesh = new THREE.InstancedMesh(sliceGeo, [new THREE.MeshStandardMaterial({ color: 0xe8700f, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: sliceTex, roughness: 0.45, emissive: 0xff6a00, emissiveIntensity: 0.18 }), new THREE.MeshStandardMaterial({ map: sliceTex, roughness: 0.45, emissive: 0xff6a00, emissiveIntensity: 0.18 })], nF);
  const iceGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42, 1, 1, 1);
  const iceMesh = new THREE.InstancedMesh(iceGeo, new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 2.2, emissive: 0x7a9ab8, emissiveIntensity: 0.25 }), nF);
  const fl = []; for (let i = 0; i < nF * 2; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    fl.push({ x: side * (3 + Math.random() * 11), y: 4 + Math.random() * 14, z: B.z + 30 - Math.random() * 40, rx: Math.random() * 6, ry: Math.random() * 6, sp: 0.2 + Math.random() * 0.5, s: 0.7 + Math.random() * 0.9, ph: Math.random() * 6 });
  }
  scene.add(sliceMesh, iceMesh);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();

  // ---- mundo liquido (esfera por dentro)
  const liqMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uOpacity; varying vec3 vDir; ${NOISE_GLSL}
      float caustic(vec2 uv,float t){ vec2 p=mod(uv*6.28318,6.28318)-250.; vec2 i=p; float c=1.; float inten=.005;
        for(int n=0;n<4;n++){ float tt=t*(1.-(3.5/float(n+1))); i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x)); c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten))); }
        c/=4.; c=1.17-pow(c,1.4); return pow(abs(c),10.); }
      void main(){ vec3 d=normalize(vDir);
        vec3 ruby=vec3(0.20,0.006,0.0), red=vec3(0.95,0.045,0.0), amber=vec3(1.0,0.20,0.008);
        float lit=smoothstep(-0.8,1.0,d.y);
        vec3 c=mix(ruby,red,smoothstep(0.0,0.55,lit));
        float ang=atan(d.z,d.x);
        float n1=fbm(vec2(ang*3.0,uTime*0.05)); float st=pow(abs(sin(ang*16.+sin(ang*5.+uTime*0.25)*1.6+n1*3.)),14.);
        float st2=pow(abs(sin(ang*31.-uTime*0.12+n1*5.)),22.)*0.6;
        float shaft=(st+st2)*smoothstep(0.05,0.85,d.y)*(0.35+0.65*n1);
        c=mix(c,amber,clamp(shaft*0.9,0.,1.));
        c+=vec3(1.0,0.16,0.0)*pow(max(d.y,0.),9.)*0.75;
        vec2 q=d.xz/max(d.y+0.18,0.18)*1.5; float cs=caustic(q+uTime*0.012,uTime*0.4);
        c+=vec3(1.0,0.28,0.02)*cs*smoothstep(0.1,0.8,d.y)*0.55;
        c*=0.85+0.15*fbm(d.xz*4.+uTime*0.03);
        gl_FragColor=vec4(c,uOpacity); }`,
  });
  const liqWorld = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), liqMat); liqWorld.position.copy(B); liqWorld.visible = false; liqWorld.renderOrder = -1; liqMat.depthTest = false; liqWorld.frustumCulled = false; scene.add(liqWorld);

  // ---- luzes
  const sunLight = new THREE.DirectionalLight(0xfff2de, 2.6); sunLight.position.copy(SUN_DIR).multiplyScalar(30).add(B); scene.add(sunLight);
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-6, 9, 14).add(B); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfefff, 1.0); rim.position.set(7, 3, 8).add(B); scene.add(rim);
  const rimA = new THREE.DirectionalLight(0xffffff, 4.0); rimA.position.set(-6, 3, -9).add(B); scene.add(rimA); const rimB = new THREE.DirectionalLight(0xfff0dc, 3.6); rimB.position.set(6, 2, -9).add(B); scene.add(rimB);
  scene.add(new THREE.HemisphereLight(0x9fcfff, 0x0a3fb0, 0.7));

  // ---- ambiente (PMREM) a partir do proprio ceu + softboxes
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat.clone()); envSky.material.side = THREE.BackSide; envScene.add(envSky);
  const box = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(6), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); };
  box(3, 26, -14, 4, 12, 0xffffff); box(1.4, 24, 8, 3, 14, 0xffffff); box(3, 20, 15, 3, 9, 0xffd0a0); box(26, 3, 0, 24, 0, 0xffe8d8); box(8, 6, 0, 3, -25, 0xffc080); box(2.4, 18, -6, 2, -20, 0xffffff); box(10, 6, 0, -6, 14, 0xff5a00);
  const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(envScene, 0.02); scene.environment = envRT.texture; pm.dispose();

  // ---- API
  const cam = new THREE.Vector3();
  return {
    scene, sea, sky, sunUniform, liqWorld, bubblesG, partList, cloudLayers, puffs, glow, glow2, sunGlow, sunLight, key, rim, seaMat, envTex: envRT.texture,
    setPixelScale(h) { for (const p of [...partList, bubblesG]) p.material.uniforms.uScale.value = h; },
    setParticleQuality(q) { for (const p of partList) p.visible = q > 0.4; },
    update(t, dt, camera, w) {
      clock.t = t; camera.getWorldPosition(cam); sky.position.copy(cam); sunGlow.position.copy(cam).addScaledVector(SUN_DIR, 800); sunGlow.material.opacity = 0;
       deepU.value = w.deep || 0; seaMat.uniforms.uTime.value = t; seaMat.uniforms.uAmp.value = w.seaAmp ?? 1;
      cloudLayers.forEach(m => { const u = m.material.uniforms; u.uTime.value = t; u.uCam.value.copy(cam); u.uOp.value = 0; m.visible = false; });
      puffs.forEach(s => { const d = s.position.distanceTo(cam); s.material.opacity = s.userData.base * w.clouds * THREE.MathUtils.smoothstep(d, 4, 14) * (1 - THREE.MathUtils.smoothstep(d, 60, 100)); s.position.x += Math.sin(t * 0.1 + s.userData.drift) * 0.002; });
      bubblesA.material.uniforms.uTime.value = t; motes.material.uniforms.uTime.value = t; bubblesL.material.uniforms.uTime.value = t; motesL.material.uniforms.uTime.value = t; bubblesG.material.uniforms.uTime.value = t;
      bubblesA.material.uniforms.uOpacity.value = w.particles; motes.material.uniforms.uOpacity.value = w.particles * 0.9;
      bubblesL.material.uniforms.uOpacity.value = w.liquid; motesL.material.uniforms.uOpacity.value = w.liquid; bubblesG.material.uniforms.uOpacity.value = 0;
      bubblesA.visible = w.particles > 0.01 && (w.pq ?? 1) > 0.3; motes.visible = false; bubblesL.visible = motesL.visible = w.liquid > 0.01;
      liqMat.uniforms.uTime.value = t; liqMat.uniforms.uOpacity.value = w.liquidWorld; liqWorld.visible = w.liquidWorld > 0.005;
      glow.material.opacity = 0.0; glow2.material.opacity = 0.0; glow.position.y = B.y + Math.sin(t * 0.7) * 0.05;
      // flutuantes
      const sw = w.floaters; sliceMesh.visible = iceMesh.visible = sw > 0.01;
      if (sw > 0.01) for (let i = 0; i < nF; i++) {
        for (const [mesh, f] of [[sliceMesh, fl[i]], [iceMesh, fl[i + nF]]]) {
          tmpE.set(f.rx + t * f.sp * 0.6, f.ry + t * f.sp * 0.4, f.ph); tmpQ.setFromEuler(tmpE);
          tmpP.set(f.x, f.y + Math.sin(t * 0.6 + f.ph) * 0.4, f.z); tmpS.setScalar(f.s * sw);
          tmpM.compose(tmpP, tmpQ, tmpS); mesh.setMatrixAt(i, tmpM);
        }
        sliceMesh.instanceMatrix.needsUpdate = iceMesh.instanceMatrix.needsUpdate = true;
      }
      for (const m of botanicals) { const u = m.userData; m.visible = w.liquid > 0.02; if (!m.visible) continue; m.position.set(B.x + u.x + Math.sin(t * 0.2 + u.ph) * 0.3, B.y + u.y + Math.sin(t * 0.3 + u.ph) * 0.25 + (t * 0.05 * u.sp) % 0, B.z + u.z); m.rotation.set(u.rx + t * u.sp, u.ry + t * u.sp * 0.7, 0); m.scale.setScalar(u.s * w.liquid); }
      bokehL.material.uniforms.uTime.value = t; bokehL.material.uniforms.uOpacity.value = w.liquid * 0.28; bokehL.visible = w.liquid > 0.01;
      const fog = scene.fog; fog.density = w.fogDensity; fog.color.setRGB(w.fogR, w.fogG, w.fogB);
      sunLight.intensity = 2.6 * (w.sunI ?? 1);
    },
  };
}
