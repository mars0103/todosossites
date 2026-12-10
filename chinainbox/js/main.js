/* China in Box — conceito · interações */
(() => {
  'use strict';
  const C = window.CIB, brl = C.brl;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rand = (a, b) => a + Math.random() * (b - a);
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- preços centralizados ---------- */
  $$('.js-preco-b').forEach(e => e.textContent = brl(C.PRECO_BOWL));
  $$('.js-yaki-preco').forEach(e => e.textContent = brl(C.yakisoba.preco));
  $$('.js-combo').forEach(e => e.textContent = brl(C.yakisoba.preco + C.PRECO_BOWL));
  $('#cupom').textContent = C.CUPOM;

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop(); window.__lenis = lenis;
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return; e.preventDefault();
    lenis.scrollTo(t, { offset: id === '#topo' ? 0 : -10, duration: 1.4 });
  }));

  /* ---------- nav ---------- */
  const nav = $('#nav');
  lenis.on('scroll', ({ scroll }) => nav.classList.toggle('is-solid', scroll > 40));
  ['#bowls', '#conheca', '#montagem', '#festival', '#delicias', '#yakisoba', '#meu-china'].forEach(sel => {
    const link = $(`.nav__links a[href="${sel}"]`);
    ScrollTrigger.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: s => link.classList.toggle('is-on', s.isActive) });
  });

  /* =========================================================
     HERO · os quatro bowls em 3D
     ========================================================= */
  const B = C.bowls, bowlById = id => B.find(b => b.id === id);
  const SPARK = ['#FBEBE2', '#F29383', '#EB5545', '#FFFFFF'];
  function burst(container, n = 16, spread = 190) {
    for (let i = 0; i < n; i++) {
      const p = el('span', 'part', `<svg style="color:${SPARK[i % SPARK.length]}"><use href="#spark"/></svg>`);
      const s = rand(.6, 1.4); p.style.width = p.style.height = (16 * s) + 'px';
      container.appendChild(p);
      const a = (i / n) * Math.PI * 2 + rand(-.2, .2), d = rand(spread * .6, spread);
      gsap.fromTo(p, { x: 0, y: 0, scale: .2, opacity: 1, rotation: 0 },
        { x: Math.cos(a) * d, y: Math.sin(a) * d * .85, scale: 1, rotation: rand(-180, 180), opacity: 0, duration: rand(.8, 1.2), ease: 'power3.out', onComplete: () => p.remove() });
    }
  }
  const hero = $('.hero'), row = $('#heroBowls');
  const heroOrder = ['cabra', 'paixao', 'criatividade', 'prosperidade'];
  const BASE_TILT = [[-.64, .2, -.04], [-.68, .07, .02], [-.68, -.07, -.02], [-.64, -.2, .04]];
  const heroBowls = heroOrder.map((id, i) => {
    const b = bowlById(id);
    const card = el('div', 'hb', `<div class="hb__shadow"></div><div class="hb__float"><canvas class="bowl3d" aria-hidden="true"></canvas><div class="parts"></div></div><span class="hb__name">${b.nome}</span>`);
    card.tabIndex = 0; card.setAttribute('role', 'button'); card.setAttribute('aria-label', `Bowl ${b.nome}. ${b.frase}`);
    row.appendChild(card);
    const view = Bowl3D.create($('canvas', card), b.img);
    const o = { card, view, float: $('.hb__float', card), shadow: $('.hb__shadow', card), i, base: BASE_TILT[i], spin: 0, hov: 0, mx: 0, my: 0 };
    const flip = () => { if (gsap.isTweening(o)) return; gsap.to(o, { spin: o.spin + Math.PI * 2, duration: 1.15, ease: 'power3.inOut' }); burst($('.parts', card), 16, view.canvas.offsetWidth * .68); };
    const on = () => { gsap.to(o, { hov: 1, duration: .45, ease: 'power3.out' }); flip(); };
    const off = () => gsap.to(o, { hov: 0, duration: .5 });
    card.addEventListener('mouseenter', on); card.addEventListener('mouseleave', off);
    card.addEventListener('focus', on); card.addEventListener('blur', off);
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    return o;
  });
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const clouds = $$('.hero .kv img[data-depth]').map(c => ({ d: +c.dataset.depth, x: gsap.quickTo(c, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(c, 'y', { duration: 1.2, ease: 'power3.out' }) }));
  hero.addEventListener('mousemove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    clouds.forEach(c => { c.x(-nx * c.d); c.y(-ny * c.d * .6); });
  });
  let heroOn = true, heroRects = [];
  const measureHero = () => { heroRects = heroBowls.map(o => { const r = o.card.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.width / 2 }; }); };
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: s => heroOn = s.isActive });
  function drawHero(time) {
    if (!heroRects.length) return;
    heroBowls.forEach((o, k) => {
      const c = heroRects[k], clamp = v => Math.max(-1, Math.min(1, v));
      const dx = clamp((mouse.x - c.x) / (innerWidth * .4)), dy = clamp((mouse.y - (c.y - scrollY)) / (innerHeight * .6));
      o.mx += (dx - o.mx) * .08; o.my += (dy - o.my) * .08;
      const t = time + k * 1.7;
      o.view.set({
        ry: (o.base[1] + Math.sin(t * .8) * .09) * (1 - o.hov) + o.mx * .42 + o.spin,
        rx: (o.base[0] + Math.cos(t * .66) * .05) * (1 - o.hov) + o.my * .3,
        rz: o.base[2] + Math.sin(t * .5) * .03,
        scale: .94 + o.hov * .06
      });
      o.view.draw();
      const f = Math.sin(t * 1.15);
      o.float.style.transform = `translate3d(0,${(f * 7 - o.hov * 14).toFixed(2)}px,0)`;
      o.shadow.style.transform = `scale(${(1 - f * .05 - o.hov * .08).toFixed(3)})`;
    });
  }

  /* =========================================================
     MEET · um painel por bowl (scroll horizontal)
     ========================================================= */
  const img = (n, css) => `<img src="assets/img/bowls/${n}.webp" alt="" loading="lazy" decoding="async" style="${css}">`;
  const lines = d => `<svg viewBox="0 0 1440 900" preserveAspectRatio="none" style="inset:0;width:100%;height:100%"><path d="${d}" fill="none" stroke="rgba(251,235,226,.55)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  const flower = (css, fill = '#FBEBE2', core = '#E5242C') => `<svg viewBox="-50 -50 100 100" style="${css};color:${fill};--miolo:${core}"><use href="#flor" x="-50" y="-50" width="100" height="100"/></svg>`;
  const star = (css, color = '#FBEBE2') => `<svg viewBox="0 0 40 40" style="${css};color:${color}"><use href="#spark"/></svg>`;
  const PANEL = {
    cabra: { pc: 'linear-gradient(165deg,#9E1818 0%,#E5242C 52%,#EC6A56 100%)', pt: '#FBEBE2', chip: '#161513', chipt: '#FBEBE2', line: 'rgba(251,235,226,.4)',
      deco: img('nuvem-e', 'left:0;bottom:2%;width:min(30vw,520px)') + img('nuvem-d', 'right:0;top:9%;width:min(24vw,440px)') + flower('left:8%;top:16%;width:54px;height:54px') + flower('left:44%;bottom:12%;width:40px;height:40px') + flower('right:30%;top:12%;width:30px;height:30px') },
    paixao: { pc: 'radial-gradient(80% 100% at 28% 56%,#7A1512 0%,#2A0D0B 55%,#161513 100%)', pt: '#FBEBE2', chip: '#E5242C', chipt: '#FBEBE2', line: 'rgba(251,235,226,.28)',
      deco: img('chama', 'left:0;bottom:6%;width:min(17vw,300px)') + img('chama', 'right:0;bottom:-2%;width:min(13vw,230px);transform:scaleX(-1)') + img('chama', 'left:12%;bottom:-24%;width:min(14vw,250px);opacity:.55') + lines('M-10 150L230 250 90 330M1450 180L1260 120 1330 40') + star('right:8%;top:16%;width:26px;height:26px', '#F29383') + star('left:40%;top:14%;width:18px;height:18px') },
    prosperidade: { pc: 'radial-gradient(90% 110% at 28% 54%,#B21D22 0%,#6C1211 50%,#350A09 100%)', pt: '#FBEBE2', chip: '#FBEBE2', chipt: '#6C1211', line: 'rgba(251,235,226,.3)',
      deco: `<svg class="roda" viewBox="-500 -500 1000 1000" style="left:calc(28% - min(48vh,34vw));top:calc(50% - min(48vh,34vw));width:min(96vh,68vw);height:min(96vh,68vw)"><use href="#roda" x="-500" y="-500" width="1000" height="1000"/></svg>` + star('right:10%;top:15%;width:30px;height:30px') + star('right:34%;bottom:13%;width:18px;height:18px', '#F29383') + star('left:6%;bottom:10%;width:22px;height:22px') },
    criatividade: { pc: 'linear-gradient(160deg,#EC6A56 0%,#F29383 46%,#F5AC97 100%)', pt: '#2A0D0B', chip: '#9E1818', chipt: '#FBEBE2', line: 'rgba(42,13,11,.25)',
      deco: img('nuvem-d', 'right:0;bottom:6%;width:min(20vw,360px)') + flower('left:5%;top:14%;width:96px;height:96px') + flower('left:46%;top:16%;width:46px;height:46px', '#9E1818', '#FBEBE2') + flower('left:9%;bottom:9%;width:56px;height:56px', '#E5242C', '#FBEBE2') + flower('left:42%;bottom:8%;width:110px;height:110px') + flower('right:6%;top:14%;width:64px;height:64px') }
  };
  const track = $('#meetTrack');
  const MORDER = ['cabra', 'paixao', 'prosperidade', 'criatividade'];
  const meetBowls = MORDER.map((id, i) => {
    const b = bowlById(id), P = PANEL[id];
    const p = el('article', `panel panel--${id}`);
    p.style.cssText = `--pc:${P.pc};--pt:${P.pt};--pchip:${P.chip};--pchipt:${P.chipt};--pline:${P.line}`;
    p.innerHTML = `
      <div class="panel__deco" aria-hidden="true">${P.deco}</div>
      <div class="panel__art"><div class="panel__bowl"><canvas class="bowl3d" role="img" aria-label="Bowl colecionável ${b.nome}"></canvas><div class="parts"></div></div></div>
      <div class="panel__copy">
        <p class="panel__idx">Bowl 0${i + 1} / 04</p>
        <h2 class="panel__name">${b.nome}</h2>
        <p class="panel__sym">${b.frase}</p>
        <p class="panel__txt">${b.texto}</p>
        <ul class="panel__traits">${b.tracos.map(t => `<li>${t}</li>`).join('')}</ul>
        <p class="panel__col">Coleção <b>Mistérios do Zodíaco</b> · Bowls Colecionáveis China in Box</p>
      </div>`;
    track.appendChild(p);
    const wrap = $('.panel__bowl', p);
    const o = { view: Bowl3D.create($('canvas', p), b.img), spin: 0, mx: 0, my: 0, tx: 0, ty: 0 };
    wrap.addEventListener('click', () => { if (gsap.isTweening(o)) return; gsap.to(o, { spin: o.spin + Math.PI * 2, duration: 1.3, ease: 'power3.inOut' }); burst($('.parts', p), 24, wrap.offsetWidth * .62); });
    wrap.addEventListener('pointermove', e => { const r = wrap.getBoundingClientRect(); o.tx = (e.clientX - r.left) / r.width - .5; o.ty = (e.clientY - r.top) / r.height - .5; });
    wrap.addEventListener('pointerleave', () => { o.tx = o.ty = 0; });
    return o;
  });
  const meetState = { p: 0 };
  let meetOn = false;
  const meetTl = gsap.timeline({ scrollTrigger: { trigger: '.meet', start: 'top top', end: 'bottom bottom', scrub: .6 } });
  meetTl.to(track, { x: () => -3 * innerWidth, ease: 'none' }, 0)
    .fromTo('#meetBar', { scaleX: .02 }, { scaleX: 1, ease: 'none' }, 0)
    .to(meetState, { p: 3, ease: 'none' }, 0);
  ScrollTrigger.create({ trigger: '.meet', start: 'top bottom', end: 'bottom top', onToggle: s => meetOn = s.isActive });
  function drawMeet(time) {
    meetBowls.forEach((o, i) => {
      const d = i - meetState.p;
      if (Math.abs(d) > 1.05) return;
      o.mx += (o.tx - o.mx) * .09; o.my += (o.ty - o.my) * .09;
      o.view.set({ ry: d * 1.55 + Math.sin(time * .7 + i) * .07 + o.mx * .6 + o.spin, rx: -.52 + Math.cos(time * .6 + i) * .04 + o.my * .45, rz: -d * .5, scale: 1 - Math.min(1, Math.abs(d)) * .1 });
      o.view.draw();
    });
  }
  gsap.ticker.add(time => { if (heroOn) drawHero(time); if (meetOn) drawMeet(time); });

  /* =========================================================
     CAIXA · qual bowl aparece
     ========================================================= */
  const box = $('#box'), boxPrize = $('#boxPrize'), reveal = $('#reveal'), rays = $('#rays'), conf = $('#confetti');
  const caixa = $('#caixa'), slots = $('#shelfSlots');
  const KEY = C.COLECAO_KEY;
  const readGot = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(bowlById); } catch (e) { return []; } };
  let got = readGot();
  B.forEach(b => {
    const s = el('div', 'slot', `<i>?</i><img src="${b.img}" alt="" loading="lazy" decoding="async"><span>${b.nome}</span>`); s.dataset.id = b.id; s.title = b.nome; slots.appendChild(s);
  });
  const prizes = {};
  B.forEach(b => { const c = el('canvas', 'bowl3d'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Bowl ${b.nome}`); boxPrize.appendChild(c); prizes[b.id] = Bowl3D.create(c, b.img); });
  const paintShelf = () => {
    $$('.slot', slots).forEach(s => s.classList.toggle('is-got', got.includes(s.dataset.id)));
    $('#shelfCount').textContent = `${got.length}/4`;
  };
  paintShelf();
  addEventListener('pageshow', () => { got = readGot(); paintShelf(); });
  let open = false, busy = false, last = null, raysTw = null, idleTw = null;
  const fl = $('.box__flap--l'), fr = $('.box__flap--r'), handle = $('.box__handle');
  const CONF_COLS = ['#FBEBE2', '#F29383', '#161513', '#E5242C', '#EB5545', '#FFFFFF'];
  const confPool = Array.from({ length: 36 }, (_, i) => { const c = el('i'); c.style.background = CONF_COLS[i % CONF_COLS.length]; c.style.opacity = 0; conf.appendChild(c); return c; });
  function confetti() {
    confPool.forEach(c => {
      const a = rand(-Math.PI * .95, -Math.PI * .05), v = rand(220, 520);
      gsap.fromTo(c, { x: 0, y: 0, rotation: 0, opacity: 1 }, {
        x: Math.cos(a) * v, y: Math.sin(a) * v + rand(260, 420), rotation: rand(-540, 540), opacity: 0,
        duration: rand(1.4, 2.1), ease: 'power1.out', overwrite: true
      });
    });
  }
  function openBox() {
    if (open || busy) return; busy = true;
    const missing = B.filter(b => !got.includes(b.id) && b.id !== last);
    const pool = missing.length ? missing : B.filter(b => b.id !== last);
    const b = pool[Math.floor(Math.random() * pool.length)]; last = b.id;
    const view = prizes[b.id];
    Object.entries(prizes).forEach(([id, v]) => { v.canvas.style.opacity = id === b.id ? 1 : 0; v.canvas.setAttribute('aria-hidden', id !== b.id); });
    $('#revealName').textContent = b.nome;
    $('#revealTrait').textContent = b.frase;
    caixa.classList.add('is-open');
    const rot = { y: -Math.PI * 3, x: .9 };
    const paint = () => { view.set({ ry: rot.y, rx: rot.x }); view.draw(); };
    view.fit(); paint();
    const tl = gsap.timeline({ onComplete: () => {
      busy = false; open = true;
      idleTw = gsap.to(rot, { keyframes: [{ y: .3, x: -.28 }, { y: -.3, x: -.38 }, { y: 0, x: -.32 }], duration: 6, ease: 'sine.inOut', repeat: -1, onUpdate: paint });
    } });
    tl.to(box, { rotation: -4, duration: .07, yoyo: true, repeat: 5, ease: 'sine.inOut' })
      .to(box, { rotation: 0, scaleY: .92, scaleX: 1.05, duration: .12 })
      .to(box, { scaleY: 1, scaleX: 1, duration: .4, ease: 'elastic.out(1,.4)' })
      .to(fl, { rotation: -128, x: -26, duration: .55, ease: 'back.out(1.6)' }, '<')
      .to(fr, { rotation: 128, x: 26, duration: .55, ease: 'back.out(1.6)' }, '<')
      .to(handle, { rotation: -26, y: 10, duration: .5, ease: 'back.out(2)' }, '<')
      .to(rays, { opacity: 1, scale: 1, duration: .6, ease: 'power2.out' }, '<')
      .fromTo(boxPrize, { y: 120, scale: .6, opacity: 0 }, { y: -200, scale: 1, opacity: 1, duration: .85, ease: 'back.out(1.6)' }, '<.05')
      .to(rot, { y: 0, x: -.32, duration: 1.4, ease: 'power3.out', onUpdate: paint }, '<')
      .add(confetti, '<.25')
      .to(reveal, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' }, '<.3')
      .add(() => {
        reveal.classList.add('is-on');
        if (!got.includes(b.id)) { got.push(b.id); try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {} }
        paintShelf();
        const s = $(`.slot[data-id="${b.id}"]`, slots); gsap.fromTo(s, { scale: .7 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.4)' });
        if (got.length === 4) toast('Coleção completa! Os quatro bowls estão com você.');
      });
    raysTw = gsap.to(rays, { rotation: '+=360', duration: 24, ease: 'none', repeat: -1 });
  }
  function closeBox() {
    if (!open || busy) return; busy = true; reveal.classList.remove('is-on'); idleTw && idleTw.kill();
    gsap.timeline({ onComplete: () => { busy = false; open = false; caixa.classList.remove('is-open'); raysTw && raysTw.kill(); } })
      .to(reveal, { opacity: 0, y: 16, duration: .25 })
      .to(boxPrize, { y: 120, scale: .6, opacity: 0, duration: .45, ease: 'power3.in' }, '<')
      .to(rays, { opacity: 0, scale: .4, duration: .4 }, '<')
      .to([fl, fr], { rotation: 0, x: 0, duration: .45, ease: 'back.out(1.4)' }, '-=.1')
      .to(handle, { rotation: 0, y: 0, duration: .4 }, '<');
  }
  gsap.set(reveal, { xPercent: -50, y: 16 });
  box.addEventListener('click', () => open ? null : openBox());
  $('#again').addEventListener('click', () => { closeBox(); setTimeout(openBox, 950); });
  ScrollTrigger.create({ trigger: caixa, start: 'top bottom', end: 'bottom top', onToggle: s => { idleTw && idleTw.paused(!s.isActive); } });

  /* =========================================================
     CAIXINHA · o prato escolhido cai e enche a caixinha
     ========================================================= */
  const delId = d => d.nome === 'Yakisoba Bowl Clássico' ? 'yakisoba' : d.img.replace(/^.*\/(del-\w+)\.webp$/, '$1');
  const dishOf = id => {
    const f = C.festival.find(x => x.id === id); if (f) return f;
    if (C.festivalBoxes[id]) return C.festivalBoxes[id];
    return C.delicias.find(d => delId(d) === id);
  };
  const MONT = ['coreia', 'japao', 'tailandia', 'del-orange', 'del-camarao', 'del-xadrez', 'yakisoba', 'box-g'];
  const SHORT = { coreia: 'Frango BBQ', japao: 'Tóquio de Carne', tailandia: 'Frango Curry', 'del-orange': 'Orange Chicken', 'del-camarao': 'Camarão Crispy', 'del-xadrez': 'Frango Xadrez', yakisoba: 'Yakisoba', 'box-g': 'Box BBQ' };
  const dishes = $('#montDishes');
  let mont = null, montId = MONT[0], montSeen = false;
  const thumbs = {};
  MONT.forEach(id => {
    const b = el('button', 'mont__dish', `<img alt="" loading="lazy" decoding="async">${SHORT[id]}`);
    b.type = 'button'; b.dataset.id = id; dishes.appendChild(b); thumbs[id] = $('img', b);
    b.addEventListener('click', () => { montSeen = true; montShow(id); mont && mont.add(id); });
  });
  function montShow(id) {
    montId = id; const d = dishOf(id);
    $$('.mont__dish', dishes).forEach(x => { x.classList.toggle('is-on', x.dataset.id === id); x.setAttribute('aria-pressed', x.dataset.id === id); });
    $('#montName').textContent = d.nome; $('#montPrice').textContent = brl(d.preco);
    $('#montOrder').href = 'pedido/?prato=' + id;
    gsap.fromTo('#montToast', { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2)', overwrite: true });
  }
  MONT.forEach(id => thumbs[id].src = 'pedido/img/t-' + dishOf(id).img.split('/').pop());
  montShow(montId);
  $('#montReplay').addEventListener('click', () => { montSeen = true; mont && mont.add(montId); });
  const montReady = Montagem.create($('#montHost')).then(async m => {
    mont = m; await m.warm(montId); await Promise.all(MONT.map(m.preload)); return m;
  }).catch(() => null);
  ScrollTrigger.create({ trigger: '#montagem', start: 'top bottom', end: 'bottom top', onToggle: s => { mont && mont.setVisible(s.isActive); } });
  ScrollTrigger.create({ trigger: '#montagem', start: 'top 35%', once: true, onEnter: () => montReady.then(() => { if (!montSeen && mont) { montSeen = true; montShow(montId); mont.add(montId); } }) });
  window.__mont = () => mont;

  /* =========================================================
     FESTIVAL — viagem
     ========================================================= */
  const F = C.festival, FB = C.festivalBoxes;
  const photos = $('#tripPhotos'), passes = $('#tripPasses'), stops = $('#routeStops');
  F.forEach((d, i) => {
    const s = el('div', 'stop', `<span class="stop__dot"></span><span class="stop__lab">${d.pais}</span>`);
    s.style.left = (12.5 + i * 25) + '%'; stops.appendChild(s);
    const ph = el('figure', 'tp', `<img src="${d.img}" alt="${d.nome} (${d.pais})" loading="lazy" decoding="async"><div class="tp__stamp"><div><b>${d.code}</b><small>${d.pais}<br>carimbado</small></div></div>`);
    photos.appendChild(ph);
    const extras = (d.extras || []).map(k => { const b = FB[k]; return `<div class="pass__extra"><img src="${b.img}" alt=""><div><b>${b.nome}</b><span>${brl(b.preco)}</span></div></div>`; }).join('');
    const ps = el('article', 'pass', `
      <div class="pass__top"><span>Festival Oriental · Passaporte do sabor</span><span>Parada 0${i + 1}/04</span></div>
      <div class="pass__route"><div class="pass__code">BRA<small>Sua casa</small></div><div class="pass__fly"></div><div class="pass__dest"><div class="pass__code">${d.code}<small>${d.pais}</small></div></div></div>
      <div class="pass__main"><h3 class="pass__name">${d.nome}</h3><p class="pass__desc">${d.desc}</p><p class="pass__fala">${d.fala}</p>${extras ? `<div class="pass__extras">${extras}</div>` : ''}</div>
      <div class="pass__bottom"><div class="pass__price"><small>Bowl</small><b>${brl(d.preco)}</b></div><div class="pass__bar" aria-hidden="true"></div></div>`);
    passes.appendChild(ps);
  });
  const tps = $$('.tp', photos), pss = $$('.pass', passes), sts = $$('.stop', stops);
  let step = -1;
  function goStep(n) {
    if (n === step) return; const prev = step; step = n; const dir = n > prev ? 1 : -1;
    sts.forEach((s, i) => s.classList.toggle('is-on', i <= n));
    if (prev >= 0) {
      gsap.to(tps[prev], { opacity: 0, scale: .94, rotation: -3 * dir, duration: .5, ease: 'power2.in', overwrite: true });
      gsap.to(pss[prev], { opacity: 0, y: -60 * dir, rotation: -2 * dir, duration: .45, ease: 'power2.in', overwrite: true, onComplete: () => gsap.set(pss[prev], { visibility: 'hidden' }) });
    }
    gsap.fromTo(tps[n], { opacity: 0, scale: 1.08, rotation: 3 * dir }, { opacity: 1, scale: 1, rotation: 0, duration: .8, ease: 'power3.out', delay: prev >= 0 ? .2 : 0, overwrite: true });
    gsap.fromTo($('.tp__stamp', tps[n]), { scale: 2.2, opacity: 0, rotation: -40 }, { scale: 1, opacity: 1, rotation: -14, duration: .5, ease: 'back.out(2.2)', delay: prev >= 0 ? .7 : .5 });
    gsap.set(pss[n], { visibility: 'visible' });
    gsap.fromTo(pss[n], { opacity: 0, y: 80 * dir, rotation: 2 * dir }, { opacity: 1, y: 0, rotation: 0, duration: .75, ease: 'power3.out', delay: prev >= 0 ? .25 : 0, overwrite: true });
  }
  const fill = $('#routeFill'), plane = $('#routePlane');
  const route = $('.route');
  ScrollTrigger.create({
    trigger: '#trip', start: 'top top', end: 'bottom bottom',
    onUpdate: s => {
      const p = s.progress;
      fill.style.transform = `scaleX(${p})`;
      const w = route.clientWidth * .92;
      plane.style.transform = `translateX(${w * p - 15}px) rotate(${Math.sin(p * 20) * 6}deg)`;
      goStep(Math.min(3, Math.floor(p * 4)));
    }
  });
  goStep(0);
  gsap.fromTo('.fest__intro-pic img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.fest__intro', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* menu grid do festival */
  const fg = $('#festGrid');
  const festAll = [...F.map(d => ({ ...d })), FB['box-g'], FB['box-p']];
  const festOrder = [F[3], F[0], F[2], F[1], FB['box-g'], FB['box-p']];
  festOrder.forEach(d => {
    const c = el('article', 'fcard', `<div><span class="fcard__flag">${d.code} · ${d.pais}</span><h4>${d.nome}${d.id ? ` (${d.pais})` : ''}</h4><p>${d.desc}</p><div class="fcard__price">${brl(d.preco)}</div></div><div class="fcard__img"><img src="${d.img}" alt="${d.nome}" loading="lazy" decoding="async"></div>`);
    fg.appendChild(c);
  });

  /* =========================================================
     DELÍCIAS
     ========================================================= */
  const dg = $('#delGrid');
  C.delicias.forEach(d => {
    const c = el('article', 'dcard');
    c.dataset.preco = d.preco; c.dataset.cat = d.cat; c.dataset.prot = d.prot.join(' ');
    c.innerHTML = `<div class="dcard__img"><img src="${d.img}" alt="${d.nome}" loading="lazy" decoding="async">${d.tag ? `<span class="dcard__tag${d.tag === 'Carro-chefe' ? ' dcard__tag--gold' : ''}">${d.tag}</span>` : ''}</div>
      <div class="dcard__body"><h3>${d.nome}</h3><p>${d.desc}</p>
      <div class="dcard__foot"><div class="dcard__price">${d.aPartir ? '<small>a partir de</small>' : ''}<b>${brl(d.preco)}</b></div><span class="dcard__fit">Cabe no bolso</span></div></div>`;
    dg.appendChild(c);
  });
  const budget = $('#budget'), cards = $$('.dcard', dg);
  let filt = 'all';
  function applyDel() {
    const v = +budget.value;
    budget.style.setProperty('--p', ((v - budget.min) / (budget.max - budget.min) * 100) + '%');
    $('#budgetVal').textContent = 'R$ ' + v;
    let fit = 0;
    cards.forEach(c => {
      const show = filt === 'all' || c.dataset.cat === filt || c.dataset.prot.split(' ').includes(filt);
      c.hidden = !show;
      const ok = +c.dataset.preco <= v;
      c.classList.toggle('is-fit', ok && v < +budget.max);
      c.classList.toggle('is-out', !ok);
      if (show && ok) fit++;
    });
    $('#budgetCount').textContent = fit === 1 ? '1 prato cabe' : `${fit} pratos cabem`;
  }
  budget.min = 31; budget.max = 40;
  $('.pocket__scale').innerHTML = '<span>R$ 31</span><span>R$ 35</span><span>R$ 40</span>';
  budget.addEventListener('input', applyDel);
  $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(x => x.classList.toggle('is-on', x === ch)); filt = ch.dataset.f; applyDel();
    gsap.fromTo(cards.filter(c => !c.hidden), { y: 24, opacity: 0 }, { y: 0, opacity: (i, t) => t.classList.contains('is-out') ? .28 : 1, duration: .5, stagger: .04, ease: 'power3.out', clearProps: 'opacity,transform' });
  }));
  applyDel();

  /* =========================================================
     YAKISOBA
     ========================================================= */
  const ings = $('#yakiIngs');
  const ING = C.yakisoba.ingredientes;
  ING.forEach((t, i) => {
    const li = el('li', 'ing', `<span>${t}</span>`);
    const a = -Math.PI / 2 + (i / ING.length) * Math.PI * 2;
    li.dataset.a = a; ings.appendChild(li);
  });
  const placeIngs = () => {
    const R = $('.yaki__stage').clientWidth * .47;
    $$('.ing', ings).forEach(li => { const a = +li.dataset.a; li.style.left = `calc(50% + ${Math.cos(a) * R}px)`; li.style.top = `calc(50% + ${Math.sin(a) * R * .92}px)`; });
  };
  placeIngs(); addEventListener('resize', placeIngs);
  gsap.fromTo('#yakiBowl', { rotation: -50 }, { rotation: 150, ease: 'none', scrollTrigger: { trigger: '.yaki__pin', start: 'top bottom', end: 'bottom top', scrub: .8 } });
  gsap.fromTo('.yaki__bgword span', { xPercent: 12 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.yaki__pin', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.ing', { scale: 0, opacity: 0, duration: .6, ease: 'back.out(2.4)', stagger: .07, scrollTrigger: { trigger: '.yaki__stage', start: 'top 70%' } });
  gsap.from('.yaki__title span', { yPercent: 100, opacity: 0, duration: .9, ease: 'power4.out', stagger: .1, scrollTrigger: { trigger: '.yaki__title', start: 'top 80%' } });
  $$('.ing', ings).forEach((li, i) => gsap.to($('span', li), { y: -8, duration: 1.6 + (i % 4) * .25, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * .15 }));

  /* =========================================================
     HISTÓRIA — lanternas
     ========================================================= */
  const sky = $('#skyLanterns');
  for (let i = 0; i < 18; i++) {
    const l = el('span', 'sky', '<i></i>');
    const s = rand(.45, 1.15);
    l.style.cssText = `left:${rand(2, 96)}%;width:${44 * s}px;height:${58 * s}px;animation-duration:${rand(16, 30)}s;animation-delay:-${rand(0, 30)}s;--dx:${rand(-80, 80)}px;opacity:${(.45 + s * .45).toFixed(2)}`;
    sky.appendChild(l);
  }
  // pausa animações fora da tela
  const pauseOff = (sel, root) => ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: s => $$(sel).forEach(e => e.style.animationPlayState = s.isActive ? 'running' : 'paused') });
  pauseOff('.sky', '.story'); pauseOff('.marquee__t', '.story'); pauseOff('.yaki__steam i', '.yaki');
  gsap.from('.sq', { yPercent: 60, opacity: 0, duration: 1, ease: 'power4.out', stagger: .12, scrollTrigger: { trigger: '.story__quote', start: 'top 80%' } });

  /* reveals genéricos */
  $$('.h-display, .bw-display, .lead, .pillar, .fcard, .club__card, .ticket, .pocket, .yaki__film figure, .fest__codes, .caixa__price, .shelf').forEach(e => {
    gsap.from(e, { y: 46, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 88%', once: true } });
  });
  gsap.from('.dcard', { y: 50, opacity: 0, duration: .8, ease: 'power3.out', stagger: .05, scrollTrigger: { trigger: '#delGrid', start: 'top 85%', once: true }, clearProps: 'transform,opacity' });

  /* ---------- cupom ---------- */
  const toastEl = $('#toast'); let tt;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 2600); }
  $('#copyCupom').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(C.CUPOM); } catch (err) {
      const r = document.createRange(); r.selectNodeContents($('#cupom')); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    b.classList.add('is-done'); $('.ticket__copy-t', b).textContent = 'Copiado!';
    toast(`Cupom ${C.CUPOM} copiado. Bom apetite!`);
    gsap.fromTo('#ticket', { rotation: -2 }, { rotation: 0, duration: .8, ease: 'elastic.out(1,.3)' });
    setTimeout(() => { b.classList.remove('is-done'); $('.ticket__copy-t', b).textContent = 'Copiar cupom'; }, 2400);
  });

  addEventListener('resize', () => { Bowl3D.fitAll(); measureHero(); });

  /* =========================================================
     LOADER — exatamente 3 s desde o início da navegação
     ========================================================= */
  const LOADER_MS = 3000, OUT_MS = 450;
  const t0 = performance.now();
  const remain = Math.max(0, LOADER_MS - t0);
  const loader = $('#loader');
  gsap.set('.hero__new, .hero__lettering, .mech', { opacity: 0, y: 30 });
  gsap.set('.hb', { y: -window.innerHeight * .7, opacity: 0 });
  /* Warm-up escondido pelo loader: decodifica imagens e rasteriza cada seção uma vez
     (evita travadas de primeira rasterização/shaders quando o usuário rolar). */
  const triggers = ScrollTrigger.getAll(); triggers.forEach(t => t.disable(false));
  const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let warmDone = false;
  (async () => {
    try {
      const imgs = $$('img');
      imgs.forEach(im => { im.loading = 'eager'; });
      const bowlsReady = heroBowls.map(o => o.view.ready).concat(meetBowls.map(o => o.view.ready));
      await Promise.race([Promise.all(imgs.map(im => (im.decode ? im.decode() : Promise.resolve()).catch(() => {})).concat(bowlsReady)), wait(1400)]);
      Bowl3D.fitAll(); meetBowls.forEach(o => o.view.draw(true));
      const end = performance.now() + Math.max(400, remain - OUT_MS - 250 - performance.now());
      gsap.set(tps, { opacity: 1 }); gsap.set(pss, { opacity: 1, visibility: 'visible' });
      const H = innerHeight, max = document.documentElement.scrollHeight - H;
      const meetTop = $('.meet').getBoundingClientRect().top + scrollY;
      const pos = []; for (let y = 0; y <= max; y += H * .9) pos.push(y); pos.push(max);
      for (const y of pos) {
        if (performance.now() > end) break;
        window.scrollTo(0, y);
        if (y >= meetTop && y < meetTop + 3 * H) gsap.set(track, { x: -Math.min(3, Math.round((y - meetTop) / H)) * innerWidth });
        await raf2();
      }
      // caixa aberta, uma vez, por baixo do loader
      window.scrollTo(0, $('#caixa').getBoundingClientRect().top + scrollY);
      gsap.set(rays, { opacity: 1, scale: 1 }); gsap.set(boxPrize, { y: -200, scale: 1, opacity: 1 });
      gsap.set(fl, { rotation: -128, x: -26 }); gsap.set(fr, { rotation: 128, x: 26 }); gsap.set(reveal, { opacity: 1 });
      gsap.set(confPool, { opacity: 1, x: (i) => (i % 6) * 40 - 120, y: (i) => -Math.floor(i / 6) * 40 });
      const pz = Object.values(prizes), sl = $$('.slot', slots), tEl = $('#toast');
      pz.forEach(v => { v.canvas.style.opacity = 1; v.fit(); v.draw(true); }); sl.forEach(x => x.classList.add('is-got')); tEl.classList.add('is-on');
      await raf2(); await raf2();
      pz.forEach(v => v.canvas.style.opacity = 0); tEl.classList.remove('is-on'); paintShelf();
      gsap.set(rays, { opacity: .001, scale: .4 }); gsap.set(boxPrize, { y: 120, scale: .6, opacity: 0 });
      gsap.set([fl, fr], { rotation: 0, x: 0 }); gsap.set(reveal, { opacity: 0 }); gsap.set(confPool, { opacity: 0, x: 0, y: 0 });
    } catch (e) { /* warm-up é só otimização */ }
    window.scrollTo(0, 0);
    gsap.set(track, { x: 0 });
    gsap.set(tps, { opacity: 0 }); gsap.set(pss, { opacity: 0, visibility: 'hidden' });
    step = -1; goStep(0);
    warmDone = true;
  })();
  setTimeout(() => loader.classList.add('is-out'), Math.max(0, remain - OUT_MS));
  setTimeout(() => {
    window.scrollTo(0, 0);
    loader.remove(); document.body.classList.remove('is-loading'); window.__loaderDone = performance.now();
    triggers.forEach(t => t.enable(false));
    lenis.start(); ScrollTrigger.refresh();
    Bowl3D.fitAll(); measureHero();
    gsap.timeline({ onComplete: measureHero })
      .to('.hero__new, .hero__lettering', { opacity: 1, y: 0, duration: .8, ease: 'power4.out', stagger: .08 })
      .to('.hb', { y: 0, opacity: 1, duration: 1.1, ease: 'back.out(1.1)', stagger: .12 }, '<.1')
      .fromTo(heroBowls, { spin: -Math.PI * 2 }, { spin: 0, duration: 1.5, ease: 'power3.out', stagger: .12 }, '<')
      .to('.mech', { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }, '-=.9');
  }, remain);
})();
