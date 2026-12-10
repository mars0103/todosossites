import gsap from 'gsap';
import { CONFIG, SIZES, MANGAS, CALDAS, TEMPEROS, COBERTURAS, AMOUNTS, COMBOS, FALAS } from './config.js';
import { sealSVG, sealFile, mascotSVG, svgToImage } from './brand.js';
import { buildScenery, SKY } from './scenery.js';
import { Sfx } from './audio.js';
import { bottleSVG, jarSVG } from './bottles.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobileMQ = matchMedia('(max-width:900px)');
const money = v => 'R$ ' + v.toFixed(2).replace('.', ',');
const pick = a => a[(Math.random() * a.length) | 0];
const STEPS = ['intro', 'manga', 'peel', 'cut', 'pot', 'build', 'summary'];

const S = {
  step: 'intro', manga: 'verde', size: 'M', lid: '#E8452C', name: '', phrase: '', client: '',
  caldas: {}, temperos: {}, coberturas: {}, tab: 'caldas', peelDone: false, cutDone: false, stripsIn: false, preset: null
};
const sfx = new Sfx();
let stage = null, sealImg = null;

/* ---------- cenário e marca ---------- */
buildScenery($('#scenery'), $('#fg'));
$('#sp-seal').innerHTML = sealSVG(); $('#brand-seal').innerHTML = sealSVG(); $('#hero-seal').innerHTML = sealSVG();
$('#od-m').innerHTML = mascotSVG('happy');

const sc = {
  root: $('#scenery'), sun: $('#sc-sun'), layers: $$('#scenery [data-p]'),
  go(step, instant) {
    const k = SKY[step === 'intro' ? 'intro' : step], d = instant || reduced ? 0 : 1.6;
    gsap.to(this.root, { '--sky1': k[0], '--sky2': k[1], '--sunc': k[4], duration: d, ease: 'power2.inOut' });
    gsap.to(this.sun, { left: k[2] + '%', top: k[3] + '%', duration: d, ease: 'power2.inOut' });
    this.layers.forEach(l => gsap.to(l, { x: `${(k[5] - 3) * (-parseFloat(l.dataset.p) / 10)}px`, duration: d, ease: 'power2.inOut' }));
  }
};

/* ---------- guia (mascote) ---------- */
const guide = {
  m: $('#guide-m'), b: $('#bubble'), t: $('#bubble-t'), mood: 'happy', timer: 0, lastKey: '',
  setMood(mood, back = 0) {
    if (mood !== this.mood) { this.mood = mood; this.m.innerHTML = mascotSVG(mood); }
    this.m.classList.remove('hop'); void this.m.offsetWidth; this.m.classList.add('hop');
    clearTimeout(this.timer); if (back) this.timer = setTimeout(() => this.setMood('happy'), back);
  },
  say(key, i) {
    const lines = FALAS[key] || []; const txt = typeof i === 'number' ? lines[i % lines.length] : pick(lines); if (!txt) return;
    this.say2(txt);
  },
  say2(txt) {
    if (this.t.textContent === txt) return;
    this.b.classList.add('swap');
    setTimeout(() => { this.t.textContent = txt; this.b.classList.remove('swap'); }, 160);
  }
};
guide.m.innerHTML = mascotSVG('happy');

/* ---------- cálculos ---------- */
const sizeObj = () => SIZES[S.size], mangaObj = () => MANGAS.find(m => m.id === S.manga);
const find = (list, id) => list.find(x => x.id === id);
function lines() {
  const sz = sizeObj(), mg = mangaObj(), out = [];
  out.push({ nome: `Pote ${sz.id} ${sz.ml} ml`, sub: `Manga ${mg.nome}`, v: sz.preco + mg.extra * sz.mult });
  const add = (map, list, kind) => Object.entries(map).forEach(([id, a]) => {
    const d = find(list, id), am = AMOUNTS.find(x => x.id === a);
    out.push({ nome: d.nome, sub: kind + ' · ' + am.nome.toLowerCase(), v: d.preco * sz.mult + (d.preco > 0 || kind === 'Cobertura' ? am.extra * sz.mult : 0), free: d.preco === 0 });
  });
  add(S.caldas, CALDAS, 'Calda'); add(S.temperos, TEMPEROS, 'Tempero'); add(S.coberturas, COBERTURAS, 'Cobertura');
  return out;
}
const total = () => Math.round(lines().reduce((a, l) => a + l.v, 0) * 10) / 10;

