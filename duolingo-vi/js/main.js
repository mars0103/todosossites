/* Orquestração: escalas, abertura de 3 s, capa com parallax, painéis (missões, loja, pausa), teclado. */
(function (G) {
  'use strict';
  const { $, $$ } = G;
  const q = new URLSearchParams(location.search);
  const body = document.body;

  /* escala da interface (desktop): 1rem = 16px em 1440x900 */
  function fit() { document.documentElement.style.fontSize = (16 * Math.min(innerWidth / 1440, innerHeight / 900)) + 'px'; }
  fit(); addEventListener('resize', fit);

  /* ---------- cenas ---------- */
  let scene = 'splash';
  const curtain = $('#curtain');
  G.goTo = function (name, instant) {
    const apply = () => {
      scene = name; body.dataset.scene = name;
      $$('.scene').forEach(s => s.classList.toggle('on', s.id === name));
      if (name === 'world') { G.map.start(); } else G.map.stop();
      if (name === 'cover' || name === 'splash') coverStart(); else coverStop();
      curtain.classList.remove('on');
    };
    if (instant || G.reduced) return apply();
    curtain.classList.add('on'); setTimeout(apply, 380);
  };

  /* ---------- painéis ---------- */
  const panels = ['missions', 'shop', 'pause', 'credits', 'how'];
  const open = new Set();
  G.ui = {
    open(name) {
      if (name === 'missions') renderMissions(); if (name === 'shop') renderShop();
      const el = $('#' + name); el.hidden = false; open.add(name); G.audio.play('click');
      const f = el.querySelector('.btn-green,button'); if (f) setTimeout(() => f.focus(), 40);
    },
    close(name) { const el = $('#' + name); el.hidden = true; open.delete(name); G.audio.play('select'); },
    top() { return Array.from(open).pop(); },
    blocking() { return scene !== 'world' || open.size > 0 || !$('#lesson').hidden || !$('#result').hidden; }
  };
  panels.forEach(n => { $$('[data-close]', $('#' + n)).forEach(b => b.onclick = () => G.ui.close(n)); $('#' + n).addEventListener('click', e => { if (e.target === $('#' + n)) G.ui.close(n); }); });
  $('#b-pause').onclick = () => G.ui.open('pause');
  $('#b-list').onclick = () => G.ui.open('missions');
  $('#p-resume').onclick = () => G.ui.close('pause');
  $('#p-credits').onclick = () => { G.ui.close('pause'); G.ui.open('credits'); };
  let rc = 0;
  $('#p-reset').onclick = e => {
    if (!rc) { rc = 1; e.target.textContent = 'TEM CERTEZA? CLIQUE DE NOVO'; setTimeout(() => { rc = 0; e.target.textContent = 'RESETAR JOGO'; }, 3500); return; }
    rc = 0; e.target.textContent = 'RESETAR JOGO'; G.reset(); G.ui.close('pause'); G.pickObjective && G.pickObjective();
    G.notify({ title: 'JOGO RESETADO', body: 'Tudo zerado. Você está procurado de novo. A coruja agradece.', lvl: 5 });
  };
  $('#cta-how').onclick = () => G.ui.open('how');

  function renderMissions() {
    const done = Object.keys(G.state.done).length, total = G.missions.length;
    $('#ms-grid').innerHTML = '<p class="ms-sum"><b>' + done + '</b> de ' + total + ' missões concluídas</p>' +
      G.districts.filter(d => G.missions.some(m => m.d === d.id)).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0)).map(d => '<div class="ms-card" style="--dc:' + d.neon + '"><div class="ms-h">' + G.flagSVG(d.code) + '<div><b>' + d.name + '</b><small>' + d.lang + '</small></div></div>' +
        G.missions.filter(m => m.d === d.id).map(m => '<div class="ms-row' + (G.state.done[m.id] ? ' done' : '') + '"><span class="ms-st">' + (G.state.done[m.id] ? '<svg><use href="#i-check"/></svg>' : '') + '</span><span class="ms-t">' + m.title + '</span><button class="btn btn-blue btn-s" data-go="' + m.id + '" type="button">TÁXI</button><button class="btn btn-green btn-s" data-play="' + m.id + '" type="button">JOGAR</button></div>').join('') + '</div>').join('');
    $$('[data-go]').forEach(b => b.onclick = () => { const mk = G.markers.find(x => x.m && x.m.id === b.dataset.go); G.ui.close('missions'); if (scene !== 'world') G.goTo('world', true); G.map.start(); G.flyToMarker(mk); });
    $$('[data-play]').forEach(b => b.onclick = () => { G.ui.close('missions'); if (scene !== 'world') G.goTo('world', true); G.lesson.start(b.dataset.play); });
  }

  function renderShop() {
    const s = G.state; $('#shop-money').textContent = '$' + s.money.toLocaleString('pt-BR');
    $('#shop-list').innerHTML = G.shopItems.map(it => {
      const owned = (it.id === 'gold' && s.goldCar) || (it.id === 'heart' && s.goldHeart);
      const extra = it.id === 'shield' ? ' (você tem ' + s.shields + ')' : '';
      return '<div class="shop-it"><div><b>' + it.name + extra + '</b><small>' + it.desc + '</small></div><button class="btn ' + (owned ? 'btn-ghost' : 'btn-green') + ' btn-s" data-buy="' + it.id + '" type="button"' + (owned || s.money < it.price ? ' disabled' : '') + '>' + (owned ? 'COMPRADO' : '$' + it.price) + '</button></div>';
    }).join('');
    $$('[data-buy]').forEach(b => b.onclick = () => {
      const it = G.shopItems.find(x => x.id === b.dataset.buy); if (s.money < it.price) return;
      s.money -= it.price; if (it.id === 'shield') s.shields++; if (it.id === 'heart') s.goldHeart = true; if (it.id === 'gold') s.goldCar = true;
      G.save(); G.refresh(true); G.audio.play('coin'); renderShop();
      G.notify({ title: 'DUO MOTORS', body: 'Compra feita: ' + it.name + '. O Duo não faz reembolso, só lembretes.', img: 'duo-joinha', ms: 3600 });
    });
  }

  /* ---------- teclado ---------- */
  addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'Escape') {
      if (!$('#lesson').hidden) { $('#ls-close').click(); return; }
      if (open.size) { G.ui.close(G.ui.top()); return; }
      if (scene === 'cover' || scene === 'world') G.ui.open('pause'); return;
    }
    if (!$('#lesson').hidden && !$('.confirm')) {
      if (k === 'Enter') { const ck = $('#chk'); const b = $('#cont') || (ck && !ck.disabled && ck) || $('#go'); if (b && document.activeElement !== b) { e.preventDefault(); b.click(); } }
      else if (/^[1-4]$/.test(k)) { const o = $$('.opt')[+k - 1]; if (o) o.click(); }
      else if (k === 'Backspace') { /* remove último tile */ const t = $$('#ans .tile'); if (t.length) t[t.length - 1].click(); }
    } else if (!$('#result').hidden && k === 'Enter') { const b = $('#rs-go'); if (b && document.activeElement !== b) b.click(); }
  });
  addEventListener('pointerdown', () => { if (G.state.sfx) G.audio.unlock(); }, { once: true });

  /* ---------- abertura (3 s) ---------- */
  function splash() {
    const st = $('#splash-stars'); st.innerHTML = G.starsHTML(0);
    const stars = $$('.star', st); const msgs = ['Duo: “Você perdeu a ofensiva. Eu sei onde você mora.”'];
    let i = 0; const T0 = performance.now();
    [350, 800, 1250, 1700, 2150].forEach((t, k) => setTimeout(() => { stars[k].classList.add('on'); G.audio.play('star', k); }, t));
    $('#splash-prog').style.transition = 'width 3s linear'; requestAnimationFrame(() => $('#splash-prog').style.width = '100%');
    let gone = false;
    const done = () => { if (gone) return; gone = true; G.goTo('cover'); };
    if (!q.get('hold')) setTimeout(done, 3000);
    $('#splash-go').onclick = () => { G.state.sfx = true; G.audio.setSfx(true); G.save(); G.refresh(true); G.audio.play('start'); done(); };
  }

  /* ---------- capa: cidade em SVG + parallax ---------- */
  function rngc(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function skyline(id, seed, base, minH, maxH, fill, win, lit) {
    const R = rngc(seed); let x = -10, h = '';
    while (x < 1450) {
      const w = 28 + R() * 60, hh = minH + R() * (maxH - minH), y = 300 - hh;
      h += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + fill + '"/>';
      if (R() < .25) h += '<rect x="' + (x + w / 2 - 1).toFixed(1) + '" y="' + (y - 26).toFixed(1) + '" width="2" height="26" fill="' + fill + '"/>';
      for (let wy = y + 8; wy < 292; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 9) if (R() < lit) h += '<rect x="' + wx.toFixed(1) + '" y="' + wy.toFixed(1) + '" width="4" height="5" fill="' + win[Math.floor(R() * win.length)] + '"/>';
      x += w + R() * 6;
    }
    $('#' + id).innerHTML = h;
  }
  let raf = 0, mx = 0, my = 0, cx = 0, cy = 0, covEls = [];
  function coverStart() {
    covEls = $$('#splash [data-px], #cover [data-px]');
    const loop = () => {
      raf = requestAnimationFrame(loop);
      cx += (mx - cx) * .06; cy += (my - cy) * .06;
      if (G.reduced) return;
      const u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
      for (const el of covEls) { const p = +el.dataset.px; el.style.translate = (cx * p * u).toFixed(2) + 'px ' + (cy * p * .5 * u).toFixed(2) + 'px'; }
    };
    if (!raf) loop();
  }
  function coverStop() { cancelAnimationFrame(raf); raf = 0; }
  addEventListener('mousemove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });

  /* ---------- botões da capa ---------- */
  $('#cta-start').onclick = () => { G.audio.play('start'); G.goTo('world'); };

  /* ---------- boot ---------- */
  document.querySelectorAll('[data-art]').forEach(el => { el.innerHTML = G.buildArt(); });
  G.initHud();
  G.audio.sfxOn = !!G.state.sfx; G.state.radio = false;
  G.refresh(true);
  if (G.state.sfx) { /* efeitos só tocam depois do primeiro clique (política de autoplay) */ }
  G.map.init().then(() => {
    if (q.get('scene') === 'world') { G.goTo('world', true); if (q.get('lvl')) G.setDays(+q.get('lvl')); }
    document.documentElement.dataset.ready = '1';
  });
  if (q.get('skip') === '1' || q.get('scene')) { G.goTo(q.get('scene') === 'world' ? 'world' : 'cover', true); }
  else { splash(); coverStart(); }
  if (q.get('lvl')) G.setDays(+q.get('lvl'));
  if (q.get('fps')) G.fpsOn = true;
  window.__vi = { G };
})(window.G);
