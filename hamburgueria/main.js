(function () {
  'use strict';
  var D = window.CHAMA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var ING = {}; D.INGREDIENTES.forEach(function (i) { ING[i.id] = i; });
  var PAO = {}; D.PAES.forEach(function (p) { PAO[p.id] = p; });
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var brl = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ','); };
  var uidN = 0;

  /* ---------- imagens: pre-carga, proporcoes e mascaras de alfa ---------- */
  var ASP = {}, MASK = {};
  function loadImg(file) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        ASP[file] = im.naturalHeight / im.naturalWidth;
        try {
          var c = document.createElement('canvas'), w = 96, h = Math.max(1, Math.round(96 * ASP[file]));
          c.width = w; c.height = h;
          var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
          var d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
          for (var i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
          MASK[file] = { w: w, h: h, a: a };
        } catch (e) { /* sem mascara: cai para caixa */ }
        res();
      };
      im.onerror = res;
      im.src = 'img/' + file + '.webp';
    });
  }
  function preload() {
    var files = [];
    D.PAES.forEach(function (p) { files.push(p.topo, p.basePic); });
    D.INGREDIENTES.forEach(function (i) { files.push(i.img); });
    return Promise.all(files.map(loadImg));
  }

  /* ---------- som ---------- */
  var actx = null, soundOn = false;
  try { soundOn = localStorage.getItem('chama-som') === '1'; } catch (e) {}
  function plop(power) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(380 + (power || 0) * 40, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.13);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.2);
    } catch (e) {}
  }
  var sndBtn = $('#snd');
  function paintSnd() { sndBtn.setAttribute('aria-pressed', String(soundOn)); sndBtn.setAttribute('aria-label', soundOn ? 'Desativar som' : 'Ativar som'); }
  paintSnd();
  sndBtn.addEventListener('click', function () {
    soundOn = !soundOn; try { localStorage.setItem('chama-som', soundOn ? '1' : '0'); } catch (e) {}
    paintSnd(); if (soundOn) plop(1);
  });

  /* ---------- brasas (canvas leve) ---------- */
  var embers = (function () {
    var cv = $('#embers'), cx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var ps = [], N = window.innerWidth < 700 ? 22 : 48, sparks = [], last = 0, run = true;
    function size() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
    function mk(initial) {
      return { x: Math.random() * W, y: initial ? Math.random() * H : H + 10, r: rnd(.6, 2.2) * dpr, vy: rnd(10, 38) * dpr, vx: rnd(-8, 8) * dpr, ph: rnd(0, 6.28), a: rnd(.25, .8) };
    }
    size(); for (var i = 0; i < N; i++) ps.push(mk(true));
    addEventListener('resize', size);
    document.addEventListener('visibilitychange', function () { run = !document.hidden; if (run) { last = 0; requestAnimationFrame(tick); } });
    function tick(t) {
      if (!run) return;
      var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
      cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
      var scrollFade = Math.max(0, 1 - scrollY / (innerHeight * 1.6));
      ps.forEach(function (p, i) {
        p.y -= p.vy * dt; p.ph += dt * 1.4; p.x += (p.vx + Math.sin(p.ph) * 10 * dpr) * dt;
        if (p.y < -10) ps[i] = mk(false);
        var f = (p.y / H), al = p.a * (.35 + f * .65) * (.35 + scrollFade * .65);
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, 'rgba(255,150,60,' + al + ')'); g.addColorStop(1, 'rgba(255,90,20,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, 6.283); cx.fill();
      });
      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j]; s.life -= dt; if (s.life <= 0) { sparks.splice(j, 1); continue; }
        s.vy += 520 * dpr * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        cx.fillStyle = 'rgba(255,' + (140 + s.life * 120 | 0) + ',50,' + Math.min(1, s.life * 2) + ')';
        cx.fillRect(s.x, s.y, 2.4 * dpr, 2.4 * dpr);
      }
      requestAnimationFrame(tick);
    }
    if (!REDUCED) requestAnimationFrame(tick);
    return { burst: function (x, y, n) { if (REDUCED) return; for (var i = 0; i < (n || 10); i++) sparks.push({ x: x * dpr, y: y * dpr, vx: rnd(-220, 220) * dpr, vy: rnd(-320, -80) * dpr, life: rnd(.4, .9) }); } };
  })();

  /* ---------- Burger: motor da pilha ---------- */
  function Burger(el, stage, opt) {
    this.el = el; this.stage = stage; this.opt = opt || {};
    this.items = []; this.closed = false; this.bun = D.PAES[0]; this.base = null; this.top = null; this.scale = 1;
    if (this.opt.static) el.classList.add('static');
    gsap.set(el, { xPercent: -50, transformOrigin: '50% 100%', scale: .5 });
    this.setBun(this.bun.id, { instant: true });
  }
  var P = Burger.prototype;
  P.mkLayer = function (file, w, z) {
    var el = document.createElement('div'); el.className = 'lyr';
    el.style.width = w + 'px'; el.style.marginLeft = (-w / 2) + 'px'; el.style.zIndex = z; if (file.indexOf('-topo') > 0) el.classList.add('is-top'); if (file.indexOf('-base') > 0) el.classList.add('is-base');
    var fall = document.createElement('div'); fall.className = 'fall';
    var img = new Image(); img.src = 'img/' + file + '.webp'; img.alt = ''; img.draggable = false; img.decoding = 'async';
    fall.appendChild(img); el.appendChild(fall); this.el.appendChild(el);
    return { el: el, fall: fall, img: img, file: file, w: w };
  };
  P.comp = function () { return Math.max(.8, 1 - .014 * this.items.length); };
  P.geo = function () {
    var c = this.comp(), baseH = 1000 * (ASP[this.bun.basePic] || .23) * c, yb = baseH - 22 * c, pos = [], ext = baseH;
    this.items.forEach(function (it) {
      var d = ING[it.id], H = d.w * (ASP[d.img] || .3), bt = yb - (d.sink || 0) - (1 - (d.base == null ? 1 : d.base)) * H;
      pos.push(bt); ext = Math.max(ext, bt + H); yb += d.th;
    });
    ext = Math.max(ext, yb + 30);
    var topH = 1000 * (ASP[this.bun.topo] || .42), topBt = yb - 34;
    return { pos: pos, baseH: baseH, topBt: topBt, topH: topH, ext: this.closed ? topBt + topH : ext, stackTop: yb };
  };
  P.layout = function (animate) {
    var g = this.geo(), dur = animate && !REDUCED ? .5 : 0, self = this;
    gsap.to(this.base.el, { scaleY: this.comp(), duration: dur, ease: 'power3.out', overwrite: 'auto' });
    this.items.forEach(function (it, i) {
      it.lyr.el.style.zIndex = i + 3;
      gsap.to(it.lyr.el, { y: -g.pos[i], duration: dur, ease: 'power3.out', overwrite: 'auto' });
    });
    if (this.top) gsap.to(this.top.el, { y: -g.topBt, duration: dur, ease: 'power3.out', overwrite: 'auto' });
    this.fit(animate, g);
    return g;
  };
  P.fit = function (animate, g) {
    g = g || this.geo();
    var sw = this.stage.clientWidth, sh = this.stage.clientHeight;
    if (!sw || !sh) return;
    var bb = this.opt.bb != null ? this.opt.bb : .1;
    var top = this.opt.top != null ? this.opt.top : 54;
    var availH = sh * (1 - bb) - top;
    var ext = g.ext + (this.closed || this.opt.static ? 10 : 70);
    var s = Math.min(sw * (this.opt.fill || .9) / 1040, availH / ext, this.opt.max || 1);
    this.scale = s;
    gsap.to(this.el, { scale: s, duration: animate && !REDUCED ? .6 : 0, ease: 'power3.out', overwrite: 'auto' });
  };
  P.dist = function () { return this.stage.clientHeight / Math.max(this.scale, .2) + 260; };
  P.shake = function (upTo) {
    var targets = [this.base.fall];
    for (var i = 0; i < upTo && i < this.items.length; i++) targets.push(this.items[i].lyr.fall);
    if (REDUCED) return;
    gsap.fromTo(targets, { y: 0 }, { y: 7, duration: .07, yoyo: true, repeat: 1, ease: 'power1.out', overwrite: true });
  };
  P.impact = function (lyr, power) {
    plop(power);
    try {
      var r = lyr.img.getBoundingClientRect();
      embers.burst(r.left + r.width / 2, r.bottom - r.height * .2, 8);
    } catch (e) {}
  };
  P.setBun = function (id, o) {
    o = o || {};
    this.bun = PAO[id];
    var old = this.base, self = this;
    this.base = this.mkLayer(this.bun.basePic, 1000, 1);
    gsap.set(this.base.el, { y: 0, scaleY: this.comp() });
    if (old) { old.el.style.zIndex = 0; gsap.to(old.el, { opacity: 0, duration: .25, onComplete: function () { old.el.remove(); } }); }
    if (this.top) {
      var ot = this.top; this.top = this.mkLayer(this.bun.topo, 1000, 1000);
      gsap.set(this.top.el, { y: -this.geo().topBt }); ot.el.remove();
    }
    if (!o.instant && !old) return;
    if (old && !o.instant && !REDUCED) {
      gsap.fromTo(this.base.fall, { y: -80, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'bounce.out' });
      this.impact(this.base, 0);
    }
    this.layout(!o.instant);
  };
  P.intro = function () {
    var self = this, d = this.dist();
    this.layout(false);
    if (REDUCED) return;
    gsap.fromTo(this.base.fall, { y: -d, opacity: 1 }, { y: 0, duration: .9, ease: 'bounce.out', delay: .1, onStart: function () { setTimeout(function () { self.impact(self.base, 0); }, 330); } });
  };
  P.add = function (id, o) {
    o = o || {};
    if (this.closed) this.open(true);
    var d = ING[id], self = this;
    var it = { uid: o.uid || ++uidN, id: id, rot: o.rot != null ? o.rot : rnd(-d.rot, d.rot), jx: o.jx != null ? o.jx : rnd(-d.jx, d.jx) };
    it.lyr = this.mkLayer(d.img, d.w, this.items.length + 3);
    gsap.set(it.lyr.el, { rotation: it.rot, x: it.jx });
    this.items.push(it);
    var prevN = this.items.length - 1;
    var g = this.layout(!o.instant);
    if (!o.instant && !REDUCED) {
      var dist = o.quick ? 160 : this.dist();
      var tl = gsap.timeline();
      tl.fromTo(it.lyr.fall, { y: -dist, rotation: rnd(-16, 16), opacity: 0 }, { y: 0, rotation: 0, duration: o.quick ? .28 : .46, ease: 'power2.in' }, 0)
        .to(it.lyr.fall, { opacity: 1, duration: .05 }, 0)
        .add(function () { self.shake(prevN); self.impact(it.lyr, Math.min(6, prevN)); })
        .to(it.lyr.fall, { scaleY: .82, scaleX: 1.05, duration: .07, ease: 'power1.out' })
        .to(it.lyr.fall, { scaleY: 1, scaleX: 1, duration: .75, ease: 'elastic.out(1.1,.32)' });
    }
    return it;
  };
  P.remove = function (uid, o) {
    var i = this.items.findIndex(function (x) { return x.uid === uid; });
    if (i < 0) return;
    var it = this.items[i], self = this; this.items.splice(i, 1);
    if (o && o.instant || REDUCED) { it.lyr.el.remove(); }
    else {
      it.lyr.el.style.zIndex = 200;
      gsap.to(it.lyr.fall, { y: -120, rotation: rnd(-14, 14), opacity: 0, duration: .34, ease: 'power2.in', onComplete: function () { it.lyr.el.remove(); } });
    }
    plop(-3);
    this.layout(!(o && o.instant));
  };
  P.move = function (uid, dir) {
    var i = this.items.findIndex(function (x) { return x.uid === uid; }), j = i + dir;
    if (i < 0 || j < 0 || j >= this.items.length) return false;
    var t = this.items[i]; this.items[i] = this.items[j]; this.items[j] = t;
    this.layout(true);
    var a = this.items[j].lyr.fall;
    if (!REDUCED) gsap.fromTo(a, { scale: 1.04 }, { scale: 1, duration: .4, ease: 'power2.out' });
    plop(2);
    return true;
  };
  P.close = function () {
    if (this.closed || !this.items.length) return;
    this.closed = true;
    var self = this;
    this.top = this.mkLayer(this.bun.topo, 1000, 1000);
    var g = this.geo();
    gsap.set(this.top.el, { y: -g.topBt });
    this.layout(true);
    if (!REDUCED) {
      gsap.fromTo(this.top.fall, { y: -this.dist(), opacity: 1 }, { y: 0, duration: 1.0, ease: 'bounce.out', onStart: function () { setTimeout(function () { self.shake(self.items.length); self.impact(self.top, 4); }, 320); } });
      gsap.delayedCall(.9, function () { self.shake(self.items.length); });
    }
  };
  P.open = function (instant) {
    if (!this.closed) return;
    this.closed = false;
    var t = this.top; this.top = null;
    if (instant === true || REDUCED) t.el.remove();
    else gsap.to(t.fall, { y: -this.dist() * .5, opacity: 0, duration: .45, ease: 'power2.in', onComplete: function () { t.el.remove(); } });
    this.layout(true);
  };
  P.snapshot = function () {
    return { bun: this.bun.id, closed: this.closed, items: this.items.map(function (i) { return { uid: i.uid, id: i.id, rot: i.rot, jx: i.jx }; }) };
  };
  P.sync = function (snap) {
    var self = this;
    if (snap.bun !== this.bun.id) this.setBun(snap.bun);
    var keep = {}; snap.items.forEach(function (s) { keep[s.uid] = 1; });
    this.items.slice().forEach(function (it) { if (!keep[it.uid]) self.remove(it.uid); });
    var have = {}; this.items.forEach(function (i) { have[i.uid] = i; });
    var next = [];
    snap.items.forEach(function (s) {
      if (have[s.uid]) { next.push(have[s.uid]); return; }
      var d = ING[s.id], it = { uid: s.uid, id: s.id, rot: s.rot, jx: s.jx };
      it.lyr = self.mkLayer(d.img, d.w, 3);
      gsap.set(it.lyr.el, { rotation: s.rot, x: s.jx });
      gsap.fromTo(it.lyr.fall, { y: -150, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'power2.out' });
      next.push(it);
    });
    this.items = next;
    if (snap.closed && !this.closed) this.close();
    else if (!snap.closed && this.closed) this.open();
    else this.layout(true);
  };
  P.clear = function () {
    var self = this;
    this.items.slice().forEach(function (it, i) {
      gsap.to(it.lyr.fall, { y: -160 - i * 20, rotation: rnd(-18, 18), opacity: 0, duration: .4, delay: i * .02, ease: 'power2.in', onComplete: function () { it.lyr.el.remove(); } });
    });
    this.items = [];
    if (this.closed) { this.closed = false; var t = this.top; this.top = null; gsap.to(t.fall, { y: -300, opacity: 0, duration: .4, onComplete: function () { t.el.remove(); } }); }
    this.layout(true);
  };
  P.hit = function (cx, cy) {
    var list = [];
    if (this.closed && this.top) list.push({ top: true, lyr: this.top });
    for (var i = this.items.length - 1; i >= 0; i--) list.push({ uid: this.items[i].uid, lyr: this.items[i].lyr });
    for (var k = 0; k < list.length; k++) {
      var l = list[k].lyr, r = l.img.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom || r.width < 2) continue;
      var m = MASK[l.file];
      if (m) {
        var u = Math.min(m.w - 1, Math.floor((cx - r.left) / r.width * m.w)), v = Math.min(m.h - 1, Math.floor((cy - r.top) / r.height * m.h));
        if (m.a[v * m.w + u] < 60) continue;
      }
      return list[k];
    }
    return null;
  };

  /* ---------- nome criativo, calorias, preco ---------- */
  function nomeLanche(ids) {
    if (!ids.length) return 'Ainda sem nome';
    var c = {}; ids.forEach(function (i) { c[i] = (c[i] || 0) + 1; });
    var patties = (c.carne || 0) + (c.smash || 0), main = null;
    var order = [['molho_verde', 'Verde'], ['jalapeno', 'Fogo'], ['bacon', 'Bacon'], ['ovo', 'Ovo'], ['onion_rings', 'Crocante'], ['frango', 'Frango'], ['cebola_caram', 'Caramelo'], ['barbecue', 'Barbecue'], ['cheddar', 'Cheddar'], ['prato', 'Prato']];
    for (var i = 0; i < order.length; i++) if (c[order[i][0]]) { main = order[i][1]; break; }
    var q = ['', '', 'Duplo', 'Triplo'][Math.min(patties + (c.frango || 0), 3)] || (patties + (c.frango || 0) > 3 ? 'Torre' : '');
    if (ids.length >= 12) return 'A Torre da Casa';
    if (!patties && !c.frango) return main ? 'O ' + main + ' Sem Carne' : 'O Pão da Casa';
    if (!main) return q ? 'O ' + q + ' da Casa' : 'O Simples da Casa';
    if (q && (c.bacon || 0) >= 1 && main === 'Bacon') return 'O Bacon ' + q + ' da Casa';
    return 'O ' + main + (q ? ' ' + q : '') + ' da Casa';
  }
  function tot(snap) {
    var p = PAO[snap.bun], price = p.preco, kcal = p.kcal;
    snap.items.forEach(function (i) { price += ING[i.id].preco; kcal += ING[i.id].kcal; });
    return { price: price, kcal: kcal, n: snap.items.length };
  }

  /* ---------- simulador ---------- */
  var stage = $('#stage'), burgerEl = $('#burger');
  var B = new Burger(burgerEl, stage, { bb: .1, top: 62, fill: .88 });
  var hist = [], busy = false, priceObj = { v: 0 }, kcalObj = { v: 0 };
  var curGroup = D.GRUPOS[0].id;

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg;
    gsap.killTweensOf(t);
    gsap.set(t, { xPercent: -50, x: 0 }); gsap.timeline().fromTo(t, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power3.out' }).to(t, { y: -20, opacity: 0, duration: .4, delay: 2.2, ease: 'power2.in' });
  }
  function bump(el) { if (!REDUCED) gsap.fromTo(el, { scale: 1.14 }, { scale: 1, duration: .5, ease: 'back.out(3)', transformOrigin: 'left center' }); }

  /* cards de pao */
  var paesEl = $('#paes');
  D.PAES.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pao mag'; b.setAttribute('role', 'radio'); b.dataset.id = p.id;
    b.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
    b.innerHTML = '<img src="img/t/' + p.topo + '.webp" alt="" width="86" height="44"><b>' + p.nome + '</b><small>' + brl(p.preco).replace(',00', '') + '</small>';
    b.addEventListener('click', function () { if (busy) return; pushHist(); B.setBun(p.id); paintPaes(); ui(); plop(1); });
    paesEl.appendChild(b);
  });
  function paintPaes() { $$('.pao').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.id === B.bun.id)); }); }

  /* tabs e grade */
  var tabsEl = $('#tabs'), gridEl = $('#ing-grid');
  D.GRUPOS.forEach(function (g, i) {
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'tab'; t.id = 'tab-' + g.id; t.textContent = g.nome; t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); t.dataset.g = g.id;
    t.addEventListener('click', function () { curGroup = g.id; paintTabs(); renderGrid(true); });
    tabsEl.appendChild(t);
  });
  function paintTabs() { $$('.tab').forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.g === curGroup)); }); }
  function renderGrid(animate) {
    gridEl.innerHTML = '';
    D.INGREDIENTES.filter(function (i) { return i.grupo === curGroup; }).forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ing mag' + (d.grupo === 'molhos' ? ' molho' : ''); b.dataset.id = d.id;
      b.setAttribute('aria-label', 'Adicionar ' + d.nome + ', mais ' + brl(d.preco));
      b.innerHTML = '<img src="img/t/' + d.img + '.webp" alt="" loading="eager"><b>' + (d.curto || d.nome) + '</b><small>+ ' + brl(d.preco).replace(',00', '') + '</small><span class="qty"></span>';
      b.addEventListener('click', function () { addIng(d.id, b); });
      gridEl.appendChild(b);
    });
    paintQty();
    if (animate && !REDUCED) gsap.from($$('.ing', gridEl), { y: 18, opacity: 0, duration: .45, stagger: .04, ease: 'power3.out', clearProps: 'all' });
    magnets();
  }
  function paintQty() {
    var c = {}; B.items.forEach(function (i) { c[i.id] = (c[i.id] || 0) + 1; });
    $$('.ing').forEach(function (b) {
      var q = $('.qty', b), n = c[b.dataset.id] || 0, was = +q.dataset.n || 0;
      q.dataset.n = n; q.textContent = n > 1 ? '×' + n : '✓'; b.classList.toggle('on', n > 0);
      if (n !== was) gsap.to(q, { scale: n ? 1 : 0, duration: .35, ease: n ? 'back.out(3)' : 'power2.in' });
    });
  }

  function pushHist() { hist.push(B.snapshot()); if (hist.length > 60) hist.shift(); }
  function addIng(id, card) {
    if (busy) return;
    pushHist(); B.add(id);
    if (card && !REDUCED) {
      gsap.fromTo(card, { scale: .9 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
      gsap.fromTo($('img', card), { rotate: -8, y: -8 }, { rotate: 0, y: 0, duration: .55, ease: 'elastic.out(1,.4)' });
    }
    ui();
  }

  /* ui */
  var lastName = '';
  function ui(opts) {
    var snap = B.snapshot(), t = tot(snap), n = t.n;
    gsap.to(priceObj, { v: t.price, duration: .7, ease: 'power3.out', onUpdate: function () { $('#r-price').textContent = brl(priceObj.v); } });
    gsap.to(kcalObj, { v: t.kcal, duration: .7, ease: 'power3.out', onUpdate: function () { $('#r-kcal').textContent = Math.round(kcalObj.v).toLocaleString('pt-BR'); } });
    $('#r-layers').textContent = n; $('#tag-n').textContent = n; $('#pilha-n').textContent = n;
    bump($('#tag-n')); bump($('#r-price'));
    var nm = nomeLanche(snap.items.map(function (i) { return i.id; }));
    if (nm !== lastName) {
      lastName = nm; var el = $('#r-name');
      if (REDUCED) el.textContent = nm;
      else gsap.timeline().to(el, { y: -10, opacity: 0, duration: .15 }).add(function () { el.textContent = nm; }).fromTo(el, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'power3.out' });
    }
    $('#b-undo').disabled = !hist.length;
    $('#b-clear').disabled = !n;
    var cb = $('#b-close'); cb.disabled = !n; cb.textContent = B.closed ? 'Abrir o lanche' : 'Fechar o lanche';
    stage.classList.toggle('has-items', n > 0);
    $('#hint').textContent = B.closed ? 'Lanche fechado. Peça ou abra para mexer.' : (n ? 'Toque numa camada para tirar. Reordene pela lista.' : 'Escolha o pão e toque para empilhar');
    paintQty(); renderPilha(snap);
  }
  var ARR_UP = '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M6 15l6-6 6 6"/></svg>';
  var ARR_DN = '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/></svg>';
  var ARR_X = '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>';
  function renderPilha(snap) {
    var ol = $('#pilha-list'); ol.innerHTML = '';
    $('#pilha-empty').style.display = snap.items.length ? 'none' : 'block';
    for (var k = snap.items.length - 1; k >= 0; k--) (function (i) {
      var s = snap.items[i], d = ING[s.id], li = document.createElement('li');
      li.innerHTML = '<span class="i">' + (i + 1) + '</span><span class="nm">' + d.nome + '</span>' +
        '<button type="button" aria-label="Subir ' + d.nome + '"' + (i === snap.items.length - 1 ? ' disabled' : '') + '>' + ARR_UP + '</button>' +
        '<button type="button" aria-label="Descer ' + d.nome + '"' + (i === 0 ? ' disabled' : '') + '>' + ARR_DN + '</button>' +
        '<button type="button" aria-label="Remover ' + d.nome + '">' + ARR_X + '</button>';
      var bs = li.querySelectorAll('button');
      bs[0].onclick = function () { if (busy) return; pushHist(); B.move(s.uid, 1); ui(); };
      bs[1].onclick = function () { if (busy) return; pushHist(); B.move(s.uid, -1); ui(); };
      bs[2].onclick = function () { if (busy) return; pushHist(); B.remove(s.uid); ui(); };
      li.addEventListener('mouseenter', function () { var it = B.items.find(function (x) { return x.uid === s.uid; }); if (it) it.lyr.el.classList.add('hl'); });
      li.addEventListener('mouseleave', function () { $$('.lyr.hl', burgerEl).forEach(function (e) { e.classList.remove('hl'); }); });
      ol.appendChild(li);
    })(k);
  }

  /* toque nas camadas do lanche */
  var hlEl = null;
  burgerEl.addEventListener('pointermove', function (e) {
    var h = B.hit(e.clientX, e.clientY), el = h ? h.lyr.el : null;
    if (el !== hlEl) { if (hlEl) hlEl.classList.remove('hl'); if (el && !h.top) el.classList.add('hl'); hlEl = el; }
    burgerEl.style.cursor = h ? 'pointer' : 'default';
  });
  burgerEl.addEventListener('pointerleave', function () { if (hlEl) hlEl.classList.remove('hl'); hlEl = null; });
  stage.addEventListener('click', function (e) {
    if (busy) return;
    var h = B.hit(e.clientX, e.clientY);
    if (!h) return;
    pushHist();
    if (h.top) B.open(); else B.remove(h.uid);
    ui();
  });

  /* botoes */
  $('#b-undo').addEventListener('click', function () { if (busy || !hist.length) return; B.sync(hist.pop()); paintPaes(); ui(); });
  $('#b-clear').addEventListener('click', function () { if (busy) return; pushHist(); B.clear(); ui(); });
  $('#b-close').addEventListener('click', function () { if (busy) return; pushHist(); if (B.closed) B.open(); else B.close(); ui(); });

  function textoLanche() {
    var snap = B.snapshot(), t = tot(snap), nm = nomeLanche(snap.items.map(function (i) { return i.id; }));
    var lista = snap.items.map(function (i) { return ING[i.id].nome; }).join(', ');
    return 'Montei "' + nm + '" na Chama Burger: pão ' + PAO[snap.bun].nome.toLowerCase() + (lista ? ' com ' + lista.toLowerCase() : '') + '. ' + t.n + ' camadas, ' + t.kcal + ' kcal, ' + brl(t.price) + '. Monte o seu: ' + location.href.split('#')[0];
  }
  $('#b-share').addEventListener('click', function () {
    if (!B.items.length) { toast('Empilhe algo antes de compartilhar'); return; }
    var txt = textoLanche();
    var done = function () { toast('Texto copiado. É só colar na conversa'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Não consegui copiar neste navegador'); } ta.remove();
    }
  });

  var modal = $('#modal');
  function openModal() {
    var snap = B.snapshot(), t = tot(snap);
    $('#m-name').textContent = nomeLanche(snap.items.map(function (i) { return i.id; }));
    var html = '<li>Pão ' + PAO[snap.bun].nome + '<b>' + brl(PAO[snap.bun].preco) + '</b></li>';
    snap.items.forEach(function (i) { html += '<li>' + ING[i.id].nome + '<b>+ ' + brl(ING[i.id].preco) + '</b></li>'; });
    $('#m-list').innerHTML = html; $('#m-total').textContent = brl(t.price);
    if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
  }
  $('#b-order').addEventListener('click', function () {
    if (busy) return;
    if (!B.items.length) { toast('Empilhe pelo menos uma camada'); return; }
    if (!B.closed) { pushHist(); B.close(); ui(); setTimeout(openModal, REDUCED ? 0 : 1250); } else openModal();
  });
  modal.addEventListener('close', function () {
    if (modal.returnValue === 'ok') toast('Pedido simulado #' + (1000 + Math.floor(Math.random() * 9000)) + ' enviado para a chapa');
    modal.returnValue = '';
  });

  /* prontos */
  function buildPronto(p) {
    if (busy) return;
    busy = true;
    var sim = $('#monte'), r = sim.getBoundingClientRect();
    if (r.top < -80 || r.top > 80) window.scrollTo({ top: sim.offsetTop, behavior: REDUCED ? 'auto' : 'smooth' });
    pushHist();
    if (B.items.length || B.closed) B.clear();
    var start = (B.items.length || B.closed ? .5 : .1) + (Math.abs(r.top) > 200 ? .6 : 0);
    B.setBun(p.pao); paintPaes(); ui();
    var t = start * 1000;
    p.camadas.forEach(function (id) { setTimeout(function () { B.add(id); ui(); }, t); t += REDUCED ? 60 : 330; });
    setTimeout(function () { B.close(); ui(); busy = false; toast(p.nome + ' montado'); }, t + (REDUCED ? 0 : 400));
  }
  var chips = $('#chips');
  D.PRONTOS.forEach(function (p) {
    var c = document.createElement('button'); c.type = 'button'; c.className = 'chip mag' + (p.id === 'verde' ? ' green' : ''); c.textContent = p.nome;
    c.addEventListener('click', function () { buildPronto(p); }); chips.appendChild(c);
  });

  /* cards do cardapio com mini lanches */
  var minis = [];
  var cardsEl = $('#cards');
  D.PRONTOS.forEach(function (p) {
    var snap = { bun: p.pao, items: p.camadas.map(function (id) { return { id: id }; }) }, t = tot(snap);
    var c = document.createElement('article'); c.className = 'card rv' + (p.id === 'verde' ? ' verde' : '');
    c.innerHTML = '<div class="mini"><div class="burger"></div></div><div class="info"><h3>' + p.nome + '</h3><p>' + p.frase + '</p><div class="foot-c"><span class="pr">' + brl(t.price) + '</span><button type="button" class="btn ghost mag">Montar este</button></div></div>';
    cardsEl.appendChild(c);
    $('button', c).addEventListener('click', function () { buildPronto(p); });
    minis.push({ p: p, el: $('.burger', c), stage: $('.mini', c) });
  });
  function buildMinis() {
    minis.forEach(function (m) {
      var b = new Burger(m.el, m.stage, { static: true, bb: .12, top: 18, fill: .8, max: .42 });
      b.setBun(m.p.pao, { instant: true });
      m.p.camadas.forEach(function (id) { b.add(id, { instant: true }); });
      b.closed = true; b.top = b.mkLayer(b.bun.topo, 1000, 1000);
      b.layout(false); m.b = b;
    });
  }

  /* ---------- cursor, magnetismo, reveals ---------- */
  function cursor() {
    if (!FINE) return;
    var cur = $('#cursor'); document.documentElement.classList.add('has-cursor');
    var qx = gsap.quickTo(cur, 'x', { duration: .18, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .18, ease: 'power3' });
    addEventListener('pointermove', function (e) { cur.classList.add('on'); qx(e.clientX); qy(e.clientY); });
    document.addEventListener('pointerover', function (e) { cur.classList.toggle('hot', !!e.target.closest('a,button,summary,.burger.has,.stage.has-items .burger')); });
    addEventListener('pointerdown', function () { cur.classList.add('down'); }); addEventListener('pointerup', function () { cur.classList.remove('down'); });
  }
  function magnets() {
    if (!FINE || REDUCED) return;
    $$('.mag').forEach(function (el) {
      if (el._mag) return; el._mag = 1;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: dx * .18, y: dy * .24, duration: .35, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', function () { gsap.to(el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.4)', overwrite: 'auto' }); });
    });
  }
  function reveals() {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var sibs = $$('.rv', e.target.parentNode), idx = Math.max(0, sibs.indexOf(e.target));
        gsap.to(e.target, { opacity: 1, y: 0, duration: .9, delay: idx * .09, ease: 'power3.out' });
      });
    }, { threshold: .15 });
    $$('.rv').forEach(function (el) { io.observe(el); });
  }

  addEventListener('scroll', function () { $('#top').classList.toggle('solid', scrollY > 30); }, { passive: true });
  var rt; addEventListener('resize', function () {
    clearTimeout(rt); rt = setTimeout(function () { B.fit(false); minis.forEach(function (m) { if (m.b) m.b.layout(false); }); }, 120);
  });
  $('#cta-go').addEventListener('click', function () { });

  /* ---------- boot ---------- */
  renderGrid(false); ui(); cursor(); magnets();
  var t0 = performance.now();
  var fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
  Promise.all([preload(), fontsReady]).then(function () {
    var wait = Math.max(0, 1100 - (performance.now() - t0));
    gsap.to('.loader-bar i', { scaleX: 1, duration: Math.max(.3, wait / 1000), ease: 'power2.inOut' });
    setTimeout(function () {
      buildMinis(); reveals();
      B.intro();
      gsap.to('#loader', { yPercent: -100, duration: .8, ease: 'power4.inOut', onComplete: function () { $('#loader').remove(); } });
      if (!REDUCED) {
        gsap.from('.sim-head h1', { y: 60, opacity: 0, duration: 1, ease: 'power4.out', delay: .35 });
        gsap.from('.sim-head .eyebrow, .paes .pao', { y: 24, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', delay: .5, clearProps: 'all' });
        gsap.from('.sim-right > *', { x: 40, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', delay: .55, clearProps: 'all' });
      }
      B.fit(false);
    }, wait);
  });
  window.__chama = { B: B, buildPronto: buildPronto, D: D };
})();
