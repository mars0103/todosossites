import { createStage } from './scene.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const qs = new URLSearchParams(location.search);
const body = document.body;
const el = (tag, cls, parent, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; parent && parent.appendChild(n); return n; };

history.scrollRestoration = 'manual';
scrollTo(0, 0);

/* ---------- splash: fica exatamente 3,0 s na tela, contados do primeiro quadro pintado (0,45 s de fade incluído) ---------- */
const SPLASH_MS = 3000, FADE_MS = 450;
// window.__painted = primeiro quadro com conteúdo (medido no index.html)
{ const box = $('#sp-tiles'), cols = 8, rows = Math.ceil(innerHeight / (innerWidth / cols));
  for (let i = 0; i < cols * rows; i++) { const t = el('i', '', box); t.style.setProperty('--d', (((i % cols) + Math.floor(i / cols)) * 0.06).toFixed(2) + 's'); } }

/* ---------- parede de azulejos ---------- */
const wall = $('#wall');
const TILES = [];
{ const cols = 8, rows = Math.ceil(innerHeight / (innerWidth / cols));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const t = el('div', 'az', wall, '<i></i><i></i>'); TILES.push({ t, d: Math.hypot(c - (cols - 1) / 2, (r - (rows - 1) / 2) * 1.2) }); } }

/* ---------- radiola ---------- */
{ const box = $('#radiola'), P = '#E2247A', B = '#0069B4', Y = '#F5C400', G = '#1E9E52', R = '#D81E3A';
  const cab = (col, cls, cs = 1, rs = 1) => { const c = el('div', 'cab ' + cls, box); c.style.setProperty('--c', col); c.style.gridColumn = 'span ' + cs; c.style.gridRow = 'span ' + rs; return c; };
  const cone = (c, size, dl = 0) => { const k = el('div', 'cone', c); k.style.setProperty('--s', size); k.style.setProperty('--dl', dl + 's'); };
  [Y, P, B, G].forEach(col => { const c = cab(col, '', 2); el('div', 'horn', c); el('div', 'horn', c); });
  const tower = col => { const c = cab(col, 'col', 1, 2); cone(c, '74%'); cone(c, '74%', -0.4); el('i', 'stripe', c); };
  tower(P); [G, Y, B, P, R, Y].forEach(col => cone(cab(col, ''), '70%')); tower(B);
  [R, P, G, B, Y, P].forEach((col, i) => cone(cab(col, ''), '70%', i % 2 ? -0.4 : 0));
  [B, Y, P, G].forEach(col => { const c = cab(col, '', 2); cone(c, '40%'); cone(c, '40%'); }); }

