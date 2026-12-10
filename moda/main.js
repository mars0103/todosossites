(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var small = window.matchMedia('(max-width:900px)').matches;
  if (reduced) document.documentElement.classList.add('rm');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- DADOS ---------- */
  var BRL = function (n) { return 'R$ ' + n.toLocaleString('pt-BR'); };
  var PRODUCTS = [
    { id: 'duna-blazer', name: 'Blazer Duna', sub: 'Lã dupla face, camel', price: 890, img: 'img/camel.jpg', tag: 'Novo', pos: '50% 18%' },
    { id: 'duna-calca', name: 'Calça Duna', sub: 'Sarja de lã, perna larga', price: 590, img: 'img/d-camel-trousers.jpg', pos: '50% 50%' },
    { id: 'alba-blazer', name: 'Blazer Alba', sub: 'Linho lavado, cru', price: 840, img: 'img/d-linen-jacket.jpg', pos: '50% 30%' },
    { id: 'alba-cargo', name: 'Calça Cargo Alba', sub: 'Linho lavado, cru', price: 620, img: 'img/linen.jpg', pos: '50% 60%' },
    { id: 'trança-malha', name: 'Malha Trança', sub: 'Algodão e lã, areia', price: 560, img: 'img/l-malha.jpg', tag: 'Últimas', pos: '50% 30%' },
    { id: 'duna-terracota', name: 'Duna Terracota', sub: 'Conjunto, edição de outono', price: 1490, img: 'img/camel-terracota.jpg', pos: '50% 18%' }
  ];
  var FEAT = {
    id: 'duna-conjunto', name: 'Conjunto Duna', price: 1490,
    colors: { camel: ['Camel', 'img/camel.jpg'], terracota: ['Terracota', 'img/camel-terracota.jpg'], tinta: ['Tinta', 'img/camel-tinta.jpg'], marfim: ['Marfim', 'img/camel-marfim.jpg'] }
  };

  /* ---------- CARRINHO ---------- */
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('areia-cart') || '[]'); if (!Array.isArray(cart)) cart = []; } catch (e) { cart = []; }
  var cartEl = $('#cart'), ov = $('#ov'), lastFocus = null, lenis = null;
  function saveCart() { try { localStorage.setItem('areia-cart', JSON.stringify(cart)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderCart() {
    var n = cart.reduce(function (a, i) { return a + i.qty; }, 0);
    var sub = cart.reduce(function (a, i) { return a + i.qty * i.price; }, 0);
    $('#bagCnt').textContent = n; $('#cartN').textContent = n; $('#cartSub').textContent = BRL(sub);
    cartEl.classList.toggle('empty', n === 0);
    var FREE = 1500, left = FREE - sub;
    $('#shipTxt').textContent = left > 0 ? 'Faltam ' + BRL(left) + ' para o frete grátis' : 'Frete grátis liberado';
    $('#shipBar').style.width = Math.min(100, sub / FREE * 100) + '%';
    $('#cartList').innerHTML = cart.map(function (i, idx) {
      return '<li class="ci"><img src="' + esc(i.img) + '" alt="' + esc(i.name) + '"><div><h4>' + esc(i.name) + '</h4><p>' + esc(i.variant) + '</p><div class="ci-row"><div class="qty"><button data-a="dec" data-i="' + idx + '" aria-label="Diminuir quantidade">−</button><span>' + i.qty + '</span><button data-a="inc" data-i="' + idx + '" aria-label="Aumentar quantidade">+</button></div><span class="ci-p">' + BRL(i.price * i.qty) + '</span></div><button class="ci-rm" data-a="rm" data-i="' + idx + '">Remover</button></div></li>';
    }).join('');
  }
  function addToCart(item) {
    var f = cart.filter(function (c) { return c.key === item.key; })[0];
    if (f) f.qty++; else cart.push(Object.assign({ qty: 1 }, item));
    saveCart(); renderCart();
    gsap.fromTo('#bagCnt', { scale: 1.5 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.5)' });
    openCart();
  }
  function openCart() {
    lastFocus = document.activeElement;
    cartEl.classList.add('on'); ov.classList.add('on'); cartEl.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
    $('#cartMsg').textContent = '';
    setTimeout(function () { $('#cartX').focus(); }, 60);
  }
  function closeCart() {
    cartEl.classList.remove('on'); ov.classList.remove('on'); cartEl.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('#bagBtn').addEventListener('click', openCart);
  $('#cartX').addEventListener('click', closeCart);
  ov.addEventListener('click', closeCart);
  $('#cartGo').addEventListener('click', function () { closeCart(); });
  document.addEventListener('keydown', function (e) {
    if (!cartEl.classList.contains('on')) return;
    if (e.key === 'Escape') closeCart();
    if (e.key === 'Tab') {
      var f = $$('button,a[href]', cartEl).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $('#cartList').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var i = +b.dataset.i, a = b.dataset.a;
    if (a === 'inc') cart[i].qty++;
    else if (a === 'dec') { cart[i].qty--; if (cart[i].qty <= 0) cart.splice(i, 1); }
    else cart.splice(i, 1);
    saveCart(); renderCart();
  });
  $('#checkout').addEventListener('click', function () {
    $('#cartMsg').textContent = 'Projeto de demonstração. O pagamento não está ativo.';
  });

  /* ---------- CARDS DA COLEÇÃO ---------- */
  var track = $('#hsTrack');
  track.innerHTML = PRODUCTS.map(function (p) {
    return '<article class="pc" data-id="' + p.id + '"><div class="pc-ph">' + (p.tag ? '<span class="pc-tag">' + p.tag + '</span>' : '') + '<img src="' + p.img + '" alt="' + esc(p.name) + '" style="object-position:' + p.pos + '" draggable="false" loading="lazy"><button class="pc-add" data-cursor="Adicionar" data-id="' + p.id + '">Adicionar, tam. M</button></div><div class="pc-meta"><h3>' + p.name + '</h3><p>' + BRL(p.price) + '</p></div><p class="pc-sub">' + p.sub + '</p></article>';
  }).join('') + '<div class="hs-end"><p>Mais peças chegam em novembro.</p><a href="#news" class="link" data-mag>Entrar na lista <b>→</b></a></div>';
  track.addEventListener('click', function (e) {
    var b = e.target.closest('.pc-add'); if (!b) return;
    var p = PRODUCTS.filter(function (x) { return x.id === b.dataset.id; })[0];
    addToCart({ key: p.id + '|M', name: p.name, price: p.price, img: p.img, variant: p.sub + ' · M' });
  });

  /* ---------- PRODUTO EM DESTAQUE ---------- */
  var fColor = 'camel', fSize = 'M', fBusy = false;
  Object.keys(FEAT.colors).forEach(function (k) { var im = new Image(); im.src = FEAT.colors[k][1]; });
  var imgA = $('#fImgA'), imgB = $('#fImgB');
  $('#sw').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.dataset.c === fColor) return;
    fColor = b.dataset.c;
    $$('#sw button').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    $('#fColor').textContent = b.dataset.n;
    var src = FEAT.colors[fColor][1];
    if (reduced) { imgA.src = src; return; }
    gsap.killTweensOf([imgA, imgB]);
    imgB.src = src;
    gsap.fromTo(imgB, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: .9, ease: 'power3.inOut', onComplete: function () { imgA.src = src; gsap.set(imgB, { clipPath: 'inset(100% 0% 0% 0%)' }); } });
  });
  $('#sz').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    fSize = b.dataset.s;
    $$('#sz button').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    $('#fSize').textContent = fSize;
  });
  $('#fAdd').addEventListener('click', function () {
    addToCart({ key: FEAT.id + '|' + fColor + '|' + fSize, name: FEAT.name, price: FEAT.price, img: FEAT.colors[fColor][1], variant: FEAT.colors[fColor][0] + ' · ' + fSize });
  });
  var zoom = $('#zoom');
  if (fine && !reduced) {
    zoom.addEventListener('mousemove', function (e) {
      var r = zoom.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
      gsap.to([imgA, imgB], { scale: 1.9, transformOrigin: x + '% ' + y + '%', duration: .7, ease: 'power3.out', overwrite: 'auto' });
    });
    zoom.addEventListener('mouseleave', function () { gsap.to([imgA, imgB], { scale: 1, duration: .8, ease: 'power3.out', overwrite: 'auto' }); });
  }

  /* ---------- NEWSLETTER ---------- */
  $('#nf').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#em').value.trim(), m = $('#nfMsg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) { m.textContent = 'Confira o e-mail e tente de novo.'; return; }
    m.textContent = 'Pronto. Você está na lista.'; $('#em').value = '';
  });

  renderCart();

  /* ---------- LENIS ---------- */
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .95, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href'); if (h.length < 2) return;
      var t = h === '#top' ? 0 : $(h); if (t === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.8, easing: function (x) { return 1 - Math.pow(1 - x, 4); } });
      else (t === 0 ? window : t).scrollTo ? window.scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- NAV / CURSOR ---------- */
  var cur = $('#cur'), lbl = $('#curLbl');
  function setDark(d) {
    gsap.to('#nav', { '--nav-fg': d ? '#f5f0e6' : '#161311', duration: .4, overwrite: 'auto' });
    cur.classList.toggle('dark', d); $('#nav').classList.toggle('d', d);
  }
  if (fine) {
    document.body.classList.add('cursor-on');
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, ox = -1, dot = $('.cur-dot'), ring = $('.cur-ring');
    window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });
    gsap.ticker.add(function () {
      if (Math.abs(mx - rx) < .05 && Math.abs(my - ry) < .05 && rx === ox) return;
      rx += (mx - rx) * .17; ry += (my - ry) * .17; ox = rx;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    });
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('[data-cursor]');
      if (t) { lbl.textContent = t.dataset.cursor; cur.classList.add('has-l'); } else cur.classList.remove('has-l');
    });
    $$('[data-mag]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .28, y: (e.clientY - r.top - r.height / 2) * .35, duration: .5, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', function () { gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.4)' }); });
    });
    // arrastar
    var drag = null, moved = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !lenis || !hsST) return;
      drag = { x: e.clientX, s: lenis.scroll }; moved = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx));
      var ratio = (hsST.end - hsST.start) / hsDist();
      lenis.scrollTo(drag.s - dx * ratio, { immediate: true, force: true });
    });
    window.addEventListener('pointerup', function () { drag = null; });
    track.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } moved = 0; }, true);
  }

  /* ---------- PRELOADER + INTRO ---------- */
  var hi = $('#heroImg'), decoded = Promise.race([(hi && hi.decode ? hi.decode() : Promise.resolve()).catch(function () {}), new Promise(function (r) { setTimeout(r, 1500); })]);
  var heroLines = $$('[data-hero-l]'), heroItems = $$('[data-hero]');
  var scrollTop0 = function () { window.scrollTo(0, 0); };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTop0();
  function intro() {
    if (lenis) lenis.start();
    if (reduced) return;
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo('.hero-media', { scale: 1.22 }, { scale: 1, duration: 2.4 }, 0)
      .fromTo(heroLines, { yPercent: 115 }, { yPercent: 0, duration: 1.5, stagger: .14 }, .15)
      .fromTo(heroItems, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, stagger: .1 }, .55)
      .fromTo('.nav', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, .7);
  }
  if (reduced) { $('#pre').style.display = 'none'; intro(); }
  else {
    gsap.set(heroLines, { yPercent: 115 }); gsap.set(heroItems, { opacity: 0 }); gsap.set('.nav', { opacity: 0 });
    var o = { v: 0 }, num = $('#preNum'), bar = $('#preBar');
    var pt = gsap.timeline({ onComplete: function () { $('#pre').style.display = 'none'; } });
    pt.to('.pre-mark span', { y: 0, yPercent: 0, startAt: { yPercent: 110 }, duration: .9, stagger: .07, ease: 'expo.out' }, 0)
      .to(o, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: function () { num.textContent = Math.round(o.v); bar.style.transform = 'scaleX(' + o.v / 100 + ')'; } }, 0)
      .to('.pre-mark span', { yPercent: -110, duration: .6, stagger: .04, ease: 'power3.in' }, 1.65)
      .to('.pre-count,.pre-bar', { opacity: 0, duration: .4 }, 1.65)
      .to('#pre', { yPercent: -100, duration: .9, ease: 'expo.inOut' }, 2.05)
      .add(function () { decoded.then(intro); }, 2.35);
  }

  /* ---------- SCROLL: HERO / REVEALS ---------- */
  if (!reduced) {
    var hs1 = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.fromTo('#heroImg', { scale: 1, yPercent: 0 }, { scale: 1.16, yPercent: 8, ease: 'none', scrollTrigger: hs1 });
    var lns = $$('.ln');
    gsap.fromTo(lns[0], { x: 0 }, { x: function () { return -innerWidth * .12; }, ease: 'none', scrollTrigger: hs1 });
    gsap.fromTo(lns[1], { x: 0 }, { x: function () { return innerWidth * .1; }, ease: 'none', scrollTrigger: hs1 });
    gsap.fromTo('.hero-in', { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '8% top', end: '60% top', scrub: true } });

    // manifesto palavra por palavra
    var mf = $('#mf'), words = mf.textContent.trim().split(/\s+/);
    mf.setAttribute('aria-label', mf.textContent.trim());
    mf.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    gsap.to('#mf .w', { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: '#mf', start: 'top 78%', end: 'bottom 52%', scrub: true } });

    // reveals
    $$('.rv').forEach(function (el) {
      gsap.fromTo(el, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('.mask').forEach(function (el) {
      var im = $('img', el);
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .fromTo(im, { scale: 1.35 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0);
    });
    // materiais
    $$('.mt-ph').forEach(function (ph) {
      gsap.fromTo($('img', ph), { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: ph, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(ph, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: ph, start: 'top 88%', once: true } });
    });
    // marquee
    var mq = gsap.to('.mq-t', { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    ScrollTrigger.create({ trigger: '.mq', start: 'top bottom', end: 'bottom top', onUpdate: function (s) { gsap.to(mq, { timeScale: 1 + Math.min(6, Math.abs(s.getVelocity()) / 350) * (s.direction), duration: .4, overwrite: true }); } });
    // rodapé
    gsap.fromTo('#footBig span', { yPercent: 100 }, { yPercent: 0, duration: 1.6, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '#footBig', start: 'top 92%', once: true } });
  } else {
    gsap.set('#footBig span', { yPercent: 0 });
  }

  // nav escuro
  var darkNow = null, navEls = { mat: $('.mat'), news: $('.news'), seq: $('#seq') };
  function navCheck() {
    var r = function (e) { return e.getBoundingClientRect(); };
    var s = r(navEls.seq), d = false;
    if (s.top <= 40 && s.bottom >= 40) d = small ? true : SEQ[seqIdx].dark;
    else { var m2 = r(navEls.mat); if (m2.top <= 40 && m2.bottom >= 40) d = true; else if (r(navEls.news).top <= 40) d = true; }
    if (d !== darkNow) { darkNow = d; setDark(d); }
  }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: navCheck, onRefresh: navCheck });

  /* ---------- SEQUÊNCIA PINNED ---------- */
  var SEQ = [
    { bg: '#e9dfcf', fg: '#161311', dark: false }, { bg: '#d3bf9f', fg: '#161311', dark: false },
    { bg: '#f1ebdf', fg: '#161311', dark: false }, { bg: '#a2492f', fg: '#f5f0e6', dark: true }, { bg: '#161311', fg: '#f5f0e6', dark: true }
  ];
  var seqIdx = 0, caps = $$('#seqCaps .cap'), dots = $$('#seqDots i'), seqN = $('#seqN'), seqEl = $('#seq');
  function setSeq(i, first) {
    if (i === seqIdx && !first) return;
    seqIdx = i;
    caps.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    seqN.textContent = '0' + (i + 1);
    if (!first) gsap.fromTo(seqN, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out' });
    navCheck();
  }
  if (!reduced) {
    var pns = $$('.pn'), pimgs = pns.map(function (p) { return $('img', p); });
    gsap.set(pns.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
    var stl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: seqEl, start: 'top top', end: function () { return '+=' + innerHeight * 4.6; }, pin: true, scrub: .6, anticipatePin: 1,
      onUpdate: function (s) { setSeq(Math.max(0, Math.min(4, Math.floor(s.progress * 4.7 + .1)))); } } });
    gsap.set(seqEl, { backgroundColor: SEQ[0].bg, color: SEQ[0].fg });
    for (var i = 1; i < 5; i++) {
      (function (i) {
        var t = i - .35;
        stl.fromTo(pns[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .75 }, t)
          .fromTo(pimgs[i], { scale: 1.3, yPercent: 6 }, { scale: 1, yPercent: 0, duration: .9, ease: 'power2.out' }, t)
          .to(pimgs[i - 1], { scale: 1.1, duration: .9 }, t)
          .to(seqEl, { backgroundColor: SEQ[i].bg, color: SEQ[i].fg, duration: .75 }, t);
      })(i);
    }
    stl.to({}, { duration: .35 });
    setSeq(0, true);
  }

  /* ---------- COLEÇÃO HORIZONTAL ---------- */
  var hsST = null, hsView = $('.hs-view');
  function hsDist() { return Math.max(0, track.scrollWidth - hsView.clientWidth); }
  if (!reduced) {
    var htw = gsap.to(track, { x: function () { return -hsDist(); }, ease: 'none' });
    hsST = ScrollTrigger.create({ trigger: '#colecao', start: 'top top', end: function () { return '+=' + hsDist(); }, pin: '.hs-pin', scrub: .8, animation: htw, invalidateOnRefresh: true, anticipatePin: 1 });
    $$('.pc').forEach(function (c) {
      gsap.fromTo(c, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#colecao', start: 'top 70%', once: true }, delay: .08 * $$('.pc').indexOf(c) });
    });
  }

  /* ---------- WEBGL GALERIA ---------- */
  function initGL() {
    var canvas = $('#gl'), renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
    if (!renderer || !renderer.getContext()) return;
    var W = innerWidth, H = innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    var cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -1000, 1000);
    var geo = new THREE.PlaneBufferGeometry(1, 1, 24, 24);
    var vs = 'varying vec2 vUv;uniform float uVel;uniform float uHover;void main(){vUv=uv;vec3 p=position;float b=sin(uv.x*3.14159);p.y+=b*uVel*0.0016;p.x+=(uv.y-.5)*uVel*0.0007;p.z+=uHover*b*0.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
    var fs = 'precision highp float;varying vec2 vUv;uniform sampler2D uTex;uniform float uRa;uniform float uTa;uniform float uVel;uniform float uTime;uniform vec2 uMouse;uniform float uHover;uniform float uReveal;' +
      'void main(){if(vUv.y>uReveal)discard;vec2 s=uRa>uTa?vec2(1.,uTa/uRa):vec2(uRa/uTa,1.);vec2 uv=(vUv-.5)*s+.5;uv=(uv-.5)*(1.-.06*uHover)+.5;' +
      'vec2 q=vec2(uRa,1.);float d=distance(vUv*q,uMouse*q);vec2 dir=normalize((vUv-uMouse)*q+vec2(1e-4));float w=sin(d*26.-uTime*4.)*exp(-d*4.2)*uHover*.014;uv+=dir*w/q;' +
      'float sh=uVel*0.00035;vec4 c;c.r=texture2D(uTex,uv+vec2(0.,sh)).r;c.g=texture2D(uTex,uv).g;c.b=texture2D(uTex,uv-vec2(0.,sh)).b;c.a=1.;' +
      'float edge=smoothstep(uReveal-.02,uReveal,vUv.y);c.rgb=mix(c.rgb,vec3(.93,.9,.84),edge*step(uReveal,.999)*.0);gl_FragColor=c;}';
    var loader = new THREE.TextureLoader(), items = [];
    $$('[data-gl]').forEach(function (fig) {
      var ph = $('.gi-ph', fig), im = $('img', fig);
      var u = { uTex: { value: null }, uRa: { value: 1 }, uTa: { value: 1 }, uVel: { value: 0 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(.5, .5) }, uHover: { value: 0 }, uReveal: { value: reduced ? 1 : 0 } };
      var mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true });
      var mesh = new THREE.Mesh(geo, mat); mesh.visible = false; scene.add(mesh);
      var it = { fig: fig, ph: ph, mesh: mesh, u: u, hover: 0, ready: false };
      loader.load(im.currentSrc || im.src, function (t) {
        t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
        u.uTex.value = t; u.uTa.value = t.image.width / t.image.height; it.ready = true; wake(600);
      });
      fig.addEventListener('mouseenter', function () { it.hover = 1; wake(1500); });
      fig.addEventListener('mouseleave', function () { it.hover = 0; wake(1500); });
      fig.addEventListener('mousemove', function (e) { var r = ph.getBoundingClientRect(); u.uMouse.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); wake(800); });
      if (!reduced) ScrollTrigger.create({ trigger: ph, start: 'top 88%', once: true, onEnter: function () { wake(2200); gsap.to(u.uReveal, { value: 1.001, duration: 1.7, ease: 'expo.inOut' }); } });
      items.push(it);
    });
    document.documentElement.classList.add('gl-on');
    var vis = true, vel = 0, t0 = performance.now(), awake = 0, lastY = -1;
    function wake(ms) { awake = Math.max(awake, performance.now() + (ms || 600)); }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; canvas.style.visibility = vis ? 'visible' : 'hidden'; }, { rootMargin: '200px' }).observe($('#galGrid'));
    function frame() {
      if (!vis || document.hidden) return;
      var nowT = performance.now(), sy = window.scrollY;
      if (sy !== lastY) { lastY = sy; wake(500); }
      if (nowT > awake && Math.abs(vel) < .05) return;
      var target = lenis ? lenis.velocity : 0; if (isNaN(target)) target = 0;
      target = Math.max(-60, Math.min(60, target)); vel += (target - vel) * .15;
      var time = (performance.now() - t0) / 1000;
      items.forEach(function (it) {
        var r = it.ph.getBoundingClientRect();
        var on = it.ready && r.bottom > -80 && r.top < H + 80;
        it.mesh.visible = on; if (!on) return;
        it.mesh.scale.set(r.width, r.height, 1);
        it.mesh.position.set(r.left + r.width / 2 - W / 2, -(r.top + r.height / 2 - H / 2), 0);
        var u = it.u; u.uRa.value = r.width / r.height; u.uVel.value = vel; u.uTime.value = time;
        u.uHover.value += (it.hover - u.uHover.value) * .08;
      });
      renderer.render(scene, cam);
    }
    gsap.ticker.add(frame);
    window.addEventListener('resize', function () {
      W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
      cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix(); wake(600);
    });
  }
  if (window.THREE) initGL();

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
