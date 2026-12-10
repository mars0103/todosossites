/* Conceito Coca-Cola: esfria o mundo.
   Fases: limpar (dedo no vidro embaçado) > frio (a cena gela) > abrir > servir > beber > fim. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var app = $('#app'), fog = $('#fog'), fx = $('#fx'), bottle = $('#bottle'), glass = $('#glass'), gfull = $('#g-full'), stream = $('#stream'), capEl = $('#cap');
  var S = { fase: 'limpar', prog: 0, bebendo: false, nivel: 0 };
  function fase(f) { S.fase = f; app.dataset.fase = f; }
  function vh(n) { return innerHeight * n / 100; }

  /* ---------- texto principal ---------- */
  function fala(h, s) {
    $('#say-h').textContent = h; $('#say-s').textContent = s || '';
    var e = $('#say'); e.classList.remove('troca'); void e.offsetWidth; e.classList.add('troca');
  }
  var dicaTm; function dica(t, ms) { var d = $('#dica'); d.textContent = t; d.classList.add('on'); clearTimeout(dicaTm); if (ms) dicaTm = setTimeout(function () { d.classList.remove('on'); }, ms); }
  function semDica() { $('#dica').classList.remove('on'); }

  /* ---------- termometro ---------- */
  function temperatura(p) {
    var t = Math.round(42 - 39 * clamp(p, 0, 1)), el = $('#temp');
    $('#temp-n').textContent = t;
    var c = p < .3 ? '#FFB020' : p < .6 ? '#FFE9A8' : '#B8ECFF';
    el.style.setProperty('--c', c);
    $('#temp-bar').firstElementChild.style.width = (100 - p * 92) + '%';
  }

  /* ---------- vidro embaçado ---------- */
  var cx = fog.getContext('2d', { willReadFrequently: true }), W = 0, Hh = 0, dpr = 1, hot = new Image(), hotOk = false;
  var small = document.createElement('canvas'); small.width = 30; small.height = 54; var sx = small.getContext('2d', { willReadFrequently: true });
  hot.src = 'img/quente.webp'; hot.onload = function () { hotOk = true; pintaVidro(); };

  function dimensiona() {
    var r = app.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; Hh = r.height; fog.width = Math.round(W * dpr); fog.height = Math.round(Hh * dpr);
    var f = $('#fx'); f.width = Math.round(W * dpr); f.height = Math.round(Hh * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function pintaVidro() {
    if (!hotOk) return;
    cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, Hh);
    var ir = hot.width / hot.height, sr = W / Hh, dw, dh, ox, oy;
    if (ir > sr) { dh = Hh; dw = dh * ir; } else { dw = W; dh = dw / ir; }
    ox = (W - dw) / 2; oy = (Hh - dh) / 2;
    try { cx.filter = 'blur(9px) saturate(1.1)'; } catch (e) {}
    cx.drawImage(hot, ox - 20, oy - 20, dw + 40, dh + 40);
    cx.filter = 'none';
    // neblina do vidro
    var g = cx.createLinearGradient(0, 0, 0, Hh);
    g.addColorStop(0, 'rgba(236,246,252,.5)'); g.addColorStop(.6, 'rgba(236,246,252,.58)'); g.addColorStop(1, 'rgba(226,240,250,.7)');
    cx.fillStyle = g; cx.fillRect(0, 0, W, Hh);
    // gotinhas de condensacao
    for (var i = 0; i < 320; i++) {
      var x = Math.random() * W, y = Math.random() * Hh, r = rnd(.8, 3.4);
      cx.fillStyle = 'rgba(255,255,255,' + rnd(.25, .6).toFixed(2) + ')'; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
      cx.fillStyle = 'rgba(120,150,170,.25)'; cx.beginPath(); cx.arc(x + r * .3, y + r * .4, r * .6, 0, 6.283); cx.fill();
    }
  }

  var drips = [], dripOn = false, last = null, down = false, dist = 0;
  function apaga(x, y, r) {
    cx.save(); cx.globalCompositeOperation = 'destination-out';
    cx.shadowColor = '#000'; cx.shadowBlur = 16; cx.fillStyle = '#000';
    cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill(); cx.restore();
  }
  function traco(a, b) {
    var d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 8)), r = Hh * .042;
    for (var i = 1; i <= n; i++) {
      var x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
      apaga(x, y, r); dist += d / n;
      if (dist > 70 && Math.random() < .35) { dist = 0; drips.push({ x: x + rnd(-r * .5, r * .5), y: y + r * .6, v: rnd(40, 90), w: rnd(2.2, 4), life: rnd(1.2, 2.6) }); if (!dripOn) { dripOn = true; requestAnimationFrame(dripLoop); } }
    }
  }
  var dLast = 0;
  function dripLoop(t) {
    var dt = Math.min(.04, (t - (dLast || t)) / 1000); dLast = t;
    for (var i = drips.length - 1; i >= 0; i--) {
      var d = drips[i]; d.y += d.v * dt; d.life -= dt; d.v += 40 * dt;
      apaga(d.x, d.y, d.w);
      if (d.life <= 0 || d.y > Hh) drips.splice(i, 1);
    }
    if (drips.length) requestAnimationFrame(dripLoop); else { dripOn = false; dLast = 0; }
  }

  function pos(e) { var r = app.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  fog.addEventListener('pointerdown', function (e) {
    if (S.fase !== 'limpar') return; fog.setPointerCapture(e.pointerId);
    down = true; last = pos(e); apaga(last.x, last.y, Hh * .042);
    $('#finger').classList.remove('on'); $('#finger').style.opacity = 0; semDica();
  });
  fog.addEventListener('pointermove', function (e) {
    if (!down || S.fase !== 'limpar') return; var p = pos(e); traco(last, p); last = p;
  });
  function solta() { down = false; }
  fog.addEventListener('pointerup', solta); fog.addEventListener('pointercancel', solta);

  /* progresso: quanto do vidro ja foi limpo */
  function mede() {
    sx.clearRect(0, 0, 30, 54); sx.drawImage(fog, 0, 0, 30, 54);
    var d = sx.getImageData(0, 0, 30, 54).data, n = 0, tot = 30 * 54;
    for (var i = 3; i < d.length; i += 4) if (d[i] < 90) n++;
    return n / tot;
  }
  var medeTm = setInterval(function () {
    if (S.fase !== 'limpar') return;
    var p = clamp(mede() / .5, 0, 1); S.prog = p; temperatura(p);
    if (p > .35 && !S._dito1) { S._dito1 = true; fala('Tá melhorando...', 'Continua.'); }
    if (p > .7 && !S._dito2) { S._dito2 = true; fala('Quase lá.', 'Dá pra sentir o frio.'); }
    if (p >= 1) esfria();
  }, 220);

  /* ---------- esfria o mundo ---------- */
  function esfria() {
    if (S.fase !== 'limpar') return; fase('frio'); down = false; clearInterval(medeTm);
    var o = last || { x: W / 2, y: Hh * .6 }, R = { v: 0 }, diag = Math.hypot(W, Hh) * 1.1;
    temperatura(1);
    fala('ESFRIOU.', '3°C. Respira.');
    gsap.to(R, { v: diag, duration: REDUZIDO ? .01 : 1.3, ease: 'power2.in', onUpdate: function () { apaga(o.x, o.y, R.v); }, onComplete: function () { cx.clearRect(0, 0, W, Hh); } });
    gsap.to('#glow', { opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out' });
    if (!REDUZIDO) {
      gsap.from(bottle, { y: vh(10), scale: .86, opacity: 0, duration: 1, delay: .5, ease: 'back.out(1.6)' });
      gsap.fromTo('.cold .bg', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'power2.out' });
    }
    setTimeout(function () { geloFlutua(); }, 600);
    setTimeout(function () { fase('abrir'); bottle.classList.add('pede'); fala('Bem gelada.', 'Toque na garrafa para abrir.'); }, 1900);
  }
  function geloFlutua() {
    if (REDUZIDO) return;
    for (var i = 0; i < 14; i++) particula({ x: rnd(0, W), y: Hh * rnd(.5, 1), vx: rnd(-20, 20), vy: -rnd(30, 110), r: rnd(2, 5), cor: '#fff', life: 1, d: rnd(1.2, 2.2), grav: -10 });
  }

  /* ---------- particulas (espuma, gelo, respingos) ---------- */
  var ps = [], fxOn = false, fxLast = 0, fxc = fx.getContext('2d');
  function particula(p) { ps.push(p); if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); } }
  function fxLoop(t) {
    var dt = Math.min(.033, (t - (fxLast || t)) / 1000); fxLast = t;
    fxc.setTransform(dpr, 0, 0, dpr, 0, 0); fxc.clearRect(0, 0, W, Hh);
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i];
      p.vy += (p.grav == null ? Hh * 1.5 : p.grav) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt / p.d;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      fxc.globalAlpha = clamp(p.life * 1.5, 0, .95); fxc.fillStyle = p.cor;
      fxc.beginPath(); fxc.arc(p.x, p.y, p.r, 0, 6.283); fxc.fill();
      if (p.foam) { fxc.globalAlpha *= .5; fxc.strokeStyle = '#D9B98C'; fxc.lineWidth = 1; fxc.stroke(); }
    }
    fxc.globalAlpha = 1;
    if (ps.length) requestAnimationFrame(fxLoop); else fxOn = false;
  }
  function espuma(x, y, forca) {
    for (var i = 0; i < 90; i++) {
      var a = -Math.PI / 2 + rnd(-.6, .6), s = Hh * rnd(.2, .8) * forca, foam = Math.random() < .65;
      particula({ x: x + rnd(-5, 5), y: y, vx: Math.cos(a) * s * rnd(.5, 1.1), vy: Math.sin(a) * s, r: foam ? rnd(4, 11) : rnd(1.6, 4), cor: foam ? '#FFF6E8' : '#3a1a0e', foam: foam, life: 1, d: rnd(.9, 1.6) });
    }
  }
  function flutua(t, x, y) {
    var b = document.createElement('b'); b.textContent = t; b.style.left = x + 'px'; b.style.top = y + 'px'; $('#float').appendChild(b);
    gsap.fromTo(b, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, ease: 'back.out(3)' });
    gsap.to(b, { y: -vh(6), opacity: 0, duration: .6, delay: .9, ease: 'power1.in', onComplete: function () { b.remove(); } });
  }

  /* ---------- abrir ---------- */
  var capSvg = (function () {
    var d = '', n = 21; for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * 6.2832, r = i % 2 ? 16 : 19; d += (i ? 'L' : 'M') + (20 + Math.cos(a) * r).toFixed(2) + ' ' + (20 + Math.sin(a) * r).toFixed(2); }
    return '<svg viewBox="0 0 40 40"><path d="' + d + 'Z" fill="#D8202E" stroke="#8E0F18" stroke-width="1"/><circle cx="20" cy="20" r="12.5" fill="#E8333F"/><path d="M11 17q9-5 18 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/></svg>';
  })();
  capEl.innerHTML = capSvg;

  function neckBase() { return { x: bottle.offsetLeft + bottle.offsetWidth / 2, y: bottle.offsetTop + bottle.offsetHeight * .04 }; }

  function abrir() {
    if (S.fase !== 'abrir') return; fase('abrindo'); bottle.classList.remove('pede'); semDica();
    var n = neckBase();
    bottle.classList.add('open');
    if (!REDUZIDO) gsap.fromTo(bottle, { rotation: -3 }, { rotation: 0, duration: .6, ease: 'elastic.out(1,.3)' });
    espuma(n.x, n.y, .8); flutua('PSSHH', n.x, n.y - vh(7));
    // tampinha voa
    capEl.hidden = false; gsap.set(capEl, { x: n.x, y: n.y, rotation: 0, opacity: 1 });
    gsap.to(capEl, { x: n.x + vh(14), duration: 1, ease: 'none' });
    gsap.to(capEl, { y: n.y - vh(30), duration: .45, ease: 'power2.out' });
    gsap.to(capEl, { y: n.y + vh(60), duration: .6, delay: .45, ease: 'power2.in', onComplete: function () { capEl.hidden = true; } });
    gsap.to(capEl, { rotation: 900, duration: 1.05, ease: 'none' });
    fala('Abriu.', '');
    setTimeout(servir, 900);
  }
  bottle.addEventListener('click', abrir);
  bottle.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });

  /* ---------- servir ---------- */
  function servir() {
    fase('servindo'); fala('Serve aí.', '');
    var gy = glass.offsetTop, gh = glass.offsetHeight, gx = glass.offsetLeft + glass.offsetWidth / 2;
    var nb = neckBase(), tx = gx + vh(1.6), ty = gy - vh(.5);
    var tl = gsap.timeline();
    tl.to(glass, { y: 0, duration: .7, ease: 'back.out(1.4)' }, 0);
    tl.to(bottle, { x: tx - nb.x, y: ty - nb.y, rotation: -112, scale: .8, duration: .7, ease: 'power2.inOut' }, .1);
    tl.add(function () { enche(tx - vh(.2), ty + vh(.8), gy, gh); }, .85);
  }
  function enche(sx0, sy0, gy, gh) {
    var topFinal = gh * .12, bot = gy + gh * .94;
    stream.style.left = (sx0 - vh(.75)) + 'px'; stream.style.top = sy0 + 'px';
    stream.style.height = (bot - sy0) + 'px';
    gsap.to(stream, { scaleY: 1, duration: .25, ease: 'none' });
    var o = { v: 94 }, dur = REDUZIDO ? .01 : 2.8;
    // bolhinhas subindo
    var bubs = $('#bubs'); bubs.innerHTML = '';
    for (var i = 0; i < 16; i++) { var b = document.createElement('i'); b.style.left = rnd(0, 100) + '%'; b.style.animationDuration = rnd(1.6, 3.2) + 's'; b.style.animationDelay = rnd(0, 2) + 's'; bubs.appendChild(b); }
    gsap.to(o, { v: 8, duration: dur, ease: 'power1.inOut', onUpdate: function () { gfull.style.setProperty('--top', o.v + '%'); S.nivel = (94 - o.v) / 86; } });
    gsap.to(bottle, { rotation: -122, duration: dur, ease: 'sine.inOut' });
    gsap.delayedCall(dur + .1, function () {
      gsap.to(stream, { scaleY: 0, transformOrigin: '50% 100%', duration: .25, onComplete: function () { gsap.set(stream, { transformOrigin: '50% 0' }); } });
      gsap.to(bottle, { x: '+=' + vh(40), rotation: -20, opacity: 0, duration: .6, ease: 'power2.in' });
      S.nivel = 1; fase('beber'); fala('Tá servida.', '');
      bottle.hidden = true;
      dica('Segure o copo para beber', 0);
    });
  }

  /* ---------- beber ---------- */
  var beb = null, golTm = 0;
  function comecaBeber(e) {
    if (S.fase !== 'beber' || S.nivel <= 0) return;
    S.bebendo = true; semDica(); glass.setPointerCapture && glass.setPointerCapture(e.pointerId);
    gsap.to(glass, { y: -vh(18), rotation: -28, duration: .5, ease: 'power2.out', overwrite: 'auto' });
    fala('', '');
    beb = performance.now(); golTm = 0;
    requestAnimationFrame(bebe);
  }
  function bebe(t) {
    if (!S.bebendo) return;
    var dt = Math.min(.05, (t - beb) / 1000); beb = t;
    S.nivel = Math.max(0, S.nivel - dt / 2.4);
    gfull.style.setProperty('--top', (94 - S.nivel * 86) + '%');
    golTm += dt;
    if (golTm > .55) { golTm = 0; var r = glass.getBoundingClientRect(), ar = app.getBoundingClientRect(); flutua('GLUP', r.left - ar.left + r.width * .5, r.top - ar.top - vh(4)); }
    if (S.nivel <= 0) return fimBeber();
    requestAnimationFrame(bebe);
  }
  function paraBeber() {
    if (!S.bebendo || S.nivel <= 0) return; S.bebendo = false;
    gsap.to(glass, { y: 0, rotation: 0, duration: .5, ease: 'back.out(1.6)', overwrite: 'auto' });
    dica('Segure o copo para beber', 0);
  }
  glass.addEventListener('pointerdown', comecaBeber);
  glass.addEventListener('pointerup', paraBeber); glass.addEventListener('pointercancel', paraBeber);

  function fimBeber() {
    S.bebendo = false; fase('fim'); semDica();
    gsap.to(glass, { y: 0, rotation: 0, duration: .5, ease: 'back.out(1.6)' }); gsap.to(glass, { opacity: 0, duration: .6, delay: .5 });
    var f = document.createElement('div'); f.style.cssText = 'position:absolute;inset:0;z-index:11;background:#fff;pointer-events:none'; app.appendChild(f);
    gsap.fromTo(f, { opacity: .85 }, { opacity: 0, duration: .8, onComplete: function () { f.remove(); } });
    setTimeout(function () { $('#end').hidden = false; $('#say').style.display = 'none'; if (typeof window.confetti === 'function') { } }, 250);
    geloFlutua();
  }

  /* ---------- recomecar ---------- */
  $('#again').addEventListener('click', function () {
    $('#end').hidden = true; $('#say').style.display = '';
    ps.length = 0; drips.length = 0; $('#float').innerHTML = '';
    gsap.killTweensOf([bottle, glass, stream, capEl, '#glow']);
    gsap.set(bottle, { clearProps: 'all' }); bottle.hidden = false; bottle.classList.remove('open', 'pede');
    gsap.set(glass, { clearProps: 'all' }); glass.style.opacity = ''; gfull.style.setProperty('--top', '94%');
    gsap.set(stream, { scaleY: 0 }); gsap.set('#glow', { opacity: 0, scale: .6 });
    S = { fase: 'limpar', prog: 0, bebendo: false, nivel: 0 }; app.dataset.fase = 'limpar';
    dimensiona(); pintaVidro(); temperatura(0);
    fala('Tá um forno.', 'Passa o dedo no vidro.');
    medeTm = setInterval(medidor, 220);
    dedoAjuda();
  });
  function medidor() {
    if (S.fase !== 'limpar') return;
    var p = clamp(mede() / .5, 0, 1); S.prog = p; temperatura(p);
    if (p > .35 && !S._dito1) { S._dito1 = true; fala('Tá melhorando...', 'Continua.'); }
    if (p > .7 && !S._dito2) { S._dito2 = true; fala('Quase lá.', 'Dá pra sentir o frio.'); }
    if (p >= 1) { clearInterval(medeTm); esfria(); }
  }

  /* ---------- dedo de ajuda ---------- */
  function dedoAjuda() {
    var f = $('#finger'); f.style.opacity = ''; f.classList.remove('on'); void f.offsetWidth;
    setTimeout(function () { if (S.fase === 'limpar' && !down && !S._dito1) f.classList.add('on'); }, 1400);
  }

  /* ---------- splash e inicio ---------- */
  (function () {
    var sp = $('#splash'), ido = false;
    function some() { if (ido) return; ido = true; sp.classList.add('sai'); setTimeout(function () { sp.remove(); dedoAjuda(); }, 800); }
    sp.addEventListener('click', some); setTimeout(some, REDUZIDO ? 400 : 2400);
  })();

  addEventListener('resize', function () { if (S.fase === 'limpar') { dimensiona(); pintaVidro(); } });
  dimensiona(); temperatura(0);
  window.__gel = { S: S, esfria: esfria };
})();
