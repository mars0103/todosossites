import { SITE_URL, MODELS, FACES, LENS_PRESETS, FRAME_PRESETS, FILTERS } from './config.js';
import { buildSprite, hexToRgb } from './sprite.js';
import { layout, drawScene, frameMatrix, glassesMatrix, photoTop, ELLIPSE_PATH } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEG = Math.PI / 180;
const store = {
  get(k, d) { try { const v = localStorage.getItem('oakfit.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('oakfit.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } }
};

/* ---------- estado ---------- */
const Q = new URLSearchParams(location.search);
const S = {
  model: null, cw: null, lensP: 'orig', frameP: 'orig',
  face: null, faceIdx: 0,
  fits: {},               // `${model}|${face}` -> ajuste do usuário
  view: { z: 1, px: 0, py: 0 },
  cmp: false, cmpX: 0.5,
  favs: store.get('favs', []), tray: [],
  filter: 'todos', tab: 'modelo',
  sprite: null, gz: true, hover: null
};
const faces = [];          // {id, img, w, h, eyes:[[x,y],[x,y]], ...}
const imgCache = new Map();
const spriteCache = new Map();

/* ---------- canvas ---------- */
const cv = $('#cv'), ctx = cv.getContext('2d', { alpha: false });
const stageEl = $('#stage');
let W = 0, H = 0, DPR = 1, R = { l: 0, t: 0 }, bgCanvas = null;
let dirty = true, raf = 0;

function requestDraw() { if (!dirty) { dirty = true; } if (!raf) raf = requestAnimationFrame(frame); }
function frame(t) {
  raf = 0;
  if (anim) stepAnim(t);
  if (dirty) { dirty = false; render(); }
  if (anim) { raf = requestAnimationFrame(frame); }
}

function resize() {
  const r = stageEl.getBoundingClientRect();
  R.l = r.left; R.t = r.top;
  W = Math.max(200, Math.round(r.width)); H = Math.max(200, Math.round(r.height));
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S.bgName = ghostName(); bgCanvas = makeBackdrop(W, H, DPR);
  requestDraw();
}
new ResizeObserver(resize).observe(stageEl);
addEventListener('scroll', () => { const r = stageEl.getBoundingClientRect(); R.l = r.left; R.t = r.top; }, { passive: true });

/* cenário: branco limpo + nome do modelo gigante, sólido, cinza claro, atrás do rosto */
const ghostName = () => (S.model ? S.model.nome.replace(/[™®]/g, '') : 'OAKLEY').toUpperCase();
function makeBackdrop(w, h, dpr, ghost = true) {
  const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w * .5, h * .55, 10, w * .5, h * .55, Math.max(w, h) * .7);
  gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#f1f2f4');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (ghost) {
    const txt = ghostName(), top = photoTop(w, h);
    g.save(); g.fillStyle = '#e6e7ea'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '800 100px BC, Impact, sans-serif';
    const tw = g.measureText(txt).width || 1;
    const fs = Math.min(100 * (w * .94) / tw, h * .5);
    g.font = `800 ${fs}px BC, Impact, sans-serif`;
    g.fillText(txt, w * .5, top + fs * .26);
    g.restore();
  }
  return c;
}

/* ---------- imagens ---------- */
function loadImg(url) {
  if (imgCache.has(url)) return imgCache.get(url);
  const p = new Promise((res, rej) => {
    const i = new Image(); i.decoding = 'async'; i.src = url;
    i.onload = () => { (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i)); };
    i.onerror = rej;
  });
  imgCache.set(url, p); return p;
}

async function getSprite(model, cw, lensP, frameP) {
  const key = [model.id, cw.id, lensP, frameP].join('|');
  if (spriteCache.has(key)) return spriteCache.get(key);
  const p = (async () => {
    const [img, mask] = await Promise.all([loadImg(cw.img), loadImg(model.mask)]);
    return buildSprite(model, cw, img, mask, LENS_PRESETS.find(l => l.id === lensP), FRAME_PRESETS.find(f => f.id === frameP));
  })();
  spriteCache.set(key, p);
  if (spriteCache.size > 14) spriteCache.delete(spriteCache.keys().next().value);
  return p;
}

/* ---------- ajustes por modelo/rosto ---------- */
const fitKey = () => `${S.model.id}|${S.face.id}`;
function fit() { return S.fits[fitKey()] || (S.fits[fitKey()] = { dx: 0, dy: 0, m: 1, r: 0, t: 0, yaw: 0, h: 0 }); }

function currentScene(overrides = {}) {
  return { face: S.face, sprite: S.sprite, model: S.model, fit: fit(), ...overrides };
}

/* ---------- render ---------- */
function render() {
  if (!S.model || !S.face) { ctx.setTransform(DPR,0,0,DPR,0,0); if (bgCanvas) ctx.drawImage(bgCanvas,0,0,W,H); return; }
  const sc = currentScene();
  drawScene(ctx, W, H, DPR, bgCanvas, sc, S.view, {
    cmpX: S.cmp ? S.cmpX * W : null, gizmo: S.gz && !!S.sprite, hover: S.hover, gizmoAlpha: 1
  });
}

