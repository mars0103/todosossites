import { Stage } from './stage.js';
import { SCENE, SLOTS, VARIANTS, COLORS, PRICE_DATE, variantId, variantName, brl } from './data.js';
import { Timer } from './timer.js';
import { Showcase } from './showcase.js';

const $ = (s, el = document) => el.querySelector(s);
const body = document.body;
const SPLASH_MS = 3000;

const stage = new Stage($('#gl'), SCENE);
window.__stage = stage;

const state = {
  mode: 'intro',      // intro | overview | focus | summary
  slot: null,
  placed: {},         // slotId -> { fam, size, color, id }
  busy: false,
  moments: { hood: false, oven: false },
};
const slotById = Object.fromEntries(SLOTS.map(s => [s.id, s]));
const famById = Object.fromEntries(SLOTS.flatMap(s => s.families.map(f => [f.id, { ...f, slot: s.id }])));
const prodUrl = id => `assets/prod/${id}.webp`;
const thumbUrl = id => `assets/prod/t/${id}.webp`;
const shadowId = (slot, size) => slotById[slot].shadow(size);
const maxRect = slot => {
  const r = SCENE.shadows; const ids = { cooker: 'cooker5', hood: 'hood80', oven: 'oven60', tanq: 'tanq' };
  return SCENE.proxy[ids[slot]];
};
document.querySelectorAll('.pdate').forEach(e => (e.textContent = PRICE_DATE));

// ---------------------------------------------------------------- splash: exatamente 3 s
(async function splash() {
  const t0 = window.__t0 || performance.now();
  body.classList.add('warmup');
  setTimeout(() => body.classList.remove('warmup'), 2200);
  const bar = $('#spBar'), num = $('#spNum');
  const base = stage.loadBase('assets/room/base.webp').catch(e => console.error(e));
  // pré-carrega sombras e miniaturas sem bloquear
  Object.keys(SCENE.shadows).forEach(id => stage.shadow(id));
  const tick = () => {
    const t = Math.min((performance.now() - t0) / SPLASH_MS, 1);
    bar.style.width = (t * 100).toFixed(2) + '%';
    num.textContent = String(Math.round(t * 100)).padStart(3, '0');
    if (t < 1) requestAnimationFrame(tick);
  };
  tick();
  await base;
  const v0 = stage.overviewView();
  stage.setView({ cx: v0.cx + 120, cy: v0.cy - 40, z: v0.z * 1.32 });
  const left = Math.max(0, SPLASH_MS - 560 - (performance.now() - t0));
  setTimeout(() => {
    body.classList.add('is-show');
    showcase.show();
    stage.paused = true; // a vitrine cobre a cena: a cena para de desenhar
    stage.warm(prodUrl('le10-br'), 'tanq').catch(e => console.error(e));
    gsap.to('#splash', { clipPath: 'inset(0 0 100% 0)', duration: 0.56, ease: 'power3.inOut', onComplete: () => { $('#splash').remove(); } });
    body.classList.remove('is-splash');
    preloadThumbs();
  }, left);
  $('#splash').style.clipPath = 'inset(0 0 0% 0)';
})();

async function preloadThumbs() {
  // poucos por vez: servidores estáticos simples não gostam de rajadas
  const ids = Object.keys(VARIANTS);
  for (let k = 0; k < ids.length; k += 3) {
    await Promise.all(ids.slice(k, k + 3).map(id => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = thumbUrl(id); })));
  }
}

