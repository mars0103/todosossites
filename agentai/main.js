import { createScene } from './js/jelly.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth <= 900;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------ 3D */
let app = null;
try {
  app = createScene($('#gl'), { mobile: mobile(), reduce });
} catch (e) {
  console.warn('WebGL indisponível, usando fallback', e);
  document.documentElement.classList.add('no-gl');
}

/* --------------------------------------------------- smooth scroll */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
lenis && lenis.stop();
document.body.style.overflow = 'hidden';

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const t = $(id); if (!t) return;
  e.preventDefault();
  document.body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); lenis && lenis.start();
  const y = id === '#anatomy' ? t.getBoundingClientRect().top + scrollY : t.getBoundingClientRect().top + scrollY;
  lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo(0, y);
}));

/* ------------------------------------------------------- menu */
const menuBtn = $('#menuBtn');
menuBtn.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', open); $('#menu').setAttribute('aria-hidden', !open);
  $('span', menuBtn).textContent = open ? 'Fechar' : 'Menu';
  lenis && (open ? lenis.stop() : lenis.start());
});

/* ----------------------------------------------------- cursor */
if (fine) {
  document.documentElement.classList.add('cur-on');
  const cur = $('#cur'), dot = $('.c-dot'), ring = $('.c-ring'), lab = $('.c-ring b');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    const t = e.target.closest ? e.target : null;
    cur.classList.toggle('hov', !!(t && t.closest('a,button,[data-cursor],.tags li,.ex-lab')));
    const inEx = !!(t && t.closest('#anatomy') && !t.closest('a,button,.ex-lab,.ex-card'));
    cur.classList.toggle('drag', inEx); lab.textContent = inEx ? 'Arraste' : '';
  }, { passive: true });
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));
  // magnetic
  $$('.magnetic').forEach((el) => {
    const inner = $('span', el);
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      gsap.to(el, { x: x * 0.28, y: y * 0.4, duration: 0.4, ease: 'power3.out' });
      inner && gsap.to(inner, { x: x * 0.12, y: y * 0.16, duration: 0.4, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.4)' });
      inner && gsap.to(inner, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.4)' });
    });
  });
}

/* ------------------------------------------------ split manual */
function splitWords(el) {
  const frag = document.createDocumentFragment();
  const walk = (node, out) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((tk) => {
          if (!tk) return;
          if (/^\s+$/.test(tk)) { out.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'wm'; const i = document.createElement('span'); i.textContent = tk; w.appendChild(i); out.appendChild(w);
        });
      } else if (n.nodeType === 1) {
        const c = n.cloneNode(false); walk(n, c); out.appendChild(c);
      }
    });
  };
  walk(el, frag); el.textContent = ''; el.appendChild(frag);
  return $$('.wm > span', el);
}
function revealLines(el) {
  const words = splitWords(el);
  const tops = [...new Set(words.map((w) => w.parentElement.offsetTop))].sort((a, b) => a - b);
  words.forEach((w) => { w._l = tops.indexOf(w.parentElement.offsetTop); });
  if (reduce) return;
  gsap.set(words, { yPercent: 115 });
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => {
    gsap.to(words, { yPercent: 0, duration: 1.1, ease: 'expo.out', delay: (i) => 0, stagger: { each: 0.025, from: 'start' } });
  } });
}

/* --------------------------------------------------- contadores */
function countUp(el, delay = 0) {
  const to = +el.dataset.count, suf = el.dataset.suf || '';
  if (reduce) { el.textContent = to + suf; return; }
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: 2, delay, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
}

