// Taca de Spritz procedural: vidro, camadas 3-2-1 (Prosecco / Aperol / agua com gas), gelo, laranja, bolhas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const Y0 = 1.2, YMAX = 2.68, H = YMAX - Y0;
export const LAYERS = [
  { name: 'Prosecco', parts: 3, a: 0, b: 0.5, color: '#f2b43c' },
  { name: 'Aperol', parts: 2, a: 0.5, b: 0.8333, color: '#ff4a00' },
  { name: 'Água com gás', parts: 1, a: 0.8333, b: 1, color: '#ffe3c6' },
];
const OUTER = [[0, 0], [0.78, 0], [0.8, 0.03], [0.5, 0.07], [0.12, 0.13], [0.06, 0.26], [0.06, 0.95], [0.14, 1.1], [0.42, 1.28], [0.74, 1.62], [0.9, 2.0], [0.9, 2.35], [0.83, 2.72], [0.77, 3.0]];
function rOuter(y) { for (let i = 1; i < OUTER.length; i++) if (y <= OUTER[i][1]) { const a = OUTER[i - 1], b = OUTER[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return OUTER[OUTER.length - 1][0]; }

function sliceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#e8700f'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#fff1c9'; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.fill();
  x.fillStyle = '#ffa31c'; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.fill();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2; x.save(); x.translate(128, 128); x.rotate(a);
    const g = x.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, '#ffd36b'); g.addColorStop(1, '#ff8a00');
    x.fillStyle = g; x.beginPath(); x.moveTo(10, 0); x.arc(0, 0, 100, -0.27, 0.27); x.closePath(); x.fill(); x.restore();
  }
  x.fillStyle = '#fff1c9'; x.beginPath(); x.arc(128, 128, 9, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createGlass({ mobile = false }) {
  const root = new THREE.Group();
  const glassMat = mobile
    ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.03, side: THREE.DoubleSide, envMapIntensity: 1.6, depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.08, ior: 1.5, roughness: 0.02, side: THREE.DoubleSide, envMapIntensity: 1.6, attenuationColor: new THREE.Color(0xfff0e0), attenuationDistance: 4 });
  const outer = new THREE.Mesh(new THREE.LatheGeometry(OUTER.map(([r, y]) => new THREE.Vector2(r, y)), 96), glassMat); root.add(outer);

  // liquido (opaco p/ ser visto na transmissao; BackSide p/ revelar bolhas)
  const inPts = []; for (let y = Y0; y <= 3.0 + 1e-4; y += 0.06) inPts.push(new THREE.Vector2(Math.max(0.02, rOuter(y) - 0.045), y));
  inPts.unshift(new THREE.Vector2(0, Y0 - 0.02));
  const uni = {
    uFill: { value: Y0 }, uY0: { value: Y0 }, uH: { value: H }, uTime: { value: 0 }, uTX: { value: 0 }, uTZ: { value: 0 }, uAmp: { value: 0 }, uR: { value: 0.7 },
    cP: { value: new THREE.Color(LAYERS[0].color) }, cA: { value: new THREE.Color(LAYERS[1].color) }, cS: { value: new THREE.Color(LAYERS[2].color) },
  };
  const HGT = `float lvl(vec2 xz){ float r=length(xz); return uTX*xz.x+uTZ*xz.y+uAmp*sin(r*16.-uTime*9.)*0.5*(1.-min(r,1.)*0.5)+0.004*sin(xz.x*11.+uTime*2.)*cos(xz.y*9.-uTime*1.8); }`;
  const lm = new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide,
    vertexShader: `varying vec3 vObj; varying vec3 vN; varying vec3 vW; void main(){ vObj=position; vN=normalMatrix*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uFill,uY0,uH,uTime,uTX,uTZ,uAmp; uniform vec3 cP,cA,cS; varying vec3 vObj; varying vec3 vN; varying vec3 vW; ${HGT}
      float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ float vY=vObj.y; if(vY>uFill+lvl(vObj.xz)) discard; float t=clamp((vY-uY0)/uH,0.,1.);
        float w=0.04; vec3 c=cP; float mA=smoothstep(0.5-w,0.5+w,t), mS=smoothstep(0.8333-w,0.8333+w,t); c=mix(c,cA,mA); c=mix(c,cS,mS);
        vec3 V=normalize(cameraPosition-vW); float nv=abs(dot(normalize(vN),V)); float th=max(0.1,2.*length(vObj.xz)*(1.-nv*0.0)*(0.35+0.65*nv));
        vec3 deepA=vec3(1.0,0.22,0.0), deepP=vec3(1.0,0.72,0.28), deepS=vec3(1.0,0.82,0.6);
        vec3 deep=mix(mix(deepP,deepA,mA),deepS,mS); float k=smoothstep(0.05,1.1,th);
        c=mix(c*1.05,deep*0.95,k*0.6*(mA*(1.-mS)+0.15));
        c*=0.82+0.3*pow(1.-nv,1.5)+0.1*sin(t*40.+uTime*0.6);
        float cs=pow(abs(sin(vObj.x*9.+sin(vObj.y*7.+uTime))*sin(vObj.z*8.+uTime*.7)),6.)*(1.-t)*0.4; c+=vec3(1.,.8,.3)*cs;
        gl_FragColor=vec4(c,1.); }`,
  });
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(inPts, 72), lm); root.add(liquid);
  const surfMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(LAYERS[0].color) }, uTime: uni.uTime, uTX: uni.uTX, uTZ: uni.uTZ, uAmp: uni.uAmp, uR: uni.uR }, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime,uTX,uTZ,uAmp,uR; varying vec2 vP; varying vec3 vW2; ${HGT}
      void main(){ vP=position.xy; vec3 p=position; p.z=lvl(vec2(position.x,-position.y)*uR); vec4 w=modelMatrix*vec4(p,1.); vW2=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uCol; varying vec2 vP; varying vec3 vW2; void main(){ if(length(vP)>1.) discard; vec3 N=normalize(cross(dFdx(vW2),dFdy(vW2))); if(N.y<0.) N=-N; vec3 V=normalize(cameraPosition-vW2);
      float f=pow(1.-max(dot(N,V),0.),3.); float sp=pow(max(dot(N,normalize(normalize(vec3(-.5,.8,.6))+V)),0.),80.);
      vec3 c=uCol*1.05+vec3(0.35,0.8,0.85)*f*0.35+sp; gl_FragColor=vec4(c,1.); }`,
  });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 26, 26), surfMat); surf.rotation.x = -Math.PI / 2; root.add(surf);

  // bolhas (em passe opaco com alphaTest)
  const N = mobile ? 40 : 110; const bp = new Float32Array(N * 3), bs = new Float32Array(N);
  for (let i = 0; i < N; i++) { bp[i * 3] = Math.random() * 2 - 1; bp[i * 3 + 1] = Math.random(); bp[i * 3 + 2] = Math.random() * 2 - 1; bs[i] = 0.5 + Math.random(); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aS', new THREE.BufferAttribute(bs, 1));
  const bub = new THREE.Points(bg, new THREE.ShaderMaterial({
    uniforms: { uTime: uni.uTime, uFill: uni.uFill, uScale: { value: 400 }, uOn: { value: 0 } },
    vertexShader: `uniform float uTime,uFill,uScale; uniform float uOn; attribute float aS; varying float vV;
      void main(){ float h=max(uFill-1.25,0.01); float y=1.25+fract(position.y+uTime*0.05*aS)*h;
        float rr=mix(0.1,0.78,smoothstep(1.2,2.0,y))*(1.-max(y-2.4,0.)*0.35)*0.82; vec2 q=position.xz; if(length(q)>1.) q/=length(q); vec2 xz=q*rr*0.85+vec2(sin(uTime*aS+position.y*20.),cos(uTime*0.8*aS+position.x*9.))*0.015;
        vec4 mv=modelViewMatrix*vec4(xz.x,y,xz.y,1.); vV=step(y,uFill-0.02)*uOn; gl_PointSize=clamp(aS*1.5*uScale/-mv.z,1.,6.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vV; void main(){ if(vV<0.5) discard; vec2 p=gl_PointCoord-0.5; float d=length(p)*2.; if(d>1.) discard; gl_FragColor=vec4(vec3(1.,.93,.82)*(0.8+0.4*smoothstep(.5,1.,d)),1.); }`,
  }));
  bub.frustumCulled = false; root.add(bub);

  // gelo
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, roughness: 0.1, metalness: 0, envMapIntensity: 1.8, emissive: 0x2f6f88, emissiveIntensity: 0.12 });
  const ice = [];
  [[-0.22, 0.1, 0.06, 0.4], [0.2, 0.0, -0.14, 0.37], [0.02, 0.05, 0.28, 0.35]].forEach(([x, , z, s], i) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 3, 0.07), iceMat); m.rotation.set(0.4 + i, 0.6 * i, 0.3); root.add(m); ice.push({ m, x, z, ph: i * 2.1, rest: 1.52 + i * 0.12 });
  });
  // laranja
  const st = sliceTexture();
  const sliceMats = [new THREE.MeshStandardMaterial({ color: 0xe8700f, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: st, roughness: 0.5 }), new THREE.MeshStandardMaterial({ map: st, roughness: 0.5 })];
  const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 48), sliceMats);
  slice.position.set(0.72, 2.92, 0.05); slice.rotation.set(Math.PI / 2 - 0.15, 0, 0.5); slice.rotation.order = 'ZXY'; root.add(slice);
  slice.rotation.set(0.1, 0.0, 0.45); slice.rotation.x = Math.PI / 2; slice.rotation.y = 0; slice.rotation.z = 0; slice.rotateY(0.5); slice.rotateX(0.25);
  // fluxo de servir
  const streamMat = new THREE.MeshBasicMaterial({ color: LAYERS[0].color });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1, 12), streamMat); stream.visible = false; root.add(stream);

  const sl = { x: 0, z: 0, vx: 0, vz: 0, a: 0 };
  const api = {
    root, fill: Y0, v: 0, layerIdx: 0, pouring: false,
    anchorLayer(i, out = new THREE.Vector3()) { const L = LAYERS[i]; const y = Y0 + H * (L.a + L.b) / 2; return root.localToWorld(out.set(rOuter(y) * 0.95, y, 0)); },
    anchorTop(out = new THREE.Vector3()) { return root.localToWorld(out.set(0.5, 3.0, 0)); },
    setPour(v, pouring = false) {
      api.v = v; api.pouring = pouring; api.fill = Y0 + H * v; uni.uFill.value = Y0 + H * v - 0.0001;
      api.layerIdx = v < 0.5 ? 0 : v < 0.8333 ? 1 : 2;
      const c = new THREE.Color(LAYERS[api.layerIdx].color);
      surfMat.uniforms.uCol.value.copy(c).multiplyScalar(0.9); streamMat.color.copy(c);
      const y = Math.max(api.fill, Y0 + 0.001);
      surf.visible = v > 0.002; surf.position.y = y; const rr = Math.max(0.05, rOuter(y) - 0.045); surf.scale.set(rr, rr, 1); uni.uR.value = rr;
      bub.material.uniforms.uOn.value = v > 0.05 ? 1 : 0;
      stream.visible = pouring && v < 0.999;
      if (stream.visible) { const top = 4.3, len = top - y; stream.scale.set(1, len, 1); stream.position.set(0.05 + Math.sin(performance.now() / 90) * 0.006, y + len / 2, 0.0); }
    },
    kick(v) { sl.vx += v; sl.vz += v * 0.6; sl.a = Math.min(1, sl.a + Math.abs(v) * 0.6); },
    update(t, dt, scale) {
      sl.vx += (-sl.x * 32 - sl.vx * 1.4) * dt; sl.x += sl.vx * dt; sl.vz += (-sl.z * 28 - sl.vz * 1.4) * dt; sl.z += sl.vz * dt;
      sl.a = Math.max(0, sl.a * Math.exp(-dt * 0.6)); const pr = api.pouring ? 0.5 : 0;
      uni.uTX.value = THREE.MathUtils.clamp(sl.x * 0.12, -0.12, 0.12); uni.uTZ.value = THREE.MathUtils.clamp(sl.z * 0.12, -0.12, 0.12); uni.uAmp.value = 0.006 + Math.min(1, sl.a) * 0.05 + pr * 0.03;
      uni.uTime.value = t; bub.material.uniforms.uScale.value = scale;
      const lv = Math.max(api.fill, 1.5);
      ice.forEach(o => {
        const y = Math.max(o.rest, api.fill - 0.18 + Math.sin(t * 0.8 + o.ph) * 0.03);
        o.m.position.set(o.x + Math.sin(t * 0.3 + o.ph) * 0.03, Math.min(y, 2.45), o.z); o.m.rotation.y += dt * 0.05;
      });
      slice.visible = true;
    },
  };
  api.setPour(0, false);
  return api;
}
