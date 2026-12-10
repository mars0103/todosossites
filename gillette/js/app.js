import * as THREE from 'three';
import { Stage } from './stage.js';
import { HeadSystem } from './head.js';
import { buildRazor, buildStyler, buildCan, buildBottle, buildTowel, Bits, Mist } from './tools.js';
import { STYLES, RAZORS, STYLER, COMBS, FOAMS, TIPS } from './config.js';
import { Sfx } from './sfx.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const USER = 'Matheus';
let ready = false;

const S = {
  step: 0, mode: 'guided', style: 'cheia', razor: 'fusion5', foam: 'sens', sens: false, tool: null, comb: 'c2',
  pressed: false, clog: 0, dirt: 0, yaw: 0, yawT: 0, liftS: 0.25, before: null, tipKey: '', tipAt: 0,
  stats: { stamps: 0, foamed: 0, clean: 0, fast: 0, against: 0, withG: 0, styler: 0, towel: 0, after: 0 },
  metrics: { rente: 0, foam: 0, irr: 0, left: 1 }, metricsDirty: true, metricsAt: 0, uiAt: 0, speed: 0, afterAmt: 0
};
window.__gil = S;

// ---------- estado de entrada ----------
const ptr = { x: -1, y: -1, dirty: false, inside: false };
const hitO = { v: null }; let hit = null, prevHit = null, plane = new THREE.Vector3(), lastPlane = new THREE.Vector3();
const dirW = new THREE.Vector3(0, -1, 0), dirL = new THREE.Vector3(0, -1, 0), eyL = new THREE.Vector3(0, -1, 0);

// ---------- cena ----------
const sfx = new Sfx();
const stage = new Stage($('#gl'), { update: tick, beforeRender: syncLights });
const head = await HeadSystem.create(stage.renderer, { low: stage.low });
stage.scene.add(head.group);
const bits = new Bits(150); stage.scene.add(bits.mesh);
const mist = new Mist(); stage.scene.add(mist.group);
const ray = new THREE.Raycaster(); ray.far = 60;
window.__gil.head = head; window.__gil.stage = stage;

// ferramentas
const tools = {}; const toolRoot = new THREE.Group(); stage.scene.add(toolRoot);
const loader = new THREE.TextureLoader(); const canTex = {};
FOAMS.forEach(f => { canTex[f.id] = loader.load(f.can, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; stage.invalidate(); }); });
function getTool(name) {
  if (tools[name]) return tools[name];
  let o;
  if (name === 'razor') o = buildRazor(RAZORS.find(r => r.id === S.razor));
  else if (name === 'styler') { o = buildStyler(); o.setComb(COMBS.find(c => c.id === S.comb)); }
  else if (name === 'can') o = buildCan(FOAMS.find(f => f.id === S.foam), canTex[S.foam]);
  else if (name === 'bottle') o = buildBottle();
  else if (name === 'towel') o = buildTowel();
  if (name === 'can' || name === 'bottle') o.scale.setScalar(0.74); o.visible = false; o.traverse(m => { if (m.isMesh && !m.material.transparent) m.castShadow = true; }); toolRoot.add(o); tools[name] = o; o.userData.kind = name; return o;
}
function resetToolCache(name) { if (tools[name]) { toolRoot.remove(tools[name]); delete tools[name]; } }
let cur = null;
function selectTool(name) {
  S.tool = name; cur = name ? getTool(name) : null;
  for (const k in tools) tools[k].visible = tools[k] === cur;
  $$('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === name ? 'true' : 'false'));
  $('#combs')?.classList.toggle('on', name === 'styler');
  if (name === 'razor') refreshClogVisual();
  setTip(name === 'can' ? (S.step === 1 ? 'foamStart' : 'foamStart') : name === 'razor' ? 'light' : name === 'styler' ? 'long' : name === 'towel' ? 'towel' : name === 'bottle' ? 'after' : 'intro', true);
  stage.invalidate();
}

// ---------- entrada ----------
const cv = $('#gl');
cv.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.dirty = true; ptr.inside = true; stage.invalidate(); }, { passive: true });
cv.addEventListener('pointerdown', e => {
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.dirty = true; ptr.inside = true; S.pressed = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  prevHit = null; head.newStroke(); sfx.unlock(); stage.invalidate(); e.preventDefault();
});
const release = () => { S.pressed = false; prevHit = null; sfx.set(0, 0); head.newStroke(); stage.invalidate(); };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release); cv.addEventListener('pointerleave', () => { ptr.inside = false; if (!S.pressed) stage.invalidate(); });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- luzes dos pelos ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function syncLights() {
  if (!ready) return;
  const cam = stage.camera;
  _a.copy(stage.key.position).sub(stage.key.target.position).normalize().transformDirection(cam.matrixWorldInverse);
  _b.copy(stage.rim.position).normalize().multiplyScalar(1).add(_b.copy(stage.fill.position).normalize().multiplyScalar(0.6)).normalize().transformDirection(cam.matrixWorldInverse);
  head.setLights(_a, _b);
}

