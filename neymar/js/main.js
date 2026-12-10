import { initScene } from './scene.js';
import { CREDITS } from './credits.js';
import { HERO } from './hero-config.js';
import { initIris } from './iris.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

if (/slots/.test(location.search)) document.documentElement.classList.add('show-slots');
history.scrollRestoration = 'manual';
scrollTo(0, 0);
window.__njr = { ready: false };

/* =========================================================
   LOADER — exatamente 3000 ms desde o início da navegação
   ========================================================= */
const LOADER_MS = 3000;
const loader = $('#loader'), ldFill = $('#ldFill'), ldPct = $('#ldPct');
let introStarted = false;
function loaderTick() {
  const t = performance.now();
  const p = clamp(t / 2400, 0, 1), e = 1 - Math.pow(1 - p, 2.4);
  ldFill.style.clipPath = `inset(${(1 - e) * 100}% 0 0 0)`;
  ldPct.textContent = Math.round(e * 100) + '%';
  const out = smooth(2500, LOADER_MS, t);
  loader.style.opacity = 1 - out;
  if (t >= 2550 && !introStarted) { introStarted = true; intro(); }
  if (t >= LOADER_MS) { loader.remove(); document.body.classList.remove('is-loading'); window.__njr.loaderEnd = t; return; }
  requestAnimationFrame(loaderTick);
}
requestAnimationFrame(loaderTick);

/* =========================================================
   Lenis + ScrollTrigger
   ========================================================= */
const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
window.__njr.lenis = lenis; window.__njr.ST = ScrollTrigger;

/* fit giant one-line titles to the viewport */
function fit(el, frac) {
  el.style.fontSize = '100px';
  const rg = document.createRange(); rg.selectNodeContents(el);
  const w = rg.getBoundingClientRect().width;
  el.style.fontSize = (100 * innerWidth * frac / w) + 'px';
}
function fitAll() { fit($('#lnTitle'), .94); fit($('#cmTitle'), .8); }
fitAll();

/* =========================================================
   HERO
   ========================================================= */
const heroImg = $('#heroImg'), heroFrame = $('#heroFrame'), heroZoom = $('#heroZoom'), ghost = $('.hero-ghost span');
heroImg.src = HERO.src; heroImg.alt = HERO.alt; heroImg.width = HERO.w; heroImg.height = HERO.h;
$('#heroPhoto').style.setProperty('--hero-ar', HERO.w / HERO.h);
heroZoom.style.transformOrigin = `${HERO.focus.x * 100}% ${HERO.focus.y * 100}%`;
gsap.set(heroFrame, { scale: 1.75, yPercent: 6 });
gsap.set(ghost, { yPercent: 14, opacity: 0 });
gsap.set(['.hero-l', '.hero-r .hero-copy'], { y: 50, opacity: 0 });
gsap.set('.hero-card .card-frame', { rotateY: -70, rotate: -4 });
gsap.set('#hdr', { y: -30, opacity: 0 });

