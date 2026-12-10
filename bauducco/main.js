(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));
gsap.registerPlugin(ScrollTrigger);

const ITEMS = BZDATA.items;
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const imgOf = id => ITEM[id].img || `img/${id}.webp`;

/* ---------- scroll suave ---------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ duration: 1.1, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToEl = (t, off = 0) => { if (lenis) lenis.scrollTo(t, { duration: 1.3, offset: off }); else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); const t = id.length > 1 && $(id);
  if (!t) return; e.preventDefault();
  if (id === '#hero') { lenis ? lenis.scrollTo(0, { duration: 1.3 }) : scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); } else scrollToEl(t, id === '#montar' || id === '#mesa' ? -70 : 0);
}));

/* ---------- hero: composição de produtos reais ---------- */
const HERO = [
  ['1024', 23, 30, 44, 2], ['1033', 77, 30, 44, 2], ['1155', 50, 14, 56, 4], ['1025', 12, 6, 33, 3],
  ['1031', 90, 8, 34, 3], ['1086', 31, 3, 19, 5], ['1152', 69, 2, 19, 5]
];
const hs = $('#hero-stage');
const hp = HERO.map(([id, cx, b, h, z]) => {
  const el = document.createElement('div'); el.className = 'hp';
  el.style.cssText = `left:${cx}%;bottom:${b}%;height:${h}%;z-index:${z};aspect-ratio:${ITEM[id].ar}`;
  el.innerHTML = `<img src="${imgOf(id)}" alt="" decoding="async">`;
  hs.appendChild(el); gsap.set(el, { xPercent: -50 }); return { el, z };
});
hs.setAttribute('role', 'img'); hs.setAttribute('aria-label', 'Panettones, chocottones e outros produtos Bauducco');

/* ---------- preloader + intro ---------- */
const pre = $('#pre'), preN = $('#pre-n'), preI = $('#pre-i');
gsap.set('#top', { yPercent: reduced ? 0 : -110 });
const introSet = () => {
  gsap.set('.hero-txt .ln i', { yPercent: 115 });
  gsap.set('.hero-txt .eyebrow,.hero-p,.hero-cta', { opacity: 0, y: 24 });
  gsap.set('.hero-glow', { opacity: 0, scale: .8 });
  hp.forEach(({ el }) => gsap.set(el, { opacity: 0, y: -120 }));
};
const intro = () => {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to('.hero-glow', { opacity: 1, scale: 1, duration: 1.6, ease: 'expo.out' }, 0)
    .to('.hero-txt .eyebrow', { opacity: 1, y: 0, duration: .9 }, .2)
    .to('.hero-txt .ln i', { yPercent: 0, duration: 1.2, stagger: .14, ease: 'expo.out' }, .3)
    .to('.hero-p', { opacity: 1, y: 0, duration: 1 }, .7)
    .to('.hero-cta', { opacity: 1, y: 0, duration: 1 }, .85)
    .to('#top', { yPercent: 0, duration: 1, ease: 'expo.out' }, .7);
  hp.forEach(({ el }, i) => tl.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'bounce.out' }, .35 + (6 - i) * .1));
};
if (!reduced) introSet();
const counter = { v: 0 };
let loaded = false;
Promise.all([document.fonts ? document.fonts.ready : 0, ...$$('img', hs).map(i => i.decode ? i.decode().catch(() => 0) : 0)]).then(() => loaded = true);
setTimeout(() => loaded = true, 3500);
const finishPre = () => {
  if (reduced) { pre.remove(); return; }
  gsap.to(pre, { yPercent: -100, duration: .95, ease: 'power4.inOut', delay: .1, onStart: intro, onComplete: () => pre.remove() });
};
gsap.to(counter, { v: 100, duration: reduced ? .01 : 1.3, ease: 'power2.inOut',
  onUpdate: () => { preN.textContent = Math.round(counter.v); preI.style.transform = `scaleX(${counter.v / 100})`; },
  onComplete: () => { const w = () => loaded ? finishPre() : setTimeout(w, 60); w(); } });

/* ---------- header ---------- */
const top = $('#top');
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
  top.classList.toggle('hide', s.direction === 1 && s.scroll() > 700);
  if (s.direction === -1) top.classList.remove('hide');
} });

/* ---------- hero: poeira + parallax ---------- */
(() => {
  const cv = $('#dust'), cx = cv.getContext('2d'), mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let W, H, P = [], raf;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    P = Array.from({ length: innerWidth < 700 ? 28 : 56 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), r: .6 + Math.random() * 1.5, s: .1 + Math.random() * .3, ph: Math.random() * 6.28, g: Math.random() < .55 }));
  };
  const draw = t => {
    cx.clearRect(0, 0, W, H); mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
    for (const p of P) {
      if (!reduced) { p.y -= p.s * (.4 + p.z); p.x += Math.sin(t / 2600 + p.ph) * .15; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; } }
      cx.globalAlpha = Math.max(.06, (.25 + .5 * p.z) * (.6 + .4 * Math.sin(t / 900 + p.ph)));
      cx.fillStyle = p.g ? '#ffd667' : '#fff6e0';
      cx.beginPath(); cx.arc(p.x + mouse.sx * 20 * p.z, p.y + mouse.sy * 12 * p.z, p.r * (.6 + p.z * .8), 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1;
  };
  const loop = t => { draw(t); raf = requestAnimationFrame(loop); };
  size(); draw(0); addEventListener('resize', () => { size(); draw(0); });
  if (reduced) return;
  ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: s => { cancelAnimationFrame(raf); if (s.isActive) raf = requestAnimationFrame(loop); } });
  if (fine) {
    const q = hp.map(({ el, z }) => ({ x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }), z }));
    $('#hero').addEventListener('pointermove', e => {
      mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5;
      q.forEach(o => { o.x(mouse.x * -5 * o.z); o.y(mouse.y * -3 * o.z); });
    });
  }
  gsap.to('.hero-stage', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
})();

