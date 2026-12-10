import { createStage, createFallback, VARIANTS, TAU } from './card.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) document.documentElement.classList.add('reduce');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Lenis ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true, wheelMultiplier: 1, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
}
const scrollToY = (y, d = 1.4) => { if (lenis) lenis.scrollTo(y, { duration: d, easing: t => 1 - Math.pow(1 - t, 3) }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); };

/* ---------- toast ---------- */
const toastEl = $('#toast'); let toastT;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2800); }
$$('[data-sim]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('Simulação: esta é uma página conceito, nada é enviado.'); }));

/* ---------- fontes e estágio 3D ---------- */
const fontsReady = Promise.race([
  Promise.all(['700 24px CaixaDisplay', '500 24px CaixaText', '400 24px CaixaText', 'italic 700 24px CaixaDisplay'].map(f => document.fonts.load(f))),
  new Promise(r => setTimeout(r, 2500)),
]);
await fontsReady;

const canvas = $('#gl');
let stage = createStage(canvas, { variant: 'azul' });
const usingGL = !!stage;
if (!stage) { canvas.remove(); stage = createFallback($('#fb'), { variant: 'azul' }); } else { $('#fb').remove(); }

/* ---------- estado ---------- */
const S = {
  userYaw: 0, userPitch: 0, velYaw: 0, velPitch: 0, flip: 0, dragging: false, lastInput: 0,
  variant: 'azul', userVariant: 'azul', intro: 0, ready: false, scroll: 0,
  d: null, // pose exibida
  stopId: 'hero',
};

/* ---------- paradas do cartão ---------- */
const HP = Math.PI / 2;
const STOPS = [
  { id: 'hero', sec: '#hero', slot: '#slot-hero', a: 0, b: 0.4, v: 'azul', rx: 0.1, ry: -0.3, rz: -0.14 },
  { id: 'ac1', sec: '#acesso', slot: '#slot-ac1', a: 0, b: 0.14, v: 'azul', rx: 0.1, ry: -0.42, rz: -0.07 },
  { id: 'ac2', sec: '#acesso', slot: '#slot-ac2', a: 0.34, b: 0.5, v: 'azul', rx: 0.62, ry: -0.12, rz: -0.03 },
  { id: 'ac3', sec: '#acesso', slot: '#slot-ac3', a: 0.82, b: 1, v: 'azul', rx: 0.12, ry: 0.5, rz: 0.1 },
  { id: 'pl', sec: '.plano-band', slot: '#slot-pl', a: 0.2, b: 0.7, v: 'azul', rx: 0.12, ry: 0.55, rz: -0.2 },
  { id: 'hab', sec: '#row-hab', slot: '#slot-hab', a: 0.3, b: 0.7, v: 'laranja', rx: 0.04, ry: 0.4, rz: -HP + 0.1, vert: true, key: 1 },
  { id: 'cred', sec: '#row-cred', slot: '#slot-cred', a: 0.3, b: 0.7, v: 'verde', rx: 0.12, ry: -0.5, rz: 0.1 },
  { id: 'car', sec: '#row-car', slot: '#slot-car', a: 0.3, b: 0.7, v: 'azul', rx: 0.16, ry: 0.42, rz: -0.16 },
  ...[['azul', 0, 0.12], ['laranja', 0.22, 0.34], ['verde', 0.44, 0.56], ['rosa', 0.66, 0.78], ['lilas', 0.88, 1]].map(([v, a, b], i) => (
    { id: 'c' + i, sec: '#cartoes', slot: '#slot-cartoes', a, b, v, rx: 0.12 + (i % 2) * 0.05, ry: -0.4 + i * TAU, rz: -0.05 + (i % 2) * 0.06, card: i }
  )),
  { id: 'f0', sec: '#futuro', slot: '#slot-fu', a: 0, b: 0.24, v: 'verde', rx: 0.12, ry: 0.3 + TAU * 4, rz: 0.06, tab: 0 },
  { id: 'f1', sec: '#futuro', slot: '#slot-fu', a: 0.38, b: 0.62, v: 'rosa', rx: 0.1, ry: -0.3 + TAU * 4, rz: -0.05, tab: 1 },
  { id: 'f2', sec: '#futuro', slot: '#slot-fu', a: 0.76, b: 1, v: 'marinho', rx: 0.1, ry: Math.PI + 0.3 + TAU * 4, rz: 0.05, tab: 2 },
  { id: 'peca', sec: '#peca', slot: '#slot-peca', a: 0.38, b: 1, v: 'user', rx: 0.08, ry: TAU * 5, rz: 0, clampTop: true },
];
STOPS.forEach(s => { s.sEl = null; s.slotEl = null; });

let vw = innerWidth, vh = innerHeight, hdPx = 76;
function measure() {
  vw = innerWidth; vh = innerHeight; hdPx = $('#hd').offsetHeight || 76;
  const sy = scrollY;
  STOPS.forEach((s, i) => {
    s.sEl = $(s.sec); s.slotEl = $(s.slot);
    const r = s.sEl.getBoundingClientRect(), T = r.top + sy, H = r.height;
    const sticky = s.sEl.classList.contains('sticky-sec');
    const R0 = (sticky || i === 0) ? T : T - 0.55 * vh;
    const R1 = sticky ? T + H - vh : T + H - 0.45 * vh;
    s.y0 = R0 + (R1 - R0) * s.a; s.y1 = R0 + (R1 - R0) * s.b;
    s.T = T; s.H = H; s.sticky = sticky;
    // geometria do slot em cache (sem leituras de layout durante o scroll)
    const sr = s.slotEl.getBoundingClientRect();
    s.gw = s.vert ? sr.height : sr.width;
    s.gx = sr.left + sr.width / 2;
    if (sticky) { const st = s.sEl.querySelector('.stick').getBoundingClientRect(); s.gy = sr.top + sr.height / 2 - st.top; }
    else s.gy = sr.top + sr.height / 2 + sy;
    if (s.clampTop) s.limitY = $('#cfg').getBoundingClientRect().top + sy;
  });
  const gapMin = 0.22 * vh;
  for (let i = 1; i < STOPS.length; i++) {
    const p = STOPS[i - 1], c = STOPS[i];
    if (c.y0 - p.y1 < gapMin) {
      const mid = (c.y0 + p.y1) / 2;
      p.y1 = Math.max(p.y0, mid - gapMin / 2); c.y0 = Math.min(c.y1, mid + gapMin / 2);
      if (c.y0 - p.y1 < gapMin * 0.5) { p.y1 = Math.min(p.y1, mid - gapMin / 4); c.y0 = Math.max(c.y0, mid + gapMin / 4); }
    }
  }
  S.force = true;
}

function stopPose(s, y) {
  let cy;
  if (s.sticky) {
    const top = y < s.T ? s.T - y : (y > s.T + s.H - vh ? s.T + s.H - vh - y : 0);
    cy = top + s.gy;
  } else cy = s.gy - y;
  let w = s.gw;
  if (s.clampTop) {
    // mantém o cartão inteiro entre o header e o formulário (encolhe só se faltar espaço)
    const top = hdPx + 14, bottom = s.limitY - y - 10;
    w = Math.min(w, Math.max(110, bottom - top) * 1.586);
    const h = w / 1.586;
    cy = Math.min(Math.max(cy, top + h / 2), Math.max(top + h / 2, bottom - h / 2));
  }
  return { cx: s.gx, cy, w, rx: s.rx, ry: s.ry, rz: s.rz, key: s.key || 0, v: s.v === 'user' ? S.userVariant : s.v };
}
function evalPose(y) {
  let i = -1;
  for (let k = 0; k < STOPS.length; k++) { if (y >= STOPS[k].y0) i = k; }
  let A, B, t = 0, idx;
  if (i < 0) { A = B = STOPS[0]; idx = 0; }
  else if (y <= STOPS[i].y1 || i === STOPS.length - 1) { A = B = STOPS[i]; idx = i; }
  else {
    A = STOPS[i]; B = STOPS[i + 1];
    t = smooth((y - A.y1) / Math.max(1, B.y0 - A.y1)); idx = t < 0.5 ? i : i + 1;
  }
  const pa = stopPose(A, y);
  if (A === B) return { p: pa, t: 0, idx, A, B };
  const pb = stopPose(B, y);
  const e = t;
  const p = {
    cx: lerp(pa.cx, pb.cx, e), cy: lerp(pa.cy, pb.cy, e), w: lerp(pa.w, pb.w, e),
    rx: lerp(pa.rx, pb.rx, e), ry: lerp(pa.ry, pb.ry, e), rz: lerp(pa.rz, pb.rz, e), key: lerp(pa.key, pb.key, e),
    v: t < 0.5 ? pa.v : pb.v,
  };
  p.cy -= Math.sin(Math.PI * e) * vh * 0.035;
  return { p, t, idx, A, B };
}

/* ---------- loop (render sob demanda) ---------- */
const hit = $('#cardhit');
let curVariant = 'azul';
const pills = $('#cpills'), ftabs = $$('#ftabs button'), fimgs = $$('.fu-imgs img'), fcs = $$('.fc');
let lastTab = -1, lastCard = -1;
const phone = $('#phone'), phoneWrap = phone.parentElement;
const bar = $('#bar');
let lastPose = null, lastTap = null, lastPaid = null, lastBar = null, lastHit = '', lastOn = null;
let nAct = 0, ema = 16, lastT = 0;
const PERF = { ticks: 0, renders: 0, jsMs: 0, maxMs: 0 };
const EPS = 0.08;

function tick(time, dtms) {
  const t0 = performance.now();
  const dt = Math.min(0.05, (dtms || 16) / 1000);
  if (lenis) lenis.raf(time * 1000);
  const y = scrollY; S.scroll = y;
  const { p, idx, A } = evalPose(y);

  if (p.v !== curVariant) { curVariant = p.v; stage.setVariant(p.v, S.ready ? 0.65 : 0); }

  const tgt = p;
  if (!S.d) S.d = { ...tgt };
  const kp = 1 - Math.exp(-dt * 11), kr = 1 - Math.exp(-dt * 8);
  const d = S.d;
  const nd = {
    cx: lerp(d.cx, tgt.cx, kp), cy: lerp(d.cy, tgt.cy, kp), w: lerp(d.w, tgt.w, kp),
    rx: lerp(d.rx, tgt.rx, kr), ry: lerp(d.ry, tgt.ry, kr), rz: lerp(d.rz, tgt.rz, kr), key: lerp(d.key, tgt.key, kr),
  };
  // converge e encerra (para de renderizar quando estabiliza)
  const near = Math.abs(nd.cx - tgt.cx) < 0.15 && Math.abs(nd.cy - tgt.cy) < 0.15 && Math.abs(nd.w - tgt.w) < 0.15 &&
    Math.abs(nd.ry - tgt.ry) < 0.0008 && Math.abs(nd.rx - tgt.rx) < 0.0008 && Math.abs(nd.rz - tgt.rz) < 0.0008 && Math.abs(nd.key - tgt.key) < 0.003;
  S.d = near ? { ...tgt } : nd;

  if (!S.dragging) {
    S.userYaw += S.velYaw; S.userPitch += S.velPitch;
    const damp = Math.pow(0.9, dt * 60); S.velYaw *= damp; S.velPitch *= damp;
    if (Math.abs(S.velYaw) < 0.0004) S.velYaw = 0;
    if (Math.abs(S.velPitch) < 0.0004) S.velPitch = 0;
    if (performance.now() - S.lastInput > 1400 && S.velYaw === 0) {
      const kk = 1 - Math.exp(-dt * 1.6);
      const ty = Math.round(S.userYaw / TAU) * TAU;
      S.userYaw += (ty - S.userYaw) * kk; S.userPitch += (0 - S.userPitch) * kk;
      if (Math.abs(ty - S.userYaw) < 0.0008) S.userYaw = ty;
      if (Math.abs(S.userPitch) < 0.0008) S.userPitch = 0;
    }
  }
  const iv = S.intro, ie = 1 - iv, dd = S.d;
  const wpx = dd.w * (0.72 + 0.28 * iv);
  const pose = {
    cx: dd.cx + ie * vw * 0.08, cy: dd.cy + ie * vh * 1.05, wpx,
    rx: dd.rx + S.userPitch, ry: dd.ry + S.userYaw + S.flip - ie * 3.4, rz: dd.rz + ie * 0.5, key: dd.key,
    shadow: 0.4 + 0.6 * iv,
  };
  let changed = S.force || !lastPose;
  if (!changed) for (const k in pose) { if (Math.abs(pose[k] - lastPose[k]) > (k === 'cx' || k === 'cy' || k === 'wpx' ? EPS : 0.0004)) { changed = true; break; } }
  if (changed || stage.dirty()) {
    S.force = false; lastPose = pose;
    stage.apply(pose);
    stage.render();
    PERF.renders++;
    // qualidade adaptativa: se os quadros ativos passam de ~26ms, baixa o pixelRatio
    if (lastT) { const f = time - lastT; if (f < 0.25) { ema = ema * 0.9 + f * 1000 * 0.1; nAct++; if (nAct > 24 && ema > 26 && stage.setPR) { if (stage.setPR(-0.25)) { nAct = 0; ema = 16; } } } }
    lastT = time;
    const rc = stage.rect();
    if (S.ready) {
      const vis = rc.y + rc.h > 0 && rc.y < vh && rc.x + rc.w > 0 && rc.x < vw && wpx > 60;
      const hs = `${Math.round(rc.x)},${Math.round(rc.y)},${Math.round(rc.w)},${Math.round(rc.h)}`;
      if (hs !== lastHit) { lastHit = hs; hit.style.transform = `translate(${rc.x}px,${rc.y}px) scale(${rc.w / 100},${rc.h / 100})`; }
      if (vis !== lastOn) { lastOn = vis; hit.classList.toggle('on', vis); }
    }
  } else lastT = 0;

  // NFC / pagamento
  const ac = STOPS[1];
  const pa = clamp((y - ac.T) / Math.max(1, ac.H - vh), 0, 1);
  const tap = pa > 0.3 && pa < 0.78, paid = pa >= 0.6;
  if (tap !== lastTap) { lastTap = tap; phoneWrap.classList.toggle('tap', tap); }
  if (paid !== lastPaid) { lastPaid = paid; phone.classList.toggle('paid', paid); }
  if (A && A.tab != null && A.tab !== lastTab) setTab(A.tab);
  const nearest = STOPS[idx];
  if (nearest && nearest.card != null && nearest.card !== lastCard) setCardPill(nearest.card);
  S.stopId = nearest ? nearest.id : '';
  const barOn = y > vh * 0.55;
  if (barOn !== lastBar) { lastBar = barOn; bar.classList.toggle('on', barOn); }
  const ms = performance.now() - t0; PERF.ticks++; PERF.jsMs += ms; if (ms > PERF.maxMs) PERF.maxMs = ms;
}
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);

