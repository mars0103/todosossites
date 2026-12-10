import * as THREE from 'three';
import { Stage, Q, setLow, buildStreet, blobTexture } from './js/stage.js';
import { createHouse, FRAME_COLORS, GLASS_TYPES, PART_KEYS } from './js/house.js';

const nav = document.getElementById('nav');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 800;
const isMobile = () => innerWidth < 800;
if (params.get('q')) Q.locked = true;
if (params.get('q') === 'low' || (coarse && params.get('q') !== 'high')) setLow(true);

gsap.registerPlugin(ScrollTrigger);

// ---------- ponteiro global ----------
const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: innerWidth / 2, py: innerHeight / 2 };
addEventListener('pointermove', e => {
  mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1;
  mouse.px = e.clientX; mouse.py = e.clientY;
}, { passive: true });

// ---------- lenis ----------
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return; e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(el, { offset: id === '#montagem' ? 0 : -10, duration: 1.6 }); else el.scrollIntoView();
}));

// ---------- menu mobile ----------
const burger = $('#burger'), menu = $('#menu');
function closeMenu() { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); }
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); document.body.classList.toggle('menu-open', o); });

// ---------- utilidades de texto ----------
function splitLinesBR(el) {
  const parts = el.innerHTML.split(/<br\s*\/?>/i);
  el.innerHTML = parts.map(p => `<span class="ln"><span class="li">${p}</span></span>`).join('');
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
}
function splitWords(el, cls = 'wd') {
  const walk = n => {
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.appendChild(document.createTextNode(' ')); else { const s = document.createElement('span'); s.className = cls; s.textContent = w; f.appendChild(s); } });
        c.replaceWith(f);
      } else walk(c);
    });
  };
  walk(el);
}
$$('.rv').forEach(splitLinesBR);
$$('.st-l').forEach(l => splitWords(l));
$$('.tq blockquote').forEach(b => splitWords(b, 'tw'));

// ---------- cursor + magnético ----------
const cursor = $('#cursor');
if (!coarse && !reduced) {
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' }), cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); cursor.classList.add('show'); document.documentElement.classList.add('cur'); }, { passive: true });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('a,button,[data-cursor],input,select,textarea,label');
    const lab = e.target.closest('[data-cursor]');
    cursor.classList.toggle('big', !!t);
    cursor.classList.toggle('lab', !!(lab && lab.dataset.cursor));
    cursor.firstElementChild.textContent = lab ? lab.dataset.cursor : '';
    if (e.target.closest('#cXp,#cCfg')) { cursor.classList.add('drag'); cursor.firstElementChild.textContent = 'ARRASTE'; cursor.classList.add('lab'); } else cursor.classList.remove('drag');
  });
  $$('.mag').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power3' }); });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)' }));
  });
} else cursor.remove();

// =====================================================================
//  3D — HERO
// =====================================================================
const hero = new Stage($('#cHero'), { alpha: true, shadows: true, exposure: 1.05 });
const street = buildStreet(hero);
const hh = createHouse({ modules: 4, low: Q.low });
hh.root.position.set(-0.4, 0.12, 0); hero.scene.add(hh.root);
hh.setExplode(0.85);
hero.onResize = (w, h) => {
  const a = w / h; hero.dist = Math.max(18.2, (isMobile() ? 12.5 : 16.5) / (a * 0.536));
};
hero.resize(true);
const heroLook = new THREE.Vector3(0.2, 2.95, 0);
hero.updates.push((t) => {
  mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
  hh.root.rotation.y = -0.34 + mouse.x * 0.22 + Math.sin(t * 0.35) * 0.025;
  const d = hero.dist;
  hero.camera.position.set(mouse.x * 1.1 - 1.2, 1.25 - mouse.y * 0.25, d);
  hero.camera.lookAt(heroLook.x + mouse.x * 0.3, heroLook.y + (isMobile() ? 0.2 : 0), 0);
  street.update(t);
});

// =====================================================================
//  3D — CARD P&B
// =====================================================================
const mono = new Stage($('#cMono'), { alpha: true, shadows: false, exposure: 1.0 });
const monoStreet = buildStreet(mono);
const mh = createHouse({ modules: 4, low: Q.low });
mh.root.position.set(-0.4, 0.12, 0); mono.scene.add(mh.root);
const MS = { az: -0.55, taz: -0.55 };
mono.onResize = (w, h) => { mono.dist = Math.max(14, 11 / ((w / h) * 0.536) * 0.98); };
mono.resize(true);
mono.updates.push(t => {
  MS.az += (MS.taz - MS.az) * 0.04;
  mh.root.rotation.y = MS.az + Math.sin(t * 0.4) * 0.12;
  mono.camera.position.set(-1.2, 1.3, mono.dist); mono.camera.lookAt(-0.6, 3.1, 0);
  monoStreet.update(t * 0.9);
});
$$('.fc').forEach(c => { c.addEventListener('pointerenter', () => { MS.taz = parseFloat(c.dataset.az); }); });