/* ---------- revelações ---------- */
if (!reduced) {
  $$('.b-head').forEach(e => e.classList.add('rv'));
  gsap.set('.rv', { opacity: 0, y: 34 });
  ScrollTrigger.batch('.rv', { start: 'top 88%', once: true, onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: .12, ease: 'expo.out', overwrite: true }) });
  $$('.tl-i').forEach(li => {
    gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 82%', once: true } })
      .from($('.yr', li), { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out' }).from($('div', li), { y: 30, opacity: 0, duration: 1, ease: 'expo.out' }, .15);
  });
}

/* =====================================================================
   MINHA MESA (cena 2D com os produtos reais + itens montados)
   ===================================================================== */
const T = { qty: {}, order: [], name: '', done: false, customN: 0 };
const scene = $('#scene'), sItems = $('#scene-items'), sEmpty = $('#scene-empty'), chipN = $('#chip-n b'), chipP2 = $('#chip-price2');
const bagN = $('#bag-n'), clearB = $('#btn-clear'), note = $('#scene-note'), mesaPanel = $('#mesa-panel');
const units = new Map();
const tcount = () => T.order.reduce((s, id) => s + T.qty[id], 0);
const ttotal = () => T.order.reduce((s, id) => s + T.qty[id] * ITEM[id].p, 0);
const PV = { v: 0 };
(() => {
  const b = $('#bokeh'); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  b.innerHTML = Array.from({ length: 16 }, () => { const s = 10 + r() * 28; return `<i style="left:${r() * 100}%;top:${r() * 90}%;width:${s}px;height:${s}px;animation-delay:${(r() * 4).toFixed(2)}s;animation-duration:${(3 + r() * 3).toFixed(1)}s"></i>`; }).join('');
})();
function layout(newKeys = [], delay = 0, instant = false) {
  const W = sItems.clientWidth, H = sItems.clientHeight;
  const list = [...units.entries()].map(([k, u]) => ({ k, u, it: ITEM[u.id] }));
  list.sort((a, b) => b.it.s - a.it.s || T.order.indexOf(a.u.id) - T.order.indexOf(b.u.id));
  const n = list.length; if (!n) return;
  const R = n <= 4 ? 1 : n <= 9 ? 2 : 3, per = Math.ceil(n / R);
  const base = { 1: [.85], 2: [.72, .87], 3: [.62, .74, .88] }[R], sc = { 1: [1], 2: [.9, 1], 3: [.8, .9, 1] }[R];
  const UH = H * { 1: .54, 2: .45, 3: .38 }[R];
  const rows = Array.from({ length: R }, () => []);
  list.forEach((o, i) => rows[Math.min(R - 1, Math.floor(i / per))].push(o));
  rows.forEach((row, ri) => {
    const ord = []; row.forEach((o, i) => i % 2 ? ord.unshift(o) : ord.push(o));
    const gap = Math.max(4, W * .012);
    let dims = ord.map(o => { const h = o.it.s * UH * sc[ri]; return { o, h, w: h * o.it.ar }; });
    let tw = dims.reduce((s, d) => s + d.w, 0) + gap * (dims.length - 1);
    const f = Math.min(1, W * .9 / tw); if (f < 1) { dims.forEach(d => { d.h *= f; d.w *= f; }); tw *= f; }
    let x = (W - tw) / 2;
    dims.forEach(d => {
      const el = d.o.u.el, y = H * base[ri] - d.h, fresh = newKeys.includes(d.o.k);
      el.style.zIndex = ri + 1;
      const to = { x, y, width: d.w, height: d.h };
      if (fresh && !reduced) {
        gsap.set(el, { x, y: y - H * .7, width: d.w, height: d.h, opacity: 0, rotation: (Math.random() - .5) * 30 });
        gsap.to(el, { y, opacity: 1, rotation: 0, duration: .9, delay, ease: 'bounce.out', overwrite: 'auto' });
      } else if (instant || reduced) gsap.set(el, Object.assign({ opacity: 1 }, to));
      else gsap.to(el, Object.assign({ duration: .7, ease: 'power3.out', overwrite: 'auto' }, to));
      x += d.w + gap;
    });
  });
}
function syncUnits(delay = 0) {
  const want = new Set(), fresh = [];
  T.order.forEach(id => { for (let k = 0; k < Math.min(T.qty[id], 4); k++) want.add(id + '#' + k); });
  [...units.keys()].forEach(k => { if (!want.has(k)) { const u = units.get(k); units.delete(k); gsap.to(u.el, { scale: .2, opacity: 0, duration: reduced ? 0 : .35, ease: 'power2.in', onComplete: () => u.el.remove() }); } });
  want.forEach(k => {
    if (units.has(k)) return;
    const id = k.split('#')[0]; const el = document.createElement('div'); el.className = 'u';
    el.innerHTML = `<img src="${imgOf(id)}" alt="${ITEM[id].name}" decoding="async"><i class="sh"></i>`;
    sItems.appendChild(el); units.set(k, { el, id }); fresh.push(k);
  });
  T.order.forEach(id => { const u = units.get(id + '#0'); if (!u) return; let qb = $('.qb', u.el); const q = T.qty[id];
    if (q > 4) { if (!qb) { qb = document.createElement('b'); qb.className = 'qb'; u.el.appendChild(qb); } qb.textContent = '×' + q; } else if (qb) qb.remove(); });
  layout(fresh, delay);
}
function refreshTotals() {
  const c = tcount(), t = ttotal();
  chipN.textContent = c; bagN.textContent = c; sEmpty.classList.toggle('off', c > 0); clearB.disabled = c === 0;
  gsap.to(PV, { v: t, duration: reduced ? 0 : .7, ease: 'power3.out', overwrite: true, onUpdate: () => chipP2.textContent = brl(PV.v) });
  const bag = $('.bag'); bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump');
}
function flyTo(srcEl, id) {
  if (reduced || !srcEl) return 0;
  const r = srcEl.getBoundingClientRect(), s = scene.getBoundingClientRect();
  const f = document.createElement('img'); f.src = imgOf(id); f.className = 'fly';
  f.style.cssText = `left:${r.left + r.width / 2 - 40}px;top:${r.top + r.height / 2 - 40}px`;
  document.body.appendChild(f);
  const vis = s.bottom > 0 && s.top < innerHeight;
  const tx = vis ? s.left + s.width / 2 : $('.bag').getBoundingClientRect().left + 30, ty = vis ? s.top + s.height * .35 : $('.bag').getBoundingClientRect().top + 20;
  gsap.to(f, { x: tx - (r.left + r.width / 2), y: ty - (r.top + r.height / 2), scale: vis ? 1.3 : .2, rotation: 14, duration: .65, ease: 'power2.in', onComplete: () => f.remove() });
  return vis ? .55 : 0;
}
function setQty(id, q, srcEl) {
  q = clamp(q, 0, 9); const prev = T.qty[id] || 0; if (q === prev) return;
  T.done = false; note.hidden = true;
  if (q === 0) { delete T.qty[id]; T.order = T.order.filter(x => x !== id); }
  else { T.qty[id] = q; if (!prev) T.order.push(id); }
  const d = q > prev ? flyTo(srcEl, id) : 0;
  syncUnits(d); refreshTotals(); renderMesa(true); updClassicCard(id);
}
function addCustom(o) {
  const id = 'c' + (++T.customN);
  ITEM[id] = Object.assign({ id, s: 1.0, ar: 1.2, w: '', custom: true }, o);
  setQty(id, 1, o.src); return id;
}
function renderMesa(keep) {
  const rows = T.order.map(id => { const i = ITEM[id], q = T.qty[id];
    return `<li class="sum-r" data-id="${id}"><img src="${imgOf(id)}" alt=""><div><h4>${i.name}</h4><small>${i.w ? i.w + ' · ' : ''}${brl(i.p)} cada</small><div class="stp" role="group" aria-label="Quantidade de ${i.name}"><button type="button" data-a="-" aria-label="Tirar uma unidade">−</button><span>${q}</span><button type="button" data-a="+" aria-label="Pôr mais uma unidade">+</button></div></div><div class="sp">${brl(q * i.p)}</div></li>`; }).join('');
  const t = ttotal();
  mesaPanel.innerHTML = `<p class="b-n">Resumo</p><h3 class="b-h">${T.order.length ? 'Sua mesa de Natal' : 'Sua mesa está vazia'}</h3><p class="b-d">${T.order.length ? tcount() + (tcount() > 1 ? ' produtos' : ' produto') + ' da Bauducco, lado a lado.' : 'Monte um panettone ou escolha um clássico.'}</p>
    ${T.order.length ? `<ul class="sum-l">${rows}</ul><div class="namecard"><label for="in-note">Cartão da mesa <small>(opcional)</small></label><input id="in-note" type="text" maxlength="24" autocomplete="off" placeholder="Para quem é a mesa?" value="${T.name.replace(/"/g, '&quot;')}"></div>
    <div class="sum-tot"><span>Total</span><b>${brl(t)}</b></div><div class="sum-act"><button type="button" class="btn btn-red" id="m-done">Finalizar a mesa</button></div><p class="sum-msg" id="m-msg" role="status"></p>` : `<div class="sum-act"><a class="btn btn-red" href="#montar">Montar um panettone</a></div>`}`;
  if (!keep && !reduced) gsap.from([...mesaPanel.children], { opacity: 0, y: 16, duration: .5, stagger: .05, ease: 'power3.out', clearProps: 'all' });
}
mesaPanel.addEventListener('click', e => {
  const a = e.target.closest('button[data-a]');
  if (a) { const id = a.closest('[data-id]').dataset.id; setQty(id, (T.qty[id] || 0) + (a.dataset.a === '+' ? 1 : -1), a.closest('.sum-r').querySelector('img')); return; }
  if (e.target.closest('#m-done')) finalizeMesa();
  const l = e.target.closest('a[href^="#"]'); if (l) { e.preventDefault(); scrollToEl($(l.getAttribute('href')), -70); }
});
mesaPanel.addEventListener('input', e => { if (e.target.id === 'in-note') { T.name = e.target.value; if (T.done) showNote(); } });
function showNote() { note.hidden = false; note.textContent = T.name.trim() ? `Feliz Natal, ${T.name.trim()}!` : 'Feliz Natal!'; }
function finalizeMesa() {
  T.done = true; showNote();
  const m = $('#m-msg'); if (m) m.textContent = 'Mesa pronta. É só um conceito: nenhum pedido real é feito.';
  if (!reduced) { gsap.fromTo(note, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'back.out(1.8)' });
    gsap.fromTo([...units.values()].map(u => u.el), { yPercent: 0 }, { yPercent: -6, duration: .22, yoyo: true, repeat: 1, stagger: .05, ease: 'power2.out' }); }
}
clearB.addEventListener('click', () => { [...T.order].forEach(id => setQty(id, 0)); });
renderMesa(true);
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => layout([], 0, true), 120); });

