/* Garagem Vonixx: fluxo (splash -> escolha -> lavagem -> resultado), interacao e simulacao. */
(function () {
  'use strict';
  const T0 = performance.now();
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const D = window.VX, P = D.P, byId = D.byId;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const FLOOR_UV = .91, BR = 1.9, GW = 64, RATE = 7;
  const INIT = [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 0]];
  const LAB = { native: 'NATIVE', vlub: 'V-LUB + CLAY', jet: 'LAVADORA', towel: 'TOALHA', vpolish: 'V-POLISH' };

  const S = {
    screen: 'splash', model: 'strada', color: '978', pos: 28, tgt: null, vel: 0, held: null, pressed: false, hoverApply: false,
    compare: { on: false, x: .5 }, light: .45, show: 0, seed: 3.7, dirty: true, dpr: Math.min(window.devicePixelRatio || 1, 1.75), ready: false, t: 0, startedAt: 0
  };
  try { const sv = JSON.parse(localStorage.getItem('vx-garage') || '{}'); if (D.CARS[sv.model]) S.model = sv.model; if (D.COLORS.find(c => c.code === sv.color)) S.color = sv.color; } catch (e) { }
  const save = () => { try { localStorage.setItem('vx-garage', JSON.stringify({ model: S.model, color: S.color })); } catch (e) { } };

  const cvGL = $('#gl'), cvBG = $('#bg'), cvFX = $('#fx');
  let gl, fx, snd = new window.VXSound();
  const logoImg = new Image(); logoImg.src = 'assets/brand/logo-branco.webp';
  const logoLarge = new Image(); logoLarge.src = 'assets/brand/logo-vonixx.svg'; logoLarge.onload = () => { try { drawBG(); } catch (e) { } };
  let lay = { W: 1440, H: 900, s: 1, rect: { x: 0, y: 0, w: 800, h: 400 } };
  const car = () => D.CARS[S.model];
  const keyList = () => [...car().keys].sort((a, b) => a - b);
  const aspect = () => car().crop[0] / car().crop[1];

  /* ---------- layout ---------- */
  function layout() {
    const W = innerWidth, H = innerHeight, s = Math.min(W / 1440, H / 900);
    document.documentElement.style.fontSize = (16 * s) + 'px';
    const c = car(); const w = Math.min(W * .56, H * 1.0), h = w * c.crop[1] / c.crop[0];
    const contact = H * .765;
    lay = { W, H, s, rect: { x: (W - w) / 2, y: contact - FLOOR_UV * h, w, h } };
    S.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    cvBG.width = Math.round(W * S.dpr); cvBG.height = Math.round(H * S.dpr);
    fx.resize(W, H, S.dpr);
    drawBG(); S.dirty = true;
    const r = lay.rect; const cm = $('#compare'); cm.style.setProperty('--ct', (r.y + r.h * .02) + 'px'); cm.style.setProperty('--cb', (H - r.y - r.h * FLOOR_UV) + 'px');
    updateCompareX();
  }
  function drawBG() {
    const ctx = cvBG.getContext('2d'); ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    window.drawGarage(ctx, lay.W, lay.H, { show: S.show, logo: logoLarge });
  }

  /* ---------- carga ---------- */
  let loading = null;
  async function ensureCar(model, color) {
    const my = model + '/' + color; loading = my;
    $('#loader').classList.remove('off'); $('#loadBar').style.width = '0%'; $('#loadTxt').textContent = 'Carregando ' + D.CARS[model].name + '…';
    await gl.loadZones(model);
    const set = await gl.loadFrames(model, color, p => { $('#loadBar').style.width = (p * 100) + '%'; });
    if (loading !== my) return false;
    for (const k of [...gl.sets.keys()]) if (k !== my && !k.startsWith(model + '/')) gl.freeSet(k);
    for (const k of [...gl.sets.keys()]) if (k !== my) gl.freeSet(k);
    $('#loader').classList.add('off'); S.dirty = true; return true;
  }
  async function setModel(model, color) {
    const same = model === S.model && gl.masks.length;
    if (!same) S.ready = false;
    S.model = model; if (color) S.color = color;
    const ok = await ensureCar(S.model, S.color); if (!ok) return;
    if (!same) { gl.initMasks(aspect(), keyList().length); initMirror(); await loadZoneGrids(); }
    layout(); S.pos = car().hero; S.tgt = null; buildViews(); save(); S.ready = true; S.dirty = true; refreshChoose();
  }
  async function setColor(code) {
    S.color = code; const ok = await ensureCar(S.model, code); if (ok) { save(); refreshChoose(); S.dirty = true; }
  }

  /* ---------- espelho CPU (progresso) ---------- */
  let GH = 36, N = GW * GH, mir = [], zg = [];
  function initMirror() {
    GH = Math.round(GW / aspect()); N = GW * GH;
    mir = keyList().map(() => { const ch = new Float32Array(20 * N); for (let t = 0; t < 5; t++) for (let c = 0; c < 4; c++) ch.fill(INIT[t][c], (t * 4 + c) * N, (t * 4 + c + 1) * N); return { ch, cov: {} }; });
    P.forEach(p => mir.forEach(m => { m.cov[p.id] = new Float32Array(N); }));
  }
  function resetMirror() { initMirror(); }
  async function loadZoneGrids() {
    const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH; const x = cv.getContext('2d', { willReadFrequently: true });
    const out = [];
    for (const f of keyList()) {
      const im = new Image(); im.src = `assets/zone/${S.model}-${String(f).padStart(2, '0')}.png`; await im.decode();
      x.clearRect(0, 0, GW, GH); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, GW, GH); const d = x.getImageData(0, 0, GW, GH).data;
      const g = { glass: new Float32Array(N), rub: new Float32Array(N), paint: new Float32Array(N), body: new Float32Array(N) };
      for (let i = 0; i < N; i++) { const gl_ = d[i * 4] / 255, ru = d[i * 4 + 1] / 255 * (1 - gl_), bo = d[i * 4 + 2] / 255; g.glass[i] = gl_; g.rub[i] = ru; g.body[i] = bo; g.paint[i] = bo * (1 - gl_) * (1 - ru); }
      out.push(g);
    }
    zg = out;
  }
  function mirrorStamp(k, p, u, v, r, scale) {
    const m = mir[k], ch = m.ch, cov = m.cov[p.id], asp = aspect();
    const x0 = Math.max(0, Math.floor((u - r / asp) * GW)), x1 = Math.min(GW - 1, Math.ceil((u + r / asp) * GW)), y0 = Math.max(0, Math.floor((v - r) * GH)), y1 = Math.min(GH - 1, Math.ceil((v + r) * GH));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const cu = (i + .5) / GW, cv = (j + .5) / GH, d = Math.hypot((cu - u) * asp, cv - v); if (d >= r) continue;
      let b = 1 - d / r; b = b * b * (3 - 2 * b); const cell = j * GW + i;
      cov[cell] = Math.min(1, cov[cell] + b * scale * 1.6);
      for (const e of p.act) {
        let mv = 1; if (e.m) { mv = ch[(e.m[0] * 4 + e.m[1]) * N + cell]; if (e.m[2]) mv = 1 - mv; }
        for (let c = 0; c < 4; c++) { if (!e.d[c]) continue; const idx = (e.t * 4 + c) * N + cell; ch[idx] = clamp(ch[idx] + e.d[c] * scale * b * mv); }
      }
    }
  }
  function avgAt(k, t, c, u, v) { const i = clamp(Math.floor(u * GW), 0, GW - 1), j = clamp(Math.floor(v * GH), 0, GH - 1); return mir[k].ch[(t * 4 + c) * N + j * GW + i]; }

  const M = { clean: 0, paint: 0, glass: 0, rub: 0, gloss: 0, cov: {}, covMax: {}, views: 0, perKey: [], foam: 0, suds: 0, ironR: 0, wet: 0, used: 0 };
  function metrics() {
    const K = mir.length; if (!K || zg.length !== K || !S.ready) return;
    let aP = 0, aG = 0, aR = 0, gl_ = 0, foam = 0, suds = 0, ironR = 0, wet = 0; const per = [];
    const cov = {}; P.forEach(p => cov[p.id] = 0);
    for (let k = 0; k < K; k++) {
      const ch = mir[k].ch, z = zg[k]; let wP = 1e-6, wG = 1e-6, wR = 1e-6, wB = 1e-6, dP = 0, dG = 0, dR = 0, gl = 0, fo = 0, su = 0, ir = 0, we = 0, glT = 0, rT = 0;
      for (let i = 0; i < N; i++) {
        const pw = z.paint[i], gw = z.glass[i], rw = z.rub[i], bw = z.body[i]; if (bw < .02) continue;
        const f = ch[i], mud = ch[N + i], tar = ch[2 * N + i], iron = ch[3 * N + i], grit = ch[4 * N + i], swirl = ch[5 * N + i], foamv = ch[6 * N + i], sudsv = ch[7 * N + i];
        const ironr = ch[8 * N + i], wetv = ch[9 * N + i], gd = ch[11 * N + i], wax = ch[12 * N + i], seal = ch[13 * N + i], hyd = ch[14 * N + i], td = ch[15 * N + i];
        const ts = ch[16 * N + i], pl = ch[17 * N + i], gt = ch[18 * N + i], pol = ch[19 * N + i];
        wB += bw; fo += foamv * bw; su += sudsv * bw; ir += ironr * bw; we += wetv * bw;
        if (pw > 0) { wP += pw; dP += pw * (f * .3 + mud * .28 + tar * .14 + iron * .14 + grit * .09 + sudsv * .05 + foamv * .03 + ironr * .04); const prot = Math.max(wax * .8, seal, hyd * .95); gl += pw * (prot * .5 + pol * .15 + (1 - grit) * .15 + (1 - swirl * (1 - pol)) * .1); }
        if (gw > 0) { wG += gw; dG += gw * gd; glT += gw * gt; }
        if (rw > 0) { wR += rw; dR += rw * (td * .85 + mud * .15); rT += rw * Math.max(ts, pl); }
      }
      const cp = clamp(1 - dP / wP), cg = clamp(1 - dG / wG), cr = clamp(1 - dR / wR);
      const g = clamp((gl / wP + .05 * (glT / wG) + .05 * (rT / wR)) * (.35 + .65 * cp));
      per.push({ clean: .6 * cp + .2 * cg + .2 * cr, paint: cp, glass: cg, rub: cr, gloss: g });
      aP += cp; aG += cg; aR += cr; gl_ += g; foam += fo / wB; suds += su / wB; ironR += ir / wB; wet += we / wB;
    }
    M.foam = foam / K; M.suds = suds / K; M.ironR = ironR / K; M.wet = wet / K;
    /* cobertura por produto e por vista, ponderada pela zona alvo */
    let used = 0; const covK = {};
    for (const p of P) {
      let s = 0, mx = 0; covK[p.id] = [];
      for (let k = 0; k < K; k++) { const w = zg[k][p.coverZone === 'glass' ? 'glass' : p.coverZone === 'rub' ? 'rub' : 'body'], c = mir[k].cov[p.id]; let a = 0, b = 1e-6; for (let i = 0; i < N; i++) { a += w[i] * Math.min(1, c[i]); b += w[i]; } const v = a / b; covK[p.id].push(v); s += v; mx = Math.max(mx, v); }
      M.cov[p.id] = s / K; M.covMax[p.id] = mx; if (mx >= .25) used++;
    }
    M.used = used;
    const touched = []; for (let k = 0; k < K; k++) if (P.some(p => covK[p.id][k] >= .3)) touched.push(k);
    const use = touched.length ? touched : per.map((_, i) => i);
    const av = f => use.reduce((a, k) => a + per[k][f], 0) / use.length;
    M.paint = av('paint'); M.glass = av('glass'); M.rub = av('rub'); M.gloss = av('gloss'); M.clean = .6 * M.paint + .2 * M.glass + .2 * M.rub; M.perKey = per; M.views = touched.length;
  }
  const stepDone = st => st.ids.some(id => (M.covMax[id] || 0) >= .5);
  function nextStep() { return D.STEPS.find(s => !s.opt && !stepDone(s)); }

  /* ---------- HUD ---------- */
  function buildSteps() {
    $('#stepList').innerHTML = D.STEPS.map(s => `<li data-n="${s.n}"><span class="n">${s.n}</span><div><b>${s.name}</b>${s.opt ? ' <span class="opt">opcional</span>' : ''}<small>${s.hint}</small></div><i class="ck"></i></li>`).join('');
  }
  function buildShelf() {
    $('#shelf').innerHTML = P.map(p => `<div class="it" data-id="${p.id}" role="button" tabindex="0" aria-label="${p.name}"><span class="i" data-info="${p.id}" title="Ver ficha">i</span><div class="pic"><img src="assets/prod/${p.img}" alt="${p.name}" draggable="false"></div><div class="nm">${LAB[p.id] || p.short || p.name}</div></div>`).join('');
  }
  function buildViews() {
    $('#vDots').innerHTML = keyList().map((f, i) => `<button class="vd" data-k="${i}" title="Vista ${i + 1}">${i + 1}<u></u></button>`).join('');
  }
  function hud() {
    $('#mClean').textContent = Math.round(M.clean * 100); $('#mGloss').textContent = Math.round(M.gloss * 100); $('#mUsed').textContent = M.used;
    for (const [id, v] of [['Paint', M.paint], ['Glass', M.glass], ['Rub', M.rub]]) { $('#z' + id).style.width = (v * 100) + '%'; $('#z' + id + 'V').textContent = Math.round(v * 100) + '%'; }
    $('#gBar').style.width = (M.gloss * 100) + '%'; $('#mViews').textContent = M.views; $('#btnApply').disabled = !S.held; $('#btnAll').disabled = !S.held;
    const nx = nextStep();
    $$('#stepList li').forEach(li => { const st = D.STEPS[+li.dataset.n - 1]; li.classList.toggle('done', stepDone(st)); li.classList.toggle('act', nx && nx.n === st.n); });
    $$('.it').forEach(el => { const id = el.dataset.id; el.classList.toggle('rec', !!(nx && nx.ids.includes(id)) && S.held?.id !== id && S.screen === 'wash'); el.classList.toggle('did', (M.covMax[id] || 0) >= .25); el.classList.toggle('held', S.held?.id === id); });
    const idx = nearestKey(), pk = M.perKey;
    $$('.vd').forEach((b, i) => { b.classList.toggle('on', i === idx); b.querySelector('u').style.width = pk[i] ? (pk[i].clean * 100) + '%' : 0; });
    coachUpdate();
  }
  let coachT = 0;
  function coach(msg) { const c = $('#coach'); if (!msg) { c.classList.remove('on'); return; } $('#coachTxt').textContent = msg; c.classList.add('on'); }
  function coachUpdate() {
    if (S.screen !== 'wash') { if (S.screen === 'choose') coach('O carro chegou sujo da estrada. Escolha o modelo e a cor, e arraste para girar.'); else if (S.screen === 'result') coach('Arraste a linha para comparar antes e depois, ou gire o carro no showroom.'); return; }
    const nx = nextStep(); let m;
    if (performance.now() < flashUntil) m = flashMsg;
    else if (!S.held && M.used === 0) m = 'Pegue um frasco na prateleira. A etapa 1 é a espuma ativa com V-FLOC.';
    else if (M.foam > .08) m = 'Há espuma sobre o carro. Deixe agir e enxágue com a Lavadora Pro.';
    else if (M.suds > .08) m = 'Sabão sobre a pintura. Enxágue com a Lavadora Pro.';
    else if (M.ironR > .06) m = 'O IZER reagiu (cor roxa). Enxágue para remover a contaminação.';
    else if (S.held) m = S.held.toolLabel + ': clique no carro e o Vonixx faz o resto. Shift+clique aplica nas 6 vistas.';
    else if (nx) m = 'Etapa ' + nx.n + ': ' + nx.hint;
    else m = 'Tudo coberto. Gire pelas 6 vistas e confira o resultado.';
    coach(m);
  }
  let flashMsg = '', flashUntil = 0;
  function toast(msg, ms = 3200) { flashMsg = msg; flashUntil = performance.now() + ms; coach(msg); }

  /* ---------- carro: pose, vistas ---------- */
  const frameIdx = () => ((Math.round(S.pos) % 30) + 30) % 30;
  const circ = (a, b) => { let d = ((b - a) % 30 + 30) % 30; return d > 15 ? d - 30 : d; };
  function nearestKey() { const K = keyList(), f = S.pos; let bi = 0, bd = 99; K.forEach((k, i) => { const d = Math.abs(circ(f, k)); if (d < bd) { bd = d; bi = i; } }); return bi; }
  function blendFor(f) {
    const K = keyList(); let i = -1; K.forEach((k, j) => { if (k <= f) i = j; }); if (i < 0) i = K.length - 1;
    const a = i, b = (i + 1) % K.length; const da = ((f - K[a]) % 30 + 30) % 30, span = (((K[b] - K[a]) % 30 + 30) % 30) || 30; let t = da / span; t = t * t * (3 - 2 * t);
    return { a, b, t };
  }
  function goKey(dir) { const K = keyList(), i = nearestKey(); const n = (i + dir + K.length) % K.length; S.tgt = K[n]; if (S.pos < 0) S.pos += 30; }
  function goToKey(i) { S.tgt = keyList()[i]; }

  /* ---------- render ---------- */
  function renderFrame() {
    if (!S.ready) return;
    const key = S.model + '/' + S.color, frames = gl.sets.get(key); if (!frames) return;
    const r = lay.rect, dpr = S.dpr, pw = Math.round(r.w * dpr), ph = Math.round(r.h * dpr);
    const f = frameIdx(), bl = blendFor(f);
    const common = { frames, zones: gl.zones.get(S.model), frame: f, light: S.light, show: S.show, seed: S.seed, cssW: r.w, cssH: r.h };
    const after = gl.renderCar('after', pw, ph, { ...common, setA: gl.masks[bl.a], setB: gl.masks[bl.b], t: bl.t });
    let list = [{ rt: after }];
    if (S.compare.on) {
      const before = gl.renderCar('before', pw, ph, { ...common, setA: gl.initSet, setB: gl.initSet, t: 0 });
      const cx = r.x + S.compare.x * r.w; list = [{ rt: before, clip: [0, cx] }, { rt: after, clip: [cx, 1e5] }];
    }
    gl.present(list, lay.W, lay.H, dpr, r, FLOOR_UV, true);
  }
  function updateCompareX() { const r = lay.rect; $('#compare').style.left = (r.x + S.compare.x * r.w) + 'px'; }
  function setCompare(on) {
    S.compare.on = on; const c = $('#compare'); c.classList.toggle('on', on); S.dirty = true;
    if (on && !c.querySelector('span')) { c.insertAdjacentHTML('beforeend', '<span class="l">Antes</span><span class="r">Depois</span>'); }
    updateCompareX(); $('#btnCompare').setAttribute('aria-pressed', on);
  }

  /* ---------- aplicacao de produtos ---------- */
  const ptr = { x: 0, y: 0, lx: null, ly: null, over: false };
  function toUV(x, y) { const r = lay.rect; return [(x - r.x) / r.w, (y - r.y) / r.h]; }
  function stampAt(p, u, v, dt, k) {
    const r = p.r * BR; gl.stamp(k, p.act, u, v, r, dt * RATE); mirrorStamp(k, p, u, v, r, dt * RATE);
  }
  function applyTool(dt) {
    if (AUTO) return; const p = S.held; if (!p || S.screen !== 'wash' || S.tgt != null || S.dragging) { endApply(); return; }
    const active = S.pressed || (S.hoverApply && ptr.over);
    const [u, v] = toUV(ptr.x, ptr.y); const inside = u >= 0 && u <= 1 && v >= 0 && v <= 1;
    if (!active || !inside) { endApply(); ptr.lx = null; return; }
    const k = nearestKey();
    if (Math.abs(circ(S.pos, keyList()[k])) > .6) return;
    /* pre-requisitos reais da ficha */
    if (p.need === 'wet' && avgAt(k, 2, 1, u, v) < .2) { if (performance.now() > flashUntil) toast(p.needMsg); }
    if (p.need === 'tireclean' && avgAt(k, 3, 3, u, v) > .5) { if (performance.now() > flashUntil) toast(p.needMsg); }
    let n = 1, du = 0, dv = 0; if (ptr.lx != null) { const [lu, lv] = toUV(ptr.lx, ptr.ly); du = u - lu; dv = v - lv; const dist = Math.hypot(du * lay.rect.w, dv * lay.rect.h); n = Math.max(1, Math.min(14, Math.ceil(dist / (p.r * BR * lay.rect.h * .35)))); }
    const lu = ptr.lx != null ? toUV(ptr.lx, ptr.ly)[0] : u, lv = ptr.lx != null ? toUV(ptr.lx, ptr.ly)[1] : v;
    for (let i = 1; i <= n; i++) stampAt(p, lu + (u - lu) * i / n, lv + (v - lv) * i / n, dt / n, k);
    ptr.lx = ptr.x; ptr.ly = ptr.y; S.dirty = true; S.applying = true;
    const s = lay.s, ox = ptr.x + 34 * s, oy = ptr.y - 46 * s;
    S.fxAcc = (S.fxAcc || 0) + dt * ({ jet: 120, foam: 70, suds: 40, spray: 60, purple: 60, lube: 30, wipe: 40, polish: 55, wax: 26, dirtfoam: 50 }[p.fx] || 40);
    const cnt = Math.floor(S.fxAcc); if (cnt > 0) { S.fxAcc -= cnt; fx.spawn(p.fx, ox, oy, ptr.x, ptr.y, cnt); }
    snd.start(p.tool === 'foam' ? 'foam' : p.fx === 'jet' ? 'jet' : p.tool);
  }
  function endApply() { if (S.applying) { S.applying = false; snd.stop(); } }


  /* ---------- aplicacao rapida (um toque) ---------- */
  let AUTO = null; const autoPt = { x: 0, y: 0 };
  function zoneAvg(k, t, c, zone) { const w = zg[k][zone], ch = mir[k].ch; let a = 0, b = 1e-6; const o = (t * 4 + c) * N; for (let i = 0; i < N; i++) { a += w[i] * ch[o + i]; b += w[i]; } return a / b; }
  function precheck(p, k) {
    if (!zg[k]) return null;
    const wet = zoneAvg(k, 2, 1, 'paint'), film = zoneAvg(k, 0, 0, 'paint'), tar = zoneAvg(k, 0, 2, 'paint'), iron = zoneAvg(k, 0, 3, 'paint'), lube = zoneAvg(k, 2, 2, 'paint'), suds = zoneAvg(k, 1, 3, 'body'), foam = zoneAvg(k, 1, 2, 'body'), ir = zoneAvg(k, 2, 0, 'body'), tdirt = zoneAvg(k, 3, 3, 'rub');
    switch (p.id) {
      case 'hydrox': if (wet < .3) return 'O HYDROX PRO é aplicado com o carro molhado. Enxágue com a Lavadora e tente de novo.'; break;
      case 'shiny': case 'restaurax': if (tdirt > .5) return 'Limpe os pneus e plásticos com o DELET antes. O ' + p.name + ' vai sobre superfície limpa.'; break;
      case 'izer': if (iron < .1) return 'Sem contaminação ferrosa nesta vista: o IZER só reage (roxo) onde há ferro.'; break;
      case 'strike': if (tar < .12) return 'Não sobrou piche nesta vista. Siga para a próxima etapa.'; break;
      case 'native': case 'v80': if (wet > .3) return 'Seque a pintura com a toalha antes de passar ' + p.name + '.'; if (film > .55) return 'Lave o carro antes da cera ou do selante. A pintura ainda está suja.'; break;
      case 'vlub': if (film > .55) return 'Lave o carro com o V-MOL antes da argila.'; break;
      case 'vpolish': if (film > .55) return 'Lave e seque o carro antes de polir.'; break;
      case 'towel': if (wet < .12 && lube < .12 && suds < .1) return 'A pintura já está seca. Siga para a próxima etapa.'; break;
      case 'jet': if (foam < .05 && suds < .05 && ir < .05 && wet > .6) return 'Nada para enxaguar: o carro já está molhado e sem produto.'; break;
    }
    return null;
  }
  const AUTO_CELLS = {};
  function autoCells(top) {
    const key = top ? 't' : 'l'; if (AUTO_CELLS[key]) return AUTO_CELLS[key]; const out = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const u = .07 + .86 * i / 6, v = .2 + .72 * j / 3; out.push({ u, v, d: top ? (v - .2) / .72 * .5 + (i % 2) * .02 : (u - .07) / .86 * .5 + (j % 2) * .02 }); }
    return (AUTO_CELLS[key] = out);
  }
  function startAuto(p, all) {
    if (AUTO || !S.ready || S.screen !== 'wash' || !p) return;
    const K = keyList().length, k0 = nearestKey();
    const msg = precheck(p, k0); if (msg) { toast(msg, 4200); snd.ping(330); return; }
    const keys = all ? Array.from({ length: K }, (_, i) => (k0 + i) % K) : [k0];
    S.tgt = null; S.dragging = false; flashUntil = 0;
    AUTO = { p, keys, ki: 0, phase: 'run', t: 0, D: (p.fx === 'jet' ? .8 : p.tool === 'foam' ? 1.1 : .9) * (all ? .62 : 1), skip: false, all };
    autoPt.x = lay.rect.x + lay.rect.w * .3; autoPt.y = lay.rect.y + lay.rect.h * .5; moveHeld();
  }
  function runAuto(dt) {
    const A = AUTO; if (!A) return; const K = keyList(), k = A.keys[A.ki], p = A.p;
    if (A.phase === 'go') { if (S.tgt == null && Math.abs(circ(S.pos, K[k])) < .05) { A.phase = 'run'; A.t = 0; A.skip = !!precheck(p, k); } return; }
    A.t += dt; const f = A.t / A.D, top = p.tool === 'foam' || p.fx === 'jet';
    if (!A.skip) {
      const rr = Math.max(p.r * BR * 2.1, .3);
      for (const c of autoCells(top)) { const loc = (f - c.d) / .45; if (loc < 0 || loc > 1) continue; gl.stamp(k, p.act, c.u, c.v, rr, dt * RATE); mirrorStamp(k, p, c.u, c.v, rr, dt * RATE); }
      const s = clamp(f / 1.05), r = lay.rect, u = top ? .5 + .4 * Math.sin(s * 14) : .1 + .8 * s, v = top ? .22 + .6 * s : .52 + .25 * Math.sin(s * 14);
      autoPt.x = r.x + u * r.w; autoPt.y = r.y + v * r.h; moveHeld();
      S.fxAcc = (S.fxAcc || 0) + dt * 2 * ({ jet: 120, foam: 70, suds: 40, spray: 60, purple: 60, lube: 30, wipe: 40, polish: 55, wax: 26, dirtfoam: 50 }[p.fx] || 40);
      const cnt = Math.floor(S.fxAcc); if (cnt > 0) { S.fxAcc -= cnt; fx.spawn(p.fx, autoPt.x + 34 * lay.s, autoPt.y - 46 * lay.s, autoPt.x, autoPt.y, cnt); }
      snd.start(p.tool === 'foam' ? 'foam' : p.fx === 'jet' ? 'jet' : p.tool);
    }
    S.dirty = true;
    if (f >= (A.all ? 1.0 : 1.1)) { A.ki++; if (A.ki >= A.keys.length) { AUTO = null; endApply(); snd.stop(); snd.ping(990); metrics(); hud(); } else { A.phase = 'go'; S.tgt = K[A.keys[A.ki]]; } }
  }

  /* ---------- selecao de frasco ---------- */
  function pick(id) {
    const p = byId[id]; if (!p) return;
    if (S.held && S.held.id === id) { drop(); return; }
    S.held = p; const h = $('#held'); h.src = 'assets/prod/' + p.img; h.style.display = 'block'; moveHeld(); cvGL.classList.add('tool'); snd.ping(660); hud();
  }
  function drop() { S.held = null; $('#held').style.display = 'none'; cvGL.classList.remove('tool'); endApply(); hud(); }
  function moveHeld() {
    const h = $('#held'); if (!S.held) return; const w = h.offsetWidth || 90, hh = h.offsetHeight || 120;
    const q = AUTO ? autoPt : ptr; h.style.transformOrigin = '0 100%'; h.style.transform = `translate(${q.x + 8}px,${q.y - hh}px) rotate(24deg)`;
  }

  /* ---------- ficha ---------- */
  let ficha = null, fr = { rx: 0, ry: 0, tx: 0, ty: 0, raf: 0 };
  function openFicha(id) {
    const p = byId[id]; ficha = p; const f = $('#ficha');
    $('#fImg').src = 'assets/prod/' + p.img; const i2 = $('#fImg2'); if (p.img2) { i2.src = 'assets/prod/' + p.img2; i2.style.display = 'block'; $('#fImg').style.width = '70%'; $('#fImg').style.left = '0'; } else { i2.style.display = 'none'; $('#fImg').style.width = ''; }
    $('#fTags').innerHTML = [p.cat, ...(p.tags || [])].map(t => `<span>${t}</span>`).join('');
    $('#fName').textContent = p.name; $('#fKind').textContent = p.kind; $('#fAbout').textContent = p.about;
    $('#fHow').innerHTML = p.how.length ? `<h4>Modo de uso (segundo o site)</h4><ol>${p.how.map(h => `<li>${h}</li>`).join('')}</ol>` : '';
    const kv = []; if (p.dil) kv.push(['Diluição', p.dil]); if (p.sizes) kv.push(['Tamanhos', p.sizes]); if (p.acc) kv.push(['Acessório', p.acc]); if (p.note) kv.push(['Observação', p.note]);
    $('#fKv').innerHTML = kv.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
    $('#fSim').textContent = 'Na simulação: ' + p.toolLabel + '. O efeito visual é ilustrativo do conceito; as informações acima vêm da página oficial do produto.';
    $('#fLink').href = p.url; $('#fPick').style.display = S.screen === 'wash' ? '' : 'none';
    f.hidden = false; requestAnimationFrame(() => f.classList.add('on')); fr.raf = requestAnimationFrame(ficha3d);
  }
  function closeFicha() { const f = $('#ficha'); f.classList.remove('on'); setTimeout(() => { f.hidden = true; }, 300); cancelAnimationFrame(fr.raf); ficha = null; }
  function ficha3d(t) {
    if (!ficha) return; const st = $('#stage3d');
    fr.rx += (fr.tx - fr.rx) * .12; fr.ry += (fr.ty - fr.ry) * .12; const auto = Math.sin(t / 1400) * 12;
    st.style.transform = `rotateY(${fr.ry + auto}deg) rotateX(${fr.rx}deg)`; fr.raf = requestAnimationFrame(ficha3d);
  }

  /* ---------- telas ---------- */
  function showScreen(n) {
    S.screen = n; ['choose', 'wash', 'result'].forEach(s => $('#' + s).classList.toggle('on', s === n));
    $('#dock').style.display = n === 'wash' ? '' : 'none'; $('#views').style.display = n === 'wash' ? '' : 'none';
    if (n !== 'wash') drop();
    $('#gl').style.pointerEvents = 'auto'; S.dirty = true; hud();
  }
  function refreshChoose() {
    $$('.carb').forEach(b => b.classList.toggle('on', b.dataset.m === S.model));
    $$('#swatches button').forEach(b => b.classList.toggle('on', b.dataset.c === S.color));
    $('#colName').textContent = D.COLORS.find(c => c.code === S.color).name + ' · ' + car().name;
    $('#carTitle').textContent = car().name;
  }
  function buildChoose() {
    $('#carBtns').innerHTML = Object.entries(D.CARS).map(([id, c]) => `<button class="carb" data-m="${id}"><img src="assets/car/${id}/249/28.webp" alt=""><div><b>${c.name.replace('Fiat ', '')}</b><span>${c.tag}</span></div></button>`).join('');
    $('#swatches').innerHTML = D.COLORS.map(c => `<button data-c="${c.code}" title="${c.name}" style="background:${c.hex}"></button>`).join('');
  }
  function enterWash() {
    resetAll(); showScreen('wash'); S.pos = keyList()[0]; S.tgt = null; S.show = 0; drawBG(); toast('Bem-vindo à baia. Pegue um frasco na prateleira.', 3500);
  }
  function resetAll() { gl.resetMasks(); resetMirror(); metrics(); S.dirty = true; fx.p.length = 0; }
  async function goResult() {
    drop(); metrics(); setCompare(true); S.compare.x = .5; updateCompareX(); showScreen('result');
    $('#rClean').textContent = Math.round(M.clean * 100); $('#rGloss').textContent = Math.round(M.gloss * 100); $('#rUsed').textContent = M.used;
    const used = P.filter(p => (M.covMax[p.id] || 0) >= .25);
    $('#kitList').innerHTML = used.length ? used.map(p => `<a class="kc" href="${p.url}" target="_blank" rel="noopener"><img src="assets/prod/${p.img}" alt=""><div><b>${p.name}</b><span>${p.kind}</span></div><i class="arr"></i></a>`).join('') : '<p class="note">Nenhum produto foi aplicado ainda. Volte à garagem e comece a lavagem.</p>';
    const t0 = performance.now(); const tick = () => { const k = clamp((performance.now() - t0) / 1100); S.show = k * k * (3 - 2 * k); drawBG(); S.dirty = true; if (k < 1) requestAnimationFrame(tick); }; tick();
    snd.ping(880); setTimeout(() => snd.ping(1175), 160);
  }
  function backToWash() { showScreen('wash'); setCompare(false); S.show = 0; drawBG(); }

  /* ---------- exportar / compartilhar ---------- */
  async function renderPNG() {
    const EW = 1600, EH = 900, c = document.createElement('canvas'); c.width = EW; c.height = EH; const x = c.getContext('2d');
    window.drawGarage(x, EW, EH, { show: 1, logo: logoLarge });
    const cw = 760, ch = cw * car().crop[1] / car().crop[0], contact = EH * .74; const key = S.model + '/' + S.color, frames = gl.sets.get(key);
    const f = frameIdx(), bl = blendFor(f), dpr = 1;
    const common = { frames, zones: gl.zones.get(S.model), frame: f, light: .55, show: 1, seed: S.seed, cssW: cw, cssH: ch };
    for (const [i, before] of [[0, true], [1, false]]) {
      const rt = gl.renderCar('exp' + i, cw, Math.round(ch), before ? { ...common, setA: gl.initSet, setB: gl.initSet, t: 0 } : { ...common, setA: gl.masks[bl.a], setB: gl.masks[bl.b], t: bl.t });
      const rect = { x: 20 + i * 780, y: contact - FLOOR_UV * ch, w: cw, h: ch };
      gl.present([{ rt }], EW, EH, 1, rect, FLOOR_UV, true); x.drawImage(cvGL, 0, 0);
    }
    S.dirty = true; layoutGLBack();
    x.textAlign = 'left'; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, EW, 92); x.drawImage(logoLarge, 40, 30, 190, 36.7);
    x.fillStyle = '#9fc0ff'; x.font = '800 15px "General Sans"'; x.letterSpacing = '6px'; x.fillText('GARAGEM', 250, 56); x.letterSpacing = '0px';
    x.fillStyle = '#fff'; x.font = '800 24px "General Sans"'; x.textAlign = 'right'; x.fillText(car().name.toUpperCase() + ' · ' + D.COLORS.find(q => q.code === S.color).name.toUpperCase(), EW - 40, 58); x.textAlign = 'left';
    x.textAlign = 'center';
    for (const [lab, cxp] of [['ANTES', 400], ['DEPOIS', 1180]]) { const w = lab === 'DEPOIS' ? 150 : 130; x.fillStyle = lab === 'DEPOIS' ? '#2864ff' : '#02142f'; x.fillRect(cxp - w / 2, 700, w, 36); x.fillStyle = '#fff'; x.font = '800 16px "General Sans"'; x.letterSpacing = '3px'; x.fillText(lab, cxp + 1, 724); x.letterSpacing = '0px'; }
    x.textAlign = 'left';
    const used = P.filter(p => (M.covMax[p.id] || 0) >= .25).map(p => p.name);
    x.fillStyle = 'rgba(0,10,30,.78)'; x.fillRect(0, EH - 110, EW, 110);
    x.fillStyle = '#fff'; x.font = '800 20px "General Sans"'; x.fillText(`Limpeza ${Math.round(M.clean * 100)}%   Brilho ${Math.round(M.gloss * 100)}%   ${used.length} produtos`, 40, EH - 72);
    x.fillStyle = '#b4c8e8'; x.font = '500 14px "General Sans"';
    const line = used.join(' · '); wrap(x, line || 'Nenhum produto aplicado', 40, EH - 46, EW - 80, 18);
    x.fillStyle = '#8fa9d0'; x.font = '500 12px "General Sans"'; x.fillText('Conceito de design, sem vínculo oficial com a Vonixx nem com a Fiat. Marcas e imagens pertencem aos titulares.', 40, EH - 14);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  function wrap(x, text, px, py, mw, lh) { let l = ''; for (const w of text.split(' ')) { const t = l + w + ' '; if (x.measureText(t).width > mw && l) { x.fillText(l, px, py); py += lh; l = w + ' '; } else l = t; } x.fillText(l, px, py); }
  function layoutGLBack() { layout(); }
  async function download() { const b = await renderPNG(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'garagem-vonixx-antes-depois.png'; a.click(); toast('Imagem antes/depois baixada.'); }
  async function share() {
    const b = await renderPNG(); const file = new File([b], 'garagem-vonixx-antes-depois.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Garagem Vonixx', text: 'Meu detalhamento na Garagem Vonixx (conceito de design).' }); return; } } catch (e) { }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'garagem-vonixx-antes-depois.png'; a.click(); toast('Compartilhamento não disponível neste navegador: a imagem foi baixada.');
  }

  /* ---------- eventos ---------- */
  function bind() {
    window.addEventListener('resize', layout);
    window.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; const r = lay.rect; ptr.over = e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h; if (S.held) moveHeld(); if (ptr.over && !S.cmpDrag) { S.light = .15 + clamp((e.clientX - r.x) / r.w) * 1.1; S.dirty = true; } if (S.dragging) rotateDrag(e); if (S.cmpDrag) { S.compare.x = clamp((e.clientX - r.x) / r.w, .02, .98); updateCompareX(); S.dirty = true; } });
    cvGL.addEventListener('pointerdown', e => {
      if (e.button === 2) { drop(); return; }
      ptr.x = e.clientX; ptr.y = e.clientY;
      if (S.held && S.screen === 'wash') { S.pressed = true; ptr.lx = null; S.tap = { x: e.clientX, y: e.clientY, t: performance.now() }; cvGL.setPointerCapture(e.pointerId); return; }
      S.dragging = true; S.dragX = e.clientX; S.vel = 0; S.tgt = null; cvGL.classList.add('drag'); cvGL.setPointerCapture(e.pointerId);
    });
    const up = e => { if (S.tap && S.held && e.type === 'pointerup' && Math.hypot(e.clientX - S.tap.x, e.clientY - S.tap.y) < 12 && performance.now() - S.tap.t < 500) startAuto(S.held, e.shiftKey); S.tap = null; S.pressed = false; ptr.lx = null; if (S.dragging) { S.dragging = false; cvGL.classList.remove('drag'); if (S.screen === 'wash') S.tgt = keyList()[nearestKey()]; } };
    cvGL.addEventListener('pointerup', up); cvGL.addEventListener('pointercancel', up);
    cvGL.addEventListener('contextmenu', e => e.preventDefault());
    cvGL.addEventListener('wheel', e => { if (S.screen === 'wash') { goKey(e.deltaY > 0 ? 1 : -1); } else { S.pos += e.deltaY > 0 ? 1 : -1; S.dirty = true; } e.preventDefault(); }, { passive: false });
    $('#compare .handle').addEventListener('pointerdown', e => { S.cmpDrag = true; e.target.setPointerCapture?.(e.pointerId); e.stopPropagation(); });
    window.addEventListener('pointerup', () => { S.cmpDrag = false; });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (ficha) closeFicha(); else drop(); }
      if ((e.key === ' ' || e.key === 'Enter') && S.screen === 'wash' && S.held && !ficha && document.activeElement?.tagName !== 'BUTTON') { startAuto(S.held, e.shiftKey); e.preventDefault(); }
      if (S.screen === 'wash' || S.screen === 'result') { if (e.key === 'ArrowRight' || e.key === 'd') goKeyOrSpin(1); if (e.key === 'ArrowLeft' || e.key === 'a') goKeyOrSpin(-1); }
    });
    $('#shelf').addEventListener('pointerdown', e => {
      const inf = e.target.closest('.i'); if (inf) { openFicha(inf.dataset.info); e.stopPropagation(); return; }
      const it = e.target.closest('.it'); if (it) { e.preventDefault(); pick(it.dataset.id); }
    });
    $('#shelf').addEventListener('keydown', e => { if (e.key === 'Enter') { const it = e.target.closest('.it'); if (it) pick(it.dataset.id); } });
    $('#shelf').addEventListener('dblclick', e => { const it = e.target.closest('.it'); if (it) openFicha(it.dataset.id); });
    $('#fClose').onclick = closeFicha; $('#ficha').addEventListener('pointerdown', e => { if (e.target.id === 'ficha') closeFicha(); });
    $('#ficha .fl').addEventListener('pointermove', e => { const b = e.currentTarget.getBoundingClientRect(); fr.ty = ((e.clientX - b.left) / b.width - .5) * 50; fr.tx = -((e.clientY - b.top) / b.height - .5) * 28; });
    $('#fPick').onclick = () => { const id = ficha.id; closeFicha(); pick(id); };
    $('#carBtns').addEventListener('click', e => { const b = e.target.closest('.carb'); if (b && b.dataset.m !== S.model) setModel(b.dataset.m); });
    $('#swatches').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.c !== S.color) setColor(b.dataset.c); });
    $('#btnEnter').onclick = enterWash;
    $('#vPrev').onclick = () => goKey(-1); $('#vNext').onclick = () => goKey(1);
    $('#vDots').addEventListener('click', e => { const b = e.target.closest('.vd'); if (b) goToKey(+b.dataset.k); });
    $('#btnCompare').onclick = () => setCompare(!S.compare.on);
    $('#btnHover').onclick = e => { S.hoverApply = !S.hoverApply; e.currentTarget.setAttribute('aria-pressed', S.hoverApply); };
    $('#btnReset').onclick = () => { resetAll(); toast('O carro voltou a ficar sujo.'); };
    $('#btnFinish').onclick = goResult;
    $('#btnApply').onclick = () => { if (!S.held) { toast('Pegue um frasco na prateleira e clique em Aplicar produto.'); return; } startAuto(S.held, false); };
    $('#btnAll').onclick = () => { if (!S.held) { toast('Pegue um frasco na prateleira primeiro.'); return; } startAuto(S.held, true); };
    $('#btnSound').onclick = e => { snd.on = !snd.on; e.currentTarget.setAttribute('aria-pressed', snd.on); e.currentTarget.querySelector('span').textContent = snd.on ? 'Som ligado' : 'Som desligado'; if (snd.on) { snd.init(); snd.ping(740); } else snd.stop(); };
    $('#btnPng').onclick = download; $('#btnShare').onclick = share;
    $('#btnBack').onclick = backToWash; $('#btnAgain').onclick = () => { setCompare(false); S.show = 0; drawBG(); showScreen('choose'); resetAll(); S.pos = car().hero; };
  }
  function goKeyOrSpin(d) { if (S.screen === 'wash') goKey(d); else { S.pos += d * 1; S.dirty = true; } }
  function rotateDrag(e) { const dx = e.clientX - S.dragX; S.dragX = e.clientX; S.pos = ((S.pos - dx / 15) % 30 + 30) % 30; S.vel = -dx / 15; S.dirty = true; }

  /* ---------- laco principal ---------- */
  let last = performance.now(), mT = 0;
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt;
    if (S.tgt != null) { let d = circ(S.pos, S.tgt); S.pos += d * Math.min(1, dt * (AUTO ? 15 : 8)); S.pos = (S.pos % 30 + 30) % 30; if (Math.abs(d) < .03) { S.pos = S.tgt; S.tgt = null; } S.dirty = true; }
    else if (!S.dragging && Math.abs(S.vel) > .01 && S.screen !== 'wash') { S.pos = ((S.pos + S.vel) % 30 + 30) % 30; S.vel *= .93; S.dirty = true; }
    if (S.screen === 'result' && !S.cmpDrag && !ptr.over) { S.light = ((S.t * .22) % 2.2) - .35; S.dirty = true; }
    if (AUTO) runAuto(dt);
    if (S.ready) applyTool(dt);
    if (S.dirty) { S.dirty = false; renderFrame(); }
    fx.update(dt);
    const hasFx = fx.p.length > 0 || S.held || AUTO;
    if (hasFx || S.fxWas) { drawFX(); } S.fxWas = hasFx;
    if (S.screen !== 'splash' && (mT += dt) > .25) { mT = 0; if (S.ready) { metrics(); if (S.screen === 'wash') hud(); } }
    requestAnimationFrame(loop);
  }
  function drawFX() {
    fx.draw(S.t, false);
    if (S.held && S.screen === 'wash' && ptr.over && !AUTO) {
      const c = fx.ctx, r = S.held.r * BR * lay.rect.h; c.save(); c.strokeStyle = S.pressed ? 'rgba(127,180,255,.95)' : 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.setLineDash([6, 6]); c.beginPath(); c.arc(ptr.x, ptr.y, r, 0, 7); c.stroke(); c.restore();
    }
  }

  /* ---------- inicio ---------- */
  async function init() {
    gl = new window.VXGL(cvGL); fx = new window.VXFX(cvFX);
    buildChoose(); buildSteps(); buildShelf(); bind(); layout();
    $('#dock').style.display = 'none'; $('#views').style.display = 'none';
    requestAnimationFrame(loop);
    const p = setModel(S.model, S.color);
    await p;
  }
  window.__vx = {
    S, M, get gl() { return gl; }, pick, drop, enterWash, goResult, backToWash, setModel, setColor, openFicha, closeFicha, setCompare, metrics, hud, layout, mir: () => mir,
    sweep(id, o = {}) { /* aplica um produto varrendo a vista atual (para testes e demonstracao) */
      const p = byId[id], k = o.key != null ? o.key : nearestKey(), rows = o.rows || 6, steps = o.steps || 40, sec = o.sec || 1.2;
      for (let r = 0; r < rows; r++) for (let i = 0; i <= steps; i++) { const u = .04 + .92 * ((r % 2) ? 1 - i / steps : i / steps), v = (o.v0 ?? .12) + ((o.v1 ?? .95) - (o.v0 ?? .12)) * (r + .5) / rows; stampAt(p, u, v, sec / steps * (o.gain || 1), k); }
      S.dirty = true; metrics(); hud();
    },
    sweepAll(id, o = {}) { const K = keyList().length; for (let k = 0; k < K; k++) this.sweep(id, { ...o, key: k }); },
    goKeyIdx(i) { S.pos = keyList()[i]; S.tgt = null; S.dirty = true; },
    tap(id, all) { const p = byId[id]; S.held = p; startAuto(p, !!all); }, get auto() { return !!AUTO; }, reset: resetAll, ptr, keyList
  };
  /* splash: exatos 3 s desde o inicio do script (o carregamento segue por baixo) */
  setTimeout(() => {
    document.body.classList.remove('is-splash'); $('#splash').classList.add('out'); if (S.screen === 'splash') showScreen('choose'); coachUpdate();
    window.__splash = { ms: Math.round(performance.now() - T0) };
    setTimeout(() => $('#splash').remove(), 600);
  }, 3000);
  init();
})();