// =====================================================================
//  3D — VISTA DESMONTÁVEL
// =====================================================================
const PARTS = [
  { k: 'foundation', n: '01', t: 'FUNDAÇÃO', spec: '48 M² · 3 DIAS', side: 'l', desc: 'Radier de concreto armado sobre 6 estacas de aço. Nivela o terreno e ancora os módulos com chumbadores que dispensam obra molhada.', m: [['ÁREA', '48 m²'], ['ESTACAS', '6 un'], ['MONTAGEM', '3 dias']] },
  { k: 'ground', n: '02', t: 'MÓDULO TÉRREO', spec: '30 M² · 2 DIAS', side: 'r', desc: 'Cápsulas de aço com moldura grafite brilhante e cantos de 66 cm de raio. Chegam prontas, com piso, elétrica e hidráulica.', m: [['ÁREA', '15 m² / mód.'], ['PESO', '4,2 t'], ['MONTAGEM', '2 dias']] },
  { k: 'upper', n: '03', t: 'MÓDULO SUPERIOR', spec: '30 M² · 1 DIA', side: 'l', desc: 'Segundo andar deslocado em balanço de 1,1 m, criando varanda coberta e a silhueta característica da casa.', m: [['ÁREA', '15 m² / mód.'], ['BALANÇO', '1,1 m'], ['MONTAGEM', '1 dia']] },
  { k: 'glass', n: '04', t: 'PELE DE VIDRO', spec: 'U 0,9 W/M²K', side: 'r', desc: 'Vidro laminado triplo, baixo-emissivo, com camada de controle solar. Opções clara, fumê, bronze e fosca.', m: [['ÁREA', '64 m²'], ['ISOL. ACÚSTICO', '38 dB'], ['MONTAGEM', '1 dia']] },
  { k: 'interior', n: '05', t: 'INTERIORES', spec: '8 AMBIENTES · 1 DIA', side: 'l', desc: 'Mobília sob medida, cortinas de linho translúcido e iluminação quente embutida, tudo dimensionado para a cápsula.', m: [['AMBIENTES', '8'], ['LUZ', '2700 K'], ['MONTAGEM', '1 dia']] },
  { k: 'solar', n: '06', t: 'TELHADO SOLAR', spec: '14 kWp · 62 KWH/DIA', side: 'r', desc: 'Painéis monocristalinos de alta eficiência em bandeja ventilada. Gera mais energia do que a casa consome.', m: [['POTÊNCIA', '14 kWp'], ['GERAÇÃO', '62 kWh/dia'], ['MONTAGEM', '1 dia']] },
];
const xpPin = $('#xpPin');
const xp = new Stage($('#cXp'), { alpha: false, bloom: true, shadows: false, exposure: 1.0 });
xp.scene.background = new THREE.Color(0x0b0d11); xp.scene.fog = new THREE.Fog(0x0b0d11, 45, 100);
xp.initComposer();
const xk = new THREE.DirectionalLight(0xfff0dc, 2.6); xk.position.set(9, 15, 11);
const xr = new THREE.DirectionalLight(0x6fd3ff, 2.2); xr.position.set(-12, 7, -9);
const xf = new THREE.HemisphereLight(0x8aa4c8, 0x101216, 0.5);
xp.scene.add(xk, xr, xf);
const grid = new THREE.GridHelper(120, 60, 0x2b3646, 0x161b24); grid.position.y = -3.4; xp.scene.add(grid);
const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(60,110,160,.38)'); r.addColorStop(1, 'rgba(11,13,17,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false }));
floorDisc.rotation.x = -Math.PI / 2; floorDisc.position.y = -3.39; xp.scene.add(floorDisc);
const xh = createHouse({ modules: 4, low: Q.low, simpleGlass: true, tint: 0x9ed6f5 });
xh.root.position.set(-0.4, 0.6, 0); xp.scene.add(xh.root);
xh.mats.ghost.color.setHex(0x7ad8ff);

