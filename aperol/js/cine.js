// Camada cinematografica: fotos geradas por IA com parallax 3D (pseudo-profundidade), Ken Burns, grade por capitulo e iris (match cut).
import * as THREE from 'three';

const SLIDES = [
  { f: 'servir', bw: 0, sat: 1.25, con: 1.12, a: 0.78, b: 0.875, kb: 1 },
  { f: 'terraco', bw: 0, sat: 1.25, con: 1.0, a: 0.875, b: 1.01, kb: 0 },
];
const GROUPS = [{ b: [0.875], s: [0, 1], g0: 0.78, g1: 1.01 }];
const W = 0.012, sm = THREE.MathUtils.smoothstep;

function pseudoDepth(img) {
  const w = 256, h = 144, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.drawImage(img, 0, 0, w, h); const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, lum = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255, sat = (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2])) / 255;
    const cx = (i / w - 0.5), cy = (j / h - 0.55), rad = 1 - Math.min(1, Math.hypot(cx * 1.3, cy) * 1.6);
    const v = Math.max(0, Math.min(1, 0.35 * lum + 0.35 * sat + 0.5 * rad * rad + 0.25 * (j / h)));
    const o = Math.round(v * 255); d[k] = d[k + 1] = d[k + 2] = o; d[k + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const y = c2.getContext('2d'); y.filter = 'blur(3px)'; y.drawImage(c, 0, 0); y.filter = 'none';
  const t = new THREE.CanvasTexture(c2); t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}

export async function createCine({ onProgress }) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loader = new THREE.TextureLoader(); let done = 0;
  const tex = await Promise.all(SLIDES.map(s => new Promise(res => {
    const im = new Image(); im.onload = () => {
      const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      const d = pseudoDepth(im); done++; onProgress && onProgress(done / SLIDES.length); res({ t, d, ar: im.width / im.height });
    }; im.onerror = () => { done++; res({ t: new THREE.Texture(), d: new THREE.Texture(), ar: 1.78 }); }; im.src = `assets/cine/${s.f}.jpg`;
  })));
  const U = {
    tA: { value: tex[0].t }, tB: { value: tex[1].t }, dA: { value: tex[0].d }, dB: { value: tex[1].d },
    uMix: { value: 0 }, uAsp: { value: 1.78 }, uScA: { value: new THREE.Vector2(1, 1) }, uScB: { value: new THREE.Vector2(1, 1) },
    uKA: { value: 1 }, uKB: { value: 1 }, uParA: { value: new THREE.Vector2() }, uParB: { value: new THREE.Vector2() },
    uGA: { value: new THREE.Vector3(0, 1, 1) }, uGB: { value: new THREE.Vector3(0, 1, 1) }, uIris: { value: new THREE.Vector3(0.5, 0.5, 3) }, uOp: { value: 1 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D tA,tB,dA,dB; uniform float uMix,uAsp,uKA,uKB,uOp,uTime; uniform vec2 uScA,uScB,uParA,uParB; uniform vec3 uGA,uGB,uIris; varying vec2 vUv;
      vec3 samp(sampler2D t,sampler2D d,vec2 sc,float kb,vec2 par,vec3 gr){
        vec2 c=(vUv-0.5)*sc/kb; vec2 u0=c+0.5; float dep=texture2D(d,u0).r; vec2 u=u0+par*(dep-0.5);
        vec3 col=texture2D(t,u).rgb; float l=dot(col,vec3(.299,.587,.114));
        col=mix(col,vec3(l)*vec3(1.12,0.96,0.78),gr.x); float l2=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l2),col,gr.y*(1.-gr.x)+gr.x); col=(col-0.5)*gr.z+0.5; return max(col,0.); }
      void main(){
        vec3 a=samp(tA,dA,uScA,uKA,uParA,uGA); vec3 b=samp(tB,dB,uScB,uKB,uParB,uGB); vec3 col=mix(a,b,uMix);
        vec2 q=(vUv-uIris.xy)*vec2(uAsp,1.); float dd=length(q); float edge=uIris.z-dd; float m=smoothstep(0.,0.004,edge);
        float ring=smoothstep(0.012,0.,abs(edge))*step(uIris.z,2.9)*step(0.001,uIris.z);
        col=mix(col,vec3(1.,.93,.82),ring*0.9);
        gl_FragColor=vec4(col,clamp(m+ring,0.,1.)*uOp); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
  function cover(ar, asp, out) { if (asp > ar) out.set(1, ar / asp); else out.set(asp / ar, 1); }
  return {
    scene, camera: cam, quad, U, SLIDES,
    update(g, t, asp, mx, my, still) {
      U.uAsp.value = asp; U.uTime.value = t;
      let a = 0, bI = -1, mix = 0, grp = GROUPS.find(q => g >= q.g0 && g <= q.g1);
      if (!grp) { quad.visible = false; return; }
      let ia = 0;
      for (let k = 0; k < grp.b.length; k++) { if (g >= grp.b[k] + W) ia = k + 1; else { if (g > grp.b[k] - W) { ia = k; bI = k + 1; mix = sm(g, grp.b[k] - W, grp.b[k] + W); } break; } }
      a = grp.s[ia]; const b = bI >= 0 ? grp.s[bI] : a;
      const set = (slot, si) => {
        const s = SLIDES[si], T = tex[si], lt = Math.max(0, Math.min(1, (g - s.a) / (s.b - s.a)));
        const kb = still ? 1.04 : (s.kb ? 1.05 + 0.1 * lt : 1.15 - 0.1 * lt);
        const par = still ? [0, 0] : [-mx * 0.03 + (lt - 0.5) * 0.045, my * 0.02];
        if (slot === 0) { U.tA.value = T.t; U.dA.value = T.d; U.uKA.value = kb; U.uParA.value.set(par[0], par[1]); cover(T.ar, asp, U.uScA.value); U.uGA.value.set(s.bw, s.sat, s.con); }
        else { U.tB.value = T.t; U.dB.value = T.d; U.uKB.value = kb; U.uParB.value.set(par[0], par[1]); cover(T.ar, asp, U.uScB.value); U.uGB.value.set(s.bw, s.sat, s.con); }
      };
      set(0, a); set(1, b); U.uMix.value = mix; quad.visible = true;
    },
  };
}