/* ------------------------------------------------- partes (3D) */
const PARTS = {
  bell: { k: 'Camada 01 · Sino', t: 'Orquestrador', sub: 'Sino', d: 'O pulso rítmico do sistema. Planeja, roteia e delega cada tarefa ao modelo, ferramenta ou pessoa certa.', m: [['99,9%', 'precisão de roteamento'], ['<400ms', 'latência de decisão']] },
  rim: { k: 'Camada 02 · Anel nervoso', t: 'Guardrails', sub: 'Anel nervoso', d: 'Políticas, evals e revisões humanas que mantêm cada ação segura, auditável e alinhada à marca.', m: [['0', 'incidentes críticos'], ['100%', 'cobertura de auditoria']] },
  gon: { k: 'Camada 03 · Gônadas', t: 'Memória', sub: 'Gônadas', d: 'Contexto de curto e longo prazo: vector stores, logs episódicos e conhecimento do cliente que o agente pode lembrar.', m: [['10M+', 'vetores indexados'], ['92%', 'recall @5']] },
  arms: { k: 'Camada 04 · Braços orais', t: 'Ferramentas', sub: 'Braços orais', d: 'Funções tipadas que o agente pode chamar: busca, código, CRM, pagamentos. Todas isoladas e observáveis.', m: [['120+', 'conectores de ferramentas'], ['3,2x', 'tarefas concluídas mais rápido']] },
  tent: { k: 'Camada 05 · Tentáculos', t: 'Integrações', sub: 'Tentáculos', d: 'Um longo alcance na sua stack: Slack, Notion, Salesforce, ERPs e data warehouses, conectados em dias, não meses.', m: [['400+', 'integrações entregues'], ['2 sem.', 'prazo médio de rollout']] }
};
const ORDER = ['bell', 'rim', 'gon', 'arms', 'tent'];

/* ===================================================== EXPLODED UI */
const exEl = $('#anatomy');
const svg = $('#exSvg'), labBox = $('#exLabels'), card = $('#exCard');
const labs = {};
ORDER.forEach((k, i) => {
  const b = document.createElement('button');
  b.className = 'ex-lab'; b.dataset.k = k; b.type = 'button';
  b.innerHTML = `<small>0${i + 1}</small><b>${PARTS[k].t}</b><span>${PARTS[k].sub}</span>`;
  labBox.appendChild(b);
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'g'); g.style.opacity = 0;
  g.innerHTML = '<line/><circle r="3.5"/>'; svg.appendChild(g);
  labs[k] = { b, g, line: g.firstChild, dot: g.lastChild, labHover: false };
  b.addEventListener('pointerenter', () => { labs[k].labHover = true; refreshHover(); });
  b.addEventListener('pointerleave', () => { labs[k].labHover = false; refreshHover(); });
  b.addEventListener('click', (e) => { e.stopPropagation(); select(app && app.state.sel === k ? null : k); });
});

let rayHover = null;
function refreshHover() {
  if (!app) return;
  const lh = ORDER.find((k) => labs[k].labHover);
  const h = lh || rayHover;
  app.state.hover = (app.state.ex > 0.15) ? h : null;
  syncCard();
}
function select(k) {
  if (!app) return;
  app.state.sel = k;
  syncCard();
}
function syncCard() {
  const k = app.state.sel || app.state.hover;
  ORDER.forEach((kk) => { labs[kk].b.classList.toggle('on', kk === k); labs[kk].g.classList.toggle('on', kk === k); });
  if (!k) { card.classList.remove('show', 'pinned'); return; }
  const p = PARTS[k];
  $('#cK').textContent = p.k; $('#cT').textContent = p.t; $('#cD').textContent = p.d;
  $('#cM1').textContent = p.m[0][0]; $('#cL1').textContent = p.m[0][1]; $('#cM2').textContent = p.m[1][0]; $('#cL2').textContent = p.m[1][1];
  card.classList.add('show'); card.classList.toggle('pinned', app.state.sel === k);
}
$('#exX').addEventListener('click', () => select(null));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && app) select(null); });

let manual = false, manualBase = 0, exST = null;
$('#exToggle').addEventListener('click', () => {
  if (!app) return;
  manual = true; manualBase = exST ? exST.progress : 0;
  const target = app.state.ex > 0.5 ? 0 : 1;
  if (target === 0) select(null);
  gsap.to(app.state, { ex: target, duration: 1.8, ease: 'power3.inOut', overwrite: true });
});