/* =====================================================================
   CLÁSSICOS (vitrine com embalagens reais)
   ===================================================================== */
const PRESETS = {
  '1147': { name: 'Panettone Frutas', dough: 'trad', fills: ['frutas', 'passas'], coat: null, top: null },
  '1155': { name: 'Chocottone', dough: 'trad', fills: ['gotas'], coat: null, top: null },
  '1033': { name: 'Chocottone Mousse', dough: 'choco', fills: ['gotas', 'avela'], coat: 'leite', top: null },
  '1153': { name: 'Chocottone Trufa', dough: 'trufa', fills: ['gotas'], coat: 'leite', top: null },
  '1034': { name: 'Chocolate e Avelã', dough: 'trad', fills: ['gotas', 'avela'], coat: 'leite', top: null },
  '1094': { name: 'Chocottone Pistache', dough: 'trad', fills: ['gotas', 'pistache'], coat: 'leite', top: null },
  '997': { name: 'Gotas e Pedaços', dough: 'trad', fills: ['gotas'], coat: 'crocante', top: null }
};
const MIX = Object.assign({}, PRESETS, { '1024': PRESETS['1147'], '1156': PRESETS['1034'], '1093': { dough: 'trad', fills: ['gotas'], coat: 'crocante', top: 'confeitos' }, '1152': { dough: 'trad', fills: ['gotas'], coat: null, top: 'confeitos' }, '1092': PRESETS['1155'], '1089': PRESETS['1147'], '1091': PRESETS['1155'] });
const CLASSICS = ITEMS.filter(i => ['panettone', 'chocottone', 'presentes'].includes(i.line));
(() => {
  const car = $('#car');
  car.innerHTML = CLASSICS.map((i, n) => `
    <article class="card" data-id="${i.id}" aria-label="${i.name}">
      <div class="card-top"><span class="card-n">${String(n + 1).padStart(2, '0')}</span><span class="card-t">${i.tag}</span></div>
      <div class="card-img"><img src="${imgOf(i.id)}" alt="Embalagem ${i.name}${i.w ? ', ' + i.w : ''}" loading="lazy" decoding="async"></div>
      <h3>${i.name}</h3><p>${i.d}</p>
      <div class="card-b"><b>${brl(i.p)}</b><small>${i.w || ''}</small></div>
      <div class="card-act"><button type="button" class="btn btn-red" data-add="${i.id}">Pôr na mesa</button>${MIX[i.id] ? `<button type="button" class="btn btn-line" data-mix="${i.id}">Montar parecido</button>` : ''}</div>
    </article>`).join('');
  car.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'), m = e.target.closest('[data-mix]');
    if (a) setQty(a.dataset.add, (T.qty[a.dataset.add] || 0) + 1, $('img', a.closest('.card')));
    if (m) { const p = MIX[m.dataset.mix]; B.applyPreset(Object.assign({ sku: PRESETS[m.dataset.mix] ? m.dataset.mix : null }, p)); scrollToEl($('#montar'), -70); }
  });
  const step = () => car.querySelector('.card').offsetWidth + 20;
  $('#car-prev').addEventListener('click', () => car.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }));
  $('#car-next').addEventListener('click', () => car.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }));
  let d = null;
  car.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.target.closest('button')) return; d = { x: e.clientX, l: car.scrollLeft }; car.classList.add('drag'); });
  addEventListener('pointermove', e => { if (d) car.scrollLeft = d.l - (e.clientX - d.x); });
  addEventListener('pointerup', () => { d = null; car.classList.remove('drag'); });
})();
function updClassicCard(id) { const c = $(`.card[data-id="${id}"] [data-add]`); if (c) { c.textContent = T.qty[id] ? `Na mesa (${T.qty[id]})` : 'Pôr na mesa'; } }

