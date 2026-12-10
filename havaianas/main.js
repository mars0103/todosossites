/* Havaianas (conceito de fã): loja + Hava Studio, personalização com pins e charms. 2D, GSAP. */
(function () {
  'use strict';
  var gsap = window.gsap, ST = window.ScrollTrigger; if (ST) gsap.registerPlugin(ST);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var REDUZIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var brl = function (v) { return 'R$ ' + v.toFixed(2).replace('.', ','); };
  var TINTS = ['#ffe3d6', '#dff0ff', '#fff0b8', '#dff6ec', '#f7e0f2', '#ffe9c9'];
  var SIZES = ['33/34', '35/36', '37/38', '39/40', '41/42', '43/44'];
  var MAXPINS = 8;

  var S = { chin: [], pins: [], base: null, placed: [], uid: 0, sel: null, size: null, tab: 'pins', cart: [], linha: 'Todos' };
  var toastTm; function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 2200); }

  /* ---------- nomes legíveis ---------- */
  function limpa(s) { return (s || '').replace(/�/g, '').trim(); }
  function nomePin(p) {
    var t = limpa(p.nome), c = limpa(p.cor).toLowerCase();
    if (p.tipo === 'Pins') {
      var x = t.replace(/^(top )?pin (top )?havaianas (cool )?/i, '').replace(/^pin top havaianas /i, '');
      if (!x || /^cool$/i.test(x)) return 'pin cool ' + c;
      return 'pin ' + x.toLowerCase();
    }
    var y = t.replace(/^chaveiro (chinelo )?havaianas( ii)?( )?/i, '').replace(/ charm$/i, '').trim();
    if (/chinelo/i.test(t) && !y) return 'chaveiro chinelo ' + c;
    if (/charm/i.test(t)) return 'charm ' + y.toLowerCase();
    return y ? 'chaveiro ' + y.toLowerCase() : 'chaveiro ' + c;
  }
  var imgCache = {};
  function loadImg(src) { return imgCache[src] || (imgCache[src] = new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(i); }; i.src = src; })); }
  function avgColor(img) {
    var c = document.createElement('canvas'), w = 40, h = Math.max(8, Math.round(40 * img.naturalHeight / img.naturalWidth)); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, r = 0, g = 0, b = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 240) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    n = n || 1; return 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')';
  }

  /* ---------- carga ---------- */
  Promise.all([fetch('img/chinelos.json').then(function (r) { return r.json(); }), fetch('img/pins.json').then(function (r) { return r.json(); })]).then(function (r) {
    S.chin = r[0]; S.pins = r[1].map(function (p) { p.label = p.label || nomePin(p); p.cat = p.cat || (p.tipo === 'Pins' ? 'pins' : 'charms'); if (/vini/i.test(p.nome)) p.cat = 'metal'; return p; });
    S.pins = S.pins.filter(function (p) { return p.novo || p.cat === 'pins' || p.cat === 'metal' || /charm|chinelo/i.test(p.nome); });
    return Promise.all(S.chin.map(function (c) { return loadImg(c.img).then(function (im) { c.rgb = avgColor(im); }); }).concat(S.pins.map(function (p) { return loadImg(p.img); })));
  }).then(function () { return window.Stage3D ? 0 : new Promise(function (r) { addEventListener('stage3d', r, { once: true }); }); }).then(function () { S3 = window.Stage3D; wire3d(); iniciar(); });

  function iniciar() {
    $('#nPins').textContent = S.pins.length; $('#maxPins').textContent = MAXPINS;
    var topo = S.chin.filter(function (c) { return c.linha === 'Top'; });
    S.base = topo.filter(function (c) { return /preto/i.test(c.cor); })[0] || S.chin[0];
    montaHero(); montaMarquee(); montaLoja(); montaStudio(); montaPinsGaleria(); montaCart();
    splash(); animacoes();
  }

  /* ---------- hero ---------- */
  function montaHero() {
    var v = $('#heroVis'), pick = function (re) { return S.chin.filter(function (c) { return re.test(c.cor) && c.linha === 'Top'; })[0] || S.chin[0]; };
    var bases = [pick(/branco/i), pick(/amarelo/i), pick(/preto/i)];
    var specs = [{ x: 14, y: 14, w: 46, r: -16 }, { x: 40, y: 38, w: 46, r: 12 }, { x: 8, y: 52, w: 40, r: -4 }];
    bases.forEach(function (b, i) { var s = specs[i], im = document.createElement('img'); im.src = b.img; im.alt = ''; im.className = 'hv-base'; im.style.cssText = 'left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;transform:rotate(' + s.r + 'deg)'; im.dataset.d = 18 + i * 10; v.appendChild(im); });
    var ps = S.pins.filter(function (p) { return p.cat === 'pins'; }).slice(0, 8), pos = [[6, 6], [56, 4], [76, 30], [66, 66], [30, 78], [4, 36], [86, 56], [44, 20]];
    ps.forEach(function (p, i) { var im = document.createElement('img'); im.src = p.img; im.alt = ''; im.className = 'hv-pin'; var s = 11 + (i % 3) * 3; im.style.cssText = 'left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;width:' + s + '%'; im.dataset.d = -24 - i * 6; v.appendChild(im); });
  }
  function montaMarquee() {
    var h = ''; for (var k = 0; k < 2; k++) S.pins.forEach(function (p) { h += '<img src="' + p.img + '" alt="">'; });
    $('#marq').innerHTML = h;
  }

  /* ---------- loja ---------- */
  function montaLoja() {
    var f = $('#filters'), ls = ['Todos', 'Top', 'Slim', 'Brasil', 'Estampadas'];
    ls.forEach(function (l) { var b = document.createElement('button'); b.type = 'button'; b.textContent = l.toLowerCase(); b.dataset.l = l; if (l === 'Todos') b.classList.add('on'); b.addEventListener('click', function () { S.linha = l; $$('button', f).forEach(function (x) { x.classList.toggle('on', x === b); }); render(); }); f.appendChild(b); });
    function render() {
      var w = $('#cards'); w.innerHTML = '';
      S.chin.filter(function (c) { return S.linha === 'Todos' || c.linha === S.linha; }).forEach(function (c, i) {
        var a = document.createElement('article'); a.className = 'card'; a.style.setProperty('--tint', TINTS[i % TINTS.length]);
        a.innerHTML = '<div class="ph"><span class="tag">' + c.linha.toLowerCase() + '</span><img src="' + c.img + '" alt="Chinelo Havaianas ' + c.linha + ' ' + limpa(c.cor) + '" loading="lazy" draggable="false"></div><div class="info"><h3>havaianas ' + c.linha.toLowerCase() + '</h3><span class="cor">' + limpa(c.cor).toLowerCase() + '</span><div class="row"><span class="pr">' + brl(c.preco) + '</span><span class="go">personalizar</span></div></div>';
        a.addEventListener('click', function () { escolheBase(c, true); });
        w.appendChild(a);
      });
      if (window.gsap && !REDUZIDO) gsap.from('#cards .card', { y: 50, autoAlpha: 0, duration: .6, stagger: .03, ease: 'power3.out' });
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 80);
    }
    render();
  }

  /* ---------- studio ---------- */
  var stage = $('#stage'), layer = $('#pinsLayer'), baseImg = $('#baseImg'), S3;
  function wire3d() {
    S3.onPick = function (it) { seleciona(it); };
    S3.onMove = function (it, fora) { stage.classList.toggle('out', !!fora); };
    var pf = $('#pfloat'); pf.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) acao(b.dataset.a); }); pf.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    S3.onFrame = function () { var p = S.sel && S3.project(S.sel); if (!p) { pf.hidden = true; return; } pf.hidden = false; pf.style.left = clamp(p.x, 70, stage.clientWidth - 70) + 'px'; pf.style.top = clamp(p.y, 56, stage.clientHeight) + 'px'; };
    S3.onDrop = function (it, fora) { stage.classList.remove('out'); if (fora) tira(it); };
  }
  function escolheBase(c, scroll) {
    S.base = c; var tint = TINTS[S.chin.indexOf(c) % TINTS.length];
    stage.style.setProperty('--bg', tint);
    loadImg(c.img).then(function (im) { if (S.base === c) S3.setBase(c, im); });
    $('#stageTag').textContent = 'havaianas ' + c.linha.toLowerCase() + ' · ' + limpa(c.cor).toLowerCase();
    $('#pName').textContent = 'havaianas ' + c.linha.toLowerCase() + ' ' + limpa(c.cor).toLowerCase();
    $$('.lines button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === c.linha); });
    montaSwatches(c.linha); $$('.sw').forEach(function (s) { s.classList.toggle('on', +s.dataset.id === c.id); });
    resumo();
    if (scroll) { document.getElementById('studio').scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth' }); toast('base escolhida: ' + limpa(c.cor).toLowerCase()); }
  }
  function montaSwatches(linha) {
    var w = $('#swatches'); w.innerHTML = '';
    S.chin.filter(function (c) { return c.linha === linha; }).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.dataset.id = c.id; if (c.linha === 'Estampadas') { b.style.background = 'url(' + c.img + ') 50% 22% / 330% auto'; } else b.style.background = c.rgb; b.title = limpa(c.cor); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', limpa(c.cor));
      b.addEventListener('click', function () { escolheBase(c, false); }); w.appendChild(b);
    });
  }
  function montaStudio() {
    // linhas
    var ln = $('#lines'); ['Top', 'Slim', 'Brasil', 'Estampadas'].forEach(function (l) { var b = document.createElement('button'); b.type = 'button'; b.textContent = l.toLowerCase(); b.dataset.l = l; b.addEventListener('click', function () { var c = S.chin.filter(function (x) { return x.linha === l; })[0]; if (c) escolheBase(c, false); }); ln.appendChild(b); });
    // tamanhos
    var sz = $('#sizes'); SIZES.forEach(function (s) { var b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', function () { S.size = s; $$('button', sz).forEach(function (x) { x.classList.toggle('on', x === b); }); }); sz.appendChild(b); });
    // abas
    var tb = $('#trayTabs'); [['pins', 'pins'], ['metal', 'metálicos'], ['charms', 'charms']].forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t[1]; b.dataset.t = t[0]; if (t[0] === S.tab) b.classList.add('on'); b.addEventListener('click', function () { S.tab = t[0]; $$('button', tb).forEach(function (x) { x.classList.toggle('on', x === b); }); montaTray(); }); tb.appendChild(b); });
    montaTray(); escolheBase(S.base, false);
    $('#toolbar').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) acao(b.dataset.a); });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel && !/input|textarea/i.test((e.target.tagName || ''))) { e.preventDefault(); acao('del'); } });
    $('#addBtn').addEventListener('click', adicionar);
    atualizaToolbar();
  }
  function usados(id) { return S.placed.filter(function (p) { return p.data.id === id; }).length; }
  function montaTray() {
    var g = $('#trayGrid'); g.innerHTML = '';
    S.pins.filter(function (p) { return p.cat === S.tab; }).forEach(function (p) {
      var s = document.createElement('div'); s.className = 'slot'; s.dataset.id = p.id; s.setAttribute('role', 'button'); s.tabIndex = 0; s.setAttribute('aria-label', 'Adicionar ' + p.label);
      s.innerHTML = '<img src="' + p.img + '" alt="" draggable="false"><span class="pr">' + brl(p.preco) + '</span><span class="q">0</span>';
      arrasta(s, p);
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); coloca(p, null); } });
      g.appendChild(s);
    });
    atualizaTray();
  }
  function atualizaTray() { $$('#trayGrid .slot').forEach(function (s) { var n = usados(+s.dataset.id), q = $('.q', s); q.textContent = n; gsap.to(q, { scale: n ? 1 : 0, duration: .3, ease: 'back.out(3)' }); s.classList.toggle('used', false); }); }

  /* arrastar da caixinha */
  var ghost = $('#ghost');
  function arrasta(slot, p) {
    slot.addEventListener('pointerdown', function (e) {
      if (e.button) return; var x0 = e.clientX, y0 = e.clientY, moved = false, touch = e.pointerType === 'touch';
      function move(ev) {
        if (touch) return;
        if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { moved = true; ghost.hidden = false; $('img', ghost).src = p.img; ghost.style.width = tamPx(p) + 'px'; }
        if (moved) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; var r = stage.getBoundingClientRect(); stage.classList.toggle('over', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); }
      }
      function up(ev) {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); ghost.hidden = true; stage.classList.remove('over');
        if (!moved) { coloca(p, null); return; }
        var r = stage.getBoundingClientRect();
        if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) coloca(p, S3.toStage(ev.clientX, ev.clientY));
      }
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  function fator(p) { var a = p.w / p.ht; return a >= 1 ? 1 : Math.max(.34, a * 1.05); }   // largura relativa conforme o formato do pin
  function larguraPct(it) { return 8.5 * fator(it.data); }
  function tamPx(p) { var r = stage.getBoundingClientRect(); return r.width * .085 * fator(p); }
  var SPOTS = [[.36, .30], [.64, .30], [.40, .40], [.60, .40], [.34, .20], [.66, .20], [.45, .50], [.55, .50]];
  function livre() {
    var sp = S3.spots();
    for (var i = 0; i < sp.length; i++) { var s = sp[i]; if (!S.placed.some(function (p) { return Math.hypot(p.x - s.x, p.y - s.y) < .05; })) return s; }
    return sp[Math.floor(Math.random() * sp.length)];
  }
  function coloca(p, at, silent) {
    if (S.placed.length >= MAXPINS) { toast('máximo de ' + MAXPINS + ' pins. tire um para colocar outro.'); return null; }
    at = at || livre(); at = S3.snap(at.x, at.y); var it = { uid: ++S.uid, data: p, x: at.x, y: at.y, r: rnd(-18, 18), s: 1 };
    it.wf = larguraPct(it) / 100; S.placed.push(it);
    loadImg(p.img).then(function (im) { if (S.placed.indexOf(it) >= 0) S3.addPin(it, im); });
    if (!silent) { seleciona(it); atualizaTray(); resumo(); }
    return it;
  }
  function posiciona(it) { it.wf = larguraPct(it) / 100; S3.updatePin(it); }
  function seleciona(it) { S.sel = it; S3.select(it); atualizaToolbar(); }
  function atualizaToolbar() { $$('#toolbar button').forEach(function (b) { var a = b.dataset.a; if (a === 'rand' || a === 'clear') { b.disabled = a === 'clear' && !S.placed.length; return; } b.disabled = !S.sel; }); }
  function tira(it) {
    S.placed = S.placed.filter(function (p) { return p !== it; }); if (S.sel === it) S.sel = null;
    S3.removePin(it);
    atualizaToolbar(); atualizaTray(); resumo();
  }
  function acao(a) {
    var it = S.sel;
    if (a === 'clear') { S.placed.slice().forEach(tira); return; }
    if (a === 'rand') { S3.clear(); S.placed = []; S.sel = null; S3.select(null); var pool = S.pins.slice().sort(function () { return Math.random() - .5; }).slice(0, 5 + Math.floor(Math.random() * 3)); pool.forEach(function (p, i) { setTimeout(function () { coloca(p, null, true); atualizaTray(); resumo(); }, i * 110); }); seleciona(null); return; }
    if (!it) return;
    if (a === 'del') tira(it);
    else { if (a === 'rot-l') it.r -= 18; if (a === 'rot-r') it.r += 18; posiciona(it); }
  }

  /* resumo e sacola */
  function total() { return (S.base ? S.base.preco : 0) + S.placed.reduce(function (t, p) { return t + p.data.preco; }, 0); }
  function resumo() {
    var ul = $('#sumList'); ul.innerHTML = '';
    if (S.base) ul.innerHTML = '<li><span>chinelo ' + S.base.linha.toLowerCase() + ' ' + limpa(S.base.cor).toLowerCase() + '</span><span>' + brl(S.base.preco) + '</span></li>';
    var cont = {}; S.placed.forEach(function (p) { cont[p.data.id] = cont[p.data.id] || { d: p.data, n: 0 }; cont[p.data.id].n++; });
    Object.keys(cont).forEach(function (k) { var c = cont[k]; ul.innerHTML += '<li><span>' + (c.n > 1 ? c.n + 'x ' : '') + c.d.label + '</span><span>' + brl(c.d.preco * c.n) + '</span></li>'; });
    if (!S.placed.length) ul.innerHTML += '<li class="empty"><span>nenhum pin ainda</span><span></span></li>';
    var t = total(), el = $('#sumTotal'); el.textContent = brl(t); if (!REDUZIDO) gsap.fromTo(el, { scale: 1.15 }, { scale: 1, duration: .4, ease: 'back.out(3)' });
  }
  function montaCart() { $('#cartBtn').addEventListener('click', abreCart); $('#drClose').addEventListener('click', fechaCart); $('#veil').addEventListener('click', fechaCart); $('#checkBtn').addEventListener('click', function () { if (!S.cart.length) { toast('a sacola está vazia'); return; } toast('conceito: nenhuma compra real foi feita 😎'); }); renderCart(); }
  function abreCart() { var d = $('#drawer'), v = $('#veil'); v.hidden = false; void v.offsetWidth; v.classList.add('on'); d.classList.add('on'); d.setAttribute('aria-hidden', 'false'); }
  function fechaCart() { var d = $('#drawer'), v = $('#veil'); v.classList.remove('on'); d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); setTimeout(function () { v.hidden = true; }, 300); }
  function renderCart() {
    var ul = $('#drList'); ul.innerHTML = '';
    if (!S.cart.length) ul.innerHTML = '<li class="empty">sua sacola está vazia.<br>monte um chinelo no hava studio.</li>';
    S.cart.forEach(function (it, i) { var li = document.createElement('li'); li.className = 'di'; li.innerHTML = '<img src="' + it.thumb + '" alt=""><div><h4>' + it.nome + '</h4><p>tam. ' + it.size + '<br>' + (it.pins.length ? it.pins.join(', ') : 'sem pins') + '</p><button type="button">remover</button></div><span class="pr">' + brl(it.total) + '</span>'; $('button', li).addEventListener('click', function () { S.cart.splice(i, 1); renderCart(); }); ul.appendChild(li); });
    var t = S.cart.reduce(function (a, b) { return a + b.total; }, 0); $('#drTotal').textContent = brl(t); var n = $('#cartN'); n.textContent = S.cart.length; gsap.fromTo('#cartBtn', { scale: 1.25 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
  }
  function miniatura() {
    return new Promise(function (res) {
      var im = new Image(); im.onload = function () {
        var W = 360, H = Math.round(360 * 1.06), c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H); res(c.toDataURL('image/jpeg', .85));
      }; im.src = S3.snapshot();
    });
  }
  function adicionar() {
    if (!S.size) { toast('escolha o tamanho antes'); gsap.fromTo('#sizes', { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return; }
    miniatura().then(function (thumb) {
      S.cart.push({ nome: 'havaianas ' + S.base.linha.toLowerCase() + ' ' + limpa(S.base.cor).toLowerCase(), size: S.size, pins: S.placed.map(function (p) { return p.data.label; }), total: total(), thumb: thumb });
      renderCart(); toast('adicionado à sacola ✓'); abreCart();
    });
  }

  /* ---------- galeria de pins ---------- */
  function montaPinsGaleria() {
    var w = $('#pinRail');
    S.pins.forEach(function (p) { var d = document.createElement('div'); d.className = 'pn'; d.innerHTML = '<span class="k">' + (p.cat === 'pins' ? 'pin' : 'charm') + '</span><img src="' + p.img + '" alt="' + p.label + '" loading="lazy" draggable="false"><span class="t"><b>' + p.label + '</b>' + brl(p.preco) + '</span>'; d.addEventListener('click', function () { document.getElementById('studio').scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth' }); setTimeout(function () { coloca(p, null); }, REDUZIDO ? 0 : 700); }); w.appendChild(d); });
  }

  /* ---------- splash e animações ---------- */
  function splash() {
    var sp = $('#splash'), f = $('#spFill'), o = { v: 0 };
    gsap.to(o, { v: 100, duration: REDUZIDO ? .3 : 1.8, delay: .5, ease: 'power2.inOut', onUpdate: function () { f.style.width = o.v + '%'; }, onComplete: sai });
    function sai() { sp.classList.add('sai'); setTimeout(function () { sp.remove(); heroIn(); }, 850); }
    sp.addEventListener('click', sai);
  }
  function heroIn() {
    if (REDUZIDO) return;
    gsap.from('.hero h1 .l>span', { yPercent: 115, duration: 1.1, stagger: .12, ease: 'power4.out' });
    gsap.from('.hero .kick,.hero .lead,.hero-btns,.hero-badges', { y: 30, autoAlpha: 0, duration: .9, stagger: .1, ease: 'power3.out', delay: .3 });
    gsap.from('.hv-base', { y: 120, rotate: '+=25', autoAlpha: 0, duration: 1.3, stagger: .15, ease: 'back.out(1.4)' });
    gsap.from('.hv-pin', { scale: 0, rotate: '+=90', duration: 1, stagger: .08, ease: 'back.out(2)', delay: .5 });
  }
  function animacoes() {
    var v = $('#heroVis'), items = $$('.hv-base,.hv-pin', v);
    items.forEach(function (el, i) { gsap.to(el, { y: (i % 2 ? -1 : 1) * rnd(10, 22), rotate: '+=' + (i % 2 ? 4 : -4), duration: rnd(3, 5), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 1.5) }); });
    if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', function (e) { var x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; items.forEach(function (el) { var d = +el.dataset.d || 10; gsap.to(el, { x: x * d, y: '+=' + 0, duration: 1, ease: 'power3.out', overwrite: false }); }); }, { passive: true });
    if (!ST) return;
    gsap.to('.big-logo', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    $$('.sec-head,.steps li,.pn,.p-box,.tray').forEach(function (el) { gsap.from(el, { y: 50, autoAlpha: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }); });
    $$('a[data-go]').forEach(function (a) { a.addEventListener('click', function (e) { var t = $(a.getAttribute('href')); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth' }); } }); });
  }
  window.__hv = { S: S, coloca: coloca, escolheBase: escolheBase, acao: acao };
})();