/* ---------- animação de view ---------- */
let anim = null;
function animateView(to, ms = 380) {
  if (RM) { Object.assign(S.view, to); syncZoomUI(); requestDraw(); return; }
  anim = { from: { ...S.view }, to: { ...S.view, ...to }, t0: 0, ms };
  requestDraw();
}
function stepAnim(t) {
  if (!anim.t0) anim.t0 = t;
  const k = clamp((t - anim.t0) / anim.ms, 0, 1), e = 1 - Math.pow(1 - k, 3);
  for (const p of ['z', 'px', 'py']) S.view[p] = anim.from[p] + (anim.to[p] - anim.from[p]) * e;
  syncZoomUI(); dirty = true;
  if (k >= 1) anim = null;
}

/* ---------- zoom ---------- */
const zoomEl = $('#zoom'), zOut = $('#zOut2');
const vToZ = v => Math.pow(5, v / 1000);
const zToV = z => Math.round(Math.log(z) / Math.log(5) * 1000);
function syncZoomUI() { zoomEl.value = zToV(S.view.z); zOut.textContent = S.view.z.toFixed(1) + '×'; }
function clampPan(v = S.view) {
  const L = layout(S.face, W, H);
  const cx = W / 2, cy = H / 2, z = v.z;
  if (S.face.user) {
    const hk = S.face.h * L.k;
    const minY = H - cy - (L.oy + hk - cy) * z, maxY = -cy - (L.oy - cy) * z;
    v.py = minY > maxY ? (minY + maxY) / 2 : clamp(v.py, minY, maxY);
    v.px = clamp(v.px, -W * .5 * z, W * .5 * z); v.py = clamp(v.py, -H * .5 * z, H * .5 * z);
    return;
  }
  // cartão da foto: cobre a tela quando ampliado; senão fica centrado
  const axis = (p, o, size, V, c) => {
    const s = size * z;
    if (s < V) return 0;
    const lo = V - s - c - (o - c) * z, hi = -c - (o - c) * z;
    return clamp(p, lo, hi);
  };
  v.px = axis(v.px, L.ox, S.face.w * L.k, W, cx);
  v.py = axis(v.py, L.oy, S.face.h * L.k, H, cy);
}
function zoomAt(nz, qx, qy, instant = true) {
  nz = clamp(nz, 1, 5);
  const z = S.view.z, cx = W / 2, cy = H / 2;
  const k = nz / z;
  S.view.px = (qx - cx) - (qx - cx - S.view.px) * k;
  S.view.py = (qy - cy) - (qy - cy - S.view.py) * k;
  S.view.z = nz;
  if (nz === 1) { S.view.px = 0; S.view.py = 0; }
  clampPan(); syncZoomUI(); requestDraw();
}
zoomEl.addEventListener('input', () => zoomAt(vToZ(+zoomEl.value), W / 2, H / 2));
$('#zIn').onclick = () => zoomAt(S.view.z * 1.35, W / 2, H / 2);
$('#zOut').onclick = () => zoomAt(S.view.z / 1.35, W / 2, H / 2);
function zoomEyes() {
  const L = layout(S.face, W, H), e = S.face.eyes;
  const mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2;
  const ipd = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
  const wGl = ipd * L.k * 2.7;
  const z = clamp(W * .78 / wGl, 1.4, 4.5);
  const bx = L.ox + mx * L.k, by = L.oy + my * L.k;
  const v = { z, px: -(bx - W / 2) * z, py: -(by - H / 2) * z };
  clampPan(v); animateView(v);
}
function resetView() { animateView({ z: 1, px: 0, py: 0 }); }
$('#btnEyes').onclick = () => (S.view.z > 1.6 ? resetView() : zoomEyes());

/* ---------- gestos ---------- */
const ptr = new Map();
let gesture = null, gzTimer = 0;
const lp = e => ({ x: e.clientX - R.l, y: e.clientY - R.t });

function pokeGizmo() {
  if (!S.gz) { S.gz = true; requestDraw(); }
  clearTimeout(gzTimer); gzTimer = setTimeout(() => { if (!gesture && !matchMedia('(hover:hover)').matches) { S.gz = false; requestDraw(); } }, 3200);
}
function pickAt(x, y) {
  if (!S.sprite) return null;
  const sc = currentScene(); const gm = glassesMatrix(sc, W, H, S.view);
  const sx = gm.sx, hw = gm.hw, hh = gm.hh;
  const hr = (a, b) => Math.hypot(x - a, y - b);
  const rot = gm.toScreen(0, -hh - 52 / gm.s0), scl = gm.toScreen(hw, hh);
  if (hr(rot.x, rot.y) < 18) return 'r';
  if (hr(scl.x, scl.y) < 18) return 's';
  const u = gm.toLocal(x, y);
  if (Math.abs(u.x) <= hw * 1.02 && Math.abs(u.y) <= hh * 1.1) return 'g';
  return null;
}

cv.addEventListener('pointerdown', e => {
  if (e.button > 0 && e.pointerType === 'mouse') return;
  cv.setPointerCapture(e.pointerId); const p = lp(e); ptr.set(e.pointerId, p);
  pokeGizmo();
  if (ptr.size === 1) {
    const hit = pickAt(p.x, p.y);
    const f = fit();
    if (hit === 'r') gesture = { m: 'rot', cx0: gcenter(), r0: f.r, a0: Math.atan2(p.y - gcenter().y, p.x - gcenter().x) };
    else if (hit === 's') gesture = { m: 'scl', cx0: gcenter(), m0: f.m, d0: Math.hypot(p.x - gcenter().x, p.y - gcenter().y) };
    else if (hit === 'g') gesture = { m: 'drag', x0: p.x, y0: p.y, dx0: f.dx, dy0: f.dy };
    else gesture = { m: 'pan', x0: p.x, y0: p.y, px0: S.view.px, py0: S.view.py };
    cv.classList.add('dragging'); anim = null;
  } else if (ptr.size === 2) {
    const [a, b] = [...ptr.values()]; const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const onG = pickAt(c.x, c.y) === 'g'; const f = fit();
    gesture = { m: onG ? 'pinchG' : 'pinchV', d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), m0: f.m, r0: f.r, z0: S.view.z, c0: c };
  }
});
function gcenter() { const gm = glassesMatrix(currentScene(), W, H, S.view); return gm.toScreen(0, 0); }

