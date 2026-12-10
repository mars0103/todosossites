/* Monte o seu Fiat · montador (conceito, sem vínculo oficial com a Fiat) */
(function () {
  'use strict';
  const D = window.FIAT_DATA, CFG = window.FIAT_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MOBILE = () => matchMedia('(max-width: 820px)').matches;
  const HOVER = matchMedia('(hover: hover)').matches;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 30;
  const gsap = window.gsap;

  const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const money = (n, short) => 'R$ ' + (short && Math.round(n) === n ? nf0.format(n) : nf.format(n));
  const money0 = n => 'R$ ' + nf0.format(Math.round(n));
  const clean = s => (s || '').replace(/''/g, '"').replace(/^\d{2,4}\s-\s/, '').replace(/\s+/g, ' ').trim();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- geometria por modelo (px no quadro original 1182x665) ---------- */
  const GEO = {
    strada: { crop: [0, 79, 1182, 586], hero: 28, front: 2, side: 9, rear: 16, left: 23,
      wheel: { f: 9, cx: 961, cy: 471, r: 80 },
      zones: { front: { f: 28, x: 215, y: 455 }, bed: { f: 13, x: 230, y: 215 }, roof: { f: 13, x: 430, y: 132 }, side: { f: 9, x: 600, y: 425 }, wheel: { f: 9, x: 961, y: 471 }, rear: { f: 16, x: 456, y: 470 }, window: { f: 9, x: 640, y: 178 } } },
    pulse: { crop: [16, 47, 1151, 584], hero: 28, front: 2, side: 7, rear: 15, left: 23,
      wheel: { f: 7, cx: 924, cy: 455, r: 78 },
      zones: { front: { f: 28, x: 200, y: 430 }, roof: { f: 7, x: 480, y: 118 }, side: { f: 7, x: 594, y: 430 }, wheel: { f: 7, x: 924, y: 455 }, rear: { f: 15, x: 594, y: 450 }, window: { f: 7, x: 620, y: 165 } } },
    mobi: { crop: [0, 56, 1182, 544], hero: 28, front: 2, side: 8, rear: 15, left: 23,
      wheel: { f: 8, cx: 977, cy: 481, r: 82 },
      zones: { front: { f: 28, x: 222, y: 445 }, roof: { f: 8, x: 432, y: 78 }, side: { f: 8, x: 594, y: 430 }, wheel: { f: 8, x: 977, y: 481 }, rear: { f: 15, x: 594, y: 450 }, window: { f: 8, x: 580, y: 140 } } }
  };
  const HERO_PICK = { strada: ['blp', '978'], pulse: ['ap0', '249'], mobi: ['agw', '806'] };
  const INTERIOR = { strada: 1, pulse: 2, mobi: 2 };

  function zoneOf(name, model) {
    const n = name.toLowerCase();
    let z = 'cabin';
    if (/capota|ca[cç]amba|divisor|extensor|bolsa|bike|rede envelope/.test(n)) z = 'bed';
    else if (/santo|barra|rack|bagageiro|teto|antena/.test(n)) z = 'roof';
    else if (/neblina|c[aá]rter|farol|capo|para-choque dian/.test(n)) z = 'front';
    else if (/calha|protetor de porta/.test(n)) z = 'window';
    else if (/friso|soleira|para-barro|aplique|moldura|estribo|projetor/.test(n)) z = 'side';
    else if (/parafuso|calota|roda/.test(n)) z = 'wheel';
    else if (/engate|estepe|reboque|chicote|sensor|trava|protetor de para-choque|rede vertical|porta-malas/.test(n)) z = 'rear';
    if (z === 'bed' && !GEO[model].zones.bed) z = 'rear';
    return z;
  }

  /* ---------- estado ---------- */
  const S = { model: null, ver: null, color: null, kits: new Set(), acc: new Map(), step: 0, facet: 'Todos', plate: '' };
  const STEPS = [
    { id: 'versao', t: 'Versão' }, { id: 'cor', t: 'Cor' }, { id: 'rodas', t: 'Rodas' }, { id: 'interior', t: 'Interior' },
    { id: 'opcionais', t: 'Opcionais' }, { id: 'acessorios', t: 'Acessórios' }, { id: 'resumo', t: 'Resumo' }
  ];
  let tt = null;        // turntable do montador
  let heroTT = {};      // turntables do hero
  let inited = false;
  const model = () => D.models.find(m => m.id === S.model);
  const ver = () => model().versions.find(v => v.id === S.ver);
  const color = () => ver().colors.find(c => c.code === S.color);
  const setKey = (v = S.ver, c = S.color) => `${S.model}/${v}/${c}`;
  const kitsOn = () => ver().kits.filter(k => S.kits.has(k.name));
  const accOn = () => ver().acc.filter(a => S.acc.has(a.pn));
  const total = () => ver().price + color().price + kitsOn().reduce((a, k) => a + k.price, 0) + accOn().reduce((a, x) => a + x.price, 0);

  /* ---------- util ---------- */
  function toast(msg) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    gsap.killTweensOf(t);
    gsap.timeline().to(t, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' }).to(t, { opacity: 0, y: 24, duration: .4, ease: 'power2.in' }, '+=2.6');
  }
  const wrapDelta = (a, b) => ((b - a + N / 2) % N + N) % N - N / 2;

  /* ---------- preload / hero ---------- */
  function preloadFonts() {
    return Promise.all([document.fonts.load('800 40px FuturaPT'), document.fonts.load('400 16px FuturaPT'), document.fonts.load('700 14px FuturaCond')]).catch(() => {});
  }
  function minPrice(m) { return Math.min(...m.versions.map(v => v.price)); }

  function buildHero() {
    const wrap = $('#cards'); wrap.innerHTML = '';
    D.models.forEach((m, i) => {
      const a = document.createElement('button');
      a.className = 'card'; a.type = 'button'; a.dataset.m = m.id; a.setAttribute('role', 'listitem');
      a.setAttribute('aria-label', `Montar o ${m.name}, a partir de ${money(minPrice(m), true)}`);
      a.innerHTML = `<div class="c-glow"></div>
        <div class="c-name">${m.name}</div><div class="c-idx">0${i + 1} / 0${D.models.length}</div>
        <canvas></canvas>
        <div class="c-meta"><div><p class="c-tag">${esc(m.tag)}</p><div class="c-price"><small>A partir de</small><b>${money(minPrice(m), true)}</b></div></div>
        <span class="c-go">Montar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>`;
      wrap.appendChild(a);
      a.addEventListener('click', () => pickModel(m.id));
    });
  }

  function heroLayout() {
    Object.entries(heroTT).forEach(([id, h]) => {
      if (!h || !h.tt) return;
      const card = h.card, cv = h.cv;
      const mob = MOBILE();
      const W = mob ? card.clientWidth : Math.round($('#hero').clientWidth / 3);
      const H = card.clientHeight;
      cv.style.width = W + 'px'; cv.style.left = mob ? '0' : '50%'; cv.style.transform = mob ? 'none' : 'translateX(-50%)';
      if (mob) { cv.style.left = '0'; }
      h.tt.fill = { x: mob ? 1.02 : 1.04, y: mob ? 0.62 : 0.5 };
      h.tt.cam.oy = H * (mob ? 0.1 : 0.06);
      h.tt.resize(W, H, Math.min(devicePixelRatio || 1, 2));
    });
  }

  async function startHero(onProgress) {
    const cards = $$('.card');
    let done = 0;
    const jobs = cards.map(card => {
      const id = card.dataset.m, cv = $('canvas', card);
      const [v, c] = HERO_PICK[id];
      const t = new Turntable(cv, GEO[id].crop);
      t.pos = GEO[id].hero;
      heroTT[id] = { tt: t, cv, card, base: GEO[id].hero, target: GEO[id].hero, key: `${id}/${v}/${c}` };
      return null;
    });
    heroLayout();
    await Promise.all(Object.entries(heroTT).map(async ([id, h]) => {
      await h.tt.setSet(h.key, { instant: true, scale: 0.55 });
      done++; onProgress && onProgress(done / 3);
    }));
    // carrega todos os quadros do hero (mini) antes de liberar o scrub
    await Promise.all(Object.values(heroTT).map(h => {
      const set = TT.getSet(h.key, 0.55);
      const ps = []; for (let i = 0; i < N; i++) ps.push(TT.loadFrame(set, i, h.tt.crop, false));
      return Promise.all(ps);
    }));
    heroTT.running = true;
  }

  let heroRAF = 0;
  function heroLoop() {
    cancelAnimationFrame(heroRAF);
    const t0 = performance.now();
    const step = now => {
      heroRAF = requestAnimationFrame(step);
      if (!heroTT.running) return;
      const t = (now - t0) / 1000;
      Object.values(heroTT).forEach(h => {
        if (!h.tt) return;
        const idle = h.hover ? h.target : h.base + Math.sin(t * 0.55 + h.base) * 2.2;
        const d = idle - h.tt.pos;
        if (Math.abs(d) > 0.005) { h.tt.pos += d * (h.hover ? 0.12 : 0.04); h.tt.poke(); }
      });
    };
    heroRAF = requestAnimationFrame(step);
  }
  function stopHero() { cancelAnimationFrame(heroRAF); }

  function wireHeroScrub() {
    $$('.card').forEach(card => {
      if (card._w) return; card._w = true;
      const H = () => heroTT[card.dataset.m];
      const move = e => {
        const h = H(); if (!h || !h.tt) return;
        const r = card.getBoundingClientRect();
        const u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        h.hover = true; h.target = h.base + (0.5 - u) * 22;
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerenter', move);
      card.addEventListener('pointerleave', () => { const h = H(); if (h) h.hover = false; });
      card.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') move(e); });
    });
  }

  /* ---------- hero -> montador ---------- */
  async function pickModel(id) {
    if (S.picking) return; S.picking = true;
    const card = $(`.card[data-m="${id}"]`);
    const others = $$('.card').filter(c => c !== card);
    const tl = gsap.timeline();
    if (!REDUCED) {
      tl.to(others, { flexGrow: 0.0001, opacity: 0, duration: .7, ease: 'power3.inOut' }, 0)
        .to(card, { flexGrow: 8, duration: .7, ease: 'power3.inOut' }, 0)
        .to($('.hero-head'), { opacity: 0, y: -20, duration: .4 }, 0)
        .to('#wipe', { opacity: 1, duration: .35, ease: 'power2.in' }, .45);
    } else tl.set('#wipe', { opacity: 1 });
    await tl.then();
    stopHero(); heroTT.running = false;
    Object.values(heroTT).forEach(h => h.tt && h.tt.destroy && h.tt.destroy());
    TT.release('');
    $('#hero').hidden = true;
    gsap.set([others, card], { clearProps: 'all' }); gsap.set('.hero-head', { clearProps: 'all' });
    await openBuilder(id);
    S.picking = false;
  }

  async function openBuilder(id) {
    S.model = id;
    const m = model();
    const v0 = m.versions.find(v => v.id === HERO_PICK[id][0]) || m.versions[0];
    S.ver = v0.id; S.color = (v0.colors.find(c => c.code === HERO_PICK[id][1]) || v0.colors[0]).code;
    S.kits = new Set(); S.acc = new Map(); S.step = 0; S.facet = 'Todos'; S.plate = ''; const pin = $('#plate-in'); if (pin) { pin.value = ''; pin.placeholder = m.name.toUpperCase(); }
    $('#build').hidden = false;
    $('#btn-swap').hidden = false; $('#total').hidden = false; $('#btn-wa').hidden = false;
    $('#top-label').textContent = 'Monte o seu ' + m.name;
    document.title = `Monte o seu ${m.name} · Conceito de concessionária Fiat`;
    $('#st-word span').textContent = m.name;
    $('#hint').classList.remove('gone');
    buildSteps();
    setCap();
    renderTotal(true);
    const stage = $('#stage');
    if (tt) tt.destroy();
    tt = new Turntable($('#car'), GEO[id].crop);
    applyPlate(); if (window.FiatStickers) FiatStickers.clear();
    tt.pos = GEO[id].hero + 15; // começa de costas, gira até a vista principal
    layoutStage();
    wireStage(); wirePlate();
    await tt.setSet(setKey(), { instant: true });
    paintTint(color().hex, true);
    renderStep(true);
    // entrada
    const tl = gsap.timeline();
    tl.to('#wipe', { opacity: 0, duration: .6, ease: 'power2.out' }, 0);
    if (!REDUCED) {
      gsap.fromTo('#panel', { x: MOBILE() ? 0 : 60, y: MOBILE() ? 80 : 0, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .9, ease: 'power3.out', delay: .15 });
      gsap.fromTo('#st-word span', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'power3.out', delay: .1 });
      gsap.fromTo('#st-cap,#views,#hint', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', delay: .5, stagger: .08 });
      const o = { p: tt.pos }; tt.blend = true;
      gsap.to(o, { p: GEO[id].hero, duration: 2.4, ease: 'power3.out', onUpdate() { tt.pos = o.p; tt.poke(); }, onComplete() { tt.blend = false; tt.pos = GEO[id].hero; tt.poke(); } });
    } else { tt.pos = GEO[id].hero; tt.poke(); }
    S.picking = false;
  }

  async function backToHero() {
    if (S.picking) return; S.picking = true;
    await gsap.to('#wipe', { opacity: 1, duration: .4 }).then();
    if (tt) { tt.destroy(); tt = null; }
    TT.release('');
    hideCallout(true); hideInterior(true);
    $('#build').hidden = true; $('#btn-swap').hidden = true; $('#total').hidden = true; $('#btn-wa').hidden = true;
    $('#top-label').textContent = 'Concessionária';
    document.title = 'Monte o seu Fiat · Conceito de concessionária';
    $('#hero').hidden = false;
    heroTT = {};
    await startHero();
    heroLoop();
    wireHeroScrubOnce();
    gsap.fromTo('#cards .card', { opacity: 0 }, { opacity: 1, duration: .6, stagger: .08 });
    await gsap.to('#wipe', { opacity: 0, duration: .5 }).then();
    S.picking = false;
  }
  function wireHeroScrubOnce() { wireHeroScrub(); }

  /* ---------- palco ---------- */
  function layoutStage() {
    const st = $('#stage'); const w = st.clientWidth, h = st.clientHeight;
    const mob = MOBILE();
    tt.fill = mob ? { x: 1.02, y: 0.62 } : { x: 0.92, y: 0.7 };
    tt.cam.oy = mob ? -h * 0.02 : h * 0.045;
    tt.resize(w, h, Math.min(devicePixelRatio || 1, 2));
    fitWord();
    syncDecor();
  }
  function fitWord() {
    const sp = $('#st-word span'); if (!sp) return;
    const st = $('#stage'); sp.style.fontSize = '100px';
    const w = sp.scrollWidth || 1;
    const target = st.clientWidth * (MOBILE() ? 1.0 : 0.96);
    sp.style.fontSize = Math.min(target / w * 100, st.clientHeight * 0.62) + 'px';
  }
  function syncDecor() {
    if (!tt || !tt.W) return;
    const p = tt.project(0.5, 0.9);
    const fl = $('#st-floor');
    fl.style.left = p.x + 'px'; fl.style.top = p.y + 'px'; fl.style.width = (tt.crop[2] * p.s * 0.82) + 'px';
    const word = $('#st-word span');
    const u = ((tt.pos % N) + N) % N; const off = wrapDelta(GEO[S.model].hero, u) / (N / 2); // -1..1
    word.style.transform = `translate3d(${(-off * 4).toFixed(2)}%,0,0)`;
    updateHot();
    updateViewChips();
  }
  function paintTint(hex, instant) {
    const st = $('#stage'); const cur = st.style.getPropertyValue('--tint') || '#cfcfc4';
    const dark = lum(hex) < 0.18;
    const target = dark ? '#8a8a82' : hex;
    if (instant || REDUCED) { st.style.setProperty('--tint', target); return; }
    const from = hex2rgb(cur.startsWith('#') ? cur : '#cfcfc4'), to = hex2rgb(target); const o = { t: 0 };
    gsap.to(o, { t: 1, duration: 1.1, ease: 'power2.out', onUpdate() { st.style.setProperty('--tint', rgb2hex(from.map((a, i) => Math.round(a + (to[i] - a) * o.t)))); } });
  }
  const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgb2hex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = hex2rgb(h).map(v => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  function setCap() {
    const v = ver(), c = color();
    $('#cap-n').textContent = `${model().name} ${v.name}`;
    $('#cap-s').innerHTML = `<i style="background:${c.hex}"></i><span>${esc(c.name)}${v.cab ? ' · ' + esc(v.cab) : ''}<em class="eng"> · ${esc(v.engine)}</em></span>`;
  }

  function wireStage() {
    const st = $('#stage');
    if (st._wired) return; st._wired = true;
    let drag = null, vel = 0, last = 0, lastT = 0, inertia = null;
    st.addEventListener('pointerdown', e => {
      if (e.target.closest('#views,#dock,#callout,#plate-ui') || e.button > 0) return;
      if (S.step === 3) return;
      drag = { x: e.clientX, y: e.clientY, pos: tt.pos, pid: e.pointerId, moved: false };
      last = e.clientX; lastT = performance.now(); vel = 0;
      if (inertia) { inertia.kill(); inertia = null; }
      gsap.killTweensOf(tt);
    });
    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.pid) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 4) return;
      if (!drag.moved) { drag.moved = true; tt.blend = true; st.classList.add('drag'); st.setPointerCapture && st.setPointerCapture(e.pointerId); $('#hint').classList.add('gone'); hideCallout(); }
      const k = N / (st.clientWidth * (MOBILE() ? 1.05 : 0.95));
      tt.pos = drag.pos + dx * k; tt.poke();
      const now = performance.now(); const dt = Math.max(1, now - lastT);
      vel = vel * 0.6 + ((e.clientX - last) * k / dt * 1000) * 0.4; last = e.clientX; lastT = now;
    });
    const up = e => {
      if (!drag) return;
      const moved = drag.moved; drag = null; st.classList.remove('drag');
      if (moved) {
        const o = { v: vel };
        const target = tt.pos + vel * 0.35;
        if (Math.abs(vel) > 1.5) {
          inertia = gsap.to(tt, { pos: target, duration: 1.1, ease: 'power3.out', onUpdate: () => tt.poke(), onComplete: settle });
        } else settle();
      }
    };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    st.tabIndex = 0;
    st.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        gsap.to(tt, { pos: Math.round(tt.pos) + (e.key === 'ArrowRight' ? 1 : -1) * 2, duration: .4, ease: 'power2.out', onUpdate: () => tt.poke() }); e.preventDefault();
      }
    });
    $('#views').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const g = GEO[S.model]; const v = b.dataset.view;
      $('#hint').classList.add('gone'); hideCallout();
      if (v === 'spin') spin(); else rotateTo(v === 'front' ? g.front : v === 'side' ? g.side : g.rear);
    });
    // cursor customizado
    if (HOVER) {
      const cur = $('#cursor'); let on = false;
      const xTo = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
      st.addEventListener('pointermove', e => {
        const over = !e.target.closest('#views,#dock,#callout,#plate-ui') && !drag;
        xTo(e.clientX); yTo(e.clientY);
        if (over !== on) { on = over; gsap.to(cur, { opacity: on ? 1 : 0, scale: on ? 1 : .2, duration: .35, ease: 'power3.out' }); }
      });
      st.addEventListener('pointerleave', () => { on = false; gsap.to(cur, { opacity: 0, scale: .2, duration: .3 }); });
      st.addEventListener('pointerdown', () => gsap.to(cur, { scale: .75, duration: .2 }));
      window.addEventListener('pointerup', () => gsap.to(cur, { scale: on ? 1 : .2, duration: .25 }));
    }
    tt.onframe = syncDecor;
  }

  function settle() {
    if (!tt) return;
    gsap.to(tt, { pos: Math.round(tt.pos), duration: .16, ease: 'power2.out', onUpdate: () => tt.poke(), onComplete: () => { tt.blend = false; tt.pos = ((tt.pos % N) + N) % N; tt.poke(); } });
  }
  function rotateTo(f, dur = 1.1, cb) {
    gsap.killTweensOf(tt); tt.blend = true;
    const d = wrapDelta(tt.pos, f);
    return gsap.to(tt, { pos: tt.pos + d, duration: Math.min(1.6, dur + Math.abs(d) * 0.03), ease: 'power3.inOut', onUpdate: () => tt.poke(), onComplete: () => { tt.pos = ((tt.pos % N) + N) % N; tt.blend = false; tt.poke(); cb && cb(); } });
  }
  function spin() {
    gsap.killTweensOf(tt); tt.blend = true;
    gsap.to(tt, { pos: Math.round(tt.pos) + N, duration: 2.6, ease: 'power2.inOut', onUpdate: () => tt.poke(), onComplete: () => { tt.pos = ((tt.pos % N) + N) % N; tt.blend = false; tt.poke(); } });
  }
  function updateViewChips() {
    const g = GEO[S.model]; const p = tt.pos;
    $$('#views button[data-view]').forEach(b => {
      const f = b.dataset.view === 'front' ? g.front : b.dataset.view === 'side' ? g.side : b.dataset.view === 'rear' ? g.rear : null;
      b.classList.toggle('on', f !== null && Math.abs(wrapDelta(p, f)) < 1.5);
    });
  }
  function camTo(o, dur = 1.1) {
    const c = tt.cam;
    return gsap.to(c, Object.assign({ duration: REDUCED ? 0.01 : dur, ease: 'power3.inOut', onUpdate: () => { tt.poke(); } }, o));
  }
  function camReset(dur) {
    const mob = MOBILE(), h = $('#stage').clientHeight;
    return camTo({ z: 1, fx: 0.5, fy: 0.5, ox: 0, oy: mob ? -h * 0.02 : h * 0.045 }, dur);
  }
  function focusPx(x, y, z, shiftX = 0, shiftY = 0) {
    const g = GEO[S.model].crop;
    return camTo({ z, fx: (x - g[0]) / g[2], fy: (y - g[1]) / g[3], ox: shiftX, oy: shiftY });
  }

  /* ---------- hotspot / callout ---------- */
  let hot = null; // {nx,ny,f}
  function showHot(nx, ny, f) {
    let el = $('#hot .hs');
    if (!el) { el = document.createElement('div'); el.className = 'hs'; el.innerHTML = '<u></u><i></i>'; $('#hot').appendChild(el); }
    hot = { nx, ny, f }; updateHot();
  }
  function hideHot() { hot = null; const el = $('#hot .hs'); if (el) el.classList.remove('on'); }
  function updateHot() {
    const el = $('#hot .hs'); if (!el || !hot || !tt) return;
    const near = Math.abs(wrapDelta(tt.pos, hot.f)) < 0.35 && !(tt.trans);
    const camSettled = !gsap.isTweening(tt.cam);
    const p = tt.project(hot.nx, hot.ny);
    el.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
    el.classList.toggle('on', near && camSettled);
    const co = $('#callout');
    if (co && S._calloutAnchor) {
      const a = S._calloutAnchor; const dx = a.x - p.x, dy = a.y - p.y;
      const u = $('u', el); u.style.width = Math.hypot(dx, dy) + 'px'; u.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    }
  }
  function showCallout(a, side) {
    const co = $('#callout'); const st = $('#stage');
    const cimg = $('img', co); cimg.src = `assets/acc/${S.model}/${a.pn}.jpg`; cimg.decode && cimg.decode().catch(() => {});
    $('b', co).textContent = a.name; $('span', co).innerHTML = money(a.price) + '<i> · preço sugerido</i>';
    co.style.opacity = 0; co.style.display = 'block';
    const mob = MOBILE(); const cw = co.offsetWidth;
    const x = side === 'left' ? (mob ? 12 : 28) : st.clientWidth - cw - (mob ? 12 : 28);
    const y = mob ? st.clientHeight * 0.34 : st.clientHeight * 0.16;
    co.style.left = x + 'px'; co.style.top = y + 'px';
    const ch = co.offsetHeight;
    S._calloutAnchor = { x: x + (side === 'left' ? cw : 0), y: y + ch / 2 };
    gsap.killTweensOf(co);
    gsap.fromTo(co, { opacity: 0, x: side === 'left' ? -30 : 30, scale: .96 }, { opacity: 1, x: 0, scale: 1, duration: .6, ease: 'power3.out', delay: REDUCED ? 0 : .5 });
    co.setAttribute('aria-hidden', 'false');
  }
  function hideCallout(instant) {
    const co = $('#callout'); S._calloutAnchor = null;
    gsap.killTweensOf(co);
    if (instant) { gsap.set(co, { opacity: 0 }); } else gsap.to(co, { opacity: 0, duration: .25 });
    hideHot();
  }

  /* ---------- interior ---------- */
  let inTimer = 0;
  function showInterior() {
    const el = $('#interior'); const n = INTERIOR[S.model];
    let i = 1; const img = $('img', el), card = $('.in-card', el);
    img.src = `assets/interior/${S.model}-1.webp`;
    el.style.visibility = 'visible';
    hideCallout(true);
    gsap.killTweensOf([el, card, img, '#car']);
    gsap.to('#car', { opacity: 0, scale: .94, duration: REDUCED ? .01 : .6, ease: 'power3.in', transformOrigin: '50% 60%' });
    gsap.fromTo(card, { clipPath: 'inset(100% 0% 0% 0% round 18px)', y: 40 }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', y: 0, duration: REDUCED ? .01 : 1.1, ease: 'power3.inOut', delay: .15 });
    gsap.fromTo(img, { scale: 1.14, opacity: 1 }, { scale: 1, duration: 6, ease: 'power1.out' });
    gsap.to('#views', { opacity: 0, pointerEvents: 'none', duration: .3 });
    $('#hint').classList.add('gone');
    clearInterval(inTimer);
    if (n > 1) inTimer = setInterval(() => {
      i = i % n + 1;
      gsap.to(img, { opacity: 0, duration: .45, onComplete: () => { img.src = `assets/interior/${S.model}-${i}.webp`; gsap.to(img, { opacity: 1, duration: .6 }); gsap.fromTo(img, { scale: 1.1 }, { scale: 1, duration: 6, ease: 'power1.out' }); } });
    }, 5200);
  }
  function hideInterior(instant) {
    clearInterval(inTimer);
    const el = $('#interior'); if (el.style.visibility !== 'visible') return;
    const card = $('.in-card', el);
    gsap.killTweensOf([card, '#car']);
    gsap.to('#views', { opacity: 1, pointerEvents: 'auto', duration: .4 });
    gsap.to('#car', { opacity: 1, scale: 1, duration: instant ? .01 : .7, ease: 'power3.out' });
    if (instant) { el.style.visibility = 'hidden'; return; }
    gsap.to(card, { clipPath: 'inset(0% 0% 100% 0% round 18px)', y: -30, duration: .6, ease: 'power3.inOut', onComplete: () => { el.style.visibility = 'hidden'; } });
  }

  /* ---------- etapas ---------- */
  function buildSteps() {
    const ol = $('#steps ol'); ol.innerHTML = '';
    STEPS.forEach((s, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" data-i="${i}"><b>${i + 1}</b><span class="tx">${s.t}</span></button>`;
      ol.appendChild(li);
    });
    ol.onclick = e => { const b = e.target.closest('button'); if (b) goStep(+b.dataset.i); };
  }
  function markSteps() {
    $$('#steps button').forEach((b, i) => { b.classList.toggle('on', i === S.step); b.classList.toggle('done', i < S.step); if (i === S.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const on = $('#steps button.on'), ol = $('#steps ol'); if (on) { const t = on.parentElement.offsetLeft - (ol.clientWidth - on.offsetWidth) / 2; ol.scrollTo({ left: Math.max(0, t), behavior: REDUCED ? 'auto' : 'smooth' }); }
    $('#btn-prev').disabled = S.step === 0;
    const last = S.step === STEPS.length - 1;
    const nx = $('#btn-next');
    nx.classList.toggle('wa-mode', last);
    $('#next-t').textContent = last ? 'Falar com a concessionária' : 'Próximo: ' + STEPS[S.step + 1].t;
  }
  function goStep(i) {
    if (i === S.step || i < 0 || i >= STEPS.length) return;
    const leaving = STEPS[S.step].id;
    S.step = i;
    leaveStep(leaving);
    renderStep();
  }
  $('#btn-next').addEventListener('click', () => { if (S.step === STEPS.length - 1) openWhatsApp(); else goStep(S.step + 1); });
  $('#btn-prev').addEventListener('click', () => goStep(S.step - 1));
  $('#btn-swap').addEventListener('click', backToHero);
  $('#btn-wa').addEventListener('click', openWhatsApp);

  function leaveStep(id) {
    if (id === 'rodas') gsap.to('#st-cap', { opacity: 1, duration: .5, delay: .3 });
    if (id === 'interior') { hideInterior(); gsap.to('#st-word span,#st-floor', { opacity: 1, duration: .6 }); }
    hideCallout();
    if (id === 'rodas' || id === 'acessorios') { camReset(); }
  }

  function renderStep(first) {
    markSteps();
    const id = STEPS[S.step].id;
    const body = $('#p-body'), opts = $('#p-opts');
    const meta = {
      versao: ['Etapa 1 de 7', 'Escolha a versão', `Preços de tabela do site oficial da Fiat, consultados em ${D.asOf}. O motor e os itens de série mudam em cada versão.`],
      cor: ['Etapa 2 de 7', 'Escolha a cor', 'Veja a pintura trocar no carro. Sólidas e metálicas têm valores diferentes.'],
      rodas: ['Etapa 3 de 7', 'Escolha as rodas', 'No site oficial, a roda vem com a versão. Alguns kits de opcionais trocam por uma roda de liga leve.'],
      interior: ['Etapa 4 de 7', 'Conheça o interior', 'Estofado e painel de cada versão, como informa o site oficial. O interior não tem escolha de cor.'],
      opcionais: ['Etapa 5 de 7', 'Kits opcionais', 'Pacotes de itens com preço fechado. Marque o que quiser somar.'],
      acessorios: ['Etapa 6 de 7', 'Acessórios Mopar', 'Peças originais, com preço sugerido. Ao marcar, o carro gira até o ponto onde ela entra.'],
      resumo: ['Etapa 7 de 7', 'Seu ' + model().name, 'Confira a montagem e fale com a concessionária. Os valores precisam ser confirmados por ela.']
    }[id];
    const swap = () => {
      $('#p-kick').textContent = meta[0]; $('#p-title').textContent = meta[1]; $('#p-desc').textContent = meta[2];
      opts.innerHTML = R[id]();
      bind[id] && bind[id](opts);
      $('#p-scroll').scrollTop = 0;
      if (!REDUCED) gsap.fromTo([body.children[0], body.children[1], body.children[2], ...opts.children], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .55, ease: 'power3.out', stagger: .035 });
    };
    if (first || REDUCED) swap();
    else gsap.to(body, { opacity: 0, duration: .15, onComplete: () => { gsap.set(body, { opacity: 1 }); swap(); } });
    enter[id] && enter[id]();
  }

  /* ----- stage reactions por etapa ----- */
  const enter = {
    versao() { camReset(); rotateTo(GEO[S.model].hero); },
    cor() { camReset(); rotateTo(GEO[S.model].hero); },
    rodas() {
      gsap.to('#st-cap,#hint', { opacity: 0, duration: .4 });
      const w = GEO[S.model].wheel; const mob = MOBILE(); const st = $('#stage');
      rotateTo(w.f, .9);
      focusPx(w.cx - 70, w.cy - 20, mob ? 2.1 : 2.0, 0, 0);
    },
    interior() { rotateTo(GEO[S.model].hero, .6); setTimeout(showInterior, 350); gsap.to('#st-word span,#st-floor', { opacity: 0, duration: .5 }); },
    opcionais() { camReset(); rotateTo(GEO[S.model].hero); },
    acessorios() { camReset(); },
    resumo() { camReset(); rotateTo(GEO[S.model].hero); setTimeout(() => { const im = $('#sum-img'); if (im && STEPS[S.step].id === 'resumo') { tt.draw(); im.src = snapshot(); gsap.fromTo(im, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: .7, ease: 'power3.out' }); } }, REDUCED ? 100 : 1500); }
  };

  /* ----- renderers ----- */
  const R = {
    versao() {
      const m = model();
      return m.versions.map(v => {
        const chips = highlightsOf(v).map(t => `<span class="chip">${esc(t)}</span>`).join('');
        return `<button type="button" class="opt ${v.id === S.ver ? 'on' : ''}" data-v="${v.id}" aria-pressed="${v.id === S.ver}">
          <span class="chk"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <div class="v-top"><div><div class="v-n">${esc(v.name)}</div><div class="v-s">${esc([v.cab, v.engine].filter(Boolean).join(' · '))}</div></div>
          <div class="v-p"><span class="v-pl">Tabela</span>${money(v.price, true)}</div></div>
          <div class="chips">${chips}</div></button>`;
      }).join('') + `<p class="note">Valor de tabela do ano-modelo 2027, sem frete e sem as condições de oferta do site. Consulte a concessionária.</p>`;
    },
    cor() {
      const v = ver(); const c = color();
      const groups = ['Sólida', 'Metálica'].map(t => {
        const list = v.colors.filter(x => x.type === t); if (!list.length) return '';
        return `<p class="sec-t">${t}s</p><div class="cols">${list.map(x => `<button type="button" class="col ${x.code === S.color ? 'on' : ''}" data-c="${x.code}" aria-pressed="${x.code === S.color}" aria-label="${esc(x.name)}, ${x.price ? '+ ' + money(x.price) : 'sem custo'}">
          <i class="sw" style="background-image:url(assets/cars/${S.model}/${v.id}/${x.code}/swatch.webp);background-color:${x.hex}"></i><span>${esc(x.name)}</span><em>${x.price ? '+ ' + money(x.price, true) : 'Sem custo'}</em></button>`).join('')}</div>`;
      }).join('');
      return `<div class="col-big"><b id="col-name">${esc(c.name)}</b><span id="col-price">${c.price ? '+ ' + money(c.price) : 'Sem custo'}</span></div>` + groups;
    },
    rodas() {
      const m = model(); const v = ver(); const g = GEO[S.model];
      const cur = wheelCard(v, true);
      const kitW = v.kits.filter(k => k.items.some(it => /^rodas?/i.test(it)));
      let h = `<p class="sec-t">${kitW.length ? 'Disponíveis na versão ' + esc(v.name) : 'Roda da versão ' + esc(v.name)}</p><div class="wheels">` + cur + kitW.map(k => {
        const it = k.items.find(x => /^rodas?/i.test(x));
        return `<button type="button" class="wh ${S.kits.has(k.name) ? 'on' : ''}" data-kitw="${esc(k.name)}" aria-pressed="${S.kits.has(k.name)}">
          <div class="wh-i"><img src="assets/kits/${S.model}/${k.img}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
          <span class="tag">${S.kits.has(k.name) ? 'No seu carro' : '+ ' + money(k.price, true)}</span>
          <div class="wh-t"><b>${esc(clean(it))}</b><span>Do ${esc(k.name)}, que traz outros itens. ${S.kits.has(k.name) ? 'Toque para tirar.' : 'Toque para somar.'}</span></div></button>`;
      }).join('') + `</div>`;
      const others = m.versions.filter(x => x.id !== v.id && clean(x.wheel) !== clean(v.wheel));
      const uniq = []; others.forEach(x => { if (!uniq.find(u => clean(u.wheel) === clean(x.wheel))) uniq.push(x); });
      if (uniq.length) h += `<p class="sec-t">Rodas das outras versões</p><div class="wheels">${uniq.map(x => wheelCard(x, false, true)).join('')}</div><p class="note">Tocar em uma roda troca a versão, porque no site oficial ela é item de série.</p>`;
      return h;
    },
    interior() {
      const v = ver(); const s = v.series;
      const used = new Set();
      const pick = (re, max = 4, no) => s.filter(x => re.test(x) && !(no && no.test(x)) && x.length < 95 && !used.has(x)).slice(0, max).map(x => (used.add(x), x));
      const kitInt = kitsOn().flatMap(k => k.items.filter(x => /banco|couro|wireless|ar-condicionado|volante|apoio/i.test(x)));
      const seats = pick(/banco|estofad|vinil|couro|tecido|apoio de cabe|apoio de bra/i, 4, /volante/i);
      const tech = pick(/multim|central|tela|polegada|quadro|computador|wireless|usb|connect/i, 4);
      const comf = pick(/ar-condicionado|vidros|travas|dire[cç][aã]o|volante|porta-objetos|porta-copos|luz de leitura/i, 4);
      const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const f = (t, list, p) => list.length ? `<div class="fact">${icon(p)}<div><b>${t}</b><span>${list.map(x => esc(clean(x))).join('. ')}.</span></div></div>` : '';
      return `<div class="facts">
        ${f('Bancos e estofado', seats.length ? seats : ['Consulte o estofado da versão com a concessionária'], 'M6 4v9a3 3 0 003 3h6M6 13V8a2 2 0 012-2h1M18 20v-4M9 20v-4')}
        ${f('Painel e tecnologia', tech, 'M3 6h18v10H3zM8 20h8M12 16v4')}
        ${f('Conforto', comf, 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18')}
        ${kitInt.length ? f('Do kit escolhido', kitInt, 'M5 12.5l4.5 4.5L19 7.5') : ''}
      </div><p class="note">As fotos ao lado são do material oficial do modelo. Cada versão traz o acabamento descrito acima.</p>`;
    },
    opcionais() {
      const v = ver();
      if (!v.kits.length) return `<div class="fact"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5m0 3.5v.01M3 12a9 9 0 1018 0 9 9 0 00-18 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><div><b>Sem kits nesta versão</b><span>O site oficial não oferece kit opcional para a ${esc(model().name)} ${esc(v.name)}. Veja os acessórios na próxima etapa.</span></div></div>`;
      return v.kits.map(k => `<button type="button" class="opt kit ${S.kits.has(k.name) ? 'on' : ''}" data-k="${esc(k.name)}" aria-pressed="${S.kits.has(k.name)}">
        <div class="kit-i"><img src="assets/kits/${S.model}/${k.img}" alt="" loading="lazy"></div>
        <span class="chk"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <div class="kit-b"><div class="kit-h"><span class="kit-n">${esc(k.name)}</span><span class="v-p">+ ${money(k.price, true)}</span></div>
        <ul>${k.items.map(x => `<li>${esc(clean(x))}</li>`).join('')}</ul></div></button>`).join('');
    },
    acessorios() {
      const v = ver();
      const cats = ['Todos', ...new Set(v.acc.map(a => a.cat))];
      const list = v.acc.filter(a => S.facet === 'Todos' || a.cat === S.facet);
      return `<div class="facets" role="group" aria-label="Filtrar por categoria">${cats.map(c => `<button type="button" class="facet ${c === S.facet ? 'on' : ''}" data-f="${esc(c)}" aria-pressed="${c === S.facet}">${esc(c)}</button>`).join('')}</div>
      <div class="accs">${list.map(a => `<button type="button" class="opt ac ${S.acc.has(a.pn) ? 'on' : ''}" data-a="${a.pn}" aria-pressed="${S.acc.has(a.pn)}">
        <div class="ac-i"><img src="assets/acc/${S.model}/${a.pn}.jpg" alt="" loading="lazy">${window.FiatStickers && FiatStickers.has(S.model, a.pn, S.ver) ? '<span class="onc">Aparece no carro</span>' : ''}<span class="add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></span></div>
        <div class="ac-b"><span class="ac-n">${esc(a.name)}</span><span class="ac-p">${money(a.price)}</span><span class="pn">PN ${a.pn}</span></div></button>`).join('')}</div>
      <p class="note">Preço sugerido pelo site oficial. Condições comerciais e mão de obra são validadas pela concessionária.</p>`;
    },
    resumo() {
      const v = ver(), c = color(); const ks = kitsOn(), as = accOn();
      const line = (a, b, s, cls = '') => `<div class="ln ${cls}"><span>${a}${s ? `<small>${s}</small>` : ''}</span><b>${b}</b></div>`;
      let lines = line(`${esc(model().name)} ${esc(v.name)}`, money(v.price), esc([v.cab, v.engine, '2027'].filter(Boolean).join(' · ')));
      lines += line(`Cor ${esc(c.name)}`, c.price ? money(c.price) : 'Sem custo', esc(c.type));
      ks.forEach(k => lines += line(esc(k.name), money(k.price), 'Kit opcional'));
      as.forEach(a => lines += line(esc(a.name), money(a.price), (window.FiatStickers && FiatStickers.has(S.model, a.pn, S.ver) ? 'Aplicado no carro · ' : '') + 'Acessório Mopar · preço sugerido'));
      lines += line('Placa <b id="sum-plate" style="font-weight:600">' + esc(plateText()) + '</b>', 'Incluída', S.plate && S.plate !== plateDefault() ? 'Texto personalizado, só no visual do conceito' : 'Padrão do modelo');
      lines += `<div class="ln ln-t"><span>Total estimado</span><b id="sum-total">${money(total())}</b></div>`;
      return `<div class="sum">
        <div class="sum-car"><img id="sum-img" alt="Seu ${esc(model().name)} montado" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></div>
        <div class="sum-lines">${lines}</div>
        <div class="cta">
          <button type="button" class="btn wa" id="wa"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 00-8.5 14.9L2 22l5.25-1.4A9.9 9.9 0 1012.04 2zm5.8 14c-.25.7-1.45 1.33-2 1.4-.53.07-1.2.1-1.93-.12a17.4 17.4 0 01-1.75-.65c-3.07-1.33-5.07-4.43-5.22-4.63-.15-.2-1.25-1.67-1.25-3.17s.8-2.25 1.07-2.55c.28-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.85 2.07.93 2.22.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.32.38-.45.5-.15.15-.3.3-.13.6.17.3.77 1.27 1.65 2.05 1.13 1 2.1 1.32 2.4 1.47.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.82 2.02.97.3.15.5.22.57.35.08.12.08.72-.17 1.42z"/></svg>Falar com a concessionária</button>
          <div class="cta-row"><button type="button" class="btn line" id="plate-edit">Escrever na placa</button><button type="button" class="btn line" id="copy">Copiar resumo</button><a class="btn line" href="https://${S.model}.fiat.com.br/monte.html" target="_blank" rel="noopener">Ver no site oficial</a></div>
        </div>
        <details class="series"><summary>Itens de série da versão</summary><ul>${v.series.map(x => `<li>${esc(clean(x))}</li>`).join('')}</ul></details>
        <p class="fine">Valores de tabela do site oficial da Fiat em ${D.asOf}, ano-modelo 2027. Não incluem frete, emplacamento nem condições de oferta. Preço sugerido de acessórios e mão de obra devem ser validados com a concessionária. Este conceito não gera pedido.</p>
      </div>`;
    }
  };

  function highlightsOf(v) {
    const out = []; const s = v.series.join(' | ');
    const w = clean(v.wheel);
    const wm = w.match(/(liga leve|a[cç]o|esportivas?)[^+]*?(\d{2})\s*["']/i) || w.match(/(\d{2})["']/);
    if (w) out.push(/liga/i.test(w) ? `Liga leve ${(w.match(/(\d{2})\s*["']/) || [])[1] || ''}"`.replace(' "', '') : /abarth/i.test(w) ? 'Rodas Abarth 18"' : 'Roda de aço');
    const mm = s.match(/multim[ií]dia[^|]*?(\d[\d,.]*)\s*(?:["']|pol)/i); if (mm) out.push(`Multimídia ${mm[1]}"`); else if (/multim/i.test(s)) out.push('Central multimídia');
    if (/far[oó]is em LED|full led|farol.*led/i.test(s)) out.push('Faróis LED');
    if (/ar-condicionado/i.test(s)) out.push('Ar-condicionado');
    if (/c[aâ]mera de r/i.test(s)) out.push('Câmera de ré');
    if (/turbo/i.test(v.engine)) out.push('Turbo');
    if (/sensor de estacionamento/i.test(s)) out.push('Sensor de estacionamento');
    return out.slice(0, 4);
  }

  function wheelBox(m) {
    const w = GEO[m].wheel; const bw = w.r * 3.1, bh = bw * 0.82;
    const x = Math.min(Math.max(w.cx - bw / 2, 0), 1182 - bw), y = Math.min(Math.max(w.cy - bh / 2, 0), 665 - bh);
    return { bw, bh, x, y };
  }
  function wheelCard(v, current, asButton) {
    const b = wheelBox(S.model); const col = v.colors.find(c => c.code === S.color) || v.colors[0];
    const f = GEO[S.model].wheel.f;
    const url = `assets/cars/${S.model}/${v.id}/${col.code}/${String(f).padStart(2, '0')}.webp`;
    const size = 100 * 1182 / b.bw;
    const px = b.x / (1182 - b.bw) * 100, py = b.y / (665 - b.bh) * 100;
    const inner = `<div class="wh-i"><i style="background-image:url(${url});background-size:${size}% auto;background-position:${px}% ${py}%"></i></div>
      <span class="tag">${current ? 'No seu carro' : esc(v.name + (v.cab ? ' ' + v.cab.replace('Cabine ', 'CD ').replace('CD Plus', 'CP') : ''))}</span>
      <div class="wh-t"><b>${esc(clean(v.wheel) || 'Roda de série')}</b><span>${current ? 'Item de série da versão ' + esc(v.name) : 'Série da ' + esc(model().name) + ' ' + esc(v.name) + ' · ' + money(v.price, true)}</span></div>`;
    if (current) return `<div class="wh on">${inner}</div>`;
    return `<button type="button" class="wh" data-vw="${v.id}">${inner}</button>`;
  }

  /* ----- bindings por etapa ----- */
  const bind = {
    versao(el) { el.onclick = e => { const b = e.target.closest('[data-v]'); if (b) changeVersion(b.dataset.v); }; },
    cor(el) { el.onclick = e => { const b = e.target.closest('[data-c]'); if (b) changeColor(b.dataset.c); }; },
    rodas(el) {
      el.onclick = e => {
        const k = e.target.closest('[data-kitw]'); const vw = e.target.closest('[data-vw]');
        if (k) { toggleKit(k.dataset.kitw); renderStep(); }
        else if (vw) { changeVersion(vw.dataset.vw, { keepStep: true }); }
      };
    },
    opcionais(el) { el.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { toggleKit(b.dataset.k); b.classList.toggle('on', S.kits.has(b.dataset.k)); b.setAttribute('aria-pressed', S.kits.has(b.dataset.k)); } }; },
    acessorios(el) {
      el.onclick = e => {
        const f = e.target.closest('[data-f]');
        if (f) { S.facet = f.dataset.f; el.innerHTML = R.acessorios(); bind.acessorios(el); gsap.fromTo($$('.ac', el), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, stagger: .02, ease: 'power3.out' }); return; }
        const b = e.target.closest('[data-a]'); if (b) toggleAcc(b.dataset.a, b);
      };
    },
    resumo(el) {
      $('#wa', el).onclick = openWhatsApp;
      $('#plate-edit', el).onclick = () => { const i = $('#plate-in'); i.focus(); i.select(); };
      $('#copy', el).onclick = async () => { try { await navigator.clipboard.writeText(summaryText()); toast('Resumo copiado'); } catch (e) { toast('Não foi possível copiar'); } };
    }
  };

  /* ---------- ações ---------- */
  async function changeVersion(id, opt = {}) {
    if (id === S.ver) return;
    const m = model(); const nv = m.versions.find(v => v.id === id);
    const prev = color();
    let nc = nv.colors.find(c => c.name === prev.name);
    let msg = '';
    if (!nc) { nc = nv.colors[0]; msg = `A cor ${prev.name} não existe nesta versão. Trocamos para ${nc.name}.`; }
    // kits e acessórios que existem na nova versão
    const keepK = new Set(); S.kits.forEach(n => { if (nv.kits.find(k => k.name === n)) keepK.add(n); });
    const dropped = (S.kits.size - keepK.size) + [...S.acc.keys()].filter(pn => !nv.acc.find(a => a.pn === pn)).length;
    S.kits = keepK; const na = new Map(); S.acc.forEach((v, pn) => { if (nv.acc.find(a => a.pn === pn)) na.set(pn, v); }); S.acc = na;
    S.ver = id; S.color = nc.code; applyPlate(); restoreStickers();
    if (dropped) msg = (msg ? msg + ' ' : '') + 'Alguns itens escolhidos não existem nesta versão e saíram.';
    setCap(); renderTotal(); renderDock(); paintTint(nc.hex);
    hideCallout();
    await tt.setSet(setKey(), { dir: 1, dur: 1.15 });
    if (opt.keepStep || S.step !== 0) { renderStep(); } else { const opts = $('#p-opts'); $$('.opt', opts).forEach(b => { const on = b.dataset.v === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
    if (msg) toast(msg);
  }
  async function changeColor(code) {
    if (code === S.color) return;
    const c = ver().colors.find(x => x.code === code); S.color = code;
    setCap(); renderTotal(); paintTint(c.hex);
    $$('.col').forEach(b => { const on = b.dataset.c === code; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const cn = $('#col-name'), cp = $('#col-price');
    if (cn) { gsap.fromTo([cn, cp], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' }); cn.textContent = c.name; cp.textContent = c.price ? '+ ' + money(c.price) : 'Sem custo'; }
    await tt.setSet(setKey(), { dir: 0, dur: 1.0 });
  }
  function toggleKit(name) {
    if (S.kits.has(name)) S.kits.delete(name); else S.kits.add(name);
    renderTotal();
  }
  function toggleAcc(pn, btn) {
    const a = ver().acc.find(x => x.pn === pn);
    const on = !S.acc.has(pn);
    if (on) S.acc.set(pn, true); else S.acc.delete(pn);
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
    renderTotal(); renderDock();
    if (window.FiatStickers && FiatStickers.has(S.model, pn, S.ver)) { stickerToggle(a, on); return; }
    if (!on) { hideCallout(); camReset(); return; }
    const g = GEO[S.model]; const zn = zoneOf(a.name, S.model); const mob = MOBILE();
    hideCallout(true);
    if (zn === 'cabin') {
      camReset(); rotateTo(g.hero, .8);
      showCallout(a, 'right');
      return;
    }
    const z = g.zones[zn] || g.zones.rear;
    const cr = g.crop; const nx = (z.x - cr[0]) / cr[2], ny = (z.y - cr[1]) / cr[3];
    const side = nx > 0.5 ? 'left' : 'right';
    const zoom = mob ? 1.5 : 1.55;
    rotateTo(z.f, .9, () => {});
    focusPx(z.x, z.y, zoom, (side === 'left' ? 1 : -1) * (mob ? 0 : $('#stage').clientWidth * 0.1), 0);
    showHot(nx, ny, z.f);
    showCallout(a, side);
    setTimeout(updateHot, 1300);
  }

  async function stickerToggle(a, on) {
    const pn = a.pn; hideCallout(true);
    if (on) {
      const st = await FiatStickers.add(tt, S.model, pn);
      const fo = FiatStickers.focus(S.model, pn);
      gsap.killTweensOf(st);
      if (fo) { rotateTo(fo[0], .9); focusPx(fo[1], fo[2], MOBILE() ? fo[3] * .85 : fo[3], 0, 0); }
      gsap.to(st, { a: 1, duration: REDUCED ? .01 : .9, delay: REDUCED ? 0 : .5, ease: 'power2.out', onUpdate: () => tt.poke() });
      showCallout(a, 'right');
    } else {
      const st = FiatStickers.active.get(pn);
      if (st) gsap.to(st, { a: 0, duration: REDUCED ? .01 : .5, ease: 'power2.in', onUpdate: () => tt.poke(), onComplete: () => { FiatStickers.active.delete(pn); FiatStickers.remove(pn); tt.poke(); } });
      camReset();
    }
  }
  function restoreStickers() {
    if (!window.FiatStickers) return;
    FiatStickers.clear(); if (!tt) return;
    accOn().forEach(a => { if (FiatStickers.has(S.model, a.pn, S.ver)) FiatStickers.add(tt, S.model, a.pn).then(st => { st.a = 1; tt.poke(); }); });
    FiatStickers.bind(tt, S.model);
  }
  function renderDock() {
    const d = $('#dock'); const as = accOn();
    const shown = as.slice(-4);
    const have = new Set($$('.dk', d).map(x => x.dataset.pn));
    const want = new Set(shown.map(a => a.pn));
    $$('.dk', d).forEach(x => { if (!want.has(x.dataset.pn)) { gsap.to(x, { scale: 0, duration: .25, onComplete: () => x.remove() }); } });
    shown.forEach(a => {
      if (have.has(a.pn)) return;
      const el = document.createElement('div'); el.className = 'dk'; el.dataset.pn = a.pn; el.title = a.name;
      el.innerHTML = `<img src="assets/acc/${S.model}/${a.pn}.jpg" alt="${esc(a.name)}">`;
      d.insertBefore(el, $('.dk-more', d));
      gsap.fromTo(el, { scale: 0, y: 14 }, { scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)' });
    });
    let more = $('.dk-more', d);
    if (!more) { more = document.createElement('div'); more.className = 'dk-more'; d.appendChild(more); }
    more.style.display = as.length > 4 ? 'grid' : 'none'; more.textContent = '+' + (as.length - 4);
  }
  // garante o contador
  (function () { const d = $('#dock'); const more = document.createElement('div'); more.className = 'dk-more'; more.style.display = 'none'; d.appendChild(more); })();

  let shownTotal = 0;
  function renderTotal(instant) {
    const to = total(); const el = $('#total-v');
    if (instant || REDUCED) { shownTotal = to; el.textContent = money0(to); return; }
    const o = { v: shownTotal };
    gsap.killTweensOf(o); if (renderTotal._t) renderTotal._t.kill();
    renderTotal._t = gsap.to(o, { v: to, duration: .7, ease: 'power3.out', onUpdate() { shownTotal = o.v; el.textContent = money0(o.v); }, onComplete() { shownTotal = to; el.textContent = money0(to); } });
    const st = $('#sum-total'); if (st) st.textContent = money(to);
  }

  function snapshot() {
    try {
      const p0 = tt.project(0, 0), p1 = tt.project(1, 1); const d = tt.dpr;
      const pad = 10;
      const x = Math.max(0, (p0.x - pad) * d), y = Math.max(0, (p0.y - pad) * d);
      const w = Math.min(tt.cv.width - x, (p1.x - p0.x + pad * 2) * d), h = Math.min(tt.cv.height - y, (p1.y - p0.y + pad * 2) * d);
      const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
      c.getContext('2d').drawImage(tt.cv, x, y, w, h, 0, 0, c.width, c.height);
      const im = $('#sum-img'); if (im) im.style.setProperty('--sa', (w / h).toFixed(3));
      return c.toDataURL('image/png');
    } catch (e) { return ''; }
  }

  function summaryText() {
    const v = ver(), c = color();
    const L = [`*${model().name} ${v.name}* ${[v.cab, v.engine, '2027'].filter(Boolean).join(' · ')}`, `Versão: ${money(v.price)}`, `Cor: ${c.name} (${c.price ? money(c.price) : 'sem custo'})`];
    const ks = kitsOn(); if (ks.length) L.push('Kits: ' + ks.map(k => `${k.name} (${money(k.price)})`).join('; '));
    const as = accOn(); if (as.length) L.push('Acessórios: ' + as.map(a => `${a.name} (${money(a.price)})`).join('; '));
    L.push(`Placa: ${plateText()}${S.plate && S.plate !== plateDefault() ? ' (personalizada)' : ''}`);
    L.push(`Total estimado: ${money(total())}`);
    L.push(`Valores de tabela do site oficial em ${D.asOf}; acessórios com preço sugerido. Preciso confirmar com vocês.`);
    return L.join('\n');
  }
  function openWhatsApp() {
    const num = String(CFG.whatsappNumber || '').replace(/\D/g, '');
    const text = encodeURIComponent((CFG.whatsappIntro || 'Olá!') + '\n\n' + summaryText());
    const url = num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener');
  }

  /* ---------- placa personalizada ---------- */
  const plateDefault = () => model().name.toUpperCase();
  const plateText = () => S.plate || plateDefault();
  function makePlateTex(text) {
    const W = 512, H = 166, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#f7f7f3'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, '#2f54b8'); g.addColorStop(1, '#1c3b94');
    x.fillStyle = g; x.fillRect(0, 0, W, 40);
    x.fillStyle = '#17a34a'; x.fillRect(24, 7, 36, 25);
    x.fillStyle = '#ffd400'; x.beginPath(); x.moveTo(42, 10); x.lineTo(57, 19.5); x.lineTo(42, 29); x.lineTo(27, 19.5); x.closePath(); x.fill();
    x.fillStyle = '#1f3f9e'; x.beginPath(); x.arc(42, 19.5, 6.5, 0, 6.3); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 25px FuturaCond, Futura, Arial Narrow, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '7px';
    x.fillText('BRASIL', W / 2 + 4, 21);
    x.font = '700 15px FuturaCond, Arial Narrow, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '1px';
    x.textAlign = 'right'; x.fillText('MERCOSUL', W - 24, 21); x.textAlign = 'center';
    let size = 112; const maxW = W - 64;
    const sp = text.length > 6 ? 5 : 9;
    const set = s => { x.font = `700 ${s}px FuturaCond, Futura, Arial Narrow, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = sp + 'px'; };
    set(size); while (x.measureText(text).width > maxW && size > 40) { size -= 4; set(size); }
    const cy = 40 + (H - 40) / 2 + 6;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.fillText(text, W / 2 + 2 + sp / 2, cy + 2);
    x.fillStyle = '#26262c'; x.fillText(text, W / 2 + sp / 2, cy);
    return c;
  }
  function applyPlate() {
    if (!tt) return;
    tt.plateData = (window.FIAT_PLATES && FIAT_PLATES[S.model] && FIAT_PLATES[S.model][S.ver]) || null;
    tt.plate = S.plate && S.plate !== plateDefault() ? { tex: makePlateTex(S.plate) } : null;
    tt.poke();
  }
  let plateTimer = 0;
  function plateFocus() {
    if (!tt || STEPS[S.step].id === 'interior') return;
    hideCallout(true);
    const g = GEO[S.model]; const arr = FIAT_PLATES[S.model][S.ver]; const e = arr && arr[g.rear];
    if (!e) return;
    S.plateFocused = true; gsap.to('#st-cap,#hint', { opacity: 0, duration: .35 });
    const cx = e.q.reduce((s, p) => s + p[0], 0) / 4, cy = e.q.reduce((s, p) => s + p[1], 0) / 4;
    rotateTo(g.rear, .9);
    focusPx(cx, cy, MOBILE() ? 2.7 : 3.0, 0, 0);
  }
  function plateReturn() {
    if (!S.plateFocused) return; S.plateFocused = false;
    const id = STEPS[S.step].id;
    if (id !== 'rodas') gsap.to('#st-cap', { opacity: 1, duration: .5 });
    if (enter[id] && id !== 'interior' && id !== 'acessorios') enter[id](); else camReset();
  }
  function wirePlate() {
    const inp = $('#plate-in'); if (!inp || inp._w) return; inp._w = true;
    inp.addEventListener('focus', () => { plateFocus(); clearTimeout(plateTimer); });
    inp.addEventListener('input', () => {
      const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (inp.value !== v) inp.value = v;
      S.plate = v; applyPlate(); setPlateLine();
      if (!S.plateFocused) plateFocus();
      clearTimeout(plateTimer); plateTimer = setTimeout(() => { plateReturn(); }, 3200);
    });
    inp.addEventListener('blur', () => { clearTimeout(plateTimer); plateTimer = setTimeout(plateReturn, 500); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
    $('#plate-ui').addEventListener('pointerdown', e => e.stopPropagation());
  }
  function setPlateLine() { const el = $('#sum-plate'); if (el) { el.textContent = plateText(); } }

  /* ---------- init ---------- */
  function onResize() {
    if (tt && !$('#build').hidden) { layoutStage(); }
    if (!$('#hero').hidden && heroTT.running !== undefined) heroLayout();
  }
  let rzT; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(onResize, 120); });

  async function init() {
    buildHero();
    const bar = $('.pre-bar i'), num = $('#pre-n');
    const SPLASH_MS = REDUCED ? 600 : 3000, T0 = performance.now();
    let real = 0.05, shown = 0, raf;
    const tick = () => {
      const tp = Math.min(1, (performance.now() - T0) / SPLASH_MS);
      const ease = 1 - Math.pow(1 - tp, 2.2);
      shown = Math.min(ease, real);
      num.textContent = Math.round(shown * 100); bar.style.transform = `scaleX(${shown})`;
      if (shown < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    await preloadFonts();
    real = 0.2;
    await startHero(p => { real = 0.2 + p * 0.7; });
    real = 1;
    heroLoop(); wireHeroScrub();
    await new Promise(r => setTimeout(r, Math.max(0, SPLASH_MS - (performance.now() - T0)) + (REDUCED ? 0 : 150)));
    cancelAnimationFrame(raf); num.textContent = 100; bar.style.transform = 'scaleX(1)';
    document.body.classList.remove('is-loading');
    if (!REDUCED) {
      gsap.from('.hero-head > *', { y: 30, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, delay: .15 });
      gsap.from('.card', { opacity: 0, y: 40, duration: 1, ease: 'power3.out', stagger: .12, delay: .2 });
      gsap.from('.c-name', { yPercent: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, delay: .35 });
    }
    inited = true;
    window.__fiat = { unproject(x, y) { const g = GEO[S.model].crop; const c = tt.cam; const s = tt.base() * c.z; const cx = tt.W / 2 + c.ox, cy = tt.H / 2 + c.oy; return { x: g[0] + (c.fx + (x - cx) / (g[2] * s)) * g[2], y: g[1] + (c.fy + (y - cy) / (g[3] * s)) * g[3] }; }, S, get tt() { return tt; }, pickModel, goStep, rotateTo, changeColor, changeVersion, toggleAcc, GEO, camTo, focusPx, camReset };
  }
  init();
})();
