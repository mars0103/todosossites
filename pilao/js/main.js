import { createStage } from './scene.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width:700px)').matches || /Mobi|Android/i.test(navigator.userAgent);
if (reduce) document.documentElement.classList.add('reduce');
const qs = new URLSearchParams(location.search);

/* ---------- Lenis + um único ticker ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
}
gsap.ticker.lagSmoothing(0);

/* ---------- fontes + estágio 3D ---------- */
await Promise.race([
  Promise.all(['900 100px Archivo', '600 16px Archivo'].map(f => document.fonts.load(f))),
  new Promise(r => setTimeout(r, 2500)),
]);
const canvas = $('#gl');
let stage = null;
try { stage = await createStage(canvas, { mobile }); } catch (e) { console.warn('WebGL indisponível', e); }
if (!stage) document.body.classList.add('nogl'), document.documentElement.classList.add('nogl');
const S = stage ? stage.S : {};

/* ---------- timeline mestra guiada pelo scroll ---------- */
const stageEl = $('#stage');
const tl = gsap.timeline({
  defaults: { ease: 'none', immediateRender: false },
  scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: false },
});
const T = (target, vars, at, dur, ease) => tl.to(target, { ...vars, duration: dur, ease: ease || 'none' }, at);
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

// fundo
T(stageEl, { backgroundColor: '#F6E8D2' }, 10, 12);
T(stageEl, { backgroundColor: '#F2B52C' }, 46, 10);
T(stageEl, { backgroundColor: '#2A100B' }, 68, 10);

// textos gigantes e legendas
tl.to('.gt1', { autoAlpha: 0, yPercent: -14, scale: 1.1, duration: 11, ease: 'power2.in' }, 9);
tl.to('#hint', { autoAlpha: 0, duration: 3 }, 0);
tl.to('.cap1', { autoAlpha: 0, y: -14, duration: 5, ease: 'power2.in' }, 6);
fade('.gt2', 14, 23, 41, 47, 12); capIn('.cap2', 19, 24, 41, 46);
fade('.gt3', 48, 56, 65, 71, 12); capIn('.cap3', 50, 55, 65, 70);
fade('.gt4', 71, 80, null, null, 12); capIn('.cap4', 82, 86, null, null);
tl.fromTo('#down', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 3, ease: 'power2.out', immediateRender: false }, 95);

if (stage) {
  // grãos e pacote
  T(S, { packY: 9, packRotZ: 0.55, packRotY: 1.2, packS: 0.75 }, 8, 14, 'power2.in');
  T(S, { camY: 1.4 }, 10, 16, 'power2.inOut');
  T(S, { pitch: 0.3 }, 10, 16, 'power2.inOut');
  T(S, { fy: 3.9 }, 12, 15, 'power2.out');
  T(S, { fRot: 3.3 }, 12, 42);
  T(S, { bf: 1 }, 14, 30);
  // máquina sobe
  T(S, { camY: 0.9 }, 44, 10, 'power1.inOut');
  T(S, { mY: -1.8 }, 44, 10, 'power3.out');
  T(S, { clip: 1 }, 53.6, 0.2);
  // coador entra
  T(S, { fy: -0.25 }, 55, 13, 'power2.inOut');
  T(S, { camY: -0.7 }, 54, 16, 'power1.inOut');
  T(S, { pitch: 0.2 }, 54, 14, 'power1.inOut');
  T(S, { mDip: -0.14 }, 67, 0.9, 'power2.out');
  T(S, { mDip: 0 }, 67.9, 1.6, 'power2.out');
  T(S, { knob: -2.2 }, 64, 8, 'power2.inOut');
  T(S, { light: 1 }, 66, 3);
  // xícara
  T(S, { cupRise: 0 }, 70, 10, 'power3.out');
  T(S, { camY: -1.3 }, 70, 16, 'power1.inOut');
  T(S, { pitch: 0.42 }, 68, 18, 'power1.inOut');
  T(S, { dist: 14.0 }, 68, 22, 'power1.inOut');
  T(S, { stream: 1 }, 80, 3, 'power1.in');
  T(S, { level: 1 }, 82.5, 14.5, 'sine.inOut');
  T(S, { steam: 1 }, 88, 6);
}
tl.to({}, { duration: 0.01 }, 100);
tl.eventCallback('onUpdate', () => { if (stage) stage.invalidate(); themeAt(tl.time()); });

/* ---------- tema do cabeçalho ---------- */
const root = document.documentElement;
let theme = 'lt';
function setTheme(t) { if (t !== theme) { theme = t; root.dataset.th = t; } }
function themeAt(t) { setTheme(t < 16 ? 'lt' : t < 73 ? 'dk' : 'lt'); }
[['.band', 'lt'], ['#produtos', 'dk'], ['#cta', 'lt'], ['.ft', 'lt']].forEach(([sel, th]) => ScrollTrigger.create({ trigger: sel, start: 'top 50px', end: 'bottom 50px', onToggle: s => s.isActive && setTheme(th) }));
ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom 50px', onToggle: s => s.isActive && themeAt(tl.time()) });

/* ---------- reveals dos produtos ---------- */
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
    const idle = !reduce && (t < 11 || t > 82);
    if (idle) {
      S.t = time;
      S.px += (tx - S.px) * 0.06; S.py += (ty - S.py) * 0.06;
      stage.invalidate();
    } else if (Math.abs(tx - S.px) > 0.004 && t < 11 && !reduce) { S.px += (tx - S.px) * 0.06; S.py += (ty - S.py) * 0.06; stage.invalidate(); }
    rendered = stage.render();
    if (rendered && lastR) stage.perf(dt);
  }
  lastR = rendered;
  if (fpsEl) { fAcc += dt; fN++; if (rendered) rN++; if (fAcc > 500) { fpsEl.textContent = `${(fN * 1000 / fAcc).toFixed(0)} fps | render ${(rN * 1000 / fAcc).toFixed(0)}/s | dpr ${stage ? stage.dpr : '-'}`; fAcc = 0; fN = 0; rN = 0; } }
});

/* ---------- navegação interna ---------- */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return; e.preventDefault();
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}));
addEventListener('resize', () => { if (stage) stage.resize(); });
const ro = new ResizeObserver(() => { if (stage) stage.resize(); }); ro.observe(canvas);

/* ---------- entrada ---------- */
if (stage) {
  stage.warm();
  stage.S.packS = 0.35; stage.S.packY = -2.5;
  stage.invalidate();
}
setTimeout(() => {
  $('#pre').classList.add('out'); document.body.classList.remove('loading');
  ScrollTrigger.refresh();
  if (!reduce) {
    gsap.from('.gt1 .ln', { yPercent: 40, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.1 });
    if (stage) {
      const intro = { k: 0 };
      gsap.to(S, { packS: 1, packY: -0.1, duration: 1.6, ease: 'expo.out', onUpdate: () => stage.invalidate() });
    }
  } else if (stage) { S.packS = 1; S.packY = -0.1; stage.invalidate(); }
}, 1500);

/* utilidades de teste */
window.__pl = {
  stage, tl, lenis, S,
  goto(p) { const y = p / 100 * (tl.scrollTrigger.end - tl.scrollTrigger.start) + tl.scrollTrigger.start; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); ScrollTrigger.update(); if (stage) stage.invalidate(); },
};
