import { createStage } from './scene.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) document.documentElement.classList.add('reduce');
const qs = new URLSearchParams(location.search);
const SPLASH_MS = 3000;
const T0 = window.__t0 || performance.now();
scrollTo(0, 0);

/* ---------- Lenis + um único ticker ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
}
gsap.ticker.lagSmoothing(0);

/* ---------- fontes + estágio 3D ---------- */
await Promise.race([
  Promise.all(['800 100px "Big Shoulders Display"', '700 16px "Barlow Condensed"', '400 16px Barlow', '600 16px Barlow'].map(f => document.fonts.load(f))),
  new Promise(r => setTimeout(r, 2000)),
]);
const canvas = $('#gl');
let stage = null;
try { stage = await createStage(canvas); } catch (e) { console.warn('WebGL indisponível', e); }
if (!stage) document.body.classList.add('nogl'), document.documentElement.classList.add('nogl');
const S = stage ? stage.S : {};

/* ---------- timeline mestra guiada pelo scroll (0..107) ---------- */
const TOTAL = 107, CUT_END = 10;
const stageEl = $('#stage');
const tl = gsap.timeline({
  defaults: { ease: 'none', immediateRender: false },
  scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: false },
});
const T = (target, vars, at, dur, ease) => tl.to(target, { ...vars, duration: dur, ease: ease || 'none' }, at);
const FT = (target, from, to, at, dur, ease) => tl.fromTo(target, from, { ...to, duration: dur, ease: ease || 'none', immediateRender: false }, at);
const fade = (sel, a, b, outAt, outB, y = 7) => {
  const el = $(sel);
  tl.fromTo(el, { autoAlpha: 0, yPercent: y }, { autoAlpha: 1, yPercent: 0, duration: b - a, ease: 'power2.out', immediateRender: false }, a);
  if (outAt != null) tl.to(el, { autoAlpha: 0, yPercent: -y, duration: outB - outAt, ease: 'power2.in' }, outAt);
};
const capIn = (sel, a, b, outAt, outB) => {
  const el = $(sel);
  tl.fromTo(el, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: b - a, ease: 'power2.out', immediateRender: false }, a);
  if (outAt != null) tl.to(el, { autoAlpha: 0, y: -14, duration: outB - outAt, ease: 'power2.in' }, outAt);
};
gsap.set('#sfx', { rotation: -8, transformOrigin: '50% 50%' });

// fundo: laranja brasa, creme, âmbar, café
T(stageEl, { backgroundColor: '#F5EFE6' }, 11, 12);
T(stageEl, { backgroundColor: '#FFB86B' }, 53, 10);
T(stageEl, { backgroundColor: '#3B2A20' }, 75, 10);

// textos gigantes e legendas
tl.to('.gt1', { autoAlpha: 0, yPercent: -10, scale: 1.1, duration: 2.4, ease: 'power2.in' }, 4.9);
tl.to('#hint', { autoAlpha: 0, duration: 2 }, 0);
tl.to('.cap1', { autoAlpha: 0, y: -14, duration: 3, ease: 'power2.in' }, 5.2);
fade('.gt1b', 7.6, 11.5, 17, 21, 10);
fade('.gt2', 21, 30, 48, 54, 12); capIn('.cap2', 12, 17, 48, 53);
fade('.gt3', 55, 63, 72, 78, 12); capIn('.cap3', 57, 62, 72, 77);
fade('.gt4', 78, 87, null, null, 12); capIn('.cap4', 89, 93, null, null);
tl.fromTo('#down', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 3, ease: 'power2.out', immediateRender: false }, 102);

// cena do facão: linhas de velocidade, flash e onomatopeia
tl.to('#rays', { opacity: 0.85, duration: 1.2, ease: 'power1.in' }, 0.7);
tl.to('#rays', { opacity: 0, duration: 0.35 }, 2.8);
tl.to('#rays', { opacity: 0.55, duration: 0.4 }, 4.7);
tl.to('#rays', { opacity: 0, duration: 0.7 }, 5.2);
tl.to('#flash', { opacity: 0.4, duration: 0.07 }, 2.78);
tl.to('#flash', { opacity: 0, duration: 0.45 }, 2.85);
tl.to('#flash', { opacity: 0.95, duration: 0.06 }, 5.0);
tl.to('#flash', { opacity: 0, duration: 0.7 }, 5.06);
tl.fromTo('#sfx', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.2, ease: 'back.out(3)', immediateRender: false }, 5.05);
tl.to('#sfx', { opacity: 0, duration: 0.8, ease: 'power1.in' }, 6.4);