cv.addEventListener('pointermove', e => {
  const p = lp(e);
  if (!ptr.has(e.pointerId)) {
    if (e.pointerType === 'mouse' && !gesture) {
      const h = pickAt(p.x, p.y);
      if (h !== S.hover) { S.hover = h; cv.className = h ? 'over-' + h : ''; requestDraw(); }
      if (!S.gz) { S.gz = true; requestDraw(); }
    }
    return;
  }
  ptr.set(e.pointerId, p);
  if (!gesture) return;
  const f = fit();
  const g = gesture;
  if (g.m === 'drag') {
    const L = layout(S.face, W, H), s = L.k * S.view.z;
    f.dx = g.dx0 + (p.x - g.x0) / s; f.dy = g.dy0 + (p.y - g.y0) / s;
    syncSliders();
  } else if (g.m === 'pan') {
    S.view.px = g.px0 + (p.x - g.x0); S.view.py = g.py0 + (p.y - g.y0);
    if (S.view.z > 1) clampPan(); else { S.view.px = 0; S.view.py = 0; }
  } else if (g.m === 'rot') {
    const a = Math.atan2(p.y - g.cx0.y, p.x - g.cx0.x);
    f.r = clamp(g.r0 + (a - g.a0) / DEG, -25, 25); syncSliders();
  } else if (g.m === 'scl') {
    const d = Math.hypot(p.x - g.cx0.x, p.y - g.cx0.y);
    f.m = clamp(g.m0 * d / g.d0, .6, 1.6); syncSliders();
  } else if (ptr.size >= 2) {
    const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
    if (g.m === 'pinchG') { f.m = clamp(g.m0 * d / g.d0, .6, 1.6); f.r = clamp(g.r0 + (an - g.a0) / DEG, -25, 25); syncSliders(); }
    else { zoomAt(g.z0 * d / g.d0, g.c0.x, g.c0.y); }
  }
  requestDraw();
});
function endPtr(e) {
  ptr.delete(e.pointerId);
  if (ptr.size === 0) { gesture = null; cv.classList.remove('dragging'); pokeGizmo(); }
  else if (ptr.size === 1) { const [id, p] = [...ptr.entries()][0]; gesture = { m: 'pan', x0: p.x, y0: p.y, px0: S.view.px, py0: S.view.py }; }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('pointerleave', () => { if (!gesture && S.hover) { S.hover = null; cv.className = ''; requestDraw(); } });
cv.addEventListener('wheel', e => {
  e.preventDefault(); const p = lp(e); const dy = clamp(e.deltaY, -120, 120);
  const f = fit();
  if (e.shiftKey) { f.r = clamp(f.r - dy * .05, -25, 25); syncSliders(); }
  else if (e.ctrlKey) { f.m = clamp(f.m * Math.exp(-dy * .0016), .6, 1.6); syncSliders(); }
  else { anim = null; zoomAt(S.view.z * Math.exp(-dy * .0022), p.x, p.y); }
  pokeGizmo(); requestDraw();
}, { passive: false });
cv.addEventListener('dblclick', e => { const p = lp(e); S.view.z > 1.5 ? resetView() : (anim = null, zoomAt(2.6, p.x, p.y)); });

/* teclas com foco na imagem */
cv.addEventListener('keydown', e => {
  const st = e.shiftKey ? 12 : 3, f = fit(), L = layout(S.face, W, H);
  const k = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (k) { f.dx += k[0] / (L.k * S.view.z) * 1; f.dy += k[1] / (L.k * S.view.z); e.preventDefault(); e.stopPropagation(); syncSliders(); requestDraw(); }
});

/* divisor antes/depois */
const divider = $('#divider'), grip = $('#grip');
function placeDivider() { divider.style.transform = `translate3d(${(S.cmpX * W).toFixed(1)}px,0,0)`; }
let dv = null;
grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); dv = true; e.stopPropagation(); });
grip.addEventListener('pointermove', e => { if (!dv) return; S.cmpX = clamp((e.clientX - R.l) / W, .04, .96); placeDivider(); requestDraw(); });
grip.addEventListener('pointerup', () => dv = null);
grip.addEventListener('keydown', e => { const d = { ArrowLeft: -.03, ArrowRight: .03 }[e.key]; if (d) { S.cmpX = clamp(S.cmpX + d, .04, .96); placeDivider(); requestDraw(); } });
function setCmp(on) {
  S.cmp = on; divider.hidden = !on; $('#btnCmp').setAttribute('aria-pressed', on);
  if (on) { S.cmpX = .5; placeDivider(); } requestDraw();
}
$('#btnCmp').onclick = () => setCmp(!S.cmp);

