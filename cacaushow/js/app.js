/* Cacau Show · montador de presentes (conceito de design) */
(function () {
  const A = window.CSART, FX = window.CSFX, CFG = window.CACAU_CONFIG || {};
  const CANDIES = window.CS_CANDIES, GIFTS = window.CS_GIFTS;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MQ = matchMedia('(max-width:820px),(max-aspect-ratio:4/5)');
  const fmt = (n) => 'R$ ' + n.toFixed(2).replace('.', ',');
  const esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const byId = {}; CANDIES.forEach((c) => { byId[c.id] = c; });
  const LINES = ['Trufas Cacau Show', 'laCreme', 'Dreams e Artesanais', 'Bless Zero', 'Bendito Cacao'].filter((l) => CANDIES.some((c) => c.line === l));
  const GIFT_LIST = [
    { id: 'urso-marrom', h: 400 }, { id: 'urso-laco', h: 400 }, { id: 'caneca-rosa', h: 320 }, { id: 'chaveiro-trufa', h: 360 }, { id: 'vaquinha', h: 340 }
  ];
  const SHAPES = [{ id: 'rect', name: 'Retangular' }, { id: 'heart', name: 'Coração' }, { id: 'circle', name: 'Redonda' }];
  const SIZES = ['P', 'M', 'G'];
  const STEPS = {
    box: [{ k: 'caixa', n: 'Caixa' }, { k: 'bombons', n: 'Bombons' }, { k: 'embalagem', n: 'Embalagem' }, { k: 'cartao', n: 'Cartão' }, { k: 'nota', n: 'Nota' }],
    egg: [{ k: 'casca', n: 'Casca' }, { k: 'recheio', n: 'Recheio' }, { k: 'cobertura', n: 'Coberturas' }, { k: 'brinde', n: 'Brinde' }, { k: 'embalagem', n: 'Embalagem' }, { k: 'cartao', n: 'Cartão' }, { k: 'nota', n: 'Nota' }]
  };
  const CLOSED_KEYS = ['embalagem', 'cartao', 'nota'];

  const fresh = (kind) => ({
    kind, step: 0, shape: 'rect', size: 'M', boxColor: 'choc', fill: [], paper: 'nenhum', tab: LINES[0],
    ribbon: { style: 'largo', color: 'ouro' }, card: { on: true, style: 'creme', to: '', msg: '', from: '' },
    egg: { shell: 'leite', size: 'M', fill: 'brigadeiro', sprinkle: 'nenhum', gift: null }
  });
  let S = fresh('box'), L = null, K = 1, closedShown = false, busy = false;
  const cEls = [];
  const el = {
    stage: $('#stage'), obj: $('#obj'), base: $('#L-base'), cand: $('#L-cand'), lid: $('#L-lid'), paper: $('#L-paper'), rib: $('#L-rib'), gift: $('#L-gift'), card: $('#L-card'),
    pbody: $('#pbody'), pnav: $('#pnav'), hint: $('#hint'), steps: $('#steps'), stepNow: $('#stepNow'), toast: $('#toast'), panel: $('#panel')
  };
  $('#shadow').remove();
  const stepKey = () => STEPS[S.kind][S.step].k;
  const eggSize = () => (S.kind === 'egg' ? S.egg.size : S.size);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- toast e hint ---------- */
  let tt = 0;
  function toast(m) { el.toast.textContent = m; el.toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.toast.classList.remove('on'), 2400); }
  function hint(m) { if (!m) { el.hint.classList.remove('on'); return; } el.hint.textContent = m; el.hint.classList.add('on'); }

  /* ---------- layout ---------- */
  const layCache = {};
  function getLayout(kind, shape, size) { const k = kind + shape + size; return layCache[k] || (layCache[k] = A.layout(kind, shape, size)); }
  function fit() {
    if (!L) return;
    const mob = MQ.matches, st = el.stage, hh = mob ? 56 : 72;
    const aw = st.clientWidth, ah = st.clientHeight - hh - (mob ? 14 : 44);
    K = Math.min(aw / L.VW, ah / L.VH) * (mob ? 1.04 : 1);
    el.obj.style.left = aw / 2 + 'px'; el.obj.style.top = hh + ah / 2 + (mob ? 0 : -4) + 'px';
    el.obj.style.transform = 'translate(-50%,-50%) scale(' + K + ')';
    FX.size();
  }
  addEventListener('resize', () => { fit(); });
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(el.stage);

  /* ---------- renderização das camadas ---------- */
  function sizeLayers() {
    el.obj.style.width = L.VW + 'px'; el.obj.style.height = L.VH + 'px';
    [el.base, el.cand, el.lid, el.paper, el.rib, el.gift, el.card].forEach((e) => { e.style.width = L.VW + 'px'; e.style.height = L.VH + 'px'; });
  }
  function renderBase() { el.base.innerHTML = A.baseSVG(L, S); }
  function renderLid() { el.lid.innerHTML = A.lidSVG(L, S); }
  function renderPaper() { el.paper.innerHTML = A.paperSVG(L, S); }
  function renderRib() { el.rib.innerHTML = A.ribbonSVG(L, S); }
  function renderTop() { renderLid(); renderPaper(); renderRib(); }

  function cardPos() {
    if (L.kind === 'egg') return { x: L.cx + L.egg.a * 0.86, y: L.egg.cy + L.egg.b * 0.5 };
    return { x: L.cx + L.bw * 0.3, y: L.cy + L.bh * 0.28 };
  }
  function renderCard(anim) {
    const show = S.card.on && CLOSED_KEYS.indexOf(stepKey()) >= 1 && closedShown;
    const wasShown = !!el.card.firstChild;
    if (!show) { if (wasShown && anim) gsap.to(el.card.firstChild, { opacity: 0, y: '+=30', duration: 0.3, onComplete: () => { el.card.innerHTML = ''; } }); else el.card.innerHTML = ''; return; }
    const p = cardPos();
    if (!wasShown) {
      el.card.innerHTML = '<div class="gcw">' + A.cardHTML(S.card) + '</div>';
      const w = el.card.firstChild;
      gsap.set(w, { x: p.x, y: p.y, xPercent: -50, yPercent: -50, rotation: 6 });
      if (anim && !reduce) gsap.fromTo(w, { y: p.y - 260, rotation: -24, opacity: 0, scale: 1.1 }, { y: p.y, rotation: 6, opacity: 1, scale: 1, duration: 0.8, ease: 'elastic.out(1,.55)' });
    } else el.card.firstChild.innerHTML = A.cardHTML(S.card);
    $$('.card-prev').forEach((c) => { c.innerHTML = A.cardHTML(S.card); });
  }
  function giftData(id) { return GIFTS[id]; }
  function renderGift(anim) {
    const g = S.kind === 'egg' && S.egg.gift;
    if (!g) { el.gift.innerHTML = ''; return; }
    const d = giftData(g), cfg = GIFT_LIST.find((x) => x.id === g), h = cfg.h * L.gk, w = h * d.ar;
    const gx = L.gx, gy = L.gy;
    el.gift.innerHTML = '<img src="assets/gift/' + g + '.webp" alt="' + esc(d.name) + '" draggable="false" style="position:absolute;left:0;top:0;width:' + w + 'px;height:' + h + 'px;filter:drop-shadow(0 22px 18px rgba(0,0,0,.5))">';
    const im = el.gift.firstChild;
    gsap.set(im, { x: gx - w / 2, y: gy - h / 2, rotation: -7, transformOrigin: '50% 90%' });
    if (anim && !reduce) gsap.fromTo(im, { scale: 0.4, y: gy - h / 2 + 90, opacity: 0 }, { scale: 1, y: gy - h / 2, opacity: 1, duration: 0.7, ease: 'back.out(1.6)' });
  }

  /* ---------- bombons na caixa ---------- */
  function mkCandy(i, cid) {
    const c = byId[cid], q = L.slots[i];
    const w = L.PW * 1.05, h = w / c.ar;
    const d = document.createElement('div'); d.className = 'cd'; d.dataset.i = i; d.dataset.c = cid;
    d.style.width = w + 'px'; d.style.height = h + 'px';
    d.innerHTML = '<i class="sh"></i><img src="assets/candy/' + cid + '.webp" alt="' + esc(c.name) + '" draggable="false">';
    el.cand.appendChild(d);
    gsap.set(d, { x: q.x - w / 2, y: q.y - h / 2, rotation: q.rot + ((i * 37) % 7 - 3) * 0.6, transformOrigin: '50% 50%' });
    d._w = w; d._h = h; cEls[i] = d; return d;
  }
  function slotG(i) { return $('.sl[data-i="' + i + '"]', el.base); }
  function pressCup(i) {
    const g = slotG(i); if (!g) return; const s = $('.sli', g); if (!s) return;
    gsap.fromTo(s, { scale: 1, transformOrigin: '50% 50%' }, { scale: 0.93, duration: 0.09, yoy: 1, yoyo: true, repeat: 1, ease: 'power2.out' });
  }
  function localToStage(x, y) {
    const r = el.obj.getBoundingClientRect(), s = el.stage.getBoundingClientRect();
    return { x: r.left - s.left + x * K, y: r.top - s.top + y * K };
  }
  function land(i) {
    const q = L.slots[i]; const p = localToStage(q.x, q.y + 8);
    FX.burst(p.x, p.y, 14, clamp(K * 1.2, 0.7, 1.4)); FX.sfx.land(); pressCup(i);
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  }
  function placeAnim(i, cid, from) {
    const d = mkCandy(i, cid), q = L.slots[i];
    const w = d._w, h = d._h, rot = q.rot + ((i * 37) % 7 - 3) * 0.6;
    if (reduce) { land(i); return; }
    from = from || { x: L.cx, y: L.VH + 80 };
    const sh = $('.sh', d);
    gsap.set(d, { zIndex: 5 });
    const tl = gsap.timeline();
    tl.fromTo(d, { x: from.x - w / 2, y: from.y - h / 2, rotation: rot + rand(-26, 26) }, { x: q.x - w / 2, y: q.y - h / 2, rotation: rot, duration: 0.36, ease: 'power3.in' }, 0);
    tl.fromTo(d, { scale: 1.5 }, { scale: 0.9, duration: 0.36, ease: 'power2.in' }, 0);
    tl.fromTo(sh, { opacity: 0.1, scaleX: 1.5 }, { opacity: 0.85, scaleX: 1, duration: 0.36, ease: 'power2.in' }, 0);
    tl.call(() => land(i), null, 0.36);
    tl.to(d, { scale: 1, duration: 0.6, ease: 'elastic.out(1.15,.4)' }, 0.36);
    tl.set(d, { zIndex: 0 });
  }
  function removeAnim(i, withFx) {
    const d = cEls[i]; if (!d) return; cEls[i] = null;
    const q = L.slots[i];
    if (withFx) { const p = localToStage(q.x, q.y); FX.burst(p.x, p.y, 8, 0.7); FX.sfx.pop(); }
    gsap.to(d, { scale: 0, opacity: 0, rotation: '+=40', y: '-=50', duration: 0.28, ease: 'back.in(2)', onComplete: () => d.remove() });
  }
  function setSlot(i, cid, from) {
    if (S.fill[i]) removeAnim(i, false);
    S.fill[i] = cid; placeAnim(i, cid, from); afterFillChange();
  }
  function clearSlot(i, fx) { if (!S.fill[i]) return; S.fill[i] = null; removeAnim(i, fx); afterFillChange(); }
  function firstEmpty() { for (let i = 0; i < L.slots.length; i++) if (!S.fill[i]) return i; return -1; }
  function filled() { let n = 0; for (let i = 0; i < L.slots.length; i++) if (S.fill[i]) n++; return n; }
  function afterFillChange() {
    updateCounter();
    const full = filled() === L.slots.length;
    hint(full ? 'Tudo encaixado. Pode continuar.' : '');
    if (full) { setTimeout(() => hint(''), 2200); }
  }
  function updateCounter() {
    const n = filled(), tot = L.slots.length, c = $('.cnt');
    if (c) { $('b', c).textContent = n + '/' + tot; $('.bar i', c).style.width = (n / tot) * 100 + '%'; $('.cs', c).textContent = fmt(sumPrice()); }
    const nx = $('#nxt'); if (nx) nx.disabled = n < tot && (stepKey() === 'bombons' || stepKey() === 'cobertura' ? S.kind === 'box' : false);
    const cnt = {}; S.fill.forEach((id) => { if (id) cnt[id] = (cnt[id] || 0) + 1; });
    $$('.chip').forEach((ch) => { const k = cnt[ch.dataset.cid] || 0; ch.classList.toggle('has', k > 0); $('.n', ch).textContent = k; });
  }
  function sumPrice() { let t = 0; S.fill.forEach((id) => { if (id) t += byId[id].price; }); return Math.round(t * 100) / 100; }

  function fillRandom() {
    const empties = []; for (let i = 0; i < L.slots.length; i++) if (!S.fill[i]) empties.push(i);
    if (!empties.length) { toast('A caixa já está cheia.'); return; }
    const pool = CANDIES.filter((c) => (S.tab ? true : true));
    const pickPool = LINES.indexOf(S.tab) >= 0 && Math.random() < 0.0 ? CANDIES.filter((c) => c.line === S.tab) : pool;
    const used = S.fill.filter(Boolean); const deck = pickPool.slice().sort(() => Math.random() - 0.5);
    empties.forEach((i, k) => {
      const c = deck[(k + used.length) % deck.length];
      setTimeout(() => setSlot(i, c.id, { x: L.cx + rand(-120, 120), y: L.VH + 60 }), k * 110);
    });
  }
  function clearAll() {
    let k = 0;
    for (let i = 0; i < L.slots.length; i++) if (S.fill[i]) { const ii = i; setTimeout(() => clearSlot(ii, true), k++ * 60); }
  }

  /* ---------- arrastar ---------- */
  let drag = null, hot = -1;
  const toLocal = (cx, cy) => { const r = el.obj.getBoundingClientRect(); return { x: (cx - r.left) / K, y: (cy - r.top) / K }; };
  function setHot(i) {
    if (i === hot) return;
    if (hot >= 0) { const g = slotG(hot); if (g) g.classList.remove('hot'); }
    hot = i; if (i >= 0) { const g = slotG(i); if (g) g.classList.add('hot'); FX.sfx.pick(); }
  }
  function nearest(p) {
    let b = -1, bd = L.PW * 0.66;
    L.slots.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = i; } });
    return b;
  }
  function acceptsDrop() { const k = stepKey(); return (k === 'bombons' || k === 'cobertura') && !closedShown; }
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || drag) return;
    const chip = e.target.closest && e.target.closest('.chip'), cd = e.target.closest && e.target.closest('.cd');
    if (!chip && !cd) return;
    if (!acceptsDrop()) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, chip, cd, cid: chip ? chip.dataset.cid : cd.dataset.c, from: cd ? +cd.dataset.i : -1, started: false, g: null, tilt: 0 };
    if (e.pointerType === 'mouse' && cd) e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7) return;
      startDrag();
    }
    drag.tilt += (clamp(dx * 1.8, -22, 22) - drag.tilt) * 0.35;
    moveGhost();
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function startDrag() {
    drag.started = true;
    const c = byId[drag.cid], w = L.PW * 1.05 * K * 1.14, h = w / c.ar;
    const g = document.createElement('div'); g.className = 'dgh'; g.style.width = w + 'px'; g.style.height = h + 'px';
    g.innerHTML = '<img src="assets/candy/' + drag.cid + '.webp" alt="" draggable="false">';
    document.body.appendChild(g); drag.g = g; drag.w = w; drag.h = h;
    if (drag.chip) drag.chip.classList.add('lift');
    if (drag.cd) { drag.cd.style.opacity = 0; }
    FX.sfx.pick();
    if (!reduce) gsap.fromTo(g, { scale: 0.75 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' });
    hint('Solte sobre um compartimento');
  }
  function moveGhost() {
    const g = drag.g; if (!g) return;
    g.style.transform = 'translate(' + (drag.x - drag.w / 2) + 'px,' + (drag.y - drag.h / 2 - 22) + 'px) rotate(' + drag.tilt + 'deg)';
    setHot(nearest(toLocal(drag.x, drag.y - 22)));
  }
  function finishDrag(e, cancel) {
    const d = drag; if (!d || (e && e.pointerId !== d.id)) return; drag = null;
    if (!d.started) {
      if (cancel) return;
      if (d.chip) tapChip(d.chip, d.cid); else if (d.cd) { clearSlot(+d.cd.dataset.i, true); }
      return;
    }
    const target = cancel ? -1 : hot; setHot(-1); hint('');
    const lp = toLocal(d.x, d.y - 22);
    if (d.chip) d.chip.classList.remove('lift');
    const done = () => { if (d.g) d.g.remove(); };
    if (target >= 0) {
      if (d.from >= 0) {
        if (target === d.from) { d.cd.style.opacity = 1; done(); return; }
        const other = S.fill[target]; const dcd = d.cd;
        S.fill[d.from] = null; dcd.remove(); cEls[d.from] = null;
        if (other) { removeAnim(target, false); S.fill[target] = null; setSlot(d.from, other, { x: L.slots[target].x, y: L.slots[target].y }); }
        setSlot(target, d.cid, lp); done(); return;
      }
      setSlot(target, d.cid, lp); done(); return;
    }
    // sem alvo
    if (d.from >= 0) { d.cd.remove(); cEls[d.from] = null; S.fill[d.from] = null; const p = localToStage(lp.x, lp.y); FX.burst(p.x, p.y, 8, 0.7); FX.sfx.pop(); afterFillChange(); gsap.to(d.g, { scale: 0, opacity: 0, rotation: '+=50', duration: 0.3, ease: 'back.in(2)', onComplete: done }); return; }
    gsap.to(d.g, { scale: 0.4, opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: done });
  }
  document.addEventListener('click', (e) => { const ch = e.target.closest && e.target.closest('.chip'); if (ch && e.detail === 0 && acceptsDrop()) tapChip(ch, ch.dataset.cid); });
  document.addEventListener('pointerup', (e) => finishDrag(e, false));
  document.addEventListener('pointercancel', (e) => finishDrag(e, true));
  function tapChip(chip, cid) {
    const i = firstEmpty();
    if (i < 0) { toast('A caixa está cheia. Toque num bombom da caixa para tirar.'); return; }
    const r = chip.getBoundingClientRect(); const from = toLocal(r.left + r.width / 2, r.top + r.height / 2);
    if (MQ.matches) from.y = Math.min(from.y, L.VH + 120);
    FX.sfx.pick(); setSlot(i, cid, from);
  }

  /* ---------- sequências de fechar / abrir ---------- */
  function setClosedClass(c) { el.stage.classList.toggle('closed', c); }
  function pivot(g) { try { const b = g.getBBox(); gsap.set(g, { transformOrigin: -b.x + 'px ' + -b.y + 'px' }); } catch (e) {} }
  function bowBurst() { const p = localToStage(L.bow[0], L.bow[1]); FX.burst(p.x, p.y, 22, 1.3); FX.sfx.bow(); }
  function animRibbon(withBurst) {
    const r = el.rib; if (!r.firstChild) return;
    if (reduce) { if (withBurst) bowBurst(); return; }
    const bh = $('.bh', r), bv = $('.bv', r), bl = $('.bl', r), bt = $('.bt', r), bk = $('.bk', r), bg = $('.bowg', r);
    [bl, bt, bk].forEach((g) => g && pivot(g));
    gsap.set([bh, bv].filter(Boolean), { transformOrigin: '50% 50%' });
    const tl = gsap.timeline();
    if (bh) tl.from(bh, { scaleX: 0, duration: 0.5, ease: 'power3.out' }, 0);
    if (bv) tl.from(bv, { scaleY: 0, duration: 0.5, ease: 'power3.out' }, 0.08);
    if (bg) tl.from(bg, { opacity: 0, duration: 0.15 }, 0.35);
    if (bk) tl.from(bk, { scale: 0, duration: 0.35, ease: 'back.out(2.4)' }, 0.4);
    if (bl) tl.from(bl, { scale: 0, rotation: -20, duration: 0.8, ease: 'elastic.out(1.1,.45)' }, 0.45);
    if (bt) tl.from(bt, { scaleY: 0, rotation: 12, duration: 0.7, ease: 'elastic.out(1,.5)' }, 0.55);
    tl.call(() => { if (withBurst) bowBurst(); else FX.sfx.bow(); }, null, 0.6);
  }
  function animPaper() {
    if (!el.paper.firstChild || reduce) return;
    gsap.fromTo(el.paper, { scale: 1.12, opacity: 0, rotation: -3, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, rotation: 0, duration: 0.6, ease: 'power3.out' });
  }
  function closeSeq(instant) {
    closedShown = true; setClosedClass(true);
    renderTop(); gsap.set([el.paper, el.rib], { opacity: 1 });
    const egg = L.kind === 'egg';
    if (instant || reduce) {
      gsap.set([el.lid, el.paper, el.rib], { clearProps: 'all' });
      el.cand.style.visibility = 'hidden';
      if (egg) gsap.set(el.base, { opacity: 0 });
      renderCard(false); return;
    }
    const tl = gsap.timeline();
    tl.fromTo(el.lid, { y: egg ? 0 : -110, scale: egg ? 0.9 : 1.1, opacity: 0, transformOrigin: '50% 50%' }, { y: 0, scale: 1, opacity: 1, duration: 0.62, ease: 'power3.in' }, 0);
    if (egg) tl.to(el.base, { opacity: 0, duration: 0.4 }, 0.1);
    tl.call(() => { el.cand.style.visibility = 'hidden'; FX.sfx.lid(); const p = localToStage(L.cx, L.cy); FX.burst(p.x, p.y, 10, 1.2); }, null, 0.62);
    tl.fromTo(el.lid, { scaleY: 1 }, { scaleY: 0.985, duration: 0.08, yoyo: true, repeat: 1 }, 0.62);
    tl.call(animPaper, null, 0.8);
    tl.call(() => animRibbon(true), null, S.paper !== 'nenhum' ? 1.25 : 0.95);
  }
  function openSeq(instant) {
    closedShown = false; setClosedClass(false);
    el.cand.style.visibility = 'visible';
    renderCard(false);
    if (instant || reduce) { el.lid.innerHTML = ''; el.paper.innerHTML = ''; el.rib.innerHTML = ''; gsap.set(el.base, { opacity: 1, clearProps: 'opacity' }); return; }
    const tl = gsap.timeline({ onComplete: () => { el.lid.innerHTML = ''; el.paper.innerHTML = ''; el.rib.innerHTML = ''; gsap.set([el.lid, el.paper, el.rib], { clearProps: 'all' }); } });
    tl.to(el.rib, { opacity: 0, y: -30, duration: 0.3 }, 0).to(el.paper, { opacity: 0, y: -50, scale: 1.05, duration: 0.35 }, 0.05).to(el.lid, { y: -130, opacity: 0, scale: 1.08, duration: 0.5, ease: 'power2.in' }, 0.1);
    if (L.kind === 'egg') tl.to(el.base, { opacity: 1, duration: 0.4 }, 0.2);
  }
  let warmT = 0;
  function warm() {
    clearTimeout(warmT);
    warmT = setTimeout(() => { if (closedShown || stepKey() !== (S.kind === 'box' ? 'bombons' : 'brinde')) return; renderTop(); gsap.set([el.lid, el.paper, el.rib], { opacity: 0.002 }); }, 700);
  }
  function syncClosed() {
    const want = CLOSED_KEYS.indexOf(stepKey()) >= 0;
    if (want !== closedShown) { want ? closeSeq() : openSeq(); }
  }

  /* ---------- reconstrução total ---------- */
  function rebuild(opts) {
    opts = opts || {};
    const wasClosed = closedShown;
    L = getLayout(S.kind, S.shape, eggSize());
    sizeLayers();
    el.cand.innerHTML = ''; cEls.length = 0; el.cand.style.visibility = closedShown ? 'hidden' : 'visible';
    S.fill.length = L.slots.length;
    renderBase();
    S.fill.forEach((id, i) => { if (id) mkCandy(i, id); });
    renderTop(); renderGift(false);
    fit();
    if (!closedShown) { el.lid.innerHTML = ''; el.paper.innerHTML = ''; el.rib.innerHTML = ''; }
    gsap.set(el.base, { opacity: closedShown && L.kind === 'egg' ? 0 : 1 });
    if (opts.anim && !reduce) {
      gsap.fromTo(el.base, { scale: 0.92, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.55, ease: 'power3.out' });
      gsap.from($$('.cd', el.cand), { scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(1.8)', stagger: 0.03 });
    }
    updateCounter();
  }

  /* ---------- resumo / nota ---------- */
  const shapeName = () => SHAPES.find((s) => s.id === S.shape).name;
  const szName = { P: 'pequena', M: 'média', G: 'grande' };
  function summary() {
    const items = [], notes = []; let total = 0;
    const cnt = {}; S.fill.forEach((id) => { if (id) cnt[id] = (cnt[id] || 0) + 1; });
    const order = Object.keys(cnt);
    order.forEach((id) => { const c = byId[id]; const sub = Math.round(c.price * cnt[id] * 100) / 100; total += sub; items.push({ q: cnt[id], name: c.name, unit: c.price, sub }); });
    const box = A.BOXES.find((b) => b.id === S.boxColor).name, paper = A.PAPERS.find((p) => p.id === S.paper).name;
    const rs = A.RSTYLES.find((r) => r.id === S.ribbon.style).name, rc = A.RIBBONS.find((r) => r.id === S.ribbon.color).name;
    let title, meta, pack;
    if (S.kind === 'box') {
      title = 'Caixa ' + shapeName().toLowerCase() + ' ' + szName[S.size];
      meta = L.slots.length + ' bombons';
      pack = 'Caixa ' + box.toLowerCase() + ', papel: ' + paper.toLowerCase() + ', laço: ' + (S.ribbon.style === 'nenhum' ? 'sem laço' : rs.toLowerCase() + ' ' + rc.toLowerCase());
      notes.push('Caixa, papel, laço e cartão: valor combinado no atendimento. O site não vende caixa montada, só os bombons avulsos.');
    } else {
      const sh = A.SHELLS.find((x) => x.id === S.egg.shell).name, fl = A.FILLS.find((x) => x.id === S.egg.fill).name, sp = A.SPRINK.find((x) => x.id === S.egg.sprinkle).name;
      title = 'Ovo de Páscoa ' + { P: 'pequeno', M: 'médio', G: 'grande' }[S.egg.size];
      meta = 'Casca ' + sh.toLowerCase() + ', recheio de ' + fl.toLowerCase() + (S.egg.sprinkle !== 'nenhum' ? ', ' + sp.toLowerCase() : '');
      if (S.egg.gift) { const g = giftData(S.egg.gift); total += g.price; items.push({ q: 1, name: 'Brinde: ' + g.name, unit: g.price, sub: g.price }); }
      pack = 'Papel: ' + paper.toLowerCase() + ', laço: ' + (S.ribbon.style === 'nenhum' ? 'sem laço' : rs.toLowerCase() + ' ' + rc.toLowerCase());
      notes.push('A linha de Páscoa não está no site agora. O valor do ovo, da embalagem e do cartão é combinado no atendimento.');
    }
    total = Math.round(total * 100) / 100;
    return { title, meta, pack, items, notes, total, card: S.card.on ? S.card : null };
  }
  function waText() {
    const s = summary(); const out = [CFG.whatsappIntro || 'Oi! Montei meu presente:', '', '*' + s.title + '* (' + s.meta + ')'];
    s.items.forEach((i) => out.push('• ' + i.q + 'x ' + i.name + ' (' + fmt(i.unit) + ' cada)'));
    out.push('', 'Total dos itens com preço no site: ' + fmt(s.total), s.pack);
    if (s.card) out.push('', 'Cartão' + (s.card.to ? ' para ' + s.card.to : '') + ':', '"' + (s.card.msg || '').trim() + '"' + (s.card.from ? ' De ' + s.card.from : ''));
    return out.join('\n');
  }
  const waUrl = () => 'https://wa.me/' + (CFG.whatsappNumber || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(waText());

  /* ---------- painel ---------- */
  const IC = {
    rect: '<svg viewBox="0 0 56 46"><rect x="5" y="6" width="46" height="34" rx="7" fill="#4a2012"/><g fill="#e8cfa6"><rect x="10" y="11" width="16" height="7" rx="3.5"/><rect x="30" y="11" width="16" height="7" rx="3.5"/><rect x="10" y="21" width="16" height="7" rx="3.5"/><rect x="30" y="21" width="16" height="7" rx="3.5"/><rect x="10" y="31" width="16" height="5" rx="2.5"/><rect x="30" y="31" width="16" height="5" rx="2.5"/></g></svg>',
    heart: '<svg viewBox="0 0 56 46"><path d="M28 42C8 28 4 18 8 11 12 4 23 5 28 13 33 5 44 4 48 11 52 18 48 28 28 42Z" fill="#8f1230"/><g fill="#e8cfa6"><rect x="14" y="14" width="12" height="6" rx="3"/><rect x="30" y="14" width="12" height="6" rx="3"/><rect x="18" y="24" width="20" height="6" rx="3"/></g></svg>',
    circle: '<svg viewBox="0 0 56 46"><circle cx="28" cy="23" r="21" fill="#c8932f"/><g fill="#fbf0de"><rect x="20" y="7" width="16" height="6" rx="3"/><rect x="8" y="20" width="16" height="6" rx="3" transform="rotate(-70 16 23)"/><rect x="32" y="20" width="16" height="6" rx="3" transform="rotate(70 40 23)"/><rect x="20" y="33" width="16" height="6" rx="3"/><rect x="21" y="20" width="14" height="6" rx="3"/></g></svg>'
  };
  const dot = (c, c2) => '<span style="display:block;width:44px;height:44px;border-radius:50%;background:' + (c2 ? 'linear-gradient(90deg,' + c + ' 50%,' + c2 + ' 50%)' : 'radial-gradient(circle at 35% 30%,' + A.lt(c, 0.3) + ',' + c + ' 55%,' + A.dk(c, 0.35) + ')') + ';box-shadow:inset 0 -4px 6px rgba(0,0,0,.25)"></span>';
  const total = () => STEPS[S.kind].length;
  const eyebrow = () => '<p class="eyebrow">Etapa ' + (S.step + 1) + ' de ' + total() + '</p>';
  const countFor = (shape, size) => getLayout('box', shape, size).slots.length;

  function trayItems() {
    return CANDIES.filter((c) => c.line === S.tab).map((c) => '<button class="chip" data-cid="' + c.id + '" aria-label="' + esc(c.name + ', ' + fmt(c.price)) + '"><span class="n">0</span><img src="assets/candy/' + c.id + '.webp" alt="" draggable="false"><b>' + esc(c.short) + '</b><i>' + fmt(c.price) + (c.w ? ' \u00b7 ' + c.w : '') + '</i></button>').join('');
  }
  function trayHTML() {
    return '<div class="tabs" role="tablist">' + toolsHTML() + LINES.map((l) => '<button class="tab" data-act="tab" data-v="' + esc(l) + '" aria-pressed="' + (l === S.tab) + '">' + esc(l) + '</button>').join('') + '</div><div class="tray" id="tray">' + trayItems() + '</div>';
  }
  function counterHTML(label) {
    return '<div class="cnt"><b>0/0</b><div class="bar"><i></i></div><div style="text-align:right"><span>' + label + '</span><br><span class="cs" style="font-weight:700;font-size:15px">R$ 0,00</span></div></div>';
  }
  function toolsHTML() { return '<button class="btn ghost sm tl" data-act="rand">Surpreenda-me</button><button class="btn ghost sm tl" data-act="clear">Limpar</button>'; }
  function swatches(arr, cur, act) { return '<div class="swat">' + arr.map((x) => '<button class="sw" data-act="' + act + '" data-v="' + x.id + '" aria-pressed="' + (x.id === cur) + '" aria-label="' + x.name + '" title="' + x.name + '" style="background:' + x.c + '"></button>').join('') + '</div>'; }

  function packHTML() {
    let h = '';
    if (S.kind === 'box') h += '<div class="grp">Cor da caixa</div>' + swatches(A.BOXES, S.boxColor, 'boxc');
    h += '<div class="grp">Papel de embrulho</div><div class="opts c3">' + A.PAPERS.map((p) => '<button class="opt" data-act="paper" data-v="' + p.id + '" aria-pressed="' + (S.paper === p.id) + '"><span class="pt">' + A.paperThumb(p.id) + '</span>' + p.name + '</button>').join('') + '</div>';
    h += '<div class="grp">Laço</div><div class="opts c2">' + A.RSTYLES.map((r) => '<button class="opt" data-act="rstyle" data-v="' + r.id + '" aria-pressed="' + (S.ribbon.style === r.id) + '">' + r.name + '</button>').join('') + '</div>';
    if (S.ribbon.style !== 'nenhum') h += '<div class="grp">Cor do laço</div>' + swatches(A.RIBBONS, S.ribbon.color, 'rcolor');
    return h;
  }
  function cardStep() {
    const c = S.card;
    return eyebrow() + '<h2>Escreva o cartão</h2><p class="sub">Uma mensagem curta, do seu jeito. O cartão vai preso ao laço.</p>' +
      '<div class="sw-row"><button class="tog" data-act="cardon" aria-pressed="' + c.on + '" aria-label="Incluir cartão"></button><b>Incluir cartão de presente</b></div>' +
      '<div class="grp">Papel do cartão</div><div class="opts c3">' + A.CARDS.map((x) => '<button class="opt" data-act="cstyle" data-v="' + x.id + '" aria-pressed="' + (c.style === x.id) + '"><span style="display:block;width:100%;height:30px;border-radius:6px;background:' + x.bg + ';border:2px dashed ' + x.ac + '"></span>' + x.name + '</button>').join('') + '</div>' +
      '<div class="card-prev">' + A.cardHTML(c) + '</div>' +
      '<div class="fld" style="margin-top:16px"><label for="f-to">Para quem</label><input id="f-to" maxlength="28" autocomplete="off" placeholder="Ex.: Ana" value="' + esc(c.to) + '"></div>' +
      '<div class="fld"><label for="f-msg">Mensagem</label><textarea id="f-msg" rows="3" maxlength="120" placeholder="Escreva aqui">' + esc(c.msg) + '</textarea><span class="cc" id="cc">' + c.msg.length + '/120</span></div>' +
      '<div class="fld"><label for="f-from">De</label><input id="f-from" maxlength="28" autocomplete="off" placeholder="Seu nome" value="' + esc(c.from) + '"></div>';
  }
  function noteStep() {
    const s = summary();
    const lines = s.items.map((i) => '<li><q>' + i.q + '</q><span>' + esc(i.name) + '<br><small style="color:#7a4a35">' + fmt(i.unit) + ' cada</small></span><span>' + fmt(i.sub) + '</span></li>').join('');
    const card = s.card ? '<li class="nt">Cartão: ' + (s.card.to ? 'para ' + esc(s.card.to) : 'sem destinatário') + (s.card.from ? ', de ' + esc(s.card.from) : '') + '</li>' : '<li class="nt">Sem cartão.</li>';
    const d = new Date(); const dt = d.toLocaleDateString('pt-BR');
    return '<div class="rc" id="rc"><div class="rc-top"><img src="assets/ui/logo-brown.svg" alt="Cacau Show"><span>Nota do presente</span></div>' +
      '<h3>' + esc(s.title) + '</h3><p class="meta">' + esc(s.meta) + '<br>' + esc(s.pack) + '</p><ul>' + lines + card + '</ul>' +
      '<div class="tot"><span>Soma dos itens com preço no site</span><b>' + fmt(s.total) + '</b></div>' +
      '<p class="fn">' + s.notes.map(esc).join(' ') + '</p><div class="bc"></div><p class="fn">Montado em ' + dt + '. Conceito de design, não é um pedido oficial.</p></div>' +
      '<div class="acts"><a class="btn wa" id="wa" href="' + waUrl() + '" target="_blank" rel="noopener">Pedir pelo WhatsApp</a><div class="row"><button class="btn ghost" data-act="copy">Copiar pedido</button><button class="btn ghost" data-act="again">Montar outro</button></div><a class="lnk" href="' + (CFG.siteUrl || '#') + '" target="_blank" rel="noopener">Ver as trufas no site oficial</a></div>';
  }

  function panelHTML() {
    const k = stepKey(); let h = '', nav = '';
    const next = '<button class="btn pri" id="nxt" data-act="next">Continuar</button>';
    const back = S.step > 0 ? '<button class="btn ghost" data-act="back" aria-label="Voltar">Voltar</button>' : '';
    if (k === 'caixa') {
      h = eyebrow() + '<h2>Escolha a caixa</h2><p class="sub">O formato e o tamanho definem quantos bombons cabem.</p><div class="grp">Formato</div><div class="opts c3">' +
        SHAPES.map((s) => '<button class="opt" data-act="shape" data-v="' + s.id + '" aria-pressed="' + (S.shape === s.id) + '">' + IC[s.id] + s.name + '</button>').join('') + '</div><div class="grp">Tamanho</div><div class="opts c3">' +
        SIZES.map((z) => '<button class="opt" data-act="size" data-v="' + z + '" aria-pressed="' + (S.size === z) + '"><b style="font-size:24px;line-height:1">' + z + '</b><small>' + countFor(S.shape, z) + ' bombons</small></button>').join('') + '</div><div class="grp">Cor da caixa</div>' + swatches(A.BOXES, S.boxColor, 'boxc');
      nav = next.replace('Continuar', 'Escolher os bombons');
    } else if (k === 'bombons') {
      h = eyebrow() + '<h2>Encaixe os bombons</h2><p class="sub">Arraste cada trufa para um compartimento. Um toque encaixa no próximo espaço vazio. Toque num bombom da caixa para tirar.</p>' + counterHTML('encaixados') + trayHTML();
      nav = back + next.replace('Continuar', 'Embalar');
    } else if (k === 'casca') {
      h = eyebrow() + '<h2>Escolha a casca</h2><p class="sub">Ilustração de conceito: a linha de Páscoa não está no site agora.</p><div class="grp">Tipo de chocolate</div><div class="opts c4">' +
        A.SHELLS.map((x) => '<button class="opt" data-act="shell" data-v="' + x.id + '" aria-pressed="' + (S.egg.shell === x.id) + '">' + dot(x.c, x.c2) + x.name + '</button>').join('') + '</div><div class="grp">Tamanho</div><div class="opts c3">' +
        SIZES.map((z) => '<button class="opt" data-act="esize" data-v="' + z + '" aria-pressed="' + (S.egg.size === z) + '"><b style="font-size:22px;line-height:1">' + z + '</b><small>' + { P: 'cabem 5', M: 'cabem 7', G: 'cabem 11' }[z] + ' coberturas</small></button>').join('') + '</div>';
      nav = next.replace('Continuar', 'Escolher o recheio');
    } else if (k === 'recheio') {
      h = eyebrow() + '<h2>Escolha o recheio</h2><p class="sub">O recheio aparece dentro da meia casca.</p><div class="opts c3">' +
        A.FILLS.map((x) => '<button class="opt" data-act="efill" data-v="' + x.id + '" aria-pressed="' + (S.egg.fill === x.id) + '">' + dot(x.c) + x.name + '</button>').join('') + '</div><div class="grp">Cobertura do recheio</div><div class="opts c2">' +
        A.SPRINK.map((x) => '<button class="opt" data-act="sprk" data-v="' + x.id + '" aria-pressed="' + (S.egg.sprinkle === x.id) + '">' + x.name + '</button>').join('') + '</div>';
      nav = back + next.replace('Continuar', 'Coberturas');
    } else if (k === 'cobertura') {
      h = eyebrow() + '<h2>Encaixe as coberturas</h2><p class="sub">Use as trufas oficiais como enfeite. Arraste para o recheio ou toque para encaixar.</p>' + counterHTML('coberturas') + trayHTML();
      nav = back + next.replace('Continuar', 'Escolher o brinde');
    } else if (k === 'brinde') {
      h = eyebrow() + '<h2>Escolha o brinde</h2><p class="sub">Produtos reais do site, com o preço de vitrine.</p><div class="opts c2"><button class="opt" data-act="gift" data-v="" aria-pressed="' + !S.egg.gift + '" style="min-height:120px;justify-content:center">Sem brinde</button>' +
        GIFT_LIST.map((g) => { const d = giftData(g.id); return '<button class="opt" data-act="gift" data-v="' + g.id + '" aria-pressed="' + (S.egg.gift === g.id) + '"><img src="assets/gift/' + g.id + '.webp" alt="" style="height:96px;width:auto;object-fit:contain"><span style="font-size:13px">' + esc(d.name) + '</span><small>' + fmt(d.price) + '</small></button>'; }).join('') + '</div>';
      nav = back + next.replace('Continuar', 'Embalar');
    } else if (k === 'embalagem') {
      h = eyebrow() + '<h2>Embrulhe do seu jeito</h2><p class="sub">Escolha o papel e o laço. A tampa fecha por cima.</p>' + packHTML();
      nav = back + next.replace('Continuar', 'Escrever o cartão');
    } else if (k === 'cartao') {
      h = cardStep(); nav = back + next.replace('Continuar', 'Ver a nota');
    } else {
      h = eyebrow() + '<h2>Sua nota do presente</h2><p class="sub">Confira e peça. O resumo já vai pronto na mensagem.</p>' + noteStep();
      nav = back;
    }
    el.pbody.innerHTML = h; el.pnav.innerHTML = nav; el.pbody.scrollTop = 0;
    el.pbody.classList.toggle('tstep', k === 'bombons' || k === 'cobertura');
    updateCounter();
    $$('.card-prev').forEach((c) => { c.innerHTML = A.cardHTML(S.card); });
    if (k === 'nota' && !reduce) {
      const rc = $('#rc'); gsap.from(rc, { y: -60, opacity: 0, duration: 0.8, ease: 'power3.out' });
      gsap.from($$('li', rc), { x: -16, opacity: 0, duration: 0.4, stagger: 0.07, delay: 0.35, ease: 'power2.out' });
      gsap.from($$('.acts > *', el.pbody), { y: 20, opacity: 0, duration: 0.5, stagger: 0.08, delay: 0.7 });
    }
  }

  function renderSteps() {
    const arr = STEPS[S.kind];
    el.steps.innerHTML = arr.map((s, i) => '<li class="' + (i === S.step ? 'on' : i < S.step ? 'done' : '') + '" title="' + s.n + '"><b>' + (i + 1) + '</b><span>' + s.n + '</span></li>').join('');
    el.stepNow.textContent = (S.step + 1) + '/' + arr.length + ' ' + arr[S.step].n;
  }
  function stageHint() {
    const k = stepKey();
    hint(k === 'bombons' ? (MQ.matches ? 'Toque ou arraste um bombom' : 'Arraste um bombom para a caixa') : k === 'cobertura' ? 'Arraste as coberturas para o recheio' : '');
    if (k === 'bombons' || k === 'cobertura') setTimeout(() => { if (!filled()) return; hint(''); }, 100);
    if (k === 'bombons' || k === 'cobertura') setTimeout(() => hint(''), 3800);
  }
  function go(i, quiet) {
    S.step = clamp(i, 0, STEPS[S.kind].length - 1);
    renderSteps(); panelHTML(); syncClosed();
    renderCard(true); warm();
    if (!quiet) stageHint();
    if (stepKey() === 'nota' && !closedShown) closeSeq(true);
    if (stepKey() === 'nota' && !reduce) setTimeout(() => { const p = localToStage(L.cx, L.cy); FX.confetti(p.x, p.y, 70); }, 500);
  }

  /* ---------- eventos do painel ---------- */
  function flash(layer) { if (!reduce) gsap.fromTo(layer, { opacity: 0.4 }, { opacity: 1, duration: 0.35 }); }
  function press(btn) { $$('[data-act="' + btn.dataset.act + '"]', el.pbody).forEach((b) => b.setAttribute('aria-pressed', String(b === btn))); }
  el.pbody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
    if (a === 'shape') { S.shape = v; S.fill = []; press(b); rebuild({ anim: true }); panelHTML(); FX.sfx.pick(); }
    else if (a === 'size') { S.size = v; press(b); rebuild({ anim: true }); FX.sfx.pick(); }
    else if (a === 'esize') { S.egg.size = v; S.fill = []; press(b); rebuild({ anim: true }); FX.sfx.pick(); }
    else if (a === 'boxc') { S.boxColor = v; press(b); renderBase(); flash(el.base); if (closedShown) { renderLid(); } FX.sfx.pick(); }
    else if (a === 'shell') { S.egg.shell = v; press(b); renderBase(); renderLid(); flash(el.base); FX.sfx.pick(); }
    else if (a === 'efill') { S.egg.fill = v; press(b); renderBase(); flash(el.base); FX.sfx.pick(); }
    else if (a === 'sprk') { S.egg.sprinkle = v; press(b); renderBase(); flash(el.base); FX.sfx.pick(); }
    else if (a === 'gift') { S.egg.gift = v || null; press(b); renderGift(true); FX.sfx.pick(); }
    else if (a === 'paper') { S.paper = v; press(b); renderPaper(); animPaper(); FX.sfx.pick(); }
    else if (a === 'rstyle') { S.ribbon.style = v; renderRib(); animRibbon(false); panelHTML(); }
    else if (a === 'rcolor') { S.ribbon.color = v; press(b); renderRib(); animRibbon(false); }
    else if (a === 'tab') { S.tab = v; $('#tray').innerHTML = trayItems(); $('#tray').scrollLeft = 0; $$('[data-act="tab"]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.v === v))); updateCounter(); }
    else if (a === 'rand') fillRandom();
    else if (a === 'clear') clearAll();
    else if (a === 'cardon') { S.card.on = !S.card.on; b.setAttribute('aria-pressed', String(S.card.on)); renderCard(true); }
    else if (a === 'cstyle') { S.card.style = v; press(b); renderCard(false); }
    else if (a === 'next') go(S.step + 1);
    else if (a === 'back') go(S.step - 1);
    else if (a === 'copy') { const t = waText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Pedido copiado.'), () => toast('Não consegui copiar. Use o botão do WhatsApp.')); }
    else if (a === 'again') { S = fresh(S.kind); closedShown = false; setClosedClass(false); el.card.innerHTML = ''; rebuild({ anim: true }); go(0, true); }
  });
  el.pnav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'next') go(S.step + 1); else if (b.dataset.act === 'back') go(S.step - 1);
  });
  el.pbody.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'f-to') S.card.to = t.value; else if (t.id === 'f-msg') { S.card.msg = t.value; const cc = $('#cc'); if (cc) cc.textContent = t.value.length + '/120'; } else if (t.id === 'f-from') S.card.from = t.value; else return;
    renderCard(false);
  });
  el.pbody.addEventListener('click', (e) => { if (e.target.closest('#wa')) { /* link direto */ } });

  /* ---------- entrada no montador ---------- */
  function enter(kind, step) {
    S = fresh(kind); closedShown = false; setClosedClass(false); el.card.innerHTML = '';
    document.body.classList.remove('is-hero'); document.body.classList.add('in-app');
    $('#hero').style.display = 'none';
    rebuild({ anim: false }); go(step || 0, true);
    if (reduce) return;
    gsap.from(el.base, { opacity: 0, y: 60, scale: 0.9, duration: 0.8, ease: 'power3.out', transformOrigin: '50% 50%' });
    gsap.from(el.panel, { x: 80, opacity: 0, duration: 0.7, ease: 'power3.out' });
    stageHint();
  }
  function toHero() {
    document.body.classList.add('is-hero'); document.body.classList.remove('in-app');
    const h = $('#hero'); h.style.display = '';
    gsap.fromTo(h, { opacity: 0 }, { opacity: 1, duration: 0.5 });
  }
  $$('.choice').forEach((b) => b.addEventListener('click', () => {
    FX.sfx.ding();
    const h = $('#hero');
    if (reduce) { enter(b.dataset.kind); return; }
    gsap.to(h, { opacity: 0, scale: 1.04, duration: 0.45, ease: 'power2.in', onComplete: () => { gsap.set(h, { clearProps: 'all' }); enter(b.dataset.kind); } });
  }));
  $('#homeBtn').addEventListener('click', () => { if (document.body.classList.contains('in-app')) toHero(); });
  $('#snd').addEventListener('click', (e) => { const on = FX.toggle(); e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.setAttribute('aria-label', on ? 'Desligar o som' : 'Ligar o som'); });

  /* ---------- hero ---------- */
  $('#marq').innerHTML = (function () { const n = CANDIES.map((c) => 'Trufa ' + c.short).slice(0, 18); const h = n.map((t) => '<span>' + esc(t) + '</span>').join(''); return h + h; })();
  function heroMotion() {
    const imgs = $$('.ha');
    if (reduce) return;
    gsap.from('#hero h1 .ln > span', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.1 });
    const ch = $$('.choice'); ch.forEach((c) => { c.style.transition = 'none'; });
    gsap.from(['.kick', '.lead', '.choice', '.fine'], { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.45, clearProps: 'transform,opacity', onComplete: () => ch.forEach((c) => { c.style.transition = ''; }) });
    imgs.forEach((im, i) => {
      gsap.from(im, { y: 120 + i * 20, opacity: 0, rotation: (i % 2 ? 1 : -1) * 18, scale: 0.8, duration: 1.2, ease: 'power3.out', delay: 0.2 + i * 0.09 });
      gsap.to(im, { y: '+=' + (8 + (i % 3) * 5), rotation: '+=' + ((i % 2 ? 1 : -1) * 2.5), duration: 3 + (i % 4) * 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 });
    });
    if (matchMedia('(hover:hover)').matches) {
      const qx = imgs.map((im) => gsap.quickTo(im, 'x', { duration: 0.9, ease: 'power3.out' })), qy = imgs.map((im) => gsap.quickTo(im, 'xPercent', { duration: 0.9, ease: 'power3.out' }));
      addEventListener('mousemove', (e) => {
        if (!document.body.classList.contains('is-hero')) return;
        const mx = e.clientX / innerWidth - 0.5, my = e.clientY / innerHeight - 0.5;
        imgs.forEach((im, i) => { const d = +im.dataset.d || 20; qx[i](mx * -d); qy[i](my * -d * 0.15); });
      });
    }
  }

  /* ---------- preloader ---------- */
  function preload() {
    const list = [].concat($$('.ha').map((i) => i.src));
    let done = 0; const tot = list.length + 1;
    const bar = $('.pre-bar i'), num = $('.pre-n');
    const t0 = performance.now(); let shown = 0;
    const upd = () => { const p = done / tot; shown += (p - shown) * 0.2; bar.style.width = shown * 100 + '%'; num.textContent = Math.round(shown * 100); };
    const iv = setInterval(upd, 40);
    const one = () => { done++; };
    list.forEach((u) => { const im = new Image(); im.onload = im.onerror = one; im.src = u; });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(one);
    const fin = () => {
      if (done < tot && performance.now() - t0 < 6000) return setTimeout(fin, 60);
      if (performance.now() - t0 < 1100) return setTimeout(fin, 60);
      clearInterval(iv); bar.style.width = '100%'; num.textContent = '100';
      gsap.to('#pre', { opacity: 0, duration: 0.55, delay: 0.15, onComplete: () => { $('#pre').remove(); document.body.classList.remove('is-loading'); heroMotion(); applyQuery(); } });
      // pré-carrega os bombons depois
      setTimeout(() => CANDIES.forEach((c) => { const im = new Image(); im.src = 'assets/candy/' + c.id + '.webp'; }), 1200);
    };
    fin();
  }
  function applyQuery() {
    const q = new URLSearchParams(location.search), k = q.get('k');
    if (!k) return;
    S = fresh(k === 'egg' ? 'egg' : 'box');
    if (q.get('shape')) S.shape = q.get('shape');
    if (q.get('size')) { S.size = q.get('size'); S.egg.size = q.get('size'); }
    if (q.get('paper')) S.paper = q.get('paper');
    if (q.get('rib')) S.ribbon.color = q.get('rib');
    if (q.get('rs')) S.ribbon.style = q.get('rs');
    if (q.get('box')) S.boxColor = q.get('box');
    if (q.get('shell')) S.egg.shell = q.get('shell');
    if (q.get('efill')) S.egg.fill = q.get('efill');
    if (q.get('sprk')) S.egg.sprinkle = q.get('sprk');
    if (q.get('gift')) S.egg.gift = q.get('gift');
    if (q.get('msg')) { S.card.to = 'Ana'; S.card.msg = 'Para a pessoa que deixa meus dias mais doces.'; S.card.from = 'Matheus'; }
    if (q.get('auto')) { const lay = getLayout(S.kind, S.shape, eggSize()); for (let i = 0; i < lay.slots.length; i++) S.fill[i] = CANDIES[(i * 5 + 3) % CANDIES.length].id; }
    document.body.classList.remove('is-hero'); document.body.classList.add('in-app'); $('#hero').style.display = 'none';
    rebuild(); go(+q.get('step') || 0, true);
  }

  window.__cs = { get S() { return S; }, get L() { return L; }, go, rebuild, setSlot, fillRandom, enter, K: () => K, summary, waUrl };
  setTimeout(() => { ['rect', 'circle', 'heart'].forEach((sh) => ['P', 'M', 'G'].forEach((z, i) => setTimeout(() => getLayout('box', sh, z), i * 40))); }, 2500);
  preload();
})();