if (stage) {
  // facão: entra, corta devagar, sai
  T(S, { blade: 0.5 }, 0, 2.8, 'power2.in');
  T(S, { blade: 1 }, 2.8, 2.4);
  T(S, { blade: 1.7 }, 5.2, 2.6, 'power1.in');
  // tremor e punch-in da câmera
  T(S, { shake: 0.55 }, 2.78, 0.06);
  T(S, { shake: 0.22 }, 2.84, 2.1);
  T(S, { shake: 1 }, 4.95, 0.1);
  T(S, { shake: 0 }, 5.05, 1.8, 'power2.out');
  T(S, { dist: 15.4 }, 2.8, 2.4, 'sine.inOut');
  T(S, { dist: 17 }, 5.2, 3.2, 'power2.out');
  // metades abrem, grãos espirram, metades saem
  T(S, { open: 1 }, 5.0, 3.4, 'power3.out');
  T(S, { spill: 1 }, 5.0, 6.2);
  T(S, { away: 1 }, 8.4, 7, 'power2.in');
  // a partir daqui: coreografia do Pilão (deslocada em +7)
  T(S, { camY: 1.4 }, 18, 16, 'power2.inOut');
  T(S, { pitch: 0.3 }, 18, 16, 'power2.inOut');
  T(S, { fy: 3.9 }, 17, 15, 'power2.out');
  T(S, { fRot: 3.3 }, 19, 42);
  T(S, { bf: 1 }, 20, 30);
  T(S, { camY: 0.9 }, 51, 10, 'power1.inOut');
  T(S, { mY: -1.8 }, 51, 10, 'power3.out');
  T(S, { clip: 1 }, 60.6, 0.2);
  T(S, { fy: -0.25 }, 62, 13, 'power2.inOut');
  T(S, { camY: -0.7 }, 61, 16, 'power1.inOut');
  T(S, { pitch: 0.2 }, 61, 14, 'power1.inOut');
  T(S, { mDip: -0.14 }, 74, 0.9, 'power2.out');
  T(S, { mDip: 0 }, 74.9, 1.6, 'power2.out');
  T(S, { knob: -2.2 }, 71, 8, 'power2.inOut');
  T(S, { light: 1 }, 73, 3);
  T(S, { cupRise: 0 }, 77, 10, 'power3.out');
  T(S, { camY: -1.3 }, 77, 16, 'power1.inOut');
  T(S, { pitch: 0.42 }, 75, 18, 'power1.inOut');
  T(S, { dist: 14.0 }, 75, 22, 'power1.inOut');
  T(S, { stream: 1 }, 87, 3, 'power1.in');
  T(S, { level: 1 }, 89.5, 14.5, 'sine.inOut');
  T(S, { steam: 1 }, 95, 6);
}
tl.to({}, { duration: 0.01 }, TOTAL - 0.01);
const flashEl = $('#flash');
tl.eventCallback('onUpdate', () => { if (stage) stage.invalidate(); themeAt(tl.time()); });

/* ---------- tema do cabeçalho ---------- */
const root = document.documentElement;
let theme = 'dk';
function setTheme(t) { if (t !== theme) { theme = t; root.dataset.th = t; } }
function themeAt(t) { setTheme(t < 80 ? 'dk' : 'lt'); }
[['.band', 'lt'], ['#produtos', 'dk'], ['#cta', 'dk'], ['.ft', 'lt']].forEach(([sel, th]) => ScrollTrigger.create({ trigger: sel, start: 'top 50px', end: 'bottom 50px', onToggle: s => s.isActive && setTheme(th) }));
ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom 50px', onToggle: s => s.isActive && themeAt(tl.time()) });