if (app) {
  const st = app.state;
  let dragX = 0, dragMoved = 0, lastT = 0, pid = null;
  exEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,.ex-card,a')) return;
    st.dragging = true; dragX = e.clientX; dragMoved = 0; lastT = performance.now(); pid = e.pointerId; st.yawV = 0;
  });
  addEventListener('pointermove', (e) => {
    st.mx = (e.clientX / innerWidth) * 2 - 1; st.my = -((e.clientY / innerHeight) * 2 - 1);
    if (st.dragging && e.pointerId === pid) {
      const dx = e.clientX - dragX; dragX = e.clientX; dragMoved += Math.abs(dx);
      const now = performance.now(), dt = Math.max(1, now - lastT) / 1000; lastT = now;
      st.yaw += dx * 0.009; st.yawV = (dx * 0.009) / dt * 0.6;
    } else if (fine && !st.dragging && e.target.closest && e.target.closest('#anatomy') && st.ex > 0.15 && !e.target.closest('.ex-lab,.ex-card,button')) {
      const h = app.pick(e.clientX, e.clientY);
      if (h !== rayHover) { rayHover = h; refreshHover(); }
    } else if (rayHover && !(e.target.closest && e.target.closest('#anatomy'))) { rayHover = null; refreshHover(); }
  }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (!st.dragging) return;
    st.dragging = false;
    if (dragMoved < 6 && st.ex > 0.15) { const h = app.pick(e.clientX, e.clientY); select(h && h === st.sel ? null : h); }
    if (Math.abs(st.yawV) > 3) st.yawV = Math.sign(st.yawV) * 3;
  });
  addEventListener('pointercancel', () => { st.dragging = false; });
  $('#exToggle');
}

/* labels projetados a cada frame */
const tmp = {};
let lastBtn = '', lastPct = -1;
function updateLabels() {
  if (!app) return;
  const r = exEl.getBoundingClientRect();
  if (r.bottom < -50 || r.top > innerHeight + 50) return;
  const st = app.state, vis = clamp((st.ex - 0.28) / 0.3, 0, 1);
  const mob = mobile(), gap = mob ? 30 : 68, W = innerWidth;
  const items = ORDER.map((k) => { app.project(k, tmp); return { k, x: tmp.x, y: tmp.y - r.top }; }).sort((a, b) => a.y - b.y);
  items.forEach((it, i) => { if (it.ly === undefined) it.ly = it.y; if (i > 0) it.ly = Math.max(it.ly, items[i - 1].ly + gap); });
  // mantém dentro da tela
  const maxY = r.height - (mob ? 150 : 130), minY = mob ? 150 : 112;
  let shift = 0; const over = items[items.length - 1].ly - maxY; if (over > 0) shift = over;
  items.forEach((it) => { it.ly = clamp(it.ly - shift, minY, maxY); });
  for (let i = 1; i < items.length; i++) items[i].ly = Math.max(items[i].ly, items[i - 1].ly + gap);
  items.forEach((it) => {
    const L = labs[it.k], w = mob ? 96 : 190, h = mob ? 26 : 56;
    const lx = clamp(it.x + 12, 8, W - w - 8);
    const padPx = mob ? 0 : Math.max(18, Math.min(56, W * 0.034));
    const LX = mob ? lx : W - padPx - w;
    L.b.style.transform = `translate(${LX}px,${it.ly - h / 2}px)`;
    L.b.style.opacity = vis; L.b.style.pointerEvents = vis > 0.5 ? 'auto' : 'none';
    L.g.style.opacity = mob ? 0 : vis;
    L.line.setAttribute('x1', it.x); L.line.setAttribute('y1', it.y); L.line.setAttribute('x2', LX); L.line.setAttribute('y2', it.ly);
    L.dot.setAttribute('cx', it.x); L.dot.setAttribute('cy', it.y);
  });
  const lab = st.ex > 0.5 ? 'Montar' : 'Desmontar';
  if (lab !== lastBtn) { $('#exToggle span').textContent = lab; lastBtn = lab; }
  const pct = Math.round(st.ex * 100);
  if (pct !== lastPct) { $('#exBar').style.transform = `scaleX(${st.ex})`; $('#exPct').textContent = pct + '%'; lastPct = pct; }
}