const XS = { e: 0, scroll: 0, manual: null, userAz: 0, userPol: 0, drag: false, sel: null, hover: null, focusK: 0, planK: 0, cut: false, idle: 0, tgt: new THREE.Vector3(), cen: new THREE.Vector3() };
const pLabels = {}; const svgL = $('#xpLines'); const labWrap = $('#xpLabels');
PARTS.forEach(p => {
  const b = document.createElement('button'); b.className = 'xl ' + p.side; b.dataset.k = p.k;
  b.innerHTML = `<b>${p.n} ${p.t}</b><span>${p.spec}</span>`;
  labWrap.appendChild(b);
  const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', 3.5);
  svgL.append(ln, dot);
  pLabels[p.k] = { b, ln, dot, w: 120 };
  b.addEventListener('pointerenter', () => hoverPart(p.k, null)); b.addEventListener('pointerleave', () => hoverPart(null)); b.addEventListener('focus', () => hoverPart(p.k, null)); b.addEventListener('blur', () => hoverPart(null));
  b.addEventListener('click', () => selectPart(XS.sel === p.k ? null : p.k));
});
const idxEl = $('#xpIndex'); idxEl.innerHTML = PARTS.map(p => `<li data-k="${p.k}">${p.n}</li>`).join('');
const card = $('#xpCard');
function cardHTML(p) { return `<span class="mono cn">${p.n} / 06</span><h4>${p.t}</h4><p>${p.desc}</p><dl class="mono">${p.m.map(m => `<div><dt>${m[0]}</dt><dd>${m[1]}</dd></div>`).join('')}</dl>`; }
function showCard(k, x, y) {
  if (!k) { card.classList.remove('on'); return; }
  const p = PARTS.find(q => q.k === k);
  if (card.dataset.k !== k) { card.innerHTML = cardHTML(p); card.dataset.k = k; }
  card.classList.add('on');
  if (x != null && !isMobile()) {
    const W = xpPin.clientWidth, H = xpPin.clientHeight, cw = 290, ch = 250;
    card.style.left = clamp(x + 22, 12, W - cw - 12) + 'px'; card.style.top = clamp(y + 18, 70, H - ch - 90) + 'px'; card.style.right = 'auto'; card.style.bottom = 'auto'; card.classList.remove('docked');
  } else { card.classList.add('docked'); card.style.left = card.style.top = card.style.right = card.style.bottom = ''; }
}
function hoverPart(k, pt) {
  XS.hover = k;
  xh.setHighlight(k || XS.sel);
  Object.values(pLabels).forEach(l => l.b.classList.toggle('hi', l.b.dataset.k === (k || XS.sel)));
  $$('#xpIndex li').forEach(li => li.classList.toggle('hi', li.dataset.k === (k || XS.sel)));
  if (k) showCard(k, pt ? pt.x : null, pt ? pt.y : null); else if (XS.sel) showCard(XS.sel, null, null); else showCard(null);
}
function selectPart(k) {
  XS.sel = k;
  if (k && XS.e < 0.4) tweenManual(0.75);
  hoverPart(XS.hover);
  if (k) showCard(k, null, null);
}
function tweenManual(v, dur = 2.2) {
  XS.manual = XS.e; gsap.killTweensOf(XS, 'manual');
  gsap.to(XS, { manual: v, duration: reduced ? 0.01 : dur, ease: 'power2.inOut' });
}
// scroll pin
let lastP = 0;
function xpProgress(p) { return clamp((p - 0.06) / 0.78, 0, 1); }
if (!reduced) {
  ScrollTrigger.create({
    trigger: '#montagem', start: 'top top', end: () => '+=' + Math.round(innerHeight * (isMobile() ? 2.4 : 3.4)), pin: '#xpPin', scrub: 0.5, anticipatePin: 1,
    onUpdate: s => { XS.scroll = xpProgress(s.progress); if (Math.abs(s.progress - lastP) > 0.0008) { if (XS.manual !== null && !XS.cut) { gsap.killTweensOf(XS, 'manual'); XS.manual = null; } } lastP = s.progress; },
  });
} else { $('#montagem').classList.add('static'); }
ScrollTrigger.create({ trigger: '#montagem', start: 'top 10%', end: 'bottom bottom-=1', onToggle: s => nav.classList.toggle('hide', s.isActive) });
// drag para orbitar
const cXp = $('#cXp'); let drag = null;
cXp.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; XS.drag = true; cXp.setPointerCapture(e.pointerId); });
cXp.addEventListener('pointermove', e => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    XS.userAz -= dx * 0.006; XS.userPol = clamp(XS.userPol - dy * 0.004, -0.9, 0.5); return;
  }
  pick(e);
});
cXp.addEventListener('pointerup', e => { const was = drag; drag = null; XS.drag = false; XS.idle = 0; if (was && was.moved < 6) { const h = pickAt(e); selectPart(h && h === XS.sel ? null : h); } });
cXp.addEventListener('pointerleave', () => { if (!drag) hoverPart(null); });
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pickAt(e) {
  const r = cXp.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, xp.camera);
  const hits = ray.intersectObjects(xh.root.userData.meshes, false);
  for (const h of hits) { if (h.object.visible && h.object.parent && h.object.userData.part) { let o = h.object, ok = true; while (o) { if (o.visible === false) ok = false; o = o.parent; } if (ok) return h.object.userData.part; } }
  return null;
}
function pick(e) { const k = pickAt(e); const r = cXp.getBoundingClientRect(); if (k !== XS.hover) hoverPart(k, { x: e.clientX - r.left, y: e.clientY - r.top }); else if (k) showCard(k, e.clientX - r.left, e.clientY - r.top); cXp.style.cursor = k ? 'pointer' : 'grab'; }
// controles
const rng = $('#xpRange'); let rngActive = false;
rng.addEventListener('input', () => { rngActive = true; gsap.killTweensOf(XS, 'manual'); XS.manual = rng.value / 100; });
rng.addEventListener('change', () => { rngActive = false; });
$('#xpToggle').addEventListener('click', () => { tweenManual(XS.e < 0.5 ? 1 : 0); });
$('#xpCut').addEventListener('click', e => {
  XS.cut = !XS.cut; e.currentTarget.setAttribute('aria-pressed', XS.cut); e.currentTarget.classList.toggle('on', XS.cut);
  xh.setClipY(XS.cut ? 2.05 : null);
  if (XS.cut) { tweenManual(0, 1.2); selectPart(null); } else XS.manual = null;
});
$('#xpReset').addEventListener('click', () => { XS.userAz = XS.userPol = 0; selectPart(null); hoverPart(null); });

