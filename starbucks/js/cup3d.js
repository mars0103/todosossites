// Copo Starbucks em 3D (three.js r160). A simulação (camadas, gelo, chantilly, caldas, toppings, tinta) vem de Cup/Cup2;
// aqui só renderizamos o estado em 3D. Unidades: 1 unidade 3D = 100 unidades lógicas do canvas 2D.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Cup2 } from './cup2.js';
import { LiquidVolume } from './liquid.js';

const S = 0.01, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const C = h => new THREE.Color(h);
function lathe(pts, seg = 96, a0 = 0, al = TAU) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, a0, al); }
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export class Cup3D extends Cup2 {
  constructor(canvas, opts = {}) {
    super(document.createElement('canvas'), opts);   // a base desenha em um canvas 2D descartável
    this.cv3 = canvas; this.maxPR = opts.maxPR || 2; this.pr = Math.min(this.maxPR, Math.max(window.devicePixelRatio || 1, 2));
    this.az = 0; this.el = 0.4; this.vaz = 0; this.vel = 0; this.dragging = false; this.idleT = 0; this.ftAcc = 0; this.ftN = 0;
    this._init3d();
    this.resize();
  }
  resize() {
    if (!this.renderer) return;
    const r = this.cv3.getBoundingClientRect(); const w = Math.max(2, r.width), h = Math.max(2, r.height);
    this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.aspect = w / h;
  }
  _init3d() {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.cv3, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0x00643C, 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const sc = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    this.camera = new THREE.PerspectiveCamera(22, 1, 0.5, 80);
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 7); sc.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.8); rim.position.set(-6, 5, -5); sc.add(rim);
    sc.add(new THREE.HemisphereLight(0xffffff, 0xdddddd, 0.55));
    this.root = new THREE.Group(); sc.add(this.root);
    // sombra de contato
    const sc2 = document.createElement('canvas'); sc2.width = sc2.height = 128; const x = sc2.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.55, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc2), transparent: true, depthWrite: false, toneMapped: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = -0.02; this.root.add(this.shadow);
    // texturas
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.decalCv = mk(1024, 1536); this.decalCtx = this.decalCv.getContext('2d'); this.inkCv = mk(768, 1152); this.inkCtx = this.inkCv.getContext('2d');
    this.inkTex = new THREE.CanvasTexture(this.inkCv); this.inkTex.colorSpace = THREE.SRGBColorSpace; this.inkTex.anisotropy = r.capabilities.getMaxAnisotropy();
    this.decalTex = new THREE.CanvasTexture(this.decalCv); this.decalTex.colorSpace = THREE.SRGBColorSpace; this.decalTex.anisotropy = r.capabilities.getMaxAnisotropy();
    this.stripeCv = mk(1024, 512); this.stripeCtx = this.stripeCv.getContext('2d'); this.stripeTex = new THREE.CanvasTexture(this.stripeCv); this.stripeTex.colorSpace = THREE.SRGBColorSpace; this.stripeTex.wrapS = THREE.RepeatWrapping;
    const sp = mk(128, 128), sx = sp.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, 128, 128); const rr = rng(9);
    for (let i = 0; i < 260; i++) { sx.fillStyle = rr() > .5 ? 'rgba(255,255,255,.9)' : 'rgba(95,60,30,.35)'; sx.beginPath(); sx.arc(rr() * 128, rr() * 128, .6 + rr() * 1.6, 0, TAU); sx.fill(); }
    this.speckTex = new THREE.CanvasTexture(sp); this.speckTex.colorSpace = THREE.SRGBColorSpace; this.speckTex.wrapS = this.speckTex.wrapT = THREE.RepeatWrapping; this.speckTex.repeat.set(10, 3);
    this.siren.addEventListener('load', () => this._sirenSig = null);
    // grupos
    this.gShell = new THREE.Group(); this.gLiquid = new THREE.Group(); this.gCream = new THREE.Group(); this.gTops = new THREE.Group(); this.gLid = new THREE.Group(); this.gMisc = new THREE.Group();
    this.root.add(this.gShell, this.gLiquid, this.gCream, this.gTops, this.gLid, this.gMisc);
    this.shellMats = {
      ink: new THREE.MeshStandardMaterial({ map: this.inkTex, transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, envMapIntensity: 0.5 }),
      plastic: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.04, roughness: 0.08, metalness: 0, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, depthWrite: false }),
      paper: new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.6 }),
      sleeve: new THREE.MeshStandardMaterial({ color: C('#00A862'), roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.7 }),
      decal: new THREE.MeshStandardMaterial({ map: this.decalTex, transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMapIntensity: 0.7 })
    };
    this.liqPool = new Map();
    this.creamMat = new THREE.MeshPhysicalMaterial({ color: 0xfffbf0, roughness: 0.52, sheen: 1, sheenColor: C('#ffe9d2'), sheenRoughness: .5, side: THREE.DoubleSide, envMapIntensity: 0.8, emissive: C('#4a4338'), emissiveIntensity: .35 });
    this.creamMeshes = []; this.creamKey = [];
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), this.creamMat); this.blob.visible = false; this.gCream.add(this.blob);
    this.iceGeo = new RoundedBoxGeometry(1, 1, 1, 4, 0.14);
    this.iceMat = new THREE.MeshPhysicalMaterial({ color: 0xc8e6f2, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false });
    this.iceMeshes = []; this.fruitMeshes = [];
    this.drzMat = new Map(); this.drzMeshes = [];
    this.gran = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x3a1c0f, roughness: .45 }), 90); this.gran.count = 0;
    this.chip = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ color: 0x2e170c, roughness: .35, flatShading: true }), 24); this.chip.count = 0;
    this.bisc = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, flatShading: true }), 80); this.bisc.count = 0;
    const bc = ['#4a3020', '#6b4528', '#8a5e36', '#33211a', '#a07440']; const rb = rng(3); for (let i = 0; i < 80; i++) this.bisc.setColorAt(i, C(bc[Math.floor(rb() * bc.length)]));
    this.crIn = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.04, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }), 110); this.crIn.count = 0; this.crIn.renderOrder = 2;
    for (let i = 0; i < 110; i++) this.crIn.setColorAt(i, C(bc[Math.floor(rb() * bc.length)]));
    this.crumbs = []; for (const m of [this.gran, this.chip, this.bisc, this.crIn]) m.frustumCulled = false;
    this.gTops.add(this.gran, this.chip, this.bisc); this.gLiquid.add(this.crIn);
    this.dust = this._points(240, 0.04); this.gTops.add(this.dust.p);
    this.dropsPts = this._points(200, 0.05, true); this.gMisc.add(this.dropsPts.p);
    this.steamPts = this._points(40, 0.9, true, true); this.gMisc.add(this.steamPts.p);
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), new THREE.MeshPhysicalMaterial({ roughness: .2, clearcoat: .5 })); this.stream.visible = false; this.gMisc.add(this.stream);
    this.ripple = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, color: 0xffffff, depthWrite: false })); this.ripple.rotation.x = -Math.PI / 2; this.ripple.visible = false; this.gMisc.add(this.ripple);
    this.bottle = this._bottle(); this.gMisc.add(this.bottle);
    this.bubs = []; this.bubPts = this._points(60, .09, true, true); this.gMisc.add(this.bubPts.p);
    this.straw = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 20), new THREE.MeshPhysicalMaterial({ color: C('#009957'), roughness: .38, clearcoat: .25, envMapIntensity: .55 })); this.straw.visible = false; this.root.add(this.straw);
    this.lidMats = {
      dome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.10, roughness: 0.05, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 2.0, side: THREE.DoubleSide, depthWrite: false }),
      black: new THREE.MeshStandardMaterial({ color: 0x1b1f1e, roughness: 0.42, envMapIntensity: 0.9, side: THREE.DoubleSide })
    };
    this.lidMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.lidMats.dome); this.gLid.add(this.lidMesh);
    this.lidRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 10, 72), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: .1, clearcoat: 1, envMapIntensity: 1.5 })); this.lidRim.rotation.x = Math.PI / 2; this.gLid.add(this.lidRim);
    this.holeRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 32), this.lidRim.material); this.holeRing.rotation.x = Math.PI / 2; this.gLid.add(this.holeRing);
    this._warm();
    this.backWall = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xeceeed, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); this.backWall.renderOrder = -5; this.gShell.add(this.backWall);
    this.shellMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.shellMats.plastic); this.gShell.add(this.shellMesh);
    this.shell2 = new THREE.Mesh(new THREE.BufferGeometry(), this.shellMats.paper); this.gShell.add(this.shell2);
    this.sleeve = new THREE.Mesh(new THREE.BufferGeometry(), this.shellMats.sleeve); this.gShell.add(this.sleeve);
    this.decal = new THREE.Mesh(new THREE.BufferGeometry(), this.shellMats.decal); this.decal.renderOrder = 5; this.gShell.add(this.decal);
    this.inkMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.shellMats.ink); this.inkMesh.renderOrder = 6; this.gShell.add(this.inkMesh);
    this.strips = new THREE.Group(); this.gShell.add(this.strips);
    this.rimTorus = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 10, 72), this.shellMats.paper); this.rimTorus.rotation.x = Math.PI / 2; this.gShell.add(this.rimTorus);
    // controle de arrasto
    const cv = this.cv3; let lx = 0, ly = 0;
    cv.addEventListener('pointerdown', e => { this.dragging = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!this.dragging) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; this.vaz = dx * 0.006; this.vel = dy * 0.003; this.az += this.vaz; this.el = clamp(this.el + this.vel, -0.1, 0.8); this.idleT = 0; });
    const up = e => { this.dragging = false; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  _warm() {
    const grp = new THREE.Group(); const geo = new THREE.SphereGeometry(.1, 8, 6); const add = m => { const o = new THREE.Mesh(geo, m); o.position.set(0, 0, -50); grp.add(o); };
    for (const map of [null, this.speckTex]) for (const tr of [false, true]) for (const cc of [0, .5]) {
      const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, side: THREE.DoubleSide, envMapIntensity: 1, map, transparent: tr, opacity: tr ? .8 : 1, depthWrite: !tr, clearcoat: cc }); add(m);
    }
    [this.shellMats.plastic, this.shellMats.paper, this.shellMats.sleeve, this.shellMats.decal, this.shellMats.ink, this.creamMat, this.iceMat, this.lidMats.dome, this.lidMats.black,
     new THREE.MeshPhysicalMaterial({ roughness: .18, clearcoat: .6, envMapIntensity: 1 }), new THREE.MeshStandardMaterial({ map: this.stripeTex, transparent: true, polygonOffset: true }),
     new THREE.MeshStandardMaterial({ color: 0x3a1c0f }), new THREE.MeshStandardMaterial({ flatShading: true }), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5 }),
     new THREE.MeshPhysicalMaterial({ color: 0x009957, roughness: .38, clearcoat: .25 })].forEach(add);
    this.liq = new LiquidVolume(); this.liq.side.renderOrder = -3; this.liq.cap.renderOrder = -2; this.liq.setShape(1, 1.2, 0, 3); this.liq.update({ bands: [{ y0: 0, y1: 1, kind: 0, age: 0, col: '#fff', col2: '#fff' }], surf: 1, rad: 1, dome: .2, time: 0, wave: 0, slosh: 0, cam: this.camera.position }); this.gLiquid.add(this.liq.group);
    this.scene.add(grp); this.renderer.compile(this.scene, this.camera); this.renderer.render(this.scene, this.camera); this.scene.remove(grp); this.liq.group.visible = false;
  }
  _points(n, size, colors = false, soft = false) {
    const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setDrawRange(0, 0);
    let map = null; if (soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); map = new THREE.CanvasTexture(c); }
    const m = new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true, map, transparent: true, depthWrite: false, alphaTest: soft ? 0 : .01 });
    const p = new THREE.Points(geo, m); p.frustumCulled = false; return { p, pos, col, geo, n };
  }
  _bottle() {
    const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, 1.1, 20), new THREE.MeshPhysicalMaterial({ color: 0xf6f6f2, roughness: .25, clearcoat: .6 })); body.position.y = .55;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.245, .245, .34, 20), new THREE.MeshStandardMaterial({ color: 0xc8761a, roughness: .4 })); band.position.y = .55; band.name = 'band';
    const nz = new THREE.Mesh(new THREE.ConeGeometry(.12, .3, 16), new THREE.MeshStandardMaterial({ color: 0xdcdcd4, roughness: .4 })); nz.position.y = -.15; nz.rotation.x = Math.PI;
    const sh = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 10, 0, TAU, 0, Math.PI / 2), body.material); sh.position.y = -0.0; sh.scale.y = .6; sh.rotation.x = Math.PI;
    g.add(body, band, nz, sh); g.visible = false; g.rotation.z = Math.PI; return g;
  }

  // ---------- estado -> cena ----------
  setSpec(spec) { super.setSpec(spec); this._inkSig = null; }
  toBlob() { this._render3d(); return new Promise(r => this.cv3.toBlob(r, 'image/png')); }
  frame(dt) {
    super.frame(dt);
    this.ftAcc += dt; this.ftN++;
    if (this.ftN >= 90) { const avg = this.ftAcc / this.ftN; this.ftAcc = 0; this.ftN = 0; if (avg > 0.0135 && this.pr > 1 && this.cv3.offsetParent) { this.pr = Math.max(1, this.pr - 0.25); this.resize(); } }
  }
  _draw() { if (this.spec) this._render3d(); }

  X(x) { return (x - 300) * S; }
  Y(y) { return (this.g.botY - y) * S; }

  _ensureShell(g, sp) {
    const key = (g.hot ? 'h' : 'c') + this.sz.toFixed(3);
    if (this.shellKey === key) return; this.shellKey = key;
    const H = g.height * S, rT = g.topHW * S, rB = g.botHW * S; this.H = H;
    const rAt = y => lerp(rB, rT, clamp(y / H));
    for (const m of [this.shellMesh, this.shell2, this.sleeve, this.decal, this.inkMesh]) m.geometry.dispose();
    this.shadow.scale.set(rB * 3.6, rB * 3.6, 1);
    const hot = g.hot; this.backWall.visible = false; this.backWall.geometry.dispose();
    if (false) { const bw = []; for (let i = 0; i <= 12; i++) { const y = .12 + (H - .12) * i / 12; bw.push([rAt(y) - .08, y]); } bw.unshift([0, .12]); this.backWall.geometry = lathe(bw, 48, Math.PI / 2, Math.PI); }
    this.shellMesh.visible = !hot; this.shell2.visible = hot; this.sleeve.visible = hot;
    this.rimTorus.material = hot ? this.shellMats.paper : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .2, clearcoat: 1, envMapIntensity: 1.4 });
    this.rimTorus.position.y = H; this.rimTorus.scale.set(rT - 0.02, rT - 0.02, hot ? 1.4 : 1); this.rimTorus.geometry.dispose(); this.rimTorus.geometry = new THREE.TorusGeometry(rT - .02, hot ? .05 : .04, 10, 80);
    this.rimTorus.scale.set(1, 1, 1);
    if (!hot) {
      const w = .07;
      const pts = [[0, 0.0], [rB - .16, 0], [rB - .06, .03], [rB - .005, .13]];
      for (let i = 1; i <= 24; i++) { const y = .13 + (H - .13) * i / 24; pts.push([rAt(y), y]); }
      pts.push([rT + .015, H + .02], [rT - .03, H + .045], [rT - w, H - .01]);
      for (let i = 23; i >= 0; i--) { const y = .2 + (H - .2) * i / 24; pts.push([rAt(y) - w, y]); }
      pts.push([rB - w - .06, .12], [rB - w - .14, .09], [0, .09]);
      this.shellMesh.geometry = lathe(pts, 112);
    } else {
      const wy = H * .48 - .02; const prof = (y0, y1, n, off = 0) => { const a = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); a.push([rAt(y) + off, y]); } return a; };
      // parede inferior (volta completa) com fundo
      const lower = [[0, 0.0], [rB - .1, 0], [rB - .02, .04], ...prof(.1, wy, 8), ...prof(wy, .1, 8, -.04), [rB - .1, .06], [0, .05]].map(p => p);
      // simplificação: perfil espessura fina
      const low = [[0, 0.01], [rB - .05, 0.01]].concat(prof(.04, wy, 10)).concat(prof(wy, .08, 10, -.03)).concat([[0, .08]]);
      this.shell2.geometry = lathe(low, 96);
      const up = prof(wy, H, 14); const up2 = prof(H, wy, 14, -.03); const gap = 1.25;
      const upper = new THREE.Mesh(lathe(up.concat(up2), 96, gap * .55, TAU - gap * 1.1), this.shellMats.paper); upper.name = 'upper';
      const old = this.gShell.getObjectByName('upper'); if (old) { old.geometry.dispose(); this.gShell.remove(old); } this.gShell.add(upper);
      const y1 = H * .045, y2 = H * .30; // manga (de baixo para cima em Y)
      this.sleeve.geometry = lathe([[rAt(y1) + .035, y1], [rAt(y2) + .035, y2]], 96);
      this.sleeve.visible = true;
    }
    this._buildStrips(hot, H, rAt);
    if (!hot) { const old = this.gShell.getObjectByName('upper'); if (old) { old.geometry.dispose(); this.gShell.remove(old); } }
    const arc = 2.3; const r0 = hot ? g.botHW * S : g.botHW * S;
    const dro = hot ? .07 : .012; this.decal.geometry = new THREE.CylinderGeometry(rT + dro, rB + dro, H, 96, 1, true, -arc / 2, arc); this.decal.position.y = H / 2; this.inkMesh.geometry = new THREE.CylinderGeometry(rT + dro + .006, rB + dro + .006, H, 96, 1, true, -arc / 2, arc); this.inkMesh.position.y = H / 2;
    // refaz decal
    this._sirenSig = null; this._inkSig = null;
  }

  _buildStrips(hot, H, rAt) {
    for (const m of [...this.strips.children]) { m.geometry.dispose(); this.strips.remove(m); }
    if (hot) return;
    const mk = (p0, dp, y0f, y1f, op, w) => {
      const pts = []; for (let i = 0; i <= 10; i++) { const y = H * (y0f + (y1f - y0f) * i / 10); pts.push(new THREE.Vector2(rAt(y) + .012, y)); }
      const geo = new THREE.LatheGeometry(pts, 8, p0, dp); const n = geo.attributes.position.count; const col = new Float32Array(n * 4);
      for (let v = 0; v < n; v++) { const t = (geo.attributes.position.getY(v) / H - y0f) / (y1f - y0f); const fade = Math.sin(clamp(t) * Math.PI) ** .6; col[v * 4] = col[v * 4 + 1] = col[v * 4 + 2] = 1; col[v * 4 + 3] = op * fade; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 7; this.strips.add(m);
    };
    mk(-1.02, .13, .06, .92, .55); mk(-.78, .035, .1, .8, .35); mk(.95, .05, .12, .78, .32); mk(1.05, .02, .15, .7, .5);
  }
  _drawDecal(g, sp) {
    const lines = this.ink.lines; const now = this.t; const H = this.H, cx = g.cx;
    // camada estática: sereia (alta resolução)
    const sig0 = (g.hot ? 'h' : 'c') + this.sz.toFixed(2) + (this.siren.complete ? 1 : 0);
    if (sig0 !== this._sirenSig && this.siren.complete) {
      this._sirenSig = sig0;
      const c = this.decalCtx, W = this.decalCv.width, DH = this.decalCv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, DH);
      const k = S * DH / H; c.setTransform(k, 0, 0, k, W / 2 - 300 * k, DH - g.botY * k);
      if (!g.hot) { const midY = g.rimY + g.height * .57; this._sirenBig(c, cx, midY, g.hw(midY) * 2 * .56); }
      else { const y1 = g.rimY + g.height * .70, y2 = g.rimY + g.height * .955, sy = (y1 + y2) / 2, Sz = (y2 - y1) * .82; c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, sy, Sz * .54, 0, TAU); c.fill(); this._sirenBig(c, cx, sy, Sz * .98); }
      c.setTransform(1, 0, 0, 1, 0, 0); this.decalTex.needsUpdate = true; this._inkSig = null;
    }
    // camada dinâmica: tinta do marcador (menor, atualizada em fração dos quadros)
    let anim = false; for (const l of lines) for (const ch of l.chars) if (now - ch.t0 < 0.9) anim = true;
    const sig = lines.map(l => l.chars.map(c => c.c).join('')).join('|') + sig0;
    this._dfr = (this._dfr || 0) + 1;
    if (!anim && sig === this._inkSig) return;
    if (anim && sig === this._inkSig && this._dfr % 3) return;
    this._inkSig = sig;
    const c = this.inkCtx, W = this.inkCv.width, DH = this.inkCv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, DH);
    const k = S * DH / H; c.setTransform(k, 0, 0, k, W / 2 - 300 * k, DH - g.botY * k);
    if (!g.hot) {
      const midY = g.rimY + g.height * .57; const Sz = g.hw(midY) * 2 * .56; const nameY = midY - Sz * .5 - 14;
      this._inkLine(c, lines[0], cx, nameY, 58, g.hw(nameY) * 1.5, { halo: true, squig: true, ph: 'Seu nome', rot: -.05 });
    } else {
      const H2 = g.height; const ny = g.rimY + H2 * .545, nh = H2 * .13; const nameBase = ny + nh * .68;
      this._inkLine(c, lines[0], cx, nameBase + 6, 54, g.hw(ny) * 1.55, { squig: true, ph: 'Seu nome', rot: -.03 });
    }
    c.setTransform(1, 0, 0, 1, 0, 0); this.inkTex.needsUpdate = true;
  }

  _domeL(x) { if (!this._foamTop || !this.domeL) return 0; const R = Math.max(10, this._spread()); const r = Math.min(1, Math.abs(x - this.g.cx) / R); return this.domeL * (1 - r * r) * (1 - r * r * .6); }
  _top(x) { let y = super._top(x); const d = this._domeL(x); if (d > 0) y = Math.min(y, this._surface() - d); return y; }
  _updateLiquid(g, sp) {
    if (!this.liq) { this.liq = new LiquidVolume(); this.liq.side.renderOrder = -3; this.liq.cap.renderOrder = -2; this.gLiquid.add(this.liq.group); }
    const kc = { milk: 0, espresso: 1, foam: 2, tea: 3, syrup: 4, blend: 5 };
    const rr = yy => (g.hw(yy) - g.wall) * S - .006;
    const items = []; let y = g.fillBot; this._t0 = this._t0 || new Map();
    for (const id of this.order) { const s = this.bands.get(id); if (!s) continue; items.push({ s, y0: y, y1: y - s.cur }); y -= s.cur; }
    for (const s of this.bands.values()) if (!this.order.includes(s.id)) items.unshift({ s, y0: g.fillBot, y1: g.fillBot - s.cur });
    const bands = [];
    for (const it of items) {
      const { s } = it; if (s.cur < .4) continue; if (!this._t0.has(s.id)) this._t0.set(s.id, this.t);
      bands.push({ y0: this.Y(it.y0), y1: this.Y(it.y1), kind: kc[s.kind] ?? 0, age: this.t - this._t0.get(s.id), col: s.col, col2: s.col2 });
    }
    for (const id of [...this._t0.keys()]) if (!this.bands.has(id)) this._t0.delete(id);
    const any = bands.length > 0; this.liq.group.visible = any;
    const dt = Math.min(.05, this.t - (this._lt ?? this.t)); this._lt = this.t;
    const surfL = this._surface(); const top = bands[bands.length - 1];
    this._foamTop = !!top && top.kind === 2; const topS = items.length ? items[items.length - 1].s : null;
    this.domeL = this._foamTop ? 26 * Math.min(1, (topS ? topS.cur : 0) / 50) : 0;
    this._waveAmp = Math.max(this.pouring ? .042 : 0, (this._waveAmp || 0) * Math.exp(-dt * 1.3));
    if (any) {
      this.liq.setShape(rr(g.fillBot), rr(g.rimY), this.Y(g.fillBot), this.Y(g.rimY));
      this.liq.update({ bands, surf: this.Y(surfL), rad: rr(surfL), dome: this.domeL * S, time: this.t, wave: this._waveAmp + this.slosh * .012, slosh: Math.min(1, this.slosh), cam: this.camera.position });
    }
    // jato
    const p = this.pouring;
    if (p) {
      const topY = this.Y(surfL), from = this.Y(g.rimY) + 1.3; const len = Math.max(.05, from - topY); const r = (p.kind === 'syrup' ? .05 : .085) * (1 + Math.sin(this.t * 18) * .06);
      this.stream.visible = true; this.stream.scale.set(r, len, r); this.stream.position.set(0, topY + len / 2, 0); this.stream.material.color.set(p.col);
      this.bubT = (this.bubT || 0) + dt; if (this.bubT > .05 && this.bubs.length < 50) { this.bubT = 0; this.bubs.push({ x: (Math.random() - .5) * .5, z: (Math.random() - .5) * .5, y: topY - .05, vy: .5 + Math.random() * .6, r: .03 + Math.random() * .05, life: 0 }); }
    } else this.stream.visible = false;
    const bp = this.bubPts; let k = 0; const topY2 = this.Y(surfL);
    for (const b of this.bubs) { b.y += b.vy * dt; b.life += dt; if (k < bp.n) { bp.pos[k * 3] = b.x; bp.pos[k * 3 + 1] = b.y; bp.pos[k * 3 + 2] = b.z; const a = clamp(1 - Math.max(0, b.y - (topY2 - .05)) * 20) * .8; bp.col[k * 3] = bp.col[k * 3 + 1] = bp.col[k * 3 + 2] = a; k++; } }
    this.bubs = this.bubs.filter(b => b.y < topY2 + .02 && b.life < 2);
    bp.geo.setDrawRange(0, k); bp.geo.attributes.position.needsUpdate = true; bp.geo.attributes.color.needsUpdate = true;
  }

  _updateIce(g) {
    const n = this.ice.length; while (this.iceMeshes.length < n) { const m = new THREE.Mesh(this.iceGeo, this.iceMat); m.renderOrder = 3; const ed = new THREE.LineSegments(this._iceEdges || (this._iceEdges = new THREE.EdgesGeometry(new RoundedBoxGeometry(1, 1, 1, 1, 0.14), 30)), this._iceLine || (this._iceLine = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false }))); ed.renderOrder = 4; m.add(ed); this.gLiquid.add(m); this.iceMeshes.push(m); }
    this.iceMeshes.forEach((m, i) => {
      const c = this.ice[i]; if (!c || c.delay > 0) { m.visible = false; return; } m.visible = true;
      const s = c.s * S * (1 + (c.sq || 0) * .06); m.scale.setScalar(s); m.position.set(c.u * (g.topHW - 40) * S, this.Y(c.y), c.u2 ?? (c.u2 = (Math.sin(i * 7.3) * .5) * (g.topHW - 50) * S * .9)); m.rotation.set(c.rot * .7 + i, c.rot, c.rot * .4);
    });
    const nf = this.fruit.length; while (this.fruitMeshes.length < nf) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ roughness: .6 })); m.scale.y = .55; this.gLiquid.add(m); this.fruitMeshes.push(m); }
    const fc = { pitaya: '#F2A4C8', morango: '#E63C58', violet: '#4a2a82', berry: '#8a1c48' }[this.spec.fruit] || '#E63C58';
    this.fruitMeshes.forEach((m, i) => { const f = this.fruit[i]; if (!f || f.delay > 0) { m.visible = false; return; } m.visible = true; m.material.color.set(fc); m.scale.x = m.scale.z = f.s * S * 1.1; m.scale.y = f.s * S * .65; m.position.set(f.u * (g.topHW - 40) * S, this.Y(f.y), Math.cos(i * 2.1) * (g.topHW - 60) * S * .5); m.rotation.set(f.rot, f.rot * .5, 0); });
  }

  _lobeGeo(l, g) {
    const i = l.i, hw = this._lobeHW(i) * S, h = this._lobeH(i) * S * Math.max(.02, l.g), last = i === this.cream.want - 1;
    const pts = []; const N = 14;
    pts.push([0, .12 * h]);
    for (let k = 0; k <= N; k++) { const a = k / N * Math.PI / 2; pts.push([hw * Math.pow(Math.cos(a), .62) * (k === 0 ? .96 : 1), -(.06 * h) + (1.1 * h) * Math.pow(Math.sin(a), .9)]); }
    if (last) { for (let k = 1; k <= 9; k++) { const s = k / 9; pts.push([hw * .3 * Math.pow(1 - s, 0.8) + .004, 1.1 * h + s * .5 * h]); } }
    else pts[pts.length - 1][0] = Math.max(.01, pts[pts.length - 1][0]);
    const geo = lathe(pts.reverse().map(p => p), 72);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), z = pos.getZ(v), yv = pos.getY(v); const r0 = Math.hypot(x, z); if (r0 < .01) continue; const ph = Math.atan2(x, z); const f = 1 + .05 * Math.sin(ph * 7 + yv * 16 / Math.max(.2, h * 6)) * Math.min(1, r0 / hw + .2); pos.setX(v, x * f); pos.setZ(v, z * f); }
    geo.computeVertexNormals(); return geo;
  }
  _updateCream(g) {
    const cr = this.cream; const lobes = cr.lobes;
    while (this.creamMeshes.length < 5) { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.creamMat); m.visible = false; this.gCream.add(m); this.creamMeshes.push(m); this.creamKey.push(''); }
    this.creamMeshes.forEach((m, i) => {
      const l = lobes[i]; if (!l || l.phase === 'fall') { m.visible = false; return; }
      const key = `${l.g.toFixed(3)}|${this._lobeY(i).toFixed(1)}|${this._lobeHW(i).toFixed(1)}|${cr.want}`;
      if (key !== this.creamKey[i]) { this.creamKey[i] = key; m.geometry.dispose(); m.geometry = this._lobeGeo(l, g); }
      m.visible = true; m.position.set(0, this.Y(this._lobeY(i)), 0);
    });
    const f = lobes.find(l => l.phase === 'fall');
    if (f) { const hw = this._lobeHW(f.i) * S * .5; this.blob.visible = true; this.blob.scale.set(hw, hw * .8, hw); this.blob.position.set(0, this.Y(f.y), 0); } else this.blob.visible = false;
    // bico de confeitar
    const bag = cr.bag; this._bag = this._bag || (() => { const m = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.5, 20), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .5 })); this.gCream.add(m); return m; })();
    this._bag.visible = bag > .03 && lobes.length > 0; if (this._bag.visible) { this._bag.position.set(Math.sin(this.t * 6) * .06, this.Y(this._lobeY(Math.min(lobes.length, cr.want - 1))) + 1.55, 0); this._bag.rotation.x = Math.PI; this._bag.scale.setScalar(.7 + bag * .3); }
  }

  _updateDrz(g) {
    const act = this.drz.find(d => d.started && d.p < 1);
    const cs = this.cream.lobes.map(l => l.g.toFixed(2)).join('') + this.cream.lobes.length;
    while (this.drzMeshes.length < this.drz.length) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ roughness: .18, clearcoat: .6, envMapIntensity: 1 })); m.userData = {}; this.gCream.add(m); this.drzMeshes.push(m); }
    this.drzMeshes.forEach((m, di) => {
      const d = this.drz[di]; if (!d || (!d.started && d.p <= 0)) { m.visible = false; return; }
      const key = d.p.toFixed(3) + cs + d.col; m.visible = true;
      const R = this._spread() * .92; const pts = [];
      const hasCream = this.cream.lobes.some(l => l.phase !== 'fall');
      for (let j = 0; j < 6; j++) {
        const alpha = j * 0.5236 + d.seed * .1, dir = j % 2 ? -1 : 1, off = ((j % 3) - 1) * R * .22;
        for (let k = 0; k <= 14; k++) {
          const s = dir * ((k / 14) * 2 - 1) * R * .95; const x = s * Math.cos(alpha) - off * Math.sin(alpha), z = s * Math.sin(alpha) + off * Math.cos(alpha);
          const rho = Math.hypot(x, z); const yy = (hasCream ? this._top(g.cx + rho) : this._surface()) - 2;
          pts.push(new THREE.Vector3(x * S, this.Y(yy) + .03, z * S));
        }
      }
      const upto = Math.max(2, Math.floor(pts.length * (1 - Math.pow(1 - d.p, 3))));
      if (key !== m.userData.key) {
        m.userData.key = key; m.geometry.dispose(); m.material.color.set(d.col);
        const sub = pts.slice(0, upto); if (sub.length < 2) { m.visible = false; return; }
        m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sub, false, 'catmullrom', .3), Math.min(400, sub.length * 3), .05, 8, false);
        m.userData.pts = sub;
      }
    });
    const b = this.bottle;
    if (act) {
      const m = this.drzMeshes[this.drz.indexOf(act)]; const pts = m && m.userData.pts; const tip = pts && pts[pts.length - 1];
      if (tip) { b.visible = true; b.position.set(tip.x, tip.y + 1.6, tip.z); b.getObjectByName('band').material.color.set(act.col); this.stream.visible = true; this.stream.material.color.set(act.col); this.stream.scale.set(.03, 1.5, .03); this.stream.position.set(tip.x, tip.y + .78, tip.z); }
    } else b.visible = false;
  }

  _updateTops(g) {
    const sp = this.spec; const dummy = this._dm || (this._dm = new THREE.Object3D());
    const inst = (mesh, arr, scale) => {
      let n = 0;
      for (const p of arr) { if (p.state === 'wait') continue; const rho = Math.abs(p.u) * this._spread(); p.th = p.th ?? p.rot; const th = p.th; dummy.position.set(Math.cos(th) * rho * S, this.Y(p.y) + .01, Math.sin(th) * rho * S); dummy.rotation.set(p.rot, p.th, p.rot * .5); if (mesh === this.bisc) dummy.scale.set(1.6 * p.s, .6 * p.s, 1.1 * p.s); else dummy.scale.setScalar((scale || 1) * p.s); dummy.updateMatrix(); mesh.setMatrixAt(n++, dummy.matrix); }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    };
    inst(this.gran, this.tops.granulado, 1); inst(this.chip, this.tops.chip, 1.2); inst(this.bisc, this.tops.biscoito, 1.1);
    this._updateCrumbs(g);
    const d = this.dust; let n = 0; const cc = C('#B0662C'), cg = C('#46230F');
    for (const [arr, col] of [[this.tops.canela, cc], [this.tops.cacau, cg]]) for (const p of arr) { if (p.state === 'wait' || n >= d.n) continue; const rho = Math.abs(p.u) * this._spread(), th = p.rot; d.pos[n * 3] = Math.cos(th) * rho * S; d.pos[n * 3 + 1] = this.Y(p.y) + .02; d.pos[n * 3 + 2] = Math.sin(th) * rho * S; d.col[n * 3] = col.r; d.col[n * 3 + 1] = col.g; d.col[n * 3 + 2] = col.b; n++; }
    d.geo.setDrawRange(0, n); d.geo.attributes.position.needsUpdate = true; d.geo.attributes.color.needsUpdate = true;
    // gotículas
    const q = this.dropsPts; let m = 0;
    for (const p of this.parts) { if (m >= q.n) break; const c = C(p.col); q.pos[m * 3] = this.X(p.x) * 1; q.pos[m * 3 + 1] = this.Y(p.y); q.pos[m * 3 + 2] = (Math.sin(m * 12.9) * .4); q.col[m * 3] = c.r; q.col[m * 3 + 1] = c.g; q.col[m * 3 + 2] = c.b; m++; }
    q.geo.setDrawRange(0, m); q.geo.attributes.position.needsUpdate = true; q.geo.attributes.color.needsUpdate = true;
    // vapor
    const st = this.steamPts; let k = 0; for (const s of this.steam) { if (k >= st.n) break; st.pos[k * 3] = this.X(s.x); st.pos[k * 3 + 1] = this.Y(s.y); st.pos[k * 3 + 2] = Math.sin(s.ph) * .3; const a = Math.sin(clamp(s.t / s.life) * Math.PI); st.col[k * 3] = st.col[k * 3 + 1] = st.col[k * 3 + 2] = a; k++; }
    st.geo.setDrawRange(0, k); st.geo.attributes.position.needsUpdate = true; st.geo.attributes.color.needsUpdate = true;
  }

  _updateCrumbs(g) {
    const want = (this.spec.tops.biscoitoFundo || 0) * 42; const arr = this.crumbs; const dummy = this._dm;
    while (arr.length > want) arr.pop();
    const rb = rng(arr.length * 17 + 5);
    while (arr.length < want && this.liquidDone !== undefined) { const th = (rb() - .5) * 2.2; const rho = .55 + rb() * .4; const bottom = rb() < .55; arr.push({ th, rho, y: this.Y(g.rimY) + .2 + rb() * .3, vy: 0, bottom, ty: bottom ? .12 + rb() * .22 : this.Y(g.fillBot) + (this.Y(g.rimY) - this.Y(g.fillBot)) * (.12 + rb() * .6), s: .55 + rb() * .9, rot: rb() * 6, wait: arr.length * .015 + rb() * .3 }); }
    let n = 0; const ri = yy => (g.hw(yy) - g.wall) * S;
    const dt = 1 / 60;
    for (const c of arr) {
      if (!this.liquidDone) { continue; }
      if (c.wait > 0) { c.wait -= dt; continue; }
      if (c.y > c.ty) { c.vy = Math.min(c.vy + 3 * dt, 1.9); c.y = Math.max(c.ty, c.y - c.vy * dt); } else if (!c.bottom) c.y -= 0.01 * dt;
      const rad = this._lastR || ri(g.fillBot) * 0.9; const R = (ri(g.rimY) * clamp((c.y - 0) / (this.H || 4)) + ri(g.fillBot) * (1 - clamp(c.y / (this.H || 4)))) * c.rho;
      const sway = c.bottom ? 0 : Math.sin(this.t * .7 + c.rot) * .02;
      dummy.position.set(Math.sin(c.th) * R, c.y + sway, Math.cos(c.th) * R); dummy.rotation.set(c.rot, c.rot * 1.7, 0); dummy.scale.set(c.s * 1.6, c.s * .65, c.s * 1.1); dummy.updateMatrix(); this.crIn.setMatrixAt(n++, dummy.matrix);
    }
    this.crIn.count = n; this.crIn.instanceMatrix.needsUpdate = true; if (this.crIn.instanceColor) this.crIn.instanceColor.needsUpdate = true;
  }
  _updateStripes(g) {
    const stp = this.stripes; const on = !g.hot && stp.col && stp.p > 0;
    if (!this.stripeMesh) { this.stripeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: this.stripeTex, transparent: true, roughness: .3, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.stripeMesh.renderOrder = 2; this.gLiquid.add(this.stripeMesh); }
    this.stripeMesh.visible = !!on; if (!on) { this._stripeKey = ''; return; }
    const key = this.sz.toFixed(3) + stp.col + stp.p.toFixed(2); if (key === this._stripeKey) return; this._stripeKey = key;
    const c = this.stripeCtx, W = this.stripeCv.width, Hh = this.stripeCv.height; c.clearRect(0, 0, W, Hh); const r = rng(21), p = 1 - Math.pow(1 - stp.p, 3);
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = (i + r() * .6) / 26 * W, len = Hh * (.28 + r() * .42) * p, w = 10 + r() * 12, sway = (r() - .5) * 26, ph = r() * TAU; c.beginPath(); for (let k = 0; k <= 20; k++) { const yy = 20 + len * k / 20; const xx = x + Math.sin(ph + k * .3) * 5 + sway * k / 20; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.strokeStyle = stp.col; c.lineWidth = w; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2.4; c.stroke(); }
    this.stripeTex.needsUpdate = true;
    const ym0 = g.rimY + 30, ym1 = g.botY - 20; const rr = y => (g.hw(y) - g.wall + .15) * S;
    const pts = []; for (let i = 0; i <= 8; i++) { const y = lerp(ym0, ym1, i / 8); pts.push([rr(y), this.Y(y)]); }
    this.stripeMesh.geometry.dispose(); this.stripeMesh.geometry = lathe(pts, 96, -Math.PI * .5, Math.PI * 1.0);
    // lathe uv.y vai de baixo para cima; invertido pela ordem dos pontos (cima->baixo): ajusta
    const uv = this.stripeMesh.geometry.attributes.uv; for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - uv.getY(v)); uv.needsUpdate = true;
  }

  _updateLid(g, sp) {
    const f = this.lidFall === undefined ? 1 : this.lidFall; const show = sp.lid || this.lidT > 0 || f < 1;
    this.gLid.visible = show; this.straw.visible = show && sp.straw;
    if (!show) return;
    const drop = f * 4.2; this.gLid.position.y = drop;
    const hotBlack = g.hot && !(sp.cream > 0); const dome = !hotBlack; const dh = (hotBlack ? 26 : this._lidH(g, sp)) * S;
    const R = (g.topHW + 6) * S; const yR = this.Y(g.rimY) + .01;
    const key = `${hotBlack}|${dh.toFixed(2)}|${R.toFixed(2)}|${g.rimY.toFixed(1)}`;
    if (key !== this._lidKey) {
      this._lidKey = key; this.lidMesh.geometry.dispose();
      const pts = [[R + .02, yR - .18], [R + .005, yR - .06], [R, yR]];
      if (hotBlack) { pts.push([R - .1, yR + dh], [0, yR + dh]); this.lidMesh.material = this.lidMats.black; }
      else { const N = 22; for (let k = 1; k <= N; k++) { const a = k / N * Math.PI / 2; pts.push([R * Math.pow(Math.cos(a), .6), yR + dh * Math.pow(Math.sin(a), .85)]); } this.lidMesh.material = this.lidMats.dome; }
      this.lidMesh.geometry = lathe(pts, 96);
      this.lidRim.geometry.dispose(); this.lidRim.geometry = new THREE.TorusGeometry(R + .005, .045, 10, 96); this.lidRim.position.y = yR - .02; this.lidRim.material.opacity = hotBlack ? 0 : .5;
      this.holeRing.position.set(0.24, yR + dh * .995, 0); this.holeRing.visible = !hotBlack;
    }
    // canudo
    const st = this._strawGeom(g, sp);
    if (sp.straw) {
      const top = -150, len = (-top + st.len) * S; this.straw.scale.set(1, len, 1);
      const cxs = this.X(st.px), cys = this.Y(st.py);
      const dir = new THREE.Vector2(Math.sin(st.a), -Math.cos(st.a)); const t = (st.len + top) / 2 * S;
      this.straw.position.set(cxs + dir.x * t, cys + dir.y * t + drop, 0); this.straw.rotation.z = st.a;
    }
  }

  _render3d() {
    const g = this.g, sp = this.spec; if (!g || !sp) return;
    this._ensureShell(g, sp);
    this._drawDecal(g, sp);
    this._updateLiquid(g, sp); this._updateIce(g); this._updateCream(g); this._updateDrz(g); this._updateTops(g); this._updateStripes(g); this._updateLid(g, sp);
    // câmera: órbita suave
    const px = this.pointer.x, py = this.pointer.y; this.idleT += 1 / 60;
    if (!this.dragging) { this.az += this.vaz; this.vaz *= .93; if (this.idleT > 2.5) { this.az *= .985; } this.el += (0.4 - py * .05 - this.el) * .02; }
    const H = (this.H || 4) ; const tgtY = H * .5 + .75; const az = this.az + px * .12;
    const dist = (this.aspect < 0.85 ? 22 : 16.8);
    this.camera.position.set(Math.sin(az) * Math.cos(this.el) * dist, tgtY + Math.sin(this.el) * dist, Math.cos(az) * Math.cos(this.el) * dist);
    this.camera.lookAt(0, tgtY, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