/* ---------- UI: modelos ---------- */
const gridEl = $('#grid');
function renderFilters() {
  $('#filters').innerHTML = FILTERS.map(f => `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${f.id === S.filter}">${f.nome}</button>`).join('');
}
function renderGrid() {
  const list = MODELS.filter(m => S.filter === 'todos' || m.cats.includes(S.filter));
  gridEl.innerHTML = list.map(m => {
    const c = m.cw[0];
    const isFav = S.favs.some(f => f.m === m.id);
    return `<li><button type="button" class="mcard cut${isFav ? ' fav' : ''}" data-m="${m.id}" aria-pressed="${S.model && S.model.id === m.id}" aria-label="${m.nome}, ${m.tipo}">
      <span class="ph"><img src="${c.th}" alt="" width="480" height="${Math.round(480 * m.h / m.w)}" loading="lazy" decoding="async"></span>
      ${m.cats.includes('espelhados') ? '<i class="badge">Espelhado</i>' : ''}
      <svg class="heart" aria-hidden="true"><use href="#i-heart"/></svg>
      <span class="meta"><b>${m.nome}</b><span>${m.tipo} · ${m.cw.length} cores</span></span></button></li>`;
  }).join('');
}
$('#filters').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return; S.filter = b.dataset.f; renderFilters(); renderGrid();
});
gridEl.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) selectModel(b.dataset.m, { fromGrid: true }); });

/* ---------- UI: cartão / cores ---------- */
const labelLens = (cw) => cw.lens + (cw.pol ? ' · Polarizada' : '');
function renderCard() {
  const m = S.model;
  $('#cdCode').textContent = m.code; $('#cdName').textContent = m.nome; $('#cdTipo').textContent = m.tipo;
  $('#cdDesc').textContent = m.desc;
  $('#cdTech').innerHTML = m.tech.map(t => `<li><b>${t.n}</b><span>${t.d}</span></li>`).join('');
  $('#cwN').textContent = m.cw.length + ' opções';
  $('#cws').innerHTML = m.cw.map((c, i) => `<button type="button" class="cw" role="radio" aria-checked="${c.id === S.cw.id}" data-c="${c.id}">
    <span class="ph"><img src="${c.th}" alt="" loading="lazy" decoding="async"></span><b>${c.lens}</b><span>${c.frame}</span></button>`).join('');
  $('#bSite').href = SITE_URL + m.pdp;
  const strip = $('#cws'), on = strip.querySelector('[aria-checked=true]');
  if (on) strip.scrollLeft = Math.max(0, on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2);
  $$('#hots .hot').forEach((h, i) => { const t = m.tech[i]; h.hidden = !t; if (t) { h.querySelector('b').textContent = t.n; h.querySelector('span').textContent = t.d; } });
}
$('#hots').addEventListener('click', e => { const h = e.target.closest('.hot'); if (!h) return; const o = h.classList.contains('open'); $$('#hots .hot').forEach(x => x.classList.remove('open')); h.classList.toggle('open', !o); });
function renderPresets() {
  const grad = p => `linear-gradient(180deg, rgb(${p.c[0]}) 0%, rgb(${p.c[1]}) 50%, rgb(${p.c[2]}) 100%)`;
  $('#lensP').innerHTML = `<button type="button" class="sw orig" role="radio" aria-checked="${S.lensP === 'orig'}" data-l="orig"><i></i><span>Original</span></button>` +
    LENS_PRESETS.map(p => `<button type="button" class="sw" role="radio" aria-checked="${S.lensP === p.id}" data-l="${p.id}"><i style="background:${grad(p)}"></i><span>${p.nome}</span></button>`).join('');
  $('#frameP').innerHTML = `<button type="button" class="sw orig" role="radio" aria-checked="${S.frameP === 'orig'}" data-fr="orig"><i></i><span>Original</span></button>` +
    FRAME_PRESETS.map(p => `<button type="button" class="sw" role="radio" aria-checked="${S.frameP === p.id}" data-fr="${p.id}"><i style="background:${p.hex}"></i><span>${p.nome}</span></button>`).join('');
}
$('#cws').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) selectCw(b.dataset.c); });
$('#lensP').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { S.lensP = b.dataset.l; refreshSprite(); renderPresets(); } });
$('#frameP').addEventListener('click', e => { const b = e.target.closest('[data-fr]'); if (b) { S.frameP = b.dataset.fr; refreshSprite(); renderPresets(); } });

async function refreshSprite() {
  const m = S.model, c = S.cw, l = S.lensP, f = S.frameP;
  const sp = await getSprite(m, c, l, f);
  if (S.model !== m || S.cw !== c || S.lensP !== l || S.frameP !== f) return;
  S.sprite = sp; updateTitle(); requestDraw();
  // pré-carrega vizinhas
  const i = m.cw.indexOf(c);
  [m.cw[(i + 1) % m.cw.length], m.cw[(i + m.cw.length - 1) % m.cw.length]].forEach(n => { loadImg(n.img).catch(() => {}); });
}
function updateTitle() {
  const m = S.model, c = S.cw;
  $('#stName').textContent = m.nome;
  const lensName = S.lensP === 'orig' ? labelLens(c) : LENS_PRESETS.find(p => p.id === S.lensP).nome + ' · simulação';
  const frameName = S.frameP === 'orig' ? c.frame : FRAME_PRESETS.find(p => p.id === S.frameP).nome + ' · simulação';
  $('#stSub').textContent = `Armação ${frameName}  ·  Lente ${lensName}`;
  $('#stKick').textContent = c.tech || 'Prizm™';
  cv.setAttribute('aria-label', `Provador virtual: ${m.nome}, ${frameName}, lente ${lensName}. Arraste os óculos para posicionar.`);
  syncFavUI();
  if (W && S.bgName !== ghostName()) { S.bgName = ghostName(); bgCanvas = makeBackdrop(W, H, DPR); requestDraw(); }
  updateHero();
}