const _v = new THREE.Vector3(), _b = new THREE.Box3();
xp.updates.push((t, dt) => {
  // alvo de explosão
  let target = XS.manual !== null ? XS.manual : XS.scroll;
  if (XS.cut && XS.manual === null) target = 0;
  XS.e += (target - XS.e) * (XS.manual !== null && !rngActive && gsap.isTweening(XS) ? 1 : 0.14);
  if (Math.abs(target - XS.e) < 0.0004) XS.e = target;
  const e = XS.e; xh.setExplode(e);
  XS.planK += ((XS.cut ? 1 : 0) - XS.planK) * 0.08;
  XS.focusK += ((XS.sel ? 1 : 0) - XS.focusK) * 0.07;
  if (!XS.drag) { XS.idle += dt; if (XS.idle > 3) { XS.userAz *= 0.985; XS.userPol *= 0.985; } }
  if (!rngActive) rng.value = Math.round(e * 100);
  $('#xpPct').textContent = String(Math.round(e * 100)).padStart(3, '0');
  $('#xpToggle').textContent = e > 0.5 ? 'ASSEMBLE' : 'EXPLODE';
  // câmera orbitando em arco
  const te = ease(e);
  const asp = xp.w / xp.h;
  const tz = ease(Math.min(1, e * 1.7));
  const fov = asp < 0.8 ? 46 : 30; if (xp.camera.fov !== fov) { xp.camera.fov = fov; xp.camera.updateProjectionMatrix(); }
  const tn = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2));
  let az = lerp(0.62, -0.5, te) + XS.userAz, pol = lerp(1.4, 1.2, te) + XS.userPol, dist = Math.max(lerp(10, 20.5, tz) / tn, lerp(13, 17, tz) / (asp * tn));
  const tgt = XS.tgt.set(0.3, lerp(2.7, 5.3, tz), 0);
  if (XS.focusK > 0.001 && XS.sel) {
    _b.copy(xh.partBox(XS.sel)); _b.getCenter(XS.cen); const sz = _b.getSize(_v).length();
    tgt.lerp(XS.cen, ease(XS.focusK)); dist = lerp(dist, Math.max(10, sz * 1.25 + 4) * Math.max(1, 1.2 / asp), ease(XS.focusK));
  }
  const pk = ease(XS.planK);
  if (pk > 0.001) { pol = lerp(pol, 0.28, pk); dist = lerp(dist, 17 * Math.max(1, 1.1 / asp), pk); tgt.y = lerp(tgt.y, 1.6, pk); az = lerp(az, 0.25 + XS.userAz, pk); }
  const sp = Math.sin(pol);
  xp.camera.position.set(tgt.x + dist * sp * Math.sin(az), tgt.y + dist * Math.cos(pol), tgt.z + dist * sp * Math.cos(az));
  xp.camera.lookAt(tgt);
  // labels
  layoutLabels(e);
});
function layoutLabels(e) {
  const W = xp.w, H = xp.h; const show = e > 0.08 && !XS.cut;
  const mob = isMobile();
  const pts = {};
  PARTS.forEach(p => {
    _b.copy(xh.partBox(p.k)); _b.getCenter(_v);
    if (p.k === 'glass') _v.set(_b.max.x - 1.2, _v.y, _b.max.z);
    if (p.k === 'solar') _v.y = _b.max.y;
    _v.project(xp.camera); pts[p.k] = { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H };
  });
  ['l', 'r'].forEach(side => {
    const list = PARTS.filter(p => p.side === side).sort((a, b) => pts[a.k].y - pts[b.k].y);
    let minY = mob ? 70 : (side === 'l' ? 380 : 90), gap = mob ? 38 : 66, last = minY - gap;
    const maxY = H - (mob ? 150 : 175);
    const ys = list.map(p => { const y = Math.max(pts[p.k].y - 18, last + gap, minY); last = y; return y; });
    const over = ys[ys.length - 1] - maxY; if (over > 0) ys.forEach((y, i) => ys[i] = Math.max(minY + i * gap, y - over));
    list.forEach((p, i) => {
      const L = pLabels[p.k]; L.b.classList.toggle('show', show);
      L.b.style.transform = `translate(0,${ys[i]}px)`;
      const w = L.b.offsetWidth || L.w; L.w = w;
      const lx = side === 'l' ? 22 + w + 8 : W - 22 - w - 8, ly = ys[i] + 18;
      L.ln.setAttribute('x1', lx); L.ln.setAttribute('y1', ly); L.ln.setAttribute('x2', pts[p.k].x); L.ln.setAttribute('y2', pts[p.k].y);
      L.dot.setAttribute('cx', pts[p.k].x); L.dot.setAttribute('cy', pts[p.k].y);
      [L.ln, L.dot].forEach(n => n.style.opacity = show ? (L.b.classList.contains('hi') ? 1 : 0.55) : 0);
    });
  });
  const steps = [ss(e, 0, 0.3), ss(e, 0.12, 0.5), ss(e, 0.3, 0.6), ss(e, 0.45, 0.8), ss(e, 0.6, 0.92), ss(e, 0.74, 1)];
  const act = { solar: steps[0], upper: steps[1], ground: steps[2], glass: steps[3], interior: steps[4], foundation: steps[5] };
  $$('#xpIndex li').forEach(li => li.classList.toggle('on', act[li.dataset.k] > 0.5));
}
function ss(t, a, b) { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

// =====================================================================
//  3D — CONFIGURADOR
// =====================================================================
const cf = new Stage($('#cCfg'), { alpha: true, shadows: false, exposure: 1.05 });
const ch = createHouse({ modules: 4, low: Q.low });
const holder = new THREE.Group(); holder.add(ch.root); cf.scene.add(holder);
ch.root.position.y = 0.12;
cf.scene.add(new THREE.HemisphereLight(0xdfe9ff, 0xcfc4b0, 0.7));
const cfSun = new THREE.DirectionalLight(0xffe8cc, 3); cfSun.position.set(-8, 12, 9); cf.scene.add(cfSun);
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01; cf.scene.add(blob);
const CS = { az: -0.55, userAz: 0, drag: null, auto: true, scale: 1 };
function cfFit() {
  const wd = ch.width; const a = cf.w / cf.h;
  cf.dist = Math.max((wd * 1.2) / (a * 0.4986), 15.5);
  blob.scale.set(wd * 1.5, wd * 0.62, 1);
}
function recenter() {
  ch.root.position.x = 0; holder.rotation.y = 0; holder.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(ch.parts.ground); b.union(new THREE.Box3().setFromObject(ch.parts.upper));
  ch.root.position.x = -(b.min.x + b.max.x) / 2; blob.position.x = 0;
}
cf.onResize = cfFit;
recenter(); cfFit(); cf.resize(true);
cf.updates.push((t, dt) => {
  if (!CS.drag) { CS.az += dt * 0.12; CS.userAz *= 0.97; }
  holder.rotation.y = CS.az + CS.userAz;
  holder.scale.setScalar(CS.scale);
  cf.camera.position.set(0, 1.5 + cf.dist * 0.16, cf.dist); cf.camera.lookAt(0, 2.5, 0);
});
const cCfg = $('#cCfg');
cCfg.addEventListener('pointerdown', e => { CS.drag = { x: e.clientX }; cCfg.setPointerCapture(e.pointerId); });
cCfg.addEventListener('pointermove', e => { if (CS.drag) { CS.az -= (e.clientX - CS.drag.x) * 0.008; CS.drag.x = e.clientX; } });
cCfg.addEventListener('pointerup', () => { CS.drag = null; });
// UI
const CFG = { n: 4, frame: 'graphite', glass: 'clear', solar: true };
const fmtBRL = v => Math.round(v).toLocaleString('pt-BR');
const priceObj = { v: 0 };
function calcPrice() { return CFG.n * 142000 + FRAME_COLORS[CFG.frame].add + GLASS_TYPES[CFG.glass].add * CFG.n + (CFG.solar ? 38000 : 0); }
function updateCfg(initial) {
  const total = calcPrice();
  gsap.to(priceObj, { v: total, duration: initial || reduced ? 0.01 : 0.9, ease: 'power3.out', onUpdate: () => { $('#cfgPrice').textContent = fmtBRL(priceObj.v); } });
  $('#cfgN').textContent = CFG.n; $('#cfgFrameName').textContent = FRAME_COLORS[CFG.frame].n; $('#cfgGlassName').textContent = GLASS_TYPES[CFG.glass].n;
  const area = CFG.n * 15; $('#cfgArea').textContent = area; $('#cfgDays').textContent = 6 + CFG.n * 2;
  const i = 0.0089, fin = total * 0.8; $('#cfgPmt').textContent = 'R$ ' + fmtBRL(fin * i / (1 - Math.pow(1 + i, -120)));
  $('#cfgSolarTxt').textContent = CFG.solar ? 'INCLUÍDO' : 'NÃO';
  $('#cfgBadge').textContent = `${CFG.n} MÓDULOS · ${area} M² · ${ch.upperCount} ANDAR${ch.upperCount ? 'ES' : ''}`.replace('0 ANDAR', '1 ANDAR').replace('1 ANDARES', '2 ANDARES');
}
$('#cfgFrame').innerHTML = Object.entries(FRAME_COLORS).map(([k, v], i) => `<button data-v="${k}" class="${i ? '' : 'on'}" aria-label="${v.n}" title="${v.n}" style="--c:#${v.c.toString(16).padStart(6, '0')}"></button>`).join('');
function segWire(id, cb) { const el = $(id); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach(x => x.classList.toggle('on', x === b)); cb(b.dataset.v); }); }
segWire('#cfgMods', v => {
  CFG.n = +v; ch.setModules(CFG.n); recenter(); cfFit(); updateCfg();
  CS.scale = 0.9; gsap.to(CS, { scale: 1, duration: 0.9, ease: 'elastic.out(1,.55)' });
});
segWire('#cfgFrame', v => { CFG.frame = v; ch.setFrame(v); updateCfg(); });
segWire('#cfgGlass', v => { CFG.glass = v; ch.setGlass(v); updateCfg(); });
$('#cfgSolar').addEventListener('click', e => { CFG.solar = !CFG.solar; e.currentTarget.classList.toggle('on', CFG.solar); e.currentTarget.setAttribute('aria-checked', CFG.solar); ch.setSolar(CFG.solar); updateCfg(); });
updateCfg(true);