/* ---------- painéis ---------- */
function renderMangas() {
  $('#mcards').innerHTML = MANGAS.map(m => `<button class="mc" role="radio" aria-checked="${m.id === S.manga}" data-id="${m.id}"><span class="sw" style="background:linear-gradient(150deg,${m.skin.a},${m.skin.blush || m.skin.b} 60%,${m.skin.c})"></span><b>${m.nome}</b><small>${m.extra ? '+ ' + money(m.extra) : 'preço base'}</small></button>`).join('');
  $$('#mcards .mc').forEach(b => b.onclick = () => { S.manga = b.dataset.id; sfx.pop(); selectManga(); });
  renderFicha();
}
function renderFicha() {
  const m = mangaObj();
  $('#ficha').innerHTML = `<dt>Sabor</dt><dd>${m.sabor}</dd><dt>Textura</dt><dd>${m.textura}</dd><dt>Ponto</dt><dd>${m.ponto}</dd><dt>Dica</dt><dd>${m.dica}</dd>`;
}
function selectManga() {
  $$('#mcards .mc').forEach(b => b.setAttribute('aria-checked', b.dataset.id === S.manga));
  renderFicha(); stage.setMango(mangaObj()); updateTotal();
  guide.setMood('wow', 900); guide.say2(`${mangaObj().nome}: ${mangaObj().dica}`);
}
const LIDS = ['#E8452C', '#F29A2E', '#FFD23F', '#4E9A2E', '#2E9BD6', '#B054E8', '#FF6FA3', '#3A2A1F'];
const PHRASES = ['sem dó, com limão', 'mais pimenta, por favor', 'doce e picante', 'pra dividir (ou não)', 'fresquinha do dia'];
function renderPot() {
  $('#sizes').innerHTML = Object.values(SIZES).map(s => `<button class="sz" role="radio" aria-checked="${s.id === S.size}" data-id="${s.id}"><b>${s.id}</b><small>${s.ml} ml</small><em>${money(s.preco)}</em></button>`).join('');
  $$('#sizes .sz').forEach(b => b.onclick = () => { S.size = b.dataset.id; sfx.pop(); $$('#sizes .sz').forEach(x => x.setAttribute('aria-checked', x === b)); stage.setSize(S.size); updateTotal(); guide.setMood('wow', 800); guide.say2(`Pote ${sizeObj().nome.toLowerCase()}, ${sizeObj().ml} ml. Boa escolha!`); });
  $('#lids').innerHTML = LIDS.map(c => `<button class="ld" role="radio" aria-label="Tampa ${c}" aria-checked="${c === S.lid}" data-c="${c}" style="background:${c}"></button>`).join('');
  $$('#lids .ld').forEach(b => b.onclick = () => { S.lid = b.dataset.c; sfx.pop(); $$('#lids .ld').forEach(x => x.setAttribute('aria-checked', x === b)); stage.setLid(S.lid); });
  $('#phrases').innerHTML = PHRASES.map(p => `<button class="chip" type="button">${p}</button>`).join('');
  $$('#phrases .chip').forEach(b => b.onclick = () => { $('#in-phrase').value = b.textContent; S.phrase = b.textContent; stage.setLabel(S.name, S.phrase); sfx.pop(); });
  $('#in-name').oninput = e => { S.name = e.target.value; stage.setLabel(S.name, S.phrase); };
  $('#in-phrase').oninput = e => { S.phrase = e.target.value; stage.setLabel(S.name, S.phrase); };
  $('#in-client').oninput = e => { S.client = e.target.value; };
}
const KIND = { caldas: [CALDAS, 'c'], temperos: [TEMPEROS, 't'], coberturas: [COBERTURAS, 'k'] };
const KINDOF = { caldas: 'sauce', temperos: 'powder', coberturas: 'rain' };
const TABOF = { sauce: 'caldas', powder: 'temperos', rain: 'coberturas' };
const ACC = {}; // segundos de aplicação de cobertura (manual)
const ampOf = s => s >= 3.2 ? 3 : s >= 1.6 ? 2 : s >= 0.4 ? 1 : 0;
function art(d, kind) { return kind === 'rain' ? jarSVG(d) : bottleSVG(d, kind); }
function renderIng() {
  const [list] = KIND[S.tab], st = S[S.tab], sz = sizeObj(), kind = KINDOF[S.tab];
  $('#ing').innerHTML = list.map(d => {
    const amt = st[d.id] || 0, pr = d.preco ? '+' + money(d.preco * sz.mult).replace('R$ ', '') : 'incluso';
    return `<div class="bg ${amt ? 'on' : ''}" role="button" tabindex="0" data-id="${d.id}" aria-label="${d.nome}, ${pr}. Segure e arraste sobre o pote, ou aperte Enter para aplicar.">
      <button type="button" class="bx" aria-label="Tirar ${d.nome}" ${amt ? '' : 'hidden'}>×</button>
      <span class="art">${art(d, kind)}</span>
      <span class="dots" aria-hidden="true"><i class="${amt >= 1 ? 'on' : ''}"></i><i class="${amt >= 2 ? 'on' : ''}"></i><i class="${amt >= 3 ? 'on' : ''}"></i></span>
      <b>${d.nome}</b><small>${d.desc}</small><span class="pr">${pr}</span></div>`;
  }).join('');
  $$('#ing .bg').forEach(el => {
    const def = find(list, el.dataset.id);
    el.addEventListener('pointerdown', e => { if (e.target.closest('.bx')) return; holdStart(e, el, def, kind); });
    el.onkeydown = e => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); applyOne(S.tab, def, ((S[S.tab][def.id] || 0) % 3) + 1); } };
    $('.bx', el).onclick = e => { e.stopPropagation(); removeItem(S.tab, def.id); };
  });
  ['caldas', 'temperos', 'coberturas'].forEach(t => { $('#n-' + t).textContent = Object.keys(S[t]).length; });
}
function removeItem(tab, id) {
  delete S[tab][id]; delete ACC[id]; sfx.pop();
  if (tab === 'coberturas') applyBuild(); else stage.pot.layers?.clearLayer(id);
  renderIng(); updateTotal();
}
function cardOf(id) { return $(`#ing .bg[data-id="${id}"]`); }
/* bisnaga na mão: sai do painel, segue o dedo/mouse, segurar sobre o pote espreme */
const heldEl = $('#held'); let hold = null;
const hs = { x: 0, y: 0, tilt: 0, rot: 0 };
function showHeld(def, kind) { heldEl.innerHTML = `<div class="hb">${art(def, kind)}</div><b class="hud"></b>`; heldEl.hidden = false; heldEl.classList.remove('sq'); heldEl.dataset.kind = kind; }
function placeHeld() { heldEl.style.transform = `translate(${hs.x}px,${hs.y}px)`; const hb = $('.hb', heldEl); if (hb) hb.style.transform = `rotate(${hs.rot + hs.tilt}deg)`; }
function flipTo(rot, dur = 0.25) { gsap.killTweensOf(hs, 'rot'); if (reduced) { hs.rot = rot; placeHeld(); } else gsap.to(hs, { rot, duration: dur, ease: 'power2.out', onUpdate: placeHeld }); }
function holdStart(e, el, def, kind) {
  if (hold) return; const touch = e.pointerType === 'touch';
  hold = { def, kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: !touch, t0: performance.now(), poured: false, touch, el };
  stage.autoCancel = true; applyTok++; setTimeout(() => { stage.autoCancel = false; }, 120);
  if (!touch) e.preventDefault();
  if (hold.started) beginHeld();
  window.addEventListener('pointermove', holdMove); window.addEventListener('pointerup', holdEnd); window.addEventListener('pointercancel', holdEnd);
}
function beginHeld() {
  hold.started = true; hold.el.classList.add('lifted'); showHeld(hold.def, hold.kind);
  const r = $('.art', hold.el).getBoundingClientRect(); hs.x = r.left + r.width / 2; hs.y = r.top + 6; hs.rot = 0; hs.tilt = 0; placeHeld(); flipTo(180);
  gsap.ticker.add(holdTick);
}
function holdMove(e) {
  if (!hold) return; hold.x = e.clientX; hold.y = e.clientY;
  if (!hold.started) { const dx = Math.abs(e.clientX - hold.x0), dy = Math.abs(e.clientY - hold.y0); if (dy > 10 && dy >= dx && e.clientY < hold.y0) beginHeld(); else if (dx > 10 || dy > 14) cleanupHold(true); }
}
function holdTick(t, ms) {
  if (!hold || !hold.started) return; const dt = Math.min(ms / 1000, 0.05), off = hold.touch ? 48 : 0;
  const tx = hold.x, ty = hold.y - off; hs.x += (tx - hs.x) * Math.min(1, dt * 18); hs.y += (ty - hs.y) * Math.min(1, dt * 18); hs.tilt = Math.max(-14, Math.min(14, (tx - hs.x) * 0.4)); placeHeld();
  const tab = TABOF[hold.kind], def = hold.def;
  let r;
  if (hold.kind === 'rain') { r = stage.rainFrame(def, hs.x, hs.y, dt); if (r.over) { ACC[def.id] = (ACC[def.id] || 0) + dt; r.amt = ampOf(ACC[def.id]); } else r.amt = S[tab][def.id] || 0; }
  else r = stage.pourFrame(hold.kind, def, hs.x, hs.y, dt);
  heldEl.classList.toggle('sq', r.over); if (r.over) hold.poured = true;
  const cur = S[tab][def.id] || 0;
  if (r.amt > cur) { S[tab][def.id] = r.amt; sfx[hold.kind === 'sauce' ? 'pour' : hold.kind === 'powder' ? 'sprinkle' : 'crunch'](); updateTotal(); if (tab === 'coberturas') applyBuild(); updateCard(def.id, r.amt); }
  const hud = $('.hud', heldEl); hud.textContent = r.over ? (['', 'Pouco', 'Médio', 'Muito'][r.amt] || '') : ''; hud.classList.toggle('on', r.over && r.amt > 0);
  if (r.over && Math.random() < 0.02) guide.setMood(def.id === 'pimenta' || def.id === 'calabresa' ? 'cry' : 'lick', 1200);
}
function updateCard(id, amt) {
  const el = cardOf(id); if (!el) return; el.classList.toggle('on', amt > 0); $$('.dots i', el).forEach((d, i) => d.classList.toggle('on', amt > i)); $('.bx', el).hidden = !amt; $('#n-' + TABOF[KINDOF[S.tab]]);
  ['caldas', 'temperos', 'coberturas'].forEach(t => { $('#n-' + t).textContent = Object.keys(S[t]).length; });
}
function holdEnd() {
  if (!hold) return; const h = hold; stage.endPour();
  if (h.started && !h.poured && performance.now() - h.t0 < 300 && Math.abs(h.x - h.x0) < 8 && Math.abs(h.y - h.y0) < 8) { cleanupHold(true); applyOne(TABOF[h.kind], h.def, ((S[TABOF[h.kind]][h.def.id] || 0) % 3) + 1); return; }
  if (!h.started) { cleanupHold(true); if (performance.now() - h.t0 < 300) applyOne(TABOF[h.kind], h.def, ((S[TABOF[h.kind]][h.def.id] || 0) % 3) + 1); return; }
  cleanupHold(); updateTotal();
}
// devolve a bisnaga ao lugar com animação
function cleanupHold(instant) {
  if (!hold) return; const h = hold; hold = null; gsap.ticker.remove(holdTick);
  window.removeEventListener('pointermove', holdMove); window.removeEventListener('pointerup', holdEnd); window.removeEventListener('pointercancel', holdEnd);
  if (instant || !h.started || reduced) { h.el.classList.remove('lifted'); heldEl.hidden = true; return; }
  returnHeld(h.el);
}
function returnHeld(el) {
  const r = el && el.isConnected ? $('.art', el).getBoundingClientRect() : null;
  if (!r) { heldEl.hidden = true; return; }
  gsap.killTweensOf(hs); heldEl.classList.remove('sq'); $('.hud', heldEl).classList.remove('on');
  gsap.to(hs, { x: r.left + r.width / 2, y: r.top + 6, rot: 0, tilt: 0, duration: 0.45, ease: 'back.out(1.2)', onUpdate: placeHeld, onComplete: () => { heldEl.hidden = true; el.classList.remove('lifted'); } });
}
/* aplicação automática (Enter, combos, surpreenda-me) */
let applyTok = 0;
function flyHeldTo(x, y, dur) { return new Promise(res => { gsap.to(hs, { x, y, duration: reduced ? 0 : dur, ease: 'power2.inOut', onUpdate: placeHeld, onComplete: res }); }); }
async function autoOne(tab, def, amt, tok) {
  const kind = KINDOF[tab]; S[tab][def.id] = amt;
  if (tab === 'coberturas') applyBuild();
  updateTotal(); updateCard(def.id, amt);
  if (reduced) { if (kind !== 'rain') stage.instantPour?.(kind, def, amt); return; }
  const el = cardOf(def.id); if (el) el.classList.add('lifted');
  showHeld(def, kind); const r = el ? $('.art', el).getBoundingClientRect() : { left: innerWidth / 2, width: 0, top: innerHeight };
  gsap.killTweensOf(hs); hs.x = r.left + r.width / 2; hs.y = r.top + 6; hs.rot = 0; hs.tilt = 0; placeHeld();
  const first = stage.worldToScreen(stage.autoNozzle(0, 0));
  flipTo(180, 0.4); await flyHeldTo(first[0], first[1], 0.45); if (tok !== applyTok) { heldEl.hidden = true; el?.classList.remove('lifted'); return; }
  await stage.autoPour(kind, def, amt, n => {
    if (!n) return; heldEl.classList.add('sq'); const [x, y] = stage.worldToScreen(n); hs.x = x; hs.y = y; hs.tilt = Math.sin(performance.now() / 300) * 8; placeHeld();
  });
  heldEl.classList.remove('sq');
  if (el && el.isConnected) { await new Promise(res => { const rr = $('.art', el).getBoundingClientRect(); flipTo(0, 0.4); gsap.to(hs, { x: rr.left + rr.width / 2, y: rr.top + 6, tilt: 0, duration: 0.45, ease: 'power2.inOut', onUpdate: placeHeld, onComplete: res }); }); el.classList.remove('lifted'); }
  heldEl.hidden = true;
}
async function applyOne(tab, def, amt) {
  const tok = ++applyTok; stage.autoCancel = true; await new Promise(r => setTimeout(r, 40)); stage.autoCancel = false;
  if (tab !== 'coberturas') stage.pot.layers?.clearLayer(def.id);
  sfx[tab === 'caldas' ? 'pour' : tab === 'temperos' ? 'sprinkle' : 'crunch'](); guide.setMood('lick', 1500); guide.say('montar');
  await autoOne(tab, def, amt, tok); updateTotal();
}
async function runAllLayers() {
  const tok = ++applyTok; stage.autoCancel = true; await new Promise(r => setTimeout(r, 60)); stage.autoCancel = false;
  stage.pot.layers?.clearAll(); const snap = { caldas: { ...S.caldas }, temperos: { ...S.temperos }, coberturas: { ...S.coberturas } };
  S.coberturas = {}; applyBuild();
  for (const tab of ['caldas', 'temperos', 'coberturas']) { S[tab] = tab === 'coberturas' ? {} : S[tab]; }
  for (const tab of ['caldas', 'temperos', 'coberturas']) for (const [id, amt] of Object.entries(snap[tab])) {
    if (tok !== applyTok) return; await autoOne(tab, find(KIND[tab][0], id), amt, tok);
  }
  renderIng();
}
const CAP = { caldas: 4, temperos: 6, coberturas: 4 };
function capOk() { if (Object.keys(S[S.tab]).length >= CAP[S.tab]) { toast(`Só cabem ${CAP[S.tab]} desses no pote. Tire um para trocar.`); return false; } return true; }
function feedAdd(id) {
  if (S.tab === 'caldas') sfx.pour(); else if (S.tab === 'temperos') sfx.sprinkle(); else sfx.crunch();
  const hot = ['pimenta', 'calabresa', 'paprica', 'pretinha'].includes(id);
  guide.setMood(hot ? 'cry' : 'lick', 1800); guide.say('montar');
}
function afterBuild() { renderIng(); applyBuild(); updateTotal(); }
function afterCombo() { renderIng(); updateTotal(); runAllLayers(); }
function applyBuild() { stage.setBuild({ coberturas: Object.entries(S.coberturas).map(([id, a]) => ({ ...find(COBERTURAS, id), amt: a })) }); }
function renderCombos() {
  $('#combos').innerHTML = COMBOS.map(c => `<button class="cb" type="button" data-id="${c.id}">${c.nome}</button>`).join('');
  $$('#combos .cb').forEach(b => b.onclick = () => applyCombo(find(COMBOS, b.dataset.id), b));
}
function applyCombo(c, btn) {
  S.caldas = { ...c.caldas }; S.temperos = { ...c.temperos }; S.coberturas = { ...c.coberturas };
  $$('#combos .cb').forEach(x => x.classList.toggle('on', x === btn));
  afterCombo(); guide.setMood('wink', 1500); guide.say2(`${c.nome}: ${c.frase}.`);
}
function surprise() {
  const rnd = (list, n, max = 3) => { const o = {}; [...list].sort(() => Math.random() - 0.5).slice(0, n).forEach(d => { o[d.id] = 1 + ((Math.random() * max) | 0); }); return o; };
  S.caldas = rnd(CALDAS, 1 + ((Math.random() * 2) | 0)); S.temperos = rnd(TEMPEROS, 2 + ((Math.random() * 3) | 0)); S.coberturas = rnd(COBERTURAS, (Math.random() * 3) | 0);
  $$('#combos .cb').forEach(x => x.classList.remove('on')); afterCombo(); sfx.done(); guide.setMood('wow', 1500); guide.say2('Deixa comigo! Essa o Zé inventou agora.');
}
function clearBuild() { applyTok++; stage.autoCancel = true; setTimeout(() => stage.autoCancel = false, 80); S.caldas = {}; S.temperos = {}; S.coberturas = {}; stage.pot.layers?.clearAll(); $$('#combos .cb').forEach(x => x.classList.remove('on')); afterBuild(); }