/* ---------- reveals ---------- */
if (!reduce) {
  gsap.set('.card', { y: 60, opacity: 0 });
  ScrollTrigger.batch('.card', { start: 'top 90%', once: true, onEnter: els => gsap.to(els, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1, overwrite: true }) });
  gsap.from('.prod-head > *', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.prod-head', start: 'top 85%', once: true } });
  gsap.from('.cta > *', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.cta', start: 'top 75%', once: true } });
}

/* ---------- ponteiro: paralaxe leve no hero ---------- */
let tx = 0, ty = 0;
if (stage && !reduce && matchMedia('(hover:hover)').matches) {
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
}

/* ---------- laço de render sob demanda ---------- */
let inView = true;
new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView && stage) stage.invalidate(); }).observe($('#story'));
const fpsEl = qs.get('fps') ? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'fps' }) : null;
let fAcc = 0, fN = 0, rN = 0, lastR = false;
gsap.ticker.add((time, dt) => {
  if (lenis) lenis.raf(time * 1000);
  let rendered = false;
  if (stage && inView) {
    const t = tl.time();
    const idle = !reduce && (t < 2.9 || t > 96);
    if (idle) {
      S.t = time;
      S.px += (tx - S.px) * 0.06; S.py += (ty - S.py) * 0.06;
      stage.invalidate();
    } else if (Math.abs(tx - S.px) > 0.004 && t < 3 && !reduce) { S.px += (tx - S.px) * 0.06; S.py += (ty - S.py) * 0.06; stage.invalidate(); }
    rendered = stage.render();
    if (rendered && lastR) stage.perf(dt);
  }
  lastR = rendered;
  if (fpsEl) { fAcc += dt; fN++; if (rendered) rN++; if (fAcc > 500) { fpsEl.textContent = `${(fN * 1000 / fAcc).toFixed(0)} fps | render ${(rN * 1000 / fAcc).toFixed(0)}/s | dpr ${stage ? stage.dpr : '-'}`; fAcc = 0; fN = 0; rN = 0; } }
});

/* ---------- navegação interna ---------- */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return; e.preventDefault(); stopAuto();
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}));
addEventListener('resize', () => { if (stage) stage.resize(); });
const ro = new ResizeObserver(() => { if (stage) stage.resize(); }); ro.observe(canvas);

/* ---------- disparo automático do corte (scroll programático, reversível) ---------- */
const yOfT = t => { const st = tl.scrollTrigger; return st.start + t / TOTAL * (st.end - st.start); };
// tempo real -> tempo da timeline: entrada rápida, corte em câmera lenta, abertura com desaceleração
const autoEase = f => { let t; if (f < 0.2) t = 2.8 * (f / 0.2); else if (f < 0.5) t = 2.8 + 2.4 * ((f - 0.2) / 0.3); else { const a = (f - 0.5) / 0.5; t = 5.2 + (CUT_END - 5.2) * (1 - (1 - a) * (1 - a)); } return t / CUT_END; };
let auto = false;
function stopAuto() { if (!auto) return; auto = false; if (lenis) { lenis.stop(); lenis.start(); } }
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, stopAuto, { passive: true }));
function runAuto() {
  if (qs.get('noauto') || scrollY > 5) return;
  if (reduce || !lenis) { return; }
  auto = true;
  const y1 = yOfT(CUT_END);
  lenis.scrollTo(y1, { duration: 4.0, easing: autoEase, lock: false, force: true, onComplete: () => { auto = false; } });
}

/* ---------- entrada: splash de exatamente 3 s ---------- */
if (stage) { stage.warm(); stage.S.packS = 1.1; stage.S.packY = -0.1; stage.invalidate(); }
const wait = Math.max(0, SPLASH_MS - (performance.now() - T0));
setTimeout(() => {
  window.__splashEnd = performance.now() - T0;
  $('#pre').classList.add('out'); document.body.classList.remove('loading');
  ScrollTrigger.refresh();
  if (!reduce) gsap.from('.gt1 .ln', { yPercent: 40, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.1 });
  setTimeout(runAuto, 450);
}, wait);

/* utilidades de teste */
window.__fg = {
  stage, tl, lenis, S,
  gotoT(t) { const y = yOfT(t); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); ScrollTrigger.update(); if (stage) stage.invalidate(); },
  get splashEnd() { return window.__splashEnd; },
};