/* ---------- interações do cartão ---------- */
let pd = null;
hit.addEventListener('pointerdown', e => {
  hit.setPointerCapture(e.pointerId);
  pd = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, ly: e.clientY, moved: 0, id: e.pointerId };
  S.dragging = true; S.velYaw = 0; S.velPitch = 0; hit.classList.add('drag');
});
hit.addEventListener('pointermove', e => {
  if (!pd || !S.dragging) return;
  const dx = e.clientX - pd.lx, dy = e.clientY - pd.ly; pd.lx = e.clientX; pd.ly = e.clientY;
  pd.moved += Math.abs(dx) + Math.abs(dy);
  const vy = dx * 0.0095, vp = dy * 0.006;
  S.userYaw += vy; S.force = true; S.userPitch = clamp(S.userPitch + vp, -0.7, 0.7);
  S.velYaw = vy; S.velPitch = vp * 0.2; S.lastInput = performance.now();
});
const endDrag = e => {
  if (!pd) return;
  const quick = performance.now() - pd.t < 450;
  S.dragging = false; hit.classList.remove('drag');
  if (pd.moved < 7 && quick) flipCard();
  S.lastInput = performance.now();
  pd = null;
};
hit.addEventListener('pointerup', endDrag);
hit.addEventListener('pointercancel', endDrag);
function flipCard() {
  const to = Math.round(S.flip / Math.PI) % 2 === 0 ? S.flip + Math.PI : S.flip + Math.PI;
  gsap.to(S, { flip: to, duration: reduce ? 0.01 : 0.9, ease: 'power3.inOut' });
  S.velYaw = 0;
}
hit.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); }
  if (e.key === 'ArrowLeft') { S.velYaw -= 0.08; S.lastInput = performance.now(); }
  if (e.key === 'ArrowRight') { S.velYaw += 0.08; S.lastInput = performance.now(); }
});

