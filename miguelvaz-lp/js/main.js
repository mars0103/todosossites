import { createBook, TAU } from './book.js';

/* >>> TROQUE AQUI pelo link do produto na loja (ex.: https://colecaopensar.com.br/produto/conversa-de-doido/) <<< */
const BUY_URL = 'https://colecaopensar.com.br/';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const rnd = (a, b) => a + Math.random() * (b - a);

$$('[data-buy]').forEach(a => { a.href = BUY_URL; a.target = '_blank'; a.rel = 'noopener'; });

/* ---------- Lenis + ticker único ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
}
gsap.ticker.lagSmoothing(0);
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault();
  if (lenis) lenis.scrollTo(t, { duration: 1.5, easing: x => 1 - Math.pow(1 - x, 3) }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}));

/* ---------- fontes ---------- */
await Promise.race([
  Promise.all(['900 40px Fraunces', '500 20px Figtree', '800 20px Figtree'].map(f => document.fonts.load(f))),
  new Promise(r => setTimeout(r, 2500))
]);

/* ---------- hero: letras ---------- */
$$('.hero-t .w, .hero-t .hash').forEach(w => {
  const isD = w.classList.contains('doido'); let n = 0;
  const txt = w.textContent; w.textContent = '';
  [...txt].forEach(ch => {
    const c = document.createElement('span'); c.className = 'c';
    const ci = document.createElement('span'); ci.className = 'ci'; ci.textContent = ch;
    ci.style.setProperty('--du', rnd(3.2, 5.6).toFixed(2) + 's'); ci.style.setProperty('--dl', (-rnd(0, 5)).toFixed(2) + 's');
    ci.style.setProperty('--r', rnd(.8, 2.2).toFixed(2) + 'deg'); ci.style.setProperty('--n', n++);
    c.appendChild(ci); w.appendChild(c);
  });
});

/* ---------- palavras que acendem ---------- */
function revealWords(el, start = 'top 82%', end = 'bottom 55%') {
  const words = [];
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return; if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const s = document.createElement('span'); s.textContent = t; s.style.opacity = reduce ? 1 : 0.16; s.style.transition = 'opacity .35s'; frag.appendChild(s); words.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  if (reduce) return;
  let last = -1;
  ScrollTrigger.create({ trigger: el, start, end, onUpdate: self => {
    const k = Math.floor(self.progress * (words.length + 2));
    if (k === last) return; last = k;
    words.forEach((w, i) => { const on = i < k ? 1 : 0.16; if (w._o !== on) { w._o = on; w.style.opacity = on; } });
  } });
}
revealWords($('#b2copy'), 'top 85%', 'bottom 60%');
$$('.b7-p p').forEach(p => revealWords(p, 'top 88%', 'bottom 70%'));
revealWords($('.b6-p'), 'top 85%', 'bottom 60%');
revealWords($('.b5-txt p'), 'top 88%', 'bottom 70%');

/* ---------- dots de navegação ---------- */
const secs = $$('main > section');
const dotsEl = $('#dots');
secs.forEach(s => { const a = document.createElement('a'); a.href = '#' + s.id; a.setAttribute('aria-label', s.dataset.name); a.title = s.dataset.name; dotsEl.appendChild(a); });
const dots = $$('a', dotsEl);
secs.forEach((s, i) => ScrollTrigger.create({
  trigger: s, start: 'top 45%', end: 'bottom 45%',
  onToggle: self => { if (!self.isActive) return; const d = s.dataset.theme === 'dark'; $('#hd').classList.toggle('dark', d); dotsEl.classList.toggle('dark', d); dots.forEach((x, j) => x.classList.toggle('on', j === i)); }
}));
$('#hd').classList.add('dark'); dotsEl.classList.add('dark'); dots[0].classList.add('on');