// qualidade global
Q.listeners.add(low => { [hh, mh, xh, ch].forEach(h => h.setLow(low)); });
[hh, mh, xh, ch].forEach(h => h.setLow(Q.low));

// =====================================================================
//  LISTAGEM
// =====================================================================
const LIST = [
  { n: 'CÁPSULA 2M — ESTÚDIO', t: 'studio', loc: 'FLORIANÓPOLIS, SC', p: 318000, m: 30, b: 1, mods: 2, pal: ['#bcd3e6', '#f1e3c6', '#0e0e10', '#f4f1ea'] },
  { n: 'LOFT AURORA', t: 'loft', loc: 'CURITIBA, PR', p: 489000, m: 45, b: 1, mods: 3, pal: ['#cfd8e2', '#e9d9bb', '#2a2d33', '#efece4'] },
  { n: 'CÁPSULA 3M — DUPLEX', t: 'capsula', loc: 'PORTO ALEGRE, RS', p: 566000, m: 45, b: 2, mods: 3, pal: ['#aac7dd', '#f0d9b0', '#0e0e10', '#ffffff'] },
  { n: 'ESTÚDIO MARÉ', t: 'studio', loc: 'SANTOS, SP', p: 352000, m: 30, b: 1, mods: 2, pal: ['#c8e0ea', '#f4e8cf', '#3d4630', '#f7f5ef'] },
  { n: 'CÁPSULA 4M — ARCADE', t: 'capsula', loc: 'CAMPINAS, SP', p: 689000, m: 60, b: 2, mods: 4, pal: ['#b3cbe0', '#efd8ae', '#0e0e10', '#f6f4ee'] },
  { n: 'LOFT ZENITE', t: 'loft', loc: 'BELO HORIZONTE, MG', p: 742000, m: 60, b: 2, mods: 4, pal: ['#d6dbe2', '#e6d0a8', '#14233f', '#f1eee6'] },
  { n: 'VILLA 5M — HORIZONTE', t: 'villa', loc: 'BÚZIOS, RJ', p: 928000, m: 75, b: 3, mods: 5, pal: ['#a9cbe6', '#f3dcae', '#5a4330', '#faf8f2'] },
  { n: 'VILLA ONIX', t: 'villa', loc: 'GRAMADO, RS', p: 1180000, m: 90, b: 3, mods: 5, pal: ['#c3cfdc', '#e8d7b8', '#0e0e10', '#eeeae0'] },
  { n: 'VILLA CORAL 5M+', t: 'villa', loc: 'TRANCOSO, BA', p: 1390000, m: 105, b: 4, mods: 5, pal: ['#9fd0e8', '#f6e2b8', '#3d4630', '#ffffff'] },
];
function capsuleSVG(mods, pal, id) {
  const [sky, sand, fr, wall] = pal; const g = Math.ceil(mods / 2), u = mods - g, w = 78, h = 50, gap = 2;
  const startX = 200 - (g * (w + gap)) / 2; let s = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${sand}"/></linearGradient><linearGradient id="gl${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f2fa"/><stop offset="1" stop-color="#7f9bb3"/></linearGradient></defs>`;
  s += `<rect width="400" height="300" fill="url(#sk${id})"/><rect y="228" width="400" height="72" fill="#35373c"/><rect y="212" width="400" height="18" fill="#cfcfcf"/><rect y="180" width="400" height="34" fill="${wall}"/><rect y="226" width="400" height="2" fill="#fff" opacity=".6"/>`;
  const mod = (x, y) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#gl${id})" stroke="${fr}" stroke-width="4.5"/><path d="M${x + 10} ${y + 6}v${h - 12}M${x + 20} ${y + 6}v${h - 12}M${x + w - 10} ${y + 6}v${h - 12}M${x + w - 20} ${y + 6}v${h - 12}" stroke="#f3e8cf" stroke-width="3" opacity=".75"/>`;
  s += '<g transform="translate(200 214) scale(1.4) translate(-200 -214)">';
  for (let i = 0; i < g; i++) s += mod(startX + i * (w + gap), 162);
  for (let j = 0; j < u; j++) s += mod(startX + 18 + j * (w + gap), 110);
  s += '</g>';
  s += `<rect x="${startX - 6}" y="212" width="${g * (w + gap) + 10}" height="6" rx="3" fill="#8d8d90"/><rect x="0" y="240" width="400" height="5" fill="#fff" opacity=".25"/><rect x="40" y="268" width="90" height="4" fill="#ffb64d" opacity=".55"/></svg>`;
  return s;
}
const lGrid = $('#lGrid');
lGrid.innerHTML = LIST.map((x, i) => {
  const pr = x.p <= 600000 ? 'a' : x.p <= 1000000 ? 'b' : 'c';
  return `<article class="lc" data-type="${x.t}" data-price="${pr}"><div class="lc-art">${capsuleSVG(x.mods, x.pal, i)}<span class="mono lc-tag">${x.t === 'studio' ? 'ESTÚDIO' : x.t.toUpperCase()}</span><svg class="arr" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></div><div class="lc-b"><h3>${x.n}</h3><p class="mono">${x.loc}</p><div class="lc-m mono"><span>${x.m} M²</span><span>${x.b} QUARTO${x.b > 1 ? 'S' : ''}</span><b>R$ ${fmtBRL(x.p)}</b></div></div></article>`;
}).join('');
const F = { t: 'all', p: 'all' };
function applyFilter() {
  const cards = $$('.lc'); const keep = [], drop = [];
  cards.forEach(c => ((F.t === 'all' || c.dataset.type === F.t) && (F.p === 'all' || c.dataset.price === F.p) ? keep : drop).push(c));
  $('#lCount').textContent = `${keep.length} IMÓVE${keep.length === 1 ? 'L' : 'IS'}`;
  const tl = gsap.timeline();
  tl.to(drop, { opacity: 0, scale: 0.92, duration: reduced ? 0 : 0.28, onComplete: () => { drop.forEach(c => c.style.display = 'none'); keep.forEach(c => c.style.display = ''); } });
  tl.to(keep, { opacity: 0, duration: 0 }, 0);
  tl.fromTo(keep, { opacity: 0, y: 28, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: reduced ? 0 : 0.6, stagger: reduced ? 0 : 0.06, ease: 'power3.out', clearProps: 'transform' }, '>');
  ScrollTrigger.refresh();
}
function chipWire(id, key) { const el = $(id); el.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; $$('.chip', el).forEach(x => x.classList.toggle('on', x === b)); F[key] = b.dataset.v; applyFilter(); }); }
chipWire('#fType', 't'); chipWire('#fPrice', 'p');