/* ---------- hero: óculos grande + gradiente da lente ---------- */
const heroCv = $('#heroCv'), heroEl = $('#hero');
const hsl2 = (h, s, l) => `hsl(${(h + 360) % 360} ${s}% ${l}%)`;
function rgb2hue([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return { h: 0, s: 0, l: mx };
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: ((h * 60) + 360) % 360, s: d / (1 - Math.abs(mx + mn - 1)), l: (mx + mn) / 2 };
}
const probe = document.createElement('canvas'); probe.width = 48; probe.height = 16;
const pg = probe.getContext('2d', { willReadFrequently: true });
function lensTint(sp) {
  const lp = LENS_PRESETS.find(p => p.id === S.lensP);
  if (lp) return rgb2hue(lp.c[0].map((v, i) => (v + lp.c[1][i]) / 2));
  const [x0, y0, x1, y1] = S.model.lb;
  pg.clearRect(0, 0, 48, 16); pg.drawImage(sp.canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, 48, 16);
  const d = pg.getImageData(0, 0, 48, 16).data; let X = 0, Y = 0, n = 0, w = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const c = rgb2hue([d[i], d[i + 1], d[i + 2]]); if (c.s < .3 || c.l < .12 || c.l > .92) continue;
    const wt = c.s * c.l; X += Math.cos(c.h * DEG) * wt; Y += Math.sin(c.h * DEG) * wt; w += wt; n++;
  }
  if (n < 12) return { h: 0, s: 0, l: .5 };
  return { h: (Math.atan2(Y, X) / DEG + 360) % 360, s: 1, l: .5 };
}
function updateHero() {
  const sp = S.sprite; if (!sp || !S.model) return;
  if (heroCv.width !== sp.canvas.width || heroCv.height !== sp.canvas.height) { heroCv.width = sp.canvas.width; heroCv.height = sp.canvas.height; }
  const g = heroCv.getContext('2d'); g.clearRect(0, 0, heroCv.width, heroCv.height); g.drawImage(sp.canvas, 0, 0);
  const t = lensTint(sp), st = heroEl.style;
  if (t.s < .3) { st.setProperty('--g1', '#f3f4f6'); st.setProperty('--g2', '#d8dce2'); st.setProperty('--g3', '#aab2bd'); }
  else { st.setProperty('--g1', hsl2(t.h - 38, 92, 78)); st.setProperty('--g2', hsl2(t.h, 88, 66)); st.setProperty('--g3', hsl2(t.h + 42, 82, 60)); }
  heroCv.style.aspectRatio = sp.canvas.width + ' / ' + sp.canvas.height;
  $('#hsName').textContent = S.cw.lens; $('#hsFrame').textContent = S.cw.frame;
}

function selectModel(id, o = {}) {
  const m = MODELS.find(x => x.id === id); if (!m) return;
  S.model = m; S.cw = m.cw.find(c => c.id === (o.cw)) || m.cw[0];
  S.lensP = o.lens || 'orig'; S.frameP = o.frame || 'orig';
  $$('.mcard', gridEl).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id));
  renderCard(); renderPresets(); syncSliders(); refreshSprite();
  loadImg(m.mask).catch(() => {});
}
function selectCw(id) { S.cw = S.model.cw.find(c => c.id === id); renderCard(); refreshSprite(); }

/* ---------- ajustes (sliders) ---------- */
const sc = { m: $('#sScale'), r: $('#sRoll'), t: $('#sTilt'), yaw: $('#sYaw'), h: $('#sY') };
function syncSliders() {
  if (!S.model || !S.face) return;
  const f = fit();
  sc.m.value = f.m; sc.r.value = f.r; sc.t.value = f.t; sc.yaw.value = f.yaw; sc.h.value = f.h;
  $('#oScale').textContent = Math.round(f.m * 100) + '%'; $('#oRoll').textContent = f.r.toFixed(1) + '°';
  $('#oTilt').textContent = f.t.toFixed(1) + '°'; $('#oYaw').textContent = f.yaw.toFixed(1) + '°'; $('#oY').textContent = f.h.toFixed(2);
}
Object.entries(sc).forEach(([k, el]) => el.addEventListener('input', () => { fit()[k] = +el.value; syncSliders(); pokeGizmo(); requestDraw(); }));
function autoFit() {
  S.fits[fitKey()] = { dx: 0, dy: 0, m: 1, r: 0, t: 0, yaw: 0, h: 0 }; syncSliders(); requestDraw();
}
$('#bAuto').onclick = () => { autoFit(); toast('Auto-ajuste'); };
$('#btnAuto').onclick = () => { autoFit(); resetView(); toast('Auto-ajuste'); };
$('#bZero').onclick = () => { autoFit(); toast('Ajuste zerado'); };

