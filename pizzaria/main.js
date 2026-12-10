/* Slice Pizzaria: interações, scroll e montador */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var isMobile = function () { return matchMedia('(max-width:860px)').matches; };
  if (reduce) document.documentElement.classList.add('reduced');

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  function scrollToEl(target, offset) {
    var el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: offset || 0, duration: 1.8, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- Split de palavras ---------- */
  function splitWords(el, mask) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = mask ? 'w' : 'mw';
            if (mask) { var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = p; w.appendChild(wi); }
            else w.textContent = p;
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    return el;
  }

  /* ---------- Preloader ---------- */
  var plNum = $('#plNum'), plBar = $('#plBar');
  function setCount(v) { plNum.textContent = Math.round(v); plBar.style.transform = 'scaleX(' + (v / 100) + ')'; }
  var cnt = { v: 0 };
  gsap.set('[data-hero]', { opacity: 0, y: 30 });
  gsap.set('.hero-h .ln i', { yPercent: 115 });
  gsap.set('#nav', { yPercent: -100 });
  gsap.set('.hero-foot', { opacity: 0 });
  var glP = (window.SliceGL ? SliceGL.load() : Promise.resolve()).catch(function () { document.documentElement.classList.add('no-gl'); });
  var firstTween = gsap.to(cnt, { v: 88, duration: 1.5, ease: 'power2.out', onUpdate: function () { setCount(cnt.v); } });
  var timeout = new Promise(function (r) { setTimeout(r, 7000); });
  Promise.all([Promise.race([glP, timeout]), document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 1500); })]).then(function () {
    firstTween.kill();
    gsap.to(cnt, { v: 100, duration: .4, ease: 'power1.out', onUpdate: function () { setCount(cnt.v); }, onComplete: leave });
  });

  function leave() {
    var tl = gsap.timeline({ onComplete: function () { var p = $('#preloader'); p.parentNode.removeChild(p); } });
    tl.to('.preloader > *', { yPercent: -40, opacity: 0, duration: .6, stagger: .05, ease: 'power3.in' })
      .to('#preloader', { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.15')
      .add(function () {
        document.body.classList.remove('is-loading');
        if (lenis) lenis.start();
        ScrollTrigger.refresh();
        heroIntro();
      }, '-=.65');
  }

  function heroIntro() {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (window.SliceGL && SliceGL.hero) {
      var U = SliceGL.hero.U.uIntro; tl.to(U, { value: 1, duration: 2, ease: 'power2.inOut' }, 0);
    }
    tl.to('.hero-h .ln i', { yPercent: 0, duration: 1.3, stagger: .13, ease: 'expo.out' }, .15)
      .to('[data-hero="up"]', { opacity: 1, y: 0, duration: 1, stagger: .1 }, .5)
      .to('.hero-foot', { opacity: 1, duration: 1 }, 1)
      .to('#nav', { yPercent: 0, duration: 1, ease: 'expo.out' }, .7);
  }

  /* ---------- Barra de progresso, nav ---------- */
  var prog = $('#progress'), nav = $('#nav'), lastY = 0;
  function onScroll(y) {
    var max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    nav.classList.toggle('stuck', y > 40);
    var down = y > lastY && y > 700;
    if (!$('#links').classList.contains('open')) nav.classList.toggle('hide', down && !document.body.classList.contains('is-loading'));
    lastY = y;
  }
  if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
  else addEventListener('scroll', function () { onScroll(scrollY); }, { passive: true });

  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = $(id); if (!t) return;
      e.preventDefault();
      closeMenu();
      scrollToEl(t);
    });
  });
  var burger = $('#burger'), links = $('#links');
  function closeMenu() { links.classList.remove('open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); }
  burger.addEventListener('click', function () {
    var o = links.classList.toggle('open'); burger.classList.toggle('open', o); burger.setAttribute('aria-expanded', o);
    if (lenis) o ? lenis.stop() : lenis.start();
  });
  $('#toTop').addEventListener('click', function (e) { e.preventDefault(); if (lenis) lenis.scrollTo(0, { duration: 2 }); else scrollTo(0, 0); });

  ['ritual', 'cardapio', 'monte', 'forno', 'entrega'].forEach(function (id) {
    ScrollTrigger.create({
      trigger: '#' + id, start: 'top 55%', end: 'bottom 45%',
      onToggle: function (s) { var a = $('.links a[href="#' + id + '"]'); if (a) a.classList.toggle('active', s.isActive); }
    });
  });

  /* ---------- Cursor, magnéticos ---------- */
  if (canHover) {
    document.body.classList.add('has-cursor');
    var cur = $('#cursor'), lbl = $('#cursorLabel');
    var cx = gsap.quickTo(cur, 'x', { duration: .18, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .18, ease: 'power3' });
    gsap.set(cur, { x: -100, y: -100 });
    addEventListener('pointermove', function (e) { cx(e.clientX); cy(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('a,button,.chip,[data-cursor]') : null;
      cur.classList.toggle('hov', !!t);
      var l = t && t.getAttribute('data-cursor');
      cur.classList.toggle('lbl', !!l); if (l) lbl.textContent = l;
    });
    $$('.mag').forEach(function (el) {
      var qx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), qy = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        qx((e.clientX - (r.left + r.width / 2)) * .3); qy((e.clientY - (r.top + r.height / 2)) * .35);
      });
      el.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ---------- Carrinho ---------- */
  var cartN = 0, cartEl = $('#cart'), cartB = $('#cartN');
  function addCart(n) {
    cartN += n; cartB.textContent = cartN;
    cartEl.classList.add('bump'); setTimeout(function () { cartEl.classList.remove('bump'); }, 350);
  }
  $$('.add').forEach(function (b) {
    b.addEventListener('click', function () {
      addCart(1); b.classList.add('ok'); var o = b.textContent; b.textContent = 'Adicionado';
      setTimeout(function () { b.classList.remove('ok'); b.textContent = o; }, 1300);
    });
  });

  /* ---------- Scroll: reveals ---------- */
  if (!reduce) {
    $$('[data-split]').forEach(function (el) {
      splitWords(el, true);
      gsap.from($$('.wi', el), { yPercent: 115, duration: 1.1, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    $$('[data-reveal]').forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
  }

  // manifesto
  (function () {
    var el = $('#maniText'); splitWords(el, false);
    var ws = $$('.mw', el);
    var hot = /^(fogo|noventa|segundos|cinquenta|graus|dois|dias)/i;
    ws.forEach(function (w) { if (hot.test(w.textContent)) w.style.color = '#f26a1b'; });
    if (reduce) { ws.forEach(function (w) { w.style.opacity = 1; }); return; }
    gsap.to(ws, { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 55%', scrub: true } });
  })();

  // hero sai
  if (!reduce) {
    gsap.to('.hero-in', { y: -90, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '70% top', scrub: true } });
    gsap.to('.hero-foot', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '10% top', end: '40% top', scrub: true } });
  }

  /* ---------- RITUAL ---------- */
  (function () {
    var slides = $$('.r-slide'), dots = $$('#rDots i'), numEl = $('#rStepNum'), line = $('#rLine'), hint = $('.r-hint');
    slides.forEach(function (s) { splitWords($('h2', s), true); });
    var TH = [0, .14, .36, .54, .78], cur = 0;
    var swap = gsap.timeline();
    function setStage(i) {
      if (i === cur) return;
      var from = slides[cur], to = slides[i], dir = i > cur ? 1 : -1; cur = i;
      swap.kill(); swap = gsap.timeline();
      slides.forEach(function (s, k) { if (k !== i && k !== slides.indexOf(from)) s.classList.remove('on'); });
      swap.to($$('.wi', from), { yPercent: -115 * dir, duration: .45, ease: 'power3.in', stagger: .02 })
        .to($('p', from), { opacity: 0, duration: .25 }, 0)
        .add(function () { from.classList.remove('on'); to.classList.add('on'); }, .42)
        .fromTo($$('.wi', to), { yPercent: 115 * dir }, { yPercent: 0, duration: .9, ease: 'expo.out', stagger: .04 }, .42)
        .fromTo($('p', to), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }, .6);
      numEl.textContent = '0' + (i + 1);
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    }
    ScrollTrigger.create({
      trigger: '#ritual', start: 'top top', end: isMobile() ? '+=420%' : '+=520%', pin: '#ritualStage', scrub: true, anticipatePin: 1,
      onUpdate: function (self) {
        var p = self.progress;
        if (window.SliceGL && SliceGL.ritual) SliceGL.ritual.target = p;
        var i = 0; for (var k = 0; k < TH.length; k++) if (p >= TH[k]) i = k;
        setStage(i);
        line.style.transform = 'scaleX(' + p + ')';
        hint.style.opacity = p > .02 ? 0 : 1;
      }
    });
  })();

  /* ---------- Marquees reagem à velocidade ---------- */
  if (lenis && !reduce) {
    var anims = [], v = 1;
    setTimeout(function () { $$('.mq-track').forEach(function (t) { var a = t.getAnimations()[0]; if (a) anims.push(a); }); }, 500);
    lenis.on('scroll', function (e) { v += (Math.min(5, 1 + Math.abs(e.velocity) * .35) - v) * .2; anims.forEach(function (a) { a.playbackRate = v; }); });
  }

  /* ---------- MENU horizontal ---------- */
  ScrollTrigger.matchMedia({
    '(min-width:861px)': function () {
      var track = $('#menuTrack'), bar = $('#menuBar');
      var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
      var tw = gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: {
          trigger: '#menuPin', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (s) { bar.style.transform = 'scaleX(' + s.progress + ')'; }
        }
      });
      $$('.m-img img').forEach(function (img) {
        gsap.fromTo(img, { xPercent: -3.5 }, { xPercent: 3.5, ease: 'none', scrollTrigger: { trigger: img.closest('.m-card'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
      gsap.from('.m-card', { y: 60, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '#menuPin', start: 'top 70%', once: true } });
    }
  });

  /* ---------- MONTE A SUA ---------- */
  (function () {
    var cv = $('#buildCanvas'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    var base = 'img/new/';
    var names = { sauce: 'disc_sauce', cheese: 'disc_cheese' };
    var TYPES = {
      pep: { files: 6, pre: 'sp_pep', n: 9, size: 112 },
      mush: { files: 4, pre: 'sp_mush', n: 6, size: 118 },
      bacon: { files: 3, pre: 'sp_bacon', n: 4, size: 230 },
      olive: { files: 6, pre: 'sp_olive', n: 10, size: 66 },
      onion: { files: 5, pre: 'sp_onion', n: 6, size: 118 },
      basil: { files: 3, pre: 'sp_basil', n: 7, size: 130 }
    };
    var imgs = {}, loaded = 0, total = 2;
    function ld(src, cb) { var im = new Image(); im.onload = function () { cb(im); }; im.src = base + src + '.webp'; return im; }
    imgs.sauce = ld(names.sauce, done); imgs.cheese = ld(names.cheese, done);
    Object.keys(TYPES).forEach(function (k) {
      var T = TYPES[k]; T.imgs = []; total += T.files;
      for (var i = 0; i < T.files; i++) T.imgs.push(ld(T.pre + i, done));
    });
    function done() { loaded++; if (loaded >= total) { place(); started = true; draw(); } }

    // posições sem sobreposição
    var items = [], started = false;
    function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
    function place() {
      var r = rnd(97), placed = [], R = 840 / 2 * .70;
      ['bacon', 'pep', 'mush', 'onion', 'olive', 'basil'].forEach(function (k) {
        var T = TYPES[k];
        for (var i = 0; i < T.n; i++) {
          var best = null, bestD = -1e9;
          for (var tries = 0; tries < 60; tries++) {
            var a = r() * 6.283, d = Math.sqrt(r()) * R * (k === 'bacon' ? .8 : 1), x = Math.cos(a) * d, y = Math.sin(a) * d, md = 1e9;
            placed.forEach(function (p) { md = Math.min(md, Math.hypot(p.x - x, p.y - y) - (p.rad + T.size * .5) * .62); });
            if (md > bestD) { bestD = md; best = { x: x, y: y }; if (md > 6) break; }
          }
          placed.push({ x: best.x, y: best.y, rad: T.size * .5 });
          var im = T.imgs[i % T.imgs.length];
          items.push({ type: k, x: best.x, y: best.y, rot: r() * 6.283, s: .9 + r() * .2, img: im, a: 0, size: T.size });
        }
      });
    }

    var state = { size: 38, scale: .72, base: 'trad', tops: {}, rot: 0, sc: .72 };
    var FILT = { trad: 'none', int: 'brightness(.82) sepia(.25) saturate(1.05)', sg: 'brightness(1.1) saturate(.82)' };
    var visible = false;
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(cv);

    function draw() {
      if (!started) return;
      ctx.clearRect(0, 0, W, H);
      var S = 840;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(state.sc, state.sc);
      // sombra
      var g = ctx.createRadialGradient(0, 14, S * .3, 0, 14, S * .56);
      g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 14, S * .56, 0, 6.283); ctx.fill();
      ctx.rotate(state.rot);
      ctx.filter = FILT[state.base];
      ctx.drawImage(imgs.sauce, -S / 2, -S / 2, S, S);
      ctx.drawImage(imgs.cheese, -S / 2, -S / 2, S, S);
      ctx.filter = 'none';
      for (var i = 0; i < items.length; i++) {
        var it = items[i]; if (it.a <= .001) continue;
        var a = it.a, sz = it.size * it.s * Math.min(1.15, a + (1 - a) * 1.5) * (a < 1 ? 1 : 1);
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 2.2);
        ctx.translate(it.x, it.y - (1 - a) * 120);
        ctx.rotate(it.rot + (1 - a) * 1.1);
        var ar = it.img.naturalWidth / it.img.naturalHeight;
        ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8 * a; ctx.shadowOffsetY = 3;
        ctx.drawImage(it.img, -sz / 2, -sz / ar / 2, sz, sz / ar);
        ctx.restore();
      }
      ctx.restore();
    }
    gsap.ticker.add(function () { if (visible) { if (!reduce) state.rot += .0012; draw(); } });

    function toggleTop(k, on) {
      var arr = items.filter(function (i) { return i.type === k; });
      state.tops[k] = on;
      gsap.to(arr, { a: on ? 1 : 0, duration: on ? .75 : .3, ease: on ? 'back.out(1.5)' : 'power2.in', stagger: on ? { each: .05, from: 'random' } : .01, overwrite: 'auto', onUpdate: function () { if (reduce) draw(); } });
    }

    var NAMES = { pep: 'pepperoni', mush: 'cogumelos', bacon: 'bacon', olive: 'azeitona', onion: 'cebola roxa', basil: 'manjericão' };
    var SZ = { 38: 'Média', 48: 'Grande', 58: 'Gigante' }, BS = { trad: 'massa tradicional', int: 'massa integral', sg: 'massa sem glúten' };
    var totalEl = $('#total'), summ = $('#bSummary'), tot = { v: 38 };
    function recalc() {
      var topsOn = Object.keys(state.tops).filter(function (k) { return state.tops[k]; });
      var price = state.size + (+$('[data-group="base"] .chip.on').dataset.p) + topsOn.length * 5;
      gsap.to(tot, { v: price, duration: .7, ease: 'power3.out', overwrite: true, onUpdate: function () { totalEl.textContent = 'R$ ' + Math.round(tot.v); } });
      summ.textContent = SZ[state.size] + ', ' + BS[state.base] + (topsOn.length ? ', ' + topsOn.map(function (k) { return NAMES[k]; }).join(', ') : ', só queijo e molho');
    }
    $$('.chips').forEach(function (grp) {
      var multi = grp.classList.contains('multi'), name = grp.dataset.group;
      $$('.chip', grp).forEach(function (c) {
        c.addEventListener('click', function () {
          if (multi) {
            var on = c.classList.toggle('on'); c.setAttribute('aria-pressed', on);
            toggleTop(c.dataset.v, on);
          } else {
            $$('.chip', grp).forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-checked', 'false'); });
            c.classList.add('on'); c.setAttribute('aria-checked', 'true');
            if (name === 'size') { state.size = +c.dataset.p; gsap.to(state, { sc: +c.dataset.v, duration: .9, ease: 'elastic.out(1,.7)', onUpdate: function () { if (reduce) draw(); } }); }
            if (name === 'base') { state.base = c.dataset.v; gsap.fromTo(state, { rot: state.rot }, { rot: state.rot + 1.2, duration: 1, ease: 'power3.out' }); }
          }
          recalc();
        });
      });
    });
    recalc();
    $('#orderBuild').addEventListener('click', function () {
      addCart(1); var b = this, s = $('span', b), o = s.textContent; s.textContent = 'Adicionado ao pedido';
      setTimeout(function () { s.textContent = o; }, 1500);
    });
    // inclinação com o mouse
    if (canHover && !reduce) {
      var vis = $('#buildVisual'), qrx = gsap.quickTo(cv, 'rotationX', { duration: .8, ease: 'power3' }), qry = gsap.quickTo(cv, 'rotationY', { duration: .8, ease: 'power3' });
      gsap.set(cv, { transformPerspective: 1000 });
      vis.addEventListener('pointermove', function (e) { var r = vis.getBoundingClientRect(); qry(((e.clientX - r.left) / r.width - .5) * 14); qrx(-((e.clientY - r.top) / r.height - .5) * 14); });
      vis.addEventListener('pointerleave', function () { qrx(0); qry(0); });
    }
    if (!reduce) {
      gsap.from(cv, { scale: .8, opacity: 0, rotate: -12, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#buildVisual', start: 'top 80%', once: true } });
      gsap.from('.b-glow', { opacity: 0, scale: .6, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: '#buildVisual', start: 'top 80%', once: true } });
    }
    // pré-seleciona para dar vida na primeira visão
    var firstDone = false;
    ScrollTrigger.create({ trigger: '#buildVisual', start: 'top 60%', once: true, onEnter: function () {
      if (firstDone) return; firstDone = true;
      setTimeout(function () { var c = $('.chip[data-v="basil"]'); if (c && !c.classList.contains('on')) c.click(); }, 700);
    } });
  })();

  /* ---------- FORNO ---------- */
  $$('[data-count]').forEach(function (el) {
    var target = +el.dataset.count, suf = el.dataset.suf || '', o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
      gsap.to(o, { v: target, duration: reduce ? .01 : 2.2, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
    } });
  });
  if (!reduce) {
    gsap.from('.stats li', { y: 40, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 92%', once: true } });
    gsap.fromTo('.craft-img img', { yPercent: -6 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.craft-img', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.craft-list li', { x: 40, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.craft-list', start: 'top 88%', once: true } });
  }

  /* ---------- ENTREGA ---------- */
  (function () {
    var SCH = { 0: [17 * 60, 23 * 60], 1: [18 * 60, 23.5 * 60], 2: [18 * 60, 23.5 * 60], 3: [18 * 60, 23.5 * 60], 4: [18 * 60, 23.5 * 60], 5: [18 * 60, 24.5 * 60], 6: [18 * 60, 24.5 * 60] };
    function fmt(m) { m = m % 1440; var h = Math.floor(m / 60), mm = Math.round(m % 60); return h + 'h' + (mm ? String(mm).padStart(2, '0') : ''); }
    var now = new Date(), d = now.getDay(), m = now.getHours() * 60 + now.getMinutes();
    var st = $('#dStatus'), txt = $('span', st);
    $$('#dHours li').forEach(function (li) { if (+li.dataset.d === d) li.classList.add('today'); });
    var prev = SCH[(d + 6) % 7], t = SCH[d];
    if (m >= t[0] && m < t[1]) { st.classList.add('open'); txt.textContent = 'Aberto agora, fecha às ' + fmt(t[1]); }
    else if (prev[1] > 1440 && m + 1440 < prev[1]) { st.classList.add('open'); txt.textContent = 'Aberto agora, fecha às ' + fmt(prev[1]); }
    else if (m < t[0]) { st.classList.add('closed'); txt.textContent = 'Fechado, abrimos hoje às ' + fmt(t[0]); }
    else { st.classList.add('closed'); txt.textContent = 'Fechado, abrimos amanhã às ' + fmt(SCH[(d + 1) % 7][0]); }

    var route = $('#route'), rider = $('#rider'), len = route.getTotalLength(), o = { p: 0 };
    function put() { var pt = route.getPointAtLength(o.p * len); rider.setAttribute('cx', pt.x); rider.setAttribute('cy', pt.y); }
    put();
    if (!reduce) {
      gsap.to(o, { p: 1, duration: 4.5, ease: 'power1.inOut', repeat: -1, repeatDelay: .6, onUpdate: put });
      $$('.ring').forEach(function (r, i) {
        gsap.from(r, { scale: 0, transformOrigin: '320px 260px', duration: 1.6, delay: i * .2, ease: 'expo.out', scrollTrigger: { trigger: '#dMap', start: 'top 80%', once: true } });
      });
    }
  })();

  /* ---------- DEPOIMENTOS ---------- */
  (function () {
    var qs = $$('.q'), dots = $$('#qDots button'), prog = $('#qProg'), cur = 0, timer = null, DUR = 6.5, busy = false;
    qs.forEach(function (q) { splitWords($('p', q), true); });
    var ptw;
    function run() {
      if (ptw) ptw.kill();
      if (reduce) return;
      gsap.set(prog, { scaleX: 0 });
      ptw = gsap.to(prog, { scaleX: 1, duration: DUR, ease: 'none', onComplete: function () { go((cur + 1) % qs.length); } });
    }
    function go(i) {
      if (i === cur || busy) return; busy = true;
      var from = qs[cur], to = qs[i]; cur = i;
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      var tl = gsap.timeline({ onComplete: function () { busy = false; } });
      tl.to($$('.wi', from), { yPercent: -115, duration: .5, stagger: .012, ease: 'power3.in' })
        .to($('footer', from), { opacity: 0, duration: .3 }, 0)
        .add(function () { from.classList.remove('on'); to.classList.add('on'); })
        .fromTo($$('.wi', to), { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: .02, ease: 'expo.out' })
        .fromTo($('footer', to), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }, '-=.7');
      run();
    }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
    ScrollTrigger.create({ trigger: '#qStage', start: 'top 85%', end: 'bottom 10%', onEnter: run, onEnterBack: run, onLeave: function () { ptw && ptw.pause(); }, onLeaveBack: function () { ptw && ptw.pause(); } });
    if (!reduce) gsap.from('.q-mark', { scale: .6, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#qStage', start: 'top 85%', once: true } });
  })();

  /* ---------- GALERIA ---------- */
  if (!reduce) {
    $$('.g-col').forEach(function (col) {
      var sp = parseFloat(col.dataset.speed) * (isMobile() ? .45 : 1);
      gsap.fromTo(col, { y: -sp * 400 }, { y: sp * 400, ease: 'none', scrollTrigger: { trigger: '.g-cols', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.g-it', { opacity: 0, scale: .94, duration: 1.1, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.g-cols', start: 'top 85%', once: true } });
    gsap.from('.foot-word', { yPercent: 35, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.foot-word', start: 'top 100%', once: true } });
  }

  /* ---------- Newsletter ---------- */
  $('#news').addEventListener('submit', function (e) {
    e.preventDefault(); this.hidden = true; $('#newsOk').hidden = false;
  });

  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
