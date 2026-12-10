/* Conceito McDonald's: animações (GSAP + ScrollTrigger + Lenis) e montador de lanche */
(function () {
  'use strict';
  var D = window.MC;
  var SPLASH = 3000;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var brl = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ','); };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (REDUCED) document.documentElement.classList.add('reduced');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- preload ---------- */
  var files = ['bigmac', 'fritas', 'coca', 'casquinha', 'mcflurry', 'sundae', 'combo', 'mequibox', 'lanchefeliz', 'emo_sorriso', 'emo_amo', 'frita1', 'frita2', 'frita3', 'frita4', 'frita5', 'frita6'];
  D.MENU.forEach(function (m) { if (files.indexOf(m.img) < 0) files.push(m.img); });
  files.push(D.PAO.base.img, D.PAO.topo.img);
  D.ING.forEach(function (i) { files.push(i.img); });
  var cache = {};
  files.forEach(function (f) { var im = new Image(); im.src = 'img/' + f + '.webp'; if (im.decode) im.decode().catch(function () {}); cache[f] = im; });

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
  function sway(el, base, amp) {
    gsap.set(el, { rotation: base });
    if (REDUCED) return;
    var tw = null, on = false;
    function loop() {
      if (!on) return;
      tw = gsap.to(el, { rotation: base + rnd(-amp, amp), scaleY: rnd(.97, 1.04), duration: rnd(.9, 1.8), ease: 'sine.inOut', onComplete: loop });
    }
    // só balança quando está na tela
    new IntersectionObserver(function (e) {
      var v = e[0].isIntersecting; if (v === on) return; on = v; if (v) loop(); else if (tw) tw.kill();
    }, { rootMargin: '100px' }).observe(el.parentElement);
  }
  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg;
    gsap.killTweensOf(t);
    gsap.timeline().to(t, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2)' }).to(t, { y: 40, opacity: 0, duration: .35, ease: 'power2.in', delay: 2.2 });
  }

  /* ---------- gergelim (canvas) ---------- */
  function Embers(cv, opt) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), ps = [], run = false, last = 0, self = this, acc = 0;
    var cols = ['#FFE3A3', '#FFD36B', '#FFBC0D', '#FFF0CB'];
    this.active = opt.active !== false;
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    size(); window.addEventListener('resize', size);
    function spawn() {
      var x = opt.spawnX ? opt.spawnX(W) : Math.random() * W;
      ps.push({ x: x, y: H * rnd(.9, 1.02), vx: rnd(-24, 24), vy: -rnd(50, opt.speed || 140), r: rnd(1.3, opt.size || 3.6), life: 0, max: rnd(2, 4.6), c: cols[(Math.random() * cols.length) | 0], ph: rnd(0, 6.28), a: rnd(0, 3.14), va: rnd(-2.4, 2.4) });
    }
    function tick(t) {
      if (!run) return;
      if (!self.active && !ps.length) { ctx.clearRect(0, 0, cv.width, cv.height); run = false; return; }
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      if (self.active) { acc += dt * (opt.rate || 22); while (acc >= 1) { spawn(); acc--; } }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i]; p.life += dt;
        if (p.life > p.max || p.y < -20) { ps.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.life * 3 + p.ph) * 18) * dt; p.y += p.vy * dt;
        var a = Math.max(0, 1 - p.life / p.max);
        ctx.globalAlpha = a * .9; ctx.fillStyle = p.c;
        p.a += p.va * dt;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.5 * (.6 + a * .5), p.r * .85 * (.6 + a * .5), p.a, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    this.start = function () { if (run || REDUCED) return; run = true; last = performance.now(); requestAnimationFrame(tick); };
    this.stop = function () { run = false; };
    this.burst = function (n) { for (var i = 0; i < n; i++) spawn(); };
    new IntersectionObserver(function (e) { if (e[0].isIntersecting && self.active) self.start(); else if (!e[0].isIntersecting) self.stop(); }, { threshold: 0 }).observe(cv.parentElement || cv);
    this.size = size;
  }
  var heroEmbers = new Embers($('#cv-hero'), { rate: 9, size: 3.2, speed: 100, spawnX: function (W) { return Math.random() < .5 ? rnd(0, W * .26) : rnd(W * .74, W); } });
  $('#cv-hero').style.height = '100svh';
  var grillEmbers = new Embers($('#cv-grill'), { rate: 70, size: 4.2, speed: 360, active: false });

  /* ---------- marquees ---------- */
  var marqs = [];
  $$('.marq-t, .final-t').forEach(function (t, k) {
    t.innerHTML += t.innerHTML;
    if (REDUCED) return;
    var tw = gsap.to(t, { xPercent: -50, duration: k === 0 ? 32 : 40, ease: 'none', repeat: -1 });
    marqs.push(tw);
  });
  var boost = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { boost = Math.max(boost, Math.min(5, Math.abs(s.getVelocity()) / 500)); } });
  gsap.ticker.add(function () { boost *= .95; var ts = 1 + boost; marqs.forEach(function (m) { m.timeScale(ts); }); });

  /* ---------- decoração: caixa, copo e leques de batata ---------- */
  sway($('.hf-l img'), -9, 2.2);
  sway($('.hf-r img'), 8, 2);
  $$('.fries-fan').forEach(function (fan) {
    var right = fan.classList.contains('sf-r') || fan.classList.contains('ff-2');
    // [esquerda %, altura %, giro]
    var P = [[-4, 62, 4], [10, 86, 10], [24, 70, 15], [36, 96, 20], [50, 64, 27], [62, 74, 36], [70, 48, 46]];
    P.forEach(function (p, i) {
      var im = new Image(); im.src = 'img/frita' + (i % 6 + 1) + '.webp'; im.alt = '';
      im.style.height = p[1] + '%'; im.style.width = 'auto'; im.style.zIndex = i % 3;
      if (right) im.style.right = p[0] + '%'; else im.style.left = p[0] + '%';
      fan.appendChild(im);
      sway(im, right ? -p[2] : p[2], 4);
    });
  });
  $$('.float').forEach(function (e) {
    if (!REDUCED) gsap.to(e, { rotation: rnd(-12, 12), duration: rnd(2, 3.4), ease: 'sine.inOut', yoyo: true, repeat: -1 });
  });

  /* ---------- nav ---------- */
  var nav = $('#nav'), lastY = 0, navHidden = false;
  gsap.set(nav, { xPercent: -50 });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
    var y = s.scroll();
    // the builder fills the screen, so the nav stays out of its way
    var b = $('#builder'), br = b && b.offsetParent ? b.getBoundingClientRect() : null;
    var hide = y > 400 && (y > lastY || !!(br && br.top < 96 && br.bottom > 120));
    if (hide !== navHidden) { navHidden = hide; gsap.to(nav, { yPercent: hide ? -160 : 0, duration: .5, ease: 'power3.out', overwrite: 'auto' }); }
    lastY = y;
  } });
  $$('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href'); if (!h || h.charAt(0) !== '#') return;
      e.preventDefault();
      goTo(h, h === '#monte' || h === '#topo' ? 0 : 10);
    });
  });

  /* ---------- cursor e botoes magneticos ---------- */
  if (FINE && !REDUCED) {
    var cur = $('#cursor');
    var cx = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { cur.classList.add('on'); cx(e.clientX); cy(e.clientY); });
    document.addEventListener('pointerover', function (e) { cur.classList.toggle('big', !!e.target.closest('a,button,.car-card,.ing')); });
    $$('[data-mag]').forEach(function (b) {
      var qx = gsap.quickTo(b, 'x', { duration: .5, ease: 'elastic.out(1,.5)' }), qy = gsap.quickTo(b, 'y', { duration: .5, ease: 'elastic.out(1,.5)' });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .22); qy((e.clientY - r.top - r.height / 2) * .3); });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ---------- scroll: reveals e parallax ---------- */
  function setupScroll() {
    // hero parallax
    gsap.to('#hero-bigmac', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hf', { y: -60, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 1 } });
    gsap.to('.hero-bg .float', { y: function (i) { return (i % 2 ? -1 : 1) * (70 + i * 25); }, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 1 } });

    // titulos por palavra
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
    $$('.sec-logo').forEach(function (el) {
      gsap.from(el, { scale: 0, rotation: -40, duration: .9, ease: 'back.out(2.4)', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    // batata
    gsap.from('.fries', { y: 220, rotation: -40, scale: .7, opacity: 0, duration: 1.4, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.batata-stage', start: 'top 85%', once: true } });
    gsap.to('.fries', { rotation: 6, y: -34, ease: 'none', scrollTrigger: { trigger: '.sec-batata', start: 'top 70%', end: 'bottom top', scrub: 1 } });
    gsap.from('.sf', { yPercent: 100, duration: 1.2, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.sec-batata', start: 'top 60%', once: true } });
    gsap.from('.chips li', { scale: 0, rotation: -12, duration: .6, stagger: .1, ease: 'back.out(3)', scrollTrigger: { trigger: '.chips', start: 'top 92%', once: true } });

    // sorvete
    gsap.from('.sorv-img', { y: 160, scale: .8, rotation: 9, opacity: 0, duration: 1.3, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.sorv-art', start: 'top 80%', once: true } });
    gsap.from('.sorv-blob', { scale: .3, duration: 1.2, ease: 'elastic.out(1,.55)', scrollTrigger: { trigger: '.sorv-art', start: 'top 85%', once: true } });
    gsap.to('.sf-1', { y: -50, ease: 'none', scrollTrigger: { trigger: '.sec-sorv', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.to('.sf-2', { y: 60, ease: 'none', scrollTrigger: { trigger: '.sec-sorv', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.to('.sorv-blob', { rotation: 90, ease: 'none', scrollTrigger: { trigger: '.sec-sorv', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.to('.sorv-img', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.sec-sorv', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.from('.sec-sorv .btn', { y: 30, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.sec-sorv .btn', start: 'top 94%', once: true } });

    // ofertas
    gsap.set('.rv-c', { transition: 'none' });
    gsap.from('.rv-c', { y: 90, opacity: 0, rotation: 2, duration: 1, stagger: .14, ease: 'power3.out', scrollTrigger: { trigger: '.of-grid', start: 'top 85%', once: true }, onComplete: function () { gsap.set('.rv-c', { clearProps: 'transform,opacity,transition' }); } });

    // final
    gsap.from('.ff', { yPercent: 100, duration: 1.3, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: '.final', start: 'top 60%', once: true } });
    gsap.from('.final-in > *', { y: 50, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.final-in', start: 'top 82%', once: true } });

    // monte: flutuantes
    gsap.to('.monte-bg .float', { y: function (i) { return (i % 2 ? 1 : -1) * 90; }, ease: 'none', scrollTrigger: { trigger: '.monte', start: 'top bottom', end: 'bottom top', scrub: 1 } });

    // narrativa pinada
    if (!REDUCED) {
      var s1 = splitWords($('.st-1 span')), s2 = splitWords($('.st-2 span')), s3 = splitWords($('.st-3 span'));
      gsap.set([s2, s3], { yPercent: 118 });
      gsap.set('.st-2 img,.st-3 img', { scale: 0, rotation: -25 });
      var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: { trigger: '#story', start: 'top top', end: '+=320%', pin: '.story-pin', scrub: .7 } });
      tl.to({}, { duration: .6 })
        .to(s1, { yPercent: -118, duration: .6, stagger: .05, ease: 'power3.in' })
        .to('.story-logo', { rotationY: 360, duration: 1, ease: 'power2.inOut' }, '<')
        .set('.st-2', { opacity: 1 })
        .to(s2, { yPercent: 0, duration: .7, stagger: .06 }, '>-.05')
        .to('.st-2 img', { scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1,.5)' }, '>-.3')
        .to('.st-2 img', { rotation: 12, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' })
        .to({}, { duration: .5 })
        .to([s2, '.st-2 img'], { yPercent: -118, duration: .6, stagger: .04, ease: 'power3.in' })
        .to('.story-logo', { rotationY: 720, duration: 1, ease: 'power2.inOut' }, '<')
        .set('.st-2', { opacity: 0 })
        .set('.st-3', { opacity: 1 })
        .to(s3, { yPercent: 0, duration: .7, stagger: .05 }, '>-.05')
        .to('.st-3 img', { scale: 1, rotation: 0, duration: .9, ease: 'elastic.out(1,.45)' }, '>-.3')
        .fromTo('.st-3 b', { scale: 1 }, { scale: 1.12, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 60%' })
        .to({}, { duration: .9 });
    }
  }

  /* ---------- carrossel de hamburgueres ---------- */
  (function carousel() {
    var track = $('#car-track'), cards = [], cur = -1, ticking = false, swap = null;
    D.MENU.forEach(function (m, i) {
      var b = document.createElement('button');
      b.className = 'car-card'; b.setAttribute('aria-label', m.nome);
      b.innerHTML = '<span class="brk" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="pic"><img src="img/' + m.img + '.webp" alt="' + m.nome + '" draggable="false"></span>';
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
      var n = $('#car-nome'), d = $('#car-desc'), k = $('#car-kcal'), m = D.MENU[i];
      var put = function () { n.textContent = m.nome; d.textContent = m.frase; k.textContent = m.kcal + ' kcal'; };
      if (!animate || REDUCED) { put(); return; }
      if (swap) swap.kill();
      swap = gsap.timeline().to([n, d, k], { y: -14, opacity: 0, duration: .18, ease: 'power2.in' })
        .add(put)
        .fromTo([n, d, k], { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(2)', stagger: .06 });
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
    // arrastar com mouse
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

  /* ---------- montador ---------- */
  var ING = {}; D.ING.forEach(function (i) { ING[i.id] = i; });
  var burgerEl = $('#b-burger'), stageEl = $('#b-stage');
  var state = { items: [], closed: false, preset: null }, hist = [], uidn = 0, busy = false, els = {}, built = false;
  var priceObj = { v: D.PAO.preco };

  function mkLayer(cfg, z) {
    var wrap = document.createElement('div'); wrap.className = 'lyr'; wrap.style.width = cfg.w + 'px'; wrap.style.zIndex = z;
    var fall = document.createElement('div'); fall.className = 'fall'; fall.style.transformOrigin = '50% 100%';
    var img = new Image(); img.src = 'img/' + cfg.img + '.webp'; img.alt = ''; img.draggable = false;
    fall.appendChild(img); wrap.appendChild(fall); burgerEl.appendChild(wrap);
    return { wrap: wrap, fall: fall };
  }
  function geo() {
    var t = D.PAO.base.rise, pos = [];
    state.items.forEach(function (it) { var c = ING[it.id], b = Math.max(0, t - c.sink); pos.push(b); t = b + c.rise; });
    return { pos: pos, top: t - D.PAO.topo.sink, t: t };
  }
  function drop(e, from) {
    if (REDUCED) return;
    gsap.timeline()
      .fromTo(e.fall, { y: -(from || 560), opacity: 0, rotation: rnd(-8, 8) }, { y: 0, opacity: 1, rotation: 0, duration: .4, ease: 'power2.in' })
      .to(e.fall, { scaleY: .9, scaleX: 1.04, duration: .07, ease: 'power1.out' })
      .to(e.fall, { scaleY: 1, scaleX: 1, duration: .75, ease: 'elastic.out(1,.32)' });
    gsap.delayedCall(.4, function () {
      gsap.fromTo(burgerEl, { y: 0 }, { y: 6, duration: .07, yoyo: true, repeat: 1, ease: 'power1.out' });
      gsap.fromTo('.b-ring', { scale: .96 }, { scale: 1, duration: .6, ease: 'back.out(3)' });
    });
  }
  function kill(e, delay) {
    if (REDUCED) { e.wrap.remove(); return; }
    gsap.to(e.fall, { y: -220, rotation: rnd(-18, 18), opacity: 0, duration: .36, delay: delay || 0, ease: 'power2.in', onComplete: function () { e.wrap.remove(); } });
  }
  function fit(animate) {
    var g = geo(), H = state.closed ? g.top + D.PAO.topo.h : g.t + 90;
    var bottom = parseFloat(getComputedStyle(burgerEl).bottom) || 70;
    var availH = stageEl.clientHeight - bottom - 64;
    var s = Math.min(availH / H, stageEl.clientWidth * .84 / 414, 1.24);
    gsap.to(burgerEl, { scale: s, duration: animate && !REDUCED ? .55 : 0, ease: 'power3.out', overwrite: 'auto' });
  }
  function render() {
    var g = geo();
    if (!els.base) {
      els.base = mkLayer({ img: D.PAO.base.img, w: D.PAO.base.w }, 1);
      gsap.set(els.base.wrap, { xPercent: -50, y: 0 });
      drop(els.base, 380);
    }
    Object.keys(els).forEach(function (k) {
      if (k === 'base' || k === 'top') return;
      if (!state.items.some(function (it) { return String(it.uid) === k; })) { kill(els[k]); delete els[k]; }
    });
    state.items.forEach(function (it, i) {
      var e = els[it.uid];
      if (!e) {
        e = els[it.uid] = mkLayer(ING[it.id], i + 2);
        gsap.set(e.wrap, { xPercent: -50, x: it.jx, rotation: it.rot, y: -g.pos[i] });
        drop(e);
      } else {
        e.wrap.style.zIndex = i + 2;
        gsap.to(e.wrap, { y: -g.pos[i], duration: .5, ease: 'power3.out', overwrite: 'auto' });
      }
    });
    if (state.closed && !els.top) {
      els.top = mkLayer({ img: D.PAO.topo.img, w: D.PAO.topo.w }, 999);
      gsap.set(els.top.wrap, { xPercent: -50, y: -g.top });
      drop(els.top, 700);
    } else if (state.closed && els.top) {
      gsap.to(els.top.wrap, { y: -g.top, duration: .5, ease: 'power3.out', overwrite: 'auto' });
    } else if (!state.closed && els.top) {
      var t = els.top; delete els.top;
      if (REDUCED) t.wrap.remove(); else gsap.to(t.fall, { y: -500, opacity: 0, rotation: 10, duration: .45, ease: 'power2.in', onComplete: function () { t.wrap.remove(); } });
    }
    fit(true);
    ui();
  }
  function pushHist() { hist.push(JSON.stringify(state)); if (hist.length > 60) hist.shift(); }

  function nome() {
    var c = {}; state.items.forEach(function (i) { c[i.id] = (c[i.id] || 0) + 1; });
    var n = state.items.length;
    if (!n) return 'Seu Méqui';
    var seq = state.items.map(function (i) { return i.id; }).join();
    for (var p = 0; p < D.PRONTOS.length; p++) if (D.PRONTOS[p].camadas.join() === seq) return D.PRONTOS[p].lanche;
    var carnes = c.carne || 0;
    if (!carnes) return (c.alface || c.tomate) ? 'Méqui da Horta' : 'Méqui sem Carne';
    var base = carnes >= 3 ? 'Méqui Triplo' : carnes === 2 ? 'Méqui Duplo' : 'Méqui';
    var veg = (c.tomate || 0) + (c.alface || 0) + (c.cebola || 0) + (c.picles || 0);
    var suf = '';
    if ((c.bacon || 0) >= 2) suf = ' do Bacon';
    else if ((c.queijo || 0) >= 3) suf = ' do Queijo';
    else if (veg >= 5) suf = ' da Horta';
    else if ((c.picles || 0) >= 2) suf = ' dos Picles';
    else if (Object.keys(c).length >= 7) suf = ' Completão';
    else if (c.bacon) suf = ' com Bacon';
    else if ((c.molho || 0) >= 1) suf = ' no Molho';
    else if ((c.queijo || 0) >= 1) suf = ' com Queijo';
    else suf = ' na Chapa';
    return base + suf;
  }
  function totals() {
    var p = D.PAO.preco;
    state.items.forEach(function (i) { p += ING[i.id].preco; });
    return { price: p };
  }
  var lastName = '';
  function ui() {
    var t = totals();
    gsap.to(priceObj, { v: t.price, duration: REDUCED ? 0 : .6, ease: 'power3.out', onUpdate: function () { $('#r-price').textContent = brl(priceObj.v); } });
    $('#r-count').textContent = state.items.length;
    var nm = nome(), el = $('#r-nome');
    if (!REDUCED && nm !== lastName) gsap.killTweensOf(el);
    if (nm !== lastName) {
      lastName = nm;
      if (REDUCED) el.textContent = nm;
      else gsap.timeline().to(el, { y: -10, opacity: 0, duration: .14 }).add(function () { el.textContent = nm; }).fromTo(el, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2.5)' });
    }
    // lista
    var ol = $('#b-list'); ol.innerHTML = '';
    ol.setAttribute('data-lenis-prevent', '');
    if (!state.items.length) { var li0 = document.createElement('li'); li0.className = 'empty'; li0.textContent = 'Só o pão por enquanto. Escolha um ingrediente.'; ol.appendChild(li0); }
    for (var k = state.items.length - 1; k >= 0; k--) (function (it, idx) {
      var li = document.createElement('li');
      li.innerHTML = '<div>' + ING[it.id].nome + '<span>' + brl(ING[it.id].preco) + '</span></div><button class="rm" aria-label="Remover ' + ING[it.id].nome + '">&times;</button>';
      li.querySelector('.rm').addEventListener('click', function () {
        if (busy) return;
        if (state.closed) { toast('Abra o lanche para remover camadas.'); return; }
        pushHist(); state.items = state.items.filter(function (x) { return x.uid !== it.uid; }); render();
      });
      li.addEventListener('mouseenter', function () { var e = els[it.uid]; if (e) e.wrap.classList.add('hl'); });
      li.addEventListener('mouseleave', function () { var e = els[it.uid]; if (e) e.wrap.classList.remove('hl'); });
      ol.appendChild(li);
    })(state.items[k], k);
    // quantidades
    var q = {}; state.items.forEach(function (i) { q[i.id] = (q[i.id] || 0) + 1; });
    $$('.ing').forEach(function (b) {
      var n = q[b.dataset.id] || 0, badge = $('.q', b), was = +badge.dataset.n || 0;
      badge.textContent = n; badge.dataset.n = n;
      if (n !== was) gsap.to(badge, { scale: n ? 1 : 0, duration: REDUCED ? 0 : .35, ease: n ? 'back.out(3)' : 'power2.in' });
    });
    $('#b-close').textContent = state.closed ? 'Abrir o lanche' : 'Fechar o lanche';
    $('#b-undo').disabled = !hist.length;
    $('#b-hint').textContent = state.closed ? 'Lanche fechado. Pronto para o pedido.' : (state.items.length ? 'Cada camada cai no lugar. Remova na lista ao lado.' : 'Toque em um ingrediente para empilhar');
  }
  
  function add(id, btn) {
    if (busy) return;
    if (state.closed) { toast('O lanche está fechado. Abra para empilhar mais.'); return; }
    if (state.items.length >= D.MAX) { toast('Pilha cheia. Daqui não passa.'); return; }
    pushHist();
    var c = ING[id];
    state.items.push({ uid: ++uidn, id: id, rot: rnd(-c.rot, c.rot), jx: rnd(-c.jx, c.jx) });
    render();
    if (btn && !REDUCED) {
      gsap.fromTo(btn, { scale: .88 }, { scale: 1, duration: .55, ease: 'back.out(3)' });
      gsap.fromTo($('img', btn), { rotate: -10, y: -8 }, { rotate: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' });
    }
  }
  function pronto(p) {
    if (busy) return; busy = true; pushHist();
    state.closed = false;
    var old = state.items.length; state.items = []; render();
    var i = 0;
    setTimeout(function step() {
      if (i >= p.camadas.length) { busy = false; ui(); toast(p.nome + ' na chapa. Feche o lanche quando quiser.'); return; }
      var c = ING[p.camadas[i]]; state.items.push({ uid: ++uidn, id: c.id, rot: rnd(-c.rot, c.rot), jx: rnd(-c.jx, c.jx) });
      render(); i++; setTimeout(step, REDUCED ? 0 : 230);
    }, old ? 420 : 60);
  }

  gsap.set('.b-ring', { xPercent: -50, yPercent: -50 });
  gsap.set(burgerEl, { xPercent: -50 });
  function initUI() {
    var P = $('#b-pron');
    D.PRONTOS.forEach(function (p) {
      var b = document.createElement('button'); b.className = 'pron'; b.textContent = p.nome; b.title = p.frase;
      b.addEventListener('click', function () { pronto(p); }); P.appendChild(b);
    });
    var G = $('#b-ing');
    D.ING.forEach(function (c) {
      var b = document.createElement('button'); b.className = 'ing'; b.dataset.id = c.id;
      b.setAttribute('aria-label', 'Adicionar ' + c.nome + ', ' + brl(c.preco));
      b.innerHTML = '<span class="th"><img src="img/' + c.img + '.webp" alt="" draggable="false"></span><b>' + c.curto + '</b><small>+ ' + brl(c.preco) + '</small><span class="q" data-n="0">0</span>';
      b.addEventListener('click', function () { add(c.id, b); });
      G.appendChild(b);
    });
    $('#b-undo').addEventListener('click', function () {
      if (busy || !hist.length) return;
      state = JSON.parse(hist.pop()); render();
    });
    $('#b-clear').addEventListener('click', function () {
      if (busy || (!state.items.length && !state.closed)) return;
      pushHist(); state.items = []; state.closed = false; render();
    });
    $('#b-close').addEventListener('click', function () {
      if (busy) return;
      if (!state.closed && !state.items.length) { toast('Empilhe algo antes de fechar.'); return; }
      pushHist(); state.closed = !state.closed; render();
      if (state.closed) {
        toast(nome() + ' fechado. Amo muito tudo isso.');
        if (!REDUCED) { grillEmbers.active = true; grillEmbers.start(); grillEmbers.burst(40); setTimeout(function () { grillEmbers.active = false; }, 600); }
      }
    });
    $('#b-order').addEventListener('click', function () {
      if (!state.items.length) { toast('Monte pelo menos uma camada para pedir.'); return; }
      var t = totals(), c = {}; state.items.forEach(function (i) { c[i.id] = (c[i.id] || 0) + 1; });
      $('#o-nome').textContent = nome() + (state.closed ? '' : ' (aberto)');
      var ul = $('#o-list'); ul.innerHTML = '<li><span>' + D.PAO.nome + '</span><span>' + brl(D.PAO.preco) + '</span></li>';
      Object.keys(c).forEach(function (id) { ul.innerHTML += '<li><span>' + (c[id] > 1 ? c[id] + 'x ' : '') + ING[id].nome + '</span><span>' + brl(ING[id].preco * c[id]) + '</span></li>'; });
      $('#o-price').textContent = brl(t.price);
      var dlg = $('#order'); if (dlg.showModal) dlg.showModal(); else toast('Pedido simulado: ' + brl(t.price));
    });
    window.addEventListener('resize', function () { if (built) fit(false); });
  }
  initUI();

  /* ---------- transição: onda + muralha de McFritas ---------- */
  var started = false;
  // monta os elementos antes do clique para o primeiro quadro não pagar a decodificação
  var gWall = [], gSticks = [];
  (function buildWall() {
    var box = $('.grill-fries');
    var vw = innerWidth, n = 9;
    for (var i = 0; i < n; i++) {
      var im = new Image(); im.src = 'img/fritas.webp'; im.className = 'gf'; im.alt = '';
      var w = vw * (i % 2 ? rnd(.19, .22) : rnd(.23, .27));
      im.style.width = w + 'px'; im.style.left = ((i / (n - 1)) * vw - w / 2) + 'px'; im.style.zIndex = i % 2 ? 1 : 2;
      box.appendChild(im); gWall.push(im);
    }
    for (var k = 0; k < 28; k++) {
      var f = new Image(); f.src = 'img/frita' + (k % 6 + 1) + '.webp'; f.className = 'gfs'; f.alt = '';
      f.style.width = rnd(22, 40) + 'px'; f.style.left = rnd(0, 98) + '%';
      box.appendChild(f); gSticks.push(f);
    }
  })();
  function grillGo() {
    if (started) return; started = true;
    var intro = $('#m-intro'), grill = $('#grill'), txt = $('.grill-txt'), wave = $('.grill-wave');
    var H = innerHeight, vh = innerHeight;
    grill.style.visibility = 'visible';
    gsap.set(gWall, { y: vh * 1.1, rotation: function (i) { return (i % 2 ? 1 : -1) * rnd(4, 14); } });
    gsap.set(gSticks, { y: vh * .6, rotation: function () { return rnd(-80, 80); } });
    gsap.set(wave, { y: H * 1.05 });
    gsap.set(txt, { opacity: 1 });
    var tw = $('span', txt); gsap.set(tw, { yPercent: 70, opacity: 0, scale: .8 });
    grillEmbers.size(); grillEmbers.active = true; grillEmbers.start();
    var tl = gsap.timeline({ onComplete: function () { grill.style.visibility = 'hidden'; $('.grill-fries').innerHTML = ''; grillEmbers.active = false; } });
    tl.to('#m-go', { scale: .92, duration: .12, ease: 'power2.in' })
      .to('#m-go', { scale: 1, duration: .5, ease: 'elastic.out(1,.4)' })
      .to('.panel', { x: 5, duration: .05, repeat: 9, yoyo: true, ease: 'none' }, 0)
      .to(wave, { y: 0, duration: .85, ease: 'power3.inOut' }, .2)
      .to(gWall, { y: function (i) { return i % 2 ? -vh * rnd(.02, .08) : vh * rnd(.02, .08); }, duration: .95, stagger: { each: .05, from: 'center' }, ease: 'back.out(1.3)' }, .38)
      .to(gSticks, { y: function () { return -vh * rnd(.35, 1.05); }, rotation: '+=200', duration: 1.3, stagger: { each: .015, from: 'random' }, ease: 'power2.out' }, .45)
      .to(tw, { yPercent: 0, opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)' }, .8)
      .to('.panel', { scale: .86, opacity: 0, y: -40, duration: .4, ease: 'power3.in' }, .6)
      .add(function () {
        intro.style.display = 'none';
        var b = $('#builder'); b.hidden = false; built = true; fit(false);
        render();
        ScrollTrigger.refresh();
        if (lenis) { lenis.resize(); lenis.scrollTo(b, { offset: -24, immediate: true, force: true }); } else b.scrollIntoView();
      }, 1.55)
      .to(tw, { yPercent: -90, opacity: 0, duration: .4, ease: 'power3.in' }, 2)
      .to(gWall, { y: -vh * 1.5, duration: .85, stagger: { each: .035, from: 'edges' }, ease: 'power2.in' }, 2.05)
      .to(gSticks, { y: -vh * 1.6, duration: .7, ease: 'power2.in' }, 2.05)
      .to(wave, { y: -H * 1.4, duration: .85, ease: 'power3.inOut' }, 2.3)
      .add(function () {
        gsap.fromTo('.b-top > *, .b-box', { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .07, ease: 'power3.out' });
        gsap.fromTo('.b-stage', { scale: .9, opacity: 0, rotation: -2 }, { scale: 1, opacity: 1, rotation: 0, duration: 1, ease: 'back.out(1.5)' });
      }, 2.5);
    if (REDUCED) tl.progress(1);
  }
  $('#m-go').addEventListener('click', grillGo);
  window.__mc = { grillGo: grillGo, state: function () { return state; } };

  /* ---------- entrada ---------- */
  function intro() {
    document.body.classList.remove('is-loading');
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.to('#pre', { yPercent: -102, duration: .9, ease: 'power4.inOut' })
      .from('.nav', { y: -90, opacity: 0, duration: .9, ease: 'back.out(1.6)' }, .55)
      .from('.hero-h .ln-i', { yPercent: 115, duration: 1.1, stagger: .14 }, .5)
      .from('.hero-cta .btn', { y: 30, opacity: 0, duration: .8, stagger: .1 }, 1)
      .from('#hero-bigmac', { y: 260, scale: .55, rotation: -10, opacity: 0, duration: 1.5, ease: 'back.out(1.4)' }, .65)
      .from('.hf', { yPercent: 125, duration: 1.4, stagger: .12, ease: 'power3.out' }, .6)
      .from('.hero-bg .float', { scale: 0, opacity: 0, rotation: -60, duration: .9, stagger: .08, ease: 'back.out(2.4)' }, 1.1)
      .from('.hero-sticker', { scale: 0, rotation: -80, duration: 1, ease: 'back.out(2)' }, 1.2);
    setTimeout(function () { $('#pre').style.display = 'none'; }, 1400);
    setupScroll();
    ScrollTrigger.refresh();
  }
  /* splash de 3 s exatos, contados a partir do primeiro quadro desenhado */
  var nEl = $('#pre-n'), t0 = 0;
  gsap.from('.pre-logo', { scale: 0, rotation: -30, duration: .9, ease: 'back.out(2)' });
  gsap.to('.pre-logo', { y: -12, duration: .6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  requestAnimationFrame(function (start) {
    t0 = performance.now(); window.__splashStart = t0;
    (function count() {
      var k = Math.min(1, (performance.now() - t0) / (SPLASH - 150));
      nEl.textContent = Math.round(100 * (1 - Math.pow(1 - k, 1.8)));
      if (k < 1) requestAnimationFrame(count);
    })();
    setTimeout(function () { window.__splashEnd = performance.now(); intro(); }, SPLASH);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