/* ---------- abas ---------- */
function goTab(t) {
  S.tab = t; document.body.dataset.tab = t;
  $$('.tabs [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  $$('.tp').forEach(p => p.hidden = p.id !== 'tp-' + t);
  $('.tabbody').scrollTop = 0;
}
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) goTab(b.dataset.tab); });
$('.steps').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) goTab(b.dataset.go); });
$('.tabs').addEventListener('keydown', e => {
  const tabs = $$('.tabs [role=tab]'), i = tabs.findIndex(b => b.getAttribute('aria-selected') === 'true');
  const n = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key]; if (n == null) return;
  const t = tabs[(n + tabs.length) % tabs.length]; t.focus(); goTab(t.dataset.tab); e.preventDefault();
});

/* ---------- favoritos / comparar ---------- */
const key = o => `${o.m}|${o.c}|${o.l}|${o.f}`;
function curState() { return { m: S.model.id, c: S.cw.id, l: S.lensP, f: S.frameP }; }
function toggleFav() {
  const i = S.favs.findIndex(f => f.m === S.model.id);
  if (i >= 0) { S.favs.splice(i, 1); toast('Removido dos favoritos'); } else { S.favs.push(curState()); toast('Favoritado'); }
  store.set('favs', S.favs); syncFavUI(); renderGrid(); renderLists();
}
function toggleTray() {
  const i = S.tray.findIndex(t => t.m === S.model.id);
  if (i >= 0) S.tray.splice(i, 1);
  else { if (S.tray.length >= 3) { toast('Máximo de 3 para comparar'); return; } S.tray.push(curState()); toast('Adicionado à comparação'); }
  renderLists(); syncFavUI();
}
function syncFavUI() {
  if (!S.model) return;
  $('#bFav').setAttribute('aria-pressed', S.favs.some(f => f.m === S.model.id));
  $('#bTray').setAttribute('aria-pressed', S.tray.some(t => t.m === S.model.id));
}
const mOf = id => MODELS.find(m => m.id === id);
const cOf = (m, id) => m.cw.find(c => c.id === id) || m.cw[0];
function renderLists() {
  const n = S.tray.length;
  $('#trayN').textContent = n + '/3'; const cc = $('#cmpCount'); cc.hidden = !n; cc.textContent = n;
  $('#tray').innerHTML = [0, 1, 2].map(i => {
    const t = S.tray[i]; if (!t) return `<li class="slot">+</li>`;
    const m = mOf(t.m), c = cOf(m, t.c);
    return `<li class="slot full cut" data-act="${S.model && S.model.id === t.m}"><button class="pick" data-open="${i}" aria-label="Abrir ${m.nome}"><img src="${c.th}" alt=""></button><button class="rm" data-rm="${i}" aria-label="Remover ${m.nome}"><svg><use href="#i-x"/></svg></button><p>${m.nome}</p></li>`;
  }).join('');
  $('#bCompare').disabled = n < 2;
  $('#favN').textContent = S.favs.length;
  $('#favEmpty').hidden = S.favs.length > 0;
  $('#favs').innerHTML = S.favs.map((f, i) => {
    const m = mOf(f.m), c = cOf(m, f.c);
    return `<li><button class="fav cut" data-fav="${i}"><img src="${c.th}" alt=""><span><b>${m.nome}</b><span>${c.lens}</span></span></button></li>`;
  }).join('');
}
$('#tray').addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]'); if (rm) { S.tray.splice(+rm.dataset.rm, 1); renderLists(); syncFavUI(); return; }
  const op = e.target.closest('[data-open]'); if (op) { const t = S.tray[+op.dataset.open]; selectModel(t.m, { cw: t.c, lens: t.l, frame: t.f }); }
});
$('#favs').addEventListener('click', e => { const b = e.target.closest('[data-fav]'); if (b) { const t = S.favs[+b.dataset.fav]; selectModel(t.m, { cw: t.c, lens: t.l, frame: t.f }); } });
$('#bFav').onclick = toggleFav; $('#bTray').onclick = toggleTray;

/* lado a lado */
const sbs = $('#sbs');
$('#bCompare').onclick = async () => {
  sbs.showModal();
  const grid = $('#sbsGrid'); grid.innerHTML = '';
  for (const t of S.tray) {
    const m = mOf(t.m), c = cOf(m, t.c);
    const sp = await getSprite(m, c, t.l, t.f);
    const w = 520, h = 650, d = Math.min(devicePixelRatio || 1, 2);
    const cnv = document.createElement('canvas'); cnv.width = w * d; cnv.height = h * d;
    const fig = document.createElement('figure'); fig.className = 'sbs-item';
    const g = cnv.getContext('2d', { alpha: false });
    const bg = makeBackdrop(w, h, d, false);
    const L = layout(S.face, w, h), e = S.face.eyes;
    const ipd = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
    const z = 2.1, bx = L.ox + (e[0][0] + e[1][0]) / 2 * L.k, by = L.oy + (e[0][1] + e[1][1]) / 2 * L.k;
    const view = { z, px: -(bx - w / 2) * z, py: -(by - h / 2) * z };
    const fitSaved = S.fits[`${m.id}|${S.face.id}`] || { dx: 0, dy: 0, m: 1, r: 0, t: 0, yaw: 0, h: 0 };
    drawScene(g, w, h, d, bg, { face: S.face, sprite: sp, model: m, fit: fitSaved }, view, { gizmo: false });
    fig.append(cnv);
    fig.insertAdjacentHTML('beforeend', `<figcaption>${m.nome}<small>${c.frame} · ${t.l === 'orig' ? labelLens(c) : LENS_PRESETS.find(p => p.id === t.l).nome}</small></figcaption>`);
    grid.append(fig);
  }
};
$('#sbsClose').onclick = () => sbs.close(); $('#keysClose').onclick = () => $('#keys').close();
[sbs, $('#keys')].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('#btnKeys').onclick = () => $('#keys').showModal();