/* ---------- livro 3D ---------- */
const canvas = $('#gl'), fb = $('#fb'), hit = $('#bookhit');
let book = null;
if (!params.has('nogl')) { try { book = await createBook(canvas); } catch (e) { console.warn('WebGL indisponível', e); book = null; } }
if (!book) { canvas.remove(); fb.hidden = false; } else { fb.remove(); }

/* ---------- paradas (poses do livro por seção) ---------- */
const HP = Math.PI;
const STOPS = [
  { id: 'hero', mode: 'flow', sec: '#hero', hf: 0.52, rx: 0.05, ry: 0.4, rz: 0.0, open: 0, idle: true },
  { id: 'b2', mode: 'sticky', sec: '#livro', slot: '#slot2', cont: '.b2', rx: 0.08, ry: TAU + 0.3, rz: -0.05, open: 0, spin: 1.1 },
  { id: 'b3', mode: 'hide', sec: '#paraquem', ry: TAU * 1.5, rx: 0.2, rz: 0.4 },
  { id: 'b4', mode: 'sticky', sec: '#paginas', slot: '#slot4', cont: '.tall', wrap: '.stick', rx: 0.16, ry: TAU * 2 + 0.1, rz: 0, open: 0, dyn: true },
  { id: 'b5', mode: 'flow', sec: '#origem', slot: '#slot5', rx: 0.1, ry: TAU * 2 + HP + 0.4, rz: 0.06, open: 0 },
  { id: 'b6', mode: 'hide', sec: '#autor', ry: TAU * 3, rx: 0.1, rz: -0.3 },
  { id: 'b7', mode: 'flow', sec: '#comprar', slot: '#slot7', rx: 0.1, ry: TAU * 3 + 0.36, rz: 0.03, open: 0, idle: true },
];
let vw = innerWidth, vh = innerHeight;
function measure() {
  vw = innerWidth; vh = innerHeight; const sy = scrollY;
  STOPS.forEach(st => {
    const sec = $(st.sec).getBoundingClientRect(); st.secTop = sec.top + sy; st.secBot = sec.bottom + sy;
    if (st.mode === 'hide') { st.a = st.secTop + 0.1 * vh; st.b = st.secBot - vh; st.cx = vw / 2; st.hpx = 0.3 * vh; return; }
    if (st.id === 'hero') {
      st.cx = vw / 2; st.hpx = Math.min((vw < 900 ? 0.32 : st.hf) * vh, vw * 1.15); const dy = vw < 900 ? -0.03 * vh : 0.012 * vh;
      st.cyPage = st.secTop + Math.min(vh, sec.height) * 0.5 + dy; st.off = -1e9; st.colBot = 1e9; st.wH = 0; st.relC = 0; st.wTop = st.cyPage;
      const yc = st.cyPage - vh / 2; st.a = yc - 0.1 * vh; st.b = yc + 0.1 * vh; return;
    }
    const slot = $(st.slot), sr = slot.getBoundingClientRect(), W = $(st.wrap || st.slot);
    st.cx = sr.left + sr.width / 2;
    const hClosed = Math.min(sr.height * 0.92, sr.width * 1.5), hOpen = Math.min(sr.height * 0.86, sr.width / 1.3);
    st.hpx = st.dyn ? hOpen : hClosed;
    const sticky = getComputedStyle(W).position === 'sticky';
    if (sticky) {
      const C = $(st.cont), cr = C.getBoundingClientRect(), cs = getComputedStyle(C), wr = W.getBoundingClientRect();
      st.off = parseFloat(getComputedStyle(W).top) || 0;
      st.wTop = cr.top + sy + (parseFloat(cs.paddingTop) || 0); st.colBot = cr.bottom + sy - (parseFloat(cs.paddingBottom) || 0);
      st.wH = W.offsetHeight; st.relC = sr.top + sr.height / 2 - wr.top;
      st.a = st.wTop - st.off; st.b = st.colBot - st.wH - st.off;
      // quando o wrapper está colado no momento da medição, wTop calculado do container já resolve
    } else {
      st.off = -1e9; st.colBot = 1e9; st.wH = 0; st.relC = 0; st.wTop = sr.top + sy + sr.height / 2;
      const yc = st.wTop - vh / 2; st.a = yc - 0.12 * vh; st.b = yc + 0.12 * vh;
    }
  });
  for (let i = 1; i < STOPS.length; i++) { if (STOPS[i].a <= STOPS[i - 1].b + 1) STOPS[i - 1].b = STOPS[i].a - 1; if (STOPS[i - 1].b < STOPS[i - 1].a) STOPS[i - 1].b = STOPS[i - 1].a; }
}
const cyOf = (st, s) => {
  if (st.mode === 'hide') return vh * 0.66;
  return Math.min(Math.max(st.wTop - s, st.off), st.colBot - s - st.wH) + st.relC;
};
const mk = () => ({ x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0, open: 0, l0: 0, l1: 0, l2: 0, a: 1, step: 0 });
const PA = mk(), PB = mk(), PO = mk();
function stopPose(st, s, o) {
  o.x = st.cx; o.y = cyOf(st, s); o.h = st.hpx; o.rx = st.rx; o.ry = st.ry; o.rz = st.rz;
  o.open = st.open || 0; o.l0 = o.l1 = o.l2 = 0; o.a = st.mode === 'hide' ? 0 : 1; o.step = 0; o.p = null;
  if (st.spin) o.ry += clamp((s - st.a) / Math.max(1, st.b - st.a), 0, 1) * st.spin;
  if (st.dyn) {
    const p = clamp((s - st.a) / Math.max(1, st.b - st.a), 0, 1);
    o.open = smooth(p / 0.1);
    o.l0 = smooth((p - 0.2) / 0.1); o.l1 = smooth((p - 0.46) / 0.1); o.l2 = smooth((p - 0.7) / 0.1);
    o.step = p < 0.2 ? 0 : p < 0.46 ? 1 : p < 0.7 ? 2 : 3; o.p = p;
    o.ry += Math.sin(p * TAU) * 0.06;
  }
}
const MIX = ['x', 'y', 'h', 'rx', 'ry', 'rz', 'open', 'l0', 'l1', 'l2', 'a'];
function poseAt(s) {
  const n = STOPS.length;
  if (s <= STOPS[0].b) { stopPose(STOPS[0], s, PO); PO.i = 0; PO.t = null; return PO; }
  for (let i = 0; i < n; i++) {
    const st = STOPS[i];
    if (s <= st.b) { stopPose(st, s, PO); PO.i = i; PO.t = null; return PO; }
    const nx = STOPS[i + 1];
    if (!nx) { stopPose(st, s, PO); PO.i = i; PO.t = null; return PO; }
    if (s < nx.a) {
      const t = smooth((s - st.b) / Math.max(1, nx.a - st.b));
      stopPose(st, s, PA); stopPose(nx, s, PB);
      MIX.forEach(k => PO[k] = lerp(PA[k], PB[k], t));
      if (nx.mode === 'hide' || st.mode === 'hide') { const t2 = nx.mode === 'hide' ? clamp(t * 1.8, 0, 1) : clamp((t - 0.35) * 1.7, 0, 1); PO.a = lerp(PA.a, PB.a, smooth(t2)); } PO.p = null; PO.step = t > 0.5 ? PB.step : PA.step; PO.t = t; PO.i = t > .5 ? i + 1 : i; return PO;
    }
  }
  return PO;
}

