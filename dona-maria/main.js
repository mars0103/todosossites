/* Marmita da Dona Maria · montador de marmita (conceito, marca fictícia) */
(function () {
  const { STEPS, SIZES, DRINKS, SLOTS } = window.DM_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MQ = matchMedia('(max-width:820px),(max-aspect-ratio:4/5)');
  const KEY = 'dm-order-v1';
  const fmt = (n) => 'R$ ' + n.toFixed(2).replace('.', ',');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / (window.__fast || 1)));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickRand = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const fresh = () => ({ step: 0, picks: { base: null, feijao: null, fogao: null, verde: null, acomp: [] }, size: null, drink: null, order: null, done: false });
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { state = fresh(); }
  if (!state.picks || !Array.isArray(state.picks.acomp)) state = fresh();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  let U = 14, mobile = false, busy = false, shownTotal = 0;
  const el = {
    bowls: $('#bowls'), card: $('#card'), cardIn: $('.card-in'), hand: $('#hand'), fx: $('#fx'), tray: $('#tray-bob'),
    lines: $('#r-lines'), total: $('#r-total'), receipt: $('#receipt'), final: $('#final')
  };

  /* ---------- layout ---------- */
  function layout() {
    mobile = MQ.matches;
    U = mobile ? innerWidth / 39 : Math.min(innerWidth / 100, innerHeight / 62.5);
    document.documentElement.style.setProperty('--u', U + 'px');
    positionBowls();
  }

  function itemById(id) {
    for (const s of STEPS) { const f = s.items.find((i) => i.id === id); if (f) return f; }
    return null;
  }

  /* ---------- som ---------- */
  let actx = null, soundOn = false;
  function tone(f, d, type = 'sine', vol = .15, slide = 0, delay = 0) {
    if (!soundOn || !actx) return;
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + .02);
  }
  const sfx = {
    scoop() { tone(420, .1, 'triangle', .12, -160); },
    land() { tone(220, .16, 'sine', .22, -140); tone(90, .2, 'sine', .2, -30, .02); },
    ding() { tone(880, .12, 'square', .05); tone(1320, .18, 'square', .05, 0, .07); },
    flip() { tone(300, .08, 'sawtooth', .04, 200); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .14, 0, i * .11)); }
  };
  $('#snd').addEventListener('click', (e) => {
    soundOn = !soundOn;
    if (soundOn && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) { soundOn = false; } }
    e.currentTarget.setAttribute('aria-pressed', String(soundOn));
    e.currentTarget.setAttribute('aria-label', soundOn ? 'Desligar o som' : 'Ligar o som');
    if (soundOn) sfx.ding();
  });

  /* ---------- tabuleiro / divisórias ---------- */
  Object.entries(SLOTS).forEach(([k, s]) => {
    const e = $('.slot[data-slot="' + k + '"]');
    e.style.left = (s.cx - s.w / 2) * 100 + '%'; e.style.top = (s.cy - s.h / 2) * 100 + '%';
    e.style.width = s.w * 100 + '%'; e.style.height = s.h * 100 + '%';
    e.style.borderRadius = 'calc(var(--u) * ' + s.r * .11 + ')';
  });
  const slotEl = (k) => $('.slot[data-slot="' + k + '"]', $('#stage'));
  function setSlot(k, item) {
    const e = slotEl(k);
    e.innerHTML = item ? slotContent(item) : '';
    if (item) e.setAttribute('aria-label', item.name);
  }
  const SPREAD = ['arroz-branco', 'arroz-integral', 'arroz-grega', 'baiao', 'feijao-carioca', 'feijao-preto', 'tropeiro', 'feijoada', 'farofa', 'pure', 'macarrao', 'vinagrete', 'strogonoff', 'couve'];
  const PIECES = [[0, 0, 0, 1.12], [-17, 14, -28, .92], [19, -12, 32, .92]];
  function slotContent(item) {
    if (SPREAD.includes(item.id)) return '<div class="fill" role="img" aria-label="' + item.name + '" style="background-image:url(assets/fill/' + item.id + '.webp)"></div><i class="sheen"></i>';
    const n = item.id === 'ovo' ? 2 : 3;
    let h = item.id === 'ovo' ? '<div class="bed" style="background:#efe8d4;filter:none;transform:none"></div>' : '<div class="bed" style="background-image:url(' + item.img + ')"></div>';
    for (let i = n - 1; i >= 0; i--) { const p = PIECES[i]; h += '<img class="pc" src="' + item.img + '" alt="' + (i ? '' : item.name) + '" style="transform:translate(' + p[0] + '%,' + p[1] + '%) rotate(' + p[2] + 'deg) scale(' + p[3] + ')">'; }
    return h + '<i class="sheen"></i>';
  }
  function slotOf(step, idx) { return step.slots[idx || 0]; }

  /* ---------- tigelas ---------- */
  function drinkSVG(d) {
    const ice = d.code !== 'guarana' ? '<rect x="38" y="40" width="14" height="14" rx="3" fill="rgba(255,255,255,.55)" transform="rotate(14 45 47)"/><rect x="52" y="54" width="13" height="13" rx="3" fill="rgba(255,255,255,.45)" transform="rotate(-10 58 60)"/>' : '<circle cx="42" cy="44" r="3.5" fill="rgba(255,255,255,.5)"/><circle cx="56" cy="58" r="3" fill="rgba(255,255,255,.5)"/><circle cx="60" cy="42" r="2.4" fill="rgba(255,255,255,.5)"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="rgba(255,255,255,.7)" stroke="#fff" stroke-width="4"/><circle cx="50" cy="50" r="31" fill="' + d.color + '"/>' + ice + '<ellipse cx="38" cy="36" rx="10" ry="5" fill="rgba(255,255,255,.4)" transform="rotate(-35 38 36)"/><path d="M60 46L82 14" stroke="#E5322D" stroke-width="6" stroke-linecap="round"/></svg>';
  }
  function bowlHTML(o, idx, n) {
    const price = fmt(o.price).replace(',00', '');
    let inner;
    if (o.img) inner = '<img class="food" src="' + o.img + '" alt="" draggable="false">';
    else if (o.code && o.id.startsWith('size')) inner = '<span class="tok"><span class="sz">' + o.code + '</span></span>';
    else inner = '<span class="tok">' + drinkSVG(o) + '</span>';
    return '<img class="dish" src="assets/bowl.webp" alt="" draggable="false">' + inner +
      '<span class="tag"><b>' + o.name + '</b><i>' + price + '</i></span><span class="stamp" aria-hidden="true">✓</span><span class="key" aria-hidden="true">' + (idx + 1) + '</span>';
  }
  function currentOptions() {
    const s = STEPS[state.step];
    return s.final ? [...SIZES, ...DRINKS] : s.items;
  }
  function renderBowls(animate) {
    const opts = currentOptions();
    el.bowls.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bowl' + (o.img ? '' : ' token'); b.dataset.id = o.id; b.dataset.idx = i;
      b.setAttribute('aria-label', o.name + ', ' + fmt(o.price) + (o.id.startsWith('size') ? ' (tamanho)' : ''));
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = bowlHTML(o, i, opts.length);
      el.bowls.appendChild(b);
      bindBowl(b, o);
    });
    positionBowls(); refreshTaken();
    if (animate && !reduce) gsap.from($$('.bowl', el.bowls), { scale: 0, rotation: -35, opacity: 0, duration: .55, ease: 'back.out(1.8)', stagger: .06, clearProps: 'transform,opacity' });
  }
  function positionBowls() {
    const bs = $$('.bowl', el.bowls); const n = bs.length; if (!n) return;
    const mB = Math.ceil(n / 2), mA = n - mB, maxm = mB;
    let D = Math.min(15, mB > 1 ? (46 - 4 * (mB - 1)) / mB : 15);
    D = mobile ? 13 : Math.max(11.5, D);
    bs.forEach((b) => b.style.setProperty('--bs', D * U + 'px'));
    if (mobile) { bs.forEach((b) => { b.style.left = b.style.top = ''; }); return; }
    const p = maxm > 1 ? Math.min(D + 4, (48 - D) / (maxm - 1)) : 0;
    const even = mA === mB;
    bs.forEach((b, i) => {
      const colB = i % 2 === 0, k = Math.floor(i / 2), m = colB ? mB : mA;
      const y = (k - (m - 1) / 2) * p + (even ? (colB ? -p / 4 : p / 4) : 0);
      const x = (colB ? 25.6 : 8.4) + 2.2 * (1 - Math.pow(y / 28, 2));
      b.style.left = (x + 31) * U + 'px'; b.style.top = (36 + y) * U + 'px';
    });
  }
  function refreshTaken() {
    const s = STEPS[state.step];
    $$('.bowl', el.bowls).forEach((b) => {
      const id = b.dataset.id; let t = false;
      if (s.final) t = (id === 'size-' + state.size) || (id === state.drink);
      else if (s.multi) t = state.picks.acomp.includes(id);
      else t = state.picks[s.key] === id;
      b.classList.toggle('taken', t); b.setAttribute('aria-pressed', String(t));
    });
  }

  /* arrastar (desktop) e clicar */
  let dragged = false;
  function bindBowl(b, o) {
    b.addEventListener('click', () => { if (dragged) { dragged = false; return; } choose(o.id); });
    if (!o.img) return;
    let sx, sy, ghost = null, down = false, pid;
    b.addEventListener('pointerdown', (e) => { if (mobile || e.button) return; down = true; sx = e.clientX; sy = e.clientY; pid = e.pointerId; });
    b.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) > 10 && !busy) {
        try { b.setPointerCapture(pid); } catch (er) {}
        ghost = makeDisc(o.img, 6 * U); ghost.style.zIndex = 5; dragged = true; b.classList.add('drag');
      }
      if (ghost) gsap.set(ghost, { x: e.clientX - 3 * U, y: e.clientY - 3 * U, rotation: (e.clientX - sx) * .05 });
    });
    const end = (e) => {
      if (!down) return; down = false;
      b.classList.remove('drag');
      if (ghost) {
        const tr = $('#tray').getBoundingClientRect();
        const over = e.clientX > tr.left && e.clientX < tr.right && e.clientY > tr.top && e.clientY < tr.bottom;
        const g = ghost; ghost = null;
        if (over) { g.remove(); choose(o.id, { from: { x: e.clientX, y: e.clientY } }); }
        else gsap.to(g, { scale: 0, opacity: 0, duration: .25, onComplete: () => g.remove() });
        setTimeout(() => { dragged = false; }, 50);
      }
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }
  function makeDisc(src, size) {
    const d = document.createElement('div'); d.className = 'fly disc';
    d.style.width = d.style.height = size + 'px'; d.style.left = d.style.top = '0px';
    d.innerHTML = '<img src="' + src + '" alt="">'; el.fx.appendChild(d); return d;
  }

  /* ---------- recibo ---------- */
  function totalValue() {
    let t = 0;
    if (state.size) t += SIZES.find((s) => s.code === state.size).price;
    ['base', 'feijao', 'fogao', 'verde'].forEach((k) => { if (state.picks[k]) t += itemById(state.picks[k]).price; });
    state.picks.acomp.forEach((id) => { t += itemById(id).price; });
    if (state.drink) t += DRINKS.find((d) => d.id === state.drink).price;
    return t;
  }
  function receiptLines() {
    const L = [];
    if (state.size) L.push({ k: 'size', l: 'Marmita ' + state.size, p: SIZES.find((s) => s.code === state.size).price });
    else L.push({ k: 'size', l: 'Marmita (tamanho)', p: null });
    ['base', 'feijao', 'fogao', 'verde'].forEach((k) => { if (state.picks[k]) { const i = itemById(state.picks[k]); L.push({ k, l: i.name, p: i.price }); } });
    state.picks.acomp.forEach((id, n) => { const i = itemById(id); L.push({ k: 'acomp' + n, l: i.name, p: i.price }); });
    if (state.drink) { const d = DRINKS.find((x) => x.id === state.drink); L.push({ k: 'drink', l: d.name, p: d.price }); }
    return L;
  }
  function renderReceipt() {
    const L = receiptLines();
    const have = new Map($$('li', el.lines).map((li) => [li.dataset.k, li]));
    const keys = new Set(L.map((x) => x.k));
    have.forEach((li, k) => { if (!keys.has(k)) { li.remove(); } });
    L.forEach((ln, idx) => {
      let li = have.get(ln.k); const isNew = !li;
      if (!li) { li = document.createElement('li'); li.dataset.k = ln.k; li.innerHTML = '<span></span><span></span>'; }
      li.classList.toggle('ph', ln.p === null);
      const [a, b] = li.children; const nt = ln.l; const np = ln.p === null ? '--' : fmt(ln.p);
      const changed = a.textContent !== nt || b.textContent !== np;
      a.textContent = nt; b.textContent = np;
      const ref = el.lines.children[idx];
      if (ref !== li) el.lines.insertBefore(li, ref || null);
      if ((isNew || (changed && ln.p !== null)) && !reduce) gsap.fromTo(li, { opacity: 0, y: -8, backgroundColor: '#FFE66B' }, { opacity: 1, y: 0, backgroundColor: 'rgba(255,230,107,0)', duration: .6, ease: 'power2.out' });
    });
    const t = totalValue();
    $('#r-handle-total').textContent = fmt(t);
    const o = { v: shownTotal };
    gsap.killTweensOf(o);
    if (reduce || Math.abs(t - shownTotal) < .001) { shownTotal = t; el.total.textContent = fmt(t); }
    else {
      gsap.to(o, { v: t, duration: .7, ease: 'power2.out', onUpdate: () => { shownTotal = o.v; el.total.textContent = fmt(o.v); }, onComplete: () => { shownTotal = t; el.total.textContent = fmt(t); } });
      gsap.fromTo(el.total, { scale: 1.25 }, { scale: 1, duration: .5, ease: 'back.out(3)', transformOrigin: '100% 50%' });
      sfx.ding();
    }
    $('.r-order', el.receipt).textContent = 'PEDIDO #' + (state.order || '----');
    $('#r-btn').textContent = state.done ? 'PEDIDO FECHADO' : 'EMBALAR MINHA MARMITA';
    $('#r-btn').disabled = !!state.done;
  }
  function barcode(svg, seedN) {
    let s = (seedN || 1234) * 7919 % 2147483647, x = 0, h = '';
    while (x < 198) { s = s * 16807 % 2147483647; const w = 1 + (s % 4) * .9; if (((s >> 3) & 1) || x === 0) h += '<rect x="' + x.toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="34" fill="#111"/>'; x += w + 1 + ((s >> 5) % 3) * .8; }
    svg.innerHTML = h;
  }
  const d = new Date(); $('.r-date').textContent = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  barcode($('.r-bars'), 4242);

  /* ---------- cartão de passo ---------- */
  function stepDone(i) {
    const s = STEPS[i];
    if (s.final) return !!state.size;
    if (s.multi) return state.picks.acomp.length > 0;
    return !!state.picks[s.key];
  }
  function fillCard() {
    const s = STEPS[state.step];
    $('#c-step').textContent = 'PASSO ' + (state.step + 1) + '/6';
    $('#c-title').textContent = s.title; $('#c-desc').textContent = s.desc;
    updateCardButtons();
  }
  function updateCardButtons() {
    const s = STEPS[state.step];
    $('#b-back').disabled = state.step === 0;
    $('#b-next').hidden = !(stepDone(state.step) && !s.final);
    $('#b-close').hidden = !s.final; $('#b-close').disabled = !state.size;
    const hint = $('#c-hint');
    if (s.multi && state.picks.acomp.length === 1) { hint.hidden = false; hint.textContent = 'Quer mais um? Escolha outro ou toque em seguir.'; }
    else if (s.final) { hint.hidden = false; hint.textContent = state.size ? 'Bebida é opcional. É só fechar o pedido.' : 'Falta escolher o tamanho da marmita.'; }
    else hint.hidden = true;
    $('#b-reset').disabled = false;
  }
  function flipCard(cb) {
    return new Promise((res) => {
      if (reduce) { cb(); res(); return; }
      sfx.flip();
      gsap.timeline({ onComplete: res })
        .to(el.cardIn, { rotationX: -88, y: -6, duration: .22, ease: 'power2.in' })
        .add(cb)
        .fromTo(el.cardIn, { rotationX: 88, y: 6 }, { rotationX: 0, y: 0, duration: .5, ease: 'back.out(1.5)' });
    });
  }
  async function goTo(i, opts = {}) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    if (opts.instant) { state.step = i; save(); fillCard(); renderBowls(false); return; }
    state.step = i; save();
    await flipCard(() => { fillCard(); renderBowls(true); });
  }

  /* ---------- animação da mão ---------- */
  function steam(x, y) {
    if (reduce) return;
    for (let i = 0; i < 7; i++) {
      const p = document.createElement('div'); p.className = 'steam';
      const s = rand(1.4, 2.6) * U; p.style.width = p.style.height = s + 'px'; p.style.left = x - s / 2 + rand(-2, 2) * U + 'px'; p.style.top = y - s / 2 + 'px';
      el.fx.appendChild(p);
      gsap.fromTo(p, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1.2, duration: .3, delay: i * .06 });
      gsap.to(p, { y: -rand(4, 7) * U, x: rand(-1.5, 1.5) * U, opacity: 0, scale: 2, duration: 1.3, delay: .25 + i * .06, ease: 'sine.out', onComplete: () => p.remove() });
    }
  }
  function playPick(bowl, item, slotKey, opts) {
    return new Promise((resolve) => {
      const sl = slotEl(slotKey), sr = sl.getBoundingClientRect(), sx = sr.left + sr.width / 2, sy = sr.top + sr.height / 2;
      const finish = () => { setSlot(slotKey, item); resolve(); };
      const grow = (f) => { f.innerHTML = slotContent(item); };
      if (reduce) { finish(); return; }
      const fw = 5 * U, fh = 5 * U, hand = el.hand;
      const fly = makeDisc(item.img, fw);
      const rad = getComputedStyle(sl).borderRadius;
      const slotR = parseFloat(rad) || 12;
      const bfood = $('.food', bowl);
      const tl = gsap.timeline({ onComplete: finish });
      const land = () => {
        tl.add(() => grow(fly))
          .to(fly, { scaleX: .86, scaleY: 1.2, duration: .12, ease: 'power1.in' })
          .to(fly, { x: sr.left, y: sr.top, width: sr.width, height: sr.height, borderRadius: slotR, scaleX: 1.12, scaleY: .88, duration: .16, ease: 'power2.in' })
          .add(() => { sfx.land(); steam(sx, sr.top + sr.height * .35); gsap.fromTo(el.tray, { y: 0 }, { y: U * .35, duration: .09, yoyo: true, repeat: 1, ease: 'sine.inOut', clearProps: 'y' }); })
          .to(fly, { scaleX: 1, scaleY: 1, duration: .55, ease: 'elastic.out(1.1,.35)' }, '>')
          .add(() => { setSlot(slotKey, item); fly.remove(); }, '>-0.3');
      };
      if (opts && opts.from) {
        gsap.set(fly, { x: opts.from.x - fw / 2, y: opts.from.y - fh / 2 });
        tl.to(fly, { x: sx - fw / 2, y: sy - fh / 2 - 3 * U, duration: .35, ease: 'power2.out' });
        land(); return;
      }
      const br = bowl.getBoundingClientRect(), bx = br.left + br.width / 2, by = br.top + br.height / 2;
      gsap.set(hand, { x: bx + 3 * U, y: innerHeight + 7 * U, rotation: 10, opacity: 1 });
      gsap.set(fly, { x: bx - fw / 2, y: by - fh / 2, opacity: 0, scale: .3 });
      tl.to(hand, { x: bx, y: by, rotation: 0, duration: .55, ease: 'power3.out' })
        .add(() => sfx.scoop())
        .to(hand, { y: by + .8 * U, duration: .12, yoyo: true, repeat: 1, ease: 'sine.inOut' })
        .fromTo(bfood, { scale: 1 }, { scale: .76, duration: .14, yoyo: true, repeat: 1, clearProps: 'transform' }, '<')
        .to(fly, { opacity: 1, scale: 1, duration: .22, ease: 'back.out(2.2)' }, '<.06');
      const o = { p: 0 }, cx = (bx + sx) / 2, cy = Math.min(by, sy) - 8 * U;
      tl.to(o, {
        p: 1, duration: .8, ease: 'power2.inOut',
        onUpdate: () => {
          const p = o.p, q = 1 - p;
          const x = q * q * bx + 2 * q * p * cx + p * p * sx, y = q * q * by + 2 * q * p * cy + p * p * sy;
          gsap.set(hand, { x, y, rotation: (sx - bx) / innerWidth * 22 * Math.sin(p * Math.PI) });
          gsap.set(fly, { x: x - fw / 2, y: y - fh / 2, rotation: p * 40 });
        }
      });
      land();
      tl.to(hand, { x: sx + 5 * U, y: innerHeight + 8 * U, rotation: 8, duration: .55, ease: 'power2.in' }, '-=.45')
        .set(hand, { opacity: 0 });
    });
  }

  /* ---------- escolher ---------- */
  async function choose(ref, opts) {
    if (busy || state.done) return false;
    const s = STEPS[state.step];
    if (s.final) return chooseFinal(ref);
    const idx = typeof ref === 'number' ? ref : s.items.findIndex((i) => i.id === ref);
    const item = s.items[idx]; if (!item) return false;
    let slotKey;
    if (s.multi) {
      const at = state.picks.acomp.indexOf(item.id);
      if (at >= 0) {
        state.picks.acomp.splice(at, 1); save();
        $$('.slot[data-slot^=acomp]', $('#stage')).forEach((e) => { e.innerHTML = ''; });
        state.picks.acomp.forEach((id, n) => setSlot(s.slots[n], itemById(id)));
        renderReceipt(); refreshTaken(); updateCardButtons(); return true;
      }
      const n = Math.min(state.picks.acomp.length, 1) + (state.picks.acomp.length >= 2 ? 0 : 0);
      slotKey = s.slots[state.picks.acomp.length < 2 ? state.picks.acomp.length : 1];
    } else {
      slotKey = s.slots[0];
      if (state.picks[s.key] === item.id) { if (!opts) { await advance(); } return true; }
    }
    busy = true;
    const bowl = $$('.bowl', el.bowls)[idx];
    if (s.multi) {
      if (state.picks.acomp.length >= 2) { state.picks.acomp[1] = item.id; } else state.picks.acomp.push(item.id);
    } else { state.picks[s.key] = item.id; }
    save();
    await playPick(bowl, item, slotKey, opts);
    renderReceipt(); refreshTaken(); updateCardButtons();
    if (s.multi && state.picks.acomp.length < 2) { busy = false; return true; }
    await sleep(380);
    await goTo(state.step + 1);
    busy = false;
    return true;
  }
  async function chooseFinal(ref) {
    const all = [...SIZES, ...DRINKS];
    const o = typeof ref === 'number' ? all[ref] : all.find((x) => x.id === ref);
    if (!o) return false;
    if (o.id.startsWith('size')) {
      state.size = o.code; $('#size-sticker b').textContent = o.code;
      if (!reduce) gsap.fromTo('#size-sticker', { scale: 0, rotation: -40 }, { scale: 1, rotation: -10, duration: .6, ease: 'back.out(2.6)' }); else gsap.set('#size-sticker', { scale: 1, rotation: -10 });
      sfx.land();
    } else {
      const on = state.drink !== o.id; state.drink = on ? o.id : null;
      setDrink(on ? o : null, true);
    }
    save(); renderReceipt(); refreshTaken(); updateCardButtons();
    return true;
  }
  function setDrink(o, anim) {
    const st = $('#drink-sticker');
    if (o) { st.innerHTML = drinkSVG(o); anim && !reduce ? gsap.fromTo(st, { scale: 0, rotation: 60 }, { scale: 1, rotation: 12, duration: .6, ease: 'back.out(2.4)' }) : gsap.set(st, { scale: 1, rotation: 12 }); sfx.land(); }
    else gsap.to(st, { scale: 0, duration: .25 });
  }
  async function advance() {
    if (busy || state.done) return;
    const s = STEPS[state.step];
    if (s.final || !stepDone(state.step)) return;
    busy = true; await goTo(state.step + 1); busy = false;
  }
  async function back() {
    if (busy || state.step === 0) return;
    if (state.done) return;
    busy = true; await goTo(state.step - 1); busy = false;
  }
  function clearTray(anim) {
    $$('.slot', $('#stage')).forEach((e) => {
      if (anim && e.firstChild && !reduce) gsap.to(e, { opacity: 0, duration: .25, onComplete: () => { e.innerHTML = ''; gsap.set(e, { opacity: 1 }); } });
      else e.innerHTML = '';
    });
    gsap.to('#size-sticker', { scale: 0, duration: .2 }); gsap.to('#drink-sticker', { scale: 0, duration: .2 });
  }
  async function reset(opts = {}) {
    if (busy && !opts.force) return;
    busy = true;
    state = fresh(); save();
    clearTray(true); renderReceipt();
    el.final.hidden = true; $('#foot').style.visibility = '';
    await goTo(0, {});
    busy = false;
  }
  async function surprise() {
    if (busy) return;
    if (state.done) await reset();
    state = fresh(); save(); clearTray(false); renderReceipt(); renderBowls(false); fillCard();
    for (let i = 0; i < 5; i++) {
      state.step = i; fillCard(); renderBowls(false);
      const s = STEPS[i]; const n = s.items.length;
      if (s.multi) { const a = Math.floor(rand(0, n)); let b = Math.floor(rand(0, n)); if (b === a) b = (b + 1) % n; await choose(a); await choose(b); }
      else await choose(Math.floor(rand(0, n)));
    }
    await choose(Math.floor(rand(0, 3)));
    if (Math.random() < .7) await choose(3 + Math.floor(rand(0, 3)));
  }

  /* ---------- finalizar ---------- */
  function confetti() {
    if (reduce) return;
    const cv = $('#confetti'), ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cols = ['#E5322D', '#FFD21F', '#FFF4DC', '#FF7A1A', '#ffffff', '#141414'];
    const P = [];
    const add = (x, y, vx, vy) => P.push({ x, y, vx, vy, w: rand(6, 12), h: rand(9, 18), r: rand(0, 6), vr: rand(-.3, .3), c: pickRand(cols), t: rand(0, 6) });
    for (let i = 0; i < 90; i++) add(rand(0, innerWidth), rand(-300, -20), rand(-1.5, 1.5), rand(1, 4));
    for (let i = 0; i < 60; i++) add(0, innerHeight, rand(4, 14), -rand(10, 22));
    for (let i = 0; i < 60; i++) add(innerWidth, innerHeight, -rand(4, 14), -rand(10, 22));
    const t0 = performance.now();
    (function loop(now) {
      const el2 = now - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      P.forEach((p) => {
        p.vy += .22; p.vx *= .992; p.vy *= .992; p.x += p.vx + Math.sin(p.t) * .8; p.y += p.vy; p.r += p.vr; p.t += .08;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t));
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (el2 < 5200) requestAnimationFrame(loop); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }
  function buildFinal() {
    const ft = $('#f-tray'), fr = $('#f-receipt');
    ft.innerHTML = ''; fr.innerHTML = '';
    const bob = el.tray.cloneNode(true); bob.setAttribute('aria-hidden', 'true');
    bob.querySelector('#drink-sticker').style.transform = 'scale(' + (state.drink ? 1 : 0) + ') rotate(12deg)';
    bob.querySelector('#size-sticker').style.transform = state.size ? 'scale(1) rotate(-10deg)' : 'scale(0)';
    ft.appendChild(bob);
    const paper = $('#r-paper').cloneNode(true); paper.removeAttribute('id');
    const rb = paper.querySelector('#r-btn'); if (rb) rb.remove();
    paper.querySelector('.r-total b').textContent = fmt(totalValue());
    paper.querySelector('.r-order').textContent = 'PEDIDO #' + state.order;
    barcode(paper.querySelector('.r-bars'), state.order);
    const th = document.createElement('p'); th.className = 'thanks'; th.textContent = 'OBRIGADA PELA PREFERÊNCIA!'; th.style.cssText = 'text-align:center;font-weight:700;font-size:.78em;letter-spacing:.12em;margin-top:.5em';
    paper.appendChild(th);
    fr.appendChild(paper);
  }
  async function finalize() {
    if (busy || state.done || !state.size) return false;
    busy = true;
    state.done = true; state.order = Math.floor(rand(1000, 9999)); save();
    renderReceipt(); sfx.fanfare(); confetti();
    buildFinal();
    el.final.hidden = false;
    $('#receipt').classList.remove('open');
    if (!reduce) {
      gsap.fromTo(el.final, { opacity: 0 }, { opacity: 1, duration: .5 });
      gsap.from('.f-head', { y: -80, rotation: -12, opacity: 0, duration: .8, ease: 'back.out(1.6)', delay: .15 });
      gsap.from('.f-tray', { x: -120, opacity: 0, duration: .8, ease: 'power3.out', delay: .25 });
      gsap.from('.f-receipt', { y: 200, opacity: 0, rotation: 8, duration: .9, ease: 'back.out(1.3)', delay: .35 });
      gsap.from('#f-again', { scale: 0, duration: .5, ease: 'back.out(2.5)', delay: .9 });
    }
    setTimeout(() => { try { $('#f-again').focus({ preventScroll: true }); } catch (e) {} }, 700);
    busy = false; return true;
  }

  /* ---------- eventos ---------- */
  $('#b-back').addEventListener('click', back);
  $('#b-next').addEventListener('click', advance);
  $('#b-reset').addEventListener('click', () => reset());
  $('#b-surprise').addEventListener('click', surprise);
  $('#b-close').addEventListener('click', finalize);
  $('#f-again').addEventListener('click', () => reset({ force: true }));
  $('#r-btn').addEventListener('click', async () => {
    if (state.done || busy) return;
    if (STEPS[state.step].final && state.size) { finalize(); return; }
    if (!STEPS[state.step].final) { busy = true; await goTo(5); busy = false; }
    if (mobile) { $('#receipt').classList.remove('open'); $('#r-handle').setAttribute('aria-expanded', 'false'); }
    if (!state.size && !reduce) gsap.fromTo('.bowl.token', { y: 0 }, { y: -10, yoyo: true, repeat: 3, duration: .12, stagger: .03, clearProps: 'transform' });
  });
  $('#r-handle').addEventListener('click', () => {
    const o = el.receipt.classList.toggle('open'); $('#r-handle').setAttribute('aria-expanded', String(o));
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (n < currentOptions().length) choose(n); }
    else if (e.key === 'Enter') {
      if (e.target.tagName === 'BUTTON') return;
      if (state.done) return;
      if (STEPS[state.step].final) finalize(); else advance();
    } else if (e.key === 'Backspace') { e.preventDefault(); back(); }
  });
  addEventListener('resize', layout);
  MQ.addEventListener && MQ.addEventListener('change', layout);

  /* ---------- init ---------- */
  function restore() {
    const s = state;
    ['base', 'feijao', 'fogao', 'verde'].forEach((k) => { if (s.picks[k]) setSlot(k, itemById(s.picks[k])); });
    s.picks.acomp.forEach((id, n) => setSlot('acomp' + (n + 1), itemById(id)));
    if (s.size) { $('#size-sticker b').textContent = s.size; gsap.set('#size-sticker', { scale: 1, rotation: -10 }); }
    if (s.drink) setDrink(DRINKS.find((d) => d.id === s.drink), false);
    shownTotal = totalValue(); renderReceipt();
    fillCard(); renderBowls(false);
    if (s.done) { buildFinal(); el.final.hidden = false; }
  }
  layout();
  restore();
  if (!reduce) {
    gsap.from('#tray-wrap', { y: 60, opacity: 0, rotation: -6, duration: .9, ease: 'back.out(1.4)', delay: .1 });
    gsap.from('#table-wrap', { x: -120, opacity: 0, duration: .9, ease: 'power3.out' });
    gsap.from('#card', { y: 80, opacity: 0, duration: .8, ease: 'back.out(1.5)', delay: .3 });
    gsap.from('#receipt', { y: -60, opacity: 0, duration: .8, ease: 'power3.out', delay: .4, clearProps: 'opacity,transform' });
    gsap.from('#logo', { y: -40, opacity: 0, rotation: -8, duration: .7, delay: .5 });
    gsap.from('.bowl', { scale: 0, rotation: -35, opacity: 0, duration: .55, ease: 'back.out(1.8)', stagger: .07, delay: .5, clearProps: 'transform,opacity' });
  }

  window.__dm = {
    get state() { return JSON.parse(JSON.stringify(state)); },
    get busy() { return busy; },
    total: totalValue,
    options: () => currentOptions().map((o) => o.id),
    choose, next: advance, back, reset, surprise, finalize, goTo: (i) => goTo(i),
    fast(v) { window.__fast = v || 1; gsap.globalTimeline.timeScale(v || 1); }
  };
})();