/* ---------- rostos ---------- */
function renderFaces() {
  $('#faces').innerHTML = FACES.map((f, i) => `<button type="button" class="face" role="radio" aria-checked="${i === S.faceIdx && !S.face?.user}" data-face="${i}" aria-label="${f.nome}"><img src="${f.src}" alt="" width="62" height="76"><kbd>${i + 1}</kbd></button>`).join('');
}
$('#faces').addEventListener('click', e => { const b = e.target.closest('[data-face]'); if (b) setFace(+b.dataset.face); });
function setFace(i) {
  S.faceIdx = i; S.face = faces[i]; $('#uploadLbl').classList.remove('on');
  $$('.face').forEach((b, k) => b.setAttribute('aria-checked', k === i));
  S.view = { z: 1, px: 0, py: 0 }; syncZoomUI(); syncSliders(); requestDraw();
}

/* upload + detecção */
let mpPromise = null;
function loadLandmarker() {
  return mpPromise || (mpPromise = (async () => {
    const mod = await import('../vendor/mp/vision_bundle.mjs');
    const fs = await mod.FilesetResolver.forVisionTasks('./vendor/mp/wasm');
    return mod.FaceLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: './vendor/mp/face_landmarker.task' },
      runningMode: 'IMAGE', numFaces: 1, minFaceDetectionConfidence: .4
    });
  })());
}
async function detectFace(canvas) {
  try {
    const lm = await loadLandmarker();
    const r = lm.detect(canvas);
    const pts = r.faceLandmarks && r.faceLandmarks[0]; if (!pts) return null;
    const px = i => [pts[i].x * canvas.width, pts[i].y * canvas.height];
    let a = px(468), b = px(473);
    if (a[0] > b[0]) [a, b] = [b, a];
    return { eyes: [a, b], head: [px(234)[0], px(454)[0]] };
  } catch (err) { console.warn('landmarker', err); return null; }
}
$('#file').addEventListener('change', async e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  $('#busy').hidden = false;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
    const det = await detectFace(c);
    const face = { id: 'user', nome: 'Sua foto', img: c, w: c.width, h: c.height, user: true, detected: !!det };
    if (det) { face.eyes = det.eyes; face.head = det.head; }
    else { face.eyes = [[c.width * .38, c.height * .42], [c.width * .62, c.height * .42]]; face.head = [c.width * .2, c.width * .8]; }
    faces[FACES.length] = face;
    S.face = face; S.faceIdx = FACES.length; $('#uploadLbl').classList.add('on');
    $$('.face').forEach(b => b.setAttribute('aria-checked', 'false'));
    S.view = { z: 1, px: 0, py: 0 }; syncZoomUI(); syncSliders(); autoFit(); requestDraw();
    toast(det ? 'Olhos detectados — ajuste fino à vontade' : 'Não achei os olhos: ajuste manual');
    if (!det) { goTab('ajuste'); }
  } catch (err) { console.error(err); toast('Não consegui abrir essa imagem'); }
  $('#busy').hidden = true; e.target.value = '';
});

/* ---------- exportar ---------- */
async function renderExport() {
  const w = 1080, h = 1350, cap = 150;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { alpha: false });
  const bg = makeBackdrop(w, h - cap, 1);
  const view = { z: S.view.z, px: S.view.px * w / W, py: S.view.py * (h - cap) / H };
  g.fillStyle = '#09090a'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, h - cap); g.clip();
  drawScene(g, w, h - cap, 1, bg, currentScene(), view, { gizmo: false, cmpX: S.cmp ? S.cmpX * w : null });
  g.restore();
  // legenda
  g.fillStyle = '#ffe500'; g.fillRect(0, h - cap, w, 8);
  g.fillStyle = '#09090a'; g.fillRect(0, h - cap + 8, w, cap - 8);
  g.save(); g.translate(48, h - cap + 36); g.scale(1.1, 1.1); g.fillStyle = '#f3f2ed';
  g.fill(new Path2D(ELLIPSE_PATH), 'evenodd'); g.restore();
  const m = S.model, cwv = S.cw;
  g.fillStyle = '#f3f2ed'; g.font = '800 54px BC, Impact, sans-serif'; g.textBaseline = 'alphabetic';
  g.fillText(m.nome.toUpperCase(), 170, h - cap + 78);
  g.fillStyle = '#9a9aa2'; g.font = '500 25px BW, sans-serif';
  const lensName = S.lensP === 'orig' ? labelLens(cwv) : LENS_PRESETS.find(p => p.id === S.lensP).nome + ' (simulação)';
  g.fillText(`${cwv.frame} · ${lensName}`.toUpperCase(), 170, h - cap + 118);
  g.textAlign = 'right'; g.fillStyle = '#ffe500'; g.font = '800 30px BC, Impact, sans-serif';
  g.fillText('FIT LAB · PROVADOR VIRTUAL', w - 48, h - cap + 62);
  g.fillStyle = '#6e6e76'; g.font = '500 19px BW, sans-serif';
  g.fillText('Conceito sem vínculo oficial com a Oakley', w - 48, h - cap + 100);
  return c;
}
async function saveImage() {
  const c = await renderExport();
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `fitlab-${S.model.id}-${S.cw.id}.png`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('PNG salvo');
}
async function shareImage() {
  const c = await renderExport();
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `fitlab-${S.model.id}.png`, { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Fit Lab — provador virtual', text: `${S.model.nome} no meu rosto (conceito Oakley Fit Lab)` });
    } else if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Imagem copiada');
    } else { saveImage(); }
  } catch (err) { if (err.name !== 'AbortError') saveImage(); }
}
$('#btnSave').onclick = saveImage; $('#btnShare').onclick = shareImage;