function renderTicket() {
  const L = lines(), sz = sizeObj(), mg = mangaObj();
  $('#ticket').innerHTML = `<div class="tk-h">${sealSVG()}<div><b>${S.name ? 'Pote do(a) ' + esc(S.name) : 'Pote do Zé'}</b><small>${esc(S.phrase || 'fruta fresca, tempero na mão')}</small></div></div>
  <ul class="tk-l">${L.map(l => `<li><span>${l.nome}<small>${l.sub}</small></span><span>${l.free ? 'incluso' : money(l.v)}</span></li>`).join('')}</ul>
  <div class="tk-t"><span>Total</span><span>${money(total())}</span></div>`;
  $('#btn-wa').href = waLink();
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function orderText() {
  const L = lines(), who = S.client.trim();
  return `Oi, Zé! ${who ? 'Aqui é ' + who + '. ' : ''}Quero meu pote de manga:\n` + L.map(l => `- ${l.nome}${l.sub ? ' (' + l.sub + ')' : ''}`).join('\n') + `\nRótulo: ${S.name || 'Zé da Manga'}${S.phrase ? ' | ' + S.phrase : ''}\nTotal: ${money(total())}\n(pedido de um site conceito)`;
}
const waLink = () => `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(orderText())}`;

function updateTotal() { $('#total').textContent = money(total()); }

/* ---------- navegação ---------- */
const NAV = {
  manga:   { next: 'Descascar', back: 'intro' },
  peel:    { next: 'Cortar', back: 'manga', gate: () => S.peelDone },
  cut:     { next: 'Pegar o pote', back: null, gate: () => S.cutDone },
  pot:     { next: 'Montar', back: null, gate: () => S.stripsIn },
  build:   { next: 'Fechar o pote', back: 'pot' },
  summary: { next: 'Fazer pedido', back: 'build' }
};
const SAY = { manga: 'manga', peel: 'descascar', cut: 'cortar', pot: 'pote', build: 'montar', summary: 'resumo' };

function go(step, opts = {}) {
  const prev = S.step; S.step = step;
  document.body.dataset.step = step;
  $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === step));
  const idx = STEPS.indexOf(step);
  $$('#steps li').forEach(li => { const i = STEPS.indexOf(li.dataset.s); li.classList.toggle('on', i === idx); li.classList.toggle('done', i < idx); });
  sc.go(step, opts.instant);
  $('#stage').classList.toggle('peeling', step === 'peel'); $('#stage').classList.toggle('cutting', step === 'cut');
  hideTools(); $('.panes').scrollTop = 0;
  if (step === 'manga' && (prev === 'intro' || prev === 'peel')) { stage.setMango(mangaObj()); S.peelDone = false; $('#peel-bar').style.width = '0'; $('#peel-pct').textContent = '0%'; stage.resetPot?.(); }
  if (step === 'peel') { guide.say('descascar', 0); }
  stage.setStep(step);
  if (step === 'build') { renderIng(); if (S.preset) { applyCombo(S.preset); S.preset = null; } else { applyBuild(); } };
  if (step === 'summary') { renderTicket(); }
  if (step === 'cut') { S.cutDone = false; $('#cut-bar').style.width = '0'; $('#cut-n').textContent = '0'; }
  if (step === 'pot') { S.stripsIn = false; }
  if (step !== 'peel' && SAY[step]) guide.say(SAY[step], 0);
  guide.setMood(step === 'summary' ? 'wink' : 'happy');
  syncNav(); layoutSoon(); updateTotal();
}
function syncNav() {
  const n = NAV[S.step]; if (!n) return;
  $('#next-t').textContent = n.next;
  $('#btn-next').disabled = n.gate ? !n.gate() : false;
  $('#btn-back').style.visibility = n.back ? 'visible' : 'hidden';
}
$('#btn-next').onclick = () => {
  sfx.pop();
  if (S.step === 'summary') return doOrder();
  go(STEPS[STEPS.indexOf(S.step) + 1]);
};
$('#btn-back').onclick = () => { const b = NAV[S.step].back; if (b) { sfx.pop(); go(b); } };
$('#btn-start').onclick = () => { sfx.pop(); S.preset = null; go('manga'); };
$('#btn-ze').onclick = () => { sfx.pop(); S.preset = pick(COMBOS); S.manga = S.preset.manga; S.size = S.preset.size; renderMangas(); renderPot(); stage.setMango(mangaObj()); stage.setSize(S.size); go('manga'); guide.say2(`O Zé vai de ${S.preset.nome}. Primeiro, a manga!`); };
$$('#steps li').forEach(li => li.onclick = () => { const t = li.dataset.s; if (t === 'manga' && S.step === 'peel') go('manga'); if (t === 'pot' && S.step === 'build') go('pot'); if (t === 'build' && S.step === 'summary') go('build'); });