/* --------------------------------------------------- ticker 3D */
if (app) {
  const clock = performance.now();
  let prev = 0;
  gsap.ticker.add((t) => {
    const dt = t - prev; prev = t;
    app.frame(dt, t);
    updateLabels();
  });
  addEventListener('resize', () => app.resize());
}

/* ============================================================= INIT */
function setupScroll() {
  const mob = mobile();
  /* câmera/jelly por seção */
  if (app) {
    const V = app.view.t;
    const H = mob ? { x: 0.34, y: 0.3, s: 1.3, rz: -0.2, bright: 0.55 } : { x: 0.24, y: 0.16, s: 1.0, rz: -0.24, bright: 0.85 };
    const S = mob ? { x: -0.15, y: 0.1, s: 1.0, rz: 0.1, bright: 0.38 } : { x: -0.5, y: 0.02, s: 1.0, rz: 0.12, bright: 0.55 };
    const E = mob ? { x: 0, y: 0.1, s: 0.8, rz: 0, bright: 1 } : { x: 0, y: 0.33, s: 0.44, rz: 0, bright: 1 };
    /* pin da seção desmontável */
    exST = ScrollTrigger.create({
      trigger: '#anatomy', start: 'top top', end: () => '+=' + Math.round(innerHeight * (mob ? 2.2 : 2.8)), pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate: (self) => {
        const v = clamp(self.progress / 0.78, 0, 1);
        if (manual) { if (Math.abs(self.progress - manualBase) > 0.004) { manual = false; gsap.killTweensOf(app.state, 'ex'); app.state.ex = v; } return; }
        app.state.ex = v;
      },
      onLeaveBack: () => { if (!manual) app.state.ex = 0; }
    });
    Object.assign(V, H);
    const pr = { a: 0, b: 0 };
    const lerp = (x, y, t) => x + (y - x) * t;
    const apply = () => { for (const k in H) V[k] = lerp(lerp(H[k], S[k], pr.a), E[k], pr.b); };
    ScrollTrigger.create({ trigger: '#about', start: 'top bottom', end: 'top 25%', onUpdate: (self) => { pr.a = self.progress; apply(); }, onRefresh: (self) => { pr.a = self.progress; apply(); } });
    ScrollTrigger.create({ trigger: '#anatomy', start: 'top bottom', end: 'top top', onUpdate: (self) => { pr.b = self.progress; apply(); }, onRefresh: (self) => { pr.b = self.progress; apply(); } });
    gsap.fromTo('#gl', { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#works', start: 'top 88%', end: 'top 30%', scrub: true, onUpdate: (s) => { app.state.active = s.progress < 0.985; } } });
    gsap.fromTo('.vignette', { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#works', start: 'top 88%', end: 'top 30%', scrub: true } });

  }

  /* statement: revelação palavra a palavra */
  const stmt = $('#stmt');
  if (!stmt.dataset.done) {
    stmt.dataset.done = 1;
    const words = [];
    const walk = (node, out, k) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((tk) => { if (!tk) return; if (/^\s+$/.test(tk)) out.appendChild(document.createTextNode(' ')); else { const s = document.createElement('span'); s.className = 'sw' + (k ? ' k' : ''); s.textContent = tk; out.appendChild(s); words.push(s); } });
        else if (n.nodeType === 1) walk(n, out, n.classList.contains('k'));
      });
    };
    const f = document.createDocumentFragment(); walk(stmt, f, false); stmt.textContent = ''; stmt.appendChild(f);
    if (reduce) words.forEach((w) => (w.style.opacity = 1));
    else gsap.to(words, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: stmt, start: 'top 78%', end: 'bottom 55%', scrub: 0.4 } });
  }

  /* títulos por linha */
  $$('[data-split]').forEach((el) => { if (!el.dataset.done) { el.dataset.done = 1; revealLines(el); } });

  /* reveals */
  if (!reduce) {
    ScrollTrigger.batch('[data-rv]', { start: 'top 88%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12 }) });
    gsap.set('[data-rv]', { opacity: 0 });
    gsap.fromTo('#procLine', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: true } });
    $$('.svc').forEach((c, i, all) => { if (i < all.length - 1) gsap.to(c, { scale: 0.93, opacity: 0.55, ease: 'none', transformOrigin: 'center top', scrollTrigger: { trigger: all[i + 1], start: 'top 80%', end: 'top 20%', scrub: true } }); });
    $$('.plan').forEach((p) => { /* leve parallax */ });
    gsap.from('.cta .h-cta, .cta .lead, .cta .btns', { y: 40, opacity: 0, stagger: 0.12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 60%', once: true } });
    gsap.fromTo('.foot-word', { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 90%', end: 'bottom bottom', scrub: true } });
  } else $('#procLine').style.transform = 'scaleX(1)';
  $$('[data-count]:not(.hero [data-count])').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => countUp(el) }));

  /* nav ativa */
  const map = { home: '#home', services: '#services', works: '#works', about: '#about', contact: '#contact' };
  Object.entries(map).forEach(([k, id]) => ScrollTrigger.create({ trigger: id, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) $$('.pill a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === id)); } }));
}

/* FAQ */
$$('#acc .it').forEach((it) => $('button', it).addEventListener('click', () => {
  const open = !it.classList.contains('open');
  $$('#acc .it').forEach((o) => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
  if (open) { it.classList.add('open'); $('button', it).setAttribute('aria-expanded', 'true'); }
  setTimeout(() => ScrollTrigger.refresh(), 600);
}));

/* relógio de Montréal */
const fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Montreal' });
const tick = () => { $('#clock').textContent = fmt.format(new Date()); };
tick(); setInterval(tick, 20000);

/* marquee: duplica trilho */
const track = $('#track'); track.innerHTML += track.innerHTML;

/* ------------------------------------------------- preloader/intro */
const pre = $('#pre');
const prog = { p: 0 };
const setP = () => { const n = Math.round(prog.p * 100); $('#preN').textContent = n; $('#preBar').style.transform = `scaleX(${prog.p})`; };
let ready = false;
const fontsOk = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fontsOk, new Promise((r) => setTimeout(r, 3000))]).then(() => { ready = true; });

function intro() {
  document.body.style.overflow = '';
  lenis && lenis.start();
  setupScroll();
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(pre, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' })
    .set(pre, { display: 'none' });
  if (reduce) { gsap.set('[data-in]', { clearProps: 'all' }); $$('.hero [data-count]').forEach((e) => countUp(e)); return; }
  tl.from('.hero .ln > span', { yPercent: 115, duration: 1.4, stagger: 0.12 }, '-=.55')
    .from('.hero [data-in]', { y: 30, opacity: 0, duration: 1.1, stagger: 0.08 }, '-=1.1')
    .from('.nav > *', { y: -30, opacity: 0, duration: 1, stagger: 0.1 }, '-=1.2');
  $$('.hero [data-count]').forEach((e) => countUp(e, 1.1));
  ScrollTrigger.refresh();
}

const t0 = performance.now();
gsap.to(prog, { p: 0.88, duration: reduce ? 0.3 : 1.8, ease: 'power2.out', onUpdate: setP, onComplete: function wait() {
  const ok = ready && (!app || app.state.ready);
  if (ok || performance.now() - t0 > 9000) {
    gsap.to(prog, { p: 1, duration: reduce ? 0.1 : 0.5, ease: 'power2.inOut', onUpdate: setP, onComplete: () => setTimeout(intro, 120) });
  } else setTimeout(wait, 100);
} });

/* resize: re-cria triggers de view */
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => ScrollTrigger.refresh(), 250); });

window.__app = { app, get exST() { return exST; }, lenis, PARTS };