// ---------- pose da ferramenta ----------
const _n = new THREE.Vector3(), _P = new THREE.Vector3(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _t = new THREE.Vector3();
function updateHit() {
  if (!ptr.dirty) return; ptr.dirty = false;
  ray.setFromCamera(stage.ndc(ptr.x, ptr.y), stage.camera);
  hit = head.pick(ray);
  // ponto no plano à frente do rosto (quando fora)
  const o = ray.ray.origin, d = ray.ray.direction; const t = (1.15 - o.z) / d.z; plane.copy(o).addScaledVector(d, t);
}
function placeTool(dt) {
  if (!cur || (!ptr.inside && !S.pressed)) { if (cur) cur.visible = false; return false; }
  cur.visible = true;
  const onHead = !!hit; let P, n;
  if (onHead) { P = _P.copy(hit.local); head.group.localToWorld(P); n = _n.copy(hit.normal).transformDirection(head.group.matrixWorld); } else { P = _P.copy(plane); n = _n.set(0, 0, 1); }
  // movimento suavizado no plano tangente
  _t.copy(P).sub(lastPlane); const mv = _t.length(); lastPlane.copy(P);
  if (mv > 0.003) { _t.addScaledVector(n, -_t.dot(n)); if (_t.lengthSq() > 1e-8) { _t.normalize(); dirW.lerp(_t, Math.min(1, 0.25 + mv * 8)).normalize(); } }
  _Y.copy(dirW).addScaledVector(n, -dirW.dot(n)); if (_Y.lengthSq() < 1e-6) _Y.set(0, -1, 0).addScaledVector(n, n.y); _Y.normalize();
  const k = S.tool;
  const target = onHead ? (S.pressed ? (k === 'can' || k === 'bottle' ? 0.17 : k === 'towel' ? 0.045 : 0.0) : (k === 'can' || k === 'bottle' ? 0.30 : k === 'towel' ? 0.14 : 0.07)) : 0.0;
  S.liftS += (target - S.liftS) * Math.min(1, dt * 16);
  if (k === 'can' || k === 'bottle') {
    cur.quaternion.copy(stage.camera.quaternion); cur.position.copy(P).addScaledVector(n, S.liftS);
    if (S.pressed && onHead) cur.position.x += (Math.random() - 0.5) * 0.004;
  } else {
    _X.crossVectors(_Y, n).normalize(); _Z.copy(n); _M.makeBasis(_X, _Y, _Z); _Q.setFromRotationMatrix(_M);
    if (!cur.userData.q) cur.userData.q = new THREE.Quaternion();
    cur.quaternion.slerp(_Q, Math.min(1, dt * 18)); cur.position.copy(P).addScaledVector(n, S.liftS + (k === 'razor' || k === 'styler' ? 0.004 : 0));
    if (!onHead) { cur.position.y -= 0.0; }
  }
  return true;
}

// ---------- ações ----------
const _h = { u: 0, v: 0, tu: null, tv: null, local: new THREE.Vector3(), normal: new THREE.Vector3() };
const _v = new THREE.Vector3(), _ex = new THREE.Vector3(), _ey = new THREE.Vector3(), _w = new THREE.Vector3(), _vel = new THREE.Vector3();
let spraySeed = 0, tipTimer = 0;
function act(dt) {
  if (!S.pressed || !hit || !S.tool) { if (S.pressed && !hit) { prevHit = null; sfx.set(0, 0); } return false; }
  const k = S.tool;
  if (!prevHit) { prevHit = { u: hit.u, v: hit.v, local: hit.local.clone(), normal: hit.normal.clone() }; if (k !== 'can' && k !== 'bottle') return false; }
  const dist = hit.local.distanceTo(prevHit.local); const inst = dist / Math.max(dt, 0.004); S.speed += (inst - S.speed) * Math.min(1, dt * 8);
  const steps = clamp(Math.ceil(dist / 0.02), 1, 10); let did = false;
  _vel.copy(hit.local).sub(prevHit.local);
  if (dist > 0.004) { _vel.addScaledVector(hit.normal, -_vel.dot(hit.normal)); if (_vel.lengthSq() > 1e-9) { _vel.normalize(); if (eyL.dot(_vel) < -0.2 && dist > 0.01) { head.newStroke(); eyL.copy(_vel); } eyL.lerp(_vel, 0.35).normalize(); } }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps; _h.tu = hit.tu; _h.tv = hit.tv; _h.u = prevHit.u + (hit.u - prevHit.u) * t; _h.v = prevHit.v + (hit.v - prevHit.v) * t; _h.local.lerpVectors(prevHit.local, hit.local, t); _h.normal.lerpVectors(prevHit.normal, hit.normal, t).normalize();
    const sdt = dt / steps;
    if (k === 'razor') stampRazor(_h, sdt); else if (k === 'styler') stampStyler(_h, sdt); else if (k === 'can') sprayFoam(_h, sdt, i === steps); else if (k === 'towel') wipe(_h, sdt, dist / steps); else if (k === 'bottle') afterShave(_h, sdt, i === steps);
    did = true;
  }
  prevHit.u = hit.u; prevHit.v = hit.v; prevHit.local.copy(hit.local); prevHit.normal.copy(hit.normal);
  if (did) { S.metricsDirty = true; head.flush(); }
  return did;
}

