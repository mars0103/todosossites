// Pintura por máscara na GPU: cada parede tem um alvo de cor (RGB premultiplicado + cobertura)
// e um alvo de dados (tempo da pincelada, para secar; tom das cerdas, para os veios).
import * as THREE from 'three';

const MAX = 1024;
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- pontas de pincel (geradas em canvas, sem compressão) ----------
function tipCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  draw(g, w, h);
  return c;
}
// R = tom da cerda, G = opacidade
function makeTip(kind) {
  const c = tipCanvas(256, 64, (g, W, H) => {
    g.globalCompositeOperation = 'lighter';
    // fio de cerda alongado no sentido do traço, para os veios saírem contínuos
    const hair = (x, y, rx, ry, tone, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); dot(0, 0, rx, tone, a); g.restore(); };
    const dot = (x, y, r, tone, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${tone},${Math.round(a * 255)},0,1)`);
      gr.addColorStop(0.6, `rgba(${tone},${Math.round(a * 255)},0,1)`);
      gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'lighten';
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    };
    if (kind === 'brush') {
      for (let x = 8; x < W - 8; x += 3.1) {
        const edge = Math.min(x - 8, W - 8 - x) / (W * 0.14);
        const tone = Math.round(rand(70, 190));
        const a = edge < 1 ? rand(0.12, 0.75) * (0.4 + 0.6 * edge) : rand(0.6, 1);
        for (let k = 0; k < 2; k++) hair(x + rand(-1.4, 1.4), H / 2 + rand(-6, 6), rand(2.2, 3.8), rand(16, 24), tone, a * rand(0.75, 1));
      }
    } else if (kind === 'roller') {
      for (let i = 0; i < 1500; i++) {
        const x = rand(7, W - 7), y = H / 2 + rand(-22, 22);
        const edge = Math.min(1, Math.min(x - 5, W - 5 - x) / 14);
        dot(x, y, rand(1.6, 5), Math.round(rand(105, 150)), rand(0.3, 1) * edge);
      }
      g.fillStyle = 'rgba(128,215,0,1)'; g.fillRect(20, H / 2 - 10, W - 40, 20);
    } else { // macio: respingo, gota e borracha
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
      g.save(); g.translate(W / 2, H / 2); g.scale(1, H / W); g.translate(-W / 2, -H / 2);
      gr.addColorStop(0, 'rgb(128,255,0)'); gr.addColorStop(0.72, 'rgb(128,245,0)'); gr.addColorStop(1, 'rgb(0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.fill(); g.restore();
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

const STAMP_VERT = `
attribute vec4 iPos;   // x, y, rot, alpha
attribute vec2 iSize;
varying vec2 vUv; varying float vA;
uniform vec2 uWall;
void main(){
  vUv = uv; vA = iPos.w;
  float c = cos(iPos.z), s = sin(iPos.z);
  vec2 p = position.xy * iSize;
  p = mat2(c, s, -s, c) * p + iPos.xy;
  gl_Position = vec4(p / uWall * 2.0 - 1.0, 0.0, 1.0);
}`;

export class PaintSystem {
  constructor(renderer) {
    this.r = renderer;
    this.tips = { brush: makeTip('brush'), roller: makeTip('roller'), soft: makeTip('soft') };
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.time = 0;

    const geo = new THREE.InstancedBufferGeometry();
    const q = new THREE.PlaneGeometry(1, 1);
    geo.index = q.index; geo.attributes.position = q.attributes.position; geo.attributes.uv = q.attributes.uv;
    this.iPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.iSize = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iPos', this.iPos); geo.setAttribute('iSize', this.iSize);
    this.geo = geo;

    const uni = () => ({ uMap: { value: null }, uWall: { value: new THREE.Vector2() }, uColor: { value: new THREE.Vector3() }, uTime: { value: 0 } });
    const mk = (frag, blend) => new THREE.ShaderMaterial({
      uniforms: uni(), vertexShader: STAMP_VERT, fragmentShader: frag,
      depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: blend[0], blendDst: blend[1], blendEquation: THREE.AddEquation,
    });
    const HEAD = 'uniform sampler2D uMap; uniform vec3 uColor; uniform float uTime; varying vec2 vUv; varying float vA;';
    this.mColor = mk(`${HEAD} void main(){ float a = texture2D(uMap, vUv).g * vA; gl_FragColor = vec4(uColor * a, a); }`,
      [THREE.OneFactor, THREE.OneMinusSrcAlphaFactor]);
    this.mData = mk(`${HEAD} void main(){ vec4 t = texture2D(uMap, vUv); float a = t.g * vA; if (a < 0.08) discard;
      gl_FragColor = vec4(uTime, t.r / max(t.g, 0.05) * 0.8, 0.0, a); }`,
      [THREE.SrcAlphaFactor, THREE.OneMinusSrcAlphaFactor]);
    this.mErase = mk(`${HEAD} void main(){ float a = texture2D(uMap, vUv).g * vA; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`,
      [THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor]);

    this.stampMesh = new THREE.Mesh(geo, this.mColor); this.stampMesh.frustumCulled = false;
    this.stampScene = new THREE.Scene(); this.stampScene.add(this.stampMesh);

    // passes de tela cheia
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene(); this.quadScene.add(this.quad);
    const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const pass = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
    this.copyMat = pass('uniform sampler2D uMap; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uMap, vUv); }',
      { uMap: { value: null } }, { blending: THREE.NoBlending });
    this.recolorMat = pass(`uniform sampler2D uMap; uniform vec3 uColor; varying vec2 vUv;
      void main(){ float a = texture2D(uMap, vUv).a; gl_FragColor = vec4(uColor * a, a); }`,
      { uMap: { value: null }, uColor: { value: new THREE.Vector3() } }, { blending: THREE.NoBlending });
    const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
    const fillFrag = body => `uniform vec3 uColor; uniform vec2 uWall, uCenter; uniform float uRadius, uTime; varying vec2 vUv; ${NOISE}
      void main(){ vec2 p = vUv * uWall; vec2 d = p - uCenter; d.y *= d.y < 0.0 ? 0.8 : 1.15;
        float e = (n(p * 5.0) - 0.5) * 0.28 + (n(p * 17.0) - 0.5) * 0.09 + n(vec2(p.x * 11.0, 0.0)) * 0.22 * step(d.y, 0.0);
        float a = 1.0 - smoothstep(uRadius - 0.03, uRadius + 0.02, length(d) - e); if (a <= 0.001) discard; ${body} }`;
    const fu = () => ({ uColor: { value: new THREE.Vector3() }, uWall: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector2() }, uRadius: { value: 0 }, uTime: { value: 0 } });
    this.fillColor = pass(fillFrag('gl_FragColor = vec4(uColor * a, a);'), fu(), {
      transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.fillData = pass(fillFrag('gl_FragColor = vec4(uTime, 0.5 + (n(p * vec2(3.0, 40.0)) - 0.5) * 0.25, 0.0, a);'), fu(), {
      transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

    // medição de cobertura
    this.covRT = new THREE.WebGLRenderTarget(96, 48, { depthBuffer: false });
    this.covMat = pass(`uniform sampler2D uMap; varying vec2 vUv; uniform vec2 uStep;
      void main(){ float s = 0.0;
        for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++)
          s += step(0.3, texture2D(uMap, vUv + (vec2(i, j) - 1.5) / 4.0 * uStep).a);
        gl_FragColor = vec4(s / 16.0); }`, { uMap: { value: null }, uStep: { value: new THREE.Vector2(1 / 96, 1 / 48) } }, { blending: THREE.NoBlending });
    this.covBuf = new Uint8Array(96 * 48 * 4);

    this.undoStack = [];
    this.pool = [];
  }

  _render(scene, target) {
    const r = this.r, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(target); r.render(scene, this.cam); r.setRenderTarget(null);
    r.autoClear = auto;
  }
  _rt(w, h, type) {
    const rt = new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this._clear(rt);
    return rt;
  }
  _clear(rt) {
    const r = this.r, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha();
    r.setClearColor(0x000000, 0); r.setRenderTarget(rt); r.clear(true, false, false); r.setRenderTarget(null);
    r.setClearColor(c, a);
  }
  _copy(src, dst) {
    this.copyMat.uniforms.uMap.value = src.texture;
    this.quad.material = this.copyMat;
    this._render(this.quadScene, dst);
  }

  createWall(w, h, excluded = []) {
    const ppm = Math.min(256, 2048 / w);
    const tw = Math.round(w * ppm), th = Math.round(h * ppm);
    return {
      w, h, excluded, tw, th,
      color: this._rt(tw, th, THREE.UnsignedByteType),
      data: this._rt(tw >> 1, th >> 1, THREE.HalfFloatType),
      used: new Set(), pct: 0, dirty: false, done: false,
    };
  }

  // stamps: [{x, y, rot, w, h, a}] em metros
  stamp(wall, stamps, tip, rgb, erase = false) {
    for (let i = 0; i < stamps.length; i += MAX) {
      const n = Math.min(MAX, stamps.length - i);
      for (let k = 0; k < n; k++) {
        const s = stamps[i + k];
        this.iPos.setXYZW(k, s.x, s.y, s.rot, s.a);
        this.iSize.setXY(k, s.w, s.h);
      }
      this.iPos.needsUpdate = this.iSize.needsUpdate = true;
      this.geo.instanceCount = n;
      const passes = erase ? [[this.mErase, wall.color]] : [[this.mColor, wall.color], [this.mData, wall.data]];
      for (const [m, rt] of passes) {
        m.uniforms.uMap.value = this.tips[tip];
        m.uniforms.uWall.value.set(wall.w, wall.h);
        if (rgb) m.uniforms.uColor.value.copy(rgb);
        m.uniforms.uTime.value = this.time;
        this.stampMesh.material = m;
        this._render(this.stampScene, rt);
      }
    }
    wall.dirty = true;
  }

  fill(wall, x, y, radius, rgb) {
    for (const [m, rt] of [[this.fillColor, wall.color], [this.fillData, wall.data]]) {
      const u = m.uniforms;
      u.uColor.value.copy(rgb); u.uWall.value.set(wall.w, wall.h); u.uCenter.value.set(x, y);
      u.uRadius.value = radius; u.uTime.value = this.time;
      this.quad.material = m;
      this._render(this.quadScene, rt);
    }
    wall.dirty = true;
  }

  // ---------- desfazer ----------
  snapshot(wall) {
    let i = this.pool.findIndex(p => p.tw === wall.tw && p.th === wall.th);
    const s = i >= 0 ? this.pool.splice(i, 1)[0] : {
      tw: wall.tw, th: wall.th,
      color: this._rt(wall.tw, wall.th, THREE.UnsignedByteType),
      data: this._rt(wall.tw >> 1, wall.th >> 1, THREE.HalfFloatType),
    };
    this._copy(wall.color, s.color); this._copy(wall.data, s.data);
    s.wall = wall; s.used = new Set(wall.used);
    return s;
  }
  pushUndo(step) {
    if (!step.length) return;
    this.undoStack.push(step);
    while (this.undoStack.length > 8) this.pool.push(...this.undoStack.shift());
    while (this.pool.length > 6) { const p = this.pool.shift(); p.color.dispose(); p.data.dispose(); }
  }
  undo() {
    const step = this.undoStack.pop();
    if (!step) return false;
    for (const s of step) {
      this._copy(s.color, s.wall.color); this._copy(s.data, s.wall.data);
      s.wall.used = new Set(s.used); s.wall.dirty = true;
      this.pool.push(s);
    }
    return true;
  }

  recolor(walls, rgb, name) {
    const step = [];
    for (const w of walls) {
      if (!w.used.size) continue;
      const s = this.snapshot(w); step.push(s);
      this.recolorMat.uniforms.uMap.value = s.color.texture;
      this.recolorMat.uniforms.uColor.value.copy(rgb);
      this.quad.material = this.recolorMat;
      this._render(this.quadScene, w.color);
      w.used = new Set([name]); w.dirty = true;
    }
    this.pushUndo(step);
    return step.length;
  }

  clear(walls) {
    const step = [];
    for (const w of walls) {
      if (!w.used.size) continue;
      step.push(this.snapshot(w));
      this._clear(w.color); this._clear(w.data);
      w.used = new Set(); w.dirty = true;
    }
    this.pushUndo(step);
  }

  measure(wall) {
    this.covMat.uniforms.uMap.value = wall.color.texture;
    this.quad.material = this.covMat;
    this._render(this.quadScene, this.covRT);
    this.r.readRenderTargetPixels(this.covRT, 0, 0, 96, 48, this.covBuf);
    let sum = 0, tot = 0;
    for (let j = 0; j < 48; j++) {
      const y = (j + 0.5) / 48 * wall.h;
      for (let i = 0; i < 96; i++) {
        const x = (i + 0.5) / 96 * wall.w;
        if (wall.excluded.some(e => x > e[0] && x < e[0] + e[2] && y > e[1] && y < e[1] + e[3])) continue;
        sum += this.covBuf[(j * 96 + i) * 4] / 255; tot++;
      }
    }
    wall.pct = sum / tot;
    wall.dirty = false;
    return wall.pct;
  }
}

// ---------- material da parede: gesso + tinta úmida que seca ----------
export function makeWallMaterial(wall, base, plaster, uNow) {
  const nor = plaster.clone();
  nor.repeat.set(wall.w / 1.6, wall.h / 1.6); nor.wrapS = nor.wrapT = THREE.RepeatWrapping; nor.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.92, normalMap: nor, normalScale: new THREE.Vector2(0.45, 0.45) });
  const uniforms = {
    uPaint: { value: wall.color.texture }, uData: { value: wall.data.texture }, uNow,
    uTexel: { value: new THREE.Vector2(1 / wall.tw, 1 / wall.th) },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'varying vec2 vPaintUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPaintUv = uv;');
    sh.fragmentShader = `varying vec2 vPaintUv; uniform sampler2D uPaint, uData; uniform float uNow; uniform vec2 uTexel;\n` +
      sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec4 pt = texture2D(uPaint, vPaintUv);
          vec4 pd = texture2D(uData, vPaintUv);
          float cov = smoothstep(0.05, 0.55, pt.a);
          float wet = cov * clamp(1.0 - (uNow - pd.r) / 9.0, 0.0, 1.0);
          vec3 pc = pt.rgb / max(pt.a, 0.001);
          pc = pow(pc, vec3(2.2)) * (1.0 + (pd.g - 0.5) * 0.16 * (0.35 + wet)) * (1.0 - 0.14 * wet);
          diffuseColor.rgb = mix(diffuseColor.rgb, pc, cov);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, mix(0.7, 0.16, wet), cov);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {
            float hL = texture2D(uPaint, vPaintUv - vec2(uTexel.x * 2.0, 0.0)).a, hR = texture2D(uPaint, vPaintUv + vec2(uTexel.x * 2.0, 0.0)).a;
            float hD = texture2D(uPaint, vPaintUv - vec2(0.0, uTexel.y * 2.0)).a, hU = texture2D(uPaint, vPaintUv + vec2(0.0, uTexel.y * 2.0)).a;
            float gA = texture2D(uData, vPaintUv + uTexel * 2.0).g - texture2D(uData, vPaintUv - uTexel * 2.0).g;
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
            vec2 dux = dFdx(vPaintUv), duy = dFdy(vPaintUv);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
            float det = dot(dpx, r1);
            vec3 T = (r1 * dux.x + r2 * duy.x) * sign(det), B = (r1 * dux.y + r2 * duy.y) * sign(det);
            T = normalize(T); B = normalize(B);
            vec2 g = vec2(hR - hL, hU - hD) * (0.22 + 0.5 * wet) + vec2(gA) * cov * (0.12 + 0.25 * wet);
            normal = normalize(normal - T * g.x - B * g.y);
          }`);
  };
  m.customProgramCacheKey = () => 'coral-wall';
  return m;
}
