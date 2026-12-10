/* Conceito Domino's: abre a caixa, a luva preta pega os ingredientes e joga na pizza,
   a nota do pedido cresce ao lado, depois assa e fecha a caixa. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }

  /* ---------- dados ---------- */
  var BASE = { nome: 'Massa e molho', preco: 34.9 };
  /* n = pedacos por porcao; w = largura do pedaco em % da pizza; z = camada; max = porcoes maximas */
  var ING = [
    { id: 'mussarela', nome: 'Muçarela',   preco: 3.5, n: 9,  w: 15, z: 1, max: 3 },
    { id: 'tomate',    nome: 'Tomate',     preco: 2.5, n: 8,  w: 13, z: 2, max: 3 },
    { id: 'cebola',    nome: 'Cebola',     preco: 2.0, n: 9,  w: 13, z: 3, max: 3 },
    { id: 'pimentao',  nome: 'Pimentão',   preco: 2.5, n: 8,  w: 13, z: 3, max: 3 },
    { id: 'cogumelo',  nome: 'Cogumelo',   preco: 3.0, n: 7,  w: 12, z: 4, max: 3 },
    { id: 'bacon',     nome: 'Bacon',      preco: 4.0, n: 8,  w: 6,  z: 5, max: 3 },
    { id: 'azeitona',  nome: 'Azeitona',   preco: 2.5, n: 12, w: 7,  z: 6, max: 3 },
    { id: 'pepperoni', nome: 'Pepperoni',  preco: 4.5, n: 10, w: 13, z: 7, max: 3 },
    { id: 'manjericao',nome: 'Manjericão', preco: 2.0, n: 6,  w: 14, z: 8, max: 3 }
  ];
  var BY = {}; ING.forEach(function (i) { BY[i.id] = i; });
  function img(id, k) { return 'img/ing/' + id + '-' + k + '.png'; }

  /* ---------- estado ---------- */
  var app = $('#app'), stage = $('#stage'), box = $('#box'), lid = $('#lid'), pizza = $('#pizza');
  var tops = $('#toppings'), glow = $('#glow');
  var S = { estado: 'closed', hold: null, doses: {}, pecas: [], pts: [], zc: 0, retreat: false, total: BASE.preco };
  var totObj = { v: 0 };

  function setEstado(e) { S.estado = e; app.dataset.state = e; }
  var toastTm;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 2200); }

  /* ---------- potes ---------- */
  (function potes() {
    var wrap = $('#tubs');
    ING.forEach(function (c) {
      var b = document.createElement('button'); b.className = 'tub'; b.dataset.id = c.id; b.type = 'button';
      b.setAttribute('aria-label', c.nome + ', ' + brl(c.preco) + ' por porção');
      var pot = '<span class="pot">';
      var pos = [[22, 24, 1], [58, 20, 2], [16, 58, 3], [52, 56, 4], [38, 38, 5]];
      var sz = { mussarela: 44, tomate: 34, cebola: 32, pimentao: 32, cogumelo: 32, bacon: 18, azeitona: 22, pepperoni: 34, manjericao: 34 }[c.id];
      pos.forEach(function (p, i) {
        pot += '<img src="' + img(c.id, p[2]) + '" alt="" width="' + sz + '" style="left:' + (p[0] + rnd(-4, 4)) + '%;top:' + (p[1] + rnd(-4, 4)) + '%;transform:rotate(' + Math.round(rnd(-50, 50)) + 'deg);z-index:' + i + '">';
      });
      pot += '</span>';
      b.innerHTML = pot + '<span class="qty">0</span><b>' + c.nome + '</b><small>' + brl(c.preco) + '</small>';
      wrap.appendChild(b);
    });
  })();

  /* ---------- luva ---------- */
  var glove = $('#glove'), held = $('#g-held');
  var gx = -200, gy = -200, tx = -200, ty = -200, gvis = false, lastX = 0, rot = 0;
  var HOT_OPEN = [.36, .05], HOT_HELD = [.43, .165];   // ponto da ponta dos dedos, em larguras da luva
  function gloveLoop() {
    var W = glove.offsetWidth || 120;
    var hot = glove.classList.contains('holding') ? HOT_HELD : HOT_OPEN;
    var ty2 = S.retreat ? innerHeight + 260 : ty;
    gx += (tx - gx) * .3; gy += (ty2 - gy) * .22;
    var vx = gx - lastX; lastX = gx; rot += (Math.max(-16, Math.min(16, vx * .8)) - rot) * .2;
    glove.style.transformOrigin = (hot[0] * W) + 'px ' + (hot[1] * W) + 'px';
    glove.style.transform = 'translate(' + (gx - hot[0] * W).toFixed(1) + 'px,' + (gy - hot[1] * W).toFixed(1) + 'px) rotate(' + (rot - 6).toFixed(1) + 'deg)';
    requestAnimationFrame(gloveLoop);
  }
  gloveLoop();
  function showGlove(on) { if (on === gvis) return; gvis = on; glove.style.opacity = on ? 1 : 0; glove.style.transition = 'opacity .2s'; }
  document.addEventListener('pointermove', function (e) {
    tx = e.clientX; ty = e.clientY;
    var overReceipt = e.target.closest && e.target.closest('.receipt');
    var fine = matchMedia('(pointer:fine)').matches;
    showGlove(!overReceipt && (fine || e.pointerType === 'touch'));
  }, { passive: true });
  document.addEventListener('pointerdown', function (e) { tx = e.clientX; ty = e.clientY; if (e.pointerType === 'touch') { gx = tx; gy = ty; showGlove(true); } }, { passive: true });
  document.addEventListener('pointerleave', function () { showGlove(false); });

  function pegar(id) {
    S.hold = id;
    var c = BY[id], k = 1 + Math.floor(Math.random() * 9);
    held.src = img(id, k);
    var W = glove.offsetWidth || 120;
    held.style.width = (W * { mussarela: .34, tomate: .26, cebola: .26, pimentao: .24, cogumelo: .26, bacon: .12, azeitona: .16, pepperoni: .28, manjericao: .28 }[id]) + 'px';
    held.style.left = (HOT_HELD[0] * 100) + '%'; held.style.top = (HOT_HELD[1] * W) + 'px';
    held.style.transform = 'translate(-50%,-50%) rotate(' + Math.round(rnd(-30, 30)) + 'deg)';
    glove.classList.add('holding');
    $$('.tub').forEach(function (t) { t.classList.toggle('hold', t.dataset.id === id); });
    if (!REDUZIDO) gsap.fromTo(held, { scale: .4 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
    $('#tray-s').textContent = 'Solte sobre a pizza: vai uma porção de ' + c.nome.toLowerCase() + '.';
  }
  function soltarMao() {
    S.hold = null; glove.classList.remove('holding');
    $$('.tub').forEach(function (t) { t.classList.remove('hold'); });
    $('#tray-s').textContent = S.estado === 'closed' ? 'Abra a caixa para começar.' : 'Pegue um ingrediente e jogue na pizza.';
  }

  /* ---------- abrir a caixa ---------- */
  function abrir() {
    if (S.estado !== 'closed') return;
    setEstado('opening');
    $('#lid-hint').style.display = 'none';
    var tl = gsap.timeline({ onComplete: function () { setEstado('open'); $('#tray-s').textContent = 'Pegue um ingrediente e jogue na pizza.'; $('#r-note').textContent = 'Jogue ingredientes na pizza. A nota se monta sozinha.'; atualizaNota(); } });
    var dur = REDUZIDO ? .01 : 1.15;
    tl.to(lid, { rotationX: -180, scaleY: .34, duration: dur, ease: 'power2.inOut' }, 0);
    tl.to(pizza, { opacity: 1, scale: 1, duration: REDUZIDO ? .01 : .8, ease: 'back.out(1.5)' }, dur * .45);
    if (!REDUZIDO) farinha();
    $('#r-sub').textContent = 'Monte a sua.';
  }
  function farinha() {
    for (var i = 0; i < 14; i++) {
      var d = document.createElement('i');
      d.style.cssText = 'position:absolute;z-index:9;left:' + rnd(30, 70) + '%;top:' + rnd(30, 70) + '%;width:' + rnd(26, 60) + 'px;height:' + rnd(26, 60) + 'px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,255,255,0) 70%);pointer-events:none';
      box.appendChild(d);
      gsap.fromTo(d, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.6, x: rnd(-90, 90), y: rnd(-90, 60), duration: .9, delay: .5 + i * .02, ease: 'power2.out', onComplete: (function (el) { return function () { gsap.to(el, { opacity: 0, duration: .8, onComplete: function () { el.remove(); } }); }; })(d) });
    }
  }
  lid.addEventListener('click', abrir);

  /* ---------- nota ---------- */
  function totalAtual() { var t = BASE.preco; Object.keys(S.doses).forEach(function (id) { t += S.doses[id] * BY[id].preco; }); return t; }
  function nDoses() { var n = 0; Object.keys(S.doses).forEach(function (id) { n += S.doses[id]; }); return n; }
  function atualizaNota() {
    var ul = $('#r-list'); ul.innerHTML = '';
    var li = document.createElement('li'); li.className = 'base';
    li.innerHTML = '<span class="nm"><b>' + BASE.nome + '</b></span><span class="pr">' + brl(BASE.preco) + '</span><button class="x" tabindex="-1" aria-hidden="true">x</button>';
    ul.appendChild(li);
    ING.forEach(function (c) {
      var n = S.doses[c.id]; if (!n) return;
      var l = document.createElement('li'); l.dataset.id = c.id;
      l.innerHTML = '<span class="nm"><b>' + c.nome + '</b><i>x' + n + '</i></span><span class="pr">' + brl(n * c.preco) + '</span><button class="x" aria-label="Remover ' + c.nome + '">x</button>';
      $('.x', l).addEventListener('click', function () { if (S.estado === 'open') removerIng(c.id); });
      ul.appendChild(l);
    });
    ul.scrollTop = ul.scrollHeight;
    var t = totalAtual();
    gsap.to(totObj, { v: t, duration: REDUZIDO ? 0 : .5, ease: 'power2.out', onUpdate: function () { $('#r-total').textContent = brl(totObj.v); } });
    var abertoOk = S.estado === 'open', n = nDoses();
    $('#r-order').disabled = !(abertoOk && n > 0);
    $('#r-clear').disabled = !(abertoOk && n > 0);
    $$('.tub').forEach(function (b) {
      var q = S.doses[b.dataset.id] || 0, el = $('.qty', b); el.textContent = q;
      gsap.to(el, { scale: q ? 1 : 0, duration: REDUZIDO ? 0 : .3, ease: 'back.out(3)' });
    });
    if (abertoOk) $('#r-note').textContent = n ? n + (n > 1 ? ' porções' : ' porção') + ' de ingredientes. Pode fazer o pedido.' : 'Jogue ingredientes na pizza. A nota se monta sozinha.';
  }

  /* ---------- jogar ingrediente ---------- */
  /* cada soltada manda uma porção fixa, espalhada pela pizza inteira (sorteia o ponto mais vazio) */
  function pontoLivre(id) {
    var melhor = null, md = -1;
    for (var k = 0; k < 18; k++) {
      var a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * .66, x = Math.cos(a) * r, y = Math.sin(a) * r, dmin = 9;
      for (var i = 0; i < S.pts.length; i++) {
        var q = S.pts[i], d = Math.hypot(q.x - x, q.y - y) * (q.id === id ? 1 : 1.7);
        if (d < dmin) dmin = d;
      }
      if (dmin > md) { md = dmin; melhor = { x: x, y: y }; }
    }
    return melhor;
  }
  function jogar(clientX, clientY) {
    var c = BY[S.hold]; if (!c) return;
    var r = pizza.getBoundingClientRect(), R = r.width / 2;
    var nx = (clientX - (r.left + R)) / R, ny = (clientY - (r.top + R)) / R;
    if (Math.hypot(nx, ny) > 1.12) return false;
    if ((S.doses[c.id] || 0) >= c.max) { toast('Já tem ' + c.nome.toLowerCase() + ' de sobra. Tire uma porção na nota.'); return; }
    S.doses[c.id] = (S.doses[c.id] || 0) + 1;
    for (var i = 0; i < c.n; i++) {
      var pt = pontoLivre(c.id); pt.id = c.id; S.pts.push(pt);
      var el = new Image(); el.className = 'top-piece'; el.alt = ''; el.draggable = false;
      el.src = img(c.id, 1 + Math.floor(Math.random() * 9));
      el.style.width = c.w + '%'; el.style.left = (50 + pt.x * 50) + '%'; el.style.top = (50 + pt.y * 50) + '%';
      el.style.zIndex = c.z * 100 + (++S.zc % 99);
      el.dataset.id = c.id;
      tops.appendChild(el);
      var rot = Math.round(rnd(-180, 180));
      gsap.set(el, { xPercent: -50, yPercent: -50, rotation: rot });
      S.pecas.push(el);
      /* versao assada da mesma peca, escondida ate o forno */
      var bk = new Image(); bk.className = 'top-bk'; bk.alt = ''; bk.draggable = false;
      bk.src = el.src.replace(/-(\d)\.png$/, '-b-$1.png');
      bk.style.cssText = el.style.cssText; bk.style.zIndex = (parseInt(el.style.zIndex, 10) + 50);
      bk.dataset.id = c.id; tops.appendChild(bk);
      gsap.set(bk, { xPercent: -50, yPercent: -50, rotation: rot, opacity: 0 });
      el.__bk = bk;
      if (!REDUZIDO) {
        var tcx = r.left + R + pt.x * R, tcy = r.top + R + pt.y * R;
        gsap.from(el, { x: clientX - tcx, y: clientY - tcy - 40, scale: rnd(1.5, 2), opacity: 0, rotation: rot + rnd(-200, 200), duration: rnd(.5, .75), delay: i * .05, ease: 'power3.out' });
        gsap.fromTo(el, { scaleX: 1.12, scaleY: .86 }, { scaleX: 1, scaleY: 1, duration: .5, delay: .6 + i * .05, ease: 'elastic.out(1,.4)' });
      }
    }
    if (!REDUZIDO) {
      gsap.fromTo(held, { y: 0 }, { y: 7, duration: .09, yoyo: true, repeat: 1, ease: 'power1.out' });
      gsap.fromTo(pizza, { y: 0 }, { y: 3, duration: .08, delay: .5, yoyo: true, repeat: 1 });
    }
    atualizaNota();
    return true;
  }
  function removerIng(id) {
    var xs = S.pecas.filter(function (p) { return p.dataset.id === id; });
    S.pecas = S.pecas.filter(function (p) { return p.dataset.id !== id; });
    S.pts = S.pts.filter(function (q) { return q.id !== id; });
    xs.forEach(function (p, i) { if (p.__bk) p.__bk.remove(); gsap.to(p, { y: -50, scale: 1.4, opacity: 0, rotation: '+=40', duration: .3, delay: i * .02, ease: 'power2.in', onComplete: function () { p.remove(); } }); });
    delete S.doses[id]; atualizaNota();
  }
  $('#r-clear').addEventListener('click', function () { Object.keys(S.doses).forEach(removerIng); soltarMao(); });

  /* ---------- eventos de pegar e jogar ---------- */
  var drag = null;
  $('#tubs').addEventListener('pointerdown', function (e) {
    var t = e.target.closest('.tub'); if (!t) return;
    if (S.estado === 'closed') { toast('Primeiro abra a caixa.'); return; }
    if (S.estado !== 'open') return;
    if (S.hold === t.dataset.id && e.pointerType === 'mouse') { soltarMao(); return; }
    pegar(t.dataset.id); drag = { x: e.clientX, y: e.clientY, moved: false };
  });
  document.addEventListener('pointermove', function (e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 14) drag.moved = true; });
  document.addEventListener('pointerup', function (e) {
    if (drag && drag.moved && S.hold) { if (jogar(e.clientX, e.clientY) === false) soltarMao(); }
    drag = null;
  });
  stage.addEventListener('pointerdown', function (e) {
    if (S.estado !== 'open' || !S.hold || drag) return;
    jogar(e.clientX, e.clientY);
  });
  document.addEventListener('pointerdown', function (e) {
    if (!S.hold) return;
    if (e.target.closest('.tub') || e.target.closest('#stage') || e.target.closest('.receipt')) return;
    soltarMao();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') soltarMao(); });

  /* ---------- assar ---------- */
  var steam = $('#steam'), cuts = $('#cuts');
  (function () {
    for (var i = 0; i < 6; i++) { var s = document.createElement('i'); s.style.left = (10 + i * 14) + '%'; steam.appendChild(s); }
    var ns = 'http://www.w3.org/2000/svg';
    for (var k = 0; k < 4; k++) {
      var a = k * Math.PI / 4, l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', 50 - Math.cos(a) * 47); l.setAttribute('y1', 50 - Math.sin(a) * 47);
      l.setAttribute('x2', 50 + Math.cos(a) * 47); l.setAttribute('y2', 50 + Math.sin(a) * 47);
      l.setAttribute('pathLength', 100); l.style.strokeDasharray = 100; l.style.strokeDashoffset = 100;
      cuts.appendChild(l);
    }
  })();
  function assar() {
    if (S.estado !== 'open' || !nDoses()) return;
    soltarMao(); S.retreat = true; setEstado('baking');
    $('#r-order').disabled = true; $('#r-clear').disabled = true;
    $('#r-sub').textContent = 'No forno...'; $('#r-note').textContent = 'Aguarde, a pizza está assando.';
    var timer = $('#timer'), arc = $('#timer-arc'), tt = $('#timer-t'); timer.hidden = false;
    var D = REDUZIDO ? .3 : 4.6;
    var tl = gsap.timeline();
    tl.fromTo(timer, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: .4, ease: 'back.out(2)' }, 0);
    tl.to(glow, { opacity: 1, duration: 1, ease: 'power2.out' }, 0);
    tl.to(pizza, { '--bake': 1, duration: D, ease: 'power1.inOut' }, 0);
    tl.to(arc, { strokeDashoffset: 0, duration: D, ease: 'none' }, 0);
    tl.add(function () {
      tt.textContent = 'Derretendo o queijo';
      S.pecas.forEach(function (p, i) {
        var bk = p.__bk; if (!bk) return;
        var d = rnd(0, D * .35);
        gsap.to(bk, { opacity: 1, scale: p.dataset.id === 'mussarela' ? 1.12 : 1, duration: D * .45, delay: d, ease: 'power1.inOut' });
        gsap.to(p, { opacity: 0, duration: D * .3, delay: d + D * .25, ease: 'power1.in' });
      });
    }, D * .25);
    tl.add(bolhas, D * .5);
    tl.add(function () { tt.textContent = 'Quase pronta'; }, D * .75);
    $$('.steam i').forEach(function (s, i) {
      gsap.fromTo(s, { y: 0, opacity: 0, scale: .6 }, { y: -140 - i * 12, opacity: .85, scale: 1.5, duration: 1.8, delay: i * .25, repeat: Math.ceil(D / 1.8), ease: 'power1.out', onRepeat: function () { gsap.set(s, { opacity: 0, y: 0 }); } });
    });
    tl.add(function () {
      gsap.to(glow, { opacity: 0, duration: .8 }); gsap.killTweensOf($$('.steam i'));
      gsap.to($$('.steam i'), { opacity: 0, duration: .4 });
      tt.textContent = 'Pizza pronta!'; arc.style.stroke = '#fff';
      gsap.to($$('.cuts line'), { strokeDashoffset: 0, duration: .8, stagger: .15, ease: 'power2.inOut' });
    }, D + .1);
    tl.add(function () { gsap.to(timer, { opacity: 0, y: -16, duration: .3, onComplete: function () { timer.hidden = true; } }); fechar(); }, D + 2.3);
  }
  function bolhas() {
    var b = $('#bubbles');
    for (var i = 0; i < 18; i++) {
      var d = document.createElement('i'); d.className = 'bubble';
      var a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * .6;
      d.style.left = (50 + Math.cos(a) * r * 50) + '%'; d.style.top = (50 + Math.sin(a) * r * 50) + '%';
      b.appendChild(d);
      gsap.fromTo(d, { opacity: 0, scale: .2 }, { opacity: .9, scale: rnd(.8, 1.6), duration: .6, delay: rnd(0, 1.4), yoyo: true, repeat: 3, ease: 'sine.inOut', onComplete: function () { gsap.to(this.targets()[0], { opacity: 0, duration: .5 }); } });
    }
  }
  $('#r-order').addEventListener('click', assar);

  /* ---------- fechar a caixa e finalizar ---------- */
  var pedido = 0;
  function fechar() {
    pedido = 1000 + Math.floor(Math.random() * 8999);
    $('#lid-order').textContent = 'Pedido #' + pedido;
    lid.classList.add('is-red');
    $('#lid-hint').style.display = 'none';
    var tl = gsap.timeline({ onComplete: finaliza });
    tl.to(lid, { rotationX: 0, scaleY: 1, duration: REDUZIDO ? .01 : 1.1, ease: 'power2.inOut' }, 0);
    tl.to(pizza, { scale: .96, duration: .5 }, 0);
    tl.fromTo('#lid-order', { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2.5)' }, 1.0);
  }
  function finaliza() {
    setEstado('done'); S.retreat = false;
    $('#r-sub').textContent = 'Pedido enviado!';
    $('#r-note').textContent = 'Obrigado pela preferência.';
    var ul = $('#r-list');
    ul.insertAdjacentHTML('beforeend', '<li class="steps-row" style="display:block"><ul class="r-steps"><li class="ok">Pedido recebido</li><li class="ok">Pizza assada</li><li class="ok">Caixa fechada</li><li>Saindo para entrega</li></ul></li>');
    ul.scrollTop = ul.scrollHeight;
    var b = $('#r-order'); b.textContent = 'Montar outra pizza'; b.disabled = false; b.onclick = reiniciar;
    $('#r-order').removeEventListener('click', assar);
    if (!REDUZIDO) gsap.fromTo(box, { y: 0 }, { y: -10, duration: .18, yoyo: true, repeat: 3, ease: 'power1.inOut' });
    $('#tray-s').textContent = 'Pedido enviado. Quer montar outra?';
  }
  function reiniciar() {
    var b = $('#r-order'); b.onclick = null; b.textContent = 'Fazer pedido'; b.addEventListener('click', assar);
    S.doses = {}; S.pecas.forEach(function (p) { if (p.__bk) p.__bk.remove(); p.remove(); }); S.pecas = []; S.pts = []; S.zc = 0;
    $('#bubbles').innerHTML = ''; $$('.cuts line').forEach(function (l) { l.style.strokeDashoffset = 100; });
    gsap.set(pizza, { '--bake': 0, opacity: 0, scale: .9, xPercent: -50, yPercent: -50, y: 0 });
    gsap.set('#lid-order', { opacity: 0 }); $('#lid-hint').style.display = ''; lid.classList.remove('is-red');
    $('#r-sub').textContent = 'Bom gosto. Boa escolha.'; $('#r-note').textContent = 'Abra a caixa e escolha seus ingredientes.';
    setEstado('closed'); atualizaNota(); $('#tray-s').textContent = 'Abra a caixa para começar.';
  }

  /* splash: some sozinha depois de carregar, ou ao clicar */
  (function () {
    var sp = $('#splash'), ido = false;
    function some() { if (ido) return; ido = true; sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 800); }
    sp.addEventListener('click', some);
    setTimeout(some, REDUZIDO ? 500 : 3200);
  })();
  gsap.set(lid, { rotationX: 0 });
  gsap.set(pizza, { xPercent: -50, yPercent: -50, scale: .9 });
  atualizaNota();
  window.__dom = { S: S, abrir: abrir, assar: assar };
})();
