import { createStage } from './scene.js';
import { buildMexico } from './mexico.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) document.documentElement.classList.add('reduce');
const qs = new URLSearchParams(location.search);
const body = document.body, root = document.documentElement;

/* ---------- verificação de idade ---------- */
let entered = false;
let ageOk = false;
try { ageOk = sessionStorage.getItem('bl-age') === '1'; } catch (e) { }
$('#age-no').addEventListener('click', () => {
  $('#age-deny').hidden = false; $('#age-yes').hidden = true; $('#age-no').hidden = true; $('.age-sub').hidden = true;
  $('#age-t').innerHTML = 'Acesso<br>bloqueado'; body.classList.add('denied');
});
$('#age-yes').addEventListener('click', () => { try { sessionStorage.setItem('bl-age', '1'); } catch (e) { } enter(); });
if (ageOk || qs.get('age') === '1') enter(); else $('#age-yes').focus();

async function enter() {
  if (entered) return; entered = true;
  body.classList.remove('gate'); body.classList.add('loading'); $('#top').hidden = false;
  const t0 = performance.now();
  await boot();
  const wait = Math.max(0, (qs.get('nosplash') ? 0 : 3000) - (performance.now() - t0));
  setTimeout(() => {
    $('#splash').classList.add('out'); body.classList.remove('loading');
    ScrollTrigger.refresh();
    if (window.__bl) window.__bl.ready = true;
    if (!reduce) gsap.from('.gt-hero .ln', { yPercent: 40, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.1 });
  }, wait);
}


