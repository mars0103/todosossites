(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var P = window.PRODUTOS || [];
  var REDUZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var CATS = ['Eletrônicos', 'Casa e Cozinha', 'Moda e Calçados'];
  var app = $('#app');
  var timers = [];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function byId(id) { return P.filter(function (p) { return p.id === id; })[0]; }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var cart = store.get('ml_cart', []).filter(function (i) { return byId(i.id); });
  function saveCart() { store.set('ml_cart', cart); var n = cart.reduce(function (a, i) { return a + i.qty; }, 0); $('#cartN').textContent = n; $('#cartN').style.display = n ? '' : 'none'; }
  var toastTm; function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 2400); }
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }

  /* ---------- helpers de produto ---------- */
  function desc(p) { return p.de ? Math.round((1 - p.preco / p.de) * 100) : 0; }
  function parc(p) { var n = p.preco >= 120 ? 12 : p.preco >= 60 ? 6 : 3; return { n: n, v: p.preco / n }; }
  function stars(p) { var f = Math.round(p.rating); return '<span class="stars"><s>' + '★'.repeat(f) + '☆'.repeat(5 - f) + '</s>' + p.aval.toLocaleString('pt-BR') + '</span>'; }
  function card(p, row) {
    var d = desc(p), c = parc(p);
    return '<a class="pc' + (row ? ' row' : '') + ' reveal" href="#/produto/' + p.id + '">' +
      (d >= 25 ? '<span class="tag">OFERTA DO DIA</span>' : '') +
      '<span class="fav" data-fav aria-hidden="true">♡</span>' +
      '<div class="im"><img src="' + p.img + '" alt="' + esc(p.titulo) + '" loading="lazy"></div>' +
      '<div class="bd">' +
      (p.de ? '<span class="de">' + brl(p.de) + '</span>' : '') +
      '<div class="pr"><strong>' + brl(p.preco) + '</strong>' + (d ? '<em>' + d + '% OFF</em>' : '') + '</div>' +
      '<span class="par">em ' + c.n + 'x ' + brl(c.v) + ' sem juros</span>' +
      (p.frete ? '<span class="fr">Frete grátis' + (p.full ? ' <i>⚡ FULL</i>' : '') + '</span>' : '') +
      '<h4>' + esc(p.titulo) + '</h4>' + stars(p) + '<span class="vd">por ' + esc(p.vend) + '</span>' +
      '</div></a>';
  }

  /* ---------- totais ---------- */
  var CK = { step: 2, addr: {}, ship: 'padrao', pay: 'pix', cupom: '', cardMode: 'pos', card: {}, pixStart: 0 };
  function subtotal() { return cart.reduce(function (a, i) { return a + byId(i.id).preco * i.qty; }, 0); }
  function frete() { var s = subtotal(); if (CK.ship === 'expresso') return 24.9; return s >= 79 ? 0 : 19.9; }
  function totals() {
    var s = subtotal(), f = frete(), cup = CK.cupom === 'MERCADOPAGO10' ? s * 0.1 : 0, pix = CK.pay === 'pix' && CK.step >= 2 ? (s - cup) * 0.05 : 0;
    return { s: s, f: f, cup: cup, pix: pix, t: s + f - cup - pix };
  }

  /* ---------- roteador ---------- */
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), a = h.split('?'), path = a[0].split('/').filter(Boolean);
    return { path: path, qs: new URLSearchParams(a[1] || '') };
  }
  function go(h) { location.hash = h; }
  function route() {
    clearTimers(); if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(function (t) { t.kill(); }); $('#sov').hidden = true; document.body.classList.remove('lock'); $('#hd').classList.remove('dk');
    var r = parse(), pg = r.path[0] || 'home';
    $$('#catsNav a').forEach(function (a) { a.classList.toggle('on', a.dataset.k === (r.qs.get('cat') || pg)); });
    ({ home: pgHome, busca: pgBusca, produto: pgProduto, carrinho: pgCarrinho, checkout: pgCheckout, pedidos: pgPedidos }[pg] || pgHome)(r);
    window.scrollTo(0, 0);
    enter();
  }
  function enter() {
    if (!window.gsap || REDUZ) return;
    var els = $$('#app .reveal'); if (!els.length) return;
    var vh = innerHeight;
    var now = els.filter(function (e) { return e.getBoundingClientRect().top < vh * .95; }), later = els.filter(function (e) { return now.indexOf(e) < 0; });
    gsap.fromTo(now.slice(0, 30), { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
    if (window.ScrollTrigger && later.length) {
      gsap.set(later, { autoAlpha: 0, y: 40 });
      ScrollTrigger.batch(later, { start: 'top 92%', once: true, onEnter: function (b) { gsap.to(b, { autoAlpha: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }); } });
    }
  }

  /* ---------- HOME ---------- */
  function countdown() {
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() { var n = new Date(), e = new Date(n); e.setHours(23, 59, 59, 999); var d = Math.max(0, e - n), h = Math.floor(d / 3.6e6), m = Math.floor(d % 3.6e6 / 6e4), s = Math.floor(d % 6e4 / 1e3); var el = $('#timer'); if (el) el.innerHTML = '<b>' + pad(h) + '</b>:<b>' + pad(m) + '</b>:<b>' + pad(s) + '</b>'; }
    tick(); timers.push(setInterval(tick, 1000));
  }
  function pgHome() {
    var ofertas = P.filter(function (p) { return desc(p) >= 20; }).sort(function (a, b) { return desc(b) - desc(a); }).slice(0, 10);
    var vend = P.slice().sort(function (a, b) { return b.vendidos - a.vendidos; }).slice(0, 8);
    function im(id, cls, d) { return '<img class="' + cls + '" data-d="' + d + '" src="img/p/' + id + '.webp" alt="">'; }
    app.innerHTML =
      '<section class="ah" id="ah"><div class="ah-txt">' +
      '<p class="eyebrow reveal">Mercado Livre <i>+</i> Mercado Pago</p>' +
      '<h1 class="reveal">Tudo o que você quer.<br><span class="grad">Chegando amanhã.</span></h1>' +
      '<p class="sub reveal">Milhares de produtos com frete grátis e pagamento em um toque. Pix com 5% de desconto.</p>' +
      '<div class="ah-cta reveal"><a class="btn blue pill" href="#/busca">Comprar agora</a><a class="lk" href="#/busca?sort=desc">Ver as ofertas</a></div></div>' +
      '<div class="ah-stage" id="ahStage"><i class="glow"></i>' + im('fone', 'p1', -40) + im('smartwatch', 'p2', 60) + im('celular', 'p3', -90) + im('camera', 'p4', 50) + im('tenis', 'p5', -30) + '</div></section>' +

      '<section class="chap dark" id="chap1"><div class="chap-in"><div class="chap-t"><p class="eyebrow">Câmera Mirrorless</p><h2>Capture tudo.<br><span class="grad2">Nos mínimos detalhes.</span></h2></div>' +
      '<img class="chap-img" src="img/p/camera.webp" alt="Câmera mirrorless">' +
      '<div class="chap-stats"><div><b data-n="24">0</b><span>megapixels</span></div><div><b data-n="60">0</b><span>quadros por segundo em 4K</span></div><div><b data-n="5">0</b><span>eixos de estabilização</span></div></div>' +
      '<a class="btn blue pill chap-btn" href="#/produto/camera">Comprar por ' + brl(byId('camera').preco) + '</a></div></section>' +

      '<section class="wrap bento-sec"><h2 class="shead reveal">Descubra. <span>Tudo em um só lugar.</span></h2><div class="bento">' +
      '<a class="bt b-eletro reveal" href="#/busca?cat=' + encodeURIComponent('Eletrônicos') + '"><div><p class="eyebrow">Eletrônicos</p><h3>Tecnologia que<br>acompanha você.</h3><span class="lk">Ver tudo</span></div><img src="img/p/celular.webp" alt=""></a>' +
      '<a class="bt b-casa reveal" href="#/busca?cat=' + encodeURIComponent('Casa e Cozinha') + '"><div><p class="eyebrow">Casa</p><h3>Cozinha<br>inteligente.</h3></div><img src="img/p/airfryer.webp" alt=""></a>' +
      '<a class="bt b-moda reveal" href="#/busca?cat=' + encodeURIComponent('Moda e Calçados') + '"><div><p class="eyebrow">Moda</p><h3>Estilo em<br>cada passo.</h3></div><img src="img/p/mochila.webp" alt=""></a>' +
      '<a class="bt b-hav reveal" href="#/busca?q=havaianas"><div><p class="eyebrow">Loja oficial</p><h3>Havaianas.</h3><span class="lk">Ver a loja</span></div><div class="trio"><img src="img/p/he26.webp" alt=""><img src="img/p/h11.webp" alt=""><img src="img/p/he37.webp" alt=""></div></a>' +
      '</div></section>' +

      '<section class="chap2" id="chap2"><div class="wrap chap2-in"><img class="reveal" src="img/p/fone.webp" alt=""><div class="reveal"><p class="eyebrow">Áudio</p><h2>Silêncio.<br>Só você e a música.</h2><p class="sub">Cancelamento ativo de ruído e 40 horas de bateria. Entrega no mesmo dia na sua cidade.</p><div class="stats"><div><b data-n="40">0</b><span>horas de bateria</span></div><div><b data-n="12">0</b><span>parcelas sem juros</span></div><div><b data-n="5">0</b><span>% de desconto no Pix</span></div></div><a class="btn blue pill" href="#/produto/fone">Comprar</a></div></div></section>' +

      '<section class="wrap sec"><div class="sec-h reveal"><h2 class="shead" style="margin:0">Ofertas do dia.</h2><span class="timer">Termina em <span id="timer"></span></span></div><div class="rail">' + ofertas.map(function (p) { return card(p); }).join('') + '</div></section>' +

      '<section class="mpband" id="mpband"><div class="wrap"><div class="reveal"><span class="mp-pill">Mercado Pago</span><h3>Compre agora,<br><em>pague do seu jeito.</em></h3><p>Finalize sem sair daqui. Pix com 5% de desconto na hora, cartão em até 12x sem juros ou o saldo da sua conta. No cartão, você aproxima na maquininha.</p><ul><li>Pix −5%</li><li>12x sem juros</li><li>Boleto</li><li>Saldo na conta</li></ul><a class="btn yellow pill" href="#/busca">Começar a comprar</a></div><div class="mpcard reveal"><i class="disc"></i><img id="tilt" src="img/cartao-clean.png" alt="Cartão Mercado Pago"></div></div></section>' +

      '<section class="wrap sec"><h2 class="shead reveal">Os mais vendidos.</h2><div class="grid">' + vend.map(function (p) { return card(p); }).join('') + '</div></section>';
    countdown(); tilt(); homeMotion();
  }
  function homeMotion() {
    if (!window.ScrollTrigger || REDUZ) { $$('[data-n]').forEach(function (e) { e.textContent = e.dataset.n; }); return; }
    // parallax do hero
    $$('#ahStage img').forEach(function (img) { gsap.to(img, { y: +img.dataset.d, ease: 'none', scrollTrigger: { trigger: '#ah', start: 'top top', end: 'bottom top', scrub: true } }); });
    gsap.fromTo('#ahStage img', { y: 80, autoAlpha: 0, scale: .9 }, { y: 0, autoAlpha: 1, scale: 1, duration: 1.2, stagger: .1, ease: 'power3.out', delay: .1 });
    // capítulo da câmera: fixa na tela e aproxima
    var big = innerWidth > 820;
    var tl = gsap.timeline({ scrollTrigger: { trigger: '#chap1', start: 'top top', end: big ? '+=130%' : 'bottom bottom', scrub: .6, pin: big, anticipatePin: 1, onToggle: function (t) { $('#hd').classList.toggle('dk', t.isActive); } } });
    tl.fromTo('.chap-img', { scale: .55, y: 120 }, { scale: 1, y: 0, ease: 'none', duration: 1 }, 0)
      .fromTo('.chap-t', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .35 }, 0)
      .fromTo('.chap-stats > div', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: .12, duration: .3 }, .55)
      .fromTo('.chap-btn', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .25 }, .85);
    // contadores
    $$('[data-n]').forEach(function (e) {
      var n = +e.dataset.n, o = { v: 0 };
      ScrollTrigger.create({ trigger: e, start: 'top 90%', once: true, onEnter: function () { gsap.to(o, { v: n, duration: 1.6, ease: 'power2.out', onUpdate: function () { e.textContent = Math.round(o.v); } }); } });
    });
    gsap.fromTo('.chap2-in img', { rotate: -8, scale: .9 }, { rotate: 6, scale: 1.05, ease: 'none', scrollTrigger: { trigger: '#chap2', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  function carousel() {
    var sl = $$('#hero .slide'), dots = $$('#dots button'), i = 0;
    function show(n) {
      var from = sl[i]; i = (n + sl.length) % sl.length; var to = sl[i];
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      if (from === to) return;
      if (REDUZ || !window.gsap) { from.classList.remove('on'); to.classList.add('on'); return; }
      to.classList.add('on'); gsap.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: .7 });
      gsap.fromTo($$('h2,p,.btn', to), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .1, ease: 'power3.out' });
      gsap.fromTo($('.pic img', to), { x: 90, rotate: 8, autoAlpha: 0 }, { x: 0, rotate: 0, autoAlpha: 1, duration: 1, ease: 'power3.out' });
      gsap.to(from, { autoAlpha: 0, duration: .6, onComplete: function () { from.classList.remove('on'); } });
    }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k); reset(); }); });
    var iv; function reset() { clearInterval(iv); iv = setInterval(function () { show(i + 1); }, 5200); timers.push(iv); }
    reset();
  }
  function tilt() {
    var band = $('#mpband'), img = $('#tilt'); if (!band || !img || REDUZ) return;
    band.addEventListener('pointermove', function (e) { var r = band.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; img.style.transform = 'rotateY(' + (x * 26) + 'deg) rotateX(' + (-y * 20) + 'deg)'; });
    band.addEventListener('pointerleave', function () { img.style.transform = ''; });
  }

  /* ---------- BUSCA ---------- */
  var BQ = { q: '', cat: '', min: '', max: '', frete: false, sort: 'rel', view: 'grid' };
  function pgBusca(r) {
    BQ.q = r.qs.get('q') || ''; BQ.cat = r.qs.get('cat') || ''; BQ.sort = r.qs.get('sort') || 'rel'; BQ.min = ''; BQ.max = ''; BQ.frete = false;
    app.innerHTML = '<div class="wrap"><div class="crumb reveal"><a href="#/">Início</a> › <span>' + (BQ.cat ? esc(BQ.cat) : BQ.q ? 'Resultados' : 'Todos os produtos') + '</span></div>' +
      '<div class="sp-lay"><aside class="side reveal" id="side"></aside><section><div class="sortbar reveal"><span id="cnt"></span><label>Ordenar por <select id="sort"><option value="rel">Mais relevantes</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="desc">Maiores descontos</option><option value="vend">Mais vendidos</option></select></label></div><div id="res"></div></section></div></div>';
    $('#sort').value = BQ.sort;
    $('#sort').addEventListener('change', function () { BQ.sort = this.value; results(); });
    side(); results();
  }
  function match(p) {
    if (BQ.cat && p.cat !== BQ.cat) return false;
    if (BQ.frete && !p.frete) return false;
    if (BQ.min !== '' && p.preco < +BQ.min) return false;
    if (BQ.max !== '' && p.preco > +BQ.max) return false;
    if (BQ.q) { var hay = (p.titulo + ' ' + p.cat + ' ' + p.vend + ' ' + p.desc).toLowerCase(); return BQ.q.toLowerCase().split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; }); }
    return true;
  }
  function side() {
    var h = '<h1>' + (BQ.cat || (BQ.q ? esc(BQ.q) : 'Todos os produtos')) + '</h1><div class="cnt" id="cnt2"></div>' +
      '<div class="fgroup"><h5>Categorias</h5><button data-cat="" class="' + (!BQ.cat ? 'on' : '') + '">Todas</button>' + CATS.map(function (c) { return '<button data-cat="' + c + '" class="' + (BQ.cat === c ? 'on' : '') + '">' + c + '</button>'; }).join('') + '</div>' +
      '<div class="fgroup"><h5>Preço</h5><div class="rg"><input type="number" id="pmin" placeholder="Mín." min="0" value="' + BQ.min + '"><input type="number" id="pmax" placeholder="Máx." min="0" value="' + BQ.max + '"></div></div>' +
      '<div class="fgroup"><h5>Envio</h5><label><input type="checkbox" id="ffrete"' + (BQ.frete ? ' checked' : '') + '> Frete grátis</label></div>' +
      '<div class="fgroup"><h5>Visualização</h5><button data-view="grid" class="' + (BQ.view === 'grid' ? 'on' : '') + '">Grade</button><button data-view="list" class="' + (BQ.view === 'list' ? 'on' : '') + '">Lista</button></div>';
    var s = $('#side'); s.innerHTML = h;
    $$('[data-cat]', s).forEach(function (b) { b.addEventListener('click', function () { BQ.cat = b.dataset.cat; side(); results(); }); });
    $$('[data-view]', s).forEach(function (b) { b.addEventListener('click', function () { BQ.view = b.dataset.view; side(); results(); }); });
    $('#ffrete', s).addEventListener('change', function () { BQ.frete = this.checked; results(); });
    var t; function pr() { clearTimeout(t); t = setTimeout(function () { BQ.min = $('#pmin').value; BQ.max = $('#pmax').value; results(); }, 350); }
    $('#pmin', s).addEventListener('input', pr); $('#pmax', s).addEventListener('input', pr);
  }
  function results() {
    var l = P.filter(match);
    var f = { menor: function (a, b) { return a.preco - b.preco; }, maior: function (a, b) { return b.preco - a.preco; }, desc: function (a, b) { return desc(b) - desc(a); }, vend: function (a, b) { return b.vendidos - a.vendidos; } }[BQ.sort];
    if (f) l.sort(f);
    $('#cnt').textContent = l.length + ' resultado' + (l.length === 1 ? '' : 's'); var c2 = $('#cnt2'); if (c2) c2.textContent = l.length + ' resultados';
    var box = $('#res');
    if (!l.length) { box.innerHTML = '<div class="empty"><h3>Não encontramos resultados</h3><p>Revise a busca ou tire alguns filtros.</p><a class="btn blue" href="#/busca">Ver todos os produtos</a></div>'; return; }
    box.className = BQ.view === 'list' ? 'list' : 'grid';
    box.innerHTML = l.map(function (p) { return card(p, BQ.view === 'list'); }).join('');
    if (window.gsap && !REDUZ) gsap.fromTo($$('.pc', box).slice(0, 30), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, stagger: .03, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
  }

  /* ---------- PRODUTO ---------- */
  function pgProduto(r) {
    var p = byId(r.path[1]); if (!p) { go('#/busca'); return; }
    var d = desc(p), c = parc(p), q = 1, rel = P.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 8);
    var qa = [['Tem garantia?', 'Sim! Garantia de 12 meses direto com o vendedor e Compra Garantida do Mercado Livre.'], ['Faz entrega rápida?', 'Sim, enviamos no mesmo dia para pedidos pagos até as 15h.'], ['Aceita Pix?', 'Aceita. No Pix você ganha 5% de desconto pagando com Mercado Pago.']];
    app.innerHTML = '<div class="wrap"><div class="crumb reveal"><a href="#/">Início</a> › <a href="#/busca?cat=' + encodeURIComponent(p.cat) + '">' + p.cat + '</a></div>' +
      '<div class="pdp2"><div class="gal2 reveal"><div class="main" id="zoom"><img src="' + p.img + '" alt="' + esc(p.titulo) + '"></div><div class="badges"><span>Compra Garantida</span>' + (p.frete ? '<span>Frete grátis</span>' : '') + (p.full ? '<span>⚡ Full</span>' : '') + '</div></div>' +
      '<div class="info2 reveal"><p class="eyebrow">' + p.cond + ' · ' + p.vendidos.toLocaleString('pt-BR') + ' vendidos</p><h1>' + esc(p.titulo) + '</h1>' + stars(p) +
      '<div class="price2">' + (p.de ? '<span class="de">' + brl(p.de) + '</span>' : '') + '<div class="pr"><strong>' + brl(p.preco) + '</strong>' + (d ? '<em>' + d + '% OFF</em>' : '') + '</div>' +
      '<p>ou <b>12x</b> ' + (c.n === 12 ? '' : '') + 'de <b>' + brl(c.v) + '</b> sem juros</p><p class="pixp">' + brl(p.preco * .95) + ' no Pix com Mercado Pago</p></div>' +
      '<div class="buy2" id="buy2"><div class="ship">' + (p.frete ? '<b>Frete grátis.</b> Chega amanhã ' + (p.full ? '· ⚡ Full' : '') : 'Calcule o frete abaixo') + '</div>' +
      '<div class="cep"><input id="cep" inputmode="numeric" maxlength="9" placeholder="Digite seu CEP"><button class="btn soft" id="cepGo">Calcular</button></div><div class="cep-res" id="cepRes"></div>' +
      '<div class="qty"><span>Quantidade</span><span class="ctl"><button id="qm" aria-label="Menos">−</button><span id="qv">1</span><button id="qp" aria-label="Mais">+</button></span><small>' + p.est + ' disponíveis</small></div>' +
      '<button class="btn blue big pill" id="buyNow">Comprar agora</button><button class="btn ghost big pill" id="addCart">Adicionar ao carrinho</button>' +
      '<div class="seller">Vendido por <b>' + esc(p.vend) + '</b> <span class="lid">' + p.lider + '</span></div></div></div></div>' +
      '<section class="spec2"><h2 class="shead reveal">Destaques.</h2><div class="spec-tiles">' + p.specs.map(function (x) { return '<div class="st2 reveal"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div></section>' +
      '<section class="story reveal"><p>' + esc(p.desc) + '</p></section>' +
      '<section class="qa reveal"><h2 class="shead">Perguntas e respostas.</h2>' + qa.map(function (x) { return '<div><b>' + x[0] + '</b><p>' + x[1] + '</p></div>'; }).join('') + '</section>' +
      '<section class="sec"><h2 class="shead reveal">Você também vai gostar.</h2><div class="rail">' + rel.map(function (x) { return card(x); }).join('') + '</div></section></div>' +
      '<div class="sbar" id="sbar"><img src="' + p.img + '" alt=""><div><b>' + esc(p.titulo) + '</b><span>' + brl(p.preco) + '</span></div><button class="btn blue pill" id="sbarBuy">Comprar</button></div>';
    var z = $('#zoom'), zi = $('img', z);
    z.addEventListener('pointermove', function (e) { var b = z.getBoundingClientRect(); zi.style.transformOrigin = ((e.clientX - b.left) / b.width * 100) + '% ' + ((e.clientY - b.top) / b.height * 100) + '%'; zi.style.transform = 'scale(1.8)'; });
    z.addEventListener('pointerleave', function () { zi.style.transform = ''; });
    $('#qm').addEventListener('click', function () { q = Math.max(1, q - 1); $('#qv').textContent = q; });
    $('#qp').addEventListener('click', function () { q = Math.min(p.est, q + 1); $('#qv').textContent = q; });
    $('#cep').addEventListener('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 8); this.value = v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v; });
    $('#cepGo').addEventListener('click', function () { var v = $('#cep').value.replace(/\D/g, ''); $('#cepRes').textContent = v.length === 8 ? (p.frete ? 'Frete grátis, chega em até 2 dias úteis.' : 'R$ 19,90, chega em até 5 dias úteis.') : 'Digite um CEP válido.'; });
    function add(n) { var it = cart.filter(function (i) { return i.id === p.id; })[0]; if (it) it.qty = Math.min(p.est, it.qty + n); else cart.push({ id: p.id, qty: n }); saveCart(); }
    $('#addCart').addEventListener('click', function () { add(q); toast('Adicionado ao carrinho'); if (window.gsap) gsap.fromTo('#cartBtn', { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); });
    function buy() { add(q); CK.step = 2; go('#/checkout'); }
    $('#buyNow').addEventListener('click', buy); $('#sbarBuy').addEventListener('click', buy);
    if ('IntersectionObserver' in window) { var sb = $('#sbar'), io = new IntersectionObserver(function (en) { if (!document.body.contains(sb)) { io.disconnect(); return; } sb.classList.toggle('on', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }); io.observe($('#buyNow')); }
  }

  /* ---------- CARRINHO ---------- */
  function pgCarrinho() {
    if (!cart.length) { app.innerHTML = '<div class="wrap" style="padding:40px 20px"><div class="empty reveal"><h3>Seu carrinho está vazio</h3><p>Escolha seus produtos e finalize a compra com Mercado Pago.</p><a class="btn blue" href="#/busca">Continuar comprando</a></div></div>'; return; }
    function draw() {
      var s = subtotal(), f = s >= 79 ? 0 : 19.9, cup = CK.cupom === 'MERCADOPAGO10' ? s * .1 : 0;
      app.innerHTML = '<div class="wrap"><div class="cart-lay"><div class="panel reveal"><h3 style="font-size:20px;margin-bottom:6px">Carrinho (' + cart.length + ')</h3>' +
        cart.map(function (i) { var p = byId(i.id); return '<div class="citem"><a href="#/produto/' + p.id + '"><img src="' + p.img + '" alt=""></a><div><h4>' + esc(p.titulo) + '</h4><div class="sm"><button data-rm="' + p.id + '">Excluir</button><span>por ' + esc(p.vend) + '</span></div><div class="qty" style="margin-top:10px"><span class="ctl"><button data-q="-1" data-id="' + p.id + '">−</button><span>' + i.qty + '</span><button data-q="1" data-id="' + p.id + '">+</button></span></div></div><div class="tot"><span class="sm">' + (p.frete ? '<span style="color:var(--green)">Frete grátis</span>' : '') + '</span><strong>' + brl(p.preco * i.qty) + '</strong></div></div>'; }).join('') + '</div>' +
        '<aside class="panel sum reveal"><h3>Resumo da compra</h3><div class="ln"><span>Produtos</span><span>' + brl(s) + '</span></div><div class="ln"><span>Envio</span><span class="' + (f ? '' : 'gr') + '">' + (f ? brl(f) : 'Grátis') + '</span></div>' + (cup ? '<div class="ln gr"><span>Cupom MERCADOPAGO10</span><span>−' + brl(cup) + '</span></div>' : '') + '<div class="ln t"><span>Você pagará</span><span>' + brl(s + f - cup) + '</span></div>' +
        '<div class="cep" style="margin:16px 0"><input id="cup" placeholder="Cupom (ex.: MERCADOPAGO10)" value="' + esc(CK.cupom) + '"><button class="btn soft" id="cupGo" style="height:40px;padding:0 14px">Aplicar</button></div>' +
        '<a class="btn blue big" href="#/checkout" id="goCk">Continuar a compra</a><p style="font-size:12px;color:var(--g5);margin-top:12px;text-align:center">Você finaliza o pagamento com Mercado Pago.</p></aside></div></div>';
      $$('[data-rm]').forEach(function (b) { b.addEventListener('click', function () { cart = cart.filter(function (i) { return i.id !== b.dataset.rm; }); saveCart(); if (!cart.length) pgCarrinho(); else draw(); }); });
      $$('[data-q]').forEach(function (b) { b.addEventListener('click', function () { var it = cart.filter(function (i) { return i.id === b.dataset.id; })[0]; it.qty = Math.max(1, Math.min(byId(it.id).est, it.qty + +b.dataset.q)); saveCart(); draw(); }); });
      $('#cupGo').addEventListener('click', function () { var v = $('#cup').value.trim().toUpperCase(); if (v === 'MERCADOPAGO10') { CK.cupom = v; toast('Cupom aplicado: 10% OFF ✓'); } else { CK.cupom = ''; toast('Cupom inválido'); } draw(); });
      $('#goCk').addEventListener('click', function () { CK.step = 2; });
    }
    draw();
  }

  /* ---------- CHECKOUT (Mercado Pago) ---------- */
  function onlyDigits(s) { return String(s || '').replace(/\D/g, ''); }
  function sideSummary() {
    var t = totals();
    return '<aside class="card-box osum reveal"><h3>Resumo</h3>' + cart.map(function (i) { var p = byId(i.id); return '<div class="it"><img src="' + p.img + '" alt=""><div><b>' + esc(p.titulo.slice(0, 44)) + (p.titulo.length > 44 ? '…' : '') + '</b><br><span style="color:var(--g5)">Qtd. ' + i.qty + '</span></div><span>' + brl(p.preco * i.qty) + '</span></div>'; }).join('') +
      '<div class="sum" style="margin-top:10px"><div class="ln"><span>Produtos</span><span>' + brl(t.s) + '</span></div><div class="ln"><span>Envio</span><span class="' + (t.f ? '' : 'gr') + '">' + (t.f ? brl(t.f) : 'Grátis') + '</span></div>' + (t.cup ? '<div class="ln gr"><span>Cupom</span><span>−' + brl(t.cup) + '</span></div>' : '') + (t.pix ? '<div class="ln gr"><span>Pix 5% OFF</span><span>−' + brl(t.pix) + '</span></div>' : '') + '<div class="ln t"><span>Total</span><span id="totV">' + brl(t.t) + '</span></div></div></aside>';
  }
  function stepsBar(n) { return '<div class="steps reveal">' + ['Carrinho', 'Pagamento', 'Confirmação'].map(function (l, i) { return '<div class="' + (i + 1 < n ? 'done' : i + 1 === n ? 'on' : '') + '"><b>' + (i + 1 < n ? '✓' : i + 1) + '</b><span>' + l + '</span></div>'; }).join('') + '</div>'; }
  function pgCheckout() {
    if (!cart.length) { go('#/carrinho'); return; }
    ckPagamento();
  }
  function fld(id, label, val, ph, extra) { return '<div class="fld" id="f-' + id + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" value="' + esc(val || '') + '" placeholder="' + (ph || '') + '" ' + (extra || '') + '><small></small></div>'; }
  function setErr(id, msg) { var f = $('#f-' + id); if (!f) return; f.classList.toggle('err', !!msg); $('small', f).textContent = msg || ''; }
  function ckEntrega() {
    var a = CK.addr, s = subtotal();
    app.innerHTML = '<div class="wrap ck">' + stepsBar(1) + '<div class="ck-lay"><div>' +
      '<div class="card-box reveal"><h3>Endereço de entrega</h3>' + fld('nome', 'Nome completo', a.nome, 'Maria da Silva') +
      '<div class="row2">' + fld('cep', 'CEP', a.cep, '00000-000', 'inputmode="numeric" maxlength="9"') + fld('tel', 'Telefone', a.tel, '(11) 99999-9999', 'inputmode="numeric" maxlength="15"') + '</div>' +
      '<div class="row3">' + fld('rua', 'Rua', a.rua, 'Av. Paulista') + fld('num', 'Número', a.num, '1000') + fld('bairro', 'Bairro', a.bairro, 'Bela Vista') + '</div>' +
      '<div class="row2">' + fld('cidade', 'Cidade', a.cidade, 'São Paulo') + fld('uf', 'UF', a.uf, 'SP', 'maxlength="2" style="text-transform:uppercase"') + '</div></div>' +
      '<div class="card-box reveal"><h3>Forma de envio</h3>' +
      '<label class="opt ' + (CK.ship === 'padrao' ? 'on' : '') + '"><input type="radio" name="ship" value="padrao" ' + (CK.ship === 'padrao' ? 'checked' : '') + '><div class="t"><b>Padrão</b><span>Chega em até 5 dias úteis</span></div><span class="p">' + (s >= 79 ? '<span style="color:var(--green)">Grátis</span>' : brl(19.9)) + '</span></label>' +
      '<label class="opt ' + (CK.ship === 'expresso' ? 'on' : '') + '"><input type="radio" name="ship" value="expresso" ' + (CK.ship === 'expresso' ? 'checked' : '') + '><div class="t"><b>Expresso ⚡</b><span>Chega amanhã</span></div><span class="p">' + brl(24.9) + '</span></label>' +
      '<div class="step-nav"><a class="btn soft" href="#/carrinho">Voltar</a><button class="btn blue" id="next" style="flex:1">Continuar para o pagamento</button></div></div>' +
      '</div>' + sideSummary() + '</div></div>';
    var cep = $('#cep'); cep.addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 8); this.value = v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v; if (v.length === 8 && !$('#rua').value) { $('#rua').value = 'Av. Paulista'; $('#bairro').value = 'Bela Vista'; $('#cidade').value = 'São Paulo'; $('#uf').value = 'SP'; } });
    $('#tel').addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 11); this.value = v.length > 6 ? '(' + v.slice(0, 2) + ') ' + v.slice(2, v.length - 4) + '-' + v.slice(-4) : v.length > 2 ? '(' + v.slice(0, 2) + ') ' + v.slice(2) : v; });
    $$('input[name=ship]').forEach(function (r) { r.addEventListener('change', function () { CK.ship = r.value; ckEntrega(); }); });
    $('#next').addEventListener('click', function () {
      var ids = ['nome', 'cep', 'tel', 'rua', 'num', 'bairro', 'cidade', 'uf'], ok = true, d = {};
      ids.forEach(function (id) { var v = $('#' + id).value.trim(); d[id] = v; var bad = !v || (id === 'cep' && onlyDigits(v).length !== 8) || (id === 'tel' && onlyDigits(v).length < 10) || (id === 'uf' && v.length !== 2); setErr(id, bad ? 'Revise este campo' : ''); if (bad) ok = false; });
      if (!ok) { toast('Preencha os campos destacados'); return; }
      CK.addr = d; store.set('ml_addr', d); CK.step = 2; ckPagamento();
    });
    // pre-preenche para demonstração
    $('#demoFill') && 0;
    window.scrollTo(0, 0); enter();
  }

  function luhn(n) { var s = 0, alt = false; for (var i = n.length - 1; i >= 0; i--) { var d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; }
  function qrDraw(cv, seed) {
    var N = 29, S = 8, Q = 2, W = (N + Q * 2) * S; cv.width = cv.height = W; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = '#111';
    var s = seed; function rnd() { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }
    function finder(ox, oy) { for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) { var on = i === 0 || j === 0 || i === 6 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4); if (on) x.fillRect((ox + j + Q) * S, (oy + i + Q) * S, S, S); } }
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { var inF = (i < 8 && j < 8) || (i < 8 && j > N - 9) || (i > N - 9 && j < 8); if (!inF && rnd() > .52) x.fillRect((j + Q) * S, (i + Q) * S, S, S); }
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  }
  function ckPagamento() {
    var t = totals(), a = CK.addr;
    var tabs = [['pix', 'Pix', '−5%'], ['cartao', 'Cartão de crédito', ''], ['boleto', 'Boleto', ''], ['saldo', 'Saldo Mercado Pago', '']];
    app.innerHTML = '<div class="wrap ck">' + stepsBar(2) + '<div class="ck-lay"><div>' +
      '<div class="mpbox reveal"><div class="mpbox-h"><img src="img/logo-v3-collapsed.svg" alt=""><b>Pagar com Mercado Pago</b><span>🔒 ambiente seguro</span></div>' +
      '<div class="tabs" id="tabs">' + tabs.map(function (x) { return '<button data-p="' + x[0] + '" class="' + (CK.pay === x[0] ? 'on' : '') + '">' + x[1] + (x[2] ? ' <small>' + x[2] + '</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="mpbody" id="mpbody"></div>' +
      '<div class="mpfoot">🔐 Conceito de demonstração: nenhum pagamento real é processado e nenhum dado sai do seu navegador.</div></div>' +
      '</div><div id="sumBox">' + sideSummary() + '</div></div></div>';
    $$('#tabs button').forEach(function (b) { b.addEventListener('click', function () { CK.pay = b.dataset.p; $$('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); payBody(); refreshSum(); }); });
    payBody(); window.scrollTo(0, 0); enter();
  }
  function refreshSum() { var s = $('#sumBox'); if (s) s.innerHTML = sideSummary(); }
  function payBtn(label) { return '<button class="btn yellow big" id="payBtn" style="margin-top:6px">' + label + '</button>'; }
  function payBody() {
    clearTimers(); var b = $('#mpbody'), t = totals(), tot = brl(t.t);
    if (CK.pay === 'pix') {
      var code = '00020126580014br.gov.bcb.pix0136' + 'mlconceito-' + Date.now().toString(36) + '5204000053039865406' + t.t.toFixed(2) + '5802BR5913MERCADOLIVRE6009SAO PAULO62070503***6304' + (Math.floor(Math.random() * 65535)).toString(16).toUpperCase();
      b.innerHTML = '<div class="pixbox"><div class="qr"><canvas id="qrc"></canvas><div class="lg"><img src="img/logo-v3-collapsed.svg" alt=""></div></div><div><h4 style="font-size:20px">Pague ' + tot + ' com Pix</h4><p class="hint" style="margin:8px 0">Abra o app do seu banco, escolha Pix e leia o QR Code ou use o código copia e cola. Você já ganhou <b style="color:var(--y)">5% de desconto</b>.</p><div class="copia"><input id="copia" readonly value="' + code + '"><button class="btn soft" id="copyBtn" style="height:44px">Copiar</button></div><div class="pixst"><i class="pulse"></i><span id="pixSt">Aguardando pagamento… expira em <b id="pixT">15:00</b></span></div></div></div>' + payBtn('Já paguei: simular aprovação');
      qrDraw($('#qrc'), Math.floor(Math.random() * 1e9));
      var end = Date.now() + 15 * 60 * 1000; timers.push(setInterval(function () { var d = Math.max(0, end - Date.now()), el = $('#pixT'); if (el) el.textContent = ('0' + Math.floor(d / 6e4)).slice(-2) + ':' + ('0' + Math.floor(d % 6e4 / 1e3)).slice(-2); }, 1000));
      $('#copyBtn').addEventListener('click', function () { var i = $('#copia'); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } toast('Código Pix copiado ✓'); });
      $('#payBtn').addEventListener('click', function () { finish('Pix', 'aprovado'); });
    } else if (CK.pay === 'cartao' && CK.cardMode !== 'form') {
      posBody(b, t);
    } else if (CK.pay === 'cartao') {
      var c = CK.card;
      var maxN = t.t >= 120 ? 12 : t.t >= 60 ? 6 : 3, opts = ''; for (var i = 1; i <= maxN; i++) opts += '<option value="' + i + '">' + i + 'x de ' + brl(t.t / i) + (i === 1 ? ' (à vista)' : ' sem juros') + '</option>';
      b.innerHTML = '<div class="cc-wrap"><div class="cc3d"><div class="cc" id="cc"><div class="f"><span class="brand" id="ccBrand"></span><div class="chip"></div><div class="num" id="ccNum">•••• •••• •••• ••••</div><div class="nm" id="ccNm">NOME NO CARTÃO</div><div class="vl" id="ccVl">MM/AA</div></div><div class="b"><div class="bar"></div><div class="sig" id="ccCv">•••</div><small>Mercado Pago · cartão de demonstração</small></div></div></div>' +
        '<div><p class="hint">Quer testar? <button id="testCard" type="button">usar cartão de teste do Mercado Pago</button> · <button id="toPos" type="button">pagar na maquininha</button></p>' +
        fld('cnum', 'Número do cartão', c.num, '0000 0000 0000 0000', 'inputmode="numeric" maxlength="19" autocomplete="off"') + fld('cnome', 'Nome impresso no cartão', c.nome, 'Como está no cartão', 'autocomplete="off"') +
        '<div class="row2">' + fld('cval', 'Validade', c.val, 'MM/AA', 'inputmode="numeric" maxlength="5"') + fld('ccvv', 'Código de segurança', c.cvv, '123', 'inputmode="numeric" maxlength="4"') + '</div>' +
        fld('ccpf', 'CPF do titular', c.cpf, '000.000.000-00', 'inputmode="numeric" maxlength="14"') +
        '<div class="fld"><label for="cpar">Parcelas</label><select id="cpar">' + opts + '</select></div>' + payBtn('Pagar ' + tot) + '</div></div>';
      var cc = $('#cc'); $('#toPos').addEventListener('click', function () { CK.cardMode = 'pos'; payBody(); });
      function sync() { var n = onlyDigits($('#cnum').value); $('#ccNum').textContent = ($('#cnum').value || '•••• •••• •••• ••••'); $('#ccNm').textContent = ($('#cnome').value || 'NOME NO CARTÃO').toUpperCase(); $('#ccVl').textContent = $('#cval').value || 'MM/AA'; $('#ccCv').textContent = $('#ccvv').value || '•••'; $('#ccBrand').textContent = n[0] === '4' ? 'VISA' : n[0] === '5' ? 'master' : n[0] === '3' ? 'amex' : ''; CK.card = { num: $('#cnum').value, nome: $('#cnome').value, val: $('#cval').value, cvv: $('#ccvv').value, cpf: $('#ccpf').value }; }
      $('#cnum').addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 16); this.value = v.replace(/(.{4})/g, '$1 ').trim(); sync(); });
      $('#cval').addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 4); this.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; sync(); });
      $('#ccpf').addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 11); this.value = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); sync(); });
      $('#cnome').addEventListener('input', sync); $('#ccvv').addEventListener('input', function () { this.value = onlyDigits(this.value).slice(0, 4); sync(); });
      $('#ccvv').addEventListener('focus', function () { cc.classList.add('flip'); }); $('#ccvv').addEventListener('blur', function () { cc.classList.remove('flip'); });
      $('#testCard').addEventListener('click', function () { $('#cnum').value = '5031 4332 1540 6351'; $('#cnome').value = 'APRO'; $('#cval').value = '11/30'; $('#ccvv').value = '123'; $('#ccpf').value = '123.456.789-09'; sync(); toast('Dados do cartão de teste preenchidos'); });
      sync();
      $('#payBtn').addEventListener('click', function () {
        var n = onlyDigits($('#cnum').value), ok = true;
        var m = $('#cval').value.split('/'), mm = +m[0], yy = +m[1] + 2000, now = new Date();
        function chk(id, bad, msg) { setErr(id, bad ? msg : ''); if (bad) ok = false; }
        chk('cnum', n.length !== 16 || !luhn(n), 'Número de cartão inválido');
        chk('cnome', $('#cnome').value.trim().length < 2, 'Digite o nome impresso');
        chk('cval', !(mm >= 1 && mm <= 12) || yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1), 'Validade inválida');
        chk('ccvv', $('#ccvv').value.length < 3, 'Código inválido');
        chk('ccpf', onlyDigits($('#ccpf').value).length !== 11, 'CPF inválido');
        if (!ok) { toast('Revise os dados do cartão'); return; }
        var nm = $('#cnome').value.trim().toUpperCase(), par = +$('#cpar').value;
        processing(this, function () { if (nm === 'OTHE') { toast('Pagamento recusado. Tente outro cartão.'); return false; } finish('Cartão de crédito em ' + par + 'x', 'aprovado'); return true; });
      });
    } else if (CK.pay === 'boleto') {
      b.innerHTML = '<h4 style="font-size:20px;margin-bottom:8px">Boleto bancário</h4><p class="hint">Ao confirmar, geramos o boleto de <b style="color:#fff">' + tot + '</b>. O pedido é liberado em até 2 dias úteis após o pagamento, com vencimento em 3 dias.</p><label class="fld"><span style="color:#cfd3ff;font-size:13px;font-weight:600">CPF do pagador</span><input id="bcpf" placeholder="000.000.000-00" maxlength="14" inputmode="numeric"><small style="color:#ff9aa4;font-size:12px"></small></label>' + payBtn('Gerar boleto de ' + tot);
      $('#bcpf').addEventListener('input', function () { var v = onlyDigits(this.value).slice(0, 11); this.value = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); });
      $('#payBtn').addEventListener('click', function () { if (onlyDigits($('#bcpf').value).length !== 11) { toast('Digite um CPF válido'); return; } processing(this, function () { finish('Boleto', 'pendente'); return true; }); });
    } else {
      b.innerHTML = '<h4 style="font-size:20px;margin-bottom:8px">Saldo Mercado Pago</h4><div style="background:#ffffff10;border:1px solid #ffffff22;border-radius:12px;padding:18px;display:flex;justify-content:space-between;align-items:center;margin:12px 0"><div><div style="font-size:13px;color:#A9ADD6">Dinheiro na conta (rende 105% do CDI)</div><div style="font-size:30px;font-weight:800">R$ 2.480,00</div></div><span style="font-size:30px">💰</span></div>' + (t.t > 2480 ? '<p class="hint" style="color:#ff9aa4">Saldo insuficiente para esta compra. Escolha outra forma de pagamento.</p>' : '<p class="hint">O valor é descontado na hora, sem taxas.</p>' + payBtn('Pagar ' + tot + ' com saldo'));
      var pb = $('#payBtn'); if (pb) pb.addEventListener('click', function () { processing(this, function () { finish('Saldo Mercado Pago', 'aprovado'); return true; }); });
    }
  }
  /* maquininha do Mercado Pago (portada do site de referência) */
  function posBody(b, t) {
    var maxN = t.t >= 120 ? 12 : t.t >= 60 ? 6 : 3, opts = ''; for (var i = 1; i <= maxN; i++) opts += '<option value="' + i + '">' + i + 'x de ' + brl(t.t / i) + (i === 1 ? ' (à vista)' : ' sem juros') + '</option>';
    var cents = Math.round(t.t * 100);
    b.innerHTML = '<div class="ptlay"><div class="ptdev" id="pt">' +
      '<div class="pt-receipt" id="receipt"><img src="img/logo-v3-full.svg" alt=""><div class="r-title">COMPROVANTE</div><div class="r-row"><span>Venda</span><strong id="rAmt">R$ 0,00</strong></div><div class="r-row"><span>MASTER •••• 6351</span><span>Crédito</span></div><div class="r-ok">APROVADO</div><small id="rMeta"></small></div>' +
      '<div class="pt-side"></div><div class="pt-body"><div class="pt-head"><img class="pt-mark" src="img/logo-v3-collapsed.svg" alt=""><i class="pt-slot"></i><i class="pt-led"></i></div>' +
      '<div class="pt-bezel"><i class="pt-cam"></i><div class="pt-screen" id="ptScreen">' +
      '<div class="v" data-v="amount"><div class="v-status"><span>12:30</span><span></span></div><div class="v-tabs"><span class="on">Valor</span><span>Catálogo</span></div><div class="v-amount-val"><small>R$</small><b id="amtNum">0,00</b></div><div class="v-note">Valor do seu pedido</div>' +
      '<div class="v-pad" id="pad"><button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button data-k="back">⌫</button><button data-k="0">0</button><button data-k="plus">+</button></div><button class="v-charge" id="btnCharge">Cobrar</button></div>' +
      '<div class="v" data-v="wait"><div class="v-status"><span>12:30</span><span></span></div><div class="v-center"><div class="v-nfc"><i></i><i></i><i></i><svg viewBox="0 0 24 24"><path d="M6 8.3a7.4 7.4 0 0 1 0 7.4M9.5 6.2a11.8 11.8 0 0 1 0 11.6M13 4.1a15.9 15.9 0 0 1 0 15.8"/></svg></div><div class="v-total" id="waitAmt">R$ 0,00</div><h4>Aproxime, insira<br>ou passe o cartão</h4></div><button class="v-link" id="btnCancel">Cancelar</button></div>' +
      '<div class="v" data-v="proc"><div class="v-status"><span>12:30</span><span></span></div><div class="v-center"><div class="v-spin"></div><h4>Processando…</h4><div class="v-sub">Não retire o cartão</div></div></div>' +
      '<div class="v" data-v="ok"><div class="v-status"><span>12:30</span><span></span></div><div class="v-center"><svg class="v-check" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 13-15"/></svg><h4>Pagamento aprovado</h4><div class="v-total" id="okAmt">R$ 0,00</div><div class="v-sub">MASTER •••• 6351 · Crédito</div></div></div>' +
      '</div></div><div class="pt-chin"><img src="img/logo-v3-collapsed.svg" alt=""></div></div></div>' +
      '<div class="pttray"><div class="par"><label for="cpar">Parcelas</label><select id="cpar">' + opts + '</select></div><p class="tray-hint" id="trayHint"></p><div class="dragcard" id="dragcard"><div class="dragcard-in" id="dragcardIn"><img src="img/cartao-clean.png" alt="Cartão Mercado Pago" draggable="false"></div></div><button class="lnk" id="manual" type="button">prefiro digitar os dados do cartão</button></div>' +
      '</div><div class="pt-toast" id="ptToast"></div>';
    var pt = $('#pt'), receipt = $('#receipt'), card = $('#dragcard'), cardIn = $('#dragcardIn'), hint = $('#trayHint'), toastEl = $('#ptToast');
    var views = { amount: $('[data-v=amount]'), wait: $('[data-v=wait]'), proc: $('[data-v=proc]'), ok: $('[data-v=ok]') };
    var HINTS = { amount: 'Toque em <b>Cobrar</b><br>na maquininha', wait: 'Agora pegue o cartão e<br>arraste até a maquininha', proc: 'Lendo o cartão…', ok: 'Pagamento concluído' };
    var state = 'amount', busy = false, holdCall = null, dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    function fmt(c) { return (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    $('#amtNum').textContent = fmt(cents); $('#waitAmt').textContent = brl(t.t); $('#okAmt').textContent = brl(t.t);
    gsap.set([views.amount, views.wait, views.proc, views.ok], { autoAlpha: 0 }); gsap.set(views.amount, { autoAlpha: 1 });
    gsap.set(card, { rotation: -7, transformPerspective: 900 }); gsap.set(receipt, { yPercent: 100 });
    var float = REDUZ ? null : gsap.to(cardIn, { y: -10, rotation: 1.6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    hint.innerHTML = HINTS.amount;
    var mb = $('.mpbox'); if (mb) window.scrollTo({ top: mb.getBoundingClientRect().top + window.scrollY - 150, behavior: REDUZ ? 'auto' : 'smooth' });
    function setState(next) {
      var prev = views[state]; state = next;
      gsap.to(prev, { autoAlpha: 0, y: -12, duration: .22, ease: 'power2.in', overwrite: true });
      gsap.fromTo(views[next], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .45, delay: .16, ease: 'power3.out', overwrite: true });
      var ready = next === 'wait'; card.classList.toggle('is-ready', ready); pt.classList.toggle('is-ready', ready); hint.innerHTML = HINTS[next]; hint.classList.toggle('is-ready', ready);
      if (next === 'ok') { gsap.fromTo(views.ok.querySelector('.v-check path'), { strokeDashoffset: 30 }, { strokeDashoffset: 0, duration: .6, delay: .5, ease: 'power2.out' }); gsap.fromTo(views.ok.querySelector('.v-check'), { scale: .5 }, { scale: 1, duration: .7, delay: .3, ease: 'back.out(2.5)' }); }
    }
    function say(m) { toastEl.textContent = m; gsap.timeline().fromTo(toastEl, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .3, overwrite: true }).to(toastEl, { autoAlpha: 0, duration: .3, delay: 2 }); }
    function shake(el) { gsap.fromTo(el, { x: 0 }, { x: 10, duration: .06, repeat: 5, yoyo: true, ease: 'power1.inOut', clearProps: 'x' }); }
    $('#pad').addEventListener('click', function (e) { if (e.target.closest('button')) say('O valor vem do seu pedido'); });
    $('#btnCharge').addEventListener('click', function () { if (state === 'amount') setState('wait'); });
    $('#btnCancel').addEventListener('click', function () { if (state === 'wait') setState('amount'); });
    $('#manual').addEventListener('click', function () { CK.cardMode = 'form'; payBody(); });
    function printReceipt() {
      $('#rAmt').textContent = brl(t.t); var d = new Date();
      $('#rMeta').textContent = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · NSU ' + (Math.floor(Math.random() * 900000) + 100000);
      gsap.fromTo(receipt, { yPercent: 100 }, { yPercent: -12, duration: REDUZ ? 0 : 1.6, ease: 'steps(16)', delay: .3 });
    }
    var qx = gsap.quickTo(card, 'x', { duration: .35, ease: 'power3.out' }), qy = gsap.quickTo(card, 'y', { duration: .35, ease: 'power3.out' }), qr = gsap.quickTo(card, 'rotation', { duration: .45, ease: 'power3.out' }), qry = gsap.quickTo(card, 'rotationY', { duration: .45, ease: 'power3.out' }), qrx = gsap.quickTo(card, 'rotationX', { duration: .45, ease: 'power3.out' });
    function zone() { var r = pt.getBoundingClientRect(); return { l: r.left - 20, r: r.right + 20, t: r.top - 20, b: r.top + r.height * .78 }; }
    function inZone(x, y) { var z = zone(); return x > z.l && x < z.r && y > z.t && y < z.b; }
    function clearHold() { if (holdCall) { holdCall.kill(); holdCall = null; } }
    function returnCard(ms) { gsap.to(card, { x: 0, y: 0, rotation: -7, rotationX: 0, rotationY: 0, scale: 1, duration: ms, ease: 'elastic.out(1,.7)', overwrite: true, onComplete: function () { float && float.resume(); } }); }
    card.addEventListener('pointerdown', function (e) {
      if (busy) return;
      if (state !== 'wait') { say(state === 'amount' ? 'Toque em Cobrar primeiro' : 'Pagamento em andamento'); shake(card); return; }
      dragging = true; sx = e.clientX; sy = e.clientY; ox = gsap.getProperty(card, 'x'); oy = gsap.getProperty(card, 'y');
      card.setPointerCapture(e.pointerId); card.classList.add('is-drag'); float && float.pause();
      gsap.to(card, { scale: 1.1, duration: .25, ease: 'power2.out', overwrite: 'auto' }); gsap.to(cardIn, { y: 0, rotation: 0, duration: .25, overwrite: 'auto' });
    });
    card.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      qx(ox + e.clientX - sx); qy(oy + e.clientY - sy); qr(clamp(e.movementX * .9, -22, 22)); qry(clamp(e.movementX * 1.4, -28, 28)); qrx(clamp(-e.movementY * 1.1, -22, 22));
      var r = card.getBoundingClientRect(); card.style.setProperty('--gx', clamp((e.clientX - r.left) / r.width * 100, 0, 100) + '%');
      var inside = inZone(e.clientX, e.clientY); pt.classList.toggle('is-near', inside);
      if (inside && !holdCall) holdCall = gsap.delayedCall(.7, function () { holdCall = null; if (dragging) { dragging = false; card.classList.remove('is-drag'); startPay(); } });
      else if (!inside) clearHold();
    });
    function drop(e) { if (!dragging) return; dragging = false; card.classList.remove('is-drag'); clearHold(); pt.classList.remove('is-near'); if (inZone(e.clientX, e.clientY)) startPay(); else returnCard(1); }
    card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);

    /* rasgar o comprovante com o mouse */
    function rip() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), n = Math.floor(ctx.sampleRate * .38), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.4) * (Math.random() > .5 ? 1 : .2);
        var src = ctx.createBufferSource(); src.buffer = buf; var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500; var g = ctx.createGain(); g.gain.value = .45;
        src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      } catch (e) {}
    }
    function enableTear(par) {
      var torn = false, dragR = false, sx0 = 0, sy0 = 0, fin = function () { finish('Cartão de crédito em ' + par + 'x', 'aprovado'); };
      hint.innerHTML = 'Segure o <b>comprovante</b> e puxe<br>para destacar da maquininha ✂️'; hint.classList.add('is-ready');
      var go2 = document.createElement('button'); go2.className = 'lnk'; go2.type = 'button'; go2.textContent = 'ou concluir o pedido'; $('#manual').replaceWith(go2); go2.addEventListener('click', function () { if (!torn) { torn = true; fin(); } });
      receipt.classList.add('tearable'); gsap.fromTo(receipt, { rotation: -1.5 }, { rotation: 1.5, duration: .35, yoyo: true, repeat: 5, ease: 'sine.inOut', clearProps: 'rotation' });
      receipt.addEventListener('pointerdown', function (e) {
        if (torn) return; dragR = true; sx0 = e.clientX; sy0 = e.clientY; receipt.setPointerCapture(e.pointerId); receipt.style.zIndex = 6; receipt.classList.add('grab');
        gsap.to(receipt, { scale: 1.05, duration: .2, overwrite: 'auto' });
      });
      receipt.addEventListener('pointermove', function (e) {
        if (!dragR) return; var dx = e.clientX - sx0, dy = e.clientY - sy0, dist = Math.hypot(dx, dy);
        gsap.to(receipt, { x: dx, y: dy, rotation: clamp(dx * .07, -20, 20), duration: .25, ease: 'power3.out', overwrite: 'auto' });
        receipt.classList.toggle('ready', dist > 110);
      });
      function up(e) {
        if (!dragR) return; dragR = false; receipt.classList.remove('grab'); var dx = e.clientX - sx0, dy = e.clientY - sy0;
        if (Math.hypot(dx, dy) > 110) {
          torn = true; rip(); receipt.classList.remove('ready');
          gsap.to(receipt, { x: dx + (dx >= 0 ? 320 : -320), y: dy - 240, rotation: dx >= 0 ? 34 : -34, autoAlpha: 0, duration: .75, ease: 'power2.in' });
          hint.innerHTML = 'Comprovante destacado ✂️'; say('Rasgou! Finalizando seu pedido…');
          gsap.delayedCall(1.1, fin);
        } else { receipt.classList.remove('ready'); gsap.to(receipt, { x: 0, y: 0, rotation: 0, scale: 1, duration: .8, ease: 'elastic.out(1,.55)', overwrite: 'auto', onComplete: function () { receipt.style.zIndex = ''; } }); }
      }
      receipt.addEventListener('pointerup', up); receipt.addEventListener('pointercancel', up);
    }
    function startPay() {
      busy = true; clearHold(); pt.classList.remove('is-near');
      var r = pt.getBoundingClientRect(), c = card.getBoundingClientRect(), nx = c.left + c.width / 2 - gsap.getProperty(card, 'x'), ny = c.top + c.height / 2 - gsap.getProperty(card, 'y');
      gsap.to(card, { x: r.left + r.width * .5 - nx, y: r.top + r.height * .3 - ny, rotation: 0, rotationX: 0, rotationY: 0, scale: .92, duration: .55, ease: 'power3.out', overwrite: true });
      setState('proc');
      var par = +$('#cpar').value;
      gsap.delayedCall(1.6, function () { setState('ok'); printReceipt(); returnCard(1.2); gsap.delayedCall(2.2, function () { enableTear(par); }); });
    }
  }

  function processing(btn, fn) {
    var old = btn.textContent; btn.disabled = true; btn.textContent = 'Processando pagamento…';
    setTimeout(function () { var ok = fn(); if (ok === false) { btn.disabled = false; btn.textContent = old; } }, REDUZ ? 100 : 1700);
  }

  function finish(metodo, status) {
    var t = totals(), id = '2000' + Math.floor(1e9 + Math.random() * 9e9).toString().slice(0, 9);
    var order = { id: id, data: new Date().toISOString(), itens: cart.map(function (i) { var p = byId(i.id); return { id: p.id, titulo: p.titulo, img: p.img, qty: i.qty, preco: p.preco }; }), total: t.t, metodo: metodo, status: status, addr: CK.addr, ship: CK.ship };
    var orders = store.get('ml_orders', []); orders.unshift(order); store.set('ml_orders', orders);
    cart = []; saveCart(); CK.step = 2; CK.cupom = '';
    done(order);
  }
  function done(o) {
    clearTimers();
    var ok = o.status === 'aprovado';
    app.innerHTML = '<div class="wrap"><div class="fin"><div class="reveal"><svg class="ok" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><path d="M29 52l15 15 28-32"/></svg>' +
      '<h1>' + (ok ? 'Pagamento aprovado!' : 'Boleto gerado!') + '</h1><p>' + (ok ? 'Recebemos seu pagamento via <b>' + esc(o.metodo) + '</b>. Obrigado pela compra!' : 'Pague o boleto até o vencimento para liberar o envio do seu pedido.') + '</p></div>' +
      '<div class="card-box reveal" style="text-align:left"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><div><span style="color:var(--g5);font-size:13px">Pedido</span><br><b style="font-size:20px">#' + o.id + '</b></div><div style="text-align:right"><span style="color:var(--g5);font-size:13px">Total pago</span><br><b style="font-size:20px">' + brl(o.total) + '</b></div></div>' +
      '<div class="track"><div class="on">Pedido confirmado</div><div class="' + (ok ? 'on' : '') + '">Pagamento</div><div>Em preparação</div><div>' + (o.ship === 'expresso' ? 'Chega amanhã' : 'Chega em até 5 dias') + '</div></div>' +
      o.itens.map(function (i) { return '<div class="it" style="display:flex;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--g2)"><img src="' + i.img + '" style="width:54px;height:54px;object-fit:contain" alt=""><div style="flex:1;font-size:14px">' + esc(i.titulo) + '<br><span style="color:var(--g5)">Qtd. ' + i.qty + '</span></div><b>' + brl(i.preco * i.qty) + '</b></div>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap" class="reveal"><a class="btn blue" href="#/pedidos">Ver minhas compras</a><a class="btn soft" href="#/">Continuar comprando</a></div></div></div>';
    window.scrollTo(0, 0);
    if (window.gsap && !REDUZ) { gsap.to('.ok circle', { strokeDashoffset: 0, duration: .8, ease: 'power2.out' }); gsap.to('.ok path', { strokeDashoffset: 0, duration: .5, delay: .6, ease: 'power2.out' }); gsap.fromTo('.ok', { scale: .6 }, { scale: 1, duration: .8, ease: 'back.out(2)' }); }
    if (ok) confetti(); enter();
  }
  function confetti() {
    if (REDUZ) return; var cv = document.createElement('canvas'); cv.className = 'conf'; cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv); var x = cv.getContext('2d'), cols = ['#FFE600', '#00BCFF', '#434CE4', '#00A650', '#fff'], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 14 - 4, r: Math.random() * 7 + 3, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - .5) * .4 });
    var t0 = performance.now(); (function fr(n) { var el = n - t0; x.clearRect(0, 0, cv.width, cv.height); ps.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }); if (el < 3200) requestAnimationFrame(fr); else cv.remove(); })(t0);
  }

  /* ---------- PEDIDOS ---------- */
  function pgPedidos() {
    var o = store.get('ml_orders', []);
    app.innerHTML = '<div class="wrap" style="padding-top:20px"><h2 class="reveal" style="font-size:26px;margin-bottom:14px">Minhas compras</h2>' + (o.length ? o.map(function (x) {
      return '<div class="order reveal"><div class="order-h"><span>Pedido <b>#' + x.id + '</b></span><span>' + new Date(x.data).toLocaleDateString('pt-BR') + '</span><span>Pagamento: <b>' + esc(x.metodo) + '</b></span><span>Total: <b>' + brl(x.total) + '</b></span><span class="st ' + (x.status === 'aprovado' ? '' : 'pend') + '">' + (x.status === 'aprovado' ? 'Pagamento aprovado' : 'Aguardando pagamento') + '</span></div>' +
        x.itens.map(function (i) { return '<div class="it"><img src="' + i.img + '" alt=""><div><h4>' + esc(i.titulo) + '</h4><span>Qtd. ' + i.qty + ' · ' + brl(i.preco) + '</span></div></div>'; }).join('') + '</div>';
    }).join('') : '<div class="empty reveal"><h3>Você ainda não fez compras</h3><p>Quando comprar, seus pedidos aparecem aqui.</p><a class="btn blue" href="#/busca">Ver produtos</a></div>') + '</div>';
  }

  /* ---------- cabeçalho: categorias e busca ---------- */
  $('#catsNav').innerHTML = CATS.map(function (c) { return '<a data-k="' + c + '" href="#/busca?cat=' + encodeURIComponent(c) + '">' + c + '</a>'; }).join('') + '<a data-k="of" href="#/busca?sort=desc">Ofertas</a><a data-k="hav" href="#/busca?q=havaianas">Havaianas</a><a data-k="pedidos" href="#/pedidos">Minhas compras</a>';
  var qin = $('#q'), sg = $('#sugg'), sov = $('#sov');
  $('#quick').innerHTML = '<p>Buscas populares</p>' + ['Fone bluetooth', 'Smartphone', 'Air fryer', 'Havaianas', 'Notebook', 'Tênis'].map(function (t) { return '<button type="button" data-q="' + t + '">' + t + '</button>'; }).join('');
  function openS() { sov.hidden = false; document.body.classList.add('lock'); gsap && gsap.fromTo('.sov-in', { y: -20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45, ease: 'power3.out' }); setTimeout(function () { qin.focus(); }, 60); }
  function closeS() { sov.hidden = true; document.body.classList.remove('lock'); qin.value = ''; sg.innerHTML = ''; }
  $('#sBtn').addEventListener('click', openS); $('#sClose').addEventListener('click', closeS);
  sov.addEventListener('click', function (e) { if (e.target === sov) closeS(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sov.hidden) closeS(); });
  $('#quick').addEventListener('click', function (e) { var b = e.target.closest('button[data-q]'); if (b) { closeS(); go('#/busca?q=' + encodeURIComponent(b.dataset.q)); } });
  qin.addEventListener('input', function () {
    var v = qin.value.trim().toLowerCase(); $('#quick').style.display = v.length ? 'none' : '';
    if (v.length < 2) { sg.innerHTML = ''; return; }
    var m = P.filter(function (p) { return v.split(/\s+/).every(function (t) { return (p.titulo + ' ' + p.cat).toLowerCase().indexOf(t) >= 0; }); }).slice(0, 6);
    sg.innerHTML = m.length ? m.map(function (p) { return '<li><button type="button" data-id="' + p.id + '"><img src="' + p.img + '" alt=""><span>' + esc(p.titulo.slice(0, 60)) + '</span><small>' + brl(p.preco) + '</small></button></li>'; }).join('') : '<li><button type="button" disabled>Nada encontrado para "' + esc(v) + '"</button></li>';
  });
  sg.addEventListener('click', function (e) { var b = e.target.closest('button[data-id]'); if (b) { var id = b.dataset.id; closeS(); go('#/produto/' + id); } });
  $('#searchForm').addEventListener('submit', function (e) { e.preventDefault(); var v = qin.value.trim(); closeS(); go('#/busca' + (v ? '?q=' + encodeURIComponent(v) : '')); });
  addEventListener('scroll', function () { $('#hd').classList.toggle('sc', scrollY > 8); }, { passive: true });
  document.addEventListener('click', function (e) { var f = e.target.closest('[data-fav]'); if (f) { e.preventDefault(); e.stopPropagation(); f.textContent = f.textContent === '♡' ? '♥' : '♡'; if (window.gsap) gsap.fromTo(f, { scale: 1.5 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); } }, true);

  /* ---------- splash ---------- */
  function splash() {
    var sp = $('#splash'), f = $('#spFill');
    function out() { sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 950); }
    if (REDUZ || !window.gsap) { out(); return; }
    var o = { v: 0 };
    gsap.to(o, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: function () { f.style.width = o.v + '%'; }, onComplete: out });
    gsap.to('#spTruck', { x: innerWidth + 160, duration: 1.7, ease: 'power1.in' });
  }

  addEventListener('hashchange', route);
  saveCart(); splash(); route();
  window.__ml = { cart: function () { return cart; }, go: go, CK: CK, finish: finish };
})();
