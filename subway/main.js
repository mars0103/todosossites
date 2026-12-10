/* Monte do seu jeito · montador de sub (conceito, sem vínculo oficial com a Subway) */
(function () {
  const D = window.SW_DATA, CFG = window.SUBWAY_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MQ = matchMedia('(max-width:820px),(max-aspect-ratio:4/5)');
  const KEY = 'sw-order-v1';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / (window.__fast || 1)));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickRand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const fresh = () => ({ step: 0, base: null, bread: null, toasted: false, protein: null, cheese: null, veg: [], sauce: [], season: [], extras: [], combo: [], paint: {}, dust: {}, tab: {}, order: null, done: false });
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { state = fresh(); }
  if (!state || !Array.isArray(state.veg) || !state.paint) state = fresh();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  let U = 14, mobile = false, busy = false;
  const el = {
    bowls: $('#bowls'), card: $('#card'), cardIn: $('.card-in'), hand: $('#hand'), fx: $('#fx'), sub: $('#sub'), bob: $('#sub-bob'),
    bread: $('#bread'), lid: $('#lid'), band: $('#band'), lays: $('#lays'), props: $('#props'), hit: $('#sub-hit'),
    lines: $('#r-lines'), receipt: $('#receipt'), final: $('#final'), tabs: $('#c-tabs')
  };
  const layer = {}; $$('.lay', el.lays).forEach((l) => { layer[l.dataset.cat] = l; });

  /* ---------- passos e itens ---------- */
  const steps = () => D.STEPS.filter((s) => !(s.key === 'bread' && state.base === 'salada'));
  const curStep = () => steps()[Math.min(state.step, steps().length - 1)];
  const tabIdx = (s) => (s.groups ? Math.min(state.tab[s.key] || 0, s.groups.length - 1) : 0);
  const itemsOf = (s) => (s.groups ? s.groups[tabIdx(s)].items : s.items);
  const allOf = (s) => (s.groups ? s.groups.flatMap((g) => g.items) : s.items);
  const itemBy = (key, id) => D.byId(key, id);
  const isMulti = (s) => s.type === 'multi';
  const isSalad = () => state.base === 'salada';
  const baseObj = () => D.BASES.find((b) => b.id === state.base);
  const breadObj = () => D.BREADS.find((b) => b.id === (state.bread || 'italiano'));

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
    scoop() { tone(420, .1, 'triangle', .1, -160); },
    land() { tone(240, .14, 'sine', .18, -120); },
    squirt() { tone(520, .12, 'sawtooth', .04, -200); tone(380, .16, 'sawtooth', .03, -120, .08); },
    shake() { tone(1800, .05, 'square', .02); tone(2100, .05, 'square', .02, 0, .06); },
    flip() { tone(300, .08, 'sawtooth', .04, 200); },
    ding() { tone(880, .12, 'square', .04); tone(1320, .18, 'square', .04, 0, .07); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .13, 0, i * .11)); }
  };
  $('#snd').addEventListener('click', (e) => {
    soundOn = !soundOn;
    if (soundOn && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) { soundOn = false; } }
    e.currentTarget.setAttribute('aria-pressed', String(soundOn));
    e.currentTarget.setAttribute('aria-label', soundOn ? 'Desligar o som' : 'Ligar o som');
    if (soundOn) sfx.ding();
  });

  /* ---------- ferramentas (bisnaga e saleiro) ---------- */
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
    return '#' + [f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('');
  }
  let gid = 0;
  function bottleSVG(color) {
    const id = 'b' + (gid++), dk = shade(color, -.25);
    return '<svg viewBox="0 0 60 130" aria-hidden="true"><defs><linearGradient id="' + id + 'g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#cfd8d2" stop-opacity=".9"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="M11 26Q11 12 30 10Q49 12 49 26L49 92Q49 106 36 110L24 110Q11 106 11 92Z"/></clipPath></defs>' +
      '<path d="M11 26Q11 12 30 10Q49 12 49 26L49 92Q49 106 36 110L24 110Q11 106 11 92Z" fill="url(#' + id + 'g)"/>' +
      '<g clip-path="url(#' + id + 'c)"><rect x="8" y="44" width="46" height="70" fill="' + color + '"/><rect x="8" y="44" width="46" height="6" fill="' + dk + '" opacity=".35"/></g>' +
      '<path d="M11 26Q11 12 30 10Q49 12 49 26L49 92Q49 106 36 110L24 110Q11 106 11 92Z" fill="none" stroke="#9fb0a6" stroke-width="1.2"/>' +
      '<rect x="16" y="20" width="5" height="62" rx="2.5" fill="#fff" opacity=".6"/>' +
      '<path d="M22 108h16l-2 6H24z" fill="#e9eeea"/><path d="M25 113h10l-3 15h-4z" fill="' + color + '" stroke="' + dk + '" stroke-width="1"/>' +
      '<rect x="13" y="4" width="34" height="9" rx="3" fill="#0A6B33"/></svg>';
  }
  function shakerSVG(color, style) {
    const id = 's' + (gid++), light = style === 'salt';
    return '<svg viewBox="0 0 60 120" aria-hidden="true"><defs><linearGradient id="' + id + 'g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#cfd8d2" stop-opacity=".85"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="M12 8h36v70H12z"/></clipPath></defs>' +
      '<path d="M12 8h36v76H12z" fill="url(#' + id + 'g)"/>' +
      '<g clip-path="url(#' + id + 'c)"><rect x="10" y="18" width="40" height="70" fill="' + color + '" opacity="' + (light ? '.95' : '.9') + '"/></g>' +
      '<path d="M12 8h36v76H12z" fill="none" stroke="#9fb0a6" stroke-width="1.2"/><rect x="17" y="12" width="4" height="58" rx="2" fill="#fff" opacity=".65"/>' +
      '<path d="M10 84h40l-2 22a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="#c9d1cd"/><path d="M10 84h40l-.6 7H10.6z" fill="#e8eeeb"/>' +
      '<g fill="#5b6560"><circle cx="22" cy="99" r="1.6"/><circle cx="30" cy="102" r="1.6"/><circle cx="38" cy="99" r="1.6"/><circle cx="26" cy="106" r="1.4"/><circle cx="34" cy="106" r="1.4"/></g></svg>';
  }
  const toolFor = (item) => (item.kind === 'season' ? shakerSVG(item.color, item.style) : bottleSVG(item.color));
  function makeTool(item) {
    const t = document.createElement('div'); t.className = 'tool'; t.innerHTML = toolFor(item);
    el.fx.appendChild(t); return t;
  }

  /* ---------- layout ---------- */
  let subW = 600, subH = 220, subRect = { left: 0, top: 0 };
  let pc, lc, dc, pctx, lctx, dctx, dpr = 1;
  pc = $('#paint'); lc = $('#live'); dc = $('#dust');
  pctx = pc.getContext('2d'); lctx = lc.getContext('2d'); dctx = dc.getContext('2d');
  function measure() {
    subW = el.sub.offsetWidth; subH = el.sub.offsetHeight;
    const r = el.sub.getBoundingClientRect(); subRect = { left: r.left, top: r.top };
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    [pc, lc, dc].forEach((c) => { c.width = Math.max(2, Math.round(subW * dpr)); c.height = Math.max(2, Math.round(subH * dpr)); });
    repaintAll();
  }
  let mTimer = 0;
  const measureSoon = () => { cancelAnimationFrame(mTimer); mTimer = requestAnimationFrame(measure); };
  function layout() {
    mobile = MQ.matches;
    U = mobile ? innerWidth / 39 : Math.min(innerWidth / 100, innerHeight / 62.5);
    document.documentElement.style.setProperty('--u', U + 'px');
    positionBowls(); measureSoon();
  }

  /* ---------- zonas e peças ---------- */
  function zonePos(item, spec, si, mult) {
    const rng = mulberry(hash(item.id + si));
    const out = [];
    const bowl = isSalad();
    const len15 = !bowl && baseObj() && baseObj().len === 15;
    let n = Math.max(2, Math.round(spec.n * (bowl ? 1.5 : len15 ? .62 : 1) * (mult || 1)));
    if (spec.n === 1) n = 1;
    for (let i = 0; i < n; i++) {
      let x, y, w = spec.s * (bowl ? 1.5 : 1) * (spec.spin ? .8 + rng() * .45 : .92 + rng() * .16);
      if (bowl) {
        const a = i * 2.39996 + rng() * .8, r = (spec.cat === 'prot' ? .17 : .3) * Math.sqrt((i + .5) / n) + rng() * .02;
        x = .5 + Math.cos(a) * r; y = .5 + Math.sin(a) * r;
      } else {
        const t = (i + .5) / n;
        x = .12 + .76 * t + (rng() - .5) * .06;
        y = .715 + (rng() - .5) * (spec.cat === 'veg' ? .12 : .09);
      }
      const mk = spec.mask || spec.spin ? { cx: 35 + rng() * 30, cy: 35 + rng() * 30, rx: 62 + rng() * 22, ry: 58 + rng() * 22 } : null;
      out.push({ x, y, w, rot: spec.spin ? rng() * 360 : (rng() - .5) * (spec.cat === 'cheese' ? 16 : 40), flip: rng() < .5 ? -1 : 1, mk });
    }
    out.sort(() => rng() - .5);
    return out;
  }
  const placed = {};
  function placeItem(item, o = {}) {
    if (placed[item.id] || !item.sprites) return Promise.resolve();
    const els = []; placed[item.id] = els;
    let k = 0, last = 0;
    item.sprites.forEach((spec, si) => {
      const host = layer[spec.cat];
      zonePos(item, spec, si, o.mult).forEach((p) => {
        const im = new Image(); im.className = 'pc'; im.src = spec.img; im.alt = ''; im.decoding = 'async'; im.draggable = false;
        im.style.width = p.w * 100 + '%'; im.style.left = p.x * 100 + '%'; im.style.top = p.y * 100 + '%';
        if (p.mk) { const g = 'radial-gradient(ellipse ' + p.mk.rx + '% ' + p.mk.ry + '% at ' + p.mk.cx + '% ' + p.mk.cy + '%,#000 66%,transparent 84%)'; im.style.webkitMaskImage = g; im.style.maskImage = g; }
        gsap.set(im, { xPercent: -50, yPercent: -50, rotation: p.rot, scaleX: p.flip, scaleY: 1 });
        host.appendChild(im); els.push(im);
        if (o.animate && !reduce) {
          const d = k++ * .075; last = d;
          gsap.fromTo(im, { y: -U * 9, rotation: p.rot + 28, scaleX: p.flip * 1.28, scaleY: 1.28, opacity: 0 },
            { y: 0, rotation: p.rot, scaleX: p.flip, scaleY: 1, opacity: 1, duration: .46, delay: d, ease: 'power2.in', immediateRender: true,
              onComplete: () => gsap.fromTo(im, { scaleX: p.flip * 1.05, scaleY: .93 }, { scaleX: p.flip, scaleY: 1, duration: .35, ease: 'elastic.out(1.2,.4)' }) });
        }
      });
    });
    if (o.animate && !reduce) return sleep((last + .5) * 1000);
    return Promise.resolve();
  }
  function removeItem(id, anim) {
    const els = placed[id]; if (!els) return;
    delete placed[id];
    els.forEach((im, i) => {
      if (anim && !reduce) gsap.to(im, { opacity: 0, scale: .5, y: -U * 1.5, duration: .22, delay: i * .015, onComplete: () => im.remove() });
      else im.remove();
    });
  }

  /* ---------- tinta: molhos, cremosos e temperos ---------- */
  function strokePts(item, pass) {
    const rng = mulberry(hash(item.id) + pass * 977);
    const bowl = isSalad(), len15 = !bowl && baseObj() && baseObj().len === 15;
    const pts = [];
    const lane = Math.max(0, state.sauce.indexOf(item.id)), N = bowl ? 70 : len15 ? 60 : 96, cyc = bowl ? 4 : len15 ? 3 : 5, ph0 = pass * Math.PI * .7 + lane * 1.9 + rng() * .6;
    for (let i = 0; i <= N; i++) {
      const t = i / N, s = Math.sin(t * cyc * Math.PI * 2 + ph0), tri = Math.sign(s) * Math.pow(Math.abs(s), .45);
      let x, y;
      if (bowl) {
        const u = 2 * t - 1, R = .31, amp = R * Math.sqrt(Math.max(0, 1 - u * u)) * .92;
        x = .5 + u * R * .96 + (rng() - .5) * .006; y = .5 + tri * amp * (1 - lane * .12) + (lane - 1) * .035;
      } else {
        x = .1 + .8 * t + (rng() - .5) * .006; y = .715 + (lane - 1) * .02 + tri * .082 * (1 - lane * .1) + (rng() - .5) * .008;
      }
      pts.push([+x.toFixed(4), +y.toFixed(4)]);
    }
    return pts;
  }
  function drawStroke(ctx, pts, item, wf) {
    if (pts.length < 2) return;
    const W = subW * dpr, H = subH * dpr, lw = Math.max(2, wf * W);
    const P = pts.map((p) => [p[0] * W, p[1] * H]);
    const col = item.color, g = item.gloss == null ? .5 : item.gloss;
    const path = () => {
      ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
      ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(0, lw * .26); ctx.globalAlpha = .28; ctx.strokeStyle = '#1d0f00'; ctx.lineWidth = lw * 1.25; path(); ctx.stroke();
    ctx.restore(); ctx.save();
    ctx.globalAlpha = 1; ctx.strokeStyle = shade(col, -.2); ctx.lineWidth = lw; path(); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = lw * .8; path(); ctx.stroke();
    ctx.translate(-lw * .12, -lw * .2); ctx.globalAlpha = .12 + .5 * g; ctx.strokeStyle = '#fff'; ctx.lineWidth = lw * .2; path(); ctx.stroke();
    ctx.restore();
  }
  const strokeW = () => (isSalad() ? .0145 : .0082);
  function dustDot(ctx, item, x, y, r) {
    const s = dpr, st = item.style;
    ctx.save(); ctx.translate(x, y);
    if (st === 'salt') {
      ctx.fillStyle = 'rgba(30,30,30,.28)'; ctx.fillRect(.8 * s, 1 * s, (2 + r * 1.5) * s, (1.8 + r) * s);
      ctx.fillStyle = r > .5 ? '#fff' : '#f4f4f0'; ctx.rotate(r * 3); ctx.fillRect(0, 0, (2 + r * 1.5) * s, (1.8 + r) * s);
    } else if (st === 'pepper') {
      ctx.fillStyle = r > .4 ? '#14100e' : '#2c2521'; ctx.beginPath(); ctx.arc(0, 0, (1.1 + r * 1.1) * s, 0, 6.3); ctx.fill();
    } else {
      ctx.rotate(r * 6.3); ctx.fillStyle = r > .5 ? '#5f7a24' : '#7d9632';
      ctx.beginPath(); ctx.ellipse(0, 0, (2 + r * 2.4) * s, (1.1 + r * .9) * s, 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }
  function dustPoints(item, around, count, seed) {
    const rng = mulberry(seed), bowl = isSalad(), out = [];
    for (let i = 0; i < count; i++) {
      let x, y;
      if (around) { x = around[0] + (rng() - .5) * .09; y = around[1] + (rng() - .5) * .14; }
      else if (bowl) { const a = rng() * 6.283, r = .31 * Math.sqrt(rng()); x = .5 + Math.cos(a) * r; y = .5 + Math.sin(a) * r; }
      else { x = .1 + rng() * .8; y = .58 + rng() * .27; }
      out.push([+x.toFixed(4), +y.toFixed(4), +rng().toFixed(3)]);
    }
    return out;
  }
  const inZone = (nx, ny, pad = 0) => (isSalad() ? Math.hypot(nx - .5, ny - .5) < .34 + pad : nx > .08 - pad && nx < .92 + pad && ny > .52 - pad && ny < .9 + pad);
  function orderedPaintIds() { return [].concat(state.cheese ? [state.cheese] : [], state.sauce); }
  function repaintAll() {
    pctx.clearRect(0, 0, pc.width, pc.height); dctx.clearRect(0, 0, dc.width, dc.height);
    orderedPaintIds().forEach((id) => {
      const st = state.paint[id]; if (!st) return;
      const it = itemBy(id === state.cheese ? 'cheese' : 'sauce', id); if (!it) return;
      st.forEach((pts) => drawStroke(pctx, pts, it, strokeW()));
    });
    state.season.forEach((id) => {
      const arr = state.dust[id]; if (!arr) return; const it = itemBy('season', id);
      arr.forEach((p) => dustDot(dctx, it, p[0] * dc.width, p[1] * dc.height, p[2]));
    });
  }
  const toScreen = (nx, ny) => [subRect.left + nx * subW, subRect.top + ny * subH];

  /* corre a ferramenta pelo trajeto, pintando ao vivo */
  function runStroke(item, tool, from, pass) {
    return new Promise((resolve) => {
      const isSeason = item.kind === 'season';
      const pts = strokePts(item, pass);
      const [sx, sy] = toScreen(pts[0][0], pts[0][1]);
      const done = () => {
        if (!isSeason) {
          state.paint[item.id] = (state.paint[item.id] || []).concat([pts]);
          lctx.clearRect(0, 0, lc.width, lc.height); drawStroke(pctx, pts, item, strokeW());
        }
        gsap.to(tool, { opacity: 0, y: '-=' + U * 2, duration: .25, onComplete: () => tool.remove() });
        resolve();
      };
      if (reduce) {
        if (isSeason) { const arr = dustPoints(item, null, 80, hash(item.id) + pass); state.dust[item.id] = (state.dust[item.id] || []).concat(arr); arr.forEach((p) => dustDot(dctx, item, p[0] * dc.width, p[1] * dc.height, p[2])); tool.remove(); resolve(); }
        else done();
        return;
      }
      let burst = isSeason ? dustPoints(item, null, 90, hash(item.id) + pass * 31) : null, bi = 0;
      if (burst) burst.sort((a, b) => a[0] - b[0]);
      const o = { p: 0 }, tl = gsap.timeline({ onComplete: done });
      const startX = parseFloat(gsap.getProperty(tool, 'x')), startY = parseFloat(gsap.getProperty(tool, 'y'));
      tl.to(tool, { x: sx, y: sy - U * 1.2, rotation: isSeason ? 0 : -8, duration: .42, ease: 'power2.inOut' });
      tl.add(() => (isSeason ? sfx.shake() : sfx.squirt()));
      tl.to(o, {
        p: 1, duration: isSeason ? 1.1 : 1.0, ease: 'sine.inOut',
        onUpdate: () => {
          const i = Math.max(1, Math.round(o.p * (pts.length - 1))), pt = pts[Math.min(i, pts.length - 1)], [x, y] = toScreen(pt[0], pt[1]);
          gsap.set(tool, { x, y: y - U * 1.1, rotation: (isSeason ? Math.sin(o.p * 40) * 10 : -8 + Math.sin(o.p * 9) * 4) });
          if (isSeason) {
            const lim = Math.floor(o.p * burst.length);
            for (; bi < lim; bi++) { const p = burst[bi]; dustDot(dctx, item, p[0] * dc.width, p[1] * dc.height, p[2]); }
          } else { lctx.clearRect(0, 0, lc.width, lc.height); drawStroke(lctx, pts.slice(0, i + 1), item, strokeW()); }
        },
        onComplete: () => { if (isSeason) { state.dust[item.id] = (state.dust[item.id] || []).concat(burst); } }
      });
    });
  }

  /* ---------- sessão de pintura livre (arrastar a ferramenta) ---------- */
  let sess = null;
  function sessBegin(item) {
    if (!measuredOK()) measure();
    sess = { item, pts: [], last: null, seed: hash(item.id) + Date.now() % 997, dots: [] };
  }
  const measuredOK = () => subW > 10;
  function sessMove(cx, cy) {
    if (!sess) return false;
    const nx = (cx - subRect.left) / subW, ny = (cy - subRect.top) / subH;
    if (!inZone(nx, ny, .03)) { if (sess.pts.length) sessEnd(); return false; }
    const item = sess.item;
    if (sess.pendingEnsure) { sess.pendingEnsure = false; }
    if (item.kind === 'season') {
      if (sess.last && Math.hypot(nx - sess.last[0], (ny - sess.last[1]) * subH / subW) < .012) return true;
      sess.last = [nx, ny];
      const arr = dustPoints(item, [nx, ny], 6, sess.seed++);
      arr.forEach((p) => { if (inZone(p[0], p[1])) { sess.dots.push(p); dustDot(dctx, item, p[0] * dc.width, p[1] * dc.height, p[2]); } });
      return true;
    }
    if (sess.last && Math.hypot((nx - sess.last[0]) * subW, (ny - sess.last[1]) * subH) < 4) return true;
    sess.last = [nx, ny]; sess.pts.push([+nx.toFixed(4), +ny.toFixed(4)]);
    lctx.clearRect(0, 0, lc.width, lc.height); drawStroke(lctx, sess.pts, item, strokeW());
    return true;
  }
  function sessEnd() {
    if (!sess) return;
    const s = sess; sess = null;
    if (s.item.kind === 'season') {
      if (s.dots.length) { state.dust[s.item.id] = (state.dust[s.item.id] || []).concat(s.dots); save(); }
      return;
    }
    if (s.pts.length > 1) {
      state.paint[s.item.id] = (state.paint[s.item.id] || []).concat([s.pts]);
      lctx.clearRect(0, 0, lc.width, lc.height); drawStroke(pctx, s.pts, s.item, strokeW()); save();
    } else lctx.clearRect(0, 0, lc.width, lc.height);
  }

  /* arma a ferramenta: depois de tocar num molho/tempero, dá para arrastar sobre o sub */
  let armed = null;
  function arm(item) {
    armed = item; el.hit.classList.toggle('armed', !!item);
  }
  let hitDown = false;
  el.hit.addEventListener('pointerdown', (e) => {
    if (!armed || busy) return;
    hitDown = true; try { el.hit.setPointerCapture(e.pointerId); } catch (er) {}
    ensureChosen(armed); sessBegin(armed); sessMove(e.clientX, e.clientY); e.preventDefault();
  });
  el.hit.addEventListener('pointermove', (e) => { if (hitDown) sessMove(e.clientX, e.clientY); });
  const hitUp = () => { if (!hitDown) return; hitDown = false; sessEnd(); };
  el.hit.addEventListener('pointerup', hitUp); el.hit.addEventListener('pointercancel', hitUp);

  /* garante o item marcado no estado (sem animação) */
  function ensureChosen(item) {
    const s = curStep(), k = s.key;
    if (isMulti(s)) {
      if (!state[k].includes(item.id)) {
        if (s.max && state[k].length >= s.max) dropItem(k, state[k][0], false);
        state[k].push(item.id);
      }
    } else if (state[k] !== item.id) {
      if (state[k]) dropItem(k, state[k], false);
      state[k] = item.id;
    }
    save(); renderReceipt(); refreshTaken(); updateCardButtons();
  }
  /* remove um item do sub e do estado */
  function dropItem(key, id, anim) {
    const it = itemBy(key, id); if (!it) return;
    if (D.STEPS.find((s) => s.key === key).type === 'multi') state[key] = state[key].filter((x) => x !== id); else state[key] = null;
    if (it.sprites) removeItem(id, anim);
    if (it.kind === 'spread') { delete state.paint[id]; repaintAll(); }
    if (it.kind === 'season') { delete state.dust[id]; repaintAll(); }
    if (it.special === 'dobroq') { dobroOff(anim); }
    if (it.kind === 'side' || it.kind === 'drink') removeProp(id, anim);
    if (key === 'cheese') syncDobro(anim);
  }

  /* dobro de queijo */
  function dobroOff(anim) {
    removeItem('dobroq', anim);
    const ch = itemBy('cheese', state.cheese);
    if (ch && ch.kind === 'spread' && state.paint[ch.id] && state.paint[ch.id].length > 1) { state.paint[ch.id].pop(); repaintAll(); }
  }
  function dobroOn(anim) {
    const ch = state.cheese && itemBy('cheese', state.cheese);
    if (ch && ch.kind === 'spread') { state.paint[ch.id] = (state.paint[ch.id] || []).concat([strokePts(ch, 1)]); repaintAll(); return Promise.resolve(); }
    const q = itemBy('cheese', 'queijo');
    return placeItem({ id: 'dobroq', sprites: q.sprites }, { animate: anim, mult: 1 });
  }
  function syncDobro(anim) {
    if (!state.extras.includes('dobroq')) return;
    removeItem('dobroq', false);
    const ch = state.cheese && itemBy('cheese', state.cheese);
    if (ch && ch.kind === 'spread') { if (!state.paint[ch.id] || state.paint[ch.id].length < 2) state.paint[ch.id] = (state.paint[ch.id] || []).concat([strokePts(ch, 1)]); repaintAll(); }
    else dobroOn(anim);
  }

  /* ---------- acompanhamentos e bebidas na bancada ---------- */
  const propEls = {};
  function propSlot(item) {
    if (item.kind === 'drink') return { right: 1.2, bottom: .3, h: 9.5 };
    const i = state.combo.filter((id) => itemBy('combo', id).kind === 'side').indexOf(item.id);
    return { left: 1.6 + (i < 0 ? 0 : i) * 6.2, top: .2, h: item.id === 'chips' ? 4.6 : 4.2 };
  }
  function addProp(item, anim) {
    if (propEls[item.id]) return;
    const sl = propSlot(item), im = new Image(); im.className = 'prop'; im.src = item.img; im.alt = ''; im.draggable = false;
    const k = mobile ? .7 : 1;
    im.style.height = 'calc(var(--u)*' + sl.h * k + ')';
    if (sl.top != null) im.style.top = 'calc(var(--u)*' + sl.top + ')'; else im.style.bottom = 'calc(var(--u)*' + sl.bottom + ')';
    if (sl.right != null) im.style.right = 'calc(var(--u)*' + sl.right + ')'; else im.style.left = 'calc(var(--u)*' + sl.left + ')';
    el.props.appendChild(im); propEls[item.id] = im;
    const r = item.kind === 'drink' ? 4 : (item.id.length % 2 ? 8 : -8);
    gsap.set(im, { rotation: r });
    if (anim && !reduce) gsap.from(im, { y: -U * 16, opacity: 0, rotation: r + 40, duration: .6, ease: 'bounce.out' });
  }
  function removeProp(id, anim) {
    const im = propEls[id]; if (!im) return; delete propEls[id];
    if (anim && !reduce) gsap.to(im, { scale: 0, opacity: 0, duration: .22, onComplete: () => im.remove() }); else im.remove();
    // reposiciona as demais sides
    state.combo.filter((x) => itemBy('combo', x).kind === 'side').forEach((x, i) => { const e2 = propEls[x]; if (e2) e2.style.left = 'calc(var(--u)*' + (1.6 + i * 6.2) + ')'; });
  }

  /* ---------- sub: base, pão, reconstrução ---------- */
  function setBaseClass() {
    const b = baseObj();
    el.sub.className = b ? (b.kind === 'bowl' ? 'k-bowl' : b.len === 15 ? 'k-sub15' : 'k-sub30') : 'k-none';
    if (state.toasted && !isSalad()) el.sub.classList.add('toasted');
    if (b) el.bread.src = isSalad() ? 'assets/layer/bowl.webp' : breadObj().open;
  }
  function rebuildSub() {
    Object.keys(placed).forEach((id) => removeItem(id, false));
    Object.keys(propEls).forEach((id) => removeProp(id, false));
    setBaseClass(); measure();
    if (!state.base) return;
    const order = [['protein'], ['cheese'], ['extras'], ['veg']];
    if (state.protein) { const it = itemBy('protein', state.protein); it && placeItem(it); }
    if (state.cheese) { const it = itemBy('cheese', state.cheese); it && it.sprites && placeItem(it); }
    state.extras.forEach((id) => { const it = itemBy('extras', id); if (it && it.sprites) placeItem(it); });
    state.veg.forEach((id) => { const it = itemBy('veg', id); it && placeItem(it); });
    syncDobro(false);
    state.combo.forEach((id) => addProp(itemBy('combo', id), false));
    repaintAll();
  }

  /* ---------- tigelas ---------- */
  function bowlHTML(o, idx) {
    let inner;
    if (o.img) inner = '<img class="food" src="' + o.img + '" alt="" draggable="false">' + (o.badge ? '<span class="badge">' + o.badge + ' cm</span>' : '');
    else if (o.kind === 'season') inner = '<span class="tk" style="transform:rotate(180deg)">' + shakerSVG(o.color, o.style) + '</span>';
    else inner = '<span class="tk">' + o.token + '<small>' + (o.token === 'SEM' ? 'queijo' : 'sem recheio') + '</small></span>';
    return '<span class="dish"></span>' + inner + '<span class="tag">' + (o.short || o.name) + '</span><span class="stamp" aria-hidden="true">✓</span><span class="key" aria-hidden="true">' + (idx + 1) + '</span>';
  }
  const curItems = () => itemsOf(curStep());
  function renderBowls(animate) {
    const opts = curItems();
    el.bowls.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bowl'; b.dataset.id = o.id; b.dataset.idx = i;
      b.setAttribute('aria-label', o.name); b.setAttribute('aria-pressed', 'false');
      b.innerHTML = bowlHTML(o, i);
      el.bowls.appendChild(b); bindBowl(b, o);
    });
    positionBowls(); refreshTaken();
    if (animate && !reduce) gsap.from($$('.bowl', el.bowls), { scale: 0, rotation: -35, opacity: 0, duration: .55, ease: 'back.out(1.8)', stagger: .06, clearProps: 'transform,opacity' });
  }
  function positionBowls() {
    const bs = $$('.bowl', el.bowls); const n = bs.length; if (!n) return;
    const mB = Math.ceil(n / 2), mA = n - mB, maxm = mB;
    let Dd = Math.min(15, mB > 1 ? (46 - 4 * (mB - 1)) / mB : 15);
    Dd = mobile ? 13 : Math.max(11.5, Dd);
    bs.forEach((b) => b.style.setProperty('--bs', Dd * U + 'px'));
    if (mobile) { bs.forEach((b) => { b.style.left = b.style.top = ''; }); return; }
    const p = maxm > 1 ? Math.min(Dd + 4, (48 - Dd) / (maxm - 1)) : 0;
    const even = mA === mB;
    bs.forEach((b, i) => {
      const colB = i % 2 === 0, k = Math.floor(i / 2), m = colB ? mB : mA;
      const y = (k - (m - 1) / 2) * p + (even ? (colB ? -p / 4 : p / 4) : 0);
      const x = (colB ? 25.6 : 8.4) + 2.2 * (1 - Math.pow(y / 28, 2));
      b.style.left = (x + 31) * U + 'px'; b.style.top = (36 + y) * U + 'px';
    });
  }
  function isTaken(s, id) { return isMulti(s) ? state[s.key].includes(id) : state[s.key] === id; }
  function refreshTaken() {
    const s = curStep();
    $$('.bowl', el.bowls).forEach((b) => { const t = isTaken(s, b.dataset.id); b.classList.toggle('taken', t); b.setAttribute('aria-pressed', String(t)); });
  }

  /* arrastar (desktop) e clicar */
  let dragged = false;
  function bindBowl(b, o) {
    b.addEventListener('click', () => { if (dragged) { dragged = false; return; } choose(o.id); });
    if (o.special || o.token) return;
    let sx, sy, ghost = null, tool = null, down = false, pid, entered = false;
    b.addEventListener('pointerdown', (e) => { if (mobile || e.button || busy) return; down = true; entered = false; sx = e.clientX; sy = e.clientY; pid = e.pointerId; });
    b.addEventListener('pointermove', (e) => {
      if (!down) return;
      const paintKind = o.kind === 'spread' || o.kind === 'season';
      if (!ghost && !tool && Math.hypot(e.clientX - sx, e.clientY - sy) > 10 && !busy) {
        try { b.setPointerCapture(pid); } catch (er) {}
        dragged = true; b.classList.add('drag');
        if (paintKind) { tool = makeTool(o); gsap.set(tool, { x: e.clientX, y: e.clientY, rotation: -8 }); }
        else { ghost = makeFly(o.img, 7 * U, 5 * U); ghost.style.zIndex = 5; }
      }
      if (ghost) gsap.set(ghost, { x: e.clientX - 3.5 * U, y: e.clientY - 2.5 * U, rotation: (e.clientX - sx) * .05 });
      if (tool) {
        gsap.set(tool, { x: e.clientX, y: e.clientY });
        const nx = (e.clientX - subRect.left) / subW, ny = (e.clientY - subRect.top) / subH;
        if (!sess && inZone(nx, ny, .02) && state.base) { entered = true; ensureChosen(o); sessBegin(o); }
        if (sess) sessMove(e.clientX, e.clientY);
      }
    });
    const end = (e) => {
      if (!down) return; down = false; b.classList.remove('drag');
      if (tool) {
        const t = tool; tool = null; const had = entered; sessEnd();
        gsap.to(t, { opacity: 0, scale: .6, duration: .25, onComplete: () => t.remove() });
        if (had) { arm(o); sfx.land(); afterDragPaint(o); }
        setTimeout(() => { dragged = false; }, 50);
      } else if (ghost) {
        const g = ghost; ghost = null;
        const over = state.base && e.clientX > subRect.left - 20 && e.clientX < subRect.left + subW + 20 && e.clientY > subRect.top - 40 && e.clientY < subRect.top + subH + 30;
        if (over) { g.remove(); choose(o.id, { from: { x: e.clientX, y: e.clientY } }); }
        else gsap.to(g, { scale: 0, opacity: 0, duration: .25, onComplete: () => g.remove() });
        setTimeout(() => { dragged = false; }, 50);
      }
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }
  async function afterDragPaint(o) {
    renderReceipt(); refreshTaken(); updateCardButtons();
    const s = curStep();
    if (!isMulti(s)) { busy = true; await sleep(500); await goTo(state.step + 1); busy = false; }
  }
  function makeFly(src, w, h) {
    const d = document.createElement('div'); d.className = 'fly'; d.style.width = w + 'px'; d.style.height = h + 'px';
    d.innerHTML = '<img src="' + src + '" alt="">'; el.fx.appendChild(d); return d;
  }

  /* ---------- recibo ---------- */
  function receiptLines() {
    const L = [], s = state;
    const b = baseObj();
    L.push(b ? { k: 'base', l: b.name, p: 'OK' } : { k: 'base', l: 'Formato do sub', p: null });
    if (s.base && !isSalad()) L.push(s.bread ? { k: 'bread', l: 'Pão ' + D.BREADS.find((x) => x.id === s.bread).name + (s.toasted ? ' tostado' : ''), p: 'OK' } : { k: 'bread', l: 'Pão', p: null });
    if (s.protein) L.push({ k: 'protein', l: itemBy('protein', s.protein).name, p: 'OK' });
    if (s.cheese) L.push({ k: 'cheese', l: itemBy('cheese', s.cheese).name, p: 'OK' });
    const lst = (key, label) => { if (s[key].length) L.push({ k: key, l: label + ': ' + s[key].map((id) => (itemBy(key, id).short || itemBy(key, id).name)).join(', '), p: s[key].length + '' }); };
    lst('veg', 'Saladas'); lst('sauce', 'Molhos'); lst('season', 'Temperos'); lst('extras', 'Adicionais'); lst('combo', 'Combina');
    return L;
  }
  const countItems = () => (state.base ? 1 : 0) + (state.bread ? 1 : 0) + (state.protein ? 1 : 0) + (state.cheese ? 1 : 0) + state.veg.length + state.sauce.length + state.season.length + state.extras.length + state.combo.length;
  function renderReceipt() {
    const L = receiptLines();
    const have = new Map($$('li', el.lines).map((li) => [li.dataset.k, li]));
    const keys = new Set(L.map((x) => x.k));
    have.forEach((li, k) => { if (!keys.has(k)) li.remove(); });
    L.forEach((ln, idx) => {
      let li = have.get(ln.k); const isNew = !li;
      if (!li) { li = document.createElement('li'); li.dataset.k = ln.k; li.innerHTML = '<span></span><span></span>'; }
      li.classList.toggle('ph', ln.p === null);
      const [a, b] = li.children; const np = ln.p === null ? '--' : ln.p;
      const changed = a.textContent !== ln.l || b.textContent !== np;
      a.textContent = ln.l; b.textContent = np;
      const ref = el.lines.children[idx];
      if (ref !== li) el.lines.insertBefore(li, ref || null);
      if ((isNew || (changed && ln.p !== null)) && !reduce) gsap.fromTo(li, { opacity: 0, y: -8, backgroundColor: '#FCE300' }, { opacity: 1, y: 0, backgroundColor: 'rgba(252,227,0,0)', duration: .6, ease: 'power2.out' });
    });
    const n = countItems();
    $('#r-handle-total').textContent = n + (n === 1 ? ' item' : ' itens');
    $('.r-order', el.receipt).textContent = 'PEDIDO #' + (state.order || '----');
    $('#r-btn').textContent = state.done ? 'PEDIDO FECHADO' : 'FECHAR MEU PEDIDO';
    $('#r-btn').disabled = !!state.done;
  }
  function barcode(svg, seedN) {
    let s = (seedN || 1234) * 7919 % 2147483647, x = 0, h = '';
    while (x < 198) { s = s * 16807 % 2147483647; const w = 1 + (s % 4) * .9; if (((s >> 3) & 1) || x === 0) h += '<rect x="' + x.toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="34" fill="#111"/>'; x += w + 1 + ((s >> 5) % 3) * .8; }
    svg.innerHTML = h;
  }
  const dt = new Date(); $('.r-date').textContent = dt.toLocaleDateString('pt-BR') + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  barcode($('.r-bars'), 4242);

  /* ---------- cartão de passo ---------- */
  function stepDone(s) {
    if (s.final) return canClose();
    return isMulti(s) ? state[s.key].length > 0 : !!state[s.key];
  }
  const canClose = () => !!state.base && (isSalad() || !!state.bread) && !!state.protein;
  function fillCard() {
    const s = curStep(), all = steps();
    $('#c-step').textContent = 'PASSO ' + (state.step + 1) + '/' + all.length;
    $('#c-title').textContent = s.title; $('#c-desc').textContent = s.desc;
    if (s.groups) {
      el.tabs.hidden = false;
      el.tabs.innerHTML = '';
      s.groups.forEach((g, i) => {
        const t = document.createElement('button'); t.type = 'button'; t.setAttribute('role', 'tab'); t.textContent = g.label;
        t.setAttribute('aria-selected', String(i === tabIdx(s)));
        t.addEventListener('click', () => { if (busy) return; state.tab[s.key] = i; save(); fillCard(); renderBowls(true); });
        el.tabs.appendChild(t);
      });
    } else el.tabs.hidden = true;
    $('#b-toast').hidden = !s.toast;
    updateCardButtons();
  }
  function updateCardButtons() {
    const s = curStep();
    $('#b-back').disabled = state.step === 0;
    $('#b-next').hidden = !(stepDone(s) && !s.final);
    $('#b-close').hidden = !s.final; $('#b-close').disabled = !canClose();
    $('#b-toast').setAttribute('aria-pressed', String(!!state.toasted));
    $('#b-toast').textContent = state.toasted ? 'pão tostado ✓' : 'tostar o pão';
    const hint = $('#c-hint');
    if (s.final) { hint.hidden = false; hint.textContent = canClose() ? 'Cookie e bebida são opcionais. É só fechar o pedido.' : 'Falta escolher ' + (!state.base ? 'o formato' : (!isSalad() && !state.bread) ? 'o pão' : 'o recheio') + '.'; }
    else if (s.key === 'sauce' && state.sauce.length) { hint.hidden = false; hint.textContent = state.sauce.length + ' de 3 molhos. Arraste sobre o sub para passar mais.'; }
    else if (s.key === 'season' && state.season.length) { hint.hidden = false; hint.textContent = 'Arraste sobre o sub para temperar mais.'; }
    else hint.hidden = true;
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
    i = Math.max(0, Math.min(steps().length - 1, i));
    arm(null);
    if (opts.instant) { state.step = i; save(); fillCard(); renderBowls(false); return; }
    state.step = i; save();
    await flipCard(() => { fillCard(); renderBowls(true); });
    measureSoon();
  }

  /* ---------- mão ---------- */
  function steam(x, y) {
    if (reduce) return;
    for (let i = 0; i < 6; i++) {
      const p = document.createElement('div'); p.className = 'steam';
      const s = rand(1.4, 2.4) * U; p.style.width = p.style.height = s + 'px'; p.style.left = x - s / 2 + rand(-3, 3) * U + 'px'; p.style.top = y - s / 2 + 'px';
      el.fx.appendChild(p);
      gsap.fromTo(p, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1.2, duration: .3, delay: i * .06 });
      gsap.to(p, { y: -rand(4, 7) * U, x: '+=' + rand(-1.5, 1.5) * U, opacity: 0, scale: 2, duration: 1.3, delay: .25 + i * .06, ease: 'sine.out', onComplete: () => p.remove() });
    }
  }
  const targetPt = () => (isSalad() ? toScreen(.5, .52) : toScreen(.5, .7));
  /* mão pega do prato e solta no sub; as peças caem em seguida */
  function playPick(bowl, item, opts) {
    return new Promise((resolve) => {
      if (reduce) { placeItem(item).then(resolve); return; }
      const [tx, ty] = targetPt(), fw = 7 * U, fh = 5 * U, hand = el.hand;
      const fly = makeFly(item.img, fw, fh);
      const drop = async () => {
        sfx.land();
        gsap.to(fly, { scale: .4, opacity: 0, duration: .25, onComplete: () => fly.remove() });
        if (item.sprites && item.sprites[0] && item.sprites[0].cat === 'prot' && state.toasted) steam(tx, ty - U);
        await placeItem(item, { animate: true });
        resolve();
      };
      if (opts && opts.from) {
        gsap.set(fly, { x: opts.from.x - fw / 2, y: opts.from.y - fh / 2 });
        gsap.to(fly, { x: tx - fw / 2, y: ty - fh / 2 - 2 * U, duration: .3, ease: 'power2.out', onComplete: drop });
        return;
      }
      const br = bowl.getBoundingClientRect(), bx = br.left + br.width / 2, by = br.top + br.height / 2;
      const bfood = $('.food', bowl) || $('.tk', bowl);
      gsap.set(hand, { x: bx + 2 * U, y: innerHeight + 6 * U, rotation: 12, opacity: 1 });
      gsap.set(fly, { x: bx - fw / 2, y: by - fh / 2, opacity: 0, scale: .3 });
      const tl = gsap.timeline();
      tl.to(hand, { x: bx, y: by - 1.5 * U, rotation: 0, duration: .5, ease: 'power3.out' })
        .add(() => sfx.scoop())
        .to(hand, { y: by - .7 * U, duration: .1, yoyo: true, repeat: 1, ease: 'sine.inOut' })
        .fromTo(bfood, { scale: 1 }, { scale: .8, duration: .13, yoyo: true, repeat: 1, clearProps: 'transform' }, '<')
        .to(fly, { opacity: 1, scale: 1, duration: .2, ease: 'back.out(2)' }, '<.05');
      const o = { p: 0 }, cx = (bx + tx) / 2, cy = Math.min(by, ty) - 7 * U;
      tl.to(o, {
        p: 1, duration: .7, ease: 'power2.inOut',
        onUpdate: () => {
          const p = o.p, q = 1 - p;
          const x = q * q * bx + 2 * q * p * cx + p * p * tx, y = q * q * by + 2 * q * p * cy + p * p * ty;
          gsap.set(hand, { x, y: y - 1.5 * U, rotation: (tx - bx) / innerWidth * 18 * Math.sin(p * Math.PI) });
          gsap.set(fly, { x: x - fw / 2, y: y - fh / 2 - 1.2 * U, rotation: p * 20 });
        },
        onComplete: drop
      });
      tl.to(hand, { x: tx + 4 * U, y: innerHeight + 8 * U, rotation: 8, duration: .5, ease: 'power2.in' }, '>-.05').set(hand, { opacity: 0 });
    });
  }
  /* bisnaga ou saleiro voa do prato até o sub e corre o trajeto */
  function playTool(bowl, item) {
    return new Promise((resolve) => {
      const tool = makeTool(item);
      const br = bowl.getBoundingClientRect();
      gsap.set(tool, { x: br.left + br.width / 2, y: br.top + br.height / 2, rotation: 20, scale: .5, opacity: 0 });
      gsap.to(tool, { opacity: 1, scale: 1, duration: .25 });
      const pass = (state.paint[item.id] || []).length;
      runStroke(item, tool, null, pass).then(resolve);
    });
  }

  /* ---------- escolher ---------- */
  async function choose(ref, opts) {
    if (busy || state.done) return false;
    const s = curStep(), items = curItems();
    const item = typeof ref === 'number' ? items[ref] : (items.find((i) => i.id === ref) || allOf(s).find((i) => i.id === ref));
    if (!item) return false;
    const k = s.key;
    const bowl = $$('.bowl', el.bowls).find((b) => b.dataset.id === item.id) || $$('.bowl', el.bowls)[0];
    const needsBase = !['base'].includes(k) && !state.base;
    if (needsBase) { await goTo(0); return false; }
    /* já escolhido */
    if (isTaken(s, item.id)) {
      if (isMulti(s)) { dropItem(k, item.id, true); save(); renderReceipt(); refreshTaken(); updateCardButtons(); arm(null); return true; }
      if (!opts) { await advance(); }
      return true;
    }
    busy = true;
    try {
      if (k === 'base') {
        const prev = state.base;
        state.base = item.id;
        if (item.kind === 'bowl') state.bread = null;
        if (!state.bread && item.kind !== 'bowl') state.bread = null;
        const diff = prev !== item.id;
        setBaseClass(); measure();
        if (diff && prev) { rebuildSub(); }
        if (!reduce) gsap.fromTo(el.bob, { scale: .7, opacity: 0, y: U * 4 }, { scale: 1, opacity: 1, y: 0, duration: .6, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
        sfx.land();
      } else if (k === 'bread') {
        state.bread = item.id; setBaseClass(); el.lid.src = item.lid;
        if (!reduce) gsap.fromTo(el.bread, { x: U * 8, opacity: 0, rotation: 4 }, { x: 0, opacity: 1, rotation: 0, duration: .5, ease: 'back.out(1.5)', clearProps: 'transform,opacity' });
        sfx.land();
      } else if (k === 'protein') {
        if (state.protein) dropItem('protein', state.protein, true);
        state.protein = item.id;
        if (item.sprites && item.sprites.length) await playPick(bowl, item, opts);
        else sfx.land();
      } else if (k === 'cheese') {
        if (state.cheese) dropItem('cheese', state.cheese, true);
        state.cheese = item.id;
        if (item.kind === 'piece') await playPick(bowl, item, opts);
        else if (item.kind === 'spread') { await playTool(bowl, item); arm(item); }
        syncDobro(true);
      } else if (isMulti(s)) {
        if (s.max && state[k].length >= s.max) dropItem(k, state[k][0], true);
        if (k === 'combo' && item.kind === 'drink') state.combo.filter((id) => itemBy('combo', id).kind === 'drink').forEach((id) => dropItem('combo', id, true));
        if (k === 'combo' && item.kind === 'side') { const sides = state.combo.filter((id) => itemBy('combo', id).kind === 'side'); if (sides.length >= 3) dropItem('combo', sides[0], true); }
        state[k].push(item.id);
        if (item.special === 'dobroq') { if (!reduce) sfx.land(); await dobroOn(true); }
        else if (item.sprites) await playPick(bowl, item, opts);
        else if (item.kind === 'spread' || item.kind === 'season') { await playTool(bowl, item); arm(item); }
        else if (item.kind === 'side' || item.kind === 'drink') { addProp(item, true); sfx.land(); }
      }
    } finally { }
    save(); renderReceipt(); refreshTaken(); updateCardButtons();
    if (!isMulti(s)) { await sleep(380); await goTo(state.step + 1); }
    busy = false;
    return true;
  }
  async function advance() {
    if (busy || state.done) return;
    const s = curStep();
    if (s.final || !stepDone(s)) return;
    busy = true; await goTo(state.step + 1); busy = false;
  }
  async function back() {
    if (busy || state.step === 0 || state.done) return;
    busy = true; await goTo(state.step - 1); busy = false;
  }
  function clearSub(anim) {
    Object.keys(placed).forEach((id) => removeItem(id, anim));
    Object.keys(propEls).forEach((id) => removeProp(id, anim));
    pctx.clearRect(0, 0, pc.width, pc.height); dctx.clearRect(0, 0, dc.width, dc.height); lctx.clearRect(0, 0, lc.width, lc.height);
    gsap.set([el.lid, el.band], { opacity: 0 });
    $$('.fs-x', el.sub).forEach((n) => n.remove());
  }
  async function reset(opts = {}) {
    if (busy && !opts.force) return;
    busy = true;
    state = fresh(); save();
    clearSub(true); setBaseClass(); renderReceipt();
    el.final.hidden = true; $('#foot').style.visibility = '';
    gsap.set([el.bob, el.bread], { clearProps: 'all' });
    await goTo(0, {});
    busy = false;
  }
  /* aleatório, sem animação por prato */
  async function surprise() {
    if (busy) return;
    busy = true;
    state = fresh(); clearSub(false); setBaseClass();
    const base = pickRand(D.BASES); state.base = base.id;
    if (base.kind !== 'bowl') state.bread = pickRand(D.BREADS).id;
    state.toasted = base.kind !== 'bowl' && Math.random() < .5;
    const prot = pickRand(D.STEPS.find((s) => s.key === 'protein').groups.flatMap((g) => g.items)); state.protein = prot.id;
    const ch = pickRand(D.STEPS.find((s) => s.key === 'cheese').items); state.cheese = ch.id;
    const vegs = D.STEPS.find((s) => s.key === 'veg').groups.flatMap((g) => g.items);
    const pickN = (arr, n) => arr.slice().sort(() => Math.random() - .5).slice(0, n);
    state.veg = pickN(vegs, 3 + Math.floor(rand(0, 3))).map((i) => i.id);
    const sauces = D.STEPS.find((s) => s.key === 'sauce').groups.flatMap((g) => g.items);
    state.sauce = pickN(sauces, 1 + Math.floor(rand(0, 2))).map((i) => i.id);
    state.season = pickN(D.STEPS.find((s) => s.key === 'season').items, Math.floor(rand(0, 3))).map((i) => i.id);
    state.step = steps().length - 1;
    setBaseClass(); measure();
    state.cheese && itemBy('cheese', state.cheese).kind === 'spread' && (state.paint[state.cheese] = [strokePts(itemBy('cheese', state.cheese), 0)]);
    state.sauce.forEach((id) => { state.paint[id] = [strokePts(itemBy('sauce', id), 0)]; });
    state.season.forEach((id) => { state.dust[id] = dustPoints(itemBy('season', id), null, 70, hash(id)); });
    rebuildSub(); save(); renderReceipt(); fillCard(); renderBowls(true);
    busy = false;
  }

  /* ---------- finalizar ---------- */
  function confetti() {
    if (reduce) return;
    const cv = $('#confetti'), ctx = cv.getContext('2d'), dp = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dp; cv.height = innerHeight * dp; ctx.scale(dp, dp);
    const cols = ['#008938', '#F2B700', '#FCE300', '#ffffff', '#00491E'];
    const P = [];
    const add = (x, y, vx, vy) => P.push({ x, y, vx, vy, w: rand(6, 12), h: rand(9, 18), r: rand(0, 6), vr: rand(-.3, .3), c: pickRand(cols), t: rand(0, 6) });
    for (let i = 0; i < 90; i++) add(rand(0, innerWidth), rand(-300, -20), rand(-1.5, 1.5), rand(1, 4));
    for (let i = 0; i < 50; i++) add(0, innerHeight, rand(4, 14), -rand(10, 22));
    for (let i = 0; i < 50; i++) add(innerWidth, innerHeight, -rand(4, 14), -rand(10, 22));
    const t0 = performance.now();
    (function loop(now) {
      const e2 = now - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      P.forEach((p) => {
        p.vy += .22; p.vx *= .992; p.vy *= .992; p.x += p.vx + Math.sin(p.t) * .8; p.y += p.vy; p.r += p.vr; p.t += .08;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t)); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (e2 < 4800) requestAnimationFrame(loop); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }
  function summaryText() {
    const L = receiptLines().filter((x) => x.p !== null).map((x) => '- ' + x.l);
    return (CFG.whatsappIntro || 'Meu sub:') + '\n' + L.join('\n') + '\n(valores: consultar no site ou na loja)';
  }
  function buildFinal() {
    const fs = $('#f-sub-wrap'), fr = $('#f-receipt');
    fs.innerHTML = ''; fr.innerHTML = '';
    const b = breadObj();
    let inner;
    if (isSalad()) {
      const clone = el.bob.cloneNode(true); clone.removeAttribute('id');
      const src = $$('canvas', el.bob), dst = $$('canvas', clone);
      src.forEach((c, i) => { dst[i].width = c.width; dst[i].height = c.height; dst[i].getContext('2d').drawImage(c, 0, 0); dst[i].style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; });
      clone.style.cssText = 'position:absolute;inset:0'; $$('[id]', clone).forEach((n) => n.removeAttribute('id'));
      const wrap = document.createElement('div'); wrap.className = 'fs-sub bowl'; wrap.appendChild(clone); inner = wrap;
    } else {
      const wrap = document.createElement('div'); wrap.className = 'fs-sub';
      wrap.innerHTML = '<img class="fs-lid" src="' + b.lid + '" alt="Seu sub fechado"><div class="fs-band"><img src="assets/brand/logo.svg" alt=""></div>';
      inner = wrap;
    }
    const pp = document.createElement('div'); pp.className = 'fs-paper';
    fs.appendChild(pp); fs.appendChild(inner);
    const paper = $('#r-paper').cloneNode(true); paper.removeAttribute('id');
    const rb = paper.querySelector('#r-btn'); if (rb) rb.remove();
    paper.querySelector('.r-order').textContent = 'PEDIDO #' + state.order;
    barcode(paper.querySelector('.r-bars'), state.order);
    const th = document.createElement('p'); th.style.cssText = 'text-align:center;font-weight:700;font-size:.78em;letter-spacing:.12em;margin-top:.5em'; th.textContent = 'FOME? VEM DE SUB!';
    paper.appendChild(th);
    fr.appendChild(paper);
    const num = String(CFG.whatsappNumber || '').replace(/\D/g, '');
    $('#f-wa').href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(summaryText());
    $('#f-ifood').href = CFG.ifoodUrl || '#'; $('#f-99').href = CFG.food99Url || '#';
    $('#f-sub').textContent = baseObj().name + (isSalad() ? '' : ', pão ' + b.short.toLowerCase() + (state.toasted ? ' tostado' : '')) + '.';
  }
  async function closeSub() {
    if (isSalad() || reduce) return;
    el.lid.src = breadObj().lid;
    const tl = gsap.timeline();
    tl.fromTo(el.lid, { y: -U * 7, opacity: 0, scaleY: 1.1 }, { y: 0, opacity: 1, scaleY: 1, duration: .5, ease: 'power2.in' })
      .add(() => { sfx.land(); gsap.to(el.sub, { y: U * .3, duration: .08, yoyo: true, repeat: 1 }); })
      .to(el.lid, { scaleY: .94, duration: .1, yoyo: true, repeat: 1 })
      .fromTo(el.band, { y: -U * 8, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'back.out(1.5)' }, '+=.1');
    await sleep(1500);
  }
  async function finalize() {
    if (busy || state.done || !canClose()) return false;
    busy = true; arm(null);
    state.done = true; state.order = Math.floor(rand(1000, 9999)); save();
    await closeSub();
    renderReceipt(); sfx.fanfare(); confetti();
    buildFinal();
    el.final.hidden = false;
    $('#receipt').classList.remove('open');
    if (!reduce) {
      gsap.fromTo(el.final, { opacity: 0 }, { opacity: 1, duration: .5 });
      gsap.from('.f-head', { y: -80, rotation: -12, opacity: 0, duration: .8, ease: 'back.out(1.6)', delay: .15 });
      gsap.from('.f-sub', { x: -120, opacity: 0, duration: .8, ease: 'power3.out', delay: .25 });
      gsap.from('.f-receipt', { y: 200, opacity: 0, rotation: 8, duration: .9, ease: 'back.out(1.3)', delay: .35 });
      gsap.from('.f-cta > *', { scale: 0, duration: .5, ease: 'back.out(2.5)', delay: .8, stagger: .1 });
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
  $('#b-toast').addEventListener('click', () => {
    if (busy) return;
    state.toasted = !state.toasted; setBaseClass(); save(); renderReceipt(); updateCardButtons(); sfx.ding();
    if (state.toasted) { const [x, y] = toScreen(.5, .6); steam(x, y); }
  });
  $('#f-again').addEventListener('click', () => reset({ force: true }));
  $('#r-btn').addEventListener('click', async () => {
    if (state.done || busy) return;
    if (canClose()) { finalize(); return; }
    if (mobile) { $('#receipt').classList.remove('open'); $('#r-handle').setAttribute('aria-expanded', 'false'); }
    if (!state.base) await goTo(0);
  });
  $('#r-handle').addEventListener('click', () => {
    const o = el.receipt.classList.toggle('open'); $('#r-handle').setAttribute('aria-expanded', String(o));
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (n < curItems().length) choose(n); }
    else if (e.key === 'Enter') {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
      if (state.done) return;
      if (curStep().final) finalize(); else advance();
    } else if (e.key === 'Backspace') { e.preventDefault(); back(); }
  });
  addEventListener('resize', layout);
  MQ.addEventListener && MQ.addEventListener('change', layout);
  el.bread.addEventListener('load', measureSoon);

  /* ---------- pré-carregamento ---------- */
  function preload() {
    const urls = new Set(['assets/layer/bowl.webp']);
    D.BREADS.forEach((b) => { urls.add(b.open); urls.add(b.lid); });
    D.STEPS.forEach((s) => allOf(s).forEach((i) => { if (i.sprites) i.sprites.forEach((sp) => urls.add(sp.img)); }));
    const go = () => urls.forEach((u) => { const im = new Image(); im.src = u; im.decode && im.decode().catch(() => {}); });
    (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(go);
  }

  /* ---------- init ---------- */
  function restore() {
    state.step = Math.min(state.step, steps().length - 1);
    if (state.bread) el.lid.src = breadObj().lid;
    rebuildSub(); renderReceipt(); fillCard(); renderBowls(false);
    if (state.done) { buildFinal(); el.final.hidden = false; }
  }
  layout();
  restore();
  preload();
  if (!reduce) {
    gsap.from('#counter', { y: 60, opacity: 0, rotation: -6, duration: .9, ease: 'back.out(1.4)', delay: .1, clearProps: 'transform,opacity', onComplete: measureSoon });
    gsap.from('#table-wrap', { x: -120, opacity: 0, duration: .9, ease: 'power3.out' });
    gsap.from('#card', { y: 80, opacity: 0, duration: .8, ease: 'back.out(1.5)', delay: .3 });
    gsap.from('#receipt', { y: -60, opacity: 0, duration: .8, ease: 'power3.out', delay: .4, clearProps: 'opacity,transform' });
    gsap.from('#logo', { y: -40, opacity: 0, rotation: -8, duration: .7, delay: .5 });
    gsap.from('.bowl', { scale: 0, rotation: -35, opacity: 0, duration: .55, ease: 'back.out(1.8)', stagger: .07, delay: .5, clearProps: 'transform,opacity' });
  }

  window.__sw = {
    get state() { return JSON.parse(JSON.stringify(state)); },
    get busy() { return busy; },
    options: () => curItems().map((o) => o.id),
    choose, next: advance, back, reset, surprise, finalize, goTo: (i) => goTo(i), measure,
    fast(v) { window.__fast = v || 1; gsap.globalTimeline.timeScale(v || 1); }
  };
})();
