/* Núcleo: estado persistente, HUD, nível de procurado (ofensiva), notificações, efeitos. */
(function (G) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  G.$ = $; G.$$ = $$;
  G.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  G.rand = a => a[Math.floor(Math.random() * a.length)];
  const KEY = 'duolingo-vi:v1';

  const fresh = () => ({ xp: 0, money: 0, streak: 0, days: 5, studiedToday: false, shields: 0, goldHeart: false, goldCar: false, done: {}, lastDay: dayKey(), sfx: false, radio: false });
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayDiff(a, b) { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); }

  G.load = function () {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    G.state = Object.assign(fresh(), s || {});
    // dias reais passados desde a última visita contam como dias sem estudar
    if (s && s.lastDay) {
      const diff = dayDiff(s.lastDay, dayKey());
      if (diff > 0) { G.state.days = Math.min(99, G.state.days + diff); G.state.studiedToday = false; if (G.state.days >= 2) G.state.streak = 0; }
    }
    // migration: drop mission ids that no longer exist (the English-language district became Portuguese)
    Object.keys(G.state.done || {}).forEach(k => { if (!G.missions.some(m => m.id === k)) delete G.state.done[k]; });
    G.state.lastDay = dayKey();
    G.save();
  };
  G.save = function () { try { localStorage.setItem(KEY, JSON.stringify(G.state)); } catch (e) { } };
  G.reset = function () { try { localStorage.removeItem(KEY); } catch (e) { } G.state = fresh(); G.save(); G.refresh(true); };

  G.wanted = () => Math.min(5, G.state.days);
  G.level = () => 1 + Math.floor(G.state.xp / 50);

  /* ---------- estrelas ---------- */
  function starsHTML(n) { let h = ''; for (let i = 0; i < 5; i++) h += '<svg class="star' + (i < n ? ' on' : '') + '" viewBox="0 0 48 48"><use href="#i-star"/></svg>'; return h; }
  G.starsHTML = starsHTML;
  let lastWanted = null;
  G.refresh = function (silent) {
    const s = G.state, w = G.wanted();
    // HUD
    $('#h-lv').textContent = G.level();
    $('#h-xpfill').style.width = ((s.xp % 50) / 50 * 100) + '%';
    $('#h-xp').textContent = s.xp + ' XP';
    $('#h-money').textContent = '$' + s.money.toLocaleString('pt-BR');
    $('#h-streak').textContent = s.streak;
    const hs = $('#h-stars');
    if (!hs.children.length) hs.innerHTML = starsHTML(0);
    $$('.star', hs).forEach((el, i) => el.classList.toggle('on', i < w));
    $('#h-wtext').textContent = w === 0 ? 'sem procurado · ofensiva ' + s.streak + (s.streak === 1 ? ' dia' : ' dias') : (s.streak === 0 ? 'ofensiva perdida' : 'ofensiva em risco') + ' (' + s.days + (s.days === 1 ? ' dia' : ' dias') + ')';
    $('#ph-days').textContent = s.days;
    $('#ph-range').value = Math.min(5, s.days);
    $('#ph-text').textContent = G.wantedMsgs[w][0];
    const av = w === 0 ? 'duo-joinha' : w <= 2 ? 'duo-base' : 'duo-ameaca';
    const img = $('#ph-av'); if (!img.src.endsWith(av + '.png')) img.src = 'assets/' + av + '.png';
    // classes de nível
    document.body.className = document.body.className.replace(/\blvl-\d\b/g, '').trim() + ' lvl-' + w;
    document.documentElement.style.setProperty('--lvl', w);
    $('#b-sound').setAttribute('aria-pressed', s.sfx);
    $('#b-sound use').setAttribute('href', s.sfx ? '#i-sound' : '#i-mute');
    $('#b-radio').setAttribute('aria-pressed', s.radio);
    $('#b-sound').classList.toggle('on', !!s.sfx); $('#b-radio').classList.toggle('on', !!s.radio);
    if (!silent && lastWanted !== null && w !== lastWanted) G.onWantedChange(lastWanted, w);
    lastWanted = w;
  };

  G.onWantedChange = function (from, to) {
    const msg = G.rand(G.wantedMsgs[to]);
    if (to > from) {
      G.audio.play('star', to);
      G.notify({ title: to === 5 ? 'DUO · AGORA' : 'DUO · agora', body: msg, lvl: to });
      pulseStars();
      if (to >= 4) G.shake();
    } else if (to < from) {
      G.notify({ title: 'DUO · agora', body: to === 0 ? 'Você despistou a coruja… por hoje.' : msg, lvl: to });
    }
  };
  function pulseStars() { const el = $('#h-wanted'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  /* dias */
  G.setDays = function (n) { const s = G.state; s.days = Math.max(0, n); if (s.days >= 2) s.streak = 0; if (n > 0) s.studiedToday = false; G.save(); G.refresh(); };
  G.skipDay = function () {
    const s = G.state;
    if (s.shields > 0) { s.shields--; G.save(); G.notify({ title: 'ESCUDO DE OFENSIVA', body: 'O escudo absorveu o dia. Restam ' + s.shields + '. O Duo anotou, de má vontade.', lvl: 0 }); G.audio.play('click'); return; }
    G.setDays(s.days + 1);
  };
  G.backDay = function () { G.setDays(Math.max(0, G.state.days - 1)); };
  G.study = function () { // chamada quando uma missão é concluída
    const s = G.state; if (!s.studiedToday) { s.streak += 1; s.studiedToday = true; } s.days = 0; G.save();
  };

  /* ---------- notificações estilo celular ---------- */
  G.notify = function (o) {
    const box = $('#toasts');
    while (box.children.length >= 3) box.firstChild.remove();
    const el = document.createElement('div'); el.className = 'toast t' + (o.lvl || 0);
    el.innerHTML = '<img src="assets/' + (o.img || 'duo-base') + '.png" alt="" width="60" height="76"><div><small>' + o.title + '</small><b></b></div>';
    el.querySelector('b').textContent = o.body;
    box.appendChild(el); G.audio.play('notif');
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 500); }, o.ms || 5200);
  };

  /* tremor curto (ignorado com prefers-reduced-motion) */
  G.shake = function () {
    if (G.reduced) return; const a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); setTimeout(() => a.classList.remove('shake'), 700);
  };
  G.flash = function (color) { // flash suave (fade longo, nada de estrobo)
    if (G.reduced) return; const f = $('#flash'); f.style.background = color; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  };

  /* ---------- bandeiras (SVG) ---------- */
  const F = {
    ES: '<rect width="30" height="20" fill="#C60B1E"/><rect y="5" width="30" height="10" fill="#FFC400"/>',
    FR: '<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#0055A4"/><rect x="20" width="10" height="20" fill="#EF4135"/>',
    DE: '<rect width="30" height="20" fill="#000"/><rect y="6.700" width="30" height="13.300" fill="#DD0000"/><rect y="13.300" width="30" height="6.700" fill="#FFCE00"/>',
    IT: '<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#009246"/><rect x="20" width="10" height="20" fill="#CE2B37"/>',
    JP: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/>',
    KR: '<rect width="30" height="20" fill="#fff"/><path d="M9 10a6 6 0 0 1 12 0z" fill="#CD2E3A"/><path d="M9 10a6 6 0 0 0 12 0z" fill="#0047A0"/><path d="M3 3l3 2M4 2l3 2M24 15l3 2M23 16l3 2M24 3l3-1M3 17l3-1" stroke="#000" stroke-width="1.200"/>',
    GB: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.600"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#C8102E" stroke-width="3.400"/>'
  };
  G.flagSVG = code => F[code] ? '<svg viewBox="0 0 30 20" class="flag" aria-hidden="true">' + F[code] + '</svg>' : '';
  G.flagImg = {};
  Object.keys(F).forEach(k => { const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="120" height="80">' + F[k] + '</svg>'); G.flagImg[k] = im; });

  /* ---------- botões globais ---------- */
  G.initHud = function () {
    $('#b-sound').onclick = () => { G.state.sfx = !G.state.sfx; G.audio.setSfx(G.state.sfx); G.save(); G.refresh(true); G.audio.play('click'); };
    $('#b-radio').onclick = () => { G.state.radio = !G.state.radio; if (G.state.radio) { G.state.sfx = true; G.audio.setSfx(true); } G.audio.setRadio(G.state.radio); G.save(); G.refresh(true); G.audio.play('click');
      if (G.state.radio) G.notify({ title: 'RÁDIO DUO FM 98.0', body: 'Tocando: “Streak Nights” (Duo & The Notificações)', img: 'duo-joinha', ms: 3500 }); };
    $('#ph-skip').onclick = () => G.skipDay();
    $('#ph-back').onclick = () => { G.audio.play('click'); G.backDay(); };
    $('#ph-range').oninput = e => G.setDays(+e.target.value);
  };

  G.load();
})(window.G);
