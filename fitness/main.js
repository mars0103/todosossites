/* Ritmo+ main */
(function () {
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOVER = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var GL = window.RitmoGL || { state: { tone: 0, boost: 0, scroll: 0, vel: 0 }, mouse: {}, ripple: function () {} };

  gsap.registerPlugin(ScrollTrigger);
  if (RM) document.documentElement.classList.add('rm');

  /* ---------- split manual por palavras, mantendo elementos filhos ---------- */
  function splitWords(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'wd';
            var i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    return $$('.wi', el);
  }

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', function (e) {
      ScrollTrigger.update();
      var lim = document.documentElement.scrollHeight - innerHeight;
      GL.state.scroll = lim > 0 ? e.scroll / lim : 0;
      GL.state.vel = e.velocity || 0;
    });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  } else {
    window.addEventListener('scroll', function () {
      var lim = document.documentElement.scrollHeight - innerHeight;
      GL.state.scroll = lim > 0 ? scrollY / lim : 0;
    }, { passive: true });
  }
  function goTo(target) {
    var el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    else el.scrollIntoView();
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href');
      if (h.length < 2) return;
      e.preventDefault();
      closeMenu();
      if (h === '#top') { lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo(0, 0); return; }
      var tgt = $(h);
      if (!tgt) return;
      /* secoes pinned: o alvo e o inicio do pin */
      goTo(tgt);
    });
  });

  /* ---------- menu mobile ---------- */
  var burger = $('#burger'), menu = $('#menu');
  function closeMenu() { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', function () {
    var o = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', o ? 'true' : 'false');
  });

  /* ---------- cursor + magnetico ---------- */
  if (HOVER && !RM) {
    document.body.classList.add('has-cursor');
    var cur = $('#cursor'), dot = $('i', cur), ring = $('b', cur);
    var dx = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3' });
    var rx = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); cur.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
      cur.classList.toggle('big', !!t);
    });
    $$('.mag').forEach(function (el) {
      var inner = $('span', el);
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2), y = (e.clientY - r.top - r.height / 2);
        gsap.to(el, { x: x * 0.28, y: y * 0.4, duration: 0.4, ease: 'power3.out' });
        if (inner) gsap.to(inner, { x: x * 0.12, y: y * 0.15, duration: 0.4, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,0.45)' });
        if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,0.45)' });
      });
    });
  }

  /* ---------- nav ---------- */
  var nav = $('#nav');
  ScrollTrigger.create({ start: 80, end: 'max', onUpdate: function (s) { nav.classList.toggle('scrolled', s.scroll() > 80); } });

  /* ---------- contadores ---------- */
  function countUp(el, delay) {
    var to = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0);
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.8, delay: delay || 0, ease: 'power3.out', onUpdate: function () { el.textContent = o.v.toFixed(dec).replace('.', ','); } });
  }

  /* ---------- tons do fundo WebGL ---------- */
  $$('[data-tone]').forEach(function (s) {
    var tone = parseFloat(s.getAttribute('data-tone'));
    ScrollTrigger.create({
      trigger: s, start: 'top 55%', end: 'bottom 55%',
      onToggle: function (self) { if (self.isActive) gsap.to(GL.state, { tone: tone, duration: 1.2, ease: 'power2.out', overwrite: 'auto' }); }
    });
  });

  /* ---------- intro / preloader ---------- */
  var loader = $('#loader'), loadNum = $('#loadNum'), loadBar = $('#loadBar');
  var heroLines = $$('.hli'), athlete = $('#athlete');
  var pre = { v: 0 };
  gsap.set(heroLines, { yPercent: 115 });
  gsap.set(athlete, { opacity: 0, y: 70, scale: 1.05 });
  gsap.set(['#heroL', '#heroR'], { opacity: 0, y: 24 });
  gsap.set('#dock .glass', { opacity: 0, y: 70 });
  gsap.set('#nav', { opacity: 0, y: -20 });
  gsap.set('.scroll-hint', { opacity: 0 });

  var ready = false;
  function setLoad() { var n = Math.round(pre.v); loadNum.textContent = n; loadBar.style.transform = 'scaleX(' + pre.v / 100 + ')'; }
  gsap.to(pre, { v: 88, duration: 1.3, ease: 'power2.out', onUpdate: setLoad });
  var imgP = new Promise(function (res) { var im = $('img', athlete); if (im.complete) res(); else { im.onload = res; im.onerror = res; } });
  var fontP = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var minP = new Promise(function (res) { setTimeout(res, 1250); });
  var maxP = new Promise(function (res) { setTimeout(res, 3200); });
  Promise.race([Promise.all([imgP, fontP, minP]), maxP]).then(function () {
    gsap.to(pre, { v: 100, duration: 0.35, ease: 'power2.inOut', onUpdate: setLoad, onComplete: intro });
  });

  function intro() {
    if (ready) return; ready = true;
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(loader, { yPercent: -100, duration: 1.0, ease: 'expo.inOut' })
      .add(function () { loader.style.display = 'none'; if (lenis) lenis.start(); document.body.classList.add('ready'); }, '-=0.4')
      .to(athlete, { opacity: 1, y: 0, scale: 1, duration: 1.8 }, '-=0.7')
      .to(heroLines, { yPercent: 0, duration: 1.5, stagger: 0.14 }, '-=1.5')
      .to('#nav', { opacity: 1, y: 0, duration: 1 }, '-=1.1')
      .to(['#heroL', '#heroR'], { opacity: 1, y: 0, duration: 1.1, stagger: 0.12 }, '-=1.1')
      .to('#dock .glass', { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, '-=1.0')
      .to('.scroll-hint', { opacity: 1, duration: 1 }, '-=0.6')
      .add(function () {
        countUp($('[data-count]', $('#dock')), 0);
        var p = { v: 0 };
        gsap.to(p, { v: 78, duration: 2, ease: 'power3.out', onUpdate: function () { $('#heroPct').textContent = Math.round(p.v); } });
        gsap.to('#heroBar', { scaleX: 0.78, duration: 2, ease: 'power3.out' });
        GL.ripple(0.5, 0.55);
        setTimeout(function () { GL.ripple(0.5, 0.5); }, 350);
        initHeroMotion();
      }, '-=1.4');
  }

  /* ---------- hero: parallax inverso ---------- */
  function initHeroMotion() {
    if (RM) return;
    var ht = $('#heroTitle'), at = athlete;
    var tx = gsap.quickTo('#heroTitle .hl:nth-child(1)', 'x', { duration: 1.2, ease: 'power3' });
    var tx2 = gsap.quickTo('#heroTitle .hl:nth-child(2)', 'x', { duration: 1.5, ease: 'power3' });
    var ax = gsap.quickTo(at, 'x', { duration: 1.0, ease: 'power3' });
    var ay = gsap.quickTo(at, 'rotation', { duration: 1.4, ease: 'power3' });
    window.addEventListener('pointermove', function (e) {
      var nx = e.clientX / innerWidth - 0.5;
      tx(nx * 70); tx2(nx * -50); ax(nx * -26); ay(nx * 1.4);
    }, { passive: true });
  }
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('#heroTitle', { yPercent: 22, ease: 'none' }, 0)
    .to('#athlete', { yPercent: -7, scale: 1.07, ease: 'none', transformOrigin: '50% 30%' }, 0)
    .to('#dock', { yPercent: 14, opacity: 0.2, ease: 'none' }, 0)
    .to(['#heroL', '#heroR'], { yPercent: -30, opacity: 0, ease: 'none' }, 0);

  /* ---------- reveals ---------- */
  $$('.split').forEach(function (h) {
    var words = splitWords(h);
    gsap.set(words, { yPercent: 115 });
    ScrollTrigger.create({ trigger: h, start: 'top 85%', once: true, onEnter: function () { gsap.to(words, { yPercent: 0, duration: 1.2, stagger: 0.045, ease: 'expo.out' }); } });
  });
  ScrollTrigger.batch('.rv', {
    start: 'top 88%', once: true,
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', overwrite: true }); }
  });
  gsap.set('.rv', { opacity: 0, y: 36 });

  /* ---------- manifesto ---------- */
  var mfWords = splitWords($('#mfText'));
  gsap.set(mfWords, { opacity: 0.14 });
  gsap.to(mfWords, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#mfText', start: 'top 82%', end: 'bottom 48%', scrub: 0.5 } });
  $$('.mf-stats em').forEach(function (e) { ScrollTrigger.create({ trigger: e, start: 'top 90%', once: true, onEnter: function () { countUp(e); } }); });
  $$('.mf-img').forEach(function (f) {
    var s = parseFloat(f.getAttribute('data-speed'));
    gsap.fromTo(f, { yPercent: 14 * s }, { yPercent: -14 * s, ease: 'none', scrollTrigger: { trigger: '.mf-imgs', start: 'top bottom', end: 'bottom top', scrub: true } });
    var im = $('img', f);
    gsap.fromTo(im, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'top 30%', scrub: true } });
    gsap.from(f, { clipPath: 'inset(100% 0 0 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 92%', once: true } });
  });

  /* ---------- transformacao: sequencia pinned ---------- */
  (function () {
    var C = 2 * Math.PI * 186;
    var fg = $('#ringFg'); fg.style.strokeDasharray = C; fg.style.strokeDashoffset = C;
    var ticks = $('#ticks'), tickEls = [];
    for (var i = 0; i < 60; i++) {
      var a = i / 60 * Math.PI * 2 - Math.PI / 2, r1 = 170, r2 = i % 5 === 0 ? 158 : 164;
      var l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 200 + Math.cos(a) * r1); l.setAttribute('y1', 200 + Math.sin(a) * r1);
      l.setAttribute('x2', 200 + Math.cos(a) * r2); l.setAttribute('y2', 200 + Math.sin(a) * r2);
      ticks.appendChild(l); tickEls.push(l);
    }
    var E = {
      peso: $('#mPeso'), gord: $('#mGord'), sup: $('#mSup'), tre: $('#mTre'),
      dPeso: $('#dPeso'), dGord: $('#dGord'), dSup: $('#dSup'), dTre: $('#dTre'),
      pct: $('#ringPct'), lit: $('#transAth .lit'), dk: $('#transAth .dark'), wk: $('#weekNum'), prog: $('#transProg'), ath: $('#transAth')
    };
    var steps = $$('.step', $('#steps')), lastStep = -1, lastTick = -1;
    var fmt = function (n, d) { return n.toFixed(d).replace('.', ','); };
    function render(p) {
      var peso = 92.4 - 8.3 * p, gord = 28 - 12 * p, sup = 60 + 40 * p, tre = 2 + 3 * p;
      E.peso.textContent = fmt(peso, 1); E.gord.textContent = Math.round(gord); E.sup.textContent = Math.round(sup); E.tre.textContent = Math.round(tre);
      E.dPeso.textContent = p < 0.04 ? 'antes 92,4' : fmt(peso - 92.4, 1) + ' kg desde o início';
      E.dGord.textContent = p < 0.08 ? 'antes 28' : Math.round(gord - 28) + ' pontos percentuais';
      E.dSup.textContent = p < 0.04 ? 'antes 60' : '+' + Math.round(sup - 60) + ' kg de carga';
      E.dTre.textContent = p < 0.2 ? 'antes 2' : '+' + Math.round(tre - 2) + ' treinos';
      E.pct.textContent = Math.round(p * 100);
      E.wk.textContent = ('0' + (1 + Math.round(p * 11))).slice(-2);
      fg.style.strokeDashoffset = C * (1 - p);
      E.prog.style.transform = 'scaleX(' + p + ')';
      E.lit.style.opacity = p.toFixed(3);
      E.dk.style.transform = E.lit.style.transform = 'translate3d(0,0,0) scale(' + (0.92 + p * 0.12).toFixed(3) + ')';
      var st = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      if (st !== lastStep) { steps.forEach(function (s, k) { s.classList.toggle('on', k === st); }); lastStep = st; }
      var lit = Math.round(p * 60);
      if (lit !== lastTick) { tickEls.forEach(function (t, k) { t.classList.toggle('lit', k < lit); }); lastTick = lit; }
    }
    render(RM ? 1 : 0);
    if (RM) return;
    ScrollTrigger.create({
      trigger: '#transformacao', start: 'top top', end: '+=420%', pin: '#transPin', scrub: true, anticipatePin: 1,
      onUpdate: function (s) { render(s.progress); }
    });
    gsap.fromTo('#transAth', { y: 40 }, { y: -10, ease: 'none', scrollTrigger: { trigger: '#transformacao', start: 'top top', end: '+=420%', scrub: true } });
    gsap.to(GL.state, { boost: 0.7, scrollTrigger: { trigger: '#transformacao', start: 'top 40%', end: 'top top', scrub: true } });
  })();

  /* ---------- programas: scroll horizontal pinned ---------- */
  (function () {
    var pin = $('#progsPin'), track = $('#progsTrack'), bar = $('#progsBar'), cnt = $('#progsCount');
    if (RM) return;
    var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    var tween = gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: '#programas', start: 'top top', end: function () { return '+=' + dist(); }, pin: pin, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (s) {
          bar.style.transform = 'scaleX(' + s.progress + ')';
          var n = Math.min(5, Math.max(1, Math.floor(s.progress * 5.2) + 1));
          cnt.textContent = '0' + n + ' / 05';
        }
      }
    });
    $$('.p-card').forEach(function (c) {
      gsap.fromTo($('img', c), { xPercent: -9, scale: 1.18 }, { xPercent: 9, scale: 1.18, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      gsap.from($('.p-body', c), { y: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 85%', end: 'left 50%', scrub: true } });
    });
  })();

  /* ---------- app / dashboard ---------- */
  (function () {
    var stage = $('#appStage'), dash = $('#dash');
    var line = $('#dLine'), area = $('#dArea'), len = line.getTotalLength();
    line.style.strokeDasharray = len; line.style.strokeDashoffset = RM ? 0 : len;
    var rc = 2 * Math.PI * 50, ring = $('#dRing'); ring.style.strokeDasharray = rc; ring.style.strokeDashoffset = RM ? rc * 0.22 : rc;
    var bars = $$('#dBars i');
    if (!RM) { gsap.set(bars, { scaleY: 0 }); gsap.set(area, { opacity: 0 }); gsap.set('.d-list li.done i', { scale: 0 }); gsap.set(dash, { opacity: 0, y: 80, rotateX: 12 }); gsap.set('.float', { opacity: 0, y: 40 }); }
    else { $('#dRingN').textContent = 78; }
    ScrollTrigger.create({
      trigger: stage, start: 'top 75%', once: true, onEnter: function () {
        if (RM) return;
        var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.to(dash, { opacity: 1, y: 0, rotateX: 0, duration: 1.6 })
          .to(bars, { scaleY: 1, duration: 1.2, stagger: 0.07 }, '-=1.0')
          .to(line, { strokeDashoffset: 0, duration: 2, ease: 'power2.inOut' }, '-=1.1')
          .to(area, { opacity: 1, duration: 1.2 }, '-=1.2')
          .to(ring, { strokeDashoffset: rc * 0.22, duration: 1.8 }, '-=1.8')
          .to('.d-list li.done i', { scale: 1, duration: 0.6, stagger: 0.25, ease: 'back.out(2)' }, '-=1')
          .to('.float', { opacity: 1, y: 0, duration: 1.2, stagger: 0.15 }, '-=1.2');
        var o = { v: 0 };
        gsap.to(o, { v: 78, duration: 1.8, ease: 'power3.out', onUpdate: function () { $('#dRingN').textContent = Math.round(o.v); } });
        $$('.float').forEach(function (f, i) { gsap.to(f, { y: '+=' + (i % 2 ? 10 : -12), duration: 2.4 + i * 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2 }); });
      }
    });
    if (!RM && HOVER) {
      var rx = gsap.quickTo(dash, 'rotationY', { duration: 1, ease: 'power3' }), ry = gsap.quickTo(dash, 'rotationX', { duration: 1, ease: 'power3' });
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        rx(nx * 10); ry(ny * -8);
      });
      stage.addEventListener('pointerleave', function () { rx(0); ry(0); });
    }
    gsap.fromTo(dash, { yPercent: 4 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true } });
    var bpm = $('#bpm');
    setInterval(function () { if (!document.hidden) bpm.textContent = 124 + Math.round(Math.random() * 10); }, 1100);
  })();

  /* ---------- coach ---------- */
  (function () {
    var photo = $('#coachPhoto'), img = $('img', photo), word = $('.cp-word', photo);
    gsap.from(photo, { clipPath: 'inset(0 0 100% 0 round 28px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: photo, start: 'top 85%', once: true } });
    gsap.fromTo(img, { yPercent: 6 }, { yPercent: -5, ease: 'none', scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(word, { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true } });
    /* faixa de resultados em loop */
    var track = $('#resTrack');
    if (!RM) {
      var kids = $$('.res', track);
      kids.forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      var loop = gsap.to(track, { x: function () { return -(track.scrollWidth / 2); }, duration: 55, ease: 'none', repeat: -1 });
      track.addEventListener('pointerenter', function () { gsap.to(loop, { timeScale: 0.15, duration: 0.6 }); });
      track.addEventListener('pointerleave', function () { gsap.to(loop, { timeScale: 1, duration: 0.6 }); });
      ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? loop.play() : loop.pause(); } });
      window.addEventListener('resize', function () { loop.invalidate(); });
    }
  })();

  /* ---------- metodo ---------- */
  $$('.m-item').forEach(function (it) {
    gsap.fromTo($('.m-line', it), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: it, start: 'top 85%', end: 'top 45%', scrub: true } });
    gsap.from([$('span', it), $('div', it)], { y: 50, opacity: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: it, start: 'top 88%', once: true } });
    ScrollTrigger.create({ trigger: it, start: 'top 60%', end: 'bottom 40%', toggleClass: { targets: it, className: 'act' } });
  });

  /* ---------- planos: toggle ---------- */
  (function () {
    var tg = $('#toggle'), btns = $$('button', tg), knob = $('#knob');
    function place(b) { knob.style.width = b.offsetWidth + 'px'; knob.style.transform = 'translateX(' + (b.offsetLeft - 6) + 'px)'; }
    function set(mode) {
      btns.forEach(function (b) { var on = b.getAttribute('data-p') === mode; b.classList.toggle('on', on); if (on) place(b); });
      $$('.price b').forEach(function (b) {
        var to = +b.getAttribute('data-' + mode), o = { v: +b.textContent };
        gsap.to(o, { v: to, duration: 0.8, ease: 'expo.out', onUpdate: function () { b.textContent = Math.round(o.v); } });
      });
      $$('.bill').forEach(function (b) { gsap.fromTo(b, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.5 }); b.textContent = b.getAttribute('data-' + mode); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-p')); }); });
    place(btns[0]);
    window.addEventListener('resize', function () { place($('button.on', tg)); });
    if (document.fonts) document.fonts.ready.then(function () { place($('button.on', tg)); });
    /* tilt nos cards */
    if (HOVER && !RM) {
      $$('.plan').forEach(function (c) {
        c.addEventListener('pointermove', function (e) {
          var r = c.getBoundingClientRect();
          c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }
  })();

  /* ---------- faq ---------- */
  $$('.acc-i').forEach(function (it) {
    var b = $('button', it), p = $('.acc-p', it);
    gsap.set(p, { height: 0 });
    b.addEventListener('click', function () {
      var open = it.classList.contains('open');
      $$('.acc-i.open').forEach(function (o) { if (o !== it) { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); gsap.to($('.acc-p', o), { height: 0, duration: 0.7, ease: 'expo.out' }); } });
      it.classList.toggle('open', !open); b.setAttribute('aria-expanded', open ? 'false' : 'true');
      gsap.to(p, { height: open ? 0 : p.scrollHeight, duration: 0.8, ease: 'expo.out', onComplete: function () { ScrollTrigger.refresh(); } });
    });
  });

  /* ---------- CTA final ---------- */
  (function () {
    var words = $$('.cli');
    gsap.set(words, { yPercent: 115 });
    ScrollTrigger.create({ trigger: '#cta', start: 'top 60%', once: true, onEnter: function () { gsap.to(words, { yPercent: 0, duration: 1.5, stagger: 0.15, ease: 'expo.out' }); GL.ripple(0.5, 0.5); } });
    gsap.fromTo('#ctaAth', { scale: 0.72, yPercent: 14 }, { scale: 1.02, yPercent: -3, ease: 'none', scrollTrigger: { trigger: '#cta', start: 'top bottom', end: 'center center', scrub: true } });
    gsap.fromTo('.cta-word', { xPercent: 12 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '#cta', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to(GL.state, { boost: 1, scrollTrigger: { trigger: '#cta', start: 'top 70%', end: 'top 20%', scrub: true } });
    gsap.from('.cta-sub, .cta-btns', { opacity: 0, y: 30, duration: 1.2, stagger: 0.15, ease: 'expo.out', scrollTrigger: { trigger: '.cta-sub', start: 'top 92%', once: true } });
  })();

  /* ---------- refresh ---------- */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  $$('img[loading="lazy"]').forEach(function (im) { im.addEventListener('load', function () { ScrollTrigger.refresh(); }, { once: true }); });
})();