/* ---------- toast ---------- */
let tt = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800); }

/* ---------- teclado ---------- */
addEventListener('keydown', e => {
  if (e.target.closest('input[type=range],input[type=file],dialog') && !['b', 'f', 'c'].includes(e.key.toLowerCase())) { if (e.target.matches('input[type=range]')) return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.activeElement === cv && e.key.startsWith('Arrow')) return;
  const idx = MODELS.indexOf(S.model), f = fit();
  const k = e.key.toLowerCase();
  const go = n => { const m = MODELS[(idx + n + MODELS.length) % MODELS.length]; selectModel(m.id); };
  const cwGo = n => { const i = S.model.cw.indexOf(S.cw); selectCw(S.model.cw[(i + n + S.model.cw.length) % S.model.cw.length].id); };
  const acts = {
    arrowright: () => go(1), arrowleft: () => go(-1), arrowup: () => cwGo(-1), arrowdown: () => cwGo(1),
    '1': () => setFace(0), '2': () => setFace(1), '3': () => setFace(2), '4': () => setFace(3),
    '+': () => zoomAt(S.view.z * 1.3, W / 2, H / 2), '=': () => zoomAt(S.view.z * 1.3, W / 2, H / 2), '-': () => zoomAt(S.view.z / 1.3, W / 2, H / 2), '0': resetView,
    q: () => { f.r = clamp(f.r - 1, -25, 25); syncSliders(); requestDraw(); }, e: () => { f.r = clamp(f.r + 1, -25, 25); syncSliders(); requestDraw(); },
    w: () => { f.t = clamp(f.t - 1, -30, 30); syncSliders(); requestDraw(); }, s: () => { f.t = clamp(f.t + 1, -30, 30); syncSliders(); requestDraw(); },
    a: () => { autoFit(); toast('Auto-ajuste'); }, b: () => setCmp(!S.cmp), o: () => (S.view.z > 1.6 ? resetView() : zoomEyes()),
    f: toggleFav, c: toggleTray, p: saveImage, '?': () => $('#keys').showModal()
  };
  if (acts[k] && !(k === 'e' && false)) { acts[k](); e.preventDefault(); }
});

/* ---------- init ---------- */
async function init() {
  renderFilters(); renderGrid(); renderFaces(); renderLists();
  // rostos
  const decoded = await Promise.all(FACES.map(f => loadImg(f.src)));
  decoded.forEach((img, i) => { faces[i] = { ...FACES[i], img, w: img.naturalWidth, h: img.naturalHeight }; });
  S.faceIdx = Math.min(+(Q.get('face') || 1) - 1, FACES.length - 1) || 0; S.face = faces[S.faceIdx];
  const m0 = MODELS.find(m => m.id === Q.get('m')) || MODELS.find(m => m.id === 'radar-ev-path') || MODELS[0];
  S.model = m0; S.cw = m0.cw.find(c => c.id === Q.get('cw')) || m0.cw[0];
  S.lensP = Q.get('lens') || 'orig'; S.frameP = Q.get('frame') || 'orig';
  renderFaces(); $$('.face').forEach((b, k) => b.setAttribute('aria-checked', k === S.faceIdx));
  selectModel(m0.id, { cw: S.cw.id, lens: S.lensP, frame: S.frameP });
  goTab(Q.get('tab') || 'modelo');
  await refreshSprite();
  resize(); syncZoomUI();
  if (+Q.get('z') > 1) zoomEyesNow(+Q.get('z'));
  if (Q.get('cmp')) setCmp(true);
  if (Q.get('gz') === '0') S.gz = false;
  endSplash();
  requestDraw();
  if (document.fonts) Promise.all([document.fonts.load('800 100px BC'), document.fonts.ready]).then(() => { bgCanvas = makeBackdrop(W, H, DPR); requestDraw(); });
}
const SPLASH_MIN = 3200, T0 = performance.now();
function endSplash() {
  const wait = Math.max(0, SPLASH_MIN - (performance.now() - T0));
  setTimeout(() => document.body.classList.remove('loading'), wait);
}
function zoomEyesNow(z) {
  const L = layout(S.face, W, H), e = S.face.eyes;
  const bx = L.ox + (e[0][0] + e[1][0]) / 2 * L.k, by = L.oy + (e[0][1] + e[1][1]) / 2 * L.k;
  const v = { z, px: -(bx - W / 2) * z, py: -(by - H / 2) * z }; clampPan(v); Object.assign(S.view, v); syncZoomUI(); requestDraw();
}
window.__fit = { S, get dirty() { return dirty; }, requestDraw, setFace, selectModel, zoomAt, fit, setCmp, goTab, zoomEyes, resetView, W: () => W, H: () => H, pickAt, gcenter };
init().catch(err => { console.error(err); endSplash(); });