/* ---------- estado do livro ---------- */
const S = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false, lastUp: 0, intro: reduce ? 1 : 0, dirty: true, scroll: -1, idleK: 0, ready: false };
let curStep = 0;
function curStop(s) { let k = 0; STOPS.forEach((st, i) => { if (s >= st.a - 0.5 * vh) k = i; }); return k; }

function frame(time) {
  const s = lenis ? lenis.scroll : scrollY;
  const t = time / 1000;
  const scrolled = Math.abs(s - S.scroll) > 0.05; if (scrolled) { S.scroll = s; S.dirty = true; }
  // inércia do arrasto
  if (!S.drag) {
    if (Math.abs(S.vy) > 1e-4 || Math.abs(S.vp) > 1e-4) { S.yaw += S.vy; S.pitch += S.vp; S.vy *= 0.94; S.vp *= 0.94; S.dirty = true; }
    else if (time - S.lastUp > 1600 && (Math.abs(S.yaw) > 1e-3 || Math.abs(S.pitch) > 1e-3)) {
      if (Math.abs(S.yaw) > Math.PI) S.yaw = ((S.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
      S.yaw *= 0.93; S.pitch *= 0.93; S.dirty = true;
    }
  }
  if (S.intro < 1 && S.ready) { S.intro = Math.min(1, S.intro + 1 / 120); S.dirty = true; }
  const P = poseAt(S.scroll < 0 ? s : S.scroll);
  const idleOn = !reduce && S.intro >= 1 && P.a > 0.5 && P.t == null && !!STOPS[P.i].idle;
  S.idleK += ((idleOn ? 1 : 0) - S.idleK) * 0.06;
  if (S.idleK > 0.01) S.dirty = true;
  // etapas do bloco 4
  if (P.step !== curStep || true) {
    const st = P.step;
    if (st !== curStep) { curStep = st; $$('.step').forEach((el, i) => el.classList.toggle('on', i === st)); }
    const dosesOn = P.p != null && P.p > 0.72; if (dosesOn !== S.dosesOn) { S.dosesOn = dosesOn; $('.doses').classList.toggle('on', dosesOn); }
  }
  if (!book) { fbUpdate(P, t); return; }
  if (!S.dirty) { perfTick(time, false); return; }
  S.dirty = false;
  const e = 1 - Math.pow(1 - S.intro, 3);
  const pose = book.pose;
  pose.sx = (P.x - vw / 2) / vw; pose.sy = (P.y - vh / 2) / vh + Math.sin(t * 1.3) * 0.008 * S.idleK;
  pose.h = P.h / vh * (0.55 + 0.45 * e);
  pose.rx = P.rx + Math.sin(t * 0.9) * 0.025 * S.idleK;
  pose.ry = P.ry + (1 - e) * -TAU * 0.9 + Math.sin(t * 0.6) * 0.09 * S.idleK;
  pose.rz = P.rz; pose.open = P.open; pose.l[0] = P.l0; pose.l[1] = P.l1; pose.l[2] = P.l2; pose.a = P.a * e;
  book.user.yaw = S.yaw; book.user.pitch = clamp(S.pitch, -0.6, 0.6);
  book.render();
  // hit area
  const sc = book.screen, hw = Math.max(80, sc.w), hh = sc.h;
  if (pose.a > 0.35) {
    hit.style.display = 'block'; hit.style.width = hw.toFixed(0) + 'px'; hit.style.height = hh.toFixed(0) + 'px';
    hit.style.transform = `translate(${(sc.x - hw / 2).toFixed(0)}px,${(sc.y - hh / 2).toFixed(0)}px)`;
  } else hit.style.display = 'none';
  perfTick(time, true);
}
function fbUpdate(P, t) {
  const sc = P.h / 1600, w = 1024;
  fb.style.width = w + 'px'; fb.style.height = '1600px';
  fb.style.opacity = P.a * (S.intro);
  const rot = Math.sin(P.ry) * 18;
  fb.style.transform = `translate(${(P.x - w / 2).toFixed(1)}px,${(P.y - 800).toFixed(1)}px) scale(${(sc * (1 + P.open * 0.0)).toFixed(4)}) perspective(2400px) rotateY(${rot.toFixed(1)}deg)`;
}

/* ---------- desempenho: pixelRatio adaptativo + contador ---------- */
const fpsEl = $('#fps'); const showFps = params.has('fps'); if (showFps) fpsEl.hidden = false;
let lastT = 0, acc = [], frames = 0, lastFpsT = 0, renders = 0;
function perfTick(time, rendered) {
  if (rendered) renders++;
  const dt = time - lastT; lastT = time;
  frames++;
  if (rendered && dt < 200) { acc.push(dt); if (acc.length >= 40) { const m = acc.reduce((a, b) => a + b, 0) / acc.length; acc = []; if (book && m > 21 && book.pr > 0.8) book.setPR(book.pr - 0.15); } }
  if (showFps && time - lastFpsT > 500) { fpsEl.textContent = `${(frames * 1000 / (time - lastFpsT)).toFixed(0)} fps | pr ${book ? book.pr.toFixed(2) : '-'} | renders ${renders}`; lastFpsT = time; frames = 0; }
}
window.__mv = { S, STOPS, get book() { return book; }, lenis, renders: () => renders, poseAt };

gsap.ticker.add(time => { if (lenis) lenis.raf(time * 1000); frame(time * 1000); });

/* ---------- arrastar o livro ---------- */
let px = 0, py = 0, lt = 0;
hit.addEventListener('pointerdown', e => {
  if (!book) return; S.drag = true; px = e.clientX; py = e.clientY; lt = performance.now(); S.vy = S.vp = 0; hit.classList.add('drag');
  hit.setPointerCapture(e.pointerId);
});
hit.addEventListener('pointermove', e => {
  if (!S.drag) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
  const k = 0.0085; S.yaw += dx * k; S.pitch = clamp(S.pitch + dy * k * 0.5, -0.6, 0.6);
  const now = performance.now(), d = Math.max(8, now - lt); lt = now;
  S.vy = lerp(S.vy, dx * k * 16 / d, 0.5); S.vp = lerp(S.vp, dy * k * 0.5 * 16 / d, 0.5); S.dirty = true;
});
const endDrag = () => { if (!S.drag) return; S.drag = false; S.lastUp = performance.now(); hit.classList.remove('drag'); };
hit.addEventListener('pointerup', endDrag); hit.addEventListener('pointercancel', endDrag);
// roda do mouse sobre o livro continua rolando a página (nada a fazer: o evento sobe)

/* ---------- parafusos ---------- */
const screwsEl = $('.screws'); const sec3 = $('#paraquem');
const nScrews = innerWidth < 700 ? 9 : 16;
const screwEls = [];
for (let i = 0; i < nScrews; i++) {
  const wrap = document.createElement('div');
  const left = i % 2 ? rnd(2, 12) : rnd(86, 96), top = (i + rnd(0.1, 0.9)) / nScrews * 94 + 2;
  wrap.style.cssText = `position:absolute;left:${left}%;top:${top}%;width:${rnd(18, 34).toFixed(0)}px;height:1px`;
  const ns = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(ns, 'svg'); const u = document.createElementNS(ns, 'use'); u.setAttribute('href', '#parafuso');
  sv.setAttribute('viewBox', '0 0 24 64'); sv.style.cssText = `position:absolute;left:0;top:0;width:100%;height:auto;aspect-ratio:24/64;transform:rotate(${rnd(-60, 60).toFixed(0)}deg)`;
  sv.appendChild(u); wrap.appendChild(sv); screwsEl.appendChild(wrap); screwEls.push([wrap, sv]);
}

/* ---------- animações de scroll ---------- */
function setupScroll() {
  if (reduce) { $('.cnt').textContent = '50'; return; }
  // hero: título se afasta
  gsap.to('.hl-a', { yPercent: -60, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hl-b', { yPercent: 60, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  // tiles
  $$('.tile').forEach((t, i) => gsap.from(t, { y: 70, opacity: 0, rotate: (i - 1) * 6, duration: 0.9, ease: 'back.out(1.4)', scrollTrigger: { trigger: t, start: 'top 90%', once: true } }));
  // bloco 3
  $$('.b3 .big, .b3 .mid, .b3 .sm, .b3 .hi').forEach(el => gsap.from(el, { yPercent: 55, opacity: 0, rotate: gsap.utils.random(-2.5, 2.5), duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
  screwEls.forEach(([w, sv], i) => {
    gsap.fromTo(sv, { y: -rnd(500, 900), rotation: rnd(-300, 300), opacity: 0 }, { y: 0, opacity: 0.9, rotation: rnd(-50, 50), ease: 'bounce.out', scrollTrigger: { trigger: w, start: 'top 105%', end: 'top 55%', scrub: 0.6 } });
    if (i % 3 === 0) gsap.to(sv, { rotation: '+=360', y: 10, ease: 'none', scrollTrigger: { trigger: w, start: 'top 45%', end: 'top -20%', scrub: true } });
  });
  gsap.fromTo('.inl-screw', { rotation: 30 }, { rotation: 30 + 720, y: 6, ease: 'none', scrollTrigger: { trigger: '.inl-screw', start: 'top 85%', end: 'top 20%', scrub: true } });
  // contador
  const cnt = $('.cnt'), o = { v: 0 };
  ScrollTrigger.create({ trigger: '.b5-num', start: 'top 80%', once: true, onEnter: () => gsap.to(o, { v: 50, duration: 2.4, ease: 'power3.out', onUpdate: () => { cnt.textContent = Math.round(o.v); } }) });
  gsap.from('.b5-m, .b5-plus', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.15, scrollTrigger: { trigger: '.b5-num', start: 'top 75%', once: true } });
  // reels
  const b5 = $('.b5');
  [[8, 62, 1], [70, 18, 1.2], [88, 52, 0.8], [46, 74, 1], [26, 12, 0.9]].forEach(([x, y, k], i) => {
    const r = document.createElement('div'); r.className = 'reel'; r.style.cssText = `left:${x}%;top:${y}%;transform:rotate(${(i - 2) * 7}deg)`;
    r.innerHTML = '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M17 12l20 12-20 12z"/></svg>';
    b5.parentNode.insertBefore(r, b5); gsap.to(r, { y: -140 * k, ease: 'none', scrollTrigger: { trigger: '#origem', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // autor
  gsap.from('.pensar li', { y: 60, opacity: 0, rotate: 4, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.pensar', start: 'top 85%', once: true } });
  gsap.from('.romances li', { y: 60, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.romances', start: 'top 90%', once: true } });
  gsap.from('.b6-h span', { yPercent: 70, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.b6-h', start: 'top 85%', once: true } });
  gsap.from('.b7-h, .b7-q, #cta', { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.b7-r', start: 'top 80%', once: true } });
  gsap.from('.b4-h', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#paginas', start: 'top 60%', once: true } });
}

/* ---------- início ---------- */
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); if (book) book.resize(innerWidth, innerHeight); S.dirty = true; ScrollTrigger.refresh(); }, 160); });
measure(); if (book) book.resize(innerWidth, innerHeight);
setupScroll();
ScrollTrigger.refresh(); measure(); S.dirty = true;
addEventListener('load', () => { measure(); ScrollTrigger.refresh(); S.dirty = true; });

const pre = $('#pre');
const start = () => {
  pre.classList.add('out'); document.body.classList.remove('loading'); S.ready = true; S.dirty = true;
  if (!reduce) gsap.from('.hero-t .c', { yPercent: -260, rotation: () => rnd(-50, 50), opacity: 0, duration: 1.25, ease: 'back.out(1.5)', stagger: { each: 0.035, from: 'random' }, delay: 0.15 });
  if (!reduce) gsap.from('.hero-sub, .hero-by', { y: 20, opacity: 0, duration: 0.9, delay: 1.1 });
  setTimeout(() => pre.remove(), 1200);
};
setTimeout(start, reduce ? 0 : 700);