async function boot() {
  /* ---------- Lenis + um único ticker ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) { lenis = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: false }); lenis.on('scroll', ScrollTrigger.update); }
  gsap.ticker.lagSmoothing(0);

  await Promise.race([Promise.all(['400 100px Anton', '400 16px "Helvetica Neue"', '500 16px "Helvetica Neue"', '700 16px "Helvetica Neue"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]);
  const stageEl = $('#stage');
  const L = buildMexico($('#mx'));
  const canvas = $('#gl');
  let stage = null;
  try { stage = await createStage(canvas); } catch (e) { console.warn('WebGL indisponível', e); }
  if (!stage) { body.classList.add('nogl'); root.classList.add('nogl'); }
  const S = stage ? stage.S : null;

  /* ---------- timeline mestra guiada pelo scroll ---------- */
  const END = 121;
  const tl = gsap.timeline({ defaults: { ease: 'none', immediateRender: false }, scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: false } });
  const T = (target, vars, at, dur, ease) => tl.to(target, { ...vars, duration: dur, ease: ease || 'none' }, at);
  const fade = (sel, a, b, outAt, outB, y = 6) => {
    const el = $(sel);
    tl.fromTo(el, { autoAlpha: 0, yPercent: y }, { autoAlpha: 1, yPercent: 0, duration: b - a, ease: 'power2.out', immediateRender: false }, a);
    if (outAt != null) tl.to(el, { autoAlpha: 0, yPercent: -y, duration: outB - outAt, ease: 'power2.in' }, outAt);
  };
  const capIn = (sel, a, b, outAt, outB) => {
    const el = $(sel);
    tl.fromTo(el, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: b - a, ease: 'power2.out', immediateRender: false }, a);
    if (outAt != null) tl.to(el, { autoAlpha: 0, y: -14, duration: outB - outAt, ease: 'power2.in' }, outAt);
  };

  // ---- cenário mexicano (limpo): entra por baixo quando o mapa sai, pan suave, sai quando entra o morango ----
  const mxIds = ['mxl-far', 'mxl-near', 'mxl-ground', 'mxl-papel', 'mxfg'];
  mxIds.forEach((id, i) => tl.fromTo(L[id], { autoAlpha: 0, yPercent: 30 }, { autoAlpha: 1, yPercent: 0, duration: 5.5, ease: 'power2.out', immediateRender: false }, 17 + i * 0.4));
  tl.fromTo(L.sun, { autoAlpha: 0, yPercent: 40 }, { autoAlpha: 1, yPercent: 0, duration: 5, ease: 'power2.out', immediateRender: false }, 18);
  const pan = (id, pct, a, d, ease = 'power1.inOut') => T(L[id], { xPercent: pct }, a, d, ease);
  pan('mxl-ground', -28, 20, 18); pan('mxl-near', -22, 20, 18); pan('mxl-far', -12, 20, 18); pan('mxl-papel', -18, 20, 18); pan('mxfg', -30, 20, 18);
  T(L.sun, { yPercent: 55, xPercent: -10 }, 24, 14, 'power1.inOut');
  mxIds.forEach((id, i) => T(L[id], { yPercent: 100 }, 40 + i * 0.5, 5.5, 'power2.in'));
  T(L.sun, { yPercent: 260 }, 40, 5, 'power2.in');
  // fundo: verde-petróleo (mapa) -> céu laranja -> entardecer -> vinho -> caramelo -> escuro
  T(stageEl, { backgroundColor: '#EC9A4A' }, 15, 8);
  T(stageEl, { backgroundColor: '#D9573F' }, 30, 8);
  T(stageEl, { backgroundColor: '#7A1F3D' }, 39, 5);
  T(stageEl, { backgroundColor: '#8E4B1F' }, 67, 8);
  T(stageEl, { backgroundColor: '#FDEBD3' }, 86, 6);
  T(stageEl, { backgroundColor: '#E2729F' }, 110, 5);
  // textos gigantes
  tl.to('.gt-hero', { autoAlpha: 0, yPercent: -10, duration: 3, ease: 'power2.in' }, 7); fade('.gt-cross', 11, 14, 15, 17.5); fade('.gt-mx', 27, 30, 37, 40); fade('.gt-mor', 45, 49, 61, 64); fade('.gt-ddl', 73, 77, 86, 89); fade('.gt-pour', 92, 96, 107, 110);
  tl.to('#hint', { autoAlpha: 0, duration: 3 }, 0);
  // legendas
  tl.to('.cap0', { autoAlpha: 0, y: -14, duration: 2.5, ease: 'power2.in' }, 4);
  capIn('.cap1', 29, 31.5, 38, 40.5); capIn('.cap2', 46, 49, 58, 60); capIn('.cap3', 61, 63, 70, 72); capIn('.cap4', 78, 81, 86, 88); capIn('.cap8', 93, 97, 106, 108);
  tl.fromTo('#cust', { autoAlpha: 0, xPercent: 8 }, { autoAlpha: 1, xPercent: 0, duration: 2.5, ease: 'power2.out', immediateRender: false }, 104);
  tl.to('#cust', { autoAlpha: 0, xPercent: 8, duration: 1.5, ease: 'power2.in' }, 106.5);
  // final: o zoom na garrafa se dissolve num véu creme e a logo oficial fecha o site
  const ft = $('#ftext'); const rows = [];
  for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.style.color = '#EE97B9'; d.textContent = Array(10).fill('Original Cream Tequila').join(' '); ft.appendChild(d); rows.push(d); }
  tl.fromTo(ft, { autoAlpha: 0 }, { autoAlpha: 1, duration: 4, ease: 'power2.out', immediateRender: false }, 113);
  rows.forEach((d, i) => tl.fromTo(d, { xPercent: i % 2 ? -24 : -8 }, { xPercent: i % 2 ? -8 : -24, duration: 9, ease: 'none', immediateRender: false }, 113));
  tl.fromTo('#ftmin', { autoAlpha: 0 }, { autoAlpha: 1, duration: 2, immediateRender: false }, 117);
  tl.fromTo('#dhint', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1.5, immediateRender: false }, 117);

  if (stage) {
    const B = S.b;
    // ---- cena 0: mapa 3D do Brasil; a baleia emerge de dentro dele (São Paulo) e sai disparada rumo ao México ----
    Object.assign(S, { wm: 2, wv: 1, wf: 1, wr: 0.25, wrise: 0, wW: 0.02, wlaunch: 0, pin: 1, spray: 0, mapRy: -0.3, mapRx: -0.9, mapX: 2.6, mapY: 0, mapS: 0.82, bob: 1 });
    T(S, { mapRy: 0.28 }, 0, 18, 'sine.inOut');
    T(S, { mapRx: -0.82 }, 0, 12, 'sine.inOut');
    T(S, { wW: 3.0 }, 3.5, 7, 'power1.inOut'); T(S, { wrise: 0.9 }, 4, 6, 'power1.inOut'); T(S, { spray: 1 }, 3.5, 6);
    T(S, { pin: 0 }, 6, 3);
    T(S, { wr: 0.45 }, 3.5, 5, 'sine.out');
    T(S, { wf: -1, wr: -0.35 }, 9.4, 1.6, 'power2.inOut');
    T(S, { wlaunch: 1 }, 8, 11, 'power2.in');
    T(S, { mapY: -13, mapRx: -1.3, mapS: 1.0 }, 15, 7, 'power2.in');
    // câmera: guindaste para cima + dutch leve na saída do mapa, devolvendo ao eixo quando a baleia cai
    T(S, { camY: 2.2, camRoll: 0.06 }, 14, 5.5, 'power2.in'); T(S, { camY: 0, camRoll: 0 }, 19.5, 7, 'power3.out');
    // ---- cena 1: a baleia cai no México ----
    tl.set(S, { wm: 0, wf: 1, wnx: -0.9, wny: 1.5, wr: -0.9, wh: 0.44 }, 19.3);
    T(S, { wnx: 0.28 }, 19.5, 9.5, 'sine.out');
    T(S, { wny: -0.38 }, 19.5, 9.5, 'power2.in');
    T(S, { wr: 0.05 }, 19.5, 9.5, 'power3.out');
    T(S, { bob: 0.35 }, 28, 2);
    T(S, { dust: 1 }, 28.6, 4);
    T(S, { wnx: 1.5, wny: 0.8, wr: 0.5, bob: 1 }, 38, 5, 'power2.in');
    // ---- cena 2: a Ballena de morango, a tradicional ----
    tl.fromTo(S, { dist: 24, pitch: 0.34, camRoll: -0.05 }, { dist: 17, pitch: 0.05, camRoll: 0, duration: 7.5, ease: 'power3.out', immediateRender: false }, 40.8);
    T(B.m, { y: -3 }, 41, 6.5, 'power3.out');
    T(B.m, { yaw: Math.PI * 2 }, 44, 14, 'power1.inOut');
    T(S, { berry: 1 }, 46, 4, 'power2.out');
    // ---- cena 3: o furacão de doce de leite, com zoom e a garrafa inclinada ----
    tl.set(S, { wm: 1, wv: 1 }, 58.8);
    const O = { p: 0 };
    tl.to(O, { p: 1, duration: 26, ease: 'power1.inOut', onUpdate: () => { S.wu = O.p; S.rhead = Math.min(O.p, 0.82); S.rtail = Math.max(0, Math.min(0.6, O.p - 0.3)); } }, 59);
    tl.set(S, { rv: 1 }, 59.5); tl.set(S, { rv: 0 }, 85);
    T(S, { burst: 1 }, 67, 6); T(S, { cdrop: 1 }, 68, 6);
    T(S, { morph: 1 }, 74.5, 5.5, 'power1.inOut');
    T(S, { melt: 1 }, 80, 4, 'power1.in');
    // câmera: push-in macro e órbita de 360 em volta da garrafa (rótulo, ombro, tampa, base); a troca de rótulo acontece na volta ao frontal
    T(S, { dist: 9.5, camY: -0.2, pitch: 0.1, camRoll: -0.04 }, 60, 4, 'power2.inOut');
    T(S, { camAz: Math.PI * 2 }, 64, 18, 'power1.inOut');
    T(S, { dist: 7.4, pitch: 0.12 }, 64, 4, 'sine.inOut');
    T(S, { dist: 9.6, pitch: 0.05, camRoll: 0.05 }, 68, 3.5, 'sine.inOut');
    T(S, { dist: 7.0, pitch: 0.5, camRoll: 0 }, 71.5, 3.5, 'sine.inOut');
    T(S, { dist: 8.6, pitch: -0.32, camRoll: -0.05 }, 75, 2.5, 'sine.inOut');
    T(S, { dist: 6.6, pitch: 0.06, camRoll: 0 }, 77.5, 3, 'sine.inOut');
    T(S, { dist: 17, camY: 0, pitch: 0.05, camRoll: 0 }, 81.5, 5.5, 'power3.inOut');
    T(B.m, { tilt: 0.3 }, 62, 6, 'power2.inOut'); T(B.m, { tilt: -0.12 }, 74, 4, 'sine.inOut'); T(B.m, { tilt: 0 }, 80, 5, 'power2.inOut');
    // feixes de luz varrendo a garrafa
    T(S, { sweepI: 1 }, 62, 2);
    [[64.2, 3], [68, 3], [71.5, 3], [75.2, 2.6], [78, 3.2]].forEach(([at, d]) => { tl.set(S, { sweep: 0 }, at - 0.02); T(S, { sweep: 1 }, at, d, 'power1.inOut'); });
    T(S, { sweepI: 0 }, 81.5, 2);
    tl.set(S, { wv: 0 }, 85.5); tl.set(S, { wm: 0 }, 86.5);
    // ---- cena 4: servir na taça coupe (inclina, fio viscoso, taça enchendo, gelo/chantilly/canela) ----
    tl.set(B.m, { pv: 5.6 }, 90.5);
    T(B.m, { cork: 0 }, 89.5, 1);
    T(B.m, { cork: 1 }, 107.5, 0.8, 'power2.in'); // tampa preta desce e encaixa de novo antes do zoom final
    T(S, { camY: -0.5 }, 87, 5, 'power1.inOut');
    T(S, { gvis: 1 }, 90, 5, 'power2.out');
    // câmera acompanha a inclinação e entra no fio de doce de leite; depois zoom na taça e zoom na garrafa
    T(S, { camRoll: -0.05 }, 91, 6, 'sine.inOut'); T(S, { camRoll: 0 }, 97, 4, 'sine.inOut');
    T(S, { dist: 12.5, camY: -1.8, camX: -1.0 }, 95.5, 6.5, 'power2.inOut');
    T(S, { dist: 16, camY: -1.6, camX: -0.4 }, 103, 3.5, 'power2.inOut');
    T(S, { dist: 10.2, camY: -2.5, camX: -1.5 }, 107, 4, 'power2.inOut');
    T(S, { dist: 11.4, camY: -0.1, camX: 2.2 }, 112, 4.5, 'power2.inOut');
    T(S, { gvis: 0 }, 112.5, 3, 'power2.inOut'); T(S, { spin: 0 }, 112, 3);
    T(S, { sweepI: 1 }, 113, 0.5); tl.set(S, { sweep: 0 }, 113.5); T(S, { sweep: 1 }, 113.6, 3.4, 'power1.inOut'); T(S, { sweepI: 0 }, 117.5, 1);
    tl.set(S, { ia: 1 }, 116);
    T(B.m, { x: -0.3, y: 0.7 - 5.6 * 0.78, s: 0.78 }, 91, 6, 'power2.inOut');
    T(B.m, { tilt: 1.85 }, 91, 6, 'power2.inOut');
    T(S, { pour: 1 }, 97, 1.4, 'power1.in');
    T(S, { glevel: 1 }, 97.5, 5.5, 'sine.inOut');
    T(B.m, { tilt: 2.05 }, 98, 5, 'sine.inOut');
    T(S, { pour: 0 }, 103, 1.2, 'power1.out');
    T(B.m, { tilt: 0, x: 2.2, y: 2.2 - 5.6 * 0.78 }, 103, 3, 'power2.inOut');
    T(S, { top: 1 }, 104.5, 2);
    T(S, { gx: -1.5 }, 103, 3, 'power2.inOut');
  }
  tl.to({}, { duration: 0.01 }, END);

  /* ---------- personalização do drink ---------- */
  const u = { cream: 0, cinn: 1 };
  $$('.tgl').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k, on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    gsap.to(u, { [k]: on ? 1 : 0, duration: 0.6, ease: 'power2.out', onUpdate: () => stage && stage.invalidate() });
  }));

  /* ---------- tema do cabeçalho ---------- */
  let theme = 'dk';
  const setTheme = t => { if (t !== theme) { theme = t; root.dataset.th = t; } };
  function themeAt(t) { setTheme(t < 41 || t > 89 ? 'dk' : 'lt'); }
  tl.eventCallback('onUpdate', () => { if (stage) stage.invalidate(); themeAt(tl.time()); });
  ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom 50px', onToggle: s => s.isActive && themeAt(tl.time()) });

  /* ---------- ponteiro: parallax + arrastar para girar a garrafa ---------- */
  let tx = 0, ty = 0, drag = false, lx0 = 0, lastDrag = 0, spinV = 0;
  if (stage && !reduce) {
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (drag) { const d = Math.max(-0.14, Math.min(0.14, (e.clientX - lx0) * 0.011)); S.userYaw.m += d; spinV = d / 0.016; lx0 = e.clientX; lastDrag = performance.now(); stage.invalidate(); } }, { passive: true });
    addEventListener('keydown', e => { if (S.ia > 0.5 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { spinV += (e.key === 'ArrowLeft' ? -1 : 1) * 2.2; spinV = Math.max(-7, Math.min(7, spinV)); } });
    stageEl.addEventListener('pointerdown', e => { if (e.target.closest('.cust,.down,a,button')) return; drag = true; spinV = 0; lx0 = e.clientX; stageEl.classList.add('drag'); });
    addEventListener('pointerup', () => { drag = false; stageEl.classList.remove('drag'); lastDrag = performance.now(); });
  }

  /* ---------- laço de render ---------- */
  let inView = true;
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView && stage) stage.invalidate(); }).observe($('#story'));
  const fpsEl = qs.get('fps') ? Object.assign(body.appendChild(document.createElement('div')), { id: 'fps' }) : null;
  let fAcc = 0, fN = 0, lastR = false;
  gsap.ticker.add((time, dt) => {
    if (lenis) lenis.raf(time * 1000);
    let rendered = false;
    if (stage && inView) {
      S.t = time;
      S.px += (tx - S.px) * 0.06; S.py += (ty - S.py) * 0.06;
      if (S.ia > 0.5) { if (!drag && Math.abs(spinV) > 0.01) { const dts = Math.min(0.05, dt / 1000); S.userYaw.m += spinV * dts; spinV *= Math.exp(-dts * 3.2); stage.invalidate(); } stageEl.classList.toggle('grab', true); }
      else { spinV = 0; stageEl.classList.remove('grab'); if (!drag && Math.abs(S.userYaw.m) > 0.0005 && performance.now() - lastDrag > 700) S.userYaw.m *= 0.93; }
      { const bg = getComputedStyle(stageEl).backgroundColor.match(/[\d.]+/g); if (bg) stage.setBg(+bg[0], +bg[1], +bg[2]); }
      S.cream = u.cream * S.top; S.cinn = u.cinn * S.top; 
      stage.invalidate();
      rendered = stage.render();
      if (rendered && lastR) stage.perf(dt);
    }
    lastR = rendered;
    if (fpsEl) { fAcc += dt; fN++; if (fAcc > 500) { fpsEl.textContent = `${(fN * 1000 / fAcc).toFixed(0)} fps | dpr ${stage ? stage.dpr : '-'}`; fAcc = 0; fN = 0; } }
  });

  const onResize = () => { if (stage) stage.resize(); };
  addEventListener('resize', onResize);
  new ResizeObserver(onResize).observe(canvas);

  if (stage) { stage.warm(); stage.invalidate(); }
  // pré-rasteriza as camadas do México (evita engasgo quando entram): visíveis a 1% de opacidade por alguns frames
  { const els = Object.values(L); els.forEach(e => { e.style.visibility = 'visible'; e.style.opacity = '0.01'; });
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    els.forEach(e => { e.style.visibility = ''; e.style.opacity = ''; }); }

  window.__bl = {
    stage, tl, lenis, S, END, L, u,
    goto(p) { const st = tl.scrollTrigger; const y = p / 100 * (st.end - st.start) + st.start; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); ScrollTrigger.update(); if (stage) stage.invalidate(); },
    gotoT(t) { this.goto(t / END * 100); },
  };
}