function frameVecs(h) {
  _ey.copy(eyL).addScaledVector(h.normal, -eyL.dot(h.normal)); if (_ey.lengthSq() < 1e-6) _ey.set(0, -1, 0); _ey.normalize(); _ex.crossVectors(_ey, h.normal).normalize();
}
function stampRazor(h, dt) {
  const rz = RAZORS.find(r => r.id === S.razor); frameVecs(h);
  const g = head.grainAt([h.local.x, h.local.y, h.local.z], [h.normal.x, h.normal.y, h.normal.z]);
  const dot = _ey.x * g[0] + _ey.y * g[1] + _ey.z * g[2], against = dot < -0.15;
  const fm = FOAMS.find(f => f.id === S.foam), comfort = 1 / (fm.comfort * (S.sens ? 1 : 1.0));
  const p = { hw: rz.w / 2 * 0.95, hl: 0.032, eff: rz.eff, floor: rz.floor, irr: rz.irr, against, speed: S.speed, clog: S.clog, sens: S.sens ? 1.8 : 1.0, comfort: comfort * (S.sens ? 1.25 : 1) };
  const r = head.stampRazor(h, _ex, _ey, p);
  const st = S.stats; st.stamps++; if (r.foamAvg > 0.3) st.foamed++; if (S.clog < 0.6) st.clean++; if (S.speed > 3.2) st.fast++; if (r.hair > 4) { if (against) st.against++; else st.withG++; }
  // sujeira na lâmina
  const gain = r.foamRemoved * 0.00005 * 7 + r.hair * 0.000012;
  S.clog = clamp(S.clog + gain, 0, 1); S.dirt = clamp(S.dirt + r.hair * 0.00006 + r.foamRemoved * 0.00001, 0, 1);
  // partículas
  if (r.cut > 0.006 && Math.random() < 0.9) emitHair(h, Math.min(3, 1 + (r.cut * 14) | 0));
  if (r.foamRemoved > 0.8 && Math.random() < 0.5) emitFoam(h, 1, false);
  sfx.set(S.speed > 0.3 ? clamp(S.speed / 4, 0.08, 1) : 0.0, r.foamAvg > 0.25 ? 0.4 : 1);
  tipEval(r, against, dot);
  refreshClogVisual();
}
function stampStyler(h, dt) {
  const c = COMBS.find(x => x.id === S.comb); frameVecs(h);
  const r = head.stampComb(h, _ex, _ey, { hw: c.w / 2, hl: 0.03, len: c.len });
  if (r.hair > 2) { S.stats.styler++; if (Math.random() < 0.8) emitHair(h, Math.min(3, 1 + (r.cut * 10) | 0)); }
  sfx.set(clamp(S.speed / 3 + 0.25, 0.1, 0.8), 2);
}
function sprayFoam(h, dt, last) {
  const fm = FOAMS.find(f => f.id === S.foam); const rate = (S.step === 1 || S.mode === 'free' || S.step === 2 ? 1.05 : 0.8) / (1 + S.speed * 0.3);
  spraySeed += 1.7; head.stampFoam(h, 0.14 * fm.vol + 0.02, rate * dt * fm.vol * 5.5, spraySeed);
  if (!head.foam.visible) head.foam.visible = true;
  if (last && Math.random() < 0.7) emitFoam(h, 1, true);
  sfx.hissNow(1);
}
function wipe(h, dt, trav) {
  const rem = head.stampTowel(h, 0.19, clamp(trav * 14, 0.05, 0.6)); S.stats.towel++; sfx.set(0.25, 3);
  if (rem > 6 && Math.random() < 0.3) emitFoam(h, 1, false);
}
function afterShave(h, dt, last) {
  head.stampAfter(h, 0.24, dt * 5); S.stats.after++; S.afterAmt = clamp(S.afterAmt + dt * 0.4, 0, 1); sfx.hissNow(0.6);
  if (last) { _w.copy(h.local); head.group.localToWorld(_w); _n.copy(h.normal).transformDirection(head.group.matrixWorld); for (let i = 0; i < 2; i++) mist.emit(_w.clone().addScaledVector(_n, 0.15), new THREE.Vector3((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, 0.1)); }
}
function worldOf(h) { _w.copy(h.local); head.group.localToWorld(_w); return _w; }
function emitHair(h, n) {
  const P = worldOf(h).clone(), N = _n.copy(h.normal).transformDirection(head.group.matrixWorld);
  for (let i = 0; i < n; i++) bits.emit(P.clone().addScaledVector(N, 0.03).add(_t.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.04, 0)), new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.1 + Math.random() * 0.2, 0.15 + Math.random() * 0.3), 'hair');
}
function emitFoam(h, n, spray) {
  const P = worldOf(h).clone(), N = _n.copy(h.normal).transformDirection(head.group.matrixWorld);
  for (let i = 0; i < n; i++) bits.emit(P.clone().addScaledVector(N, spray ? 0.12 : 0.04).add(_t.set((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.06, 0)), new THREE.Vector3((Math.random() - 0.5) * 0.4, spray ? -0.2 : 0.1, 0.1 + Math.random() * 0.2), 'foam');
}
function refreshClogVisual() { const r = tools.razor; if (r && r.setClog) { r.setClog(S.clog, S.dirt); } }

// ---------- dicas ----------
function setTip(key, force) {
  const now = performance.now(); if (!force && (key === S.tipKey || now - S.tipAt < 2600)) return; S.tipKey = key; S.tipAt = now;
  const el = $('#tipTxt'); if (el.textContent !== TIPS[key]) { el.textContent = TIPS[key]; const c = $('#tip'); c.classList.remove('pop'); void 0; requestAnimationFrame(() => c.classList.add('pop')); }
}
let lastTipEval = 0;
function tipEval(r, against, dot) {
  const now = performance.now(); if (now - lastTipEval < 350) return; lastTipEval = now;
  if (r.foamAvg < 0.12 && r.texels > 0) return setTip('dry');
  if (S.clog > 0.72) return setTip('rinse');
  if (S.speed > 3.6) return setTip('fast');
  if (against && S.stats.withG < 25) return setTip('against');
  if (!against && r.hair > 6) return setTip(S.stats.withG > 35 && S.metrics.rente < 0.85 ? 'second' : 'with');
  if (S.metrics.left < 0.22 && S.metrics.rente > 0.8) return setTip('clean');
}

// ---------- métricas e UI ----------
const bar = (id, v) => { const el = $(id); if (!el) return; el.firstElementChild.style.transform = `scaleX(${clamp(v, 0, 1).toFixed(3)})`; el.nextElementSibling.textContent = Math.round(clamp(v, 0, 1) * 100) + '%'; };
function updateMetrics(force) {
  const now = performance.now(); if (!force && (!S.metricsDirty || now - S.metricsAt < 220)) return; S.metricsDirty = false; S.metricsAt = now;
  const m = S.metrics = head.metrics();
  const conf = clamp(1 - m.irr * 2.6, 0, 1), area = clamp(1 - m.left * 1.0, 0, 1);
  S.view = { rente: m.rente, conf, area, foam: m.foam };
  bar('#mRente', m.rente); bar('#mConf', conf); bar('#mArea', area);
  const fc = $('#foamCov'); if (fc) { fc.firstElementChild.style.transform = `scaleX(${clamp(m.foam / 0.85, 0, 1).toFixed(3)})`; $('#foamPct').textContent = Math.round(clamp(m.foam / 0.85, 0, 1) * 100) + '%'; }
  const bt = $('#btnToShave'); const ok = m.foam > 0.45; if (bt) { bt.disabled = !ok; bt.classList.toggle('ready', m.foam > 0.7); }
  if (S.step === 1) { if (m.foam > 0.7) setTip('foamOk'); else if (m.foam > 0.3) setTip('foamMore'); }
  const cl = $('#clogFill'); if (cl) cl.style.transform = `scaleX(${S.clog.toFixed(3)})`;
}

// ---------- animação / loop ----------
let wasActive = false;
function tick(dt, t) {
  if (!ready) return false;
  let anim = false;
  updateHit(); if (head.update(dt)) anim = true;
  if (Math.abs(S.yawT - S.yaw) > 0.0008) { S.yaw += (S.yawT - S.yaw) * Math.min(1, dt * 8); head.group.rotation.y = S.yaw; anim = true; ptr.dirty = true; }
  if (S.pressed) { anim = true; ptr.dirty = true; }
  const placed = placeTool(dt); if (placed && (ptr.inside || S.pressed)) { if (Math.abs(S.liftS) > 0.0005 || S.pressed) anim = anim || false; }
  if (act(dt)) anim = true;
  if (bits.update(dt)) anim = true; if (mist.update(dt)) anim = true;
  // aplica rotação do tool suave
  if (cur && Math.abs(cur.userData.lastLift - S.liftS) > 0.001) anim = true; if (cur) cur.userData.lastLift = S.liftS;
  if (S.pressed === false && wasActive) { sfx.set(0, 0); }
  wasActive = S.pressed;
  updateMetrics();
  if (S.clogAnim) { S.clog = Math.max(0, S.clog - dt * 2.4); S.dirt = Math.max(0, S.dirt - dt * 3); refreshClogVisual(); if (S.clog <= 0) S.clogAnim = false; anim = true; S.metricsDirty = true; }
  if (S.pressed && S.tool) sfx.tick(dt);
  return anim;
}

// ---------- fluxo ----------
function setStep(n, opts = {}) {
  S.step = n; document.body.dataset.step = n; document.body.dataset.mode = S.mode;
  $$('.stp').forEach(el => { const s = +el.dataset.step; el.classList.toggle('on', s === Math.min(n, 3)); el.classList.toggle('done', s < n); });
  $$('#panel > section').forEach(el => { el.hidden = el.dataset.for !== String(n) && !(S.mode === 'free' && n === 2 && el.dataset.for === 'free'); });
  const dock = $('#dock'); const list = S.mode === 'free' ? ['styler', 'razor', 'can', 'towel', 'bottle'] : n === 1 ? ['can'] : n === 2 ? ['razor', 'styler', 'can'] : n === 3 ? ['towel', 'bottle'] : [];
  $$('#dock button').forEach(b => { b.hidden = !list.includes(b.dataset.tool); }); dock.hidden = !list.length;
  $('#hud').hidden = n === 0 || n === 4; $('#hud').dataset.view = n === 1 ? 'foam' : 'shave';
  $('#btnRinseTop').hidden = !(n === 2 || S.mode === 'free');
  $('#result').hidden = n !== 4; $('#panel').hidden = n === 4;
  if (!opts.silent) selectTool(n === 1 ? 'can' : n === 2 ? (S.mode === 'free' ? 'styler' : 'razor') : n === 3 ? 'towel' : null);
  if (n === 0 || n === 4) { selectTool(null); if (n === 0) setTip('intro', true); }
  layoutFrame(); stage.invalidate(); updateMetrics(true);
  $('#panel').scrollTop = 0;
}
function layoutFrame() {
  const W = innerWidth, H = innerHeight; const pnl = $('#panel');
  if (W < 900) document.documentElement.style.setProperty('--sheet', (pnl.hidden ? 0 : pnl.getBoundingClientRect().height) + 'px');
  const pr = pnl.getBoundingClientRect(), tp = $('#top').getBoundingClientRect(), hd = $('#hud').hidden ? null : $('#hud').getBoundingClientRect(), dk = $('#dock').hidden ? null : $('#dock').getBoundingClientRect();
  const res = !$('#result').hidden;
  if (W < 900) {
    const top = tp.bottom + (hd ? hd.height + 8 : 6), bot = res ? H * 0.43 : (dk ? dk.top : pr.top) - 4;
    stage.setFrame(W / 2, (top + bot) / 2 + 4, W * 0.96, Math.max(180, bot - top));
  } else {
    const left = (S.step === 4 ? 0 : pr.right) + 10, right = hd ? hd.left - 8 : W - 20, top = tp.bottom + 4, bot = (dk ? dk.top : H - 50) - 6;
    if (res) stage.setFrame(W * 0.27, (top + H - 60) / 2, W * 0.5, H - top - 70); else stage.setFrame((left + right) / 2, (top + bot) / 2 + 22, right - left, bot - top + 40);
  }
}
addEventListener('resize', () => { layoutFrame(); });

function startGuided() {
  S.mode = 'guided'; head.resetMasks(); S.clog = 0; S.dirt = 0; S.stats = { stamps: 0, foamed: 0, clean: 0, fast: 0, against: 0, withG: 0, styler: 0, towel: 0, after: 0 }; S.afterAmt = 0; head.foam.visible = false;
  S.yawT = 0; S.yaw = 0; head.group.rotation.y = 0; beforeShot(); setStep(1); sfx.click();
}
function startFree() { S.mode = 'free'; head.resetMasks(); head.foam.visible = false; S.clog = 0; S.dirt = 0; S.yawT = S.yaw = 0; head.group.rotation.y = 0; S.stats = { stamps: 0, foamed: 0, clean: 0, fast: 0, against: 0, withG: 0, styler: 0, towel: 0, after: 0 }; S.afterAmt = 0; beforeShot(); setStep(2); S.tool = null; selectTool('styler'); setTip('free', true); sfx.click(); }

// foto antes/depois
function shot() {
  const r = stage.renderer, ry = head.group.rotation.y; head.group.rotation.y = 0; hideToolsForShot(true); r.render(stage.scene, stage.camera); hideToolsForShot(false); head.group.rotation.y = ry;
  const c = document.createElement('canvas'), W = 420, Hh = 540; c.width = W; c.height = Hh; const g = c.getContext('2d');
  const cam = stage.camera, p1 = new THREE.Vector3(-1.25, 1.55, 0).project(cam), p2 = new THREE.Vector3(1.25, -1.55, 0).project(cam);
  const sw = r.domElement.width, sh = r.domElement.height, x1 = (p1.x + 1) / 2 * sw, y1 = (1 - p1.y) / 2 * sh, x2 = (p2.x + 1) / 2 * sw, y2 = (1 - p2.y) / 2 * sh;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2; let h = y2 - y1, w = h * W / Hh; if (w < x2 - x1) { w = x2 - x1; h = w * Hh / W; }
  g.fillStyle = '#0a1033'; g.fillRect(0, 0, W, Hh); g.drawImage(r.domElement, cx - w / 2, cy - h / 2, w, h, 0, 0, W, Hh);
  return c.toDataURL('image/jpeg', 0.86);
}
function hideToolsForShot(h) { for (const k in tools) { if (h) { tools[k]._v = tools[k].visible; tools[k].visible = false; } else tools[k].visible = tools[k]._v; } bits.mesh.visible = !h; mist.group.visible = !h; }
function beforeShot() { S.before = shot(); }

// ---------- resultado ----------
function recommend(m) {
  const sty = S.style, used = RAZORS.find(r => r.id === S.razor);
  let prim, why = [], foam = FOAMS.find(f => f.id === S.foam), prof = [];
  prof.push(STYLES.find(s => s.id === sty).nome.toLowerCase()); prof.push(S.sens ? 'pele sensível' : 'pele normal');
  const small = ['cavanhaque', 'bigode', 'costeletas'].includes(sty);
  if (S.mode === 'free' || (small && S.stats.styler < 3)) { prim = STYLER; why = ['Contorno definido com os pentes de 2, 4 e 6 mm', 'Lâmina de precisão para linhas nítidas', 'Refis Fusion5 ProGlide, usável no chuveiro']; }
  else if (S.sens || m.conf < 0.72) { prim = RAZORS.find(r => r.id === 'fusion5'); why = ['Protetor com microtensores que seguem o contorno do rosto', 'Cinco lâminas para reduzir a pressão', 'Fita lubrificante indicadora']; foam = FOAMS.find(f => f.id === 'sens'); }
  else if (sty === 'sombra' && m.rente < 0.86 || (sty === 'cheia' && m.rente < 0.8)) { prim = RAZORS.find(r => r.id === 'fusion5'); why = ['Tecnologia de 5 lâminas, mais rente a cada passada', 'Aparador de precisão para costeletas e bigode', 'Cabo ergonômico com controle a cada barbear']; foam = FOAMS.find(f => f.id === 'fusion'); }
  else if (S.razor === 'presto') { prim = used; why = used.pontos; foam = FOAMS.find(f => f.id === 'sens'); }
  else if (S.razor === 'carbono') { prim = used; why = used.pontos; foam = FOAMS.find(f => f.id === 'carbono'); }
  else { prim = RAZORS.find(r => r.id === 'carbono'); why = ['Carvão ativado na fita lubrificante', 'Barbear que remove impurezas da pele', 'Refis compatíveis com os cabos MACH3']; foam = FOAMS.find(f => f.id === 'carbono'); }
  return { prim, why, foam, prof };
}
function showResult() {
  updateMetrics(true); const m = S.metrics, v = S.view; head.flush();
  const stt = S.stats, tot = Math.max(1, stt.stamps);
  const tech = clamp(0.5 * (stt.foamed / tot) + 0.3 * (stt.clean / tot) + 0.2 * (1 - stt.fast / tot), 0, 1);
  const after = clamp(S.afterAmt * 1.2, 0, 1);
  let nota = 10 * (0.46 * v.rente + 0.30 * v.conf + 0.18 * tech + 0.06 * after); nota = clamp(nota, 0, 10);
  const free = S.mode === 'free';
  const rec = recommend({ rente: v.rente, conf: v.conf });
  S.afterImg = shot();
  $('#baA').src = S.before; $('#baB').src = S.afterImg;
  $('#resNota').textContent = free ? '—' : nota.toFixed(1).replace('.', ',');
  const lab = free ? 'Estilo concluído' : nota >= 9 ? 'Barbeado de campeão' : nota >= 7.5 ? 'Barbeado de respeito' : nota >= 5.5 ? 'Bom começo' : 'Dá pra melhorar';
  $('#resLabel').textContent = lab;
  $('#resTitle').textContent = free ? `${USER}, seu estilo ficou assim.` : `${USER}, esse foi o seu barbear.`;
  $('#resNotaBox').hidden = free;
  const set = (id, val) => { const e = $(id); e.firstElementChild.style.transform = `scaleX(${clamp(val, 0, 1)})`; e.nextElementSibling.textContent = Math.round(clamp(val, 0, 1) * 100) + '%'; };
  set('#rRente', v.rente); set('#rConf', v.conf); set('#rTec', tech); set('#rPele', after);
  $('#resBars').hidden = free;
  $('#recName').textContent = rec.prim.nome; $('#recImg').src = rec.prim.img; $('#recImg').alt = rec.prim.nome; $('#recProf').textContent = 'Perfil: ' + rec.prof.join(' · ');
  $('#recWhy').innerHTML = rec.why.map(x => `<li>${x}</li>`).join('');
  $('#recCta').href = rec.prim.url; $('#recFoamTxt').textContent = rec.foam.nome; $('#recFoam').href = rec.foam.url; $('#recFoamImg').src = rec.foam.img;
  setStep(4, { silent: true }); layoutFrame(); stage.invalidate();
}

// ---------- UI ----------
function buildUI() {
  $('#styleList').innerHTML = STYLES.map(s => `<button type="button" class="chip" data-style="${s.id}" aria-pressed="${s.id === S.style}"><b>${s.nome}</b><small>${s.desc}</small></button>`).join('');
  const lvl = n => '<i class="dots" aria-hidden="true">' + [1, 2, 3, 4, 5].map(i => `<s class="${i <= n ? 'on' : ''}"></s>`).join('') + '</i>';
  $('#razorList').innerHTML = RAZORS.map(r => `<button type="button" class="card" data-razor="${r.id}" aria-pressed="${r.id === S.razor}"><span class="img"><img src="${r.img}" alt="" loading="lazy"></span><b>${r.linha}</b><small>${r.lam} lâminas</small><span class="rt"><em>Rente</em>${lvl(r.rente)}</span></button>`).join('');
  $('#foamList').innerHTML = FOAMS.map(f => `<button type="button" class="card sm" data-foam="${f.id}" aria-pressed="${f.id === S.foam}"><span class="img"><img src="${f.img}" alt="" loading="lazy"></span><b>${f.tipo}</b><small>${f.nome.replace(/^(Espuma|Gel) (Gillette )?/, '')}</small></button>`).join('');
  $('#combs').innerHTML = COMBS.map(c => `<button type="button" class="chip tiny" data-comb="${c.id}" aria-pressed="${c.id === S.comb}">${c.nome}</button>`).join('');
  $('#dock').innerHTML = `
  <button type="button" data-tool="razor" aria-label="Aparelho de barbear" hidden><span class="ti"><img id="dkRazor" src="${RAZORS.find(r => r.id === S.razor).img}" alt=""></span><em>Aparelho</em><kbd>1</kbd></button>
  <button type="button" data-tool="styler" aria-label="Aparador Styler" hidden><span class="ti"><img src="${STYLER.img}" alt=""></span><em>Styler</em><kbd>2</kbd></button>
  <button type="button" data-tool="can" aria-label="Espuma ou gel de barbear" hidden><span class="ti"><img id="dkCan" src="${FOAMS.find(f => f.id === S.foam).img}" alt=""></span><em>Espuma</em><kbd>3</kbd></button>
  <button type="button" data-tool="towel" aria-label="Toalha" hidden><span class="ti"><svg viewBox="0 0 64 48" aria-hidden="true"><rect x="6" y="8" width="52" height="32" rx="6" fill="#f2f5fa"/><rect x="6" y="14" width="52" height="5" fill="#0d2a9a"/><rect x="6" y="30" width="52" height="5" fill="#0d2a9a"/></svg></span><em>Toalha</em><kbd>4</kbd></button>
  <button type="button" data-tool="bottle" aria-label="Pós-barba" hidden><span class="ti"><svg viewBox="0 0 48 64" aria-hidden="true"><rect x="12" y="20" width="24" height="38" rx="8" fill="#1650c8"/><rect x="18" y="10" width="12" height="12" rx="2" fill="#cfd6e2"/><rect x="21" y="4" width="10" height="6" rx="2" fill="#15171c"/><rect x="16" y="30" width="16" height="14" rx="3" fill="#fff" opacity=".92"/></svg></span><em>Pós-barba</em><kbd>5</kbd></button>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.style) { S.style = b.dataset.style; pick('#styleList', b); head.setStyle(S.style, !reduced); if (reduced) head.hairMat.uniforms.uGrow.value = 1; sfx.click(); stage.invalidate(); S.metricsDirty = true; }
    else if (b.dataset.razor) { S.razor = b.dataset.razor; pick('#razorList', b); resetToolCache('razor'); $('#dkRazor').src = RAZORS.find(r => r.id === S.razor).img; renderRazorInfo(); sfx.click(); }
    else if (b.dataset.foam) { S.foam = b.dataset.foam; pick('#foamList', b); const f = FOAMS.find(x => x.id === S.foam); head.setFoamTint(f.tint); resetToolCache('can'); $('#dkCan').src = f.img; if (S.tool === 'can') selectTool('can'); $('#foamNote').textContent = f.nota; sfx.click(); stage.invalidate(); }
    else if (b.dataset.skin) { S.sens = b.dataset.skin === 'sens'; $$('#skinList button').forEach(x => x.setAttribute('aria-pressed', x === b)); sfx.click(); }
    else if (b.dataset.comb) { S.comb = b.dataset.comb; pick('#combs', b); if (tools.styler) tools.styler.setComb(COMBS.find(c => c.id === S.comb)); stage.invalidate(); sfx.click(); }
    else if (b.dataset.tool) { selectTool(b.dataset.tool); sfx.click(); }
  });
  $('#btnStart').onclick = startGuided; $('#btnFree').onclick = startFree;
  $('#btnToShave').onclick = () => { setStep(2); sfx.click(); }; $('#btnBack1').onclick = () => { setStep(0); };
  $('#btnDone2').onclick = () => { setStep(3); sfx.click(); }; $('#btnBack2').onclick = () => setStep(1);
  $('#btnResult').onclick = () => { showResult(); sfx.click(); }; $('#btnDoneFree').onclick = () => { showResult(); sfx.click(); };
  $('#btnRinse').onclick = rinse; $('#btnRinseTop').onclick = rinse;
  $('#btnReset').onclick = reset; $('#btnAgain').onclick = reset; $('#btnFree2').onclick = () => { $('#result').hidden = true; startFree(); };
  $('#rotL').onclick = () => rot(-0.55); $('#rotR').onclick = () => rot(0.55);
  $('#btnSound').onclick = () => { const on = sfx.toggle(); $('#btnSound').setAttribute('aria-pressed', on); $('#btnSound').querySelector('span').textContent = on ? 'Som ligado' : 'Som'; };
  $('#btnVapor').onclick = () => { const on = document.body.classList.toggle('vapor-on'); $('#btnVapor').setAttribute('aria-pressed', on); };
  $('#btnBackToFix').onclick = () => { $('#result').hidden = true; setStep(3, { silent: true }); selectTool('towel'); layoutFrame(); };
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    const k = e.key; if (k === 'ArrowLeft') rot(-0.4); else if (k === 'ArrowRight') rot(0.4); else if (k === 'r' || k === 'R') rinse();
    else if (/^[1-5]$/.test(k)) { const t = ['razor', 'styler', 'can', 'towel', 'bottle'][+k - 1]; const b = $(`#dock button[data-tool="${t}"]`); if (b && !b.hidden) selectTool(t); }
  });
  initBA(); renderRazorInfo();
}
function pick(sel, b) { $$(sel + ' button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
function renderRazorInfo() { const r = RAZORS.find(x => x.id === S.razor); $('#razorName').textContent = r.nome; $('#razorFeat').innerHTML = r.pontos.map(x => `<li>${x}</li>`).join(''); }
function rot(d) { S.yawT = clamp(S.yawT + d, -0.95, 0.95); stage.invalidate(); }
function rinse() { if (S.clog < 0.02) { setTip('rinse', true); return; } S.clogAnim = true; sfx.splash(); stage.invalidate(); const t = $('#toast'); t.textContent = 'Lâmina enxaguada'; t.classList.add('on'); clearTimeout(rinse._t); rinse._t = setTimeout(() => t.classList.remove('on'), 1400); }
function reset() { $('#result').hidden = true; head.resetMasks(); head.foam.visible = false; S.clog = 0; S.dirt = 0; S.mode = 'guided'; S.yawT = S.yaw = 0; head.group.rotation.y = 0; setStep(0); stage.invalidate(); }

// antes/depois
function initBA() {
  const w = $('#baWrap'); let rect = null, drag = false;
  const set = x => { const p = clamp((x - rect.left) / rect.width, 0.02, 0.98); w.style.setProperty('--p', (p * 100).toFixed(1) + '%'); w.querySelector('input').value = Math.round(p * 100); };
  w.addEventListener('pointerdown', e => { rect = w.getBoundingClientRect(); drag = true; w.setPointerCapture(e.pointerId); set(e.clientX); });
  w.addEventListener('pointermove', e => { if (drag) set(e.clientX); }); w.addEventListener('pointerup', () => drag = false);
  w.querySelector('input').addEventListener('input', e => w.style.setProperty('--p', e.target.value + '%'));
}

// ---------- start ----------
buildUI();
{ const au = head.author || {}; const f = document.querySelector('.foot'); f.textContent += ' Modelo 3D "' + (au.title || 'Face_man') + '" por ' + String(au.author || 'rahulchandwani023').split(' (')[0] + ' (' + String(au.license || 'CC-BY-4.0').split(' (')[0] + ', via Sketchfab).'; }
head.setFoamTint(FOAMS.find(f => f.id === S.foam).tint);
$('#foamNote').textContent = FOAMS.find(f => f.id === S.foam).nota;
$$('#skinList button').forEach(b => b.addEventListener('click', () => { }));
setStep(0);
// pré-aquecimento de shaders e ferramentas (evita engasgo no primeiro uso)
['razor', 'styler', 'can', 'bottle', 'towel'].forEach(n => getTool(n).visible = true); head.foam.visible = true;
stage.renderer.compile(stage.scene, stage.camera);
['razor', 'styler', 'can', 'bottle', 'towel'].forEach(n => tools[n].visible = false); head.foam.visible = false;
document.body.classList.remove('loading');
ready = true;
window.__gil.ready = true;
if (reduced) head.hairMat.uniforms.uGrow.value = 1;
stage.invalidate();
if (/[?&]fps=1/.test(location.search)) { window.__gil.startPerf = () => { }; }