/* ---------- fórmula: 17 azulejos, 3 revelados ---------- */
const REVEAL = { 2: ['guarana', 'Guaraná'], 7: ['cravo1', 'Cravo'], 12: ['canela', 'Canela'] };
{ const g = $('#f-grid');
  for (let i = 0; i < 17; i++) { const q = el('div', 'fq', g, '<span></span>'); const r = REVEAL[i]; if (r) { q.dataset.k = r[0]; el('i', '', q, `<img src="assets/${r[0]}.webp" alt="${r[1]}"><em>${r[1]}</em>`); } }
  g.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center'; $$('.fq', g).forEach(q => q.style.width = 'calc((100% - 24px) / 5)'); }

/* ---------- faixas do final ---------- */
const ROWS = [];
for (let i = 0; i < 8; i++) { const d = el('div', '', $('#ftext')); d.textContent = Array(5).fill(i % 2 ? 'o sabor de viver o Maranhão' : 'O sonho cor-de-rosa').join(' · '); ROWS.push(d); }

boot();

async function boot() {
  let lenis = null;
  if (!reduce && window.Lenis) { lenis = new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: false }); lenis.on('scroll', ScrollTrigger.update); lenis.stop(); }
  gsap.ticker.lagSmoothing(0);

  await Promise.race([Promise.all(['900 100px Fraunces', 'italic 900 100px Fraunces', '500 16px Figtree', '800 16px Figtree'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]);

  const stageEl = $('#stage');
  let stage = null;
  try { stage = await createStage($('#gl')); } catch (e) { console.warn('WebGL indisponível', e); }
  if (!stage) body.classList.add('nogl');
  const S = stage ? stage.S : {};

  /* ---------- timeline mestra guiada pelo scroll ---------- */
  const END = 150;
  const tl = gsap.timeline({ defaults: { ease: 'none', immediateRender: false }, scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true } });
  const T = (target, vars, at, dur, ease) => tl.to(target, { ...vars, duration: dur, ease: ease || 'none' }, at);
  const show = (sel, a, outAt, { y = 8, d = 3, od = 2.2 } = {}) => {
    tl.fromTo(sel, { autoAlpha: 0, yPercent: y }, { autoAlpha: 1, yPercent: 0, duration: d, ease: 'power3.out', immediateRender: false }, a);
    if (outAt != null) tl.to(sel, { autoAlpha: 0, yPercent: -y, duration: od, ease: 'power2.in' }, outAt);
  };
  const cap = (sel, a, outAt) => {
    tl.fromTo(sel, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power3.out', immediateRender: false }, a);
    if (outAt != null) tl.to(sel, { autoAlpha: 0, y: -18, duration: 1.5, ease: 'power2.in' }, outAt);
  };

  /* ===== abertura: o arco de azulejos abre e a cidade inteira entra ===== */
  const arch = { a: 0 };
  const frame = $('#frame');
  const paintArch = () => {
    const k = 1 - arch.a;
    wall.style.clipPath = k < 0.002 ? 'none' : `inset(${(11 * k).toFixed(2)}vh ${(7 * k).toFixed(2)}vw 0px ${(53 * k).toFixed(2)}vw round ${(20 * k).toFixed(2)}vw ${(20 * k).toFixed(2)}vw 0px 0px)`;
    frame.style.transform = `translateX(${(-23 * arch.a).toFixed(2)}vw) scale(${(1 + arch.a * 1.9).toFixed(3)})`;
    frame.style.opacity = Math.max(0, 1 - arch.a * 1.5).toFixed(3);
    frame.style.visibility = arch.a > 0.66 ? 'hidden' : '';
  };
  tl.to(arch, { a: 1, duration: 8, ease: 'power2.inOut', onUpdate: paintArch }, 5);
  tl.to('.gt-hero', { autoAlpha: 0, xPercent: -12, duration: 4, ease: 'power2.in' }, 4);
  tl.to('.cap0', { autoAlpha: 0, y: -18, duration: 2, ease: 'power2.in' }, 4);
  tl.to('#hint', { autoAlpha: 0, duration: 2 }, 0.5);
  cap('.cap-az', 11, 21.5);
  /* os azulejos viram rosa, do centro para fora */
  TILES.forEach(({ t, d }) => tl.fromTo(t, { rotationY: 0 }, { rotationY: 180, duration: 3.2, ease: 'power2.inOut', immediateRender: false }, 15.5 + d * 0.95));
  tl.to('#wall', { autoAlpha: 0, duration: 3.5, ease: 'power1.inOut' }, 23);

  /* ===== fundo por capítulo (nunca branco) ===== */
  const bg = (c, at, d = 4) => T(stageEl, { backgroundColor: c }, at, d, 'power1.inOut');
  tl.set(stageEl, { backgroundColor: '#3A0A2A' }, 21);
  bg('#6B0E2C', 36); bg('#5C1A0E', 44); bg('#8A0F3E', 51); bg('#04325F', 62, 3.5); bg('#8C0A48', 76, 5); bg('#06275C', 117, 3); bg('#B80F5C', 134, 3);

  /* ===== 1927 ===== */
  show('.gt-year', 24, 34.5, { y: 14, d: 4 });
  cap('.cap1', 26.5, 35);

  /* ===== o sabor: cravo, canela, guaraná ===== */
  show('.gt-cravo', 37.5, 43, { d: 2.4, od: 1.6 });
  show('.gt-canela', 45, 50.5, { d: 2.4, od: 1.6 });
  show('.gt-guar', 52.5, 58.5, { d: 2.4, od: 1.8 });
  cap('.cap2', 38.5, 59);
  tl.fromTo('#formula', { autoAlpha: 0, xPercent: 18 }, { autoAlpha: 1, xPercent: 0, duration: 2.6, ease: 'power3.out', immediateRender: false }, 37);
  const flip = (k, at) => tl.fromTo(`.fq[data-k="${k}"]`, { rotationY: 0 }, { rotationY: 180, duration: 2, ease: 'back.out(1.4)', immediateRender: false }, at);
  flip('cravo1', 39.5); flip('canela', 46.5); flip('guarana', 54);
  tl.to('#formula', { autoAlpha: 0, xPercent: 18, duration: 2, ease: 'power2.in' }, 59);

  /* ===== a garrafa gelada ===== */
  show('.gt-ice', 64, 74, { d: 3 });
  cap('.cap3', 65, 75);

  /* ===== no copo ===== */
  show('.gt-pour', 81.5, 94.6, { d: 3, od: 1.5 });
  cap('.cap4', 81, 94.6);
  tl.fromTo('#serve', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 2, ease: 'power3.out', immediateRender: false }, 89);
  tl.to('#serve', { autoAlpha: 0, y: 30, duration: 1.2 }, 94.8);

  /* ===== Maranhão: três cenários que entram com uma faixa de azulejos ===== */
  const seam = $('#seam');
  const wipe = (sel, at, d = 3.6) => {
    tl.fromTo(sel, { opacity: 0.001 }, { opacity: 1, duration: 0.01, immediateRender: false }, at);
    tl.fromTo(sel, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'power2.inOut', immediateRender: false }, at);
    tl.fromTo(seam, { x: () => innerWidth + 60 }, { x: -60, duration: d, ease: 'power2.inOut', immediateRender: false }, at);
  };
  wipe('#sc-len', 96); wipe('#sc-boi', 103.5); wipe('#sc-reg', 111);
  tl.fromTo('#sc-len img', { scale: 1.14 }, { scale: 1, duration: 10, immediateRender: false }, 96);
  tl.fromTo('#sc-boi img', { scale: 1.14 }, { scale: 1, duration: 11, immediateRender: false }, 103.5);
  tl.set('#sc-len', { opacity: 0.001 }, 107.5); tl.set('#sc-boi', { opacity: 0.001 }, 115);
  show('.gt-len', 98.5, 103.5, { d: 2.4, od: 1.4 }); cap('.cap5', 98.8, 103.5);
  show('.gt-boi', 106, 111, { d: 2.6, od: 1.4 }); cap('.cap6', 106.5, 111);
  show('.gt-reg', 113.5, 118, { d: 2.4, od: 1.6 }); cap('.cap7', 114, 118);
  tl.to('#sc-reg', { opacity: 0.001, duration: 2.5 }, 118);

  /* ===== linha do tempo ===== */
  const track = $('#track');
  show('#rail', 120, 134.6, { y: 6, d: 2.5, od: 2 });
  tl.fromTo(track, { x: () => innerWidth * 0.22 }, { x: () => -(track.scrollWidth - innerWidth), duration: 11.5, ease: 'power1.inOut', immediateRender: false }, 120.5);

  /* ===== final ===== */
  tl.fromTo('#ftext', { autoAlpha: 0 }, { autoAlpha: 1, duration: 3, ease: 'power2.out', immediateRender: false }, 136);
  ROWS.forEach((d, i) => tl.fromTo(d, { xPercent: i % 2 ? -34 : -6 }, { xPercent: i % 2 ? -8 : -30, duration: 14, immediateRender: false }, 136));
  show('#fin', 142, null, { y: 3 });
  tl.fromTo('#ft', { autoAlpha: 0 }, { autoAlpha: 1, duration: 2, immediateRender: false }, 145);

  /* ===== coreografia 3D ===== */
  if (stage) {
    const TAU = Math.PI * 2;
    // abertura -> parede inteira: a garrafa vem ao centro girando
    T(S, { sx: 0, sy: -0.04, yaw: TAU, wet: 0.5 }, 5, 9, 'power2.inOut');
    T(S, { dist: 20.5 }, 5, 9, 'sine.inOut');
    T(S, { yaw: TAU + 0.5, dist: 21.5 }, 15, 9, 'sine.inOut');
    // 1927: câmera baixa, garrafa levemente inclinada
    T(S, { pitch: -0.16, yaw: TAU - 0.4, tilt: -0.11, dist: 20, sx: 0.04 }, 23, 6, 'power2.inOut');
    T(S, { yaw: TAU + 0.3, tilt: -0.06, dist: 19 }, 29, 6, 'sine.inOut');
    // o sabor: ingredientes em órbita, três paradas de câmera
    T(S, { pitch: 0.05, tilt: 0.1, sx: -0.16, dist: 21, shadow: 0 }, 35, 4, 'power2.inOut');
    T(S, { ing: 1 }, 35.5, 5, 'power2.out');
    T(S, { ingA: TAU * 0.95 }, 36, 24, 'sine.inOut');
    S.focus = 0;
    T(S, { focus: 1 }, 43.5, 2); T(S, { focus: 2 }, 51, 2);
    T(S, { yaw: TAU * 2 - 0.2 }, 38, 8, 'power1.inOut');
    T(S, { tilt: -0.12, camAz: 0.35, pitch: 0.18, dist: 19 }, 43, 5, 'sine.inOut');
    T(S, { yaw: TAU * 2 + 0.35, tilt: 0.08, camAz: -0.3, pitch: -0.12 }, 50, 5, 'sine.inOut');
    T(S, { tilt: 0, camAz: 0, pitch: 0.02, sx: 0, dist: 21 }, 57.5, 3.5, 'power2.inOut');
    // splash rosa na virada para o gelo
    T(S, { ing: 2 }, 59, 4, 'power2.in');
    tl.fromTo(S, { ring: 0 }, { ring: 1, duration: 6.5, immediateRender: false }, 58.5);
    tl.fromTo(S, { burst: 0 }, { burst: 1, duration: 5, immediateRender: false }, 61);
    T(S, { yaw: TAU * 3 - 0.25 }, 59, 6, 'power2.inOut');
    tl.fromTo(S, { crown: 0 }, { crown: 1, duration: 5, immediateRender: false }, 60.5);
    // gelado: condensação, gelo caindo, macro no ombro e no rótulo
    T(S, { sx: 0.42, dist: 20 }, 62.5, 3.5, 'power2.inOut');
    T(S, { wet: 1, fizz: 1 }, 61, 6, 'power1.in');
    T(S, { ice: 1 }, 62, 7, 'power1.out');
    T(S, { bub: 0.85 }, 62, 4);
    T(S, { dist: 11.2, sy: -0.42, sx: 0.46, pitch: 0.14, roll: -0.06 }, 67.5, 3.6, 'power2.inOut');
    T(S, { yaw: TAU * 3 + 0.55, sx: 0.42, sy: 0.02, pitch: -0.06, roll: 0.04, dist: 10.6 }, 71, 3.4, 'sine.inOut');
    T(S, { dist: 22.5, sy: -0.06, sx: 0, pitch: 0.02, roll: 0, yaw: TAU * 3 }, 74.4, 3.6, 'power3.inOut');
    T(S, { ice: 1.99 }, 75, 4, 'power2.in');
    // tampa abre com gás
    T(S, { cap: 1 }, 76.5, 3.5, 'power1.inOut');
    tl.set(S, { burst: 0 }, 77.4);
    tl.fromTo(S, { burst: 0 }, { burst: 1, duration: 3.6, immediateRender: false }, 77.5);
    T(S, { bub: 0.45 }, 78, 3);
    // servir
    T(S, { gvis: 1 }, 79.5, 3.5, 'power3.out');
    T(S, { bx: 1.5, by: 1.75, bs: 0.86, sx: 0.06, dist: 23.5, sy: -0.02 }, 80, 4.5, 'power2.inOut');
    T(S, { tilt: 1.78, yaw: TAU * 3 + 0.12, wet: 0.85 }, 81.5, 4.2, 'power2.inOut');
    T(S, { pour: 1 }, 84.8, 1.6, 'power1.in');
    T(S, { glevel: 1 }, 85.8, 5.4, 'sine.inOut');
    T(S, { tilt: 1.95 }, 86, 5, 'sine.inOut');
    T(S, { pour: 0 }, 91, 0.7);
    T(S, { tilt: 0, bx: 0.65, by: 0, bs: 0.92 }, 91.5, 2.8, 'power2.inOut');
    T(S, { cap: 0 }, 93.1, 1.3, 'power1.inOut');
    // Maranhão
    T(S, { gvis: 0, bub: 0 }, 95.4, 2.2, 'power2.in');
    T(S, { sx: 0.48, bx: 0, by: 0, bs: 1, sy: -0.2, dist: 26, shadow: 0.9, wet: 0.75, yaw: TAU * 4 - 0.2, pitch: 0.05 }, 96, 3.8, 'power2.inOut');
    T(S, { yaw: TAU * 4 + 0.25 }, 99.8, 3.7, 'sine.inOut');
    T(S, { sx: -0.56, yaw: TAU * 5 - 0.15, dist: 24, sy: -0.12, shadow: 0.35 }, 103.5, 3.6, 'power2.inOut');
    T(S, { yaw: TAU * 5 + 0.25 }, 107.5, 3.5, 'sine.inOut');
    T(S, { sx: 0, sy: -0.14, dist: 21.5, yaw: TAU * 6, shadow: 0.8, beat: 1, pitch: -0.04 }, 111, 3.6, 'power2.inOut');
    T(S, { yaw: TAU * 6 + 0.35 }, 114.6, 4, 'sine.inOut');
    // a garrafa sai por cima para a linha do tempo
    T(S, { by: 13, tilt: -0.5, beat: 0, shadow: 0, pitch: 0.02 }, 117.5, 3.5, 'power2.in');
    tl.set(S, { bvis: 0 }, 121.2);
    // final: cai de volta no meio do rosa, com coroa de splash
    tl.set(S, { bvis: 1, sx: 0, sy: -0.02, dist: 23, tilt: 0.35, by: 12.5, yaw: TAU * 6 - 2.6, wet: 1 }, 135.4);
    T(S, { by: 0, tilt: 0, yaw: TAU * 7 }, 135.5, 5, 'power3.out');
    tl.fromTo(S, { crown: 0 }, { crown: 1, duration: 6, ease: 'power1.out', immediateRender: false }, 138.4);
    tl.fromTo(S, { burst: 0 }, { burst: 0.999, duration: 5, immediateRender: false }, 138.8);
    T(S, { bub: 0.55 }, 138, 4);
    tl.set(S, { ring: 0 }, 136);
    tl.fromTo(S, { ring: 0 }, { ring: 1, duration: 8, immediateRender: false }, 138.6);
    T(S, { shadow: 0.55 }, 142, 3);
    tl.set(S, { ia: 1 }, 143);
  }
  tl.to({}, { duration: 0.01 }, END - 0.01);

  /* ---------- estados fora da timeline ---------- */
  const reg = $('#sc-reg');
  tl.eventCallback('onUpdate', () => { const t = tl.time(); reg.classList.toggle('on', t > 110 && t < 120); });

  $('#more-ice').addEventListener('click', () => stage && stage.addIce());

  /* ---------- ponteiro: parallax e arrastar para girar no final ---------- */
  let tx = 0, ty = 0, drag = false, lx = 0, vel = 0;
  if (stage && !reduce) {
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (drag) { const d = Math.max(-0.2, Math.min(0.2, (e.clientX - lx) * 0.01)); S.userYaw += d; vel = d / 0.016; lx = e.clientX; } }, { passive: true });
    stageEl.addEventListener('pointerdown', e => { if (S.ia < 0.5 || e.target.closest('a,button')) return; drag = true; vel = 0; lx = e.clientX; stageEl.classList.add('drag'); });
    addEventListener('pointerup', () => { drag = false; stageEl.classList.remove('drag'); });
  }
  addEventListener('keydown', e => { if (S.ia > 0.5 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) vel += e.key === 'ArrowLeft' ? -2.4 : 2.4; });

  /* ---------- um único laço ---------- */
  const fpsEl = qs.get('fps') ? Object.assign(body.appendChild(document.createElement('div')), { id: 'fps' }) : null;
  let acc = 0, n = 0;
  gsap.ticker.add((time, dt) => {
    if (lenis) lenis.raf(time * 1000);
    if (stage) {
      S.t = time;
      S.px += (tx - S.px) * 0.05; S.py += (ty - S.py) * 0.05;
      const dts = Math.min(0.05, dt / 1000);
      if (S.ia > 0.5) { stageEl.classList.add('grab'); if (!drag) { S.userYaw += (vel + 0.18) * dts; vel *= Math.exp(-dts * 3); } }
      else { stageEl.classList.remove('grab'); vel = 0; if (S.userYaw) { const goal = Math.round(S.userYaw / (Math.PI * 2)) * Math.PI * 2; S.userYaw += (goal - S.userYaw) * 0.12; if (Math.abs(S.userYaw - goal) < 0.002) S.userYaw = 0; } }
      stage.render();
    }
    if (fpsEl) { acc += dt; n++; if (acc > 500) { fpsEl.textContent = `${(n * 1000 / acc).toFixed(0)} fps`; acc = 0; n = 0; } }
  });

  let rw = innerWidth;
  addEventListener('resize', () => { stage && stage.resize(); if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; location.reload(); } else ScrollTrigger.refresh(); });

  /* ---------- aquece GPU e decodifica fotos antes de abrir ---------- */
  await Promise.all($$('img').map(i => i.decode().catch(() => { })));
  if (stage) { stage.warm(); }
  const pre = ['#rail', '#ftext', '#formula', '#fin'].map(s => $(s));
  pre.forEach(e => { e.style.visibility = 'visible'; e.style.opacity = '0.01'; });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  pre.forEach(e => { e.style.visibility = ''; e.style.opacity = ''; });

  ScrollTrigger.refresh();
  const wait = qs.get('nosplash') ? 0 : Math.max(0, SPLASH_MS - FADE_MS - (performance.now() - (window.__painted ?? 0)));
  setTimeout(() => {
    $('#splash').classList.add('out'); body.classList.remove('loading');
    if (lenis) lenis.start();
    if (!reduce) gsap.from('.gt-hero .ln', { yPercent: 45, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 0.1 });
    window.__gj.ready = true;
  }, wait);

  window.__gj = {
    stage, tl, S, END, lenis, ready: false,
    gotoT(t) { const st = tl.scrollTrigger; const y = st.start + t / tl.duration() * (st.end - st.start); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); ScrollTrigger.update(); },
  };
}