// =====================================================================
//  FAQ / TESTEMUNHOS / FORM
// =====================================================================
$$('.fq').forEach(q => {
  const b = $('button', q), a = $('.fa', q);
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') === 'true';
    $$('.fq').forEach(o => { if (o !== q) { $('button', o).setAttribute('aria-expanded', 'false'); gsap.to($('.fa', o), { height: 0, duration: 0.45, ease: 'power3.inOut' }); o.classList.remove('open'); } });
    b.setAttribute('aria-expanded', !open); q.classList.toggle('open', !open);
    gsap.to(a, { height: open ? 0 : 'auto', duration: reduced ? 0 : 0.5, ease: 'power3.inOut', onComplete: () => ScrollTrigger.refresh() });
  });
});
const tqs = $$('.tq'); let ti = 0, tTimer;
function showT(n) {
  ti = (n + tqs.length) % tqs.length;
  tqs.forEach((q, i) => q.classList.toggle('on', i === ti));
  $('#tNum').textContent = `${String(ti + 1).padStart(2, '0')} / ${String(tqs.length).padStart(2, '0')}`;
  gsap.fromTo($$('.tw', tqs[ti]), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: reduced ? 0 : 0.5, stagger: 0.025, ease: 'power3.out' });
  gsap.fromTo($('figcaption', tqs[ti]), { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.3 });
}
$('#tPrev').addEventListener('click', () => { showT(ti - 1); resetT(); }); $('#tNext').addEventListener('click', () => { showT(ti + 1); resetT(); });
function resetT() { clearInterval(tTimer); if (!reduced) tTimer = setInterval(() => showT(ti + 1), 8000); }
resetT();
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const f = e.currentTarget; const ok = $('#formOk');
  const nome = f.nome.value.trim(), mail = f.email.value.trim();
  if (!nome || !/^\S+@\S+\.\S+$/.test(mail)) { ok.textContent = 'PREENCHA NOME E E-MAIL VÁLIDOS.'; ok.className = 'form-ok mono err'; return; }
  ok.className = 'form-ok mono'; ok.textContent = `PEDIDO REGISTRADO, ${nome.split(' ')[0].toUpperCase()}. (DEMO: NENHUM DADO É ENVIADO.)`; f.reset();
});