function intro() {
  const tl = gsap.timeline();
  tl.to(heroFrame, { scale: 1, yPercent: 0, duration: 2.1, ease: 'expo.inOut' }, 0)
    .to(ghost, { yPercent: 0, opacity: 1, duration: 1.8, ease: 'expo.out' }, .35)
    .to('#hdr', { y: 0, opacity: 1, duration: 1, ease: 'expo.out' }, 1.2)
    .to('.hero-l', { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' }, 1.3)
    .to('.hero-card .card-frame', { rotateY: 0, duration: 1.4, ease: 'expo.out' }, 1.3)
    .to('#heroScript', { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut' }, 1.45)
    .to('.hero-r .hero-copy', { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' }, 1.55)
    .add(() => lenis.start(), 1.6);
}

// scroll: push into his eyes (where the eras flash), side columns step aside, then the dark blade
const heroST = { trigger: '.hero', start: 'top top', end: () => '+=' + innerHeight * .62, scrub: true };
gsap.to(heroZoom, { scale: 1.7, ease: 'power1.in', scrollTrigger: heroST });
const heroL = $('.hero-l'), heroR = $('.hero-r'), hdrName = $('#hdrName');
ScrollTrigger.create({ ...heroST, onUpdate: self => {
  const e = self.progress * self.progress, dx = innerWidth * .12 * e, o = (1 - Math.min(1, e * 1.6)).toFixed(3);
  heroL.style.translate = `${-dx}px 0`; heroR.style.translate = `${dx}px 0`;
  heroL.style.filter = heroR.style.filter = o < 1 ? `opacity(${o})` : '';
  hdrName.style.opacity = o;
} });
gsap.to('.hero-photo', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to(ghost, { yPercent: -18, scale: 1.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

let iris = null;
initIris(heroFrame, HERO).then(r => { iris = r; window.__njr.iris = r; });
const heroEl = $('.hero');
function irisFrame() {
  if (!iris) return;
  const on = heroEl.getBoundingClientRect().bottom > innerHeight * .3;
  iris.setActive !== undefined && on !== irisFrame.on && iris.setActive(on);
  irisFrame.on = on;
  if (on) iris.render();
}
irisFrame.on = true;

/* =========================================================
   LANCES — horizontal, pinned
   ========================================================= */
const MOMENTS = [
  { y: '2011', img: 'ln-libertadores', c: 'x07', t: 'Libertadores', d: 'Campeão e melhor jogador · Santos' },
  { y: '2011', img: 'ln-mundial', c: '058', t: 'Mundial de Clubes', d: 'Bola de Bronze no Japão' },
  { y: '2013', type: ['2013', 'Bola de Ouro · Copa das Confederações'], t: 'Confederações', d: 'Campeão e melhor jogador' },
  { y: '2015', img: 'ln-berlim', c: '064', t: 'Berlim', d: 'Gol na final da Champions · Barça' },
  { y: '2016', img: 'ln-ouro', c: '029', t: 'Ouro no Maracanã', d: 'O pênalti do primeiro ouro' },
  { y: '2017', img: 'ln-paris', c: '086', t: '€222 milhões', d: 'A maior transferência da história' },
  { y: '2018', img: 'ln-ligue1', c: '054', t: 'Paris', d: 'Cinco títulos da Ligue 1' },
  { y: '2023', type: ['79', '08.09.2023 · Belém'], t: 'Acima de Pelé', d: 'Maior artilheiro da Seleção' },
  { y: '2023', img: 'ln-riade', c: 'x11', t: 'Riade', d: 'Saudi Pro League 2023–24' },
  { y: '2025', type: ['10', 'De volta à Vila'], t: 'Santos, de novo', d: 'Reestreia em 06.02.2025' },
  { y: '2026', img: 'ln-copa', c: '089', t: 'Quarta Copa', d: 'Copa do Mundo 2026' }
];
const track = $('#lnTrack'), lines = $('#lnLines');
const mcards = MOMENTS.map(m => {
  const f = document.createElement('figure');
  f.className = 'mcard card';
  const inner = m.type
    ? `<div class="tcard"><small>NJR · ${m.y}</small><b class="${m.type[0].length > 2 ? 'long' : ''}">${m.type[0]}</b><span>${m.type[1]}</span></div>`
    : `<img src="img/${m.img}.webp" alt="${m.t} — ${m.d}" data-credit="${m.c}">`;
  f.innerHTML = `<div class="card-frame">${inner}<i class="shine"></i></div><h4>${m.t}</h4><p>${m.d}</p>`;
  track.appendChild(f);
  return f;
});
let trackW = 0;
function layoutLances() {
  const vu = Math.min(innerWidth / 100, innerHeight * .018);
  const cw = vu * 16.5, gap = cw * 1.32, x0 = innerWidth * .62;
  const years = [];
  mcards.forEach((c, i) => {
    const x = x0 + i * gap;
    c.style.left = x + 'px';
    c.style.top = (i % 2 ? .37 : .29) * innerHeight + 'px';
    const y = MOMENTS[i].y;
    if (!years.length || years[years.length - 1].y !== y) years.push({ y, x: x + cw / 2 });
  });
  lines.innerHTML = years.map(o => `<span class="ln-l" style="left:${o.x - gap * .5}px"></span><span class="ln-y" style="left:${o.x}px">${o.y}</span>`).join('');
  trackW = x0 + (mcards.length - 1) * gap + cw + innerWidth * .2;
  track.style.width = trackW + 'px';
}
layoutLances();
const hTween = gsap.to(track, { x: () => -(trackW - innerWidth), ease: 'none' });
const lnST = ScrollTrigger.create({
  trigger: '#lnPin', pin: true, start: 'top top', end: () => '+=' + (trackW - innerWidth), scrub: true,
  animation: hTween, invalidateOnRefresh: true
});
window.__njr.lancesST = lnST;
// title drifts slower than the track
gsap.to('#lnTitle', { xPercent: -6, ease: 'none', scrollTrigger: { trigger: '#lnPin', start: 'top top', end: () => '+=' + (trackW - innerWidth), scrub: true } });
mcards.forEach(c => {
  gsap.fromTo(c.querySelector('.card-frame'), { rotateY: -95, opacity: 0 }, {
    rotateY: 0, opacity: 1, ease: 'power2.out',
    scrollTrigger: { trigger: c, containerAnimation: hTween, start: 'left 98%', end: 'left 70%', scrub: true }
  });
  gsap.fromTo([c.querySelector('h4'), c.querySelector('p')], { opacity: 0, y: 16 }, {
    opacity: 1, y: 0, ease: 'power2.out',
    scrollTrigger: { trigger: c, containerAnimation: hTween, start: 'left 85%', end: 'left 68%', scrub: true }
  });
});

/* hover tilt on gold cards */
function tilt(card) {
  const fr = card.querySelector('.card-frame');
  const base = card.classList.contains('hero-card') ? -4 : 0;
  const rx = gsap.quickTo(fr, 'rotationX', { duration: .6, ease: 'power3.out' });
  const ry = gsap.quickTo(fr, 'rotationY', { duration: .6, ease: 'power3.out' });
  card.addEventListener('pointermove', e => {
    const b = card.getBoundingClientRect();
    ry(((e.clientX - b.left) / b.width - .5) * 22); rx(-((e.clientY - b.top) / b.height - .5) * 18);
  });
  card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  if (base) gsap.set(fr, { rotate: base });
}
$$('.card').forEach(tilt);

/* =========================================================
   MANIFESTO — word scrub + photo stack drop
   ========================================================= */
const mf = $('#mfText');
{
  const words = mf.textContent.trim().split(/\s+/); mf.textContent = '';
  words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; mf.appendChild(s); if (i < words.length - 1) mf.appendChild(document.createTextNode(' ')); });
}
const mfWords = $$('.w', mf);
const pols = $$('#mfStack .polaroid');
const polEnd = [[-7, -30, 4], [5, 27, -3], [-3, -10, -6], [2, 8, 2]]; // rot, x(vu), y(vu)
const mfST = ScrollTrigger.create({
  trigger: '#mfPin', pin: true, start: 'top top', end: () => '+=' + innerHeight * 2.4, scrub: true,
  onUpdate: self => {
    const p = self.progress;
    const n = mfWords.length;
    mfWords.forEach((w, i) => { w.style.opacity = .14 + .86 * smooth(i / n * .5, (i + 1.6) / n * .5, p); });
    const vu = Math.min(innerWidth / 100, innerHeight * .018);
    pols.forEach((el, i) => {
      const k = smooth(.55 + i * .1, .72 + i * .1, p);
      const [r, x, y] = polEnd[i];
      el.style.transform = `translate3d(${x * vu * k}px,${(1 - k) * -150 + 0}vh,0) translateY(${y * vu * k}px) rotate(${r * k + (1 - k) * 14 * (i % 2 ? 1 : -1)}deg)`;
    });
  }
});
pols.forEach(el => el.style.transform = 'translate3d(0,-150vh,0)');
window.__njr.mfST = mfST;

/* =========================================================
   CAMISAS — pinned, drives the 3D jersey
   ========================================================= */
const CLUBS = [
  { tag: 'Santos · 2009–2013', season: 'Santos · titular 2011', maker: 'Umbro · Banco BMG', h: 'A camisa 11 da Vila', p: 'Estreia em 07.03.2009, contra o Oeste. Libertadores 2011 e o Puskás do mesmo ano, contra o Flamengo.' },
  { tag: 'Barcelona · 2013–2017', season: 'Barcelona · titular 2014–15', maker: 'Nike · Qatar Airways', h: 'Blaugrana, ainda 11', p: 'Champions 2014–15 com gol na final em Berlim, duas La Ligas e três Copas del Rey.' },
  { tag: 'Paris · 2017–2023', season: 'PSG · titular 2017–18', maker: 'Nike · Fly Emirates', h: 'A 10 em Paris', p: 'Chegou pelos €222 milhões da maior transferência da história. Cinco Ligue 1 e a final da Champions de 2020.' },
  { tag: 'Al-Hilal · 2023–2025', season: 'Al-Hilal · titular 2023–24', maker: 'Puma · Savvy Games Group', h: 'Azul de Riade', p: 'Campeão da Saudi Pro League 2023–24. Uma lesão no joelho em outubro de 2023 encurtou a passagem.' },
  { tag: 'Santos · 2025–hoje', season: 'Santos · titular 2025', maker: 'Umbro', h: 'De volta pra casa', p: 'Retorno anunciado em janeiro de 2025 e reestreia em 06.02.2025. Contrato renovado até dezembro de 2026.' },
  { tag: 'Seleção · 2010–hoje', season: 'Seleção · Copa do Mundo 2022', maker: 'Nike', h: 'A amarelinha', p: 'Camisa 10 nas Copas de 2014, 2018 e 2022. Maior artilheiro da história da Seleção.' }
];
const cmTexts = $('#cmTexts'), dots = $$('#cmDots i'), seasonEl = $('#cmSeason');
const tEls = CLUBS.map((c, i) => {
  const d = document.createElement('div'); d.className = 'cm-t';
  d.innerHTML = `<small class="label">${c.tag}</small><h3>${c.h}</h3><p>${c.p}</p>`;
  cmTexts.appendChild(d); gsap.set(d, { autoAlpha: i ? 0 : 1, y: i ? 24 : 0 }); return d;
});
const setSeason = i => { seasonEl.innerHTML = `<b>${CLUBS[i].season}</b><span class="label">${CLUBS[i].maker}</span>`; };
setSeason(0);
dots[0].classList.add('on');
let cur = 0;
function showClub(i) {
  if (i === cur) return;
  const dir = i > cur ? 1 : -1, o = cur; cur = i;
  gsap.to(tEls[o], { autoAlpha: 0, y: -20 * dir, duration: .35, ease: 'power2.in', overwrite: true });
  gsap.fromTo(tEls[i], { autoAlpha: 0, y: 24 * dir }, { autoAlpha: 1, y: 0, duration: .7, delay: .2, ease: 'expo.out', overwrite: true });
  setSeason(i);
  gsap.fromTo(seasonEl, { autoAlpha: 0, y: 10 * dir }, { autoAlpha: 1, y: 0, duration: .5, ease: 'expo.out', overwrite: true });
  dots.forEach((d, k) => d.classList.toggle('on', k === i));
}
const mq = $('#cmMq');
{
  const names = [['Santos', '2009'], ['Barcelona', '2013'], ['Paris Saint-Germain', '2017'], ['Al-Hilal', '2023'], ['Santos', '2025'], ['Seleção Brasileira', '2010']];
  const html = names.map(([n, y]) => `<span>${n}<em>${y}</em></span>`).join('');
  mq.innerHTML = html + html;
  gsap.to(mq, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
}

/* =========================================================
   counters, reveals, header colour
   ========================================================= */
$$('[data-count]').forEach(el => {
  const n = +el.dataset.count, o = { v: 0 };
  el.textContent = '0';
  gsap.to(o, { v: n, duration: 1.8, ease: 'expo.out', onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: 'top 102%', once: true } });
});
const rv = (sel, from) => $$(sel).forEach(el => gsap.from(el, { ...from, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 97%', once: true } }));
rv('.ins-title, .ins-row, .st-text, .st-nums', { y: 60, opacity: 0 });
$$('.ins-strip figure').forEach((f, i) => gsap.from(f, { clipPath: 'inset(100% 0 0 0)', duration: 1.4, delay: i * .07, ease: 'expo.inOut', scrollTrigger: { trigger: '.ins-strip', start: 'top 97%', once: true } }));
$$('#ftCollage .polaroid').forEach((p, i) => gsap.from(p, { yPercent: -60, opacity: 0, rotate: (i % 2 ? 12 : -12), duration: 1.4, delay: i * .08, ease: 'expo.out', scrollTrigger: { trigger: '#ftCollage', start: 'top 95%', once: true } }));
gsap.from('.ft-cut', { yPercent: 18, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.ft-main', start: 'top 85%', once: true } });
gsap.to('.ft-center .script', { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut', scrollTrigger: { trigger: '.ft-main', start: 'top 70%', once: true } });

const hdr = $('#hdr');
const light = ['#top', '#instituto'];
function hdrColor() {
  const y = 40;
  const onLight = light.some(s => { const r = $(s).getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  // the diagonal blades: treat the hero as dark once the blade has passed the header line
  let l = onLight;
  if (l && $('#lances').getBoundingClientRect().top + innerHeight * .04 < y) l = false;
  if (!l) { const ir = $('#instituto').getBoundingClientRect(); if (ir.top + innerHeight * .2 < y && ir.bottom > y) l = true; }
  const fr = $('#foot').getBoundingClientRect(); if (fr.top + innerHeight * .2 < y) l = false;
  hdr.classList.toggle('on-light', l);
}

/* =========================================================
   menu + wipe + credits
   ========================================================= */
const body = document.body, wipe = $('#wipe'), wipeI = $('#wipe i');
gsap.set(wipeI, { yPercent: 100, skewY: -8 });
$('#burger').addEventListener('click', () => {
  const open = !body.classList.contains('menu-open');
  setMenu(open);
  open ? lenis.stop() : lenis.start();
});
const menuEl = $('#menu'), menuLinks = $$('.mn-links a');
function setMenu(open) {
  body.classList.toggle('menu-open', open);
  menuEl.setAttribute('aria-hidden', String(!open));
  gsap.to(menuEl, { autoAlpha: open ? 1 : 0, duration: .5, ease: 'power2.out', overwrite: true });
  if (open) gsap.fromTo(menuLinks, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .05, ease: 'expo.out', overwrite: true });
}
function jump(target) {
  const inMenu = body.classList.contains('menu-open');
  if (!inMenu) { lenis.scrollTo(target, { duration: 1.6 }); return; }
  wipe.style.visibility = 'visible';
  gsap.fromTo(wipeI, { yPercent: 100 }, {
    yPercent: 0, duration: .6, ease: 'expo.in', onComplete: () => {
      body.classList.remove('menu-open'); menuEl.setAttribute('aria-hidden', 'true'); gsap.set(menuEl, { autoAlpha: 0, overwrite: true });
      lenis.start(); lenis.scrollTo(target, { immediate: true, force: true }); ScrollTrigger.update();
      gsap.to(wipeI, { yPercent: -110, duration: .8, ease: 'expo.out', onComplete: () => { wipe.style.visibility = 'hidden'; } });
    }
  });
}
$$('[data-goto]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(a.dataset.goto); }));

const crBox = $('#credits');
const lnk = (u, t) => u && u !== '#' ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;
$('#crList').innerHTML = CREDITS.map(c => `<li>${lnk(c.page, c.title)} — ${c.artist}, ${c.licurl === c.page ? c.lic : lnk(c.licurl, c.lic)}. Uso: ${c.use}.</li>`).join('');
const openCr = () => { crBox.classList.add('open'); crBox.setAttribute('aria-hidden', 'false'); lenis.stop(); };
const closeCr = () => { crBox.classList.remove('open'); crBox.setAttribute('aria-hidden', 'true'); lenis.start(); };
$('#creditsBtn').addEventListener('click', openCr); $('#creditsLink').addEventListener('click', openCr);
$('#crClose').addEventListener('click', closeCr);
crBox.addEventListener('click', e => { if (e.target === crBox) closeCr(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (crBox.classList.contains('open')) closeCr(); else if (body.classList.contains('menu-open')) $('#burger').click(); } });

/* =========================================================
   3D jersey (after fonts — the kit textures are drawn with them)
   ========================================================= */
const canvas = document.createElement('canvas');
canvas.id = 'gl';
Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '50', pointerEvents: 'none', visibility: 'hidden' });
document.body.appendChild(canvas);
let S = null;
const inst = $('#instituto');
S = await initScene(canvas);

/* one full turn per kit: front -> back (name + number) -> next kit comes in edge-on */
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const KN = CLUBS.length, SPAN = KN - .4;
function turnAt(c) {
  const i = Math.floor(c), f = c - i;
  let l;
  if (f < .2) l = 0; else if (f < .45) l = ease((f - .2) / .25) * Math.PI;
  else if (f < .62) l = Math.PI; else if (f < .92) l = Math.PI + ease((f - .62) / .3) * Math.PI; else l = 2 * Math.PI;
  return { turn: i * 2 * Math.PI + l, kit: Math.min(KN - 1, l < 1.5 * Math.PI ? i : i + 1) };
}
const cmST = ScrollTrigger.create({
  trigger: '#cmPin', pin: true, start: 'top top', end: () => '+=' + innerHeight * 5.6, scrub: true,
  onUpdate: self => {
    const r = turnAt(clamp(self.progress * SPAN, 0, SPAN));
    S.state.turn = r.turn; S.state.kit = r.kit;
    showClub(r.kit);
  }
});
window.__njr.careerST = cmST; window.__njr.kitSpan = SPAN;

let lastClip = '';
function frame() {
  // keep the jersey under the diagonal edge of the Instituto blade
  const it = inst.getBoundingClientRect().top;
  const clip = it < innerHeight ? `polygon(0 0,100% 0,100% ${Math.round(it + innerHeight * .3)}px,0 ${Math.round(it + innerHeight * .04)}px)` : 'none';
  if (clip !== lastClip) { canvas.style.clipPath = clip; lastClip = clip; }
  S.render();
  irisFrame();
  hdrColor();
}
gsap.ticker.add(frame);

addEventListener('resize', () => { fitAll(); layoutLances(); S.resize(); ScrollTrigger.refresh(); });
ScrollTrigger.refresh();
window.__njr.scene = S;
window.__njr.ready = true;
