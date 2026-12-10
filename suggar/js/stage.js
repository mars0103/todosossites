// Palco WebGL: compõe a cena renderizada (Cycles) com os produtos oficiais recortados.
// Coordenadas de mundo = pixels da imagem base (x para a direita, y para baixo; o y do three é -py).
import * as THREE from 'three';

const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut3 = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const PRODUCT_VS = /* glsl */`
varying vec2 vUv; varying float vWX;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PRODUCT_FS = /* glsl */`
uniform sampler2D map; uniform float uOpacity; uniform float uSweep; uniform vec3 uTint; uniform float uShadeBot;
uniform float uWipe; uniform float uWipeDir; uniform float uWipeOn; uniform float uLift;
varying vec2 vUv; varying float vWX;
void main(){
  vec4 t = texture2D(map, vUv);
  vec3 c = t.rgb; float a = t.a;
  float g = mix(uShadeBot, 1.0, smoothstep(0.0, 0.9, vUv.y));
  c *= uTint * g;
  c += uLift * a;
  float d = (vUv.x * 0.72 + vUv.y * 0.38) - uSweep;
  c += exp(-d * d * 160.0) * 0.20 * a;
  if (uWipeOn > 0.5) {
    float side = (vWX - uWipe) * uWipeDir;
    float m = 1.0 - smoothstep(-5.0, 1.0, side);
    float edge = exp(-pow(side / 9.0, 2.0));
    c = c * m + vec3(0.78, 0.93, 1.0) * edge * a * 0.9;
    a *= max(m, edge * 0.85);
  }
  gl_FragColor = vec4(c, a) * uOpacity;
}`;
const SHADOW_FS = /* glsl */`
uniform sampler2D map; uniform float uOpacity; varying vec2 vUv;
void main(){ vec3 s = texture2D(map, vUv).rgb; gl_FragColor = vec4(mix(vec3(1.0), s, uOpacity), 1.0); }`;
const BASIC_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const CONE_FS = /* glsl */`
uniform float uOn; uniform float uTime; uniform vec3 uCol; varying vec2 vUv;
void main(){
  float y = 1.0 - vUv.y;                         // 0 no depurador, 1 na mesa do fogão
  float x = (vUv.x - 0.5) * 2.0;
  float w = mix(0.62, 1.0, y);
  float edge = 1.0 - smoothstep(w * 0.72, w, abs(x));
  float fall = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.55, 1.0, y)) + smoothstep(0.88, 1.0, y) * 0.9;
  float flick = 0.96 + 0.04 * sin(uTime * 2.1);
  float a = edge * fall * 0.17 * uOn * flick;
  gl_FragColor = vec4(uCol * a, a);
}`;
const GLOW_FS = /* glsl */`
uniform float uOn; uniform float uTime; uniform vec3 uCol; varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * 2.0;
  float r = max(abs(p.x), abs(p.y) * 1.08);
  float a = (1.0 - smoothstep(0.55, 1.0, r)) * (0.55 + 0.45 * smoothstep(1.0, 0.0, vUv.y));
  a *= (0.92 + 0.08 * sin(uTime * 3.0)) * uOn;
  gl_FragColor = vec4(uCol * a, a);
}`;
const PARTICLE_VS = /* glsl */`
attribute float aLife; attribute float aSize; varying float vLife; uniform float uScale;
void main(){ vLife = aLife; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale; }`;
const PARTICLE_FS = /* glsl */`
uniform vec3 uCol; uniform float uAlpha; varying float vLife;
void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p,p); if (d > 1.0) discard;
  float a = (1.0 - d) * (1.0 - d) * sin(clamp(vLife,0.0,1.0) * 3.14159) * uAlpha; gl_FragColor = vec4(uCol * a, a); }`;

class Particles {
  constructor(n, color, alpha, additive) {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.life = new Float32Array(n); this.speed = new Float32Array(n); this.size = new Float32Array(n);
    this.life.fill(2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uCol: { value: new THREE.Color(color) }, uAlpha: { value: alpha }, uScale: { value: 1 } },
      blending: additive ? THREE.AdditiveBlending : THREE.CustomBlending,
    });
    if (!additive) { this.mat.blendSrc = THREE.OneFactor; this.mat.blendDst = THREE.OneMinusSrcAlphaFactor; }
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.position.z = 5;
    this.cursor = 0;
  }
  spawn(x, y, vx, vy, size, speed) {
    const i = this.cursor; this.cursor = (this.cursor + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = -y; this.v[i * 3] = vx; this.v[i * 3 + 1] = -vy;
    this.life[i] = 0; this.size[i] = size; this.speed[i] = speed;
  }
  update(dt, field) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] >= 1) continue;
      this.life[i] += dt * this.speed[i];
      if (field) field(this.p, this.v, i, dt);
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt;
      this.v[i * 3] *= 0.985; this.v[i * 3 + 1] *= 0.985;
    }
    const g = this.obj.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aLife.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }
}

export class Stage {
  constructor(canvas, scene) {
    this.S = scene;
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; // composição 1:1 em espaço de tela (como CSS)
    this.r.setClearColor(0x0d1a30, 1);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.r.setPixelRatio(this.dpr);
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
    this.cam.position.z = 50;
    this.view = { cx: scene.W / 2, cy: scene.H / 2, z: 0.3 };   // estado lógico da câmera
    this.vw = 1; this.vh = 1;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    this.shake = 0; this.time = 0;
    this.slots = {};           // slotId -> { mesh, shadow, variant }
    this.shadowTex = {};
    this.tl = [];              // tweens ativos
    this.loader = new THREE.TextureLoader();
    this.fx = {};
    this.drift = 1;
    this.onFrame = null;
    this._buildFx();
    window.addEventListener('pointermove', e => {
      this.mouse.x = (e.clientX / innerWidth) * 2 - 1; this.mouse.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.last = performance.now();
    this.frameTimes = [];
    const loop = now => { this._frame(now); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  tex(url, premult = false) {
    // texturas de produto ficam em cache: trocar de volta para uma variante não reenvia a imagem à GPU
    this._tc = this._tc || new Map();
    const key = url + '|' + premult;
    if (this._tc.has(key)) return this._tc.get(key);
    const pr = this._texLoad(url, premult);
    this._tc.set(key, pr); pr.catch(() => this._tc.delete(key));
    return pr;
  }
  _texLoad(url, premult) {
    return new Promise((res, rej) => {
      this.loader.load(url, t => {
        t.colorSpace = THREE.NoColorSpace;
        t.premultiplyAlpha = premult;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.anisotropy = this.r.capabilities.getMaxAnisotropy();
        t.needsUpdate = true;
        this.r.initTexture(t);
        res(t);
      }, undefined, rej);
    });
  }

  async loadBase(url) {
    const t = await this.tex(url);
    const g = new THREE.PlaneGeometry(this.S.W, this.S.H);
    const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, depthTest: false, depthWrite: false });
    this.bg = new THREE.Mesh(g, m);
    this.bg.position.set(this.S.W / 2, -this.S.H / 2, 0);
    this.bg.renderOrder = 0;
    this.scene.add(this.bg);
    return t;
  }

  // ---------------------------------------------------------------- viewport / câmera
  resize() {
    this.vw = innerWidth; this.vh = innerHeight;
    this.r.setSize(this.vw, this.vh, false);
    this.canvas.style.width = this.vw + 'px'; this.canvas.style.height = this.vh + 'px';
    Object.assign(this.cam, { left: -this.vw / 2, right: this.vw / 2, top: this.vh / 2, bottom: -this.vh / 2 });
    this.cam.updateProjectionMatrix();
    if (this.onResize) this.onResize();
  }
  coverZoom() { return Math.max(this.vw / this.S.W, this.vh / this.S.H); }
  // enquadra um retângulo da imagem numa área da tela (l,t,r,b em px de tela)
  frameRect(rect, area) {
    const [x0, y0, x1, y1] = rect;
    const aw = area[2] - area[0], ah = area[3] - area[1];
    let z = Math.min(aw / (x1 - x0), ah / (y1 - y0));
    z = Math.max(z, this.coverZoom());
    const acx = (area[0] + area[2]) / 2, acy = (area[1] + area[3]) / 2;
    let cx = (x0 + x1) / 2 - (acx - this.vw / 2) / z;
    let cy = (y0 + y1) / 2 - (acy - this.vh / 2) / z;
    return this.clampView({ cx, cy, z });
  }
  clampView(v) {
    const hw = this.vw / 2 / v.z, hh = this.vh / 2 / v.z;
    v.cx = clamp(v.cx, hw, this.S.W - hw); v.cy = clamp(v.cy, hh, this.S.H - hh);
    return v;
  }
  overviewView() {
    const z = this.coverZoom() * 1.0;
    return this.clampView({ cx: this.S.W * 0.5, cy: this.S.H * 0.47, z });
  }
  flyTo(target, dur = 1.5) {
    const from = { ...this.view };
    const dist = Math.hypot(target.cx - from.cx, target.cy - from.cy) * Math.min(from.z, target.z);
    const dip = clamp(dist / Math.max(this.vw, 1) * 0.55, 0, 0.42);
    this._fly && (this._fly.cancel = true);
    return new Promise(res => {
      const f = { t0: this.time, dur, from, target, dip, res };
      this._fly = f;
    });
  }
  setView(v) { this.view = { ...v }; this._fly = null; }
  worldToScreen(px, py) {
    const v = this.rv || this.view;
    return [(px - v.cx) * v.z + this.vw / 2, (py - v.cy) * v.z + this.vh / 2];
  }

  // ---------------------------------------------------------------- produtos
  _productMat(tex) {
    const m = new THREE.ShaderMaterial({
      vertexShader: PRODUCT_VS, fragmentShader: PRODUCT_FS, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        map: { value: tex }, uOpacity: { value: 1 }, uSweep: { value: -2 }, uTint: { value: new THREE.Vector3(1, 0.975, 0.94) },
        uShadeBot: { value: 0.86 }, uWipe: { value: 0 }, uWipeDir: { value: 1 }, uWipeOn: { value: 0 }, uLift: { value: 0 },
      },
      blending: THREE.CustomBlending,
    });
    m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    return m;
  }
  productRect(slotId, v, img) {
    const s = this.S.slots[slotId];
    const w = v.w * s.ppm;
    const h = w * img.height / img.width;
    const x0 = s.anchor[0] - w / 2;
    const y0 = s.base === 'top' ? s.anchor[1] : s.anchor[1] - h;
    return [x0, y0, x0 + w, y0 + h];
  }
  async shadow(id) {
    if (!this.shadowTex[id]) this.shadowTex[id] = this.tex(`assets/shadow/${id}.webp`);
    return this.shadowTex[id];
  }
  _shadowMesh(tex, id) {
    const r = this.S.shadows[id];
    const m = new THREE.ShaderMaterial({
      vertexShader: BASIC_VS, fragmentShader: SHADOW_FS, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { map: { value: tex }, uOpacity: { value: 0 } }, blending: THREE.CustomBlending,
    });
    m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.SrcColorFactor;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]), m);
    mesh.position.set((r[0] + r[2]) / 2, -(r[1] + r[3]) / 2, 1);
    mesh.renderOrder = 1;
    return mesh;
  }

  // anim: 'drop' | 'rise' | 'wipe' | 'none'
  // compila os programas de produto/sombra e sobe a textura antes do primeiro encaixe (evita tranco)
  async warm(texUrl, shadowId) {
    const [tex, stex] = await Promise.all([this.tex(texUrl, true), this.shadow(shadowId)]);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this._productMat(tex));
    const sh = this._shadowMesh(stex, shadowId);
    // desenhados de verdade (fora da tela, transparentes) para o driver terminar a compilação agora
    mesh.position.set(-1e5, 0, 0); sh.position.set(-1e5, 0, 0);
    mesh.frustumCulled = sh.frustumCulled = false; mesh.material.uniforms.uOpacity.value = 0;
    this.scene.add(mesh); this.scene.add(sh);
    this.r.compile(this.scene, this.cam);
    this.r.render(this.scene, this.cam);
    this.scene.remove(mesh); this.scene.remove(sh);
    mesh.geometry.dispose(); sh.geometry.dispose(); // material fica: mantém o programa compilado vivo
  }

  async place(slotId, v, texUrl, shadowId, anim = 'drop') {
    const [tex, stex] = await Promise.all([this.tex(texUrl, true), this.shadow(shadowId)]);
    const img = tex.image;
    const rect = this.productRect(slotId, v, img);
    const w = rect[2] - rect[0], h = rect[3] - rect[1];
    const mat = this._productMat(tex);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const base = { x: (rect[0] + rect[2]) / 2, y: -(rect[1] + rect[3]) / 2 };
    mesh.position.set(base.x, base.y, 2 + (slotId === 'hood' ? 0.2 : 0));
    mesh.renderOrder = slotId === 'hood' ? 3 : 2;
    const sh = this._shadowMesh(stex, shadowId);
    this.scene.add(sh); this.scene.add(mesh);
    const prev = this.slots[slotId];
    this.slots[slotId] = { mesh, shadow: sh, v, rect, base };
    if (slotId === 'tanq') this.fx.tanqBase = base;
    const done = [];
    if (anim === 'wipe' && prev) {
      // troca de variante: varredura com linha de luz
      const L = Math.min(rect[0], prev.rect[0]) - 20, R = Math.max(rect[2], prev.rect[2]) + 20;
      mat.uniforms.uWipeOn.value = 1; mat.uniforms.uWipeDir.value = 1; mat.uniforms.uWipe.value = L;
      const pm = prev.mesh.material; pm.uniforms.uWipeOn.value = 1; pm.uniforms.uWipeDir.value = -1;
      pm.uniforms.uWipe.value = L;
      sh.material.uniforms.uOpacity.value = 0;
      done.push(this.tween(0.75, t => {
        const x = lerp(L, R, easeIO(t));
        mat.uniforms.uWipe.value = x; pm.uniforms.uWipe.value = x;
        sh.material.uniforms.uOpacity.value = t; prev.shadow.material.uniforms.uOpacity.value = 1 - t;
      }).then(() => { mat.uniforms.uWipeOn.value = 0; this._dispose(prev); }));
    } else {
      if (prev) this.remove(slotId, prev);
      if (anim === 'none') { sh.material.uniforms.uOpacity.value = 1; }
      else {
        const fromUp = anim !== 'rise';
        const off = fromUp ? h * 0.55 + 140 : -(h * 2.2 + 60);
        mesh.position.y = base.y + off;
        mat.uniforms.uOpacity.value = 0;
        const dur = fromUp ? 0.62 : 0.8;
        done.push(this.tween(dur, t => {
          const e = fromUp ? t * t * t : easeOut3(t);
          mesh.position.y = base.y + off * (1 - e);
          mat.uniforms.uOpacity.value = clamp(t * 3.5, 0, 1);
          sh.material.uniforms.uOpacity.value = clamp((t - 0.55) / 0.45, 0, 1) * 0.92;
          mesh.scale.y = fromUp ? 1 + 0.05 * t * (1 - t) * 4 * (t < 1 ? 1 : 0) : 1;
        }).then(() => {
          // pouso: achata e volta, sombra assenta, poeira e tremida
          this.impact(slotId, rect, fromUp);
          return this.tween(0.5, t => {
            const k = Math.sin(t * Math.PI) * (1 - t) * (fromUp ? 0.035 : 0.012);
            mesh.scale.y = 1 - k; mesh.scale.x = 1 + k * 0.6;
            mesh.position.y = base.y - (fromUp ? (h * k) / 2 : -(h * k) / 2);
            sh.material.uniforms.uOpacity.value = 0.92 + 0.08 * t;
          });
        }));
      }
    }
    await Promise.all(done);
    mesh.scale.set(1, 1, 1); mesh.position.y = base.y;
    this.sweep(slotId);
    return rect;
  }
  sweep(slotId) {
    const s = this.slots[slotId]; if (!s) return;
    const u = s.mesh.material.uniforms.uSweep;
    return this.tween(1.1, t => { u.value = lerp(-0.4, 1.5, easeIO(t)); }).then(() => { u.value = -2; });
  }
  remove(slotId, which) {
    const s = which || this.slots[slotId]; if (!s) return;
    if (!which) delete this.slots[slotId];
    const m = s.mesh, sh = s.shadow;
    this.tween(0.35, t => {
      m.material.uniforms.uOpacity.value = 1 - t; sh.material.uniforms.uOpacity.value = 1 - t;
      m.position.y = s.base.y + t * 40;
    }).then(() => this._dispose(s));
  }
  _dispose(s) {
    this.scene.remove(s.mesh); this.scene.remove(s.shadow);
    s.mesh.geometry.dispose(); s.mesh.material.dispose(); s.shadow.geometry.dispose(); s.shadow.material.dispose();
  }
  impact(slotId, rect, strong) {
    const [x0, , x1, y1] = rect;
    if (slotId === 'hood') { this.shake = 0.4; return; }
    this.shake = strong ? 1 : 0.5;
    const n = slotId === 'oven' ? 26 : 46;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side > 0 ? x1 - 4 : x0 + 4;
      this.fx.dust.spawn(x + (Math.random() - 0.5) * 30, y1 - Math.random() * 8,
        side * (60 + Math.random() * 160), -(10 + Math.random() * 60), 10 + Math.random() * 26, 0.9 + Math.random() * 0.8);
    }
  }

  // ---------------------------------------------------------------- efeitos
  _buildFx() {
    const mk = (fs, col) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: BASIC_VS, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false,
        blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(col) } },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.visible = false; mesh.renderOrder = 4; mesh.position.z = 4;
      this.scene.add(mesh); return mesh;
    };
    this.fx.cone = mk(CONE_FS, '#fff1d6');
    this.fx.ovenGlow = mk(GLOW_FS, '#ff8a2a');
    this.fx.dust = new Particles(160, '#b9a690', 0.55, false);
    this.fx.steam = new Particles(220, '#ffffff', 0.16, true);
    this.fx.bubbles = new Particles(120, '#cdeffd', 0.35, true);
    for (const p of [this.fx.dust, this.fx.steam, this.fx.bubbles]) { p.obj.renderOrder = 5; this.scene.add(p.obj); }
    this.fx.hoodOn = 0; this.fx.hoodT = 0; this.fx.ovenOn = 0; this.fx.ovenT = 0; this.fx.agitate = 0;
  }
  setHood(on) { this.fx.hoodT = on ? 1 : 0; }
  setOven(on, rectN) { this.fx.ovenT = on ? 1 : 0; if (rectN) this.fx.ovenRect = rectN; }
  setAgitate(level) { this.fx.agitate = level; }

  _updateFx(dt) {
    const f = this.fx;
    f.hoodOn = lerp(f.hoodOn, f.hoodT, 1 - Math.exp(-dt * 4));
    f.ovenOn = lerp(f.ovenOn, f.ovenT, 1 - Math.exp(-dt * 3));
    const hood = this.slots.hood, cook = this.slots.cooker, oven = this.slots.oven, tq = this.slots.tanq;
    // cone de luz do depurador até a mesa do fogão
    if (hood && f.hoodOn > 0.003) {
      const [x0, , x1, y1] = hood.rect;
      const yb = cook ? cook.rect[1] + 30 : this.S.slots.cooker.anchor[1] - 0.9 * this.S.slots.cooker.ppm;
      const c = f.cone; c.visible = true;
      c.scale.set((x1 - x0) * 1.05, yb - y1, 1); c.position.set((x0 + x1) / 2, -(y1 + yb) / 2, 4);
      c.material.uniforms.uOn.value = f.hoodOn; c.material.uniforms.uTime.value = this.time;
      // vapor subindo da mesa e sendo puxado
      if (cook && Math.random() < f.hoodOn * 0.9) {
        const [cx0, cy0, cx1] = cook.rect;
        const x = lerp(cx0 + 40, cx1 - 40, Math.random());
        f.steam.spawn(x, cy0 + 20, (Math.random() - 0.5) * 20, -(40 + Math.random() * 30), 40 + Math.random() * 50, 0.35 + Math.random() * 0.2);
      }
    } else f.cone.visible = false;
    const hx = hood ? (hood.rect[0] + hood.rect[2]) / 2 : 0, hy = hood ? -hood.rect[3] : 0;
    f.steam.update(dt, hood && f.hoodOn > 0.05 ? (p, v, i, d) => {
      const dx = hx - p[i * 3], dy = hy - p[i * 3 + 1];
      v[i * 3] += dx * 0.9 * d * f.hoodOn; v[i * 3 + 1] += (dy > 0 ? 30 : -60) * d;
    } : null);
    // brilho do forno
    if (oven && f.ovenOn > 0.003) {
      const r = oven.rect, n = f.ovenRect || [0.04, 0.1, 0.74, 0.74];
      const g = f.ovenGlow; g.visible = true;
      const w = r[2] - r[0], h = r[3] - r[1];
      g.scale.set(w * (n[2] - n[0]), h * (n[3] - n[1]), 1);
      g.position.set(r[0] + w * (n[0] + n[2]) / 2, -(r[1] + h * (n[1] + n[3]) / 2), 4);
      g.material.uniforms.uOn.value = f.ovenOn * 0.55; g.material.uniforms.uTime.value = this.time;
    } else f.ovenGlow.visible = false;
    // tanquinho: vibração na agitação + bolhinhas no tampo
    if (tq) {
      const a = f.agitate;
      tq.mesh.position.x = tq.base.x + (a > 0 ? Math.sin(this.time * 46) * 0.9 * a : 0);
      if (a > 0 && Math.random() < 0.5 * a) {
        const [x0, y0, x1] = tq.rect;
        f.bubbles.spawn(lerp(x0 + 50, x1 - 50, Math.random()), y0 + 30, (Math.random() - 0.5) * 30, -(20 + Math.random() * 40), 8 + Math.random() * 12, 0.7);
      }
    }
    f.dust.update(dt, (p, v, i, d) => { v[i * 3 + 1] += 18 * d; });
    f.bubbles.update(dt);
    const sc = this.view.z * this.dpr;
    for (const p of [f.dust, f.steam, f.bubbles]) p.mat.uniforms.uScale.value = sc;
  }

  // ---------------------------------------------------------------- tweens
  tween(dur, fn) {
    return new Promise(res => this.tl.push({ t0: this.time, dur, fn, res }));
  }

  _frame(now) {
    const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
    this.frameTimes.push(now);
    if (this.frameTimes.length > 600) this.frameTimes.shift();
    this.time += dt;
    if (this.paused) return; // a vitrine cobre a cena inteira: não desenha
    for (let i = this.tl.length - 1; i >= 0; i--) {
      const a = this.tl[i]; const t = clamp((this.time - a.t0) / a.dur, 0, 1);
      a.fn(t); if (t >= 1) { this.tl.splice(i, 1); a.res(); }
    }
    const f = this._fly;
    if (f) {
      const t = clamp((this.time - f.t0) / f.dur, 0, 1), e = easeIO(t);
      const lz = lerp(Math.log(f.from.z), Math.log(f.target.z), e) - f.dip * Math.sin(Math.PI * t);
      this.view = { cx: lerp(f.from.cx, f.target.cx, e), cy: lerp(f.from.cy, f.target.cy, e), z: Math.exp(lz) };
      if (t >= 1) { this._fly = null; this.view = { ...f.target }; f.res(); }
    }
    // câmera "viva": paralaxe do mouse, respiração lenta, tremida de impacto
    this.mouse.sx = lerp(this.mouse.sx, this.mouse.x, 1 - Math.exp(-dt * 2.5));
    this.mouse.sy = lerp(this.mouse.sy, this.mouse.y, 1 - Math.exp(-dt * 2.5));
    this.shake = Math.max(0, this.shake - dt * 3.2);
    const v = this.view, d = this.drift;
    const amp = 9 / v.z * d;
    const sh = this.shake * this.shake;
    const rv = this.clampView({
      cx: v.cx + this.mouse.sx * amp + Math.sin(this.time * 0.21) * 5 / v.z * d,
      cy: v.cy + this.mouse.sy * amp * 0.6 + Math.sin(this.time * 47) * sh * 3.2 / v.z,
      z: v.z * (1 + Math.sin(this.time * 0.13) * 0.004 * d + sh * 0.006),
    });
    this.rv = rv;
    this.cam.position.set(rv.cx, -rv.cy, 50); this.cam.zoom = rv.z; this.cam.updateProjectionMatrix();
    this._updateFx(dt);
    this.r.render(this.scene, this.cam);
    if (this.onFrame) this.onFrame(dt);
  }

  // ---------------------------------------------------------------- exportar imagem da cena inteira
  snapshot(w = 3200) {
    const h = Math.round(w * this.S.H / this.S.W);
    const rt = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.NoColorSpace, samples: 4 });
    const cam = new THREE.OrthographicCamera(0, this.S.W, 0, -this.S.H, -100, 100); cam.position.z = 50;
    const prevVis = [this.fx.steam.obj.visible, this.fx.dust.obj.visible, this.fx.bubbles.obj.visible];
    this.fx.dust.obj.visible = false; this.fx.bubbles.obj.visible = false;
    this.r.setPixelRatio(1);
    this.r.setRenderTarget(rt); this.r.render(this.scene, cam); this.r.setRenderTarget(null);
    this.r.setPixelRatio(this.dpr);
    [this.fx.steam.obj.visible, this.fx.dust.obj.visible, this.fx.bubbles.obj.visible] = prevVis;
    const buf = new Uint8Array(w * h * 4);
    this.r.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    rt.dispose();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); const id = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) id.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    ctx.putImageData(id, 0, 0);
    this.resize();
    return c;
  }

  fpsStats() {
    const t = this.frameTimes; const d = [];
    for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]);
    d.sort((a, b) => a - b);
    const q = p => d[Math.min(d.length - 1, Math.floor(d.length * p))];
    return { n: d.length, p50: q(0.5), p95: q(0.95), p99: q(0.99) };
  }
}
