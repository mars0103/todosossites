/* Conceito Oakberry: animacoes (GSAP + ScrollTrigger + Lenis) e montador de bowl */
(function () {
  'use strict';
  var D = window.OAK;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var brl = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ','); };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (REDUCED) document.documentElement.classList.add('reduced');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- preload ---------- */
  var files = ['h_bowl', 'h_smoothie', 'h_sorbet', 'h_drink', 'h_togo', 'berries',
    'l/blueberry', 'l/morango', 'l/kiwi', 'l/banana', 'l/manga', 'l/spoon'];
  D.BASES.forEach(function (b) { files.push(b.img); });
  D.TOP.forEach(function (t) { if (t.img && files.indexOf(t.img) < 0) files.push(t.img); });
  var loaded = 0, total = files.length;
  files.forEach(function (f) {
    var im = new Image();
    im.onload = im.onerror = function () { loaded++; };
    im.src = 'img/' + f + '.webp';
  });

  /* ---------- lenis ---------- */
  var lenis = null;
  if (!REDUCED && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function goTo(target, off) {
    if (lenis) lenis.scrollTo(target, { offset: off || 0, duration: 1.5 });
    else { var el = typeof target === 'string' ? $(target) : target; if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + (off || 0), behavior: 'smooth' }); }
  }

  /* ---------- utilitarios ---------- */
  function splitWords(el) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
            w.appendChild(i); frag.appendChild(w); out.push(i);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    return out;
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg;
    gsap.killTweensOf(t);
    gsap.timeline().to(t, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2)' }).to(t, { y: 40, opacity: 0, duration: .35, ease: 'power2.in', delay: 2.2 });
  }

  /* ---------- particulas do hero (petalas de fruta subindo) ---------- */
  function Sparks(cv, opt) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), ps = [], run = false, last = 0, acc = 0;
    var cols = ['#7D5393', '#FFBB33', '#D4307A', '#4A1F60', '#B889D6'];
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    size(); window.addEventListener('resize', size);
    function spawn() {
      ps.push({ x: rnd(0, W), y: H * rnd(.85, 1.02), vx: rnd(-16, 16), vy: -rnd(30, opt.speed || 90), r: rnd(1.6, opt.size || 4), life: 0, max: rnd(3, 6), c: cols[(Math.random() * cols.length) | 0], ph: rnd(0, 6.28) });
    }
    function tick(t) {
      if (!run) return;
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      acc += dt * (opt.rate || 14); while (acc >= 1) { spawn(); acc--; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i]; p.life += dt;
        if (p.life > p.max || p.y < -20) { ps.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.life * 2 + p.ph) * 14) * dt; p.y += p.vy * dt;
        var a = Math.max(0, 1 - p.life / p.max);
        ctx.globalAlpha = a * .75; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.5 + a * .6), 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    this.start = function () { if (run || REDUCED) return; run = true; last = performance.now(); requestAnimationFrame(tick); };
    this.stop = function () { run = false; };
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) this.start(); else this.stop(); }.bind(this), { threshold: 0 }).observe(cv.parentElement || cv);
  }
  $('#cv-hero').style.height = '100svh';
  new Sparks($('#cv-hero'), { rate: 14, size: 4 });

  /* ---------- respingos de acai (canvas com gravidade) ---------- */
  function Splash(cv) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), ps = [], run = false, last = 0;
    var cols = ['#7D3FA0', '#4A1F60', '#B889D6', '#FFBB33', '#D4307A', '#5C2878'];
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    function tick(t) {
      if (!run) return;
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i]; p.life += dt;
        if (p.life > p.max || p.y > H + 40) { ps.splice(i, 1); continue; }
        p.vy += 1700 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, (p.max - p.life) * 2.2); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * (1 + Math.min(1.6, Math.abs(p.vy) / 900)), Math.atan2(p.vy, p.vx) - 1.57, 0, 6.283); ctx.fill();
      }
      if (ps.length) requestAnimationFrame(tick); else run = false;
    }
    this.burst = function (x, y, n, spread, power) {
      size();
      for (var i = 0; i < n; i++) {
        var a = -1.57 + rnd(-spread, spread), s = rnd(.25, 1) * (power || 900);
        ps.push({ x: x + rnd(-24, 24), y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(3, 10), life: 0, max: rnd(.8, 1.6), c: cols[(Math.random() * cols.length) | 0] });
      }
      if (!run && !REDUCED) { run = true; last = performance.now(); requestAnimationFrame(tick); }
    };
  }
  var splash = new Splash($('#cv-pour'));

  /* ---------- marquees ---------- */
  var marqs = [];
  $$('.marq-t, .final-t').forEach(function (t, k) {
    t.innerHTML += t.innerHTML + t.innerHTML;
    if (REDUCED) return;
    marqs.push(gsap.to(t, { xPercent: -100 / 3, duration: k === 0 ? 30 : 42, ease: 'none', repeat: -1 }));
  });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
    var v = Math.min(5, Math.abs(s.getVelocity()) / 500);
    marqs.forEach(function (m) { gsap.to(m, { timeScale: 1 + v, duration: .3, overwrite: true }); });
    gsap.delayedCall(.05, function () { marqs.forEach(function (m) { gsap.to(m, { timeScale: 1, duration: 1.2, overwrite: 'auto' }); }); });
  } });

  /* ---------- flutuantes ---------- */
  $$('.float').forEach(function (e) {
    if (!REDUCED) gsap.to(e, { rotation: rnd(-14, 14), y: '+=' + rnd(-10, 10), duration: rnd(2, 3.6), ease: 'sine.inOut', yoyo: true, repeat: -1 });
  });

  /* ---------- nav ---------- */
  var nav = $('#nav'), lastY = 0, navHidden = false;
  gsap.set(nav, { xPercent: -50 });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
    var y = s.scroll();
    var hide = y > lastY && y > 400 && !$('#drawer').classList.contains('open');
    if (hide !== navHidden) { navHidden = hide; gsap.to(nav, { yPercent: hide ? -160 : 0, duration: .5, ease: 'power3.out', overwrite: 'auto' }); }
    lastY = y;
  } });
  var burger = $('#burger'), drawer = $('#drawer');
  function drawerSet(open) {
    drawer.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); drawer.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (lenis) open ? lenis.stop() : lenis.start();
  }
  burger.addEventListener('click', function () { drawerSet(!drawer.classList.contains('open')); });
  $$('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href'); if (!h || h.charAt(0) !== '#') return;
      e.preventDefault(); var was = drawer.classList.contains('open'); drawerSet(false);
      setTimeout(function () { goTo(h, h === '#monte' ? 0 : 10); }, was ? 300 : 0);
    });
  });

  /* ---------- cursor e botoes magneticos ---------- */
  if (FINE && !REDUCED) {
    var cur = $('#cursor');
    var cx = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { cur.classList.add('on'); cx(e.clientX); cy(e.clientY); });
    document.addEventListener('pointerover', function (e) { cur.classList.toggle('big', !!e.target.closest('a,button,.car-card,.ing,.sz,.bs')); });
    $$('[data-mag]').forEach(function (b) {
      var qx = gsap.quickTo(b, 'x', { duration: .5, ease: 'elastic.out(1,.5)' }), qy = gsap.quickTo(b, 'y', { duration: .5, ease: 'elastic.out(1,.5)' });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .22); qy((e.clientY - r.top - r.height / 2) * .3); });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ---------- scroll: reveals e parallax ---------- */
  function setupScroll() {
    gsap.to('#hero-bowl', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-bg .float', { y: function (i) { return (i % 2 ? -1 : 1) * (70 + i * 22); }, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 1 } });
    if (!REDUCED) gsap.to('.hero-sticker', { rotation: 360, duration: 26, ease: 'none', repeat: -1 });

    $$('.rv').forEach(function (el) {
      var words = splitWords(el);
      gsap.set(words, { yPercent: 118, rotate: 5 });
      ScrollTrigger.create({ trigger: el, start: 'top 86%', once: true, onEnter: function () {
        gsap.to(words, { yPercent: 0, rotate: 0, duration: 1, stagger: .07, ease: 'power4.out' });
      } });
    });
    $$('.rv-b').forEach(function (el) {
      gsap.from(el, { y: 36, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // acai
    gsap.from('.acai-img', { y: 220, rotation: -30, scale: .7, opacity: 0, duration: 1.4, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.acai-stage', start: 'top 85%', once: true } });
    gsap.from('.acai-ring', { scale: .2, duration: 1.3, ease: 'elastic.out(1,.55)', scrollTrigger: { trigger: '.acai-stage', start: 'top 88%', once: true } });
    gsap.to('.acai-img', { rotation: 7, y: -40, ease: 'none', scrollTrigger: { trigger: '.sec-acai', start: 'top 70%', end: 'bottom top', scrub: 1 } });
    gsap.to('.acai-ring', { rotation: 90, ease: 'none', scrollTrigger: { trigger: '.sec-acai', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.from('.chips li', { scale: 0, rotation: -12, duration: .6, stagger: .1, ease: 'back.out(3)', scrollTrigger: { trigger: '.chips', start: 'top 92%', once: true } });

    // sorbet
    gsap.from('.sorb-img', { y: 160, scale: .8, rotation: 9, opacity: 0, duration: 1.3, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.sorb-art', start: 'top 80%', once: true } });
    gsap.from('.sorb-blob', { scale: .3, duration: 1.2, ease: 'elastic.out(1,.55)', scrollTrigger: { trigger: '.sorb-art', start: 'top 85%', once: true } });
    gsap.to('.sorb-blob', { rotation: 90, ease: 'none', scrollTrigger: { trigger: '.sec-sorb', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.to('.sorb-img', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.sec-sorb', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.from('.sec-sorb .btn', { y: 30, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.sec-sorb .btn', start: 'top 94%', once: true } });

    gsap.from('.rv-c', { y: 90, opacity: 0, rotation: 2, duration: 1, stagger: .14, ease: 'power3.out', scrollTrigger: { trigger: '.of-grid', start: 'top 85%', once: true } });
    gsap.from('.ff', { yPercent: 80, duration: 1.3, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: '.final', start: 'top 60%', once: true } });
    gsap.from('.final-in > *', { y: 50, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.final-in', start: 'top 82%', once: true } });
    gsap.to('.monte-bg .float', { y: function (i) { return (i % 2 ? 1 : -1) * 90; }, ease: 'none', scrollTrigger: { trigger: '.monte', start: 'top bottom', end: 'bottom top', scrub: 1 } });

    // narrativa pinada em 3 beats
    if (!REDUCED) {
      var s1 = splitWords($('.st-1 span')), s2 = splitWords($('.st-2 span')), s3 = splitWords($('.st-3 span'));
      gsap.set([s2, s3], { yPercent: 118 });
      gsap.set('.st-2 img,.st-3 img', { scale: 0, rotation: -25 });
      var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: { trigger: '#story', start: 'top top', end: '+=320%', pin: '.story-pin', scrub: .7 } });
      tl.to({}, { duration: .6 })
        .to(s1, { yPercent: -118, duration: .6, stagger: .05, ease: 'power3.in' })
        .set('.st-2', { opacity: 1 })
        .to(s2, { yPercent: 0, duration: .7, stagger: .06 }, '>-.05')
        .to('.st-2 img', { scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1,.5)' }, '>-.3')
        .to('.st-2 img', { rotation: 12, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' })
        .to({}, { duration: .5 })
        .to([s2, '.st-2 img'], { yPercent: -118, duration: .6, stagger: .04, ease: 'power3.in' })
        .set('.st-2', { opacity: 0 })
        .set('.st-3', { opacity: 1 })
        .to(s3, { yPercent: 0, duration: .7, stagger: .05 }, '>-.05')
        .to('.st-3 img', { scale: 1, rotation: 0, duration: .9, ease: 'elastic.out(1,.45)' }, '>-.3')
        .fromTo('.st-3 b', { scale: 1 }, { scale: 1.12, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 60%' })
        .to({}, { duration: .9 });
      gsap.fromTo('.story-logo', { scale: .9 }, { scale: 1.08, ease: 'none', scrollTrigger: { trigger: '#story', start: 'top top', end: '+=320%', scrub: true } });
    }
  }

  /* ---------- carrossel de produtos ---------- */
  (function carousel() {
    var track = $('#car-track'), cards = [], cur = -1, ticking = false;
    D.MENU.forEach(function (m, i) {
      var b = document.createElement('button');
      b.className = 'car-card'; b.setAttribute('aria-label', m.nome);
      b.innerHTML = '<span class="brk" aria-hidden="true"><i></i><i></i><i></i><i></i></span><img src="img/' + m.img + '.webp" alt="' + m.nome + '" loading="lazy">';
      b.addEventListener('click', function () { center(i); });
      track.appendChild(b); cards.push(b);
    });
    function center(i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      var c = cards[i];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior: REDUCED ? 'auto' : 'smooth' });
    }
    function setActive(i, animate) {
      if (i === cur) return; cur = i;
      cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
      var n = $('#car-nome'), d = $('#car-desc'), m = D.MENU[i];
      if (!animate || REDUCED) { n.textContent = m.nome; d.textContent = m.frase; return; }
      gsap.timeline().to([n, d], { y: -14, opacity: 0, duration: .18, ease: 'power2.in' })
        .add(function () { n.textContent = m.nome; d.textContent = m.frase; })
        .fromTo([n, d], { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(2)', stagger: .06 });
      gsap.fromTo(cards[i].querySelector('img'), { rotation: -4, scale: .94 }, { rotation: 0, scale: 1, duration: .8, ease: 'elastic.out(1,.4)' });
    }
    function detect() {
      ticking = false;
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
      cards.forEach(function (c, k) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
      setActive(best, cur !== -1);
    }
    track.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(detect); } }, { passive: true });
    $('#car-prev').addEventListener('click', function () { center(cur - 1); });
    $('#car-next').addEventListener('click', function () { center(cur + 1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); center(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); center(cur - 1); } });
    var down = false, sx = 0, sl = 0, moved = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = track.scrollLeft; moved = 0; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) { track.style.scrollSnapType = 'none'; track.scrollLeft = sl - dx; }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      if (moved > 4) { track.style.scrollSnapType = ''; detect(); center(cur); }
    });
    track.addEventListener('click', function (e) { if (moved > 4) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
    setTimeout(function () { center(0); detect(); }, 50);
    window.addEventListener('resize', function () { center(Math.max(cur, 0)); });
  })();

  /* ---------- montador de bowl ---------- */
  var TOP = {}; D.TOP.forEach(function (t) { TOP[t.id] = t; });
  var SZ = {}; D.SIZES.forEach(function (s) { SZ[s.id] = s; });
  var BS = {}; D.BASES.forEach(function (b) { BS[b.id] = b; });
  var bowlEl = $('#b-bowl'), stageEl = $('#b-stage');
  var state = { size: 'classic', base: 'acai', items: [], closed: false };
  var hist = [], uidn = 0, busy = false, els = {}, built = false, curBase = '', garn = {};
  var priceObj = { v: 0 }, kcalObj = { v: 0 };
  /* copo (img/cup.webp): caixa 600 x 801, vidro real de marca por cima.
     Camadas empilham de baixo para cima, cada faixa vista de lado com açaí subindo por cima dela. */
  var CUP = { bottom: 768, cap: 700, baseH: 92, gap: 40 };
  /* faixas fotograficas (img/s/*.webp, 4:1). p = fracao da altura da foto ocupada pelo topping; STRIP_H = altura natural da foto no copo */
  var STRIP_H = 150;
  var STRIP = { banana: .45, morango: .45, granola: .45, kiwi: .45, manga: .45, blueberry: .45, chia: .4, coco: .4, pacoca: .4, leitepo: .3, mel: .3, amendoim: .32, condensado: .3 };
  function bandH(id) { return STRIP_H * STRIP[id]; }
  var BCOL = { acai: ['#5A2250', '#3D1450', '#7D3A78'], cupu: ['#EAD9A7', '#CDB87F', '#F6EBC7'], pita: ['#D4307A', '#A31C5C', '#EE5B9A'] };
  var TEX = { acai: 'img/s/t_acai.webp', cupu: 'img/s/t_cupu.webp', pita: 'img/s/t_pita.webp' };
  var GARN_MAX = 0;
  var fillEl, surfEl, bandsEl, garnEl, cupBuilt = false;

  /* silhueta interna do copo (medida no PNG), de cima para baixo: y, x esquerdo, x direito */
  function edgeL(y) { var P = [[53, 14], [107, 48], [267, 74], [480, 93], [693, 114], [746, 123], [771, 140]]; return interp(P, y); }
  function interp(P, y) { if (y <= P[0][0]) return P[0][1]; for (var i = 1; i < P.length; i++) if (y <= P[i][0]) { var a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return P[P.length - 1][1]; }

  function buildCup() {
    if (cupBuilt) return; cupBuilt = true;
    bowlEl.innerHTML =
      '<div class="cup-shadow"></div>' +
      '<div class="cup-in"><div class="cup-fill" id="cup-fill"></div><div class="cup-surf" id="cup-surf"></div><div class="cup-bands" id="cup-bands"></div></div>' +
      '<div class="cup-garn" id="cup-garn"></div>' +
      '<img class="cup-glass" src="img/cup.webp" alt="" draggable="false">';
    fillEl = $('#cup-fill'); surfEl = $('#cup-surf'); bandsEl = $('#cup-bands'); garnEl = $('#cup-garn');
    gsap.set(fillEl, { y: CUP.bottom - CUP.baseH, height: CUP.baseH + 40 });
    gsap.set(garnEl, { y: CUP.bottom - CUP.baseH });
  }

  function rndSeed(n) { var a = []; for (var i = 0; i < n; i++) a.push(Math.random()); return a; }
  function mkItem(id) { return { uid: ++uidn, id: id, s: rndSeed(80) }; }

  /* faixa fotografica: a foto fica centrada na camada e as bordas se misturam com o acai de tras */
  function setMask(e) {
    var p = STRIP[e.it.id], img = e.img;
    var m1, m2;
    if (state.base === 'acai') { m1 = 7; m2 = 93; }
    else { m1 = 50 - 50 * p + 1.5; m2 = 50 + 50 * p - 1.5; }
    var g = 'linear-gradient(180deg,transparent ' + (m1 - 3).toFixed(1) + '%,#000 ' + (m1 + (state.base === 'acai' ? 0 : 4)).toFixed(1) + '%,#000 ' + (m2 - (state.base === 'acai' ? 0 : 4)).toFixed(1) + '%,transparent ' + (m2 + 3).toFixed(1) + '%)';
    img.style.webkitMaskImage = g; img.style.maskImage = g;
  }
  function mkLayer(it) {
    var id = it.id, c = TOP[id];
    var wrap = document.createElement('div'); wrap.className = 'seg seg-' + c.kind;
    var inner = document.createElement('div'); inner.className = 'seg-in'; wrap.appendChild(inner);
    var img = document.createElement('div'); img.className = 'seg-img';
    img.style.backgroundImage = 'url(img/s/' + id + '.webp)';
    img.style.height = (100 / STRIP[id]) + '%';
    inner.appendChild(img);
    bandsEl.appendChild(wrap);
    var e = { wrap: wrap, fall: inner, img: img, kind: c.kind, it: it, isNew: true };
    setMask(e);
    return e;
  }

  /* enfeite no topo do copo: so frutas inteiras, como nas fotos */
  function syncGarn(animate) {
    var solids = state.items.filter(function (it) { return TOP[it.id].kind === 'solid'; }).slice(0, GARN_MAX);
    var keep = {}; solids.forEach(function (it) { keep[it.uid] = 1; });
    Object.keys(garn).forEach(function (k) {
      if (keep[k]) return;
      var arr = garn[k]; delete garn[k];
      arr.forEach(function (im) { if (REDUCED) im.remove(); else gsap.to(im, { opacity: 0, y: -40, duration: .3, onComplete: function () { im.remove(); } }); });
    });
    solids.forEach(function (it, g) {
      if (garn[it.uid]) return;
      var c = TOP[it.id], arr = garn[it.uid] = [], cx = 170 + g * 86 + (it.s[0] - .5) * 30;
      for (var i = 0; i < 2; i++) {
        var im = new Image(); im.src = 'img/' + c.img + '.webp'; im.alt = ''; im.draggable = false;
        im.style.width = (c.w * .5) + 'px'; im.style.left = (cx + (it.s[1 + i] - .5) * 70) + 'px'; im.style.bottom = (it.s[3 + i] * 26 - 8) + 'px'; im.style.zIndex = 5 + g * 2 + i;
        garnEl.appendChild(im); arr.push(im);
        gsap.set(im, { xPercent: -50, rotation: (it.s[5 + i] - .5) * 70, scaleX: it.s[7 + i] > .5 ? 1 : -1 });
        if (animate && !REDUCED) gsap.from(im, { y: -560, opacity: 0, duration: .55, delay: .5 + i * .08, ease: 'bounce.out' });
      }
    });
  }

  function drop(e) {
    if (REDUCED) return;
    gsap.from(e.fall, { opacity: 0, y: -560, duration: .5, ease: 'power2.in' });
    gsap.delayedCall(.5, bump);
  }
  function bump() {
    gsap.fromTo('.cup-in', { y: 0 }, { y: 4, duration: .07, yoyo: true, repeat: 1, ease: 'power1.out' });
  }
  function kill(e) {
    if (REDUCED) { e.wrap.remove(); return; }
    gsap.to(e.wrap, { opacity: 0, duration: .3, ease: 'power2.in', onComplete: function () { e.wrap.remove(); } });
  }

  /* cada topping vira uma faixa; o açaí sobe por cima dela. Se passar do copo, comprime tudo. */
  function layout(animate) {
    var items = state.items, T = CUP.baseH;
    items.forEach(function (it) { T += bandH(it.id) + CUP.gap; });
    var f = Math.min(1, CUP.cap / T), cur = CUP.bottom - CUP.baseH * f, dur = animate && !REDUCED ? .6 : 0;
    items.forEach(function (it, i) {
      var e = els[it.uid]; if (!e) return;
      var h = bandH(it.id) * f, top = cur - h;
      if (e.isNew) { e.isNew = false; gsap.set(e.wrap, { y: cur, height: 0 }); }
      gsap.to(e.wrap, { y: top, height: h, duration: dur, ease: 'power3.out', overwrite: 'auto' });
      e.wrap.style.zIndex = 10 + i;
      cur = top - CUP.gap * f;
    });
    var fillTop = cur;
    gsap.to(fillEl, { y: fillTop, height: CUP.bottom - fillTop + 30, duration: dur, ease: 'power3.out', overwrite: 'auto' });
    var sl = edgeL(fillTop);
    gsap.to(surfEl, { y: fillTop - 22, left: sl, width: edgeR(fillTop) - sl, duration: dur, ease: 'power3.out', overwrite: 'auto' });
    gsap.to(garnEl, { y: fillTop + 12, duration: dur, ease: 'power3.out', overwrite: 'auto' });
  }
  function edgeR(y) { var P = [[53, 588], [107, 552], [267, 525], [480, 506], [693, 483], [746, 474], [771, 460]]; return interp(P, y); }

  function fit(animate) {
    var sw = stageEl.clientWidth, sh = stageEl.clientHeight;
    var s0 = Math.min(sw * .92 / 600, (sh - (sh < 500 ? 24 : 40)) / 801);
    var s = s0 * (.6 + .4 * SZ[state.size].s);
    gsap.to(bowlEl, { scale: s, duration: animate && !REDUCED ? .6 : 0, ease: 'back.out(1.6)', overwrite: 'auto' });
  }
  function setBase(animate) {
    if (curBase === state.base) return;
    var c = BCOL[state.base], first = !curBase; curBase = state.base;
    var v = { '--bc': c[0], '--bcd': c[1], '--bcl': c[2], '--tex': 'url(' + TEX[state.base] + ')' };
    gsap.set(bowlEl, v);
    if (!first && animate && !REDUCED) gsap.fromTo('.cup-fill,.cup-surf', { opacity: .35 }, { opacity: 1, duration: .5, ease: 'power2.out' });
    Object.keys(els).forEach(function (k) { if (els[k].img) setMask(els[k]); });
  }
  function render(animate) {
    buildCup();
    setBase(animate);
    Object.keys(els).forEach(function (k) {
      if (k === 'spoon') return;
      if (!state.items.some(function (it) { return String(it.uid) === k; })) { kill(els[k]); delete els[k]; }
    });
    state.items.forEach(function (it) {
      var e = els[it.uid];
      if (!e) { e = els[it.uid] = mkLayer(it); layout(false); drop(e); }
    });
    layout(animate);
    if (state.closed && !els.spoon) {
      var w = document.createElement('div'); w.className = 'cup-spoon';
      var im = new Image(); im.src = 'img/l/spoon.webp'; im.alt = ''; im.draggable = false; w.appendChild(im); bowlEl.appendChild(w);
      gsap.set(w, { xPercent: -50, yPercent: -50, rotation: 150 });
      els.spoon = { wrap: w };
      if (!REDUCED) gsap.fromTo(w, { y: -520, opacity: 0, rotation: 190 }, { y: 0, opacity: 1, rotation: 150, duration: .7, ease: 'back.out(1.4)' });
    } else if (!state.closed && els.spoon) {
      var sp = els.spoon; delete els.spoon;
      if (REDUCED) sp.wrap.remove(); else gsap.to(sp.wrap, { y: -520, opacity: 0, duration: .5, ease: 'power2.in', onComplete: function () { sp.wrap.remove(); } });
    }
    fit(animate);
    ui();
  }
  function pushHist() { hist.push(JSON.stringify(state)); if (hist.length > 60) hist.shift(); }

  function counts() { var c = {}; state.items.forEach(function (i) { c[i.id] = (c[i.id] || 0) + 1; }); return c; }
  function nome() {
    var c = counts(), n = state.items.length, bs = state.base;
    if (!n) return bs === 'acai' ? 'Seu bowl de açaí' : bs === 'cupu' ? 'Seu bowl de cupuaçu' : 'Seu bowl de pitaya';
    var sweet = (c.condensado || 0) + (c.pacoca || 0) + (c.leitepo || 0) + (c.amendoim || 0);
    var out;
    if ((c.manga || c.kiwi) && c.coco) out = 'O Oaker Tropical';
    else if ((c.manga || 0) + (c.kiwi || 0) >= 2) out = 'O Tropical Roxo';
    else if (c.amendoim && (c.chia || c.leitepo || c.granola) && !c.condensado) out = 'O Proteico do OAK';
    else if ((c.condensado || c.pacoca) && sweet >= 2) out = 'O Doce Oaker';
    else if (c.blueberry && c.morango) out = 'O Berry Power';
    else if (c.chia && c.granola && !sweet) out = 'O Fit da Casa';
    else if (c.banana && c.morango && c.granola) out = 'O Clássico Roxo';
    else if (n === 1) out = 'O Minimalista';
    else out = 'O Oaker da Vez';
    if (bs === 'pita') out += ' Pink'; else if (bs === 'cupu') out += ' Cremoso';
    return out;
  }
  function totals() {
    var s = SZ[state.size], b = BS[state.base], p = s.preco + b.extra, k = s.kcal * b.mult;
    state.items.forEach(function (i) { p += TOP[i.id].preco; k += TOP[i.id].kcal; });
    return { price: p, kcal: Math.round(k) };
  }
  var lastName = '';
  function ui() {
    var t = totals();
    gsap.to(priceObj, { v: t.price, duration: REDUCED ? 0 : .6, ease: 'power3.out', onUpdate: function () { $('#r-price').textContent = brl(priceObj.v); } });
    gsap.to(kcalObj, { v: t.kcal, duration: REDUCED ? 0 : .6, ease: 'power3.out', onUpdate: function () { $('#r-kcal').textContent = Math.round(kcalObj.v).toLocaleString('pt-BR'); } });
    var nm = nome(), el = $('#r-nome');
    if (nm !== lastName) {
      lastName = nm;
      if (REDUCED) el.textContent = nm;
      else gsap.timeline().to(el, { y: -10, opacity: 0, duration: .14 }).add(function () { el.textContent = nm; }).fromTo(el, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2.5)' });
    }
    var ol = $('#b-list'); ol.innerHTML = '';
    var sz = SZ[state.size], bb = BS[state.base];
    var li00 = document.createElement('li'); li00.innerHTML = '<div>' + bb.nome + ' ' + sz.nome + '<span>' + sz.ml + ' ml</span></div>'; ol.appendChild(li00);
    if (!state.items.length) { var li0 = document.createElement('li'); li0.className = 'empty'; li0.textContent = 'Sem toppings ainda. Escolha um acima.'; ol.appendChild(li0); }
    for (var k = state.items.length - 1; k >= 0; k--) (function (it) {
      var li = document.createElement('li'), c = TOP[it.id];
      li.innerHTML = '<div>' + c.nome + (c.preco ? '<span>+ ' + brl(c.preco) + '</span>' : '') + '</div><button class="rm" aria-label="Remover ' + c.nome + '">&times;</button>';
      li.querySelector('.rm').addEventListener('click', function () {
        if (busy) return;
        if (state.closed) { toast('Tire a colher para remover toppings.'); return; }
        pushHist(); state.items = state.items.filter(function (x) { return x.uid !== it.uid; }); render(true);
      });
      li.addEventListener('mouseenter', function () { var e = els[it.uid]; if (e) e.wrap.classList.add('hl'); });
      li.addEventListener('mouseleave', function () { var e = els[it.uid]; if (e) e.wrap.classList.remove('hl'); });
      ol.appendChild(li);
    })(state.items[k]);
    var q = counts();
    $$('.ing').forEach(function (b) {
      var n = q[b.dataset.id] || 0, badge = $('.q', b), was = +badge.dataset.n || 0;
      badge.textContent = n; badge.dataset.n = n;
      if (n !== was) gsap.to(badge, { scale: n ? 1 : 0, duration: REDUCED ? 0 : .35, ease: n ? 'back.out(3)' : 'power2.in' });
    });
    $$('.sz').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.id === state.size)); });
    $$('.bs').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.id === state.base)); });
    $('#b-close').textContent = state.closed ? 'Tirar a colher' : 'Pronto, colher na mão';
    $('#b-undo').disabled = !hist.length;
    $('#b-hint').textContent = state.closed ? 'Bowl pronto. Bom apetite, Oaker.' : (state.items.length ? state.items.length + ' de ' + sz.max + ' toppings. Remova na lista ao lado.' : 'Toque em um topping para ele cair no bowl');
  }

  function add(id, btn) {
    if (busy) return;
    if (state.closed) { toast('O bowl está pronto. Tire a colher para adicionar mais.'); return; }
    if (state.items.length >= SZ[state.size].max) { toast('O copo ' + SZ[state.size].nome + ' está cheio. Escolha um tamanho maior.'); return; }
    pushHist();
    state.items.push(mkItem(id));
    render(true);
    if (btn && !REDUCED) {
      gsap.fromTo(btn, { scale: .88 }, { scale: 1, duration: .55, ease: 'back.out(3)' });
      var th = $('.th > *', btn); if (th) gsap.fromTo(th, { rotate: -10, y: -8 }, { rotate: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' });
    }
  }
  function pronto(p) {
    if (busy) return; busy = true; pushHist();
    state.closed = false; state.size = p.size; state.base = p.base;
    var old = state.items.length; state.items = []; render(true);
    var i = 0;
    setTimeout(function step() {
      if (i >= p.camadas.length) { busy = false; ui(); toast(p.nome + ' montado. Dá para mexer em tudo.'); return; }
      state.items.push(mkItem(p.camadas[i])); render(true); i++; setTimeout(step, REDUCED ? 0 : 300);
    }, old ? 520 : 150);
  }
  function drizzleIcon(c) { return '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M23 5C23 5 11 20 11 29a12 12 0 0 0 24 0C35 20 23 5 23 5Z" fill="' + c + '"/><ellipse cx="18.5" cy="28" rx="2.6" ry="5" fill="#fff" opacity=".55" transform="rotate(14 18.5 28)"/></svg>'; }
  function dotsIcon(bg, fg) {
    var s = '<svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="20" fill="' + bg + '"/>';
    [[14, 15, 2.4], [26, 11, 2], [33, 20, 2.6], [20, 24, 2.2], [30, 31, 2.4], [13, 31, 2], [23, 35, 1.8], [36, 12, 1.6], [10, 23, 1.6]].forEach(function (d) { s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + d[2] + '" fill="' + fg + '"/>'; });
    return s + '</svg>';
  }
  var ICONS = {
    'dots-w': dotsIcon('#E4D6BB', '#FFFDF6'), 'dots-d': dotsIcon('#E4D6BB', '#2E2A2B'),
    'drop-y': drizzleIcon('#F2A516'), 'drop-b': drizzleIcon('#B8793F'), 'drop-c': drizzleIcon('#F4DFAE')
  };

  gsap.set('.b-ring', { xPercent: 0 });
  gsap.set(bowlEl, { xPercent: -50, yPercent: -50 });
  function initUI() {
    var Z = $('#b-sizes');
    D.SIZES.forEach(function (s) {
      var b = document.createElement('button'); b.className = 'sz'; b.dataset.id = s.id; b.setAttribute('role', 'radio');
      var d = 10 + s.s * 14;
      b.innerHTML = '<i style="width:' + d + 'px;height:' + d + 'px"></i><b>' + s.nome + '</b><small>' + s.ml + ' ml</small><span>' + brl(s.preco) + '</span>';
      b.addEventListener('click', function () {
        if (busy || state.size === s.id) return;
        pushHist(); state.size = s.id; render(true);
        if (state.items.length > s.max) toast('Este copo comporta ' + s.max + ' toppings. Remova alguns ou use o tamanho maior.');
      });
      Z.appendChild(b);
    });
    var B = $('#b-bases');
    var bcol = { acai: '#5A2250', cupu: '#EAD9A7', pita: '#D4307A' };
    D.BASES.forEach(function (bsx) {
      var b = document.createElement('button'); b.className = 'bs'; b.dataset.id = bsx.id; b.setAttribute('role', 'radio');
      b.innerHTML = '<i style="background:' + bcol[bsx.id] + '"></i>' + bsx.nome + (bsx.extra ? '<small style="font-weight:400;opacity:.7"> + ' + brl(bsx.extra) + '</small>' : '');
      b.addEventListener('click', function () { if (busy || state.base === bsx.id) return; pushHist(); state.base = bsx.id; render(true); });
      B.appendChild(b);
    });
    var P = $('#b-pron');
    D.PRONTOS.forEach(function (p) {
      var b = document.createElement('button'); b.className = 'pron'; b.textContent = p.nome; b.title = p.frase;
      b.addEventListener('click', function () { pronto(p); }); P.appendChild(b);
    });
    var G = $('#b-ing');
    D.TOP.forEach(function (c) {
      var b = document.createElement('button'); b.className = 'ing'; b.dataset.id = c.id;
      b.setAttribute('aria-label', 'Adicionar ' + c.nome + (c.preco ? ', mais ' + brl(c.preco) : ', incluso'));
      var th = c.img ? '<img src="img/' + c.img + '.webp" alt="" draggable="false">' : ICONS[c.icon];
      b.innerHTML = '<span class="th">' + th + '</span><b>' + c.curto + '</b><small>' + (c.preco ? '+ ' + brl(c.preco) : 'incluso') + '</small><span class="q" data-n="0">0</span>';
      b.addEventListener('click', function () { add(c.id, b); });
      G.appendChild(b);
    });
    $('#b-undo').addEventListener('click', function () {
      if (busy || !hist.length) return;
      state = JSON.parse(hist.pop()); render(true);
    });
    $('#b-clear').addEventListener('click', function () {
      if (busy || (!state.items.length && !state.closed)) return;
      pushHist(); state.items = []; state.closed = false; render(true);
    });
    $('#b-close').addEventListener('click', function () {
      if (busy) return;
      if (!state.closed && !state.items.length) { toast('Coloque algum topping antes da colher.'); return; }
      pushHist(); state.closed = !state.closed; render(true);
      if (state.closed) toast(nome() + ' pronto. Bom apetite.');
    });
    $('#b-order').addEventListener('click', function () {
      var t = totals(), c = counts();
      $('#o-nome').textContent = nome() + (state.closed ? '' : ' (sem colher)');
      var ul = $('#o-list'); ul.innerHTML = '';
      var s = SZ[state.size], b = BS[state.base];
      ul.innerHTML = '<li><span>' + s.nome + ' ' + s.ml + ' ml</span><span>' + brl(s.preco) + '</span></li><li><span>Base de ' + b.nome.toLowerCase() + '</span><span>' + (b.extra ? brl(b.extra) : 'inclusa') + '</span></li>';
      Object.keys(c).forEach(function (id) { ul.innerHTML += '<li><span>' + (c[id] > 1 ? c[id] + 'x ' : '') + TOP[id].nome + '</span><span>' + (TOP[id].preco ? brl(TOP[id].preco * c[id]) : 'incluso') + '</span></li>'; });
      $('#o-price').textContent = brl(t.price);
      var dlg = $('#order'); if (dlg.showModal) dlg.showModal(); else toast('Pedido simulado: ' + brl(t.price));
    });
    window.addEventListener('resize', function () { if (built) fit(false); });
  }
  initUI();

  /* ---------- sequencia: acai sendo servido ---------- */
  var started = false;
  function pourGo() {
    if (started) return; started = true;
    var intro = $('#m-intro'), pour = $('#pour'), monte = $('#monte'), fall = $('.pour-fall'), txt = $('.pour-txt');
    var H = monte.clientHeight, W = innerWidth, up = -(H + W * .22 + 90);
    pour.style.visibility = 'visible';
    var srcs = ['berries', 'l/blueberry', 'l/morango', 'l/banana', 'l/kiwi', 'l/manga', 'l/blueberry', 'berries', 'l/morango', 'l/blueberry'], n = W < 700 ? 6 : 10, imgs = [];
    for (var i = 0; i < n; i++) {
      var im = new Image(); im.src = 'img/' + srcs[i % srcs.length] + '.webp'; im.className = 'pf'; im.alt = '';
      var w = W < 700 ? rnd(56, 90) : rnd(70, 130);
      im.style.width = w + 'px'; im.style.left = ((i + .5) / n * (W - w) + rnd(-20, 20)) + 'px';
      fall.appendChild(im); imgs.push(im);
      gsap.set(im, { y: -200, rotation: rnd(-60, 60) });
    }
    gsap.set('.pour-blob', { y: 0 });
    gsap.set('.pour-stream', { scaleY: 0, transformOrigin: '50% 0%' });
    var tw = document.createElement('span'); tw.textContent = txt.textContent; tw.style.display = 'inline-block'; txt.innerHTML = ''; txt.appendChild(tw);
    gsap.set(txt, { opacity: 1 }); gsap.set(tw, { yPercent: 115 });
    var tl = gsap.timeline({ onComplete: function () { pour.style.visibility = 'hidden'; fall.innerHTML = ''; } });
    tl.to('#m-go', { scale: .92, duration: .12, ease: 'power2.in' })
      .to('#m-go', { scale: 1, duration: .5, ease: 'elastic.out(1,.4)' })
      .to('.panel', { x: 5, duration: .05, repeat: 7, yoyo: true, ease: 'none' }, 0)
      .to('.pour-stream', { scaleY: 1, duration: .45, ease: 'power3.in' }, .1)
      .to(imgs, { y: H + 260, rotation: '+=240', duration: 1.15, stagger: { each: .06, from: 'random' }, ease: 'power1.in' }, .2)
      .add(function () { splash.burst(W / 2, H * .9, 46, 1.1, 1100); }, .52)
      .add(function () { splash.burst(W / 2, H * .6, 34, 1.4, 900); }, .85)
      .to('.pb-1', { y: up, duration: 1.05, ease: 'power3.in' }, .45)
      .to('.pb-2', { y: up, duration: 1.05, ease: 'power3.in' }, .6)
      .to('.pb-3', { y: up, duration: 1.05, ease: 'power3.in' }, .75)
      .to('.panel', { scale: .86, opacity: 0, y: -40, duration: .5, ease: 'power3.in' }, .85)
      .set('.pour-stream', { transformOrigin: '50% 100%' }, 1.6)
      .to('.pour-stream', { scaleY: 0, duration: .35, ease: 'power2.in' }, 1.62)
      .to(tw, { yPercent: 0, duration: .65, ease: 'power4.out' }, 1.6)
      .add(function () { splash.burst(W / 2, H * .75, 40, 1.5, 1000); }, 1.75)
      .add(function () {
        intro.style.display = 'none';
        var b = $('#builder'); b.hidden = false; built = true; fit(false);
        render(false);
        ScrollTrigger.refresh();
        goTo('#builder', -90);
        gsap.fromTo('.b-top > *, .b-box', { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .07, ease: 'power3.out', delay: .5 });
        gsap.fromTo('.b-stage', { scale: .92, opacity: 0, rotation: -2 }, { scale: 1, opacity: 1, rotation: 0, duration: 1, ease: 'back.out(1.5)', delay: .45 });
        gsap.fromTo(bowlEl, { rotation: -80, opacity: 0 }, { rotation: 0, opacity: 1, duration: 1.1, ease: 'back.out(1.3)', delay: .7 });
      }, 2.2)
      .to(tw, { yPercent: -115, duration: .5, ease: 'power3.in' }, 2.3)
      .to('.pb-3', { y: 0, duration: .95, ease: 'power3.inOut' }, 2.45)
      .to('.pb-2', { y: 0, duration: .95, ease: 'power3.inOut' }, 2.55)
      .to('.pb-1', { y: 0, duration: .95, ease: 'power3.inOut' }, 2.65);
    if (REDUCED) tl.progress(1);
  }
  $('#m-go').addEventListener('click', pourGo);
  window.__oak = { go: pourGo, state: function () { return state; }, add: function (id) { add(id); } };

  /* ---------- entrada ---------- */
  function intro() {
    document.body.classList.remove('is-loading');
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.to('#pre', { yPercent: -102, duration: .9, ease: 'power4.inOut' })
      .from('.nav', { y: -90, opacity: 0, duration: .9, ease: 'back.out(1.6)' }, .55)
      .from('.hero-h .ln-i', { yPercent: 115, duration: 1.1, stagger: .14 }, .5)
      .from('.hero-cta .btn', { y: 30, opacity: 0, duration: .8, stagger: .1 }, 1)
      .from('#hero-bowl', { y: 280, scale: .55, rotation: -12, opacity: 0, duration: 1.5, ease: 'back.out(1.4)' }, .65)
      .from('.hero-bg .float', { scale: 0, opacity: 0, duration: .9, stagger: .08, ease: 'back.out(2.4)' }, 1.1)
      .from('.hero-sticker', { scale: 0, opacity: 0, duration: 1, ease: 'back.out(2)' }, 1.2);
    setTimeout(function () { $('#pre').style.display = 'none'; }, 1400);
    setupScroll();
    ScrollTrigger.refresh();
  }
  var pc = { v: 0 }, t0 = performance.now(), nEl = $('#pre-n');
  gsap.from('.pre-logo', { scale: .6, opacity: 0, duration: .9, ease: 'back.out(2)' });
  gsap.to('.pre-logo', { y: -8, duration: .7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  (function wait() {
    var target = Math.min(100, (loaded / total) * 100), minT = Math.min(1, (performance.now() - t0) / 1300) * 100;
    var goal = Math.min(target, minT);
    pc.v += (goal - pc.v) * .18; nEl.textContent = Math.round(pc.v);
    if (pc.v > 99.2 && loaded >= total && performance.now() - t0 > 1300) { nEl.textContent = 100; setTimeout(intro, 150); return; }
    requestAnimationFrame(wait);
  })();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
