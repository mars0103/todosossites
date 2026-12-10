(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var isM = window.innerWidth < 861;
  var TS = window.ToothScene;
  gsap.registerPlugin(ScrollTrigger);

  /* reload ao cruzar o breakpoint */
  var rzT; window.addEventListener('resize', function () {
    clearTimeout(rzT); rzT = setTimeout(function () { if ((window.innerWidth < 861) !== isM) location.reload(); }, 250);
  });

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  function scrollToEl(sel) {
    var el = typeof sel === 'string' ? $(sel) : sel; if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: sel === '#topo' ? 0 : -10, duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else el.scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- split de texto por palavras (mantém <em>) ---------- */
  function splitWords(el, cls) {
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    }
    walk(el);
    return $$('.wi', el);
  }

  /* ---------- contadores ---------- */
  function fmt(v, dec, sep) {
    return v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: !!sep || v >= 10000 });
  }
  function runCounter(el) {
    var to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), sep = el.dataset.sep;
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(o.v, dec, sep); } });
  }

  /* ---------- preloader e entrada ---------- */
  var pre = $('#pre'), preNum = $('#preNum');
  var h1i = $$('.hli'), hEls = $$('[data-h]');
  gsap.set(h1i, { yPercent: 115 });
  gsap.set(hEls, { opacity: 0, y: 26 });
  $$('.cnt', $('.hero')).forEach(function (c) { c.textContent = fmt(0, +(c.dataset.dec || 0), c.dataset.sep); });

  function intro() {
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (TS) {
      tl.from(TS.rig, { s: 0.35, ry: -2.6, py: -0.35, duration: 2.6, ease: 'power4.out' }, 0);
      TS.boost(2.5);
    }
    tl.to(h1i, { yPercent: 0, duration: 1.4, stagger: 0.14 }, 0.1)
      .to(hEls, { opacity: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.5)
      .add(function () { $$('.cnt', $('.hero')).forEach(runCounter); }, 0.7);
    gsap.from('.nav', { y: -40, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.4, clearProps: 'transform,opacity' });
  }
  function finishPre() {
    if (lenis) lenis.start();
    var tl = gsap.timeline({ onComplete: function () { pre.remove(); } });
    tl.to('.pre-inner', { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' })
      .to('.pre-curtain.c1', { yPercent: -101, duration: 1.1, ease: 'expo.inOut' }, 0.25)
      .to('.pre-curtain.c2', { yPercent: 101, duration: 1.1, ease: 'expo.inOut' }, 0.25)
      .add(intro, 0.55);
  }
  if (reduce) { pre.remove(); gsap.set(h1i, { yPercent: 0 }); gsap.set(hEls, { opacity: 1, y: 0 }); $$('.cnt', $('.hero')).forEach(function (c) { c.textContent = fmt(parseFloat(c.dataset.to), +(c.dataset.dec || 0), c.dataset.sep); }); }
  else {
    var pc = { v: 0 };
    gsap.to('.pre-tooth .pt', { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' });
    gsap.to(pc, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: function () { preNum.textContent = Math.round(pc.v); }, onComplete: finishPre });
  }

  /* ---------- cursor ---------- */
  if (fine) {
    var cur = $('#cur'), dot = $('.cur-dot'), ring = $('.cur-ring'), lbl = $('#curLbl');
    var dx = gsap.quickSetter(dot, 'x', 'px'), dy = gsap.quickSetter(dot, 'y', 'px');
    var rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cur],a,button,summary,select,input,.t-card') : null;
      cur.classList.remove('is-link', 'is-label');
      if (!t) return;
      if (t.dataset.cur) { lbl.textContent = t.dataset.cur; cur.classList.add('is-label'); }
      else cur.classList.add('is-link');
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (fine && !reduce) {
    $$('.mag').forEach(function (b) {
      var inner = b.querySelector('span');
      var qx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'elastic.out(1,.6)' }), qy = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'elastic.out(1,.6)' });
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        qx((e.clientX - r.left - r.width / 2) * 0.28); qy((e.clientY - r.top - r.height / 2) * 0.35);
      });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ---------- nav ---------- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#links'), lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max', onUpdate: function (self) {
      var y = self.scroll();
      nav.classList.toggle('is-solid', y > 40);
      nav.classList.toggle('is-hide', y > 500 && y > lastY + 4 && !links.classList.contains('open'));
      if (y < lastY - 4) nav.classList.remove('is-hide');
      lastY = y;
    }
  });
  function closeMenu() { links.classList.remove('open'); nav.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); }
  burger.addEventListener('click', function () {
    var o = !links.classList.contains('open');
    links.classList.toggle('open', o); nav.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o);
    if (lenis) o ? lenis.stop() : lenis.start();
  });
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href'); if (h.length < 2) return;
      e.preventDefault(); closeMenu(); scrollToEl(h);
    });
  });

  /* ---------- poses do dente e scroll ---------- */
  if (TS) {
    var P = isM ?
      { H: { px: 0.0, py: 0.52, s: 0.66, ry: 0, rx: 0.12 }, M: { px: 0.0, py: 0.6, s: 0.5, ry: 2.4, rx: 0.2 }, S: { px: 0.0, py: 0.5, s: 0.72, ry: 4.4, rx: 0.1 }, X: { px: 0.0, py: 1.6, s: 0.4, ry: 4.4, rx: 0.1 } } :
      { H: { px: 0.42, py: 0, s: 1.0, ry: 0, rx: 0.12 }, M: { px: -0.66, py: 0.02, s: 1.0, ry: 2.4, rx: 0.2 }, S: { px: 0.42, py: 0, s: 1.14, ry: 4.4, rx: 0.1 }, X: { px: 0.42, py: 1.7, s: 0.5, ry: 4.4, rx: 0.1 } };
    Object.assign(TS.rig, P.H);
    var ez = { ease: 'none', immediateRender: false };
    gsap.fromTo(TS.rig, Object.assign({}, P.H), Object.assign({}, P.M, ez, { scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.8 } }));
    gsap.fromTo(TS.rig, Object.assign({}, P.M), Object.assign({}, P.S, ez, { scrollTrigger: { trigger: '#manifesto', start: 'top top', end: 'bottom top', scrub: 0.8 } }));
    if (window.scrollY > innerHeight * 6) TS.pause();
  }

  /* ---------- manifesto: palavras acendem no scroll ---------- */
  (function () {
    var el = $('#maniText'); var words = el.textContent.trim().split(/\s+/); el.textContent = '';
    words.forEach(function (w, i) { var s = document.createElement('span'); s.className = 'mw'; s.textContent = w + (i < words.length - 1 ? ' ' : ''); el.appendChild(s); });
    gsap.to($$('.mw', el), { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: 0.6 } });
    gsap.from('.mani-facts li', { y: 40, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.mani-facts', start: 'top 88%' } });
  })();

  /* ---------- sequência pinned dos estados ---------- */
  (function () {
    var texts = $$('.st-t'), rail = $$('#stRail li'), num = $('#stNum'), cur = 0;
    var bg = ['#EFE7D6', '#F2F1EA', '#E7F5F2', '#D9F0EC'];
    texts.forEach(function (t, i) { if (i) gsap.set(t, { opacity: 0 }); });
    function go(i) {
      if (i === cur) return;
      var from = texts[cur], to = texts[i], dir = i > cur ? 1 : -1; cur = i;
      gsap.killTweensOf([from, to]);
      gsap.to(from, { opacity: 0, y: -28 * dir, duration: 0.35, ease: 'power2.in', onComplete: function () { from.classList.remove('is-on'); } });
      to.classList.add('is-on');
      gsap.fromTo(to, { opacity: 0, y: 34 * dir }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', delay: 0.25 });
      gsap.fromTo($$('h2,p,.chip', to), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out', delay: 0.3 });
      gsap.fromTo(num, { yPercent: 70 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', onStart: function () { num.textContent = '0' + (i + 1); } });
      rail.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.classList.toggle('is-done', k < i); });
      gsap.to(document.body, { '--stage': bg[i], duration: 1.2, ease: 'power2.out' });
      if (TS) TS.setState(i);
    }
    ScrollTrigger.create({
      trigger: '#stPin', start: 'top top', end: '+=' + (isM ? 260 : 340) + '%', pin: true, scrub: true,
      onEnter: function () { gsap.to(document.body, { '--stage': bg[cur], duration: 1, overwrite: 'auto' }); },
      onLeaveBack: function () { gsap.to(document.body, { '--stage': '#F5F3EE', duration: 1 }); },
      onUpdate: function (self) {
        var p = self.progress; go(Math.min(3, Math.floor(p * 4 - 0.0001 + (p >= 1 ? 0.0001 : 0))));
        if (TS) TS.rig.ry = (isM ? 4.4 : 4.4) + p * 5.2;
      }
    });
    if (TS) { TS.rig.spin = 0.6; }
  })();

  /* ---------- reveals de título ---------- */
  $$('.split').forEach(function (h) {
    var ws = splitWords(h); gsap.set(ws, { yPercent: 112 });
    ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: function () { gsap.to(ws, { yPercent: 0, duration: 1.2, stagger: 0.045, ease: 'expo.out' }); } });
  });
  $$('.eyebrow, .head-p, .lead-r, .tech-p, .quiz-intro > p:not(.eyebrow), .faq-head > p:not(.eyebrow), .book-copy > p:not(.eyebrow), address, .hours, .book-list, .specs li, .ba-meta div, .bio, .foot-lead, .map-info .btn, .tp-intro p:not(.eyebrow)').forEach(function (el) {
    if (el.closest('.hero') || el.closest('.st-copy') || el.closest('.mani-grid')) return;
    gsap.from(el, { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  $$('.specs .cnt').forEach(function (c) { c.textContent = fmt(0, +(c.dataset.dec || 0)); ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true, onEnter: function () { runCounter(c); } }); });

  /* ---------- cards de tratamento: tilt 3D e ícones ---------- */
  (function () {
    var cards = $$('.t-card');
    cards.forEach(function (c) {
      $$('.d', c).forEach(function (p) { var l = p.getTotalLength ? p.getTotalLength() : 100; p.style.strokeDasharray = l; p.style.strokeDashoffset = l; p._l = l; });
      function draw() { gsap.fromTo($$('.d', c), { strokeDashoffset: function (i, t) { return t._l; } }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.12, ease: 'power2.inOut' }); }
      ScrollTrigger.create({ trigger: c, start: 'top 85%', once: true, onEnter: draw });
      c.addEventListener('pointerenter', function () { if (fine) draw(); });
      if (fine && !reduce) {
        gsap.set(c, { transformPerspective: 900 });
        var qrx = gsap.quickTo(c, 'rotationX', { duration: 0.5, ease: 'power3.out' }), qry = gsap.quickTo(c, 'rotationY', { duration: 0.5, ease: 'power3.out' });
        c.addEventListener('pointermove', function (e) {
          var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          qry((x - 0.5) * 14); qrx(-(y - 0.5) * 12);
          c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
        });
        c.addEventListener('pointerleave', function () { qrx(0); qry(0); });
      }
    });
    gsap.from(cards, { y: 70, opacity: 0, duration: 1.2, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: '#tGrid', start: 'top 85%', once: true } });
  })();

  /* ---------- antes e depois ---------- */
  (function () {
    var st = $('#baStage'), h = $('#baHandle'), pos = { v: 50 }, drag = false, touched = false;
    function set(v) { v = Math.max(0, Math.min(100, v)); pos.v = v; st.style.setProperty('--pos', v + '%'); h.setAttribute('aria-valuenow', Math.round(v)); }
    function fromX(x) { var r = st.getBoundingClientRect(); set((x - r.left) / r.width * 100); }
    st.addEventListener('pointerdown', function (e) { drag = true; touched = true; gsap.killTweensOf(pos); st.setPointerCapture(e.pointerId); fromX(e.clientX); });
    st.addEventListener('pointermove', function (e) { if (drag) fromX(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(function (n) { st.addEventListener(n, function () { drag = false; }); });
    h.addEventListener('keydown', function (e) { var d = e.key === 'ArrowLeft' ? -4 : e.key === 'ArrowRight' ? 4 : 0; if (d) { e.preventDefault(); touched = true; set(pos.v + d); } });
    set(50);
    ScrollTrigger.create({
      trigger: st, start: 'top 70%', once: true, onEnter: function () {
        gsap.timeline({ onUpdate: function () { if (!touched) set(pos.v); } })
          .to(pos, { v: 86, duration: 1.1, ease: 'power3.inOut', onUpdate: function () { if (!touched) set(pos.v); } })
          .to(pos, { v: 14, duration: 1.6, ease: 'power3.inOut', onUpdate: function () { if (!touched) set(pos.v); } })
          .to(pos, { v: 50, duration: 1.1, ease: 'power3.inOut', onUpdate: function () { if (!touched) set(pos.v); } });
      }
    });
    gsap.from(st, { clipPath: 'inset(12% 8% 12% 8% round 32px)', scale: 0.96, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: st, start: 'top 90%', once: true } });
  })();

  /* ---------- tour horizontal ---------- */
  (function () {
    if (isM) return;
    var track = $('#tourTrack'), pin = $('#tourPin');
    function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
    var tween = gsap.to(track, { x: function () { return -dist(); }, ease: 'none' });
    ScrollTrigger.create({
      animation: tween, trigger: pin, start: 'top top', end: function () { return '+=' + Math.round(dist() * 1.1); }, pin: true, scrub: 1, invalidateOnRefresh: true,
      onUpdate: function (s) { gsap.set('#tourBar', { scaleX: s.progress }); }
    });
    $$('.tp-im img').forEach(function (img) {
      gsap.fromTo(img, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: img.parentNode, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
    $$('.tp-quote .d').forEach(function (p) { var l = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.tp-quote', containerAnimation: tween, start: 'left 90%', end: 'left 40%', scrub: true } }); });
  })();

  /* ---------- scanner ---------- */
  (function () {
    var NS = 'http://www.w3.org/2000/svg', dim = $('#archDim'), fill = $('#archFill');
    var teeth = [], N = 16;
    for (var i = 0; i < N; i++) {
      var th = (-78 + (156 * i) / (N - 1)) * Math.PI / 180;
      var x = 240 + 178 * Math.sin(th), y = 52 + 238 * Math.cos(th);
      var front = Math.abs(th) < 0.5, mid = Math.abs(th) < 1.0;
      var w = front ? 24 : mid ? 28 : 36, h = front ? 30 : mid ? 32 : 34;
      teeth.push({ x: x, y: y, a: -th * 180 / Math.PI, w: w, h: h });
    }
    teeth.forEach(function (t) {
      [dim, fill].forEach(function (g, k) {
        var gr = document.createElementNS(NS, 'g'); gr.setAttribute('transform', 'translate(' + t.x.toFixed(1) + ' ' + t.y.toFixed(1) + ') rotate(' + t.a.toFixed(1) + ')');
        var r = document.createElementNS(NS, 'rect'); r.setAttribute('x', -t.w / 2); r.setAttribute('y', -t.h / 2); r.setAttribute('width', t.w); r.setAttribute('height', t.h); r.setAttribute('rx', Math.min(t.w, t.h) * 0.36);
        if (k) r.setAttribute('class', 'tf');
        gr.appendChild(r);
        if (k) {
          var m = document.createElementNS(NS, 'path'); m.setAttribute('class', 'mesh'); var d = '';
          for (var q = 1; q < 4; q++) { d += 'M' + (-t.w / 2 + 3) + ' ' + (-t.h / 2 + (q * t.h) / 4) + 'L' + (t.w / 2 - 3) + ' ' + (-t.h / 2 + (q * t.h) / 4); d += 'M' + (-t.w / 2 + (q * t.w) / 4) + ' ' + (-t.h / 2 + 3) + 'L' + (-t.w / 2 + (q * t.w) / 4) + ' ' + (t.h / 2 - 3); }
          m.setAttribute('d', d); gr.appendChild(m);
        }
        g.appendChild(gr);
      });
    });
    var gum = document.createElementNS(NS, 'path'); gum.setAttribute('class', 'gum'); gum.setAttribute('fill', 'none'); gum.setAttribute('stroke', 'rgba(233,160,122,.35)'); gum.setAttribute('stroke-dasharray', '3 5');
    var gd = ''; for (var a = -86; a <= 86; a += 4) { var r2 = a * Math.PI / 180; gd += (a === -86 ? 'M' : 'L') + (240 + 205 * Math.sin(r2)).toFixed(1) + ' ' + (52 + 268 * Math.cos(r2)).toFixed(1); }
    gum.setAttribute('d', gd); dim.insertBefore(gum, dim.firstChild);
    var rect = $('#scanRect'), beam = $('#scanBeam'), pct = $('#scanPct'), pts = $('#scanPts'), dev = $('#scanDev');
    function upd(p) {
      var wv = 480 * p; rect.setAttribute('width', wv); beam.setAttribute('transform', 'translate(' + wv + ' 0)');
      pct.textContent = Math.round(p * 100); pts.textContent = Math.round(p * 1640000).toLocaleString('pt-BR');
      dev.textContent = (0.14 - p * 0.08).toFixed(2).replace('.', ',') + ' mm';
    }
    upd(0);
    ScrollTrigger.create({ trigger: '#scan', start: 'top 80%', end: 'bottom 40%', scrub: true, onUpdate: function (s) { upd(s.progress); } });
    gsap.from('#scan', { y: 80, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#scan', start: 'top 92%', once: true } });
  })();

  /* ---------- equipe e depoimentos ---------- */
  gsap.from('.member', { y: 80, opacity: 0, duration: 1.3, stagger: 0.14, ease: 'expo.out', scrollTrigger: { trigger: '.team-grid', start: 'top 85%', once: true } });
  $$('.m-ph').forEach(function (m) { gsap.from(m, { clipPath: 'inset(100% 0 0 0)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 90%', once: true } }); });
  gsap.from('.feat-img', { clipPath: 'inset(100% 0 0 0)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.feat', start: 'top 80%', once: true } });
  gsap.from('.feat-txt > *', { y: 40, opacity: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.feat', start: 'top 75%', once: true } });
  (function () {
    var tr = $('#marqTrack'); $$('figure', tr).forEach(function (f) { tr.appendChild(f.cloneNode(true)); });
    var tw = gsap.to(tr, { xPercent: -50, duration: 55, ease: 'none', repeat: -1 });
    var m = $('.marq'); m.addEventListener('pointerenter', function () { gsap.to(tw, { timeScale: 0.15, duration: 0.6 }); }); m.addEventListener('pointerleave', function () { gsap.to(tw, { timeScale: 1, duration: 0.6 }); });
    ScrollTrigger.create({ trigger: m, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? tw.play() : tw.pause(); } });
  })();

  /* ---------- simulador ---------- */
  (function () {
    var steps = $$('.q-step'), res = $('#qRes'), bar = $('#qBar'), ans = [], i = 0;
    var DB = {
      clareamento: { t: 'Clareamento assistido', p: 'Esmalte preservado e tom mais claro em 1 a 2 sessões. A melhor porta de entrada para quem quer cor, sem mexer na forma.' },
      lentes: { t: 'Lentes de porcelana', p: 'Forma, cor e brilho redesenhados com desgaste mínimo. Você aprova o ensaio do resultado antes do tratamento começar.' },
      alinhadores: { t: 'Alinhadores invisíveis', p: 'Movimento planejado em 3D, trocas a cada 15 dias e quase nada aparente durante o tratamento.' },
      implantes: { t: 'Implante dentário', p: 'Cirurgia guiada por tomografia para repor o dente com função e aparência naturais, pensando em décadas.' }
    };
    var SC = {
      clareamento: { cor: 4, rapido: 2, medio: 1, preserva: 2, natural: 1 },
      lentes: { forma: 4, cor: 1, natural: 2, dura: 2, livre: 1, medio: 1 },
      alinhadores: { alinha: 4, preserva: 2, livre: 1, medio: 2, dura: 1, natural: 1 },
      implantes: { falta: 5, dura: 2, livre: 1 }
    };
    function show(n) {
      steps.forEach(function (s, k) { s.hidden = k !== n; });
      res.hidden = n < 3;
      gsap.fromTo(n < 3 ? steps[n] : res, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: 'expo.out' });
      bar.style.width = Math.min(100, (n + 1) * 33.4) + '%';
    }
    $$('.opts button').forEach(function (b) {
      b.addEventListener('click', function () {
        b.classList.add('sel'); ans[i] = b.dataset.k;
        setTimeout(function () { b.classList.remove('sel'); i++; if (i < 3) show(i); else result(); }, 260);
      });
    });
    function result() {
      var best = 'clareamento', top = -1, sc;
      Object.keys(SC).forEach(function (k) { sc = ans.reduce(function (a, x) { return a + (SC[k][x] || 0); }, 0); if (sc > top) { top = sc; best = k; } });
      var pct = Math.min(97, 64 + top * 4);
      $('#resT').textContent = DB[best].t; $('#resP').textContent = DB[best].p;
      show(3);
      var c = $('#ringC'), n = { v: 0 }, nn = $('#ringN'); c.style.strokeDashoffset = 327;
      gsap.to(c, { strokeDashoffset: 327 * (1 - pct / 100), duration: 1.6, ease: 'expo.out', delay: 0.2 });
      gsap.to(n, { v: pct, duration: 1.6, ease: 'expo.out', delay: 0.2, onUpdate: function () { nn.textContent = Math.round(n.v); } });
      $('#resCta').dataset.t = DB[best].t;
      if (TS && !TS.isActive()) { /* sem ação */ }
    }
    $('#resCta').addEventListener('click', function () { var s = $('#bkT'), t = this.dataset.t; for (var k = 0; k < s.options.length; k++) if (t.indexOf(s.options[k].text.split(' ')[0]) === 0) s.selectedIndex = k; });
    $('#qReset').addEventListener('click', function () { ans = []; i = 0; show(0); });
    show(0);
  })();

  /* ---------- FAQ animado ---------- */
  $$('#faqList details').forEach(function (d) {
    var s = d.querySelector('summary'), p = d.querySelector('p');
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.open) { gsap.to(p, { height: 0, duration: 0.6, ease: 'expo.inOut', onComplete: function () { d.open = false; p.style.height = ''; ScrollTrigger.refresh(); } }); }
      else { d.open = true; gsap.fromTo(p, { height: 0 }, { height: 'auto', duration: 0.8, ease: 'expo.out', onComplete: function () { ScrollTrigger.refresh(); } }); }
    });
  });
  gsap.from('#faqList details', { y: 30, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '#faqList', start: 'top 85%', once: true } });

  /* ---------- agendamento ---------- */
  (function () {
    var dEl = $('#dates'), tEl = $('#times'), form = $('#bookForm'), err = $('#bkErr'), ok = $('#bkOk');
    var wd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], mo = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    var wdl = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    var sel = { d: null, t: null }, day = new Date(); day.setHours(12, 0, 0, 0);
    var list = [];
    for (var n = 1; list.length < 14; n++) { var d = new Date(day); d.setDate(day.getDate() + n); if (d.getDay() !== 0) list.push(d); }
    list.forEach(function (d, k) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.innerHTML = '<small>' + wd[d.getDay()] + '</small><b>' + d.getDate() + '</b><em>' + mo[d.getMonth()] + '</em>';
      b.addEventListener('click', function () { $$('button', dEl).forEach(function (x) { x.classList.remove('sel'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('sel'); b.setAttribute('aria-checked', 'true'); sel.d = d; sel.t = null; slots(d); });
      dEl.appendChild(b);
    });
    function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
    function slots(d) {
      var all = d.getDay() === 6 ? ['09:00', '10:00', '11:00', '12:30'] : ['08:30', '09:30', '10:30', '11:30', '14:00', '15:00', '16:30', '17:30'];
      tEl.innerHTML = '';
      all.forEach(function (t) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
        if (hash(d.toDateString() + t) % 4 === 0) b.disabled = true;
        b.addEventListener('click', function () { $$('button', tEl).forEach(function (x) { x.classList.remove('sel'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('sel'); b.setAttribute('aria-checked', 'true'); sel.t = t; });
        tEl.appendChild(b);
      });
      gsap.from(tEl.children, { y: 14, opacity: 0, duration: 0.6, stagger: 0.04, ease: 'expo.out' });
    }
    tEl.innerHTML = '<p style="grid-column:1/-1;font-size:14px;color:var(--ink3)">Escolha um dia para ver os horários.</p>';
    var ph = $('#bkP'); ph.addEventListener('input', function () {
      var v = ph.value.replace(/\D/g, '').slice(0, 11), o = '';
      if (v.length > 0) o = '(' + v.slice(0, 2); if (v.length >= 2) o += ') '; if (v.length > 2) o += v.slice(2, 7); if (v.length > 7) o += ' ' + v.slice(7);
      ph.value = o;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#bkN').value.trim(), digits = ph.value.replace(/\D/g, '');
      var msg = !sel.d ? 'Escolha um dia.' : !sel.t ? 'Escolha um horário.' : name.length < 2 ? 'Informe seu nome.' : digits.length < 10 ? 'Informe um WhatsApp com DDD.' : '';
      err.hidden = !msg; err.textContent = msg; if (msg) return;
      $('#bkSum').textContent = name.split(' ')[0] + ', sua avaliação ficou pré-reservada (' + $('#bkT').value.toLowerCase() + ') para ' + wdl[sel.d.getDay()] + ', ' + sel.d.getDate() + ' de ' + mo[sel.d.getMonth()] + ', às ' + sel.t + '.';
      ok.hidden = false;
      gsap.fromTo(ok, { clipPath: 'circle(0% at 50% 100%)' }, { clipPath: 'circle(150% at 50% 100%)', duration: 1.1, ease: 'expo.inOut' });
      var c = $('.okc'), p = $('.okp'), lc = c.getTotalLength(), lp = p.getTotalLength();
      gsap.fromTo(c, { strokeDasharray: lc, strokeDashoffset: lc }, { strokeDashoffset: 0, duration: 1, delay: 0.6, ease: 'power2.inOut' });
      gsap.fromTo(p, { strokeDasharray: lp, strokeDashoffset: lp }, { strokeDashoffset: 0, duration: 0.6, delay: 1.3, ease: 'power2.out' });
      gsap.from('#bkOk h3, #bkOk .sm, #bkSum', { y: 20, opacity: 0, stagger: 0.1, delay: 0.9, duration: 0.8, ease: 'expo.out' });
    });
    gsap.from('.book-card', { y: 70, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.book-card', start: 'top 88%', once: true } });
  })();

  /* ---------- mapa e rodapé ---------- */
  (function () {
    var r = $('.route'); if (r) { var l = r.getTotalLength(); gsap.set(r, { strokeDasharray: '6 8' });
      var o = { v: 0 }; var mask = r; gsap.fromTo(r, { strokeDashoffset: l }, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', scrollTrigger: { trigger: '#mapArt', start: 'top 80%', once: true } }); }
    gsap.from('.map-art', { clipPath: 'inset(0 0 100% 0)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '.map-art', start: 'top 88%', once: true } });
    gsap.fromTo('.foot-word', { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.foot-word', start: 'top 100%', end: 'bottom 85%', scrub: true } });
  })();

  if (TS) {
    gsap.fromTo(TS.rig, Object.assign({}, P.S), Object.assign({}, P.X, ez, { ry: P.S.ry + 1.6, scrollTrigger: { trigger: '#tratamentos', start: 'top bottom', end: 'top top', scrub: 0.8 } }));
    ScrollTrigger.create({ trigger: '#tratamentos', start: 'top top', onEnter: function () { TS.pause(); }, onLeaveBack: function () { TS.resume(); } });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