/* ---------- cartões: pílulas / peça o seu ---------- */
const CARD_VARS = ['azul', 'laranja', 'verde', 'rosa', 'lilas'];
CARD_VARS.forEach((k, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab');
  b.innerHTML = `<i style="--c:${VARIANTS[k].bg}"></i><span>${VARIANTS[k].label}</span>`;
  b.setAttribute('aria-label', VARIANTS[k].label);
  b.addEventListener('click', () => { const s = STOPS.find(x => x.card === i); scrollToY((s.y0 + s.y1) / 2); });
  pills.appendChild(b);
});
function setCardPill(i) { lastCard = i; $$('button', pills).forEach((b, k) => b.classList.toggle('on', k === i)); }
setCardPill(0);

const sw = $('#sw');
['azul', 'laranja', 'verde', 'rosa', 'lilas', 'marinho'].forEach(k => {
  const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', VARIANTS[k].bg);
  b.setAttribute('role', 'radio'); b.setAttribute('aria-label', VARIANTS[k].label); b.setAttribute('aria-checked', k === 'azul');
  if (k === 'azul') b.classList.add('on');
  b.addEventListener('click', () => {
    S.userVariant = k; $$('button', sw).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  });
  sw.appendChild(b);
});
const nm = $('#nm');
nm.addEventListener('input', () => stage.setName(nm.value.trim()));
$('#flip').addEventListener('click', e => { flipCard(); e.currentTarget.textContent = Math.round((S.flip + Math.PI) / Math.PI) % 2 ? 'Ver frente' : 'Ver verso'; });
$('#open').addEventListener('click', () => toast('Simulação: nenhuma conta foi aberta e nenhum dado foi enviado.'));