// =====================================================================
//  LOOP GLOBAL
// =====================================================================
// cena do bloco WHY (P&B, 3/4 cortado)
const why = new Stage($('#cWhy'), { alpha: true, shadows: false, exposure: 1.0 });
const whyStreet = buildStreet(why);
const wh = createHouse({ modules: 3, low: Q.low });
wh.root.position.set(0, 0.12, 0); why.scene.add(wh.root);
Q.listeners.add(low => wh.setLow(low));
why.onResize = (w, h) => { why.dist = Math.max(14, 9.5 / ((w / h) * 0.536)); };
why.resize(true);
why.updates.push(t => {
  wh.root.rotation.y = 0.55 + Math.sin(t * 0.25) * 0.08 + mouse.x * 0.1;
  why.camera.position.set(3.5, 1.2, why.dist); why.camera.lookAt(3.2, 2.3, 0);
  whyStreet.update(t * 0.7);
});
const stages = [hero, mono, xp, cf, why];
let last = performance.now(), slow = 0, frames = 0;
gsap.ticker.add(() => {
  const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
  let rendered = false;
  for (const s of stages) {
    if (!s.visible) continue;
    s.updates.forEach(fn => fn(t, dt)); s.render(); rendered = true;
  }
  if (rendered && !Q.locked && !Q.low && !document.body.classList.contains('is-loading')) {
    frames++; if (dt > 0.045) slow++; if (frames > 150) { if (slow / frames > 0.6) setLow(true); frames = 0; slow = 0; }
  }
});
// fallback para snapshot: a cada visita ao hero