/* =====================================================================
   MONTADOR 3D
   ===================================================================== */
const OPT = {
  dough: [
    { id: 'trad', name: 'Tradicional', d: 'Massa dourada de fermentação natural.', p: 0 },
    { id: 'choco', name: 'Chocolate', d: 'Massa de cacau, escura e macia.', p: 5 },
    { id: 'trufa', name: 'Trufada', d: 'Cacau com veios de trufa.', p: 8 },
    { id: 'ninho', name: 'Ninho', d: 'Massa clara e cremosa de leite.', p: 6 }
  ],
  fills: [
    { id: 'gotas', name: 'Gotas de chocolate', d: 'Derretem no miolo.', p: 3.5 },
    { id: 'frutas', name: 'Frutas cristalizadas', d: 'Laranja, abacaxi e cereja.', p: 2.5 },
    { id: 'passas', name: 'Uvas-passas', d: 'As clássicas de Natal.', p: 1.5 },
    { id: 'avela', name: 'Creme de avelã', d: 'Fitas cremosas de avelã.', p: 5 },
    { id: 'dulce', name: 'Doce de leite', d: 'Veios macios de caramelo.', p: 4 },
    { id: 'pistache', name: 'Creme de pistache', d: 'Verde, cremoso e doce.', p: 6 }
  ],
  coat: [
    { id: null, name: 'Sem cobertura', d: 'A casca dourada, pura.', p: 0 },
    { id: 'glace', name: 'Glacê', d: 'Açúcar branco e crocante.', p: 2 },
    { id: 'leite', name: 'Chocolate ao leite', d: 'Cobertura lisa e brilhante.', p: 4.5 },
    { id: 'branco', name: 'Chocolate branco', d: 'Doce e bem clarinho.', p: 4.5 },
    { id: 'crocante', name: 'Crocante', d: 'Chocolate com crocantes.', p: 6 }
  ],
  top: [
    { id: null, name: 'Sem toque', d: 'Simples e elegante.', p: 0 },
    { id: 'confeitos', name: 'Confeitos', d: 'Granulado colorido de Natal.', p: 1.5 },
    { id: 'amendoas', name: 'Amêndoas', d: 'Lascas inteiras e douradas.', p: 4 },
    { id: 'acucar', name: 'Açúcar de confeiteiro', d: 'Uma nevada leve.', p: 1 },
    { id: 'ouro', name: 'Fio de ouro', d: 'Fios e lascas douradas.', p: 5 }
  ],
  pack: [
    { id: false, name: 'Só o papel-forma', d: 'Como sai do forno.', p: 0 },
    { id: true, name: 'Caixa Bauducco', d: 'Com a arte real da embalagem.', p: 6 }
  ]
};
const BASE = 18.19;
const STEPS = [
  { k: 'dough', t: 'Massa', h: 'Comece pela massa', d: 'É ela que dá o tom do panettone.', multi: false },
  { k: 'fills', t: 'Recheio', h: 'O que vai por dentro', d: 'Escolha quantos quiser. Veja o miolo ao vivo.', multi: true },
  { k: 'coat', t: 'Cobertura', h: 'Agora, a cobertura', d: 'Ela veste o topo do panettone.', multi: false },
  { k: 'top', t: 'Toque', h: 'Um toque final', d: 'O detalhe que faz o seu ser só seu.', multi: false },
  { k: 'pack', t: 'Caixa', h: 'Para presentear', d: 'Coloque na caixa com a arte da Bauducco e escreva um nome no cartão.', multi: false }
];
const B = (() => {
  const cfg = { dough: 'trad', fills: ['frutas', 'passas'], coat: null, top: null, pack: false };
  let step = 1, summary = false, name = '', sku = '1147', cutUser = null, api = null, busy = false, lidClosed = false;
  const body = $('#b-body'), stepsEl = $('#b-steps'), nav = $('#b-nav'), nextB = $('#b-next'), backB = $('#b-back');
  const chipP = $('#chip-price'), chipT = $('#chip-t'), btnCut = $('#btn-cut'), btnBox = $('#btn-box'), loadEl = $('#s3-load'), hint = $('#s3-hint');
  const pv = { v: 0 };
  const price = () => BASE + OPT.dough.find(o => o.id === cfg.dough).p + cfg.fills.reduce((s, f) => s + OPT.fills.find(o => o.id === f).p, 0) + OPT.coat.find(o => o.id === cfg.coat).p + OPT.top.find(o => o.id === cfg.top).p + (cfg.pack ? OPT.pack[1].p : 0);
  const title = () => { const d = OPT.dough.find(o => o.id === cfg.dough).name; const f = cfg.fills.length ? cfg.fills.map(x => OPT.fills.find(o => o.id === x).name.toLowerCase()) : []; return `${d}${f.length ? ' com ' + f.slice(0, 2).join(' e ') : ''}`; };
  const artSku = () => { if (sku && PRESETS[sku] && same(PRESETS[sku])) return sku; const f = cfg.fills; if (f.includes('frutas') || f.includes('passas')) return '1147'; if (f.includes('pistache')) return '1094'; if (f.includes('avela')) return '1034'; return '1155'; };
  const same = p => p.dough === cfg.dough && p.coat === cfg.coat && p.top === cfg.top && p.fills.length === cfg.fills.length && p.fills.every(x => cfg.fills.includes(x));
  const updUI = () => { gsap.to(pv, { v: price(), duration: reduced ? 0 : .6, ease: 'power3.out', overwrite: true, onUpdate: () => chipP.textContent = brl(pv.v) }); chipT.textContent = title(); $$('.preset', $('#presets')).forEach(b => b.classList.toggle('cur', !!PRESETS[b.dataset.sku] && same(PRESETS[b.dataset.sku]))); };

  /* ícones das opções */
  const SPRX = 'tex/sprites.png';
  const spr = (row, idx, z = 1) => `<span class="sw sw-spr" style="background-image:url(${SPRX});background-size:${72 * 12 * .78}px ${72 * 4 * .78}px;background-position:-${idx * 56}px -${row * 56}px"></span>`;
  const dots = (cols, n = 10, seed = 3) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return `<svg viewBox="0 0 56 56" class="sw">${'<circle cx="28" cy="28" r="27" fill="#fff6e0"/>'}${Array.from({ length: n }, (_, i) => { const a = r() * 6.28, d = Math.sqrt(r()) * 20; return `<rect x="${28 + Math.cos(a) * d - 5}" y="${28 + Math.sin(a) * d - 1.8}" width="10" height="3.6" rx="1.8" fill="${cols[i % cols.length]}" transform="rotate(${r() * 180} ${28 + Math.cos(a) * d} ${28 + Math.sin(a) * d})"/>`; }).join('')}</svg>`; };
  const swatch = (k, id) => {
    if (k === 'dough') { const t = OPT.dough.find(o => o.id === id); const bl = { trad: '#ffffff', choco: '#8a5a45', trufa: '#6d4234', ninho: '#fff3d6' }[id]; return `<span class="sw sw-dough" style="background-color:${bl}"></span>`; }
    if (k === 'fills') return { gotas: spr(0, 3), frutas: spr(2, 0), passas: spr(1, 2), avela: '<span class="sw sw-cream" style="--c:#3b2012;--h:#9a6a45"></span>', dulce: '<span class="sw sw-cream" style="--c:#b36d22;--h:#f0b562"></span>', pistache: '<span class="sw sw-cream" style="--c:#8dad4a;--h:#d3e69a"></span>' }[id];
    if (k === 'coat') return { null: '<span class="sw sw-crust"></span>', glace: '<span class="sw sw-coat" style="--c:#f8f3ea;--g:.1"></span>', leite: '<span class="sw sw-coat" style="--c:#5d2f19;--g:.5"></span>', branco: '<span class="sw sw-coat" style="--c:#f0e1bb;--g:.35"></span>', crocante: '<span class="sw sw-coat crisp" style="--c:#5d2f19;--g:.4"></span>' }[id];
    if (k === 'top') return { null: '<span class="sw sw-none"></span>', confeitos: dots(['#e3202e', '#ffc72c', '#2f9e4f', '#2d6fd1', '#f08ab5'], 16), amendoas: '<svg viewBox="0 0 56 56" class="sw"><circle cx="28" cy="28" r="27" fill="#fff6e0"/><g fill="#d8b07a" stroke="#a37a43" stroke-width="1"><ellipse cx="20" cy="22" rx="9" ry="5" transform="rotate(-25 20 22)"/><ellipse cx="36" cy="26" rx="9" ry="5" transform="rotate(20 36 26)"/><ellipse cx="26" cy="38" rx="9" ry="5" transform="rotate(8 26 38)"/></g></svg>', acucar: '<svg viewBox="0 0 56 56" class="sw"><circle cx="28" cy="28" r="27" fill="#e9dcc3"/>' + Array.from({ length: 34 }, (_, i) => `<circle cx="${10 + (i * 37) % 36}" cy="${10 + (i * 53) % 36}" r="${1 + (i % 3) * .6}" fill="#fff"/>`).join('') + '</svg>', ouro: '<svg viewBox="0 0 56 56" class="sw"><circle cx="28" cy="28" r="27" fill="#5d2f19"/><path d="M10 20c8-10 14 10 22 0s10 8 14-2M10 34c8-10 14 10 22 0s10 8 14-2" fill="none" stroke="#f0c040" stroke-width="3" stroke-linecap="round"/></svg>' }[id];
    if (k === 'pack') return id ? `<span class="sw sw-box" style="background-image:url(tex/box/${artSku()}.jpg)"></span>` : '<span class="sw sw-paper"></span>';
  };
  const priceTag = (k, o) => o.p === 0 ? 'incluso' : '+ ' + brl(o.p);

  const renderSteps = () => {
    stepsEl.innerHTML = STEPS.map((s, i) => { const n = i + 1, st = summary || n < step ? 'done' : n === step ? 'cur' : '';
      return `<li class="${st}"><button type="button" data-s="${n}"${n === step && !summary ? ' aria-current="step"' : ''}><i>${st === 'done' ? '✓' : n}</i><span>${s.t}</span></button></li>`; }).join('') + `<li class="bar" aria-hidden="true"><i style="transform:scaleX(${summary ? 1 : (step - 1) / 4})"></i></li>`;
  };
  const isOn = (k, id) => k === 'fills' ? cfg.fills.includes(id) : cfg[k] === id;
  const optHTML = S => OPT[S.k].map(o => `<label class="opt"><input class="sr" type="${S.multi ? 'checkbox' : 'radio'}" name="o-${S.k}" value="${o.id}"${isOn(S.k, o.id) ? ' checked' : ''}><span class="opt-in">${swatch(S.k, o.id)}<span class="opt-t"><b>${o.name}</b><small>${o.d}</small></span><em>${priceTag(S.k, o)}</em><i class="ck" aria-hidden="true">✓</i></span></label>`).join('');
  const nameBlock = () => `<div class="namecard"><label for="in-name">Cartãozinho com nome <small>(opcional)</small></label><input id="in-name" type="text" maxlength="18" autocomplete="off" placeholder="Para quem é o presente?" value="${name.replace(/"/g, '&quot;')}"></div>`;
  const stag = els => { if (!reduced) gsap.from(els, { opacity: 0, y: 18, duration: .5, stagger: .04, ease: 'power3.out', clearProps: 'all' }); };
  const renderBody = () => {
    if (summary) return renderSummary();
    const S = STEPS[step - 1];
    body.innerHTML = `<p class="b-n">Passo ${step} de 5</p><h3 class="b-h">${S.h}</h3><p class="b-d">${S.d}</p><div class="opts opts-${S.k}">${optHTML(S)}</div>${S.k === 'pack' && cfg.pack ? nameBlock() : ''}`;
    nextB.textContent = step === 5 ? 'Ver resumo' : 'Seguir'; backB.hidden = step === 1; nav.hidden = false; stag($$('.opt', body));
  };
  const renderSummary = () => {
    const rows = [['Massa', OPT.dough.find(o => o.id === cfg.dough).name, cfg.dough === 'trad' ? brl(BASE) : '+ ' + brl(OPT.dough.find(o => o.id === cfg.dough).p)]]
      .concat([['Recheio', cfg.fills.length ? cfg.fills.map(x => OPT.fills.find(o => o.id === x).name).join(', ') : 'Nenhum', cfg.fills.length ? '+ ' + brl(cfg.fills.reduce((s, f) => s + OPT.fills.find(o => o.id === f).p, 0)) : 'incluso']])
      .concat([['Cobertura', OPT.coat.find(o => o.id === cfg.coat).name, priceTag('', OPT.coat.find(o => o.id === cfg.coat))], ['Toque', OPT.top.find(o => o.id === cfg.top).name, priceTag('', OPT.top.find(o => o.id === cfg.top))], ['Caixa', cfg.pack ? 'Caixa Bauducco' : 'Só o papel-forma', cfg.pack ? '+ ' + brl(OPT.pack[1].p) : 'incluso']]);
    body.innerHTML = `<p class="b-n">Pronto</p><h3 class="b-h">Seu panettone está pronto!</h3><p class="b-d">${title()}.</p>
      <ul class="sum-k">${rows.map(r => `<li><span>${r[0]}</span><b>${r[1]}</b><em>${r[2]}</em></li>`).join('')}</ul>${cfg.pack ? nameBlock() : ''}
      <div class="sum-tot"><span>Total</span><b>${brl(price())}</b></div>
      <div class="sum-act"><button type="button" class="btn btn-red" id="s-add">Adicionar à minha mesa</button><button type="button" class="btn btn-line" id="s-again">Montar outro</button></div><p class="sum-msg" id="s-msg" role="status"></p>`;
    nav.hidden = true; stag([...body.children]);
  };
  const render = () => { renderSteps(); renderBody(); updUI(); };

  /* 3D */
  const applyView = () => {
    if (!api) return;
    const wantCut = cutUser !== null ? cutUser : (step === 2 && !summary);
    if (wantCut !== api.cutOn) api.setCut(wantCut); btnCut.setAttribute('aria-pressed', wantCut); $('span', btnCut).textContent = wantCut ? 'Fechar o corte' : 'Cortar';
    const boxed = cfg.pack && (step === 5 || summary);
    btnBox.hidden = !boxed;
    if (boxed) { api.setArt(artSku()).then(() => { api.setBox(true, artSku(), true); }); }
    else if (api.cfg.pack) api.setBox(false, null, true);
    api.frame && api.frame(boxed);
  };
  const sync3d = (what, anim = true) => {
    if (!api) return;
    if (what === 'all') { api.setDough(cfg.dough, false); api.setFills(cfg.fills, false); api.setCoat(cfg.coat, false); api.setTop(cfg.top, false); return; }
    if (what === 'dough') api.setDough(cfg.dough, anim);
    if (what === 'fills') api.setFills(cfg.fills, anim);
    if (what === 'coat') api.setCoat(cfg.coat, anim);
    if (what === 'top') api.setTop(cfg.top, anim);
  };
  const choose = (k, val, on) => {
    if (k === 'fills') { const set = new Set(cfg.fills); on ? set.add(val) : set.delete(val); cfg.fills = [...set]; }
    else cfg[k] = val;
    updUI(); sync3d(k);
    if (k === 'pack') applyView();
    if (k === 'pack') { renderBody(); }
  };
  body.addEventListener('change', e => {
    const t = e.target; if (!t.name || !t.name.startsWith('o-')) return; const k = t.name.slice(2);
    let v = t.value; if (k === 'coat' || k === 'top') v = v === 'null' ? null : v; if (k === 'pack') v = v === 'true';
    choose(k, v, t.checked);
  });
  body.addEventListener('input', e => { if (e.target.id === 'in-name') { name = e.target.value; api && api.setName(name); } });
  stepsEl.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b && !busy) go(+b.dataset.s); });
  nextB.addEventListener('click', () => { if (busy) return; step === 5 ? showSummary() : go(step + 1); });
  backB.addEventListener('click', () => { if (!busy) go(step - 1); });
  btnCut.addEventListener('click', () => { if (!api) return; cutUser = !api.cutOn; applyView(); });
  btnBox.addEventListener('click', () => { if (!api) return; lidClosed = !lidClosed; api.setLid(lidClosed); $('span', btnBox).textContent = lidClosed ? 'Abrir a caixa' : 'Fechar a caixa'; });
  const go = n => { step = clamp(n, 1, 5); summary = false; cutUser = null; lidClosed = false; $('span', btnBox).textContent = 'Fechar a caixa'; render(); applyView(); };
  const showSummary = () => { summary = true; cutUser = null; render(); applyView(); setTimeout(() => { if (api && cfg.pack) { lidClosed = true; api.setLid(true); $('span', btnBox).textContent = 'Abrir a caixa'; } }, 900); };
  body.addEventListener('click', async e => {
    if (e.target.closest('#s-again')) { applyPreset(Object.assign({ sku: '1147' }, PRESETS['1147'])); go(1); return; }
    const add = e.target.closest('#s-add'); if (!add) return;
    let snap = 'img/1147.webp';
    if (api) { api.setLid(true, false); api.frame && 0; snap = api.snapshot(360, 300); }
    const nm = name.trim();
    addCustom({ name: 'Meu panettone' + (nm ? ' (' + nm + ')' : ''), w: '', p: price(), img: snap, src: null });
    const msg = $('#s-msg'); if (msg) msg.textContent = 'Adicionado à sua mesa.';
    add.textContent = 'Adicionar mais um';
    const bag = $('.bag'); if (!reduced) { const r = $('#stage3d').getBoundingClientRect(), b = bag.getBoundingClientRect(); const im = document.createElement('img'); im.src = snap; im.className = 'fly'; im.style.cssText = `width:120px;left:${r.left + r.width / 2 - 60}px;top:${r.top + r.height / 2 - 50}px`; document.body.appendChild(im); gsap.to(im, { x: b.left + b.width / 2 - (r.left + r.width / 2), y: b.top + b.height / 2 - (r.top + r.height / 2), scale: .2, rotation: 20, duration: .95, ease: 'power3.in', onComplete: () => im.remove() }); }
  });

  /* presets */
  const presetsEl = $('#presets');
  presetsEl.innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="preset" data-sku="${k}" aria-label="Usar o ${p.name}"><img src="tex/box/${k}.jpg" alt="" width="46" height="46" loading="lazy"><span>${p.name}</span></button>`).join('');
  const applyPreset = p => {
    Object.assign(cfg, { dough: p.dough, fills: [...p.fills], coat: p.coat, top: p.top }); sku = p.sku || null; cutUser = null;
    updUI(); sync3d('all'); api && (api.playSurface(), api.playTop());
    renderSteps(); renderBody(); applyView();
  };
  presetsEl.addEventListener('click', e => { const b = e.target.closest('.preset'); if (!b || busy) return; applyPreset(Object.assign({ sku: b.dataset.sku }, PRESETS[b.dataset.sku])); if (cfg.pack) { /* mantém */ } });

  /* surpreenda-me */
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const surprise = async () => {
    if (busy) return; busy = true;
    scrollToEl($('#montar'), -70); await wait(500);
    const pickF = () => { const all = OPT.fills.map(o => o.id).sort(() => Math.random() - .5); return all.slice(0, 1 + Math.floor(Math.random() * 3)); };
    const next = { dough: rnd(OPT.dough).id, fills: pickF(), coat: rnd(OPT.coat).id, top: rnd(OPT.top).id, pack: true };
    sku = null; cutUser = null; summary = false;
    cfg.pack = false; if (api) { api.setLid(false, false); }
    step = 1; render(); applyView(); await wait(600);
    cfg.dough = next.dough; sync3d('dough'); updUI(); renderBody(); await wait(1000);
    step = 2; render(); applyView(); await wait(800); cfg.fills = next.fills; sync3d('fills'); updUI(); renderBody(); await wait(1500);
    step = 3; render(); applyView(); await wait(800); cfg.coat = next.coat; sync3d('coat'); updUI(); renderBody(); await wait(1300);
    step = 4; render(); applyView(); await wait(800); cfg.top = next.top; sync3d('top'); updUI(); renderBody(); await wait(1500);
    step = 5; cfg.pack = true; render(); applyView(); await wait(1700);
    busy = false; showSummary();
  };
  $('#btn-surprise').addEventListener('click', surprise);
  $('#hero-surprise').addEventListener('click', surprise);

  /* inicialização lazy do 3D */
  async function init() {
    try {
      const canvas = document.createElement('canvas'); if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) throw new Error('sem WebGL');
      const mod = await import('./scene3d.js');
      api = await mod.createScene($('#s3-canvas'), { noAA: !!window.__noaa, preserve: !!window.__preserve });
      applyPresetInitial(); loadEl.classList.add('off'); hint.classList.add('on'); setTimeout(() => hint.classList.remove('on'), 4200);
      window.__bz.api = api; B.api = api;
      applyView();
    } catch (err) {
      console.warn('3D indisponível', err); loadEl.classList.add('off'); $('#s3-fb').hidden = false; $('.s3-canvas').hidden = true; $('#s3-hint').hidden = true; btnCut.hidden = true;
    }
  }
  const applyPresetInitial = () => { api.setDough(cfg.dough, false); api.setFills(cfg.fills, false); api.setCoat(cfg.coat, false); api.setTop(cfg.top, false); api.setName(name); };
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); init(); } }, { rootMargin: '800px' });
  io.observe($('#montar'));
  if (location.hash === '#montar' || window.__eager) { io.disconnect(); init(); }
  render();
  return { applyPreset, cfg, go, showSummary, surprise, price, get api() { return api; }, set api(v) { api = v; }, get step() { return step; }, get summary() { return summary; } };
})();
window.__bz = Object.assign(window.__bz || {}, { B, T, setQty });

/* ---------- cursor ---------- */
if (fine && !reduced) {
  const cur = document.createElement('div'); cur.id = 'cur'; document.body.appendChild(cur);
  const qx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); cur.classList.add('on'); cur.classList.toggle('h', !!e.target.closest('a,button,.opt,input')); });
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  $$('.btn,.bag,.tbtn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .14, y: (e.clientY - r.top - r.height / 2) * .2, duration: .4, ease: 'power3' }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.5)' }));
  });
}

/* ---------- créditos ---------- */
(() => {
  const m = $('#modal'), card = $('.mod-card', m), btn = $('#cred-b'); let last;
  const open = () => { last = document.activeElement; m.hidden = false; lenis && lenis.stop(); document.body.style.overflow = 'hidden';
    gsap.fromTo(card, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: reduced ? 0 : .5, ease: 'power3.out' }); card.focus(); };
  const close = () => { m.hidden = true; lenis && lenis.start(); document.body.style.overflow = ''; last && last.focus(); };
  btn.addEventListener('click', open);
  m.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  addEventListener('keydown', e => {
    if (m.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { const f = $$('a,button', m).filter(x => x.offsetParent); const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === card)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
})();

addEventListener('load', () => ScrollTrigger.refresh());
})();
