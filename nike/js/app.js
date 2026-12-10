import { Shoe, PART_IDS, VIEWS, PART_VIEW } from './shoe.js';
import { PARTS, MATS, COLORS, STAGES, DEFAULT, PRESETS } from './data.js';
import { CONFIG } from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = (o) => JSON.parse(JSON.stringify(o));
const state = clone(DEFAULT);
let cur = 0, tab = 'cor', shoe = null, posterDirty = true;

const colorName = (hex) => { const c = COLORS.find((x) => x[1].toLowerCase() === hex.toLowerCase()); return c ? c[0] : 'Personalizada ' + hex.toUpperCase(); };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); };

/* ---------- persistência (link do design) ---------- */
function serialize() { return btoa(unescape(encodeURIComponent(JSON.stringify(state)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function restore() {
  try {
    const d = new URLSearchParams(location.search).get('d'); if (!d) return;
    const o = JSON.parse(decodeURIComponent(escape(atob(d.replace(/-/g, '+').replace(/_/g, '/')))));
    if (o.c) Object.assign(state.c, o.c); if (o.m) Object.assign(state.m, o.m); if (o.t) Object.assign(state.t, o.t); if (o.st) state.st = o.st;
  } catch (e) { /* ignora */ }
}
let saveT; function persist() { clearTimeout(saveT); saveT = setTimeout(() => { try { history.replaceState(null, '', '?d=' + serialize() + location.hash); } catch (e) {} }, 300); }

/* ---------- UI ---------- */
function buildParts() {
  const w = $('#pnParts'); w.innerHTML = '';
  PARTS.forEach((p, i) => {
    const b = document.createElement('button'); b.className = 'pp'; b.type = 'button'; b.role = 'tab'; b.title = p.n; b.setAttribute('aria-label', p.n);
    b.innerHTML = `<i></i><span>${String(i + 1).padStart(2, '0')}</span>`;
    b.onclick = () => selectPart(i, true);
    w.appendChild(b);
  });
}
function paintParts() {
  $$('.pp').forEach((b, i) => { b.classList.toggle('on', i === cur); b.firstElementChild.style.background = state.c[PARTS[i].id]; b.setAttribute('aria-selected', i === cur); });
  $$('.tag').forEach((t) => t.classList.toggle('on', t.dataset.id === PARTS[cur].id));
}
function buildSwatches(el, getHex, onPick, small) {
  el.innerHTML = '';
  COLORS.forEach(([n, h]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'swb'; b.dataset.h = h; b.title = n; b.setAttribute('aria-label', n); b.role = 'option';
    b.style.background = h; b.style.setProperty('--chk', lum(h) > 0.6 ? '#0b0b0b' : '#fff');
    b.onclick = () => onPick(h);
    el.appendChild(b);
  });
  paintSwatches(el, getHex());
}
function paintSwatches(el, hex) { $$('.swb', el).forEach((b) => { const on = b.dataset.h.toLowerCase() === hex.toLowerCase(); b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); }

function setColor(i, hex) {
  const id = PARTS[i].id; state.c[id] = hex; shoe.setColor(id, hex);
  refreshColorPane(); paintParts(); dirty();
}
function refreshColorPane() {
  const id = PARTS[cur].id, hex = state.c[id];
  $('#curDot').style.background = hex; $('#curName').textContent = colorName(hex);
  paintSwatches($('#swGrid'), hex); $('#customColor').value = hex.length === 7 ? hex : '#ffffff';
}
function refreshMatPane() {
  const p = PARTS[cur], el = $('#matList'); el.innerHTML = '';
  if (!p.mats.length) { $('#matNote').textContent = `${p.n} muda só de cor neste modelo. Use a aba Cor.`; return; }
  const sel = state.m[p.id] || p.mats[0];
  p.mats.forEach((k) => {
    const m = MATS[k], b = document.createElement('button'); b.type = 'button'; b.className = 'mt' + (k === sel ? ' on' : '');
    b.innerHTML = `<span class="mt-ic ic-${k}"></span><span><b>${m.n}</b><small>${m.d}</small></span>`;
    b.onclick = () => { state.m[p.id] = k; shoe.setMat(p.id, k); refreshMatPane(); dirty(); };
    el.appendChild(b);
  });
  $('#matNote').textContent = 'O material muda brilho e textura. Gire o tênis para conferir.';
}
function refreshNamePane() {
  $('#txtInput').value = state.t.txt; $('#txtCount').textContent = state.t.txt.length + '/12';
  $$('#segPlace button').forEach((b) => { const on = b.dataset.v === state.t.place; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  $$('#segFont button').forEach((b) => { const on = b.dataset.v === state.t.font; b.classList.toggle('on', on); b.classList.remove('on-no'); b.setAttribute('aria-checked', on); });
  paintSwatches($('#swThread'), state.t.thread);
}
function applyEmb() { shoe.setEmbroidery(state.t); dirty(); }

function selectPart(i, focus) {
  cur = (i + PARTS.length) % PARTS.length; const p = PARTS[cur];
  $('#pnIdx').textContent = String(cur + 1).padStart(2, '0'); $('#pnTitle').textContent = p.n; $('#pnDesc').textContent = p.d;
  const hasMat = p.mats.length > 0; $('.tab[data-tab=mat]').style.opacity = hasMat ? 1 : .45;
  refreshColorPane(); refreshMatPane(); paintParts();
  if (tab !== 'cor' && tab !== 'mat') setTab('cor'); else if (tab === 'mat' && !hasMat) setTab('cor');
  shoe.highlight(p.id);
  clearTimeout(selectPart.t); selectPart.t = setTimeout(() => shoe.highlight(null), 1400);
  if (focus) shoe.goTo(PART_VIEW[p.id]);
  hideHint();
}
function setTab(t) {
  tab = t;
  $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'pane-' + t));
  if (t === 'nome') { const pl = state.t.place; shoe.goTo(pl === 'lingua' ? PART_VIEW.forro : VIEWS.tras); }
}
function buildViews() {
  const w = $('#views');
  Object.entries(VIEWS).forEach(([k, v]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vb'; b.textContent = v.n; b.dataset.k = k; b.onclick = () => { shoe.goTo(v); markView(k); hideHint(); }; w.appendChild(b); });
}
function markView(k) { $$('.vb').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); clearTimeout(markView.t); markView.t = setTimeout(() => $$('.vb').forEach((b) => b.classList.remove('on')), 2500); }
function buildStagePick() {
  const w = $('#stagePick');
  STAGES.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sp'; b.dataset.id = s.id; b.title = 'Palco ' + s.n; b.setAttribute('aria-label', 'Palco ' + s.n); b.style.background = s.bg; b.onclick = () => { state.st = s.id; applyStage(); dirty(); }; w.appendChild(b); });
}
function applyStage() {
  const s = STAGES.find((x) => x.id === state.st) || STAGES[0], r = document.documentElement.style;
  r.setProperty('--st-bg', s.bg); r.setProperty('--st-ink', s.ink); r.setProperty('--st-word', s.word);
  $$('.sp').forEach((b) => b.classList.toggle('on', b.dataset.id === s.id));
}
function buildTags() {
  const w = $('#tags'); w.innerHTML = '';
  PARTS.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag off'; b.dataset.id = p.id; b.setAttribute('aria-label', 'Editar ' + p.n);
    b.innerHTML = `<span class="dot"></span><span class="lb"><b>${String(i + 1).padStart(2, '0')}</b>${p.n}</span>`;
    b.onclick = () => selectPart(i, false);
    w.appendChild(b);
  });
}
function buildPresets() {
  const w = $('#presets'); w.innerHTML = '';
  PRESETS.forEach((p) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ps';
    const cols = ['cabedal', 'overlay', 'swoosh', 'sola', 'detalhes'].map((k) => p.c[k]);
    b.innerHTML = `<div class="ps-bar">${cols.map((c) => `<i style="background:${c}"></i>`).join('')}</div><b>${p.n}</b>`;
    b.onclick = () => { loadLook(p); toast('Estilo ' + p.n); };
    w.appendChild(b);
  });
}
function loadLook(p) {
  Object.assign(state.c, p.c); state.m = { ...DEFAULT.m, ...(p.m || {}) }; if (p.st) state.st = p.st;
  applyAll(); selectPart(cur, false); shoe.goTo(VIEWS.lateral); dirty();
}
function applyAll() {
  PARTS.forEach((p) => { shoe.setColor(p.id, state.c[p.id], true); if (p.mats.length) shoe.setMat(p.id, state.m[p.id] || p.mats[0]); });
  shoe.setSwoosh(true); shoe.setEmbroidery(state.t); applyStage(); refreshNamePane(); paintParts();
}

/* ---------- surpreenda-me ---------- */
function randomize() {
  const R = (a) => a[Math.floor(Math.random() * a.length)];
  const neutral = ['#121212', '#f3f1ec', '#3b3e43', '#e4d6b8'];
  const bright = COLORS.map((c) => c[1]).filter((h) => !neutral.includes(h));
  const A = R(bright), B = R(bright.filter((h) => h !== A)), N = R(neutral), N2 = R(neutral.filter((h) => h !== N));
  const c = { cabedal: R([A, N, N2]), overlay: R([B, A, N]), swoosh: R([B, N2, '#f3f1ec', '#121212']), forro: R([N, N2, B]), cadarco: R([B, N, A]), entressola: R(['#f3f1ec', '#121212', N2]), sola: R([B, A, '#121212']), detalhes: R([B, A, N]) };
  if (c.overlay === c.cabedal) c.overlay = B === c.cabedal ? N2 : B;
  Object.assign(state.c, c);
  PARTS.forEach((p) => { if (p.mats.length) state.m[p.id] = R(p.mats); });
  state.st = R(STAGES).id;
  applyAll(); selectPart(cur, false); shoe.spin360(); dirty();
}

/* ---------- resumo ---------- */
function summaryLines() {
  const L = PARTS.map((p) => { const m = p.mats.length ? MATS[state.m[p.id] || p.mats[0]].n : ''; return { k: p.n, hex: state.c[p.id], c: colorName(state.c[p.id]), m }; });
  const t = state.t.txt ? `Nome bordado: ${state.t.txt.toUpperCase()} (${{ calcanhar: 'calcanhar', lingua: 'língua', ambos: 'calcanhar e língua' }[state.t.place]}, linha ${colorName(state.t.thread)})` : '';
  return { L, t };
}
function refreshSummary() {
  const { L, t } = summaryLines(), ul = $('#spec'); ul.innerHTML = '';
  L.forEach((r) => { const li = document.createElement('li'); li.innerHTML = `<span class="k">${r.k}</span><span class="sw" style="background:${r.hex}"></span><span class="v">${r.c}${r.m ? `<small>${r.m}</small>` : ''}</span>`; ul.appendChild(li); });
  const li = document.createElement('li');
  li.innerHTML = `<span class="k">Bordado</span><span class="sw" style="background:${state.t.txt ? state.t.thread : 'transparent'}"></span><span class="v">${state.t.txt ? state.t.txt.toUpperCase() + `<small>${{ calcanhar: 'No calcanhar', lingua: 'Na língua', ambos: 'No calcanhar e na língua' }[state.t.place]} · linha ${colorName(state.t.thread)}</small>` : 'Sem bordado<small>Adicione na aba Nome</small>'}</span>`;
  ul.appendChild(li);
  $('#pcName').textContent = state.t.txt ? state.t.txt.toUpperCase() : CONFIG.modelo;
  $('#sumPrice').textContent = CONFIG.preco ? 'Valor: ' + CONFIG.preco : 'Valor informado no atendimento.';
  const resumo = L.map((r) => `• ${r.k}: ${r.c}${r.m ? ' (' + r.m + ')' : ''}`).join('\n') + (t ? '\n• ' + t : '') + `\nModelo-base: ${CONFIG.modelo}`;
  const link = location.origin + location.pathname + '?d=' + serialize();
  const mk = (tpl) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(tpl.replace('{resumo}', resumo).replace('{link}', link))}`;
  $('#btnOrder').href = mk(CONFIG.msgPedido); $('#btnTalk').href = mk(CONFIG.msgDuvida);
  refreshSummary.link = link;
}
async function makePoster() {
  if (!shoe.ready) return; posterDirty = false;
  const url = shoe.snapshot(1400, 900, { yaw: -0.52, pitch: 0.15, zoom: 1.0 });
  const img = new Image(); img.src = url; await img.decode();
  const s = STAGES.find((x) => x.id === state.st) || STAGES[0];
  const c = document.createElement('canvas'); c.width = 1400; c.height = 900; const g = c.getContext('2d');
  g.fillStyle = s.bg; g.fillRect(0, 0, 1400, 900);
  g.fillStyle = s.word; g.font = '470px Anton'; g.textBaseline = 'alphabetic';
  g.fillText('BY', 90, 420); g.fillText('YOU', 520, 840);
  g.drawImage(img, 0, 0);
  c.toBlob((b) => { $('#poster').src = URL.createObjectURL(b); refreshSummary.blob = b; });
}
function dirty() { posterDirty = true; persist(); if (summaryVisible) { refreshSummary(); schedulePoster(); } }
let posterT; function schedulePoster() { clearTimeout(posterT); posterT = setTimeout(() => posterDirty && makePoster(), 250); }
let summaryVisible = false;

/* ---------- hint ---------- */
let hintGone = false; function hideHint() { if (hintGone) return; hintGone = true; $('#hint').classList.add('gone'); }

/* ---------- boot ---------- */
async function boot() {
  restore();
  const numEl = $('#spNum'), barEl = $('#spBar');
  const setP = (p) => { const v = Math.round(p * 100); numEl.textContent = String(v).padStart(2, '0'); barEl.style.width = v + '%'; };
  await Promise.all([document.fonts.load('400 100px Anton'), document.fonts.load('italic 800 100px "Barlow Condensed"'), document.fonts.load('700 16px "Barlow Condensed"')]).catch(() => {});
  shoe = new Shoe($('#gl'), $('#stage'), { dpr: Math.min(2, window.devicePixelRatio || 1) });
  try { await shoe.load('models/shoe_khr.glb', (p) => setP(p * 0.92)); }
  catch (e) { console.error(e); $('.sp-txt').textContent = 'Seu navegador não conseguiu abrir o 3D.'; return; }
  setP(1);

  buildParts(); buildTags(); buildViews(); buildStagePick(); buildPresets();
  buildSwatches($('#swGrid'), () => state.c[PARTS[cur].id], (h) => setColor(cur, h));
  buildSwatches($('#swThread'), () => state.t.thread, (h) => { state.t.thread = h; paintSwatches($('#swThread'), h); applyEmb(); }, true);
  $('#customColor').addEventListener('input', (e) => setColor(cur, e.target.value));
  $$('.tab').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
  $('#pnPrev').onclick = () => selectPart(cur - 1, true); $('#pnNext').onclick = () => selectPart(cur + 1, true);
  $('#txtInput').addEventListener('input', (e) => { const v = e.target.value.replace(/[^\p{L}\p{N} .\-&']/gu, '').toUpperCase().slice(0, 12); e.target.value = v; state.t.txt = v; $('#txtCount').textContent = v.length + '/12'; applyEmb(); });
  $$('#segPlace button').forEach((b) => (b.onclick = () => { state.t.place = b.dataset.v; refreshNamePane(); applyEmb(); shoe.goTo(b.dataset.v === 'lingua' ? PART_VIEW.forro : VIEWS.tras); }));
  $$('#segFont button').forEach((b) => (b.onclick = () => { state.t.font = b.dataset.v; refreshNamePane(); applyEmb(); }));
  $('#btnRandom').onclick = randomize;
  $('#btnReset').onclick = () => { const k = clone(DEFAULT); Object.assign(state, k); applyAll(); selectPart(0, false); shoe.goTo(VIEWS.lateral); dirty(); toast('Tudo do zero'); };
  $('#btnSpin').onclick = () => { shoe.spin360(); hideHint(); };
  $('#btnZi').onclick = () => shoe.zoomBy(1.2); $('#btnZo').onclick = () => shoe.zoomBy(1 / 1.2);
  $('#btnCopy').onclick = async () => { refreshSummary(); try { await navigator.clipboard.writeText(refreshSummary.link); toast('Link copiado'); } catch (e) { prompt('Copie o link:', refreshSummary.link); } };
  $('#btnPng').onclick = async () => { await makePoster(); const a = document.createElement('a'); a.href = URL.createObjectURL(refreshSummary.blob); a.download = 'meu-by-you.png'; a.click(); };
  shoe.onPick((id) => { const i = PART_IDS.indexOf(id); if (id === 'forro' && false) return; selectPart(i, false); });
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('#gl')) hideHint(); });

  applyAll(); selectPart(0, false);

  // tags a cada frame
  let tagEls = $$('.tag'), sw = 0;
  shoe.onFrame = () => {
    const pos = shoe.tagPositions(); sw = shoe.w;
    for (const p of pos) {
      const el = tagEls.find((e) => e.dataset.id === p.id); if (!el) continue;
      const vis = p.f > 0.2;
      el.classList.toggle('off', !vis);
      el.classList.toggle('left', p.x > sw * 0.64);
      el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
    }
  };

  // barra sólida ao rolar
  const bar = $('#bar'); const onScroll = () => bar.classList.toggle('solid', scrollY > innerHeight * 0.55); addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // resumo visível
  new IntersectionObserver((en) => { summaryVisible = en[0].isIntersecting; if (summaryVisible) { refreshSummary(); makePoster(); } }, { rootMargin: '200px' }).observe($('#resumo'));
  refreshSummary();

  // entrada
  const gs = window.gsap;
  document.body.classList.remove('loading');
  const sp = $('#splash');
  gs.to(sp, { yPercent: -100, duration: 0.9, ease: 'expo.inOut', delay: 0.25, onComplete: () => sp.remove() });
  gs.delayedCall(0.5, () => shoe.intro());
  gs.from('.panel > *', { y: 24, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', delay: 0.8 });
  gs.from('.st-title > *', { y: 30, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', delay: 0.9 });
  gs.from('.hud', { y: 20, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', delay: 1.1 });
  window.__nk = { shoe, state, ready: true };
}
boot();
