/* Conceito Coca-Cola: geladeira de boteco.
   Abre a geladeira, pega a garrafa, o nome vai no rotulo, sacode, abre e manda a tampinha no balde. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }

  var RODADAS = 3, PRECO = 7, PANO = 5, TAMPINHA = 1;
  var scene = $('#scene'), door = $('#door'), bottle = $('#bottle'), cap = $('#cap'), bucket = $('#bucket');
  var S = { estado: 'fechada', rodada: 0, acertos: 0, total: 0, pressao: 0, acc: 0, linhas: 0 };
  function setEstado(e) { S.estado = e; scene.dataset.state = e; }
  function H() { return window.innerHeight; }
  function dica(t) { $('#dica').textContent = t; }
  var toastTm;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 2200); }

  /* tampinha (SVG simples) */
  var capSvg = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + (function () {
    var d = '', n = 21, r1 = 19, r2 = 16;
    for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + (20 + Math.cos(a) * r).toFixed(2) + ' ' + (20 + Math.sin(a) * r).toFixed(2); }
    return d + 'Z';
  })() + '" fill="#D8202E" stroke="#8E0F18" stroke-width="1"/><circle cx="20" cy="20" r="12.5" fill="#E8333F"/><path d="M11 17q9-5 18 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/></svg>';
  cap.innerHTML = capSvg;

  /* ---------- prateleiras ---------- */
  var SHELF_Y = [33, 51, 68, 92];   // base de cada prateleira, em % da altura do interior
  var sbs = [];
  (function () {
    var wrap = $('#shelves');
    SHELF_Y.forEach(function (y) {
      var row = document.createElement('div'); row.className = 'shelf'; row.style.top = (y - 0) + '%'; row.style.transform = 'translateY(-100%)';
      for (var i = 0; i < 4; i++) {
        var b = document.createElement('div'); b.className = 'sb';
        b.innerHTML = '<img src="img/garrafa.webp" alt="" draggable="false">';
        b.style.transform = 'rotate(' + ((Math.random() - .5) * 3) + 'deg)';
        b.addEventListener('click', function (e) { pegar(e.currentTarget); });
        row.appendChild(b); sbs.push(b);
      }
      wrap.appendChild(row);
    });
  })();

  /* ---------- abrir a geladeira ---------- */
  var porta = false;
  door.addEventListener('click', function () {
    if (porta) return; porta = true;
    $('#door-hint').style.display = 'none';
    gsap.to(door, { rotationY: -112, duration: REDUZIDO ? .01 : 1.1, ease: 'power2.inOut' });
    gsap.to('#mist', { opacity: 1, duration: 1.2 });
    gsap.to('#mist', { opacity: .0, duration: 2, delay: 3 });
    setEstado('aberta'); dica('Escolha uma garrafa na geladeira.');
    door.style.pointerEvents = 'none';
  });

  /* ---------- pegar uma garrafa ---------- */
  function pegar(el) {
    if (S.estado !== 'aberta' || el.classList.contains('gone')) return;
    setEstado('indo'); el.classList.add('gone');
    var r = el.getBoundingClientRect();
    var tr = bottle.getBoundingClientRect(); bottle.hidden = false;
    var br = bottle.getBoundingClientRect(); bottle.hidden = true;
    var clone = new Image(); clone.src = 'img/garrafa.webp'; clone.style.cssText = 'position:fixed;z-index:14;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;pointer-events:none;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.4))';
    document.body.appendChild(clone);
    var dur = REDUZIDO ? .01 : .95;
    var tl = gsap.timeline({ onComplete: function () { clone.remove(); chegou(); } });
    tl.to(clone, { left: br.left, width: br.width, height: br.height, duration: dur, ease: 'power2.inOut' }, 0);
    tl.to(clone, { top: Math.min(r.top, br.top) - H() * .1, duration: dur * .45, ease: 'power2.out' }, 0);
    tl.to(clone, { top: br.top, duration: dur * .55, ease: 'power2.in' }, dur * .45);
    tl.to(clone, { rotation: 8, duration: dur * .5, yoyo: true, repeat: 1 }, 0);
  }
  function chegou() {
    bottle.hidden = false; bottle.classList.remove('open');
    gsap.set(bottle, { rotation: 0, y: 0, opacity: 1, scale: 1 });
    S.pressao = 0; S.acc = 0; atualizaGauge();
    if (!REDUZIDO) gsap.fromTo(bottle, { scaleY: .92, scaleX: 1.05 }, { scaleY: 1, scaleX: 1, duration: .6, ease: 'elastic.out(1,.4)' });
    setEstado('pronta'); S.rodada++;
    $('#status').textContent = 'Garrafas: ' + S.rodada + ' de ' + RODADAS;
    dica('Arraste a garrafa para sacudir. Segure na tampinha, mire e solte para abrir.');
  }

  /* ---------- rotulo com o nome ---------- */
  var nomeEl = $('#nome');
  function nome() { return (nomeEl.value || 'Freguês').trim() || 'Freguês'; }
  function atualizaNome() { $('#l-name').textContent = nome(); }
  nomeEl.addEventListener('input', atualizaNome); atualizaNome();

  /* ---------- sacudir ---------- */
  function atualizaGauge() {
    var p = S.pressao;
    $('#gauge-fill').style.width = (p * 100) + '%';
    $('#gauge-t').textContent = p < .05 ? 'Sacuda a garrafa' : p < .5 ? 'Agitando ' + Math.round(p * 100) + '%' : p < .8 ? 'Pressão alta ' + Math.round(p * 100) + '%' : 'Por sua conta e risco';
  }
  var gesto = null;
  bottle.addEventListener('pointerdown', function (e) {
    if (S.estado !== 'pronta') return;
    var r = bottle.getBoundingClientRect(), rel = (e.clientY - r.top) / r.height;
    bottle.setPointerCapture(e.pointerId);
    if (rel < .17) { gesto = { tipo: 'carga', t0: performance.now(), x: e.clientX, y: e.clientY, power: 0 }; iniciaCarga(); }
    else { gesto = { tipo: 'sacudir', x: e.clientX, dir: 0 }; bottle.classList.add('grab'); }
  });
  bottle.addEventListener('pointermove', function (e) {
    if (!gesto) return;
    if (gesto.tipo === 'sacudir') {
      var dx = e.clientX - gesto.x; gesto.x = e.clientX;
      S.acc += Math.abs(dx); S.pressao = clamp(S.acc / 2600, 0, 1); atualizaGauge();
      gsap.to(bottle, { rotation: clamp(dx * 1.2, -14, 14), duration: .08, overwrite: 'auto' });
    } else { gesto.x = e.clientX; gesto.y = e.clientY; mira(); }
  });
  function fimGesto(e) {
    if (!gesto) return; var g = gesto; gesto = null; bottle.classList.remove('grab');
    if (g.tipo === 'sacudir') gsap.to(bottle, { rotation: 0, duration: .5, ease: 'elastic.out(1,.4)' });
    else lancar(g);
  }
  bottle.addEventListener('pointerup', fimGesto);
  bottle.addEventListener('pointercancel', fimGesto);

  /* ---------- mira e forca ---------- */
  var aim = $('#aim'), aimLine = $('#aim-line'), aimDot = $('#aim-dot'), power = $('#power'), pf = $('#power-fill'), raf = 0;
  function neck() { var r = bottle.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .02 }; }
  function iniciaCarga() {
    power.hidden = false; aim.classList.add('on');
    var r = bottle.getBoundingClientRect(); power.style.top = (r.top - H() * .115) + 'px'; power.style.left = (r.left + r.width / 2) + 'px';
    (function tick() {
      if (!gesto || gesto.tipo !== 'carga') return;
      var t = (performance.now() - gesto.t0) / 1250;
      gesto.power = .5 - .5 * Math.cos(t * Math.PI * 2);
      pf.style.width = (gesto.power * 100) + '%'; mira();
      raf = requestAnimationFrame(tick);
    })();
  }
  function mira() {
    var n = neck(), g = gesto; if (!g) return;
    var a = angulo(g.x - n.x, g.y - n.y), len = 40 + (g.power || 0) * 150;
    aimLine.setAttribute('x1', n.x); aimLine.setAttribute('y1', n.y);
    aimLine.setAttribute('x2', n.x + Math.cos(a) * len); aimLine.setAttribute('y2', n.y + Math.sin(a) * len);
    aimDot.setAttribute('cx', n.x + Math.cos(a) * len); aimDot.setAttribute('cy', n.y + Math.sin(a) * len);
  }
  function angulo(dx, dy) {
    var a = Math.atan2(dy, dx);
    // sempre para cima e para a direita (entre -85 e -5 graus), como quem estala a tampinha para o balde
    if (dx < 6) a = -Math.PI * .47;
    return clamp(a, -Math.PI * .47, -Math.PI * .03);
  }

  /* ---------- abrir e lancar a tampinha ---------- */
  var cv = $('#fx'), cx = cv.getContext('2d'), parts = [], fxOn = false;
  function resize() { cv.width = innerWidth; cv.height = innerHeight; }
  addEventListener('resize', resize); resize();
  function lancar(g) {
    cancelAnimationFrame(raf);
    power.hidden = true; aim.classList.remove('on');
    setEstado('voo');
    var n = neck(), a = angulo(g.x - n.x, g.y - n.y), p = g.power || .05;
    bottle.classList.add('open');
    var Hh = H(), v = Hh * (.75 + p * 1.1);
    espuma(n, S.pressao);
    float('PSSSHH', n.x, n.y - Hh * .06);
    if (!REDUZIDO) { gsap.fromTo(bottle, { scaleY: .94 }, { scaleY: 1, duration: .5, ease: 'elastic.out(1,.35)' }); gsap.fromTo(scene, { x: 0 }, { x: 3, duration: .05, yoyo: true, repeat: 5 }); }
    voo(n, Math.cos(a) * v, Math.sin(a) * v);
  }

  function voo(n, vx, vy) {
    var Hh = H(), g = Hh * 2.7, x = n.x, y = n.y, rot = 0, spin = rnd(8, 16), t0 = performance.now(), parado = 0, dentro = false, saiu = false;
    var br = bucket.getBoundingClientRect(), bw = br.width, mouth = { x1: br.left + bw * .08, x2: br.right - bw * .08, y: br.top + br.height * .1 };
    var chao = H() * (1 - .285) + Hh * .035;
    cap.hidden = false;
    var last = t0, quicou = 0;
    function passo(now) {
      var dt = Math.min(.033, (now - last) / 1000); last = now;
      var py = y;
      vy += g * dt; x += vx * dt; y += vy * dt; rot += spin * dt;
      if (!dentro) {
        // atravessou a boca do balde de cima para baixo
        if (vy > 0 && py < mouth.y && y >= mouth.y && x > mouth.x1 && x < mouth.x2) { dentro = true; }
        // bateu na lateral do balde
        else if (y > mouth.y && y < br.bottom && x > br.left && x < br.right && !(x > mouth.x1 && x < mouth.x2 && y < mouth.y + br.height * .12)) {
          if (x < (br.left + br.right) / 2) { x = br.left - 2; } else { x = br.right + 2; }
          vx *= -.45; vy *= .5; spin = -spin * .6;
        }
        // borda do balde: ajuda quando passa raspando
        else if (vy > 0 && py < mouth.y && y >= mouth.y && ((x > mouth.x1 - Hh * .022 && x <= mouth.x1) || (x >= mouth.x2 && x < mouth.x2 + Hh * .022))) { dentro = true; }
      }
      if (dentro) {
        vx *= .9; vy = Math.max(vy, Hh * .3);
        if (y > br.top + br.height * .55) { fim(true); return; }
      } else {
        if (y > chao) { y = chao; vy *= -.42; vx *= .72; spin *= .6; quicou++; if (Math.abs(vy) < Hh * .12) vy = 0; }
        if (x < 8) { x = 8; vx = Math.abs(vx) * .5; } if (x > innerWidth - 8) { x = innerWidth - 8; vx = -Math.abs(vx) * .5; }
        if (vy === 0 && y >= chao - 1) { vx *= .96; if (Math.abs(vx) < Hh * .03) parado += dt; }
        if (parado > .5 || now - t0 > 6000) { fim(false); return; }
      }
      cap.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (rot * 57.3).toFixed(0) + 'deg)';
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    function fim(ok) {
      if (ok) {
        bucket.classList.remove('hit'); void bucket.offsetWidth; bucket.classList.add('hit');
        gsap.to(cap, { scale: .4, opacity: 0, duration: .35, onComplete: function () { cap.hidden = true; gsap.set(cap, { scale: 1, opacity: 1 }); } });
        float('NO BALDE!', br.left + bw / 2, br.top - Hh * .06);
        if (!REDUZIDO && window.requestAnimationFrame) brilho(br.left + bw / 2, br.top + br.height * .2);
      } else {
        gsap.to(cap, { opacity: 0, duration: .5, delay: .4, onComplete: function () { cap.hidden = true; gsap.set(cap, { opacity: 1 }); } });
        float('ERROU', x, y - Hh * .06);
      }
      resultado(ok);
    }
  }

  /* ---------- espuma e respingos ---------- */
  function espuma(n, pr) {
    var Hh = H(), q = Math.round(30 + 190 * pr), forca = .45 + pr * .95;
    for (var i = 0; i < q; i++) {
      var a = -Math.PI / 2 + rnd(-.55, .55) * (.5 + pr), s = Hh * rnd(.2, 1) * forca;
      var foam = Math.random() < .62;
      parts.push({ x: n.x + rnd(-6, 6), y: n.y + rnd(-4, 4), vx: Math.cos(a) * s * rnd(.6, 1.2), vy: Math.sin(a) * s, r: foam ? rnd(5, 13 + pr * 9) : rnd(2, 5), foam: foam, life: 1, d: rnd(.9, 1.7), w: rnd(0, .4) });
    }
    if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); }
    // espuma escorre pelo gargalo
    var gl = n.x;
  }
  function brilho(x, y) {
    var cores = ['#fff', '#FFD23F', '#E61D2B'];
    for (var i = 0; i < 26; i++) { var a = rnd(0, 6.283), s = H() * rnd(.2, .7); parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - H() * .2, r: rnd(2, 4.5), cor: cores[i % 3], life: 1, d: rnd(.6, 1.1), foam: false, spark: true }); }
    if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); }
  }
  var fxLast = 0;
  function fxLoop(now) {
    var dt = Math.min(.033, (now - (fxLast || now)) / 1000); fxLast = now;
    cx.clearRect(0, 0, cv.width, cv.height);
    var chao = H() * .76, g = H() * 2.4;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += g * dt * (p.foam ? .5 : 1); p.x += p.vx * dt + Math.sin((p.life + p.w) * 9) * (p.foam ? .5 : 0); p.y += p.vy * dt;
      p.vx *= p.foam ? .985 : .995; p.life -= dt / p.d;
      if (p.y > chao && !p.spark) { p.y = chao; p.vy = 0; p.vx *= .6; p.life -= dt * 1.2; }
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      cx.globalAlpha = clamp(p.life * 1.4, 0, .95);
      cx.fillStyle = p.spark ? p.cor : p.foam ? '#FFF6E8' : '#3a1a0e';
      cx.beginPath(); cx.arc(p.x, p.y, p.r * (p.foam ? (1.1 - p.life * .3) : 1), 0, 6.283); cx.fill();
      if (p.foam) { cx.globalAlpha *= .5; cx.strokeStyle = '#D9B98C'; cx.lineWidth = 1; cx.stroke(); }
    }
    cx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(fxLoop); else fxOn = false;
  }

  /* ---------- textos flutuantes ---------- */
  function float(t, x, y) {
    var b = document.createElement('b'); b.textContent = t; b.style.left = x + 'px'; b.style.top = y + 'px'; $('#float').appendChild(b);
    gsap.fromTo(b, { scale: .4, opacity: 0, y: 10 }, { scale: 1, opacity: 1, y: 0, duration: .35, ease: 'back.out(3)' });
    gsap.to(b, { y: -50, opacity: 0, duration: .6, delay: 1.1, ease: 'power1.in', onComplete: function () { b.remove(); } });
  }

  /* ---------- comanda ---------- */
  function linha(txt, val, cls) {
    var li = document.createElement('li'); if (cls) li.className = cls;
    li.innerHTML = '<span>' + txt + '</span><span>' + val + '</span>'; $('#lista').appendChild(li);
  }
  function somaTotal(v) { S.total += v; $('#total').textContent = brl(S.total); }
  function resultado(ok) {
    var explodiu = S.pressao > .75;
    linha('Coca ' + nome(), brl(PRECO)); somaTotal(PRECO);
    if (ok) { S.acertos++; linha('Tampinha no balde', 'ok', 'ok'); } else { linha('Tampinha perdida', brl(TAMPINHA), 'mal'); somaTotal(TAMPINHA); }
    if (explodiu) { linha('Pano no balcão', brl(PANO), 'mal'); somaTotal(PANO); }
    setEstado('brinde');
    dica(explodiu ? 'Explodiu! O dono do boteco já vem com o pano.' : 'Saúde!');
    setTimeout(brinde, 1500);
  }
  function brinde() {
    float('SAÚDE!', bottle.getBoundingClientRect().left + bottle.offsetWidth / 2, bottle.getBoundingClientRect().top - H() * .02);
    var tl = gsap.timeline({ onComplete: proxima });
    tl.to(bottle, { rotation: 38, y: -H() * .05, duration: .5, ease: 'power2.out' });
    tl.to(bottle, { rotation: 38, duration: .6 });
    tl.to(bottle, { opacity: 0, y: H() * .04, duration: .4, ease: 'power1.in' });
  }
  function proxima() {
    bottle.hidden = true;
    if (S.rodada >= RODADAS) return final();
    setEstado('aberta'); dica('Pega outra na geladeira. Faltam ' + (RODADAS - S.rodada) + '.');
  }
  function final() {
    setEstado('final');
    var a = S.acertos, t;
    if (a === RODADAS) { t = 'Gerente do boteco. A saideira é por conta da casa.'; S.total = 0; $('#total').textContent = 'Por conta da casa'; }
    else if (a === 2) t = 'Freguês de carteirinha. Só errou uma.';
    else if (a === 1) t = 'Dá pro gasto. Treina a mira.';
    else t = 'Zero no balde. Vai pagar a conta e as tampinhas.';
    $('#status').textContent = a + ' de ' + RODADAS + ' tampinhas no balde. ' + t;
    $('.comanda h2').textContent = 'Conta fechada';
    $('#btn-nova').hidden = false;
    dica('Fechou a conta.');
    if (typeof window.confetti === 'function' && a === RODADAS) window.confetti({ particleCount: 140, spread: 80, origin: { y: .5 }, colors: ['#E61D2B', '#fff', '#FFD23F'] });
  }
  $('#btn-nova').addEventListener('click', function () {
    S.rodada = 0; S.acertos = 0; S.total = 0; $('#total').textContent = brl(0); $('#lista').innerHTML = '';
    $('#status').textContent = 'Garrafas: 0 de ' + RODADAS; $('.comanda h2').textContent = 'Comanda'; $('#btn-nova').hidden = true;
    sbs.forEach(function (b) { b.classList.remove('gone'); });
    setEstado('aberta'); dica('Escolha uma garrafa na geladeira.');
  });

  /* ---------- splash ---------- */
  (function () {
    var sp = $('#splash'), ido = false;
    function some() { if (ido) return; ido = true; sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 800); }
    sp.addEventListener('click', some);
    setTimeout(some, REDUZIDO ? 400 : 2800);
  })();

  gsap.set(door, { rotationY: 0 });
  window.__coca = { S: S };
})();
