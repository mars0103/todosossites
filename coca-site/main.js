/* Conceito Coca-Cola: site com máquina de refrigerante.
   Digita o número, paga, a lata cai, retira, abre e serve no copo. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }
  function curto(v) { return v.toFixed(2).replace('.', ','); }

  /* ---------- dados ---------- */
  var D = [
    { n: 1, id: 'coca',    nome: 'Coca-Cola',      sub: 'Original',  curto: 'COCA',    preco: 6.0, cor: '#E61D2B', escuro: false, frase: 'O sabor de sempre, bem gelado.',    liq: ['#2a0f08', '#5a2a14'], espuma: '#EFD9B6' },
    { n: 2, id: 'zero',    nome: 'Coca-Cola Zero', sub: 'Sem açúcar', curto: 'ZERO',    preco: 6.0, cor: '#1c1c1c', escuro: false, frase: 'Mesmo gelo, zero açúcar.',          liq: ['#1f0b06', '#4a2210'], espuma: '#E8D2B0' },
    { n: 3, id: 'laranja', nome: 'Fanta Laranja',  sub: 'Laranja',   curto: 'FANTA L', preco: 5.5, cor: '#FF8A00', escuro: false, frase: 'Laranja que vira festa no copo.',   liq: ['#d96a00', '#ff9a1f'], espuma: '#FFE2B8' },
    { n: 4, id: 'uva',     nome: 'Fanta Uva',      sub: 'Uva',       curto: 'FANTA U', preco: 5.5, cor: '#6B2C91', escuro: false, frase: 'Roxinha, doce e geladíssima.',      liq: ['#2a0f45', '#5b2a86'], espuma: '#E3CBF3' },
    { n: 5, id: 'sprite',  nome: 'Sprite',         sub: 'Limão',     curto: 'SPRITE',  preco: 5.5, cor: '#1FA64A', escuro: false, frase: 'Limão que estala na língua.',       liq: ['#cfe9d4', '#eef9f0'], espuma: '#FFFFFF' },
    { n: 6, id: 'kuat',    nome: 'Kuat Guaraná',   sub: 'Guaraná',   curto: 'KUAT',    preco: 5.0, cor: '#0E7A3B', escuro: false, frase: 'Guaraná de verdade, na gelada.',    liq: ['#a8660a', '#e0a02a'], espuma: '#F7E6C4' }
  ];
  var BY = {}; D.forEach(function (p) { BY[p.n] = p; });

  var S = { sel: null, cred: 0, fase: 'idle', gasto: 0, troco: 0, escala: 1 };
  var toastTm;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  /* ---------- sabores ---------- */
  (function cards() {
    var w = $('#cards');
    D.forEach(function (p, i) {
      var c = document.createElement('article'); c.className = 'card rv'; c.style.setProperty('--c', p.cor); c.style.setProperty('--dl', (i % 3) * .08 + 's');
      c.innerHTML = '<span class="num">' + p.n + '</span><img src="img/lata-' + p.id + '.webp" alt="Lata de ' + p.nome + '"><h3>' + p.nome + '</h3><p>' + p.frase + '</p><button class="go" type="button">Pegar na máquina</button>';
      c.addEventListener('click', function () { irParaMaquina(p.n); });
      w.appendChild(c);
    });
  })();
  function irParaMaquina(n) {
    document.getElementById('maquina').scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth' });
    setTimeout(function () { if (S.fase === 'idle') tecla(String(n)); }, REDUZIDO ? 50 : 900);
  }

  /* ---------- monta a maquina ---------- */
  var machine = $('#machine'), box = $('#machBox');
  (function monta() {
    var h = '<div class="m-body"></div><div class="m-sign"><span class="logo"></span></div><div class="m-win">';
    [0, 1].forEach(function (r) {
      h += '<div class="shelf s' + (r + 1) + '">';
      D.slice(r * 3, r * 3 + 3).forEach(function (p) {
        h += '<div class="slot" data-n="' + p.n + '"><img class="can back" src="img/lata-' + p.id + '.webp" alt=""><img class="can front" src="img/lata-' + p.id + '.webp" alt="' + p.nome + '"><div class="tag"><b>' + p.n + '</b><span>' + curto(p.preco) + '</span></div></div>';
      });
      h += '</div>';
    });
    h += '</div>';
    h += '<div class="m-tray"><div class="label">RETIRE AQUI</div><div class="flap"></div></div>';
    h += '<div class="m-panel"><div class="disp" id="disp"><div class="l1" id="dl1"></div><div class="l2" id="dl2"></div></div><div class="keys" id="keys"></div><div class="slotbox"><i class="nota"></i><i class="moeda"></i><small>nota / moeda</small></div></div>';
    h += '<div class="m-change" id="mchange"><div class="label">TROCO</div><div class="cup" id="cup"></div></div>';
    machine.innerHTML = h;
    var keys = $('#keys');
    ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', 'DEV'].forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'key' + (k === 'C' ? ' cl' : k === 'DEV' ? ' fn' : ''); b.textContent = k; b.setAttribute('aria-label', k === 'DEV' ? 'Devolver dinheiro' : k === 'C' ? 'Limpar' : 'Tecla ' + k);
      b.addEventListener('click', function () { b.classList.add('pr'); setTimeout(function () { b.classList.remove('pr'); }, 110); tecla(k); });
      keys.appendChild(b);
    });
  })();

  function fit() {
    var avail = innerHeight - 240, s = clamp(avail / 760, .52, 1);
    if (innerWidth < 1180) s = clamp((innerWidth - 40) / 600, .5, 1) ;
    S.escala = s; box.style.width = (600 * s) + 'px'; box.style.height = (760 * s) + 'px'; machine.style.transform = 'scale(' + s + ')';
  }
  addEventListener('resize', fit); fit();

  /* ---------- display e passos ---------- */
  var errTm;
  function disp(l1, l2, err) { $('#dl1').textContent = l1; $('#dl2').textContent = l2; $('#disp').classList.toggle('err', !!err); }
  function atualiza() {
    if (S.fase !== 'idle') return;
    if (S.sel) {
      var falta = S.sel.preco - S.cred;
      disp(S.sel.n + ' ' + S.sel.curto, falta > 0 ? 'FALTA ' + curto(falta) : 'OK');
    } else disp('DIGITE O N°', brl(S.cred).replace('R$ ', 'R$'));
    $$('.slot').forEach(function (s) { s.classList.toggle('sel', !!S.sel && +s.dataset.n === S.sel.n); });
    passo(!S.sel ? 1 : 2);
  }
  function passo(p) { $$('#passos li').forEach(function (li) { var n = +li.dataset.p; li.classList.toggle('on', n === p); li.classList.toggle('ok', n < p); }); }
  atualiza();

  /* ---------- teclado ---------- */
  function tecla(k) {
    if (S.fase !== 'idle') { toast(S.fase === 'tray' ? 'Retire a bebida na bandeja primeiro.' : 'Termine a bebida de agora primeiro.'); return; }
    if (k === 'C') { S.sel = null; atualiza(); return; }
    if (k === 'DEV') { devolver(); return; }
    var p = BY[+k];
    if (!p) { disp('N° INVALIDO', 'TENTE 1 A 6', true); clearTimeout(errTm); errTm = setTimeout(atualiza, 1300); return; }
    S.sel = p; atualiza(); tryVend();
  }
  document.addEventListener('keydown', function (e) {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    if (/^[0-9]$/.test(e.key)) tecla(e.key); else if (e.key === 'Backspace') tecla('C');
  });

  /* ---------- dinheiro ---------- */
  var NOTAS = [{ v: 2, c: '#6B7FA8' }, { v: 5, c: '#7B4FA8' }, { v: 10, c: '#C8363F' }, { v: 20, c: '#D9862B' }];
  var MOEDAS = [{ v: .5, c: 'radial-gradient(circle at 35% 30%,#F1F3F5,#9AA3AD 72%)', t: '#2a2f35', l: '0,50' }, { v: 1, c: 'radial-gradient(circle at 35% 30%,#FFF1A8,#E5B400 72%)', t: '#6b4f00', l: 'R$1' }];
  (function dinheiro() {
    var m = $('#money');
    NOTAS.forEach(function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bill'; b.style.background = 'linear-gradient(135deg,' + n.c + ',' + n.c + 'cc)'; b.textContent = 'R$ ' + n.v; b.setAttribute('aria-label', 'Inserir nota de ' + n.v + ' reais');
      b.addEventListener('click', function () { inserir(n.v, b, 'nota'); }); m.appendChild(b);
    });
    MOEDAS.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mcoin'; b.style.background = c.c; b.style.color = c.t; b.textContent = c.l; b.setAttribute('aria-label', 'Inserir moeda de ' + curto(c.v) + ' reais');
      b.addEventListener('click', function () { inserir(c.v, b, 'moeda'); }); m.appendChild(b);
    });
    var g = document.createElement('span'); g.className = 'gasto'; g.id = 'gasto'; g.textContent = 'Total gasto: R$ 0,00'; m.appendChild(g);
  })();

  var fly = $('#fly');
  function rectOf(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function inserir(v, src, tipo) {
    if (S.fase !== 'idle') { toast('Retire a bebida antes de colocar mais dinheiro.'); return; }
    S.fase = 'pagando';
    var a = rectOf(src), alvo = rectOf($(tipo === 'nota' ? '.slotbox .nota' : '.slotbox .moeda'));
    var c = src.cloneNode(true); c.className = (tipo === 'nota' ? 'bill' : 'mcoin') + ' f'; c.style.cssText = src.style.cssText + ';width:' + a.w + 'px;height:' + a.h + 'px;position:fixed;left:0;top:0;margin:0';
    fly.appendChild(c); gsap.set(c, { x: a.x, y: a.y, transformOrigin: '50% 50%' });
    var cx = alvo.x + alvo.w / 2 - a.w / 2, cy = alvo.y + alvo.h / 2 - a.h / 2;
    var tl = gsap.timeline({ onComplete: function () { c.remove(); entrou(v); } });
    if (tipo === 'nota') {
      tl.to(c, { x: cx, y: cy - 30, rotation: -8, scale: .62, duration: REDUZIDO ? .01 : .55, ease: 'power2.inOut' });
      tl.to(c, { y: cy + 4, scale: .5, duration: .3, ease: 'power1.in' });
      tl.to(c, { opacity: 0, scaleY: .05, duration: .25, ease: 'power1.in' });
    } else {
      tl.to(c, { x: cx, y: cy - 24, scale: .55, duration: REDUZIDO ? .01 : .5, ease: 'power2.inOut' });
      tl.to(c, { y: cy + 10, scaleX: .3, opacity: 0, duration: .3, ease: 'power1.in' });
    }
  }
  function entrou(v) {
    S.cred = Math.round((S.cred + v) * 100) / 100; S.gasto = Math.round((S.gasto + v) * 100) / 100;
    $('#gasto').textContent = 'Total gasto: ' + brl(S.gasto);
    S.fase = 'idle'; atualiza();
    if (!S.sel) { disp('CREDITO', brl(S.cred).replace('R$ ', 'R$')); passo(1); }
    tryVend();
  }

  /* ---------- troco e devolucao ---------- */
  var cup = $('#cup');
  function moedasTroco(v) {
    var n1 = Math.floor(v + 1e-6), r = v - n1, n5 = Math.round(r / .5), arr = [];
    for (var i = 0; i < n1; i++) arr.push('R$1'); for (i = 0; i < n5; i++) arr.push('0,50');
    return arr;
  }
  function despejaTroco(v) {
    S.troco = Math.round((S.troco + v) * 100) / 100;
    moedasTroco(v).forEach(function (t, i) {
      var c = document.createElement('i'); c.className = 'coin'; c.textContent = t === 'R$1' ? '1' : '.5'; cup.appendChild(c);
      if (!REDUZIDO) gsap.from(c, { y: -70, opacity: 0, duration: .45, delay: i * .12, ease: 'bounce.out' });
    });
    $('#mchange').classList.add('tem');
  }
  cup.addEventListener('click', function () {
    if (!S.troco) return; var v = S.troco; S.troco = 0; cup.innerHTML = ''; $('#mchange').classList.remove('tem');
    S.gasto = Math.max(0, Math.round((S.gasto - v) * 100) / 100); $('#gasto').textContent = 'Total gasto: ' + brl(S.gasto);
    toast('Troco recolhido: ' + brl(v));
  });
  function devolver() {
    if (S.cred <= 0) { toast('Não tem dinheiro para devolver.'); return; }
    var v = S.cred; S.cred = 0; despejaTroco(v); S.sel = null; atualiza(); toast('Devolvido: ' + brl(v));
  }

  /* ---------- vender ---------- */
  var mesaBusy = false;
  function tryVend() { if (S.sel && S.cred >= S.sel.preco - 1e-6 && S.fase === 'idle') vend(S.sel); }

  function vend(p) {
    S.fase = 'vend'; var price = p.preco, resto = Math.round((S.cred - price) * 100) / 100; S.cred = 0;
    disp('SERVINDO', p.n + ' ' + p.curto);
    passo(3);
    var slot = $('.slot[data-n="' + p.n + '"]'), front = $('.front', slot), back = $('.back', slot), tray = $('.m-tray'), s = S.escala;
    var r = rectOf(front), tr = rectOf(tray);
    var c = new Image(); c.src = 'img/lata-' + p.id + '.webp'; c.className = 'f'; c.style.cssText = 'position:fixed;left:0;top:0;width:' + r.w + 'px;height:' + r.h + 'px;filter:drop-shadow(0 8px 6px rgba(0,0,0,.5))';
    fly.appendChild(c); gsap.set(c, { x: r.x, y: r.y, transformOrigin: '50% 50%' }); front.style.visibility = 'hidden';
    var hh = 112 * s, ww = r.w * hh / r.h, fx = tr.x + tr.w / 2 - ww / 2, fy = tr.y + tr.h - 14 * s - hh;
    var tl = gsap.timeline({ onComplete: function () { c.remove(); pousou(p, slot, front, back, resto); } });
    if (!REDUZIDO) {
      tl.to(machine, { x: 2, duration: .05, yoyo: true, repeat: 5 }, 0);
      tl.to(c, { y: r.y + 8 * s, rotation: -2, duration: .22, ease: 'power1.out' }, .1);
      tl.to(c, { y: fy - 4, x: fx, width: ww, height: hh, rotation: rnd(-6, 6), duration: .78, ease: 'power2.in' }, .35);
      tl.to(c, { y: fy - 16 * s, rotation: 0, duration: .13, ease: 'power1.out' });
      tl.to(c, { y: fy, duration: .13, ease: 'power1.in' });
      tl.to(c, { y: fy - 6 * s, duration: .08, ease: 'power1.out' });
      tl.to(c, { y: fy, duration: .08, ease: 'power1.in' });
    } else tl.set(c, { x: fx, y: fy, width: ww, height: hh });
  }
  function pousou(p, slot, front, back, resto) {
    var tray = $('.m-tray'), cn = new Image(); cn.src = 'img/lata-' + p.id + '.webp'; cn.className = 'tray-can pega'; cn.alt = 'Lata de ' + p.nome; cn.dataset.n = p.n; tray.appendChild(cn);
    var pg = document.createElement('span'); pg.className = 'pegue'; pg.textContent = 'Clique para pegar'; tray.appendChild(pg);
    cn.addEventListener('click', function () { pegar(cn, pg, p); }); pg.addEventListener('click', function () { cn.click(); });
    if (!REDUZIDO) { gsap.fromTo(machine, { x: 0 }, { x: 3, duration: .05, yoyo: true, repeat: 7 }); gsap.fromTo('.flap', { rotationX: 0 }, { rotationX: -28, duration: .12, yoyo: true, repeat: 1 }); }
    var x = tray.getBoundingClientRect(); poeira(x.left + x.width / 2, x.bottom - 20 * S.escala);
    // a lata de tras vira a da frente
    gsap.to(back, { height: 130, marginLeft: -38, filter: 'brightness(1) drop-shadow(0 6px 5px rgba(0,0,0,.5))', duration: .45, ease: 'back.out(1.4)', onComplete: function () {
      back.classList.remove('back'); back.classList.add('front'); back.style = ''; front.remove();
      var nb = new Image(); nb.src = back.src; nb.className = 'can back'; nb.alt = ''; slot.insertBefore(nb, back); gsap.from(nb, { opacity: 0, duration: .5 });
    } });
    S.sel = null; $$('.slot').forEach(function (s) { s.classList.remove('sel'); });
    S.fase = 'tray'; disp('RETIRE', 'A BEBIDA');
    if (resto > 0.001) despejaTroco(resto);
  }

  /* ---------- pegar na bandeja e levar para a mesa ---------- */
  function pegar(cn, pg, p) {
    if (S.fase !== 'tray') return; S.fase = 'levando'; pg.remove();
    var r = rectOf(cn), alvo = rectOf($('#mesaCan')), hh = alvo.h, ww = r.w * hh / r.h;
    var c = new Image(); c.src = cn.src; c.className = 'f'; c.style.cssText = 'position:fixed;left:0;top:0;width:' + r.w + 'px;height:' + r.h + 'px;filter:drop-shadow(0 10px 8px rgba(0,0,0,.55))';
    fly.appendChild(c); gsap.set(c, { x: r.x, y: r.y }); cn.remove();
    var tx = alvo.x + alvo.w / 2 - ww / 2, ty = alvo.y + alvo.h - hh;
    var tl = gsap.timeline({ onComplete: function () { c.remove(); naMesa(p); } });
    tl.to(c, { y: Math.min(r.y, ty) - 70, x: (r.x + tx) / 2, rotation: 18, width: (r.w + ww) / 2, height: (r.h + hh) / 2, duration: REDUZIDO ? .01 : .45, ease: 'power2.out' });
    tl.to(c, { x: tx, y: ty, rotation: 0, width: ww, height: hh, duration: REDUZIDO ? .01 : .45, ease: 'power2.in' });
    disp('OBRIGADO', 'VOLTE LOGO');
  }
  function naMesa(p) {
    var mc = $('#mesaCan'); mc.innerHTML = '<img src="img/lata-' + p.id + '.webp" alt="Lata de ' + p.nome + '">'; mc.classList.add('pede'); mc.dataset.n = p.n;
    $('#gGhost').src = $('#gFull').src = 'img/copo-' + p.id + '.webp'; gsap.set('#gFull', { '--top': '94%' }); document.getElementById('gFull').style.setProperty('--top', '94%');
    if (!REDUZIDO) gsap.from(mc.firstElementChild, { y: -20, scaleY: .92, duration: .5, ease: 'elastic.out(1,.4)' });
    $('#mesaMsg').textContent = 'Clique na lata para abrir.'; $('#glass').classList.add('on');
    S.fase = 'mesa'; mesaBusy = false; passo(4);
    var x = mc.getBoundingClientRect(); poeira(x.left + x.width / 2, x.bottom - 4);
  }

  /* ---------- abrir ---------- */
  var mesaCan = $('#mesaCan');
  mesaCan.addEventListener('click', function () {
    if (S.fase === 'mesa') abrir(); else if (S.fase === 'aberta') servir();
  });
  $('#glass').addEventListener('click', function () { if (S.fase === 'aberta') servir(); else if (S.fase === 'mesa') toast('Abra a lata primeiro.'); });
  function abrir() {
    var p = BY[+mesaCan.dataset.n], img = $('img', mesaCan), r = rectOf(img);
    S.fase = 'aberta'; mesaCan.classList.remove('pede');
    var tx = r.x + r.w * .5, ty = r.y + r.h * .04;
    if (!REDUZIDO) gsap.fromTo(img, { rotation: -4 }, { rotation: 0, duration: .7, ease: 'elastic.out(1,.25)' });
    espuma(tx, ty, p.espuma, .9); flutua('PSSHT!', tx, ty - 60);
    // lacre voando
    var l = document.createElement('div'); l.className = 'f'; l.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:12px;border-radius:50%;background:linear-gradient(180deg,#f4f6f8,#9aa3ad);box-shadow:0 2px 3px rgba(0,0,0,.5)'; fly.appendChild(l);
    gsap.set(l, { x: tx - 13, y: ty - 6 }); gsap.to(l, { x: tx + 110, duration: .9, ease: 'none' }); gsap.to(l, { y: ty - 150, duration: .38, ease: 'power2.out' }); gsap.to(l, { y: ty + 260, duration: .55, delay: .38, ease: 'power2.in', onComplete: function () { l.remove(); } }); gsap.to(l, { rotation: 520, duration: .93, ease: 'none' });
    $('#mesaMsg').textContent = 'Agora clique no copo, ou na lata, para servir.';
    mesaCan.classList.add('pede'); $('#glass').style.cursor = 'pointer';
  }

  /* ---------- servir ---------- */
  function servir() {
    if (S.fase !== 'aberta') return; S.fase = 'servindo'; mesaCan.classList.remove('pede'); $('#glass').style.cursor = '';
    var p = BY[+mesaCan.dataset.n], img = $('img', mesaCan), r = rectOf(img), g = rectOf($('#gFull'));
    $('#mesaMsg').textContent = 'Servindo...';
    var c = new Image(); c.src = img.src; c.className = 'f'; c.style.cssText = 'position:fixed;left:0;top:0;width:' + r.w + 'px;height:' + r.h + 'px;filter:drop-shadow(0 10px 8px rgba(0,0,0,.55))';
    fly.appendChild(c); gsap.set(c, { x: r.x, y: r.y, transformOrigin: '50% 4%' }); img.style.visibility = 'hidden';
    var mx = g.x + g.w * .34, my = g.y - 6, sx = r.x + r.w / 2, sy = r.y + r.h * .04;
    var dx = mx - sx, dy = my - sy, dur = REDUZIDO ? .01 : 2.8;
    var st = document.createElement('div'); st.className = 'f'; st.style.cssText = 'position:fixed;left:0;top:0;width:8px;border-radius:99px;transform-origin:50% 0;background:linear-gradient(90deg,' + p.liq[0] + ',' + p.liq[1] + ',' + p.liq[0] + ');box-shadow:0 0 6px rgba(255,255,255,.25)';
    st.style.height = (g.y + g.h - 16 - my) + 'px'; fly.appendChild(st); gsap.set(st, { x: mx - 4, y: my + 4, scaleY: 0 });
    var tl = gsap.timeline({ onComplete: pronto });
    tl.to(c, { x: r.x + dx, y: r.y + dy, rotation: 108, duration: REDUZIDO ? .01 : .75, ease: 'power2.inOut' });
    tl.to(st, { scaleY: 1, duration: .2, ease: 'none' });
    tl.add(function () { enche(dur, g); });
    tl.to(c, { rotation: 122, duration: dur, ease: 'sine.inOut' }, '<');
    tl.to(st, { scaleY: 0, transformOrigin: '50% 100%', duration: .25, delay: dur - .2 });
    tl.to(c, { x: r.x, y: r.y, rotation: 0, duration: REDUZIDO ? .01 : .7, ease: 'power2.inOut' });
    tl.add(function () { img.style.visibility = ''; c.remove(); st.remove(); });
    function enche(du) {
      var o = { v: 94 }, bubs = $('#bubs'); bubs.innerHTML = '';
      for (var i = 0; i < 16; i++) { var b = document.createElement('i'); b.style.left = rnd(0, 100) + '%'; b.style.animationDuration = rnd(1.6, 3.2) + 's'; b.style.animationDelay = rnd(0, 2) + 's'; bubs.appendChild(b); }
      gsap.to(o, { v: 8, duration: du, ease: 'power1.inOut', onUpdate: function () { $('#gFull').style.setProperty('--top', o.v + '%'); } });
    }
  }
  function pronto() {
    S.fase = 'fim'; var gR = rectOf($('#glass'));
    flutua('SAÚDE!', gR.x + gR.w / 2, gR.y - 30);
    for (var i = 0; i < 40; i++) particula({ x: gR.x + gR.w / 2 + rnd(-30, 30), y: gR.y + 10, vx: rnd(-260, 260), vy: -rnd(200, 560), r: rnd(2, 5), cor: ['#E61D2B', '#fff', '#FFD23F'][i % 3], life: 1, d: rnd(.8, 1.4) });
    $('#mesaMsg').textContent = 'Bem gelada. Aproveite!'; $('#again').hidden = false;
    if (!REDUZIDO) gsap.from('#again', { scale: .6, opacity: 0, duration: .5, ease: 'back.out(2.5)' });
  }
  $('#again').addEventListener('click', function () {
    $('#again').hidden = true; $('#glass').classList.remove('on'); $('#mesaCan').innerHTML = ''; $('#bubs').innerHTML = ''; document.getElementById('gFull').style.setProperty('--top', '94%');
    $('#mesaMsg').textContent = 'Sua bebida vai aparecer aqui.'; S.fase = 'idle'; S.sel = null; atualiza();
    toast('Máquina liberada. Escolha outra.');
  });

  /* ---------- particulas e textos ---------- */
  var cv = $('#fx'), cx = cv.getContext('2d'), ps = [], fxOn = false, last = 0;
  function rsz() { cv.width = innerWidth; cv.height = innerHeight; }
  addEventListener('resize', rsz); rsz();
  function particula(p) { ps.push(p); if (!fxOn) { fxOn = true; requestAnimationFrame(loop); } }
  function loop(t) {
    var dt = Math.min(.033, (t - (last || t)) / 1000); last = t; cx.clearRect(0, 0, cv.width, cv.height);
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i]; p.vy += (p.g == null ? 1700 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt / p.d;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      cx.globalAlpha = clamp(p.life * 1.5, 0, .95); cx.fillStyle = p.cor; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
      if (p.foam) { cx.globalAlpha *= .4; cx.strokeStyle = 'rgba(0,0,0,.25)'; cx.stroke(); }
    }
    cx.globalAlpha = 1; if (ps.length) requestAnimationFrame(loop); else fxOn = false;
  }
  function espuma(x, y, cor, forca) {
    for (var i = 0; i < 70; i++) {
      var a = -Math.PI / 2 + rnd(-.7, .7), s = rnd(200, 760) * forca, foam = Math.random() < .7;
      particula({ x: x + rnd(-6, 6), y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: foam ? rnd(3, 9) : rnd(1.5, 3.5), cor: foam ? cor : '#4a2410', foam: foam, life: 1, d: rnd(.8, 1.5), g: 1500 });
    }
  }
  function poeira(x, y) { if (REDUZIDO) return; for (var i = 0; i < 12; i++) particula({ x: x + rnd(-40, 40), y: y, vx: rnd(-80, 80), vy: -rnd(20, 120), r: rnd(3, 7), cor: 'rgba(255,255,255,.55)', life: 1, d: rnd(.5, .9), g: 60 }); }
  function flutua(t, x, y) {
    var b = document.createElement('div'); b.className = 'fl'; b.textContent = t; b.style.left = x + 'px'; b.style.top = y + 'px'; fly.appendChild(b);
    gsap.fromTo(b, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, ease: 'back.out(3)' });
    gsap.to(b, { y: -50, opacity: 0, duration: .6, delay: 1, ease: 'power1.in', onComplete: function () { b.remove(); } });
  }

  /* ---------- hero, rolagem e splash ---------- */
  (function () {
    var v = $('#heroVis'); $$('.hv,.hv-label').forEach(function (e) { e.style.setProperty('--dx', e.dataset.d || 0); });
    if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', function (e) { v.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * 2).toFixed(3)); v.style.setProperty('--my', ((e.clientY / innerHeight - .5) * 2).toFixed(3)); }, { passive: true });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15 });
    $$('.sec h2,.sec .kick,.txt,.feat li,.rv').forEach(function (e) { if (!e.classList.contains('rv')) e.classList.add('rv'); io.observe(e); });
    var sp = $('#splash'), ido = false;
    function some() { if (ido) return; ido = true; sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 800); }
    sp.addEventListener('click', some); setTimeout(some, REDUZIDO ? 400 : 2600);
  })();

  window.__cs = { S: S, tecla: tecla, inserir: inserir };
})();
