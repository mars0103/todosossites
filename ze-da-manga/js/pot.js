// Pote 3D translúcido com tirinhas, caldas em camadas, temperos em pó e coberturas.
import * as THREE from 'three';
import gsap from 'gsap';
import { potShellGeometry, syrupGeometry, potRadius, seededRandom } from './geo.js';
import { C } from './brand.js';
import { Layers } from './layers.js';



function glassMat(opacity, side) {
  const m = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.06, metalness: 0, transparent: true, opacity, side, depthWrite: false, envMapIntensity: 1.5 });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4);
      gl_FragColor.a = clamp(gl_FragColor.a + fr * 0.5, 0.0, 1.0);`);
  };
  return m;
}

export class Pot {
  constructor(fx) {
    this.fx = fx;
    this.group = new THREE.Group();
    this.body = new THREE.Group(); this.group.add(this.body);
    this.size = null; this.strips = [];
    this.stripMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: 0.4, emissive: 0xffffff, emissiveIntensity: 0.28 });
    this.layers = new Layers(this, fx); this.layers.install(this.stripMat);
    this.backMat = glassMat(0.09, THREE.BackSide); this.frontMat = glassMat(0.12, THREE.FrontSide);
    this.back = new THREE.Mesh(new THREE.BufferGeometry(), this.backMat); this.back.renderOrder = 1;
    this.front = new THREE.Mesh(new THREE.BufferGeometry(), this.frontMat); this.front.renderOrder = 5;
    this.rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 72), glassMat(0.34, THREE.DoubleSide)); this.rim.rotation.x = Math.PI / 2; this.rim.renderOrder = 5;
    this.body.add(this.back, this.front, this.rim);
    // label
    this.labelCanvas = document.createElement('canvas'); this.labelCanvas.width = 1024; this.labelCanvas.height = 512;
    this.labelTex = new THREE.CanvasTexture(this.labelCanvas); this.labelTex.colorSpace = THREE.SRGBColorSpace; this.labelTex.anisotropy = 4;
    this.label = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: this.labelTex, transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.label.renderOrder = 7; this.body.add(this.label);
    this.labelData = { name: '', phrase: '', seal: null };
    // coberturas
    this.toppings = {}; this.topGroup = new THREE.Group(); this.body.add(this.topGroup); this.topState = {};
    // tampa
    this.lidMat = new THREE.MeshStandardMaterial({ color: 0xE8452C, roughness: 0.3, metalness: 0, envMapIntensity: 1.1 });
    this.lid = new THREE.Group(); this.group.add(this.lid); this.lidClosed = false; this.lid.visible = false;
    this.activeAnim = 0;
  }

  setMangaTexture(map) { this.stripMat.map = map; this.stripMat.emissiveMap = map; this.stripMat.bumpMap = map; this.stripMat.bumpScale = 0.6; this.stripMat.needsUpdate = true; }

  setSize(size) {
    this.size = size; const h = size.altura;
    this.body.position.y = h / 2;
    this.back.geometry.dispose(); this.front.geometry.dispose();
    this.back.geometry = potShellGeometry(size); this.front.geometry = this.back.geometry;
    this.rim.geometry.dispose(); this.rim.geometry = new THREE.TorusGeometry(size.rTopo + 0.01, 0.055, 10, 72); this.rim.position.y = h / 2;
    // rótulo
    const lh = Math.min(1.05, h * 0.38), yc = -h / 2 + h * 0.4, rb = potRadius(size, yc - lh / 2) + 0.012, rt = potRadius(size, yc + lh / 2) + 0.012;
    const L = 2.0 / ((rb + rt) / 2);
    this.label.geometry.dispose(); this.label.geometry = new THREE.CylinderGeometry(rt, rb, lh, 40, 1, true, -L / 2, L);
    this.label.position.y = yc; this.labelAspect = ((rb + rt) / 2 * L) / lh;
    this.drawLabel();
    // tampa
    this.lid.clear();
    const lr = size.rTopo + 0.075;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr - 0.03, 0.2, 64), this.lidMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(lr - 0.35, 0.035, 8, 64), this.lidMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.11;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(lr - 0.01, 0.07, 10, 64), this.lidMat); lip.rotation.x = Math.PI / 2; lip.position.y = 0.04;
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.22), this.lidMat); tab.position.set(0, 0.1, lr - 0.1);
    this.lid.add(top, ring, lip, tab);
    this.lid.userData.openPose = { x: 0, y: size.altura + 2.6, z: 0 };
    if (!this.lidClosed) this.lid.position.set(this.lid.userData.openPose.x, this.lid.userData.openPose.y, this.lid.userData.openPose.z);
    else this.lid.position.set(0, h + 0.1, 0);
    this.layoutStrips(false); this.rebuildToppings();
  }

  setLidColor(hex) { this.lidMat.color.set(hex); }

  setLabel(name, phrase) { this.labelData.name = name; this.labelData.phrase = phrase; this.drawLabel(); }
  setSeal(img) { this.labelData.seal = img; this.drawLabel(); }
  drawLabel() {
    const c = this.labelCanvas, ctx = c.getContext('2d'), W = c.width, Hh = c.height, a = this.labelAspect || 2;
    ctx.clearRect(0, 0, W, Hh);
    // etiqueta: papel creme com contorno marrom
    const x = 10, y = Hh * 0.06, w = W - 20, h = Hh * 0.88, r = h * 0.28;
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = '#FFF3D2'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = C.brown; ctx.stroke();
    ctx.clip();
    ctx.fillStyle = '#FFE08A'; ctx.fillRect(x, y + h * 0.78, w, h * 0.3);
    ctx.restore();
    const s = h * 0.98;
    if (this.labelData.seal) ctx.drawImage(this.labelData.seal, x + 10, y + (h - s) / 2, s, s);
    const tx = x + s + 24, tw = w - s - 60;
    ctx.fillStyle = C.brown; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const name = (this.labelData.name || '').trim(), phrase = (this.labelData.phrase || '').trim();
    const cx = tx + tw / 2;
    ctx.font = '700 38px Nunito, sans-serif'; ctx.fillStyle = '#B5602A';
    ctx.fillText(name ? 'POTE DO(A)' : 'MANGA TEMPERADA', cx, y + h * 0.2);
    let fs = 118; const nm = name || 'É DO ZÉ';
    do { ctx.font = `${fs}px "Lilita One", sans-serif`; fs -= 4; } while (ctx.measureText(nm.toUpperCase()).width > tw && fs > 40);
    ctx.fillStyle = C.brown; ctx.fillText(nm.toUpperCase(), cx, y + h * 0.5);
    ctx.font = '800 34px Nunito, sans-serif';
    let ph = phrase || 'fruta fresca, tempero na mão';
    while (ctx.measureText(ph).width > tw && ph.length > 6) ph = ph.slice(0, -2);
    ctx.fillStyle = C.brown; ctx.fillText(ph, cx, y + h * 0.84);
    this.labelTex.needsUpdate = true; this.onChange?.();
  }

  /* ---------- tirinhas ---------- */
  rows() { return this.strips; }
  innerR(y) { return potRadius(this.size, y) - 0.12; }
  // posições alvo das tirinhas em pé dentro do pote (coordenadas do corpo, centro em y=0)
  computeSlots(n, seed = 7) {
    const rnd = seededRandom(seed), h = this.size.altura, slots = [];
    const Rm = potRadius(this.size, 0) - 0.3;
    for (let i = 0; i < n; i++) {
      let best = null;
      for (let k = 0; k < 40; k++) {
        const r = Math.sqrt(rnd()) * Rm, a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r;
        let md = 9; for (const s of slots) md = Math.min(md, Math.hypot(s.x - x, s.z - z));
        if (!best || md > best.md) best = { x, z, md, r, a };
        if (md > 0.36) break;
      }
      slots.push({ x: best.x, z: best.z, r: best.r, a: best.a, yaw: rnd() * 6.283, jit: rnd(), sw: 0.8 + rnd() * 0.3, st: 0.95 + rnd() * 0.1 });
    }
    return slots;
  }
  slotFor(i, n) { if (!this._slots || this._slots.length !== n) this._slots = this.computeSlots(n); return this._slots[i]; }
  stripTarget(mesh, i, n) {
    const s = this.slotFor(i, n), h = this.size.altura, len = mesh.geometry.userData.length;
    const sy = Math.min(2.1, (h - 0.27 - s.jit * 0.4) / len), half = len * sy / 2, Rm = potRadius(this.size, 0) - 0.3;
    let tilt = (s.r / Rm) * 0.3 + s.jit * 0.07;
    // limita para a ponta de cima ficar dentro do pote
    const yTop = -h / 2 + 0.12 + len * sy;
    const maxR = potRadius(this.size, yTop) - 0.22;
    while (tilt > 0.01 && s.r + Math.sin(tilt) * len * sy > maxR) tilt -= 0.01;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(s.a), 0, -Math.cos(s.a)), tilt).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw));
    const yc = -h / 2 + 0.12 + half * Math.cos(tilt);
    return { pos: new THREE.Vector3(s.x, yc, s.z), quat: q, scale: new THREE.Vector3(s.st, sy, s.sw) };
  }
  layoutStrips(animate) {
    const n = this.strips.length; if (!n || !this.size) return;
    this.strips.forEach((m, i) => {
      const t = this.stripTarget(m, i, n);
      if (!animate) { m.position.copy(t.pos); m.quaternion.copy(t.quat); m.scale.copy(t.scale); }
    });
  }
  // faz uma tirinha voar até o lugar no pote
  flyStrip(mesh, i, n, delay, done) {
    this.body.attach(mesh);
    const t = this.stripTarget(mesh, i, n), p0 = mesh.position.clone(), q0 = mesh.quaternion.clone(), s0 = mesh.scale.clone();
    const o = { p: 0 };
    gsap.to(o, {
      p: 1, duration: 0.95, delay, ease: 'power2.inOut',
      onUpdate: () => {
        mesh.position.lerpVectors(p0, t.pos, o.p); mesh.position.y += Math.sin(o.p * Math.PI) * (this.size.altura * 0.75 + 0.6);
        mesh.quaternion.slerpQuaternions(q0, t.quat, o.p); mesh.scale.lerpVectors(s0, t.scale, o.p);
        this.onChange?.();
      },
      onComplete: () => { mesh.position.copy(t.pos); done?.(); this.onChange?.(); }
    });
  }

  /* ---------- coberturas ---------- */
  makeTopping(def) {
    const T = def.tipo, N = 900; let geo, rough = 0.8;
    if (T === 'flake') geo = new THREE.BoxGeometry(0.11, 0.014, 0.07);
    else if (T === 'chunk') { geo = new THREE.IcosahedronGeometry(0.05, 0); geo.scale(1.3, 0.8, 1); }
    else if (T === 'crumb') { geo = new THREE.DodecahedronGeometry(0.034, 0); geo.scale(1.2, 0.8, 1); }
    else if (T === 'sprinkle') geo = new THREE.CapsuleGeometry(0.009, 0.05, 2, 6);
    else { geo = new THREE.SphereGeometry(0.04, 10, 8); rough = 0.25; }
    const mat = new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0 });
    const im = new THREE.InstancedMesh(geo, mat, N); im.count = 0; im.frustumCulled = false;
    const rnd = seededRandom(def.id.length * 17 + def.id.charCodeAt(0)), col = new THREE.Color();
    const data = [];
    for (let i = 0; i < N; i++) {
      data.push({ a: rnd() * 6.283, r: Math.sqrt(rnd()), jy: rnd(), rot: [rnd() * 6.283, rnd() * 6.283, rnd() * 6.283], sc: 0.8 + rnd() * 0.5, delay: rnd() * 0.5, t0: -1 });
      col.set(def.cores[(rnd() * def.cores.length) | 0]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06); im.setColorAt(i, col);
    }
    im.userData = { data, def, shown: 0 };
    this.topGroup.add(im); return im;
  }
  rebuildToppings() { Object.values(this.toppings).forEach(im => this.placeToppings(im)); }
  placeToppings(im, now = performance.now()) {
    if (!this.size) return false;
    const { data, shown } = im.userData, h = this.size.altura, topY = h / 2 - 0.5, R = this.size.rTopo - 0.32;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    let falling = false;
    for (let i = 0; i < im.count; i++) {
      const d = data[i], k = d.t0 < 0 ? 1 : Math.min(1, Math.max(0, (now - d.t0 - d.delay * 400) / 650));
      if (k < 1) falling = true;
      const ease = 1 - Math.pow(1 - k, 3), mound = Math.pow(1 - d.r, 1.1) * 0.55;
      p.set(Math.cos(d.a) * d.r * R, topY + mound + d.jy * 0.3 + (1 - ease) * 1.9, Math.sin(d.a) * d.r * R);
      e.set(d.rot[0], d.rot[1], d.rot[2]); q.setFromEuler(e); s.setScalar(d.sc * 1.3 * (k < 0.05 ? k * 20 : 1));
      m.compose(p, q, s); im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true; return falling;
  }
  setToppings(list) {
    const ids = new Set(list.map(s => s.id));
    for (const s of list) {
      let im = this.toppings[s.id]; if (!im) im = this.toppings[s.id] = this.makeTopping(s);
      const target = Math.round((s.tipo === 'flake' ? 260 : 150) * s.amt * (s.tipo === 'sprinkle' ? 1.1 : 1));
      const { data } = im.userData, now = performance.now();
      for (let i = im.count; i < target; i++) data[i].t0 = now;
      im.count = target; im.visible = true;
    }
    for (const [id, im] of Object.entries(this.toppings)) if (!ids.has(id)) { im.count = 0; im.visible = false; }
    this.topAnimUntil = performance.now() + 1200; this.onChange?.();
  }
  tick(now) {
    let busy = false;
    if (now < (this.topAnimUntil || 0)) for (const im of Object.values(this.toppings)) if (im.visible) busy = this.placeToppings(im, now) || busy;
    return busy;
  }

  /* ---------- tampa ---------- */
  closeLid(on, cb) {
    const h = this.size.altura, o = this.lid.userData.openPose; if (!on && !this.lid.visible) return cb?.(); this.lidClosed = on; this.lid.visible = true;
    const from = this.lid.position.clone(), to = on ? new THREE.Vector3(0, h + 0.12, 0) : new THREE.Vector3(o.x, o.y, o.z);
    const rx0 = this.lid.rotation.x, p = { t: 0 };
    gsap.to(p, { t: 1, duration: on ? 1.1 : 0.7, ease: 'power2.inOut', onUpdate: () => {
      this.lid.position.lerpVectors(from, to, p.t); this.lid.position.y += Math.sin(p.t * Math.PI) * (on ? 1.6 : 0.9);
      this.lid.rotation.x = rx0 * (1 - p.t) + Math.sin(p.t * Math.PI) * 0.5 * (on ? 1 : -1); this.lid.rotation.z = Math.sin(p.t * Math.PI) * 0.35;
      this.onChange?.();
    }, onComplete: () => { this.lid.rotation.set(0, 0, 0); this.lid.position.copy(to); if (!on) this.lid.visible = false; this.onChange?.(); cb?.(); } });
  }
}
