// Cena 3D (Three.js r160): balcão, tábua, manga, pote. Renderiza sob demanda.
import * as THREE from 'three';
import gsap from 'gsap';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Particles } from './fx.js';
import { Mango, CUT_Z } from './mango.js';
import { Pot } from './pot.js';
import { woodTexture, clothTexture, blobTexture } from './textures.js';
import { SIZES, MANGAS } from './config.js';
import { MG, stripGeometry } from './geo.js';
import { secondsFor } from './layers.js';
import { CALDAS, TEMPEROS, COBERTURAS } from './config.js';

const FOV = 30;
const VIEWS = {
  intro:   { tx: 0, ty: 1.5, hw: 3.6, hh: 3.0, elev: 0.2, shift: -0.17 },
  manga:   { tx: 0, ty: 1.9, hw: 2.1, hh: 2.2, elev: 0.2, shift: 0 },
  peel:    { tx: 0, ty: 1.9, hw: 2.1, hh: 2.2, elev: 0.2, shift: 0 },
  cut:     { tx: 0, ty: 1.9, hw: 2.2, hh: 2.2, elev: 0.18, shift: 0 },
  pot:     { tx: 0, ty: 1.55, hw: 4.3, hh: 2.3, elev: 0.22, shift: 0 },
  build:   { tx: 0, ty: 1.55, hw: 2.6, hh: 2.75, elev: 0.16, shift: 0 },
  summary: { tx: 0, ty: 1.6, hw: 2.6, hh: 2.9, elev: 0.14, shift: 0 }
};

