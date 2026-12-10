import os
M = os.path.join('D:' + os.sep, 'sites', 'mercadolivre')
p = os.path.join(M, 'app.js'); s = open(p, encoding='utf-8').read()

# ---------- novo pgHome ----------
a = s.index('  function pgHome() {'); b = s.index('  function carousel() {')
home = r'''  function pgHome() {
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
      '<a class="bt b-hav reveal" href="#/busca?q=havaianas"><div><p class="eyebrow">Loja oficial</p><h3>Havaianas.</h3><span class="lk">Ver a loja</span></div><div class="trio"><img src="img/p/he26.webp" alt=""><img src="img/p/h11.webp" alt=""><img src="img/p/he37.webp" alt=""></div></a>' +
      '<a class="bt b-mp reveal" href="#/busca"><div><p class="eyebrow">Mercado Pago</p><h3>Pix com<br>5% OFF.</h3></div><img class="cardimg" src="img/cartao-clean.png" alt=""></a>' +
      '<a class="bt b-moda reveal" href="#/busca?cat=' + encodeURIComponent('Moda e Calçados') + '"><div><p class="eyebrow">Moda</p><h3>Estilo em<br>cada passo.</h3></div><img src="img/p/mochila.webp" alt=""></a>' +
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
    var tl = gsap.timeline({ scrollTrigger: { trigger: '#chap1', start: 'top top', end: big ? '+=130%' : 'bottom bottom', scrub: .6, pin: big, anticipatePin: 1 } });
    tl.fromTo('.chap-img', { scale: .5, y: 140 }, { scale: 1.1, y: 0, ease: 'none', duration: 1 }, 0)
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
'''
s = s[:a] + home + s[b:]

# ---------- pgProduto novo ----------
a = s.index('  function pgProduto(r) {'); b = s.index('  /* ---------- CARRINHO')
pdp = r'''  function pgProduto(r) {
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
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (en) { $('#sbar').classList.toggle('on', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }); io.observe($('#buyNow')); }
  }

'''
s = s[:a] + pdp + s[b:]

# ---------- route: matar triggers ----------
s = s.replace("  function route() {\n    clearTimers();", "  function route() {\n    clearTimers(); if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(function (t) { t.kill(); }); $('#sov').hidden = true; document.body.classList.remove('lock');")
# ---------- enter(): reveal por scroll ----------
a = s.index('  function enter() {'); b = s.index('  /* ---------- HOME')
enter = r'''  function enter() {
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

'''
s = s[:a] + enter + s[b:]

# ---------- cabeçalho / busca overlay ----------
a = s.index("  var qin = $('#q'), sg = $('#sugg');"); b = s.index("  document.addEventListener('click', function (e) { var f = e.target.closest('[data-fav]')")
srch = r'''  var qin = $('#q'), sg = $('#sugg'), sov = $('#sov');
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
'''
s = s[:a] + srch + s[b:]
s = s.replace("'<a data-k=\"home\" href=\"#/\">Início</a>' + CATS.map", "CATS.map").replace("+ '<a data-k=\"of\" href=\"#/busca?sort=desc\">Ofertas</a><a data-k=\"hav\" href=\"#/busca?q=havaianas\">Loja oficial Havaianas</a><a data-k=\"pedidos\" href=\"#/pedidos\">Minhas compras</a>';", "+ '<a data-k=\"of\" href=\"#/busca?sort=desc\">Ofertas</a><a data-k=\"hav\" href=\"#/busca?q=havaianas\">Havaianas</a><a data-k=\"pedidos\" href=\"#/pedidos\">Minhas compras</a>';")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