$('#btn-peel-fast').onclick = () => { stage.peelAuto(); sfx.peel(); };
$('#btn-cut-fast').onclick = () => { stage.cutAll(); };
$('#btn-surprise').onclick = surprise; $('#btn-clear').onclick = clearBuild;
$$('#tabs button').forEach(b => b.onclick = () => { S.tab = b.dataset.t; $$('#tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); renderIng(); });
$('#btn-again').onclick = () => { S.caldas = {}; S.temperos = {}; S.coberturas = {}; S.peelDone = false; S.cutDone = false; S.stripsIn = false; stage.resetPot?.(); go('manga'); };

/* ---------- pedido, imagem ---------- */
function doOrder() {
  const code = 'ZM-' + (1000 + ((Math.random() * 9000) | 0));
  $('#od-p').textContent = `${S.client.trim() ? S.client.trim() + ', seu' : 'Seu'} pote ${sizeObj().id} de manga ${mangaObj().nome.toLowerCase()} (${money(total())}) foi anotado com o código ${code}.`;
  sfx.done(); const d = $('#order'); d.showModal?.(); stage.celebrate?.();
  guide.setMood('wow', 2000); guide.say('pedido');
}
$('#od-close').onclick = () => $('#order').close();
async function makeCard() {
  await document.fonts.ready;
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#78C8F2'); g.addColorStop(0.55, '#FFE9AE'); g.addColorStop(1, '#FFB35A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFD34A'; x.beginPath(); x.arc(880, 210, 110, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 26; x.stroke();
  x.fillStyle = '#E9C58A'; x.fillRect(0, 980, W, 370); x.fillStyle = '#FFF1C9'; x.fillRect(0, 1010, W, 340);
  x.fillStyle = 'rgba(240,150,40,.4)'; for (let i = 0; i < 12; i += 2) x.fillRect(i * 90, 1010, 90, 340);
  const pot = stage.snapshot(1080); x.drawImage(pot, 0, 150, 1080, 1080);
  if (!sealImg) sealImg = await svgToImage(sealFile()); x.drawImage(sealImg, 40, 36, 230, 230);
  x.textAlign = 'center'; x.fillStyle = '#4A2511'; x.font = '84px "Lilita One"'; x.fillText(S.name ? `Pote do(a) ${S.name}` : 'Meu pote do Zé', W / 2, 1150);
  x.font = '800 36px Nunito'; x.fillText(`Manga ${mangaObj().nome} · Pote ${S.size} ${sizeObj().ml} ml`, W / 2, 1204);
  const items = [...Object.keys(S.caldas).map(i => find(CALDAS, i).nome), ...Object.keys(S.temperos).map(i => find(TEMPEROS, i).nome), ...Object.keys(S.coberturas).map(i => find(COBERTURAS, i).nome)].join(', ');
  x.font = '700 28px Nunito'; wrap(x, items || 'Só a manga, com carinho', W / 2, 1250, 940, 34, 2);
  x.font = '800 30px Nunito'; x.fillText(`${money(total())} · Site conceito Zé da Manga`, W / 2, 1316);
  return cv;
}
function wrap(ctx, t, cx, y, mw, lh, maxL) { const w = t.split(' '); let l = '', n = 0; for (const s of w) { const tt = l + s + ' '; if (ctx.measureText(tt).width > mw && l) { ctx.fillText(l.trim(), cx, y + n * lh); l = s + ' '; if (++n >= maxL) return; } else l = tt; } ctx.fillText(l.trim(), cx, y + n * lh); }
$('#btn-dl').onclick = async () => { const cv = await makeCard(); const a = document.createElement('a'); a.download = 'meu-pote-ze-da-manga.png'; a.href = cv.toDataURL('image/png'); a.click(); toast('Imagem baixada.'); };
$('#btn-share').onclick = async () => {
  const cv = await makeCard(); const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const f = new File([blob], 'meu-pote-ze-da-manga.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Meu pote do Zé da Manga', text: 'Olha o pote que eu montei!' }); return; } catch { return; } }
  const a = document.createElement('a'); a.download = f.name; a.href = URL.createObjectURL(blob); a.click(); toast('Seu navegador não compartilha arquivos. A imagem foi baixada.');
};