export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.cb = opts.cb || {}; this.inset = 0; this.step = 'intro';
    this.reduced = !!opts.reduced;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' }) || canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw new Error('no webgl');
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
    this.pr = Math.min(window.devicePixelRatio || 1, 1.5); this.renderer.setPixelRatio(this.pr);
    this.renderer.setClearColor(0x000000, 0); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const key = new THREE.DirectionalLight(0xfff0d6, 1.5); key.position.set(3.5, 7, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xffb36b, 0.9); rim.position.set(-5, 3.5, -4); this.scene.add(rim);
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc27a34, 0.45));
    this.fx = new Particles(300, { gravity: -6 }); this.scene.add(this.fx.points);

    // balcão com toalha xadrez
    const cl = clothTexture();
    this.counter = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), new THREE.MeshStandardMaterial({ map: cl, roughness: 0.95 }));
    this.counter.rotation.x = -Math.PI / 2; this.counter.position.set(0, 0, 2); this.scene.add(this.counter);
    // tábua + espeto
    this.board = new THREE.Group(); this.scene.add(this.board);
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.6 });
    const bm = new THREE.Mesh(new RoundedBoxGeometry(3.7, 0.18, 2.5, 3, 0.06), wood); bm.position.y = 0.09; this.board.add(bm);
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.14, 0.34, 3, 0.05), wood); handle.position.set(2.15, 0.08, 0.2); this.board.add(handle);
    this.spike = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0xb98550, roughness: 0.7 })); this.spike.position.y = 0.42; this.board.add(this.spike);
    const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.07, 28), wood); sb.position.y = 0.2; this.board.add(sb);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshBasicMaterial({ map: blobTexture('60,28,8', 0.5), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.2; this.board.add(this.shadow);
    // manga
    this.mango = new Mango(this.fx); this.board.add(this.mango.group); this.mango.group.position.y = 1.58;
    this.mango.attachPeels(this.scene);
    // pote
    this.pot = new Pot(this.fx); this.scene.add(this.pot.group);
    this.potShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3), new THREE.MeshBasicMaterial({ map: blobTexture('60,28,8', 0.42), transparent: true, depthWrite: false }));
    this.potShadow.rotation.x = -Math.PI / 2; this.potShadow.position.y = 0.012; this.pot.group.add(this.potShadow);
    this.pot.onChange = this.mango.onChange = () => this.invalidate();
    this.pot.setSize(SIZES.M); this.pot.layers.attach(this.scene);
    this.view = { ...VIEWS.intro }; this.dirty = true; this.continuous = true; this.lastT = performance.now();
    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2(); this.drag = null; this.potYaw = 0;
    this.frameMs = 16; this.slow = 0; this.rendered = 0; this.ticks = 0;
    this.board.position.set(0, 0, 0); this.pot.group.visible = false; this.board.visible = false;
    this.bind(); this.resize();
    this._tick = (t, dtms) => this.tick(dtms / 1000); gsap.ticker.add(this._tick);
    this.setStep('intro', true);
  }
  async init() { await this.mango.load(); this.mango.onChange = () => this.invalidate(); this.invalidate(); }
  invalidate() { this.dirty = true; }

  /* ---------- tamanho, câmera ---------- */
  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect(); this.W = Math.max(2, Math.round(r.width)); this.H = Math.max(2, Math.round(r.height));
    this.renderer.setSize(this.W, this.H, false); this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
    this.camera.aspect = this.W / this.H; this.updateScale();
    if (!this.viewLock) Object.assign(this.view, this.viewFor(this.step)); this.applyView(); this.invalidate();
  }
  updateScale() {
    const s = (this.H * this.renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    this.fx.mat.uniforms.uScale.value = s; 
  }
  setInset(px) { this.inset = px; this.applyView(); this.invalidate(); }
  applyView() {
    const v = this.view, tf = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), vw = Math.max(200, this.W - this.inset), asp = vw / this.H;
    const dist = Math.max(v.hh / tf, v.hw / (tf * asp));
    this.camera.position.set(v.tx, v.ty + dist * Math.sin(v.elev), dist * Math.cos(v.elev));
    this.camera.lookAt(v.tx, v.ty, 0);
    this.camera.aspect = this.W / this.H;
    this.camera.setViewOffset(this.W, this.H, this.inset / 2 + (this.W * v.shift || 0), 0, this.W, this.H);
    this.camera.updateProjectionMatrix();
  }
  viewFor(name) {
    const v = { ...VIEWS[name] };
    if (this.mobile) {
      if (name === 'intro') Object.assign(v, { ty: 3.1, hw: 1.9, hh: 2.6, shift: 0 });
      if (name === 'pot') Object.assign(v, { hw: 4.6, hh: 2.6 });
      if (name !== 'intro') { v.hh *= 1.12; v.ty += 0.3; }
    }
    return v;
  }
  flyView(name, d = 1.2) {
    const to = this.viewFor(name); gsap.to(this.view, { ...to, duration: this.reduced ? 0.01 : d, ease: 'power3.inOut', onUpdate: () => { this.applyView(); this.invalidate(); } });
  }

  /* ---------- etapas ---------- */
  setStep(name, instant = false) {
    const prev = this.step; this.step = name; const dur = instant || this.reduced ? 0.01 : 1.1;
    this.flyView(name, instant ? 0.01 : 1.2);
    this.canvas.style.touchAction = (name === 'peel' || name === 'cut') ? 'none' : 'pan-y';
    this.continuous = name === 'intro' || name === 'manga' || name === 'peel';
    const showBoard = ['manga', 'peel', 'cut', 'pot'].includes(name), showPot = ['intro', 'pot', 'build', 'summary'].includes(name);
    // tábua
    if (showBoard) {
      if (!this.board.visible) { this.board.visible = true; this.board.position.set(prev === 'pot' ? -2.4 : 0, 0, 0); }
      gsap.to(this.board.position, { x: name === 'pot' ? -2.45 : 0, y: 0, duration: dur, ease: 'power3.inOut', onUpdate: () => this.invalidate() });
    } else if (this.board.visible) {
      gsap.to(this.board.position, { x: -7, duration: dur, ease: 'power3.in', onUpdate: () => this.invalidate(), onComplete: () => { this.board.visible = false; this.invalidate(); } });
    }
    // pote
    const g = this.pot.group;
    if (showPot) {
      if (!g.visible) { g.visible = true; g.position.set(name === 'intro' ? 0 : 7, name === 'intro' ? 0.0 : 0, 0); if (name === 'intro') g.position.y = -4; }
      gsap.to(g.position, { x: name === 'pot' ? 2.35 : 0, y: 0, duration: dur, ease: 'power3.inOut', onUpdate: () => this.invalidate() });
      gsap.to(g.rotation, { y: name === 'intro' ? g.rotation.y : 0, duration: dur, ease: 'power3.inOut' });
      if (name === 'build' || name === 'pot') this.pot.closeLid(false);
    } else if (g.visible) {
      gsap.to(g.position, { y: -4.5, duration: dur * 0.8, ease: 'power3.in', onUpdate: () => this.invalidate(), onComplete: () => { g.visible = false; this.invalidate(); } });
    }
    // lid
    if (name === 'summary') setTimeout(() => this.pot.closeLid(true, () => this.cb.lidClosed?.()), instant ? 0 : 700);
    if (name !== 'summary' && prev === 'summary') this.pot.closeLid(false);
    // mango
    const m = this.mango;
    if (name === 'manga' && prev !== 'manga') {
      m.reset(); m.group.visible = true; m.group.position.y = 5;
      gsap.to(m.group.position, { y: 1.58, duration: 1.0, ease: 'bounce.out', delay: 0.5, onUpdate: () => this.invalidate() });
    }
    if (name === 'cut') this.startCut();
    this.mango.showGuides(name === 'cut');
    if (name === 'pot' && prev === 'cut') this.pourStrips();
    this.invalidate();
  }

  setMango(def) { this.mango.setType(def); this.pot.setMangaTexture(this.mango.fleshTex); this.invalidate(); }
  startCut() {
    const m = this.mango; if (!m.peeled) m.uni.uWipe.value = 1, m.peeled = true;
    const cur = m.pivot.rotation.y, tgt = -Math.PI / 2 + Math.PI * 2 * Math.round((cur + Math.PI / 2) / (Math.PI * 2));
    gsap.to(m.pivot.rotation, { y: tgt, x: 0, z: 0, duration: 0.9, ease: 'power3.inOut', onUpdate: () => this.invalidate() });
    setTimeout(() => { m.buildStrips(); m.showGuides(true); this.invalidate(); }, 900);
  }
  cutAll() {
    CUT_Z.forEach((_, k) => setTimeout(() => this.doCut(k, true), k * 160));
  }
  doCut(k, auto) {
    const m = this.mango; if (!m.cutLine(k)) return;
    // faísca de caldinho na linha
    const p = new THREE.Vector3(0.45, 0, CUT_Z[k]); m.pivot.localToWorld(p);
    for (let i = 0; i < 3; i++) { const q = p.clone(); q.y += (Math.random() - 0.5) * 1.6 + 1.9 - 1.6 + 0.2; this.fx.burst(q, 8, [m.def.flesh.a, m.def.flesh.b, '#fff3b0'], { speed: 1.2, up: 1.3, size: 0.05, life: 0.7 }); }
    this.cb.cut?.(m.cutCount, CUT_Z.length);
    if (m.cutCount === CUT_Z.length) setTimeout(() => this.dropStrips(), 650);
    this.invalidate();
  }
  dropStrips() {
    const m = this.mango, board = this.board;
    m.strips.forEach((s, i) => {
      board.attach(s);
      const row = Math.floor(i / 6), col = i % 6, side = s.userData.s;
      const tx = ((i * 37) % 7 - 3) * 0.09, tz = (col - 2.5) * 0.33, ty = 0.18 + 0.19 + row * 0.2;
      const rot = new THREE.Euler(0, (Math.random() - 0.5) * 0.18, side * Math.PI / 2 + (Math.random() - 0.5) * 0.06, 'XYZ');
      const q1 = new THREE.Quaternion().setFromEuler(rot);
      const p0 = s.position.clone(), q0 = s.quaternion.clone(), o = { p: 0 };
      gsap.to(o, { p: 1, duration: 0.8, delay: 0.05 + i * 0.045, ease: 'power2.in', onUpdate: () => {
        s.position.set(p0.x + (tx - p0.x) * o.p, p0.y + (ty - p0.y) * o.p, p0.z + (tz - p0.z) * o.p); s.quaternion.slerpQuaternions(q0, q1, o.p); this.invalidate();
      }, onComplete: () => { this.fx.burst(s.getWorldPosition(new THREE.Vector3()), 3, [m.def.flesh.a, '#fff3b0'], { speed: 0.6, up: 0.8, size: 0.04, life: 0.5 }); this.invalidate(); } });
    });
    const total = 0.9 + m.strips.length * 0.045 + 0.2;
    setTimeout(() => { this.cb.cutDone?.(); }, total * 1000);
    // caroço fica no espeto
    gsap.to(m.pivot.rotation, { y: m.pivot.rotation.y + 0.5, duration: 1, ease: 'power2.inOut', onUpdate: () => this.invalidate() });
  }
  peelAuto() { this.mango.finishPeel(0.9, () => this.cb.peelDone?.()); }

  pourStrips() {
    const m = this.mango, p = this.pot, n = this.potStripCount();
    p.strips = []; p.setMangaTexture(m.fleshTex);
    const srcs = m.strips.slice();
    if (!srcs.length) return;
    for (let i = 0; i < n; i++) {
      const src = srcs[i % srcs.length]; let mesh;
      if (i < srcs.length) { mesh = src; mesh.material = p.stripMat; }
      else { mesh = new THREE.Mesh(src.userData.base || src.geometry, p.stripMat); this.board.add(mesh); mesh.position.copy(src.position); mesh.quaternion.copy(src.quaternion); mesh.scale.setScalar(0.01); }
      p.strips.push(mesh);
    }
    p.layers.prepare(p.strips);
    setTimeout(() => {
      p.strips.forEach((mesh, i) => {
        if (mesh.scale.x < 0.5) mesh.scale.setScalar(1);
        p.flyStrip(mesh, i, n, 0.15 + i * 0.07, () => { if (i === n - 1) { p.layoutStrips(false); this.cb.stripsIn?.(); this.invalidate(); } });
      });
    }, 900);
  }
  potStripCount() { return this.pot.size.strips; }
  setSize(id) {
    const s = SIZES[id], p = this.pot, had = p.strips.length;
    p.setSize(s);
    if (had) this.adjustStrips();
    this.invalidate();
  }
  adjustStrips() {
    const p = this.pot, n = this.potStripCount(), srcs = p.strips.slice(0, 12);
    while (p.strips.length > n) { const x = p.strips.pop(); x.removeFromParent(); }
    while (p.strips.length < n) {
      const src = srcs[p.strips.length % srcs.length], mesh = new THREE.Mesh(src.userData.base || src.geometry, p.stripMat); p.body.add(mesh); p.strips.push(mesh);
    }
    p._slots = null; p.layoutStrips(false); p.layers.prepare(p.strips); this.invalidate();
  }

  /* ---------- demonstração do hero ---------- */
  demo() {
    this.setMango(MANGAS[2]);
    this.fillDemo();
    const f = (l, i) => l.find(x => x.id === i);
    this.instantPour('sauce', f(CALDAS, 'ze'), 2); this.instantPour('sauce', f(CALDAS, 'limao'), 1);
    this.instantPour('powder', f(TEMPEROS, 'mangaTemp'), 2); this.instantPour('powder', f(TEMPEROS, 'lemon'), 2); this.instantPour('powder', f(TEMPEROS, 'paprica'), 2);
    this.invalidate();
  }
  fillDemo() {
    const p = this.pot; this.resetPot(); p.setMangaTexture(this.mango.fleshTex);
    const zb = [-0.95, -0.64, -0.32, 0, 0.32, 0.64, 0.95], n = p.size.strips;
    for (let i = 0; i < n; i++) {
      const g = i % 6, s = (i % 12) < 6 ? 1 : -1, mesh = new THREE.Mesh(stripGeometry(zb[g], zb[g + 1], s, 18, 5), p.stripMat);
      p.body.add(mesh); p.strips.push(mesh);
    }
    p._slots = null; p.layoutStrips(false); p.layers.prepare(p.strips);
  }
  resetPot() {
    const p = this.pot;
    p.strips.forEach(m => { m.removeFromParent(); }); p.strips = []; p._slots = null;
    p.layers.clearAll(); p.setToppings([]); p.stripMat.color.set(0xffffff);
    this.invalidate();
  }
  celebrate() {
    const base = new THREE.Vector3(0, this.pot.size.altura + 0.6, 0).applyMatrix4(this.pot.group.matrixWorld);
    this.fx.burst(base, 60, ['#FFD23F', '#E0301E', '#4E9A2E', '#F29A2E', '#fff'], { speed: 2.4, up: 3.2, size: 0.07, life: 1.6 }); this.invalidate();
  }

  /* ---------- interação ---------- */
  bind() {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => this.down(e)); c.addEventListener('pointermove', e => this.move(e));
    const up = e => this.up(e); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', e => { if (this.drag && this.drag.kind !== 'rot') up(e); });
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.step === 'peel') this.peelNudge(); if (this.step === 'cut') { const k = CUT_Z.findIndex((_, i) => !this.mango.cutDone[i]); if (k >= 0) this.doCut(k); } } });
  }
  setNDC(e) { const r = this.canvas.getBoundingClientRect(); this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
  hit(objs, e) { this.setNDC(e); this.ray.setFromCamera(this.ptr, this.camera); return this.ray.intersectObjects(objs, false)[0] || null; }
  down(e) {
    this.canvas.setPointerCapture?.(e.pointerId);
    if (this.step === 'peel' && !this.mango.peeled) { this.drag = { kind: 'peel', x: e.clientX, y: e.clientY, last: 0 }; this.paintAt(e); }
    else if (this.step === 'cut' && this.mango.strips.length) {
      const h = this.hit(this.mango.plus, e);
      if (h) {
        const lp = this.mango.pivot.worldToLocal(h.point.clone()); const z = lp.z - 0; // z local (com deslocamentos)
        let best = -1, bd = 0.2;
        CUT_Z.forEach((zc, k) => { if (this.mango.cutDone[k]) return; const off = (this.mango.offs[k].v + this.mango.offs[k + 1].v) / 2; const d = Math.abs(lp.z - (zc + off)); if (d < bd) { bd = d; best = k; } });
        this.drag = { kind: 'cut', k: best, y0: lp.y, t0: performance.now(), travel: 0, x: e.clientX, y: e.clientY };
      } else this.drag = { kind: 'cut', k: -1, t0: performance.now(), travel: 0, x: e.clientX, y: e.clientY };
    } else if (['intro', 'build', 'summary'].includes(this.step)) this.drag = { kind: 'rot', x: e.clientX, yaw: this.pot.group.rotation.y };
  }
  move(e) {
    const d = this.drag; if (!d) return;
    if (d.kind === 'peel') this.paintAt(e);
    else if (d.kind === 'cut') {
      const h = this.hit(this.mango.plus, e);
      if (h) {
        const lp = this.mango.pivot.worldToLocal(h.point.clone());
        if (d.k < 0) {
          let best = -1, bd = 0.2;
          CUT_Z.forEach((zc, k) => { if (this.mango.cutDone[k]) return; const off = (this.mango.offs[k].v + this.mango.offs[k + 1].v) / 2; const dd = Math.abs(lp.z - (zc + off)); if (dd < bd) { bd = dd; best = k; } });
          if (best >= 0) { d.k = best; d.y0 = lp.y; d.travel = 0; }
        } else {
          d.travel = Math.max(d.travel, Math.abs(lp.y - d.y0));
          if (d.travel > 1.0) { this.doCut(d.k); d.k = -1; d.y0 = null; }
        }
      }
    } else if (d.kind === 'rot') { this.pot.group.rotation.y = d.yaw + (e.clientX - d.x) * 0.008; this.invalidate(); }
  }
  up(e) {
    const d = this.drag; this.drag = null; if (!d) return;
    if (d.kind === 'cut' && d.k >= 0 && d.travel < 0.3 && performance.now() - d.t0 < 450) this.doCut(d.k);
    if (d.kind === 'cut' && d.k >= 0 && d.travel >= 0.5) this.doCut(d.k);
  }
  paintAt(e) {
    const m = this.mango, d = this.drag; if (!d) return;
    const h = this.hit([m.mesh], e); if (!h) { d.last = 0; return; }
    m.paintUV(h.uv);
    const now = performance.now();
    if (now - d.last > 90) {
      d.last = now;
      const n = h.face?.normal.clone().transformDirection(m.mesh.matrixWorld) || new THREE.Vector3(0, 0, 1);
      m.spawnPeel(h.point, n, 0.2, h.uv);
      this.fx.burst(h.point, 5, [m.def.flesh.a, '#FFF3A6'], { speed: 0.8, up: 0.9, size: 0.045, life: 0.7, normal: n });
      this.cb.peelHit?.();
    }
    this.invalidate();
    const p = m.progress; this.cb.peel?.(p);
    if (p >= 1 && !m.peeled && !m.finishing) { m.finishing = true; this.drag = null; this.mango.finishPeel(0.7, () => { m.finishing = false; this.cb.peelDone?.(); }); }
  }
  peelNudge() {
    const m = this.mango; { let u; for (let k = 0; k < 40; k++) { u = { x: Math.random(), y: Math.random() }; if (m.validMap[Math.floor(u.y * m.gridW) * m.gridW + Math.floor(u.x * m.gridW)]) break; } m.paintUV(u, 3.2); } this.fx.burst(m.group.getWorldPosition(new THREE.Vector3()), 8, [m.def.flesh.a], { size: 0.05 });
    this.cb.peel?.(m.progress); if (m.progress >= 1 && !m.peeled && !m.finishing) { m.finishing = true; m.finishPeel(0.7, () => { m.finishing = false; this.cb.peelDone?.(); }); } this.invalidate();
  }

  /* ---------- calda, tempero, cobertura ---------- */
  setBuild({ coberturas }) { this.pot.setToppings(coberturas); }
  /* ---- bisnagas ---- */
  potTopY() { return this.pot.group.position.y + this.pot.size.altura + 0.05; }
  nozzleFromScreen(cx, cy) {
    this.setNDC({ clientX: cx, clientY: cy }); this.ray.setFromCamera(this.ptr, this.camera);
    const y = this.potTopY(), o = this.ray.ray.origin, d = this.ray.ray.direction, t = (y - o.y) / d.y, p = o.clone().addScaledVector(d, t);
    const g = this.pot.group.position, over = Math.hypot(p.x - g.x, p.z - g.z) < this.pot.size.rTopo - 0.12;
    return { p, over };
  }
  worldToScreen(v) { const c = v.clone().project(this.camera), r = this.canvas.getBoundingClientRect(); return [r.left + (c.x + 1) / 2 * r.width, r.top + (1 - c.y) / 2 * r.height]; }
  pourFrame(kind, def, cx, cy, dt) {
    const n = this.nozzleFromScreen(cx, cy); this.invalidate();
    if (!n.over) { this.pot.layers.endPour(); return { over: false, amt: this.pot.layers.amtOf(def.id) }; }
    return { over: true, amt: this.pot.layers.pour(kind, def, n.p, dt) };
  }
  endPour() { this.pot.layers.endPour(); this.invalidate(); }
  rainAt(def, p, dt) {
    const cols = def.cores, n = Math.max(1, Math.round(dt * 260));
    for (let i = 0; i < n; i++) this.fx.spawn(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.14, -0.04, (Math.random() - 0.5) * 0.14)), new THREE.Vector3((Math.random() - 0.5) * 0.5, -1.4 - Math.random(), (Math.random() - 0.5) * 0.5), cols[(Math.random() * cols.length) | 0], 0.025 + Math.random() * 0.02, 0.45 + Math.random() * 0.2);
    this.invalidate();
  }
  rainFrame(def, cx, cy, dt) { const n = this.nozzleFromScreen(cx, cy); if (n.over) this.rainAt(def, n.p, dt); this.invalidate(); return { over: n.over, amt: 0 }; }
  autoNozzle(u, phi) {
    const g = this.pot.group.position, R = (this.pot.size.rTopo - 0.4) * 0.95;
    return new THREE.Vector3(g.x + R * Math.sin(u * 7 + phi), this.potTopY(), g.z + R * 0.75 * Math.sin(u * 9.4 + phi * 1.7));
  }
  autoPour(kind, def, amt, onFrame) {
    return new Promise(res => {
      const L = this.pot.layers, dur = 0.55 + 0.35 * amt, total = secondsFor(amt), rate = total / dur, phi = Math.random() * 6; let t = 0; L.acc[def.id] = 0;
      const finish = () => { gsap.ticker.remove(tk); L.acc[def.id] = Math.max(L.acc[def.id], total); L.endPour(); onFrame?.(null); res(); };
      const tk = (time, ms) => {
        if (this.autoCancel) return finish();
        const dt = Math.min(ms / 1000, 0.05); t += dt; const n = this.autoNozzle(t / dur, phi);
        if (kind === 'rain') this.rainAt(def, n, dt); else L.pour(kind, def, n, dt, rate); onFrame?.(n); this.invalidate(); if (t >= dur) finish();
      };
      gsap.ticker.add(tk);
    });
  }
  instantPour(kind, def, amt) {
    this.scene.updateMatrixWorld(true); const L = this.pot.layers, total = secondsFor(amt), steps = Math.max(8, Math.round(total * 30)), phi = Math.random() * 6; L.acc[def.id] = 0;
    for (let i = 0; i < steps; i++) { L.pour(kind, def, this.autoNozzle(i / steps * 0.9, phi), 1 / 30, 1); L.update(1 / 30); }
    L.acc[def.id] = Math.max(L.acc[def.id], total); L.endPour(); L.stream.visible = false; L.ending = null;
    for (let i = 0; i < 60; i++) L.update(1 / 30);
  }
  setLid(hex) { this.pot.setLidColor(hex); this.invalidate(); }
  setLabel(name, phrase) { this.pot.setLabel(name, phrase); this.invalidate(); }

  /* ---------- laço ---------- */
  tick(dt) {
    this.ticks++;
    dt = Math.min(dt, 0.05); const now = performance.now();
    let busy = false;
    const m = this.mango;
    if (this.mango.group.visible && this.board.visible && (this.step === 'manga' || this.step === 'peel') && !m.peeled) {
      const sp = this.step === 'peel' ? 0.85 : 0.5; if (!this.reduced) { m.pivot.rotation.y += dt * sp; m.pivot.rotation.x = Math.sin(now * 0.0007) * 0.28; m.pivot.rotation.z = Math.sin(now * 0.0005 + 1) * 0.1; busy = true; }
    }
    if (this.step === 'peel' && m.peeled && !this.reduced) { m.pivot.rotation.y += dt * 0.5; busy = true; }
    if (this.step === 'intro' && !this.reduced && !this.drag) { this.pot.group.rotation.y += dt * 0.25; busy = true; }
    if (this.step === 'intro') { this.pot.group.position.y = Math.sin(now * 0.0012) * 0.04 * (this.reduced ? 0 : 1); }
    if (m.updatePeels(dt)) busy = true;
    if (this.fx.update(dt)) busy = true;
    if (this.pot.tick(now)) busy = true;
    if (this.pot.layers.update(dt)) busy = true;
    if (gsap.globalTimeline.getChildren(false, true, false).some(t => t.isActive())) busy = true;
    if (busy || this.dirty) { const t0 = performance.now(); this.renderer.render(this.scene, this.camera); this.rendered++; this.dirty = false; this.adapt(dt, performance.now() - t0); }
  }
  adapt(dt, cost) {
    // queda adaptativa do pixelRatio por tempo entre quadros
    this.frameMs = this.frameMs * 0.92 + dt * 1000 * 0.08;
    if (this.frameMs > 21 && this.pr > 0.8) { if (++this.slow > 40) { this.pr = Math.max(0.75, this.pr - 0.25); this.renderer.setPixelRatio(this.pr); this.resize(); this.slow = 0; this.frameMs = 16; } } else this.slow = Math.max(0, this.slow - 1);
  }

  /* ---------- imagem final ---------- */
  snapshot(S = 1080) {
    const r = this.renderer, saved = { pr: r.getPixelRatio(), W: this.W, H: this.H, view: { ...this.view }, inset: this.inset };
    const vis = [this.counter.visible, this.board.visible, this.pot.group.visible]; const pg = this.pot.group, py = pg.position.y, px = pg.position.x, ry = pg.rotation.y;
    this.counter.visible = false; this.board.visible = false; pg.visible = true; pg.position.set(0, 0, 0); pg.rotation.y = 0; this.potShadow.visible = false;
    r.setPixelRatio(1); r.setSize(S, S, false); this.W = S; this.H = S; this.inset = 0; this.view = { tx: 0, ty: 1.45, hw: 2.15, hh: 2.35, elev: 0.1, shift: 0 }; this.camera.aspect = 1; this.updateScale(); this.applyView();
    r.render(this.scene, this.camera);
    const out = document.createElement('canvas'); out.width = out.height = S; out.getContext('2d').drawImage(this.canvas, 0, 0, S, S);
    r.setPixelRatio(saved.pr); this.W = saved.W; this.H = saved.H; this.inset = saved.inset; this.view = saved.view;
    this.counter.visible = vis[0]; this.board.visible = vis[1]; pg.visible = vis[2]; pg.position.set(px, py, 0); pg.rotation.y = ry; this.potShadow.visible = true;
    this.resize(); this.invalidate(); return out;
  }
}