/* ---------- futuro: abas ---------- */
function setTab(i) {
  lastTab = i;
  ftabs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
  fimgs.forEach((im, k) => im.classList.toggle('on', k === i));
  fcs.forEach((c, k) => c.classList.toggle('on', k === i));
}
ftabs.forEach((b, i) => b.addEventListener('click', () => { const s = STOPS.find(x => x.tab === i); scrollToY((s.y0 + s.y1) / 2); }));

/* ---------- navegação ---------- */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2 || a.hasAttribute('data-sim')) return;
  const t = $(id); if (!t) return; e.preventDefault();
  document.body.classList.remove('menu-open');
  let y = t.getBoundingClientRect().top + scrollY;
  if (id === '#cartoes' || id === '#acesso' || id === '#futuro') y += 2; else if (id === '#peca') y -= vh * 0.1;
  scrollToY(y);
}));
$('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
const dlg = $('#credits');
$('#credBtn').addEventListener('click', () => dlg.showModal());
$('#credClose').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- revelações ---------- */
if (!reduce) {
  $$('[data-r]').forEach(el => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
}

/* ---------- resize ---------- */
let rzT; let lastW = innerWidth, lastH = innerHeight;
function onResize() {
  const touch = matchMedia('(pointer:coarse)').matches;
  if (touch && innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) return;
  lastW = innerWidth; lastH = innerHeight;
  stage.resize(innerWidth, innerHeight);
  clearTimeout(rzT); rzT = setTimeout(() => { measure(); ScrollTrigger.refresh(); }, 120);
}
addEventListener('resize', onResize);
addEventListener('load', () => { measure(); });
const imgs = $$('img'); imgs.forEach(im => { if (!im.complete) im.addEventListener('load', () => measure(), { once: true }); });
let roT; new ResizeObserver(() => { cancelAnimationFrame(roT); roT = requestAnimationFrame(measure); }).observe(document.body);

measure();

/* ---------- preloader e entrada ---------- */
function startIntro() {
  S.ready = true; document.body.classList.remove('loading');
  if (reduce) { S.intro = 1; return; }
  gsap.fromTo(S, { intro: 0 }, { intro: 1, duration: 2.1, ease: 'power3.out', delay: 0.15 });
  gsap.from('.hd', { yPercent: -110, duration: 1, ease: 'power3.out' });
  gsap.from('.cue', { opacity: 0, y: 20, duration: 1, delay: 1, ease: 'power3.out' });
}
const pre = $('#pre');
if (reduce) { pre.remove(); startIntro(); } else {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  gsap.set('.pre-word', { opacity: 0, y: 10 });
  gsap.set('.px', { opacity: 0, transformOrigin: '50% 50%', scale: 0.2 });
  tl.to('.pre-word', { opacity: 1, y: 0, duration: 0.6 }, 0)
    .to('.px', { opacity: 1, scale: 1, duration: 0.7, stagger: 0.08, ease: 'back.out(1.6)' }, 0.1)
    .to('.pre-line i', { scaleX: 1, duration: 1.0, ease: 'power2.inOut' }, 0)
    .to(pre, { yPercent: -102, duration: 0.9, ease: 'expo.inOut', onStart: startIntro }, 1.25)
    .add(() => pre.remove());
}

// painel de debug opcional: ?fps=1
if (new URLSearchParams(location.search).has('fps')) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:10px;top:84px;z-index:400;background:rgba(0,19,100,.88);color:#fff;font:600 12px/1.5 ui-monospace,Consolas,monospace;padding:8px 12px;border-radius:12px;pointer-events:none;white-space:pre';
  document.body.appendChild(box);
  const ft = []; let last = performance.now(), upd = 0;
  const loop = t => {
    ft.push(t - last); last = t; if (ft.length > 120) ft.shift();
    if (t - upd > 400) {
      upd = t; const a = ft.slice().sort((x, y) => x - y), avg = ft.reduce((x, y) => x + y, 0) / ft.length;
      box.textContent = `fps ${(1000 / avg).toFixed(0)}  p95 ${a[Math.floor(a.length * .95)].toFixed(1)}ms  max ${a[a.length - 1].toFixed(0)}ms
renders ${PERF.renders}/${PERF.ticks}  pr ${stage.renderer ? stage.renderer.getPixelRatio().toFixed(2) : '-'}`;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ganchos de verificação
window.__cx = { PERF, S, STOPS, stage, usingGL, scrollToY, evalPose, measure, lenis, flipCard, toast };