/* ---------- créditos, toast, som ---------- */
$('#btn-credits').onclick = $('#btn-credits2').onclick = () => $('#credits').showModal();
$('#cr-close').onclick = () => $('#credits').close();
['credits', 'order'].forEach(id => $('#' + id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); }));
let toastT = 0; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
$('#btn-sound').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); $('#sound-state').textContent = on ? 'ligado' : 'desligado'; sfx.enable(on); sfx.pop(); };

/* ---------- ferramentas (descascador e faca) ---------- */
const tools = { peel: $('#peeler'), cut: $('#knife') };
function hideTools() { Object.values(tools).forEach(t => t.classList.remove('show', 'press')); }
function bindTools() {
  const cv = $('#gl'), st = $('#stage');
  const tool = () => S.step === 'peel' && !S.peelDone ? tools.peel : S.step === 'cut' && !S.cutDone ? tools.cut : null;
  const place = (e, t) => { const r = st.getBoundingClientRect(), off = e.pointerType === 'touch' ? -52 : 0; t.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top + off}px)`; };
  cv.addEventListener('pointermove', e => { const t = tool(); if (!t) return; if (e.pointerType === 'touch' && !e.buttons && e.pressure === 0) return; t.classList.add('show'); place(e, t); });
  cv.addEventListener('pointerdown', e => { const t = tool(); if (!t) return; t.classList.add('show', 'press'); place(e, t); });
  const up = e => { Object.values(tools).forEach(t => { t.classList.remove('press'); if (e.pointerType === 'touch') t.classList.remove('show'); }); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => hideTools());
}

/* ---------- layout / resize ---------- */
let layoutT = 0;
function layoutSoon() { cancelAnimationFrame(layoutT); layoutT = requestAnimationFrame(layout); }
function layout() {
  if (!stage) return;
  const panel = $('#panel');
  const mob = mobileMQ.matches; stage.mobile = mob;
  const inset = !mob && S.step !== 'intro' ? panel.offsetWidth + 24 + 24 : 0;
  stage.setInset(inset); stage.resize();
}
window.addEventListener('resize', layoutSoon);
new ResizeObserver(() => layoutSoon()).observe($('#stage'));

/* ---------- inicialização ---------- */
async function boot() {
  let Stage;
  const cb = {
        peel: p => { const v = Math.round(p * 100); $('#peel-bar').style.width = v + '%'; $('#peel-pct').textContent = v + '%'; if (v > 5 && v < 95 && Math.random() < 0.08) { guide.setMood('wow', 700); guide.say('descascar', 1 + ((Math.random() * 2) | 0)); } },
        peelHit: () => sfx.peel(),
        peelDone: () => { S.peelDone = true; $('#peel-bar').style.width = '100%'; $('#peel-pct').textContent = '100%'; sfx.done(); guide.setMood('lick', 2000); guide.say('descascada'); syncNav(); hideTools(); },
        cut: (n, t) => { $('#cut-n').textContent = n; $('#cut-bar').style.width = (n / t * 100) + '%'; sfx.cut(); guide.setMood(n === t ? 'wink' : 'wow', 1000); if (n < t) guide.say('cortar', n === t - 1 ? 2 : 1); },
        cutDone: () => { S.cutDone = true; sfx.done(); guide.setMood('lick', 2000); guide.say('cortada'); syncNav(); hideTools(); },
        stripsIn: () => { S.stripsIn = true; sfx.fall(); syncNav(); guide.say('pote', 1); },
        lidClosed: () => { sfx.pop(); guide.setMood('wink', 1800); }
  };
  try {
    ({ Stage } = await import('./stage.js'));
    stage = new Stage($('#gl'), { reduced, cb });
    await stage.init(); $('#nogl').hidden = true;
  } catch (err) {
    console.warn('3D indisponível, usando fallback', err);
    ({ NullStage: Stage } = await import('./nullstage.js'));
    stage = new Stage($('#gl'), { cb }); $('#nogl').hidden = false;
  }
  window.__zm = { stage, S, go, applyCombo, COMBOS, surprise, sfx, set: o => { Object.assign(S, { caldas: {}, temperos: {}, coberturas: {} }, o); afterBuild(); } };
  stage.setMango(mangaObj()); stage.setSize(S.size); stage.setLabel(S.name, S.phrase);
  sealImg = await svgToImage(sealFile()); stage.pot?.setSeal?.(sealImg);
  renderMangas(); renderPot(); renderCombos(); bindTools();
  await document.fonts.ready; stage.setLabel(S.name, S.phrase);
  stage.demo?.();
  layout(); sc.go('intro', true); guide.say('intro', 0);
  document.body.classList.remove('loading');
  if (Q.get('fps')) fpsCounter();
  gsap.from('.hero > *', { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.5 });
  const step = Q.get('step'); if (step && STEPS.includes(step)) { /* atalho para testes */ go(step, { instant: true }); }
}
function fpsCounter() {
  const el = $('#fps'); el.hidden = false; let n = 0, t0 = performance.now(), worst = 0, last = t0;
  const f = t => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 > 500) { el.textContent = `${Math.round(n * 1000 / (t - t0))} fps | pior ${worst.toFixed(0)} ms\nrender ${stage.rendered || 0}/${stage.ticks || 0} pr ${stage.pr?.toFixed?.(2) || '-'}`; n = 0; worst = 0; t0 = t; } requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
boot();