// ---------------------------------------------------------------- dock
const ICONS = {
  cooker: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 8h16M8 5.5h.01M12 5.5h.01M16 5.5h.01M7 12h10v5H7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  hood: '<svg viewBox="0 0 24 24"><path d="M3 9h18l-2 5H5zM7 14v2M12 14v3M17 14v2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  oven: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="5.5" y="7.5" width="9" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="18" cy="9" r="1" fill="currentColor"/><circle cx="18" cy="13" r="1" fill="currentColor"/></svg>',
  tanq: '<svg viewBox="0 0 24 24"><path d="M6 3h12l1 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 8h14" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="5.6" r="1" fill="currentColor"/></svg>',
};
function renderDock() {
  $('#dock').innerHTML = SLOTS.map(s => {
    const p = state.placed[s.id];
    const fam = p && famById[p.fam];
    return `<button class="slot-b ${p ? 'done' : ''} ${state.slot === s.id && state.mode === 'focus' ? 'on' : ''}" data-slot="${s.id}">
      <span class="th">${p ? `<img src="${thumbUrl(p.id)}" alt="">` : ICONS[s.id]}</span>
      <span class="tx"><b>${s.label}</b><span>${p ? fam.name + ' · ' + sizeLabel(p) : 'Espaço vazio'}</span></span>
      <span class="n">${s.n}</span></button>`;
  }).join('');
}
const sizeLabel = p => { const f = famById[p.fam]; const s = f.sizes.find(x => x.k === p.size); return f.sizes.length > 1 ? s.label : (p.color ? COLORS[p.color].label : s.label); };
$('#dock').addEventListener('click', e => { const b = e.target.closest('[data-slot]'); if (b) focusSlot(b.dataset.slot); });

// ---------------------------------------------------------------- hotspots
const hot = $('#hot');
const hs = {};
for (const s of SLOTS) {
  const el = document.createElement('button');
  el.className = 'hs hide'; el.dataset.slot = s.id;
  el.innerHTML = `<span class="pl">+</span><span class="lb">${s.label}</span>`;
  el.addEventListener('click', () => focusSlot(s.id));
  hot.appendChild(el);
  const box = document.createElement('div'); box.className = 'slotbox hide'; box.innerHTML = `<span>Encaixe aqui</span>`;
  hot.appendChild(box);
  hs[s.id] = { el, box };
}
function updateHotspots() {
  const showOverview = state.mode === 'overview' || state.mode === 'intro';
  for (const s of SLOTS) {
    const h = hs[s.id]; const p = state.placed[s.id];
    const r = p && stage.slots[s.id] ? stage.slots[s.id].rect : maxRect(s.id);
    let x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2;
    if (s.id === 'hood') y = r[1] - 60;
    if (p && s.id !== 'hood') y = r[1] - 50;
    const [sx, sy] = stage.worldToScreen(x, y);
    const visible = showOverview && !body.classList.contains('is-splash');
    h.el.classList.toggle('hide', !visible);
    h.el.classList.toggle('done', !!p);
    const lb = p ? famById[p.fam].name : s.label;
    if (h.lb !== lb) { h.lb = lb; h.el.querySelector('.pl').textContent = p ? '✓' : '+'; h.el.querySelector('.lb').textContent = lb; h.w = 0; }
    if (!h.w && visible) h.w = h.el.offsetWidth; // mede só quando o rótulo muda
    h.el.style.transform = `translate(${(sx - (h.w || 0) / 2).toFixed(1)}px, ${(sy - 21).toFixed(1)}px)`;
    // caixa tracejada no espaço vazio em foco
    const boxOn = state.mode === 'focus' && state.slot === s.id && !p;
    h.box.classList.toggle('hide', !boxOn);
    if (boxOn) {
      const mr = maxRect(s.id);
      const [a, b] = stage.worldToScreen(mr[0], mr[1]); const [c, d] = stage.worldToScreen(mr[2], mr[3]);
      const pad = s.id === 'hood' ? 6 : 0;
      Object.assign(h.box.style, { transform: `translate(${a - pad}px, ${b - pad}px)`, width: `${c - a + pad * 2}px`, height: `${d - b + pad * 2}px` });
    }
  }
}
stage.onFrame = () => { updateHotspots(); timer.frame(); };