// =====================================================================
//  SCROLL / REVEALS
// =====================================================================
addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > 40), { passive: true });
function countUp(el) {
  const to = +el.dataset.count, suf = el.dataset.suffix || ''; const o = { v: 0 };
  gsap.to(o, { v: to, duration: reduced ? 0.01 : 1.8, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v) + suf });
}
function initReveals() {
  // statement
  const sw = $$('#st .wd');
  gsap.set(sw, { color: '#a9adb5' });
  if (reduced) gsap.set(sw, { color: '#0b0b0d' }); else gsap.to(sw, { color: '#0b0b0d', stagger: 0.12, ease: 'none', scrollTrigger: { trigger: '#st', start: 'top 78%', end: 'bottom 40%', scrub: true } });
  gsap.from('.st-l', { xPercent: -4, opacity: 0.0, stagger: 0.1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '#st', start: 'top 85%', once: true } });
  // heading lines
  const rvIO = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; rvIO.unobserve(en.target); gsap.to($$('.li', en.target), { yPercent: 0, duration: reduced ? 0 : 1.1, stagger: 0.1, ease: 'power4.out' }); }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(h => { gsap.set($$('.li', h), { yPercent: 115 }); rvIO.observe(h); });
  // cards
  ScrollTrigger.batch('.fc,.wc,.lc,.price,.ctl,.fq', { start: 'top 92%', once: true, onEnter: b => gsap.fromTo(b, { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: reduced ? 0 : 0.9, stagger: 0.09, ease: 'power3.out', clearProps: 'transform,opacity' }) });
  gsap.fromTo('.feat-3d', { clipPath: 'inset(8% 8% 8% 8% round 40px)', scale: 0.96 }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', scale: 1, duration: 1.3, ease: 'power3.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: '.feat-3d', start: 'top 85%', once: true } });
  $$('.big[data-count]').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => countUp(el) }));
  gsap.from('.why-img', { yPercent: 8, scale: 1.05, scrollTrigger: { trigger: '.why-head', scrub: true, start: 'top bottom', end: 'bottom top' } });
  gsap.from('.cta .form > *', { y: 30, opacity: 0, stagger: 0.08, duration: 0.8, scrollTrigger: { trigger: '.cta', start: 'top 70%', once: true } });
  gsap.from('.foot-word', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'power4.out', scrollTrigger: { trigger: '.foot', start: 'top 80%', once: true } });
  gsap.to('.ticker-in', { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
  // seções ativas no nav
  const links = $$('.nav-links a');
  [['#home', 'INÍCIO'], ['#imoveis', 'IMÓVEIS'], ['#configurador', 'COMPRAR'], ['#why', 'ALUGAR'], ['#faq', 'AGENTES'], ['#contact', 'CONTATO']].forEach(([id, label]) => ScrollTrigger.create({ trigger: id, start: 'top 50%', end: 'bottom 50%', onToggle: s => { if (s.isActive) links.forEach(a => a.classList.toggle('on', a.textContent === label)); } }));
}

// =====================================================================
//  PRELOADER + INTRO
// =====================================================================
const pre = $('#pre');
const msgs = ['MONTANDO MÓDULOS', 'POLINDO O VIDRO', 'LIGANDO AS LUZES', 'ABRINDO AS PORTAS'];
function intro() {
  document.body.classList.remove('is-loading');
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.to(pre, { yPercent: -100, duration: reduced ? 0.01 : 1.1, ease: 'power4.inOut', onComplete: () => pre.remove() });
  tl.from('.hero-title .hi', { yPercent: 115, duration: reduced ? 0 : 1.4, stagger: 0.12 }, 0.5);
  tl.from('.nav, .hero-left, .hero-stats li', { y: -20, opacity: 0, duration: reduced ? 0 : 1, stagger: 0.08 }, 0.8);
  tl.fromTo('.hero-bg', { clipPath: 'inset(18% 18% 0% 18% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 26px)', duration: reduced ? 0 : 1.6, ease: 'power4.inOut', clearProps: 'clipPath' }, 0.4);
  tl.from('.hero-cap,.hero-hint,.hero-go', { opacity: 0, y: 14, duration: 1, stagger: 0.1 }, 1.5);
  const o = { v: 0.85 };
  tl.to(o, { v: 0, duration: reduced ? 0.01 : 2.6, ease: 'power3.inOut', onUpdate: () => hh.setExplode(o.v) }, 0.5);
  $$('.hero-stats b').forEach(b => countUp(b));
  initReveals();
  ScrollTrigger.refresh();
}
const counter = { v: 0 };
const fontsP = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
let fontsOk = false; fontsP.then(() => fontsOk = true);
gsap.to(counter, {
  v: 100, duration: reduced ? 0.3 : 2.4, ease: 'power2.inOut',
  onUpdate: () => { const v = Math.round(counter.v); $('#preNum').textContent = String(v).padStart(3, '0'); $('#preLine').style.transform = `scaleX(${v / 100})`; $('#preMsg').textContent = msgs[Math.min(3, Math.floor(v / 26))]; },
  onComplete: () => { const go = () => setTimeout(intro, 250); if (fontsOk) go(); else fontsP.then(go); setTimeout(() => { if (document.body.classList.contains('is-loading')) intro(); }, 4000); },
});

// ganchos de teste
window.__ca = {
  xp: XS, xh, hh, ch, Q, setLow,
  setExplode(v) { gsap.killTweensOf(XS, 'manual'); XS.manual = v; XS.e = v; },
  select: selectPart, hover: k => hoverPart(k, null),
  setCut(b) { if (XS.cut !== b) $('#xpCut').click(); },
  stages,
};