// ---------------------------------------------------------------- foco / câmera
function focusArea() {
  const pw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panel-w')) || 432;
  const timerW = body.classList.contains('is-timer') ? 520 + 40 : 0;
  return [34 + timerW, 100, innerWidth - pw - 60, innerHeight - 140];
}
async function focusSlot(id, opts = {}) {
  closeCart();
  if (state.mode === 'summary') leaveSummary(false);
  if (id !== 'tanq') closeTimer(true);
  state.mode = 'focus'; state.slot = id;
  body.classList.add('is-focus');
  renderPanel(); renderDock();
  const s = SCENE.slots[id];
  stage.drift = 0.45;
  await stage.flyTo(stage.frameRect(s.focus, focusArea()), opts.dur || 1.6);
}
function overview() {
  closeTimer(true);
  state.mode = 'overview'; state.slot = null;
  body.classList.remove('is-focus');
  renderDock();
  stage.drift = 1;
  stage.flyTo(stage.overviewView(), 1.5);
}
// ---------------------------------------------------------------- vitrine -> cena
const showcase = new Showcase($('#show'), { onEnter: enterFromShowcase, onSkip: skipShowcase });
window.__show = showcase;
function viewRectOnScreen(v, r) {
  const f = (x, y) => [(x - v.cx) * v.z + innerWidth / 2, (y - v.cy) * v.z + innerHeight / 2];
  const [a, b] = f(r[0], r[1]), [c, d] = f(r[2], r[3]);
  return [a, b, c, d];
}
function leaveShowcaseState() {
  closeCart(); closeTimer(true);
  if (state.mode === 'summary') leaveSummary(false);
}
async function skipShowcase() {
  if (showcase.busy) return; showcase.busy = true;
  leaveShowcaseState();
  const v0 = stage.overviewView();
  stage.setView({ cx: v0.cx + 120, cy: v0.cy - 40, z: v0.z * 1.32 });
  stage.paused = false; stage.drift = 1;
  state.mode = 'intro'; state.slot = null; body.classList.remove('is-focus'); renderDock();
  body.classList.remove('is-show');
  stage.flyTo(v0, 2.2).then(() => { if (state.mode === 'intro') state.mode = 'overview'; });
  if (!body.classList.contains('has-items')) gsap.fromTo('#intro', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, delay: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' });
  await showcase.lift(1);
  showcase.busy = false;
}
async function enterFromShowcase(item) {
  if (showcase.busy || state.busy) return; showcase.busy = true;
  leaveShowcaseState();
  const slot = item.slot;
  const pid = variantId(famById[item.sel.fam], item.sel.size, item.sel.color);
  const warm = stage.warm(prodUrl(pid), shadowId(slot, item.sel.size)).catch(() => {});
  const v0 = stage.overviewView();
  stage.setView({ cx: v0.cx, cy: v0.cy - 30, z: v0.z * 1.12 });
  stage.paused = false;
  state.mode = 'focus'; state.slot = slot;
  body.classList.add('is-focus'); body.classList.remove('is-show');
  // o painel já nasce com a escolha final: nada é redesenhado na hora em que o produto cai
  const replacing = !!state.placed[slot];
  if (!replacing) state.placed[slot] = { ...item.sel, id: pid };
  renderPanel(); renderDock(); if (!replacing) renderCart();
  // deixa a GPU rasterizar o painel novo antes de a animação começar (o custo cai num instante parado)
  stage.drift = 0.45;
  const T = stage.frameRect(SCENE.slots[slot].focus, focusArea());
  const pr = SCENE.proxy[shadowId(slot, item.sel.size)] || maxRect(slot);
  const dur = 1.7;
  const fly = stage.flyTo(T, dur);
  await showcase.closeInto(viewRectOnScreen(T, pr), dur);
  await fly; await warm;
  showcase.busy = false;
  await commit(slot, { ...item.sel }, !replacing);
}
$('#btnShow').addEventListener('click', async () => {
  if (showcase.busy) return; showcase.busy = true;
  leaveShowcaseState();
  body.classList.add('is-show');
  await showcase.reopen();
  stage.paused = true;
  showcase.busy = false;
});
$('#home').addEventListener('click', e => { e.preventDefault(); if (state.mode === 'summary') leaveSummary(); else overview(); });
$('#btnStart').addEventListener('click', () => focusSlot('cooker'));
stage.onResize = () => {
  if (state.mode === 'focus' && !stage._fly) stage.setView(stage.frameRect(SCENE.slots[state.slot].focus, focusArea()));
  else if (!stage._fly && state.mode !== 'intro') stage.setView(stage.overviewView());
};

// ---------------------------------------------------------------- painel
function priceOf(id) { return VARIANTS[id].price; }
function minPrice(f) {
  let m = Infinity;
  for (const z of f.sizes) for (const c of (f.colors.length ? f.colors : [null])) m = Math.min(m, priceOf(variantId(f, z.k, c)));
  return m;
}
function currentSel() {
  return state.placed[state.slot] || null;
}
function renderPanel() {
  const s = slotById[state.slot]; if (!s) return;
  const p = currentSel();
  const fam = p && famById[p.fam];
  const id = p && p.id;
  const v = id && VARIANTS[id];
  const facts = fam ? (fam.facts.all || fam.facts[p.size]) : null;
  const titleWord = s.title.replace('Escolha o ', '');
  let moment = '';
  if (p && s.id === 'hood') moment = `<div class="moment"><p><b>Ligue a iluminação LED</b>Veja a luz sobre a mesa e o vapor sendo puxado.</p><button class="tog ${state.moments.hood ? 'on' : ''}" data-act="hood" aria-label="Ligar depurador"></button></div>`;
  if (p && s.id === 'oven') moment = `<div class="moment"><p><b>Ligue o forno</b>Resistências aquecendo, luz piloto acesa.</p><button class="tog ${state.moments.oven ? 'on' : ''}" data-act="oven" aria-label="Ligar forno"></button></div>`;
  if (p && s.id === 'tanq') moment = `<div class="moment"><p><b>Timer de Dupla Função</b>Com molho ou sem molho no mesmo botão. Só a Suggar tem.</p><button class="mbtn" data-act="timer">Experimentar</button></div>`;
  if (p && s.id === 'cooker') moment = `<figure class="detail"><img src="assets/gallery/top-${p.fam}${p.size}.webp" alt="Mesa do ${fam.full} vista de cima"><figcaption>Mesa vista de cima · foto oficial</figcaption></figure>`;
  const famCards = s.families.map(f => {
    const pick = (p && p.fam === f.id) ? p.id : variantId(f, f.sizes[0].k, f.colors[0] || null);
    return `<button class="fam ${p && p.fam === f.id ? 'on' : ''}" data-fam="${f.id}">
      <span class="im"><img src="${thumbUrl(pick)}" alt=""></span>
      <span><b>${f.full}</b><p>${f.line}</p><small>a partir de <b>${brl(minPrice(f))}</b></small></span>
      ${f.badge ? `<span class="badge">${f.badge}</span>` : ''}</button>`;
  }).join('');
  let opts = '';
  if (fam) {
    if (fam.sizes.length > 1) opts += `<div class="opt"><label>${s.id === 'cooker' ? 'Bocas' : s.id === 'oven' ? 'Capacidade' : 'Largura'}</label><div class="seg">${fam.sizes.map(z => `<button data-size="${z.k}" class="${z.k === p.size ? 'on' : ''}">${z.label}</button>`).join('')}</div></div>`;
    if (fam.colors.length > 1) opts += `<div class="opt"><label>Cor</label><div class="sws">${fam.colors.map(c => `<button class="sw ${c === p.color ? 'on' : ''}" data-color="${c}"><i style="background:${COLORS[c].sw}"></i>${COLORS[c].label}</button>`).join('')}</div></div>`;
    else if (fam.colors.length === 1) opts += `<div class="opt"><label>Cor</label><div class="sws"><span class="sw on"><i style="background:${COLORS[fam.colors[0]].sw}"></i>${COLORS[fam.colors[0]].label}</span></div></div>`;
  }
  const nextSlot = SLOTS.find(x => !state.placed[x.id] && x.id !== s.id);
  $('#panel').innerHTML = `
    <div class="p-scroll">
      <div class="p-head"><span class="kick">${s.n} · ${s.label}</span><button class="x" data-act="close" aria-label="Voltar à visão geral">×</button></div>
      <h2 class="p-title">Escolha o <em>${titleWord}</em></h2>
      <p class="p-where">${p ? 'Encaixado ' + s.where + '. Troque o modelo, o tamanho ou a cor: ele muda no lugar.' : 'Ele entra ' + s.where + '. Toque num modelo para encaixar.'}</p>
      <div class="fams">${famCards}</div>
      ${fam ? `<div class="opts">${opts}</div>${moment}<ul class="facts">${facts.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    </div>
    <div class="p-foot">
      ${v ? `<div class="pr"><span class="nm">${variantName(fam, p.size, p.color)}<br>SKU ${v.sku}</span><span class="val">${brl(v.price)}</span></div>
      <div class="pr2"><span>${v.de ? `<s>${brl(v.de)}</s> · ` : ''}${brl(v.pix)} no PIX</span>${v.esgotado ? '<span class="esg">Esgotado na loja hoje</span>' : '<span>No carrinho</span>'}</div>
      <div class="acts"><button class="btn" data-act="next"><span>${nextSlot ? 'Próximo: ' + nextSlot.label : 'Ver meu cenário'}</span><i class="arr"></i></button>
      <button class="rm" data-act="remove" aria-label="Remover do cenário" title="Remover do cenário"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button></div>
      <a class="shop" href="${v.href}" target="_blank" rel="noopener">Ver na loja oficial</a>`
      : `<p class="p-empty">Nenhum produto neste espaço ainda. Os preços são da loja oficial, consultados em ${PRICE_DATE}.</p>`}
    </div>`;
}
$('#panel').addEventListener('click', e => {
  const t = e.target.closest('button, a'); if (!t || t.tagName === 'A') return;
  const s = state.slot;
  if (t.dataset.fam) return chooseFamily(s, t.dataset.fam);
  if (t.dataset.size) return update(s, { size: t.dataset.size });
  if (t.dataset.color) return update(s, { color: t.dataset.color });
  const a = t.dataset.act;
  if (a === 'close') overview();
  if (a === 'remove') removeSlot(s);
  if (a === 'next') { const n = SLOTS.find(x => !state.placed[x.id] && x.id !== s); n ? focusSlot(n.id) : enterSummary(); }
  if (a === 'hood') { state.moments.hood = !state.moments.hood; stage.setHood(state.moments.hood); t.classList.toggle('on', state.moments.hood); }
  if (a === 'oven') { state.moments.oven = !state.moments.oven; stage.setOven(state.moments.oven, OVEN_WIN[state.placed.oven.id]); t.classList.toggle('on', state.moments.oven); }
  if (a === 'timer') openTimer();
});
// janela de vidro de cada forno (fração do recorte) para o brilho interno
const OVEN_WIN = { fe44: [0.03, 0.08, 0.76, 0.84], fe54: [0.03, 0.08, 0.76, 0.84], fe60: [0.03, 0.06, 0.75, 0.82] };

// ---------------------------------------------------------------- colocar / trocar / remover
function chooseFamily(slot, famId) {
  const f = famById[famId]; const cur = state.placed[slot];
  if (cur && cur.fam === famId) return;
  let size = f.sizes[0].k, color = f.colors[0] || null;
  if (cur) {
    if (f.sizes.some(z => z.k === cur.size)) size = cur.size;
    if (cur.color && f.colors.includes(cur.color)) color = cur.color;
  }
  return commit(slot, { fam: famId, size, color });
}
function update(slot, patch) {
  const cur = state.placed[slot]; if (!cur) return;
  const next = { ...cur, ...patch };
  if (next.size === cur.size && next.color === cur.color) return;
  return commit(slot, next);
}
async function commit(slot, sel, pre = false) {
  if (state.busy) return;
  state.busy = true;
  const f = famById[sel.fam];
  const id = variantId(f, sel.size, sel.color);
  const first = pre || !state.placed[slot];
  if (!pre) { state.placed[slot] = { ...sel, id }; renderPanel(); renderDock(); renderCart(); }
  const anim = first ? (slot === 'hood' ? 'rise' : 'drop') : 'wipe';
  try {
    await stage.place(slot, { ...VARIANTS[id] }, prodUrl(id), shadowId(slot, sel.size), anim);
  } catch (e) { console.error(e); }
  if (slot === 'oven' && state.moments.oven) stage.setOven(true, OVEN_WIN[id]);
  state.busy = false;
  if (first) { flyToCart(slot, id); toast(`${f.full} adicionado ao carrinho`); }
  else toast('Carrinho atualizado');
  body.classList.add('has-items');
  $('#btnSummary').disabled = false;
  if (slot === 'tanq' && first) setTimeout(() => { if (state.slot === 'tanq' && state.mode === 'focus') openTimer(); }, 450);
}
function removeSlot(slot) {
  if (!state.placed[slot]) return;
  delete state.placed[slot];
  stage.remove(slot);
  if (slot === 'hood') { state.moments.hood = false; stage.setHood(false); }
  if (slot === 'oven') { state.moments.oven = false; stage.setOven(false); }
  if (slot === 'tanq') closeTimer(true);
  renderPanel(); renderDock(); renderCart();
  const n = Object.keys(state.placed).length;
  $('#btnSummary').disabled = n === 0;
  if (!n) body.classList.remove('has-items');
  toast('Removido do carrinho');
}

// ---------------------------------------------------------------- carrinho
function items() {
  return SLOTS.filter(s => state.placed[s.id]).map(s => {
    const p = state.placed[s.id], f = famById[p.fam], v = VARIANTS[p.id];
    return { slot: s, p, f, v, name: variantName(f, p.size, p.color) };
  });
}
function totals() { const it = items(); return { n: it.length, sum: it.reduce((a, b) => a + b.v.price, 0), pix: it.reduce((a, b) => a + b.v.pix, 0) }; }
function renderCart() {
  const it = items(), t = totals();
  $('#cartN').textContent = t.n; $('#cartT').textContent = brl(t.sum);
  $('#cartTotal').textContent = brl(t.sum);
  $('#cartPix').textContent = t.n ? `ou ${brl(t.pix)} no PIX` : '';
  $('#cartEmpty').style.display = t.n ? 'none' : '';
  $('#cartGo').disabled = !t.n;
  $('#cartList').innerHTML = it.map(x => `<li class="ci"><span class="im"><img src="${thumbUrl(x.p.id)}" alt=""></span>
    <span><b>${x.name}</b><span>${x.slot.label} · SKU ${x.v.sku}${x.v.esgotado ? ' · esgotado na loja' : ''}</span></span>
    <span class="rt"><b>${brl(x.v.price)}</b><button data-rm="${x.slot.id}">Remover</button></span></li>`).join('');
}
$('#cartList').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) removeSlot(b.dataset.rm); });
function openCart() { body.classList.add('is-cart'); }
function closeCart() { body.classList.remove('is-cart'); }
$('#btnCart').addEventListener('click', () => body.classList.toggle('is-cart'));
$('#cartClose').addEventListener('click', closeCart);
$('#cartGo').addEventListener('click', () => { closeCart(); enterSummary(); });
$('#btnSummary').addEventListener('click', enterSummary);

function flyToCart(slot, id) {
  const s = stage.slots[slot]; if (!s) return;
  const [x, y] = stage.worldToScreen((s.rect[0] + s.rect[2]) / 2, (s.rect[1] + s.rect[3]) / 2);
  const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = `<img src="${thumbUrl(id)}" alt="">`;
  document.body.appendChild(el);
  const cb = $('#btnCart').getBoundingClientRect();
  gsap.set(el, { left: x - 32, top: y - 32, scale: 1.4, opacity: 0 });
  gsap.timeline({ onComplete: () => { el.remove(); const b = $('#btnCart'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } })
    .to(el, { opacity: 1, scale: 1.2, duration: 0.25, ease: 'power2.out' })
    .to(el, { left: cb.left + 8, top: cb.top - 9, scale: 0.4, duration: 0.85, ease: 'power3.inOut' })
    .to(el, { opacity: 0, duration: 0.15 }, '-=0.12');
}
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---------------------------------------------------------------- resumo final
function enterSummary() {
  if (!Object.keys(state.placed).length) return;
  closeTimer(true); closeCart();
  state.mode = 'summary';
  body.classList.remove('is-focus'); body.classList.add('is-summary');
  const it = items(), t = totals();
  $('#sumList').innerHTML = it.map(x => `<li><span class="im"><img src="${thumbUrl(x.p.id)}" alt=""></span><span><b>${x.name}</b><span>SKU ${x.v.sku}</span></span><span class="v">${brl(x.v.price)}</span></li>`).join('');
  $('#sumTotal').textContent = brl(t.sum);
  $('#sumPix').textContent = `ou ${brl(t.pix)} no PIX · ${t.n} ${t.n > 1 ? 'produtos' : 'produto'}`;
  stage.drift = 0.6;
  const ov = stage.overviewView();
  // empurra a cena para a direita, deixando o cartão à esquerda
  const v = stage.clampView({ cx: ov.cx - 360 / ov.z * 0.5, cy: ov.cy, z: ov.z * 1.12 });
  stage.flyTo(v, 1.8);
  gsap.from('#sumList li', { x: -20, opacity: 0, stagger: 0.07, duration: 0.7, delay: 0.4, ease: 'power3.out' });
}
function leaveSummary(fly = true) {
  body.classList.remove('is-summary');
  state.mode = 'overview';
  if (fly) overview();
}
$('#btnBack').addEventListener('click', () => leaveSummary());
$('#btnReset').addEventListener('click', () => {
  for (const s of Object.keys(state.placed)) { stage.remove(s); }
  state.placed = {}; state.moments = { hood: false, oven: false };
  stage.setHood(false); stage.setOven(false);
  body.classList.remove('has-items'); $('#btnSummary').disabled = true;
  renderCart(); renderDock(); leaveSummary();
});
$('#btnExport').addEventListener('click', exportImage);

async function exportImage() {
  const btn = $('#btnExport'); btn.disabled = true;
  try {
    const shot = stage.snapshot(3200);
    const W = shot.width, band = 420, H = shot.height + band;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.drawImage(shot, 0, 0);
    const g = x.createLinearGradient(0, shot.height, 0, H); g.addColorStop(0, '#003A78'); g.addColorStop(1, '#003A78');
    x.fillStyle = g; x.fillRect(0, shot.height, W, band);
    const logo = await loadImg('assets/brand/logo-bb-white.svg');
    x.drawImage(logo, 120, shot.height + 92, 300, 47);
    x.fillStyle = '#F5F3F1'; x.font = 'italic 400 64px Georgia, serif';
    x.fillText('Meu cenário Suggar', 120, shot.height + 240);
    x.font = '500 24px Inter, sans-serif'; x.fillStyle = '#9fb0cc';
    x.fillText(`Preços de referência da loja oficial em ${PRICE_DATE}`, 120, shot.height + 296);
    x.fillText('Conceito de design, sem vínculo oficial com a Suggar.', 120, shot.height + 336);
    x.fillText('Marcas e imagens pertencem aos titulares.', 120, shot.height + 370);
    const it = items(); const t = totals();
    const col = 1140, priceR = 2380, nameMax = priceR - 60 - (col + 78);
    const fit = (str, max) => { if (x.measureText(str).width <= max) return str; while (str.length && x.measureText(str + '…').width > max) str = str.slice(0, -1); return str + '…'; };
    let y = shot.height + 92 + (4 - it.length) * 37;
    for (const i of it) {
      const th = await loadImg(thumbUrl(i.p.id));
      x.fillStyle = '#e9e3d8'; roundRect(x, col, y - 8, 56, 56, 10); x.fill();
      const k = Math.min(46 / th.width, 46 / th.height); x.drawImage(th, col + 28 - th.width * k / 2, y + 20 - th.height * k / 2, th.width * k, th.height * k);
      x.fillStyle = '#F5F3F1'; x.font = '600 26px Inter, sans-serif'; x.fillText(fit(i.name, nameMax), col + 78, y + 18);
      x.fillStyle = '#9fb0cc'; x.font = '500 21px Inter, sans-serif'; x.fillText('SKU ' + i.v.sku, col + 78, y + 46);
      x.fillStyle = '#F5F3F1'; x.font = '600 26px Inter, sans-serif'; x.textAlign = 'right'; x.fillText(brl(i.v.price), priceR, y + 18); x.textAlign = 'left';
      y += 74;
    }
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(2520, shot.height + 90, 2, 260);
    x.textAlign = 'right'; x.fillStyle = '#9fb0cc'; x.font = '600 22px Inter, sans-serif';
    x.fillText('TOTAL DO CENÁRIO', W - 120, shot.height + 150);
    x.fillStyle = '#ffffff'; x.font = '600 62px Inter, sans-serif'; x.fillText(brl(t.sum), W - 120, shot.height + 228);
    x.fillStyle = '#9fb0cc'; x.font = '500 22px Inter, sans-serif'; x.fillText(`ou ${brl(t.pix)} no PIX · ${it.length} produto${it.length > 1 ? 's' : ''}`, W - 120, shot.height + 272);
    x.textAlign = 'left';
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.93));
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'meu-cenario-suggar.jpg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    window.__lastExport = c;
    toast('Imagem do cenário baixada');
  } catch (e) { console.error(e); toast('Não foi possível gerar a imagem'); }
  btn.disabled = false;
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// ---------------------------------------------------------------- timer de dupla função (tanquinho)
const timer = new Timer({ stage, onState: () => {} });
function openTimer() {
  if (!state.placed.tanq) return;
  body.classList.add('is-timer');
  timer.open();
  if (state.mode === 'focus' && state.slot === 'tanq') stage.flyTo(stage.frameRect(SCENE.slots.tanq.focus, focusArea()), 1.1);
}
function closeTimer(silent) {
  if (!body.classList.contains('is-timer')) return;
  body.classList.remove('is-timer');
  timer.close();
  if (!silent && state.mode === 'focus') stage.flyTo(stage.frameRect(SCENE.slots[state.slot].focus, focusArea()), 1.1);
}
$('#timerClose').addEventListener('click', () => closeTimer(false));

// ---------------------------------------------------------------- teclado
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || body.classList.contains('is-show')) return;
  if (body.classList.contains('is-cart')) return closeCart();
  if (body.classList.contains('is-timer')) return closeTimer(false);
  if (state.mode === 'summary') return leaveSummary();
  if (state.mode === 'focus') return overview();
});

renderDock(); renderCart();

// ganchos para testes automatizados
window.__app = { state, focusSlot, chooseFamily, update, overview, enterSummary, openTimer, closeTimer, exportImage, timer, removeSlot };
