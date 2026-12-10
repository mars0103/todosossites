import { CONFIG, CATS, SIZES, CALDAS, TOPPINGS, STRAWS, FLAVORS, FALAS } from './config.js';
import { Stage, Cup, loadImages } from './scene.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;
const params = new URLSearchParams(location.search);
if (reduced) document.documentElement.classList.add('reduced');
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger; gsap.registerPlugin(ScrollTrigger);
const byId = (arr, id) => arr.find(x => x.id === id);
const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e; };

/* ---------- ícones ---------- */
function bottleSVG(cor, held) {
  const rot = held ? ' transform="rotate(180 30 60)"' : '';
  return `<svg viewBox="0 0 60 120" aria-hidden="true"><g${rot}><path d="M30 3 Q33 3 34 9 L38 32 H22 L26 9 Q27 3 30 3Z" fill="${cor}" stroke="#1D1D1B" stroke-width="3.4" stroke-linejoin="round"/><rect x="15" y="31" width="30" height="11" rx="4" fill="#fff" stroke="#1D1D1B" stroke-width="3.4"/><path d="M14 46 Q14 40 20 40 H40 Q46 40 46 46 V108 Q46 116 38 116 H22 Q14 116 14 108Z" fill="${cor}" stroke="#1D1D1B" stroke-width="3.4" stroke-linejoin="round"/><rect x="19" y="50" width="5" height="52" rx="2.5" fill="#fff" opacity=".55"/><ellipse cx="35" cy="84" rx="6" ry="8" fill="#1D1D1B" opacity=".9"/><ellipse cx="29" cy="100" rx="3" ry="4" fill="#F4A6C2"/></g></svg>`;
}
const I = {
  chantilly: '<path d="M7 22h18l-2 3H9z" fill="#E993A7"/><path d="M9 21c-3 0-4-4 0-5 0-4 5-5 7-2 3-2 6 0 5 3 3 1 3 4-1 4z" fill="#fff"/><path d="M12 11c0-4 3-6 4-8 1 2 4 4 4 8z" fill="#FFFBF3"/><path d="M11 13h10M10 17h12" stroke="#E8DCCB" stroke-width="1.4"/>',
  granulado: '<g fill="#4B2A18"><rect x="6" y="9" width="9" height="3" rx="1.5" transform="rotate(25 10 10)"/><rect x="16" y="6" width="9" height="3" rx="1.5" transform="rotate(-30 20 7)"/><rect x="8" y="19" width="9" height="3" rx="1.5" transform="rotate(-15 12 20)"/><rect x="18" y="17" width="9" height="3" rx="1.5" transform="rotate(40 22 18)"/></g>',
  coco: '<g fill="#fff"><path d="M5 12c4-5 9-3 8 1-2 2-6 3-8-1z"/><path d="M15 8c4-3 9-1 8 3-3 2-6 1-8-3z"/><path d="M8 22c4-5 9-3 8 1-2 2-6 3-8-1z"/><path d="M18 20c4-3 8-1 7 3-3 2-6 1-7-3z"/></g>',
  farelo: '<g fill="#2A1B14"><path d="M5 12l5-5 6 3-1 6-7 1z"/><path d="M17 17l5-3 5 5-4 5-6-2z"/><path d="M15 6l5-1 3 4-5 3z"/></g>',
  amanteigado: '<g fill="#D6A862"><path d="M5 13l6-5 6 2 1 6-7 3z"/><path d="M16 21l6-4 5 4-3 5-7-1z"/><path d="M18 6l6-1 3 5-6 2z"/></g>',
  pacoca: '<g fill="#C79A62"><circle cx="9" cy="10" r="2.6"/><circle cx="17" cy="8" r="2"/><circle cx="23" cy="13" r="2.8"/><circle cx="13" cy="18" r="2.2"/><circle cx="21" cy="22" r="2.4"/><circle cx="7" cy="23" r="1.8"/></g>',
  cornflakes: '<g fill="#E3A93E"><path d="M5 12c2-6 10-6 11-1 0 5-9 7-11 1z"/><path d="M15 21c2-5 10-5 11 0 0 4-9 6-11 0z"/><path d="M18 7c2-3 7-3 8 1-1 4-7 4-8-1z"/></g>',
  castanha: '<g fill="#D79A2B"><path d="M6 13l4-5 6 2 1 6-6 3z"/><path d="M17 22l4-4 6 2-1 6-7 0z"/><path d="M18 7l5-2 3 4-5 3z"/></g>',
  suspiro: '<path d="M8 25c-3 0-4-4 0-5 0-3 3-4 5-2 1-3 5-3 6 0 3 0 4 4 1 5z" fill="#fff" stroke="#E8DCCB" stroke-width="1"/><path d="M12 17c0-4 2-7 3-9 1 2 3 5 3 9z" fill="#FFFBF3"/><path d="M12 14h7M11 19h9" stroke="#E8DCCB" stroke-width="1.3"/>',
  bolinhas: '<circle cx="10" cy="11" r="5" fill="#3A2013"/><circle cx="21" cy="12" r="5" fill="#F5ECD9"/><circle cx="15" cy="21" r="5" fill="#3A2013"/><circle cx="25" cy="23" r="3.5" fill="#F5ECD9"/>',
  wafer: '<g transform="rotate(-35 16 16)"><rect x="3" y="11" width="26" height="9" rx="4.5" fill="#B07A3E"/><path d="M8 11l-3 9M14 11l-3 9M20 11l-3 9M26 11l-3 9" stroke="#6B3B1C" stroke-width="1.8"/></g>',
  cacaupo: '<g fill="#4A2A18"><circle cx="8" cy="10" r="1.3"/><circle cx="14" cy="7" r="1"/><circle cx="21" cy="10" r="1.4"/><circle cx="11" cy="16" r="1.2"/><circle cx="18" cy="15" r="1"/><circle cx="25" cy="18" r="1.3"/><circle cx="8" cy="23" r="1"/><circle cx="15" cy="22" r="1.5"/><circle cx="22" cy="25" r="1.1"/><circle cx="27" cy="9" r="1"/></g>',
  leitepo: '<g fill="#fff"><circle cx="8" cy="10" r="1.6"/><circle cx="14" cy="7" r="1.2"/><circle cx="21" cy="10" r="1.7"/><circle cx="11" cy="16" r="1.4"/><circle cx="18" cy="15" r="1.2"/><circle cx="25" cy="18" r="1.6"/><circle cx="8" cy="23" r="1.2"/><circle cx="15" cy="22" r="1.8"/><circle cx="22" cy="25" r="1.3"/><circle cx="27" cy="9" r="1.2"/></g>',
  cereja: '<path d="M15 12c1-5 5-8 10-8" fill="none" stroke="#4B5A2A" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="21" r="7" fill="#B0121F"/><circle cx="11" cy="18" r="2" fill="#fff" opacity=".6"/>'
};
const icon = id => `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">${I[id] || ''}</svg>`;
const cupIcon = k => `<svg viewBox="0 0 40 50" width="${28 * k}" height="${36 * k}" aria-hidden="true"><path d="M5 6h30l-4 38q-.5 4-4 4H13q-3.500 0-4-4z" fill="#fff" stroke="#1D1D1B" stroke-width="3.2" stroke-linejoin="round"/><path d="M7 28h26l-1.600 16q-.5 4-4 4H12.600q-3.500 0-4-4z" fill="#1D1D1B"/><circle cx="16" cy="36" r="2.600" fill="#F4A6C2"/><circle cx="25" cy="40" r="2" fill="#F4A6C2"/></svg>`;

/* ---------- estado ---------- */
const S = { step: 0, flavor: null, size: 1, calda: null, tops: {}, straw: 'nenhum', pending: null };
let stage, hero, cup, lenis, ready = false;

/* ---------- utilidades de UI ---------- */
const toastEl = $('#toast'); let toastT;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200); }
function say(key) {
  const arr = FALAS[key] || []; const t = arr[Math.floor(Math.random() * arr.length)]; if (!t) return;
  $('#bubble-t').textContent = t; const b = $('#bubble'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
function goTo(id) {
  const t = document.getElementById(id); if (!t) return;
  if (lenis) lenis.scrollTo(t, { offset: id === 'montar' ? -72 : -60, duration: 1.4 }); else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
$$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); }));
$$('.nav a, .brand').forEach(a => a.addEventListener('click', e => { const id = a.getAttribute('href').slice(1); if (id) { e.preventDefault(); goTo(id); } }));

/* ---------- sabores (vitrine) ---------- */
let fcat = 'todos';
function renderTabs(host, onSel, cur) {
  host.innerHTML = '';
  [{ id: 'todos', nome: 'Todos' }, ...CATS].forEach(c => {
    const b = el('button', { role: 'tab', type: 'button', 'aria-selected': c.id === cur ? 'true' : 'false' }, c.nome); b.addEventListener('click', () => onSel(c.id)); host.appendChild(b);
  });
}
function renderShowcase() {
  renderTabs($('#f-tabs'), id => { fcat = id; renderShowcase(); }, fcat);
  const g = $('#f-grid'); g.innerHTML = '';
  FLAVORS.filter(f => fcat === 'todos' || f.cat === fcat).forEach(f => {
    const c = el('article', { class: 'fcard' }, `<div class="ph"><img src="${f.foto}" alt="Milkshake ${f.nome}" loading="lazy" decoding="async" width="260" height="300"></div><div class="nm"><span>${f.nome}</span>${f.alc ? '<em class="badge18" style="font-style:normal">+18</em>' : ''}</div><p class="ds">${f.desc}</p><button class="btn btn-pink sm" type="button"><span>Montar este</span></button>`);
    $('button', c).addEventListener('click', () => pickFlavor(f.id, true)); g.appendChild(c);
  });
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}

/* ---------- painel: copo e sabor ---------- */
let pcat = 'queridinhos';
function renderSizes() {
  const h = $('#sizes'); h.innerHTML = '';
  SIZES.forEach((z, i) => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': S.size === z.mult ? 'true' : 'false' }, `${cupIcon(0.8 + i * 0.22)}<span>${z.id} ${z.nome}</span>`);
    b.addEventListener('click', () => { S.size = z.mult; cup.setSize(z.mult); renderSizes(); updateTicket(); });
    h.appendChild(b);
  });
}
function renderPanelFlavors() {
  renderTabs($('#p-tabs'), id => { pcat = id; renderPanelFlavors(); }, pcat);
  const h = $('#p-flavors'); h.innerHTML = '';
  FLAVORS.filter(f => pcat === 'todos' || f.cat === pcat).forEach(f => {
    const b = el('button', { type: 'button', class: 'pf', role: 'radio', 'aria-checked': S.flavor && S.flavor.id === f.id ? 'true' : 'false', 'aria-label': f.nome + (f.alc ? ', contém álcool, maiores de 18' : '') }, `${f.alc ? '<em class="badge18" style="font-style:normal">+18</em>' : ''}<img src="${f.foto}" alt="" loading="lazy" width="120" height="78"><span>${f.nome}</span>`);
    b.addEventListener('click', () => pickFlavor(f.id, false)); h.appendChild(b);
  });
}
const ageDlg = $('#age');
function pickFlavor(id, scroll) {
  const f = byId(FLAVORS, id); if (!f || !ready) return;
  const go = () => {
    S.flavor = f; pcat = f.cat; cup.setFlavor(f); renderPanelFlavors(); showDetail(); setStep(0); updateTicket(); say('copo');
    if (scroll) goTo('montar');
  };
  if (f.alc) { S.pending = go; ageDlg.showModal(); } else go();
}
$('#age-ok').addEventListener('click', () => { ageDlg.close(); S.pending?.(); S.pending = null; });
$('#age-no').addEventListener('click', () => { ageDlg.close(); S.pending = null; });
function showDetail() {
  const d = $('#detail'), f = S.flavor; if (!f) { d.hidden = true; return; }
  const rec = [f.calda ? 'calda de ' + byId(CALDAS, f.calda).nome.toLowerCase() : null, ...Object.entries(f.tops).map(([k, v]) => byId(TOPPINGS, k).nome.toLowerCase())].filter(Boolean);
  d.hidden = false;
  d.innerHTML = `<h4>${f.nome}${f.alc ? ' <span class="badge18">+18</span>' : ''}</h4><p>${f.desc}</p><div class="row"><button class="btn btn-pink sm" id="btn-recipe" type="button"><span>Montar como no cardápio</span></button></div><p class="hint-s">${rec.length ? 'Receita na foto: ' + rec.join(', ') + '.' : 'Na foto, este sabor vem só com o creme.'} Leitura da imagem do cardápio oficial.</p>`;
  $('#btn-recipe').addEventListener('click', () => applyRecipe(f));
}
function applyRecipe(f) {
  cup.clearSyrup(); TOPPINGS.forEach(t => { if (S.tops[t.id]) { S.tops[t.id] = 0; cup.setTopping(t.id, 0, true); } });
  S.tops = {};
  if (f.calda) { const c = byId(CALDAS, f.calda); cup.pourAuto(c, reduced ? 0.01 : 2.4, reduced); }
  Object.entries(f.tops).forEach(([k, v], i) => setTimeout(() => { S.tops[k] = v; cup.setTopping(k, v, reduced); renderTops(); updateTicket(); }, (f.calda ? 2500 : 200) + i * 500));
  updateTicket(); toast('Receita do cardápio aplicada. Pode mexer à vontade.');
}

/* ---------- calda ---------- */
function renderCaldas() {
  const h = $('#caldas'); h.innerHTML = '';
  CALDAS.forEach(c => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': S.calda === c.id ? 'true' : 'false', 'aria-label': 'Bisnaga de ' + c.nome }, `${bottleSVG(c.cor)}<span>${c.nome}</span>`);
    b.addEventListener('click', () => armCalda(c.id)); h.appendChild(b);
  });
}
const stageEl = $('#b-stage'), held = $('#held'), hb = $('#hb'), stream = $('#stream'), hint = $('#hint');
const OFF = 74; let down = false, ptr = { x: 0, y: 0, t: 0 }, tilt = 16;
function armCalda(id) {
  S.calda = id; const c = byId(CALDAS, id); renderCaldas();
  hb.innerHTML = bottleSVG(c.cor, true); stream.style.background = `linear-gradient(90deg,${c.cor},${c.cor} 40%,#ffffff55 55%,${c.cor} 70%)`;
  stageEl.classList.add('armed'); stageEl.classList.add('squeeze');
  hint.hidden = false; hint.textContent = touch ? 'Segure e arraste o dedo sobre o copo' : 'Segure o botão e arraste sobre o copo';
  const r = stageEl.getBoundingClientRect(); ptr.x = r.left + r.width * 0.5; ptr.y = r.top + r.height * 0.3; placeHeld(true);
}
function placeHeld(show) {
  if (show) { held.hidden = false; }
  held.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`; hb.style.transform = `rotate(${tilt}deg)`;
}
function disarm() { S.calda = null; stageEl.classList.remove('armed', 'squeeze'); held.hidden = true; hint.hidden = true; down = false; stream.style.opacity = 0; renderCaldas(); }
stageEl.addEventListener('pointermove', e => {
  if (S.step !== 1 || !S.calda) return;
  const now = performance.now(), dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, dt = Math.max(1, now - ptr.t); ptr.t = now;
  const sp = Math.hypot(dx, dy) / dt * 1000; ptr.x = e.clientX; ptr.y = e.clientY; tilt = 16 + Math.max(-14, Math.min(14, dx * 0.6)); placeHeld(true);
  if (down) squeeze(sp);
});
stageEl.addEventListener('pointerdown', e => {
  if (S.step !== 1 || !S.calda || e.target.closest('button')) return;
  down = true; stageEl.setPointerCapture(e.pointerId); ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); held.classList.add('sq'); placeHeld(true); squeeze(0); e.preventDefault();
});
const endDown = () => { if (!down) return; down = false; held.classList.remove('sq'); stream.style.opacity = 0; cup.endStroke(); updateCaldaStat(); updateTicket(); };
stageEl.addEventListener('pointerup', endDown); stageEl.addEventListener('pointercancel', endDown);
stageEl.addEventListener('pointerleave', e => { if (!down && e.pointerType !== 'touch') held.hidden = true; });
stageEl.addEventListener('pointerenter', () => { if (S.step === 1 && S.calda) held.hidden = false; });
let squeezeSay = 0;
function squeeze(speed) {
  const c = byId(CALDAS, S.calda), hit = stage.pick(cup, ptr.x, ptr.y);
  if (!hit) { cup.endStroke(); stream.style.opacity = 0; return; }
  cup.strokeAt(hit.uv, c, speed);
  const w = Math.max(3.5, 7 - speed * 0.004); stream.style.width = w + 'px'; stream.style.left = -w / 2 + 'px'; stream.style.height = OFF + 'px'; stream.style.top = -OFF + 'px'; stream.style.opacity = 1;
  if (performance.now() - squeezeSay > 4000) { squeezeSay = performance.now(); say('calda'); }
}
function updateCaldaStat() {
  const l = [...cup.state.caldas].map(id => byId(CALDAS, id).nome.toLowerCase());
  $('#calda-stat').textContent = l.length ? 'Aplicada: ' + l.join(', ') + '.' : 'Nenhuma calda ainda.';
}
$('#btn-clear-calda').addEventListener('click', () => { cup.clearSyrup(); updateCaldaStat(); updateTicket(); });
$('#btn-drop').addEventListener('click', () => {
  const id = S.calda || (S.flavor && S.flavor.calda) || 'chocolate'; const c = byId(CALDAS, id); cup.pourAuto(c, reduced ? 0.01 : 2.2, reduced);
  setTimeout(() => { updateCaldaStat(); updateTicket(); }, reduced ? 50 : 2400);
});

/* ---------- coberturas ---------- */
function renderTops() {
  const h = $('#tops'); h.innerHTML = '';
  TOPPINGS.forEach(t => {
    const n = S.tops[t.id] || 0;
    const r = el('div', { class: 'top-r' + (n ? ' has' : '') }, `<div class="ic">${icon(t.id)}</div><div><b>${t.nome}</b><small>${t.desc}</small></div><div class="step"><button type="button" aria-label="Menos ${t.nome}" ${n ? '' : 'disabled'}>-</button><output aria-live="polite">${n}</output><button type="button" aria-label="Mais ${t.nome}" ${n >= t.max ? 'disabled' : ''}>+</button></div>`);
    const [m, p] = $$('button', r);
    m.addEventListener('click', () => setTop(t.id, n - 1)); p.addEventListener('click', () => setTop(t.id, n + 1)); h.appendChild(r);
  });
}
function setTop(id, n) {
  S.tops[id] = n; cup.setTopping(id, n, reduced); renderTops(); updateTicket();
  if (n && id === 'chantilly') say('cobertura');
}

/* ---------- canudo ---------- */
function renderStraws() {
  const h = $('#straws'); h.innerHTML = '';
  const bg = { rosa: '#EE8FAA', preto: '#1D1D1B', listrado: 'repeating-linear-gradient(135deg,#EE8FAA 0 7px,#fff 7px 14px)', malhado: 'radial-gradient(circle at 30% 25%,#1D1D1B 0 3px,transparent 4px),radial-gradient(circle at 65% 70%,#F4A6C2 0 3px,transparent 4px),#fff', nenhum: 'transparent' };
  STRAWS.forEach(s => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': S.straw === s.id ? 'true' : 'false' }, `<i style="background:${bg[s.id]}${s.id === 'nenhum' ? ';border-style:dashed' : ''}"></i><span>${s.nome}</span>`);
    b.addEventListener('click', () => { S.straw = s.id; cup.setStraw(s.id, reduced); renderStraws(); updateTicket(); }); h.appendChild(b);
  });
}

/* ---------- resumo ---------- */
function summary() {
  const f = S.flavor, z = SIZES.find(x => x.mult === S.size);
  const caldas = [...cup.state.caldas].map(id => byId(CALDAS, id).nome);
  const tops = TOPPINGS.filter(t => S.tops[t.id]).map(t => `${t.nome} (${['', 'pouco', 'médio', 'muito'][S.tops[t.id]]})`);
  const straw = byId(STRAWS, S.straw).nome;
  return { f, z, caldas, tops, straw };
}
function updateTicket() {
  const { f, z, caldas, tops, straw } = summary();
  $('#ticket').innerHTML = `<div><dt>Sabor</dt><dd>${f ? f.nome + (f.alc ? ' (+18)' : '') : 'Escolha um sabor'}</dd></div><div><dt>Tamanho</dt><dd>${z.id} ${z.nome}</dd></div><div><dt>Calda</dt><dd>${caldas.join(', ') || 'Sem calda'}</dd></div><div><dt>Coberturas</dt><dd>${tops.join(', ') || 'Sem coberturas'}</dd></div><div><dt>Canudo</dt><dd>${straw}</dd></div><div><dt>Valor</dt><dd>${CONFIG.precoTexto}</dd></div>`;
  const nm = $('#in-name').value.trim();
  const txt = orderText(nm);
  $('#btn-wa').href = 'https://wa.me/' + (CONFIG.whatsappNumber || '') + '?text=' + encodeURIComponent(txt);
}
function orderText(nm) {
  const { f, z, caldas, tops, straw } = summary();
  return [`Oi! Montei meu milkshake no site conceito da Milky Moo${nm ? ' (' + nm + ')' : ''}:`, `Sabor: ${f ? f.nome : '-'}${f && f.alc ? ' (alcoólico, +18)' : ''}`, `Tamanho: ${z.id} ${z.nome}`, `Calda: ${caldas.join(', ') || 'sem calda'}`, `Coberturas: ${tops.join(', ') || 'sem coberturas'}`, `Canudo: ${straw}`, `Valor: ${CONFIG.precoTexto}`].join('\n');
}
$('#in-name').addEventListener('input', updateTicket);
$('#btn-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(orderText($('#in-name').value.trim())); toast('Pedido copiado.'); } catch { toast('Não consegui copiar. Selecione o texto do resumo.'); } });
$('#btn-again').addEventListener('click', () => { resetAll(); goTo('montar'); });
$('#btn-dl').addEventListener('click', async () => {
  const r = $('#anchor-build').getBoundingClientRect(), cv = $('#gl'), k = cv.width / stage.W;
  const dx0 = cup.dx; cup.dx = 0; stage.place(cup); stage.renderer.render(stage.scene, stage.camera); cup.dx = dx0;
  const W = 1080, Hh = 1350, o = document.createElement('canvas'); o.width = W; o.height = Hh; const x = o.getContext('2d');
  x.fillStyle = '#F5B0C3'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#E993A7'; x.fillRect(0, Hh * 0.8, W, Hh * 0.2);
  const sh = r.height * 0.92 * k, sw = sh * (r.width / r.height) * 1.0; x.drawImage(cv, r.left * k, r.top * k, r.width * k, r.height * k, (W - 880) / 2, 130, 880, 880 * (r.height / r.width));
  x.fillStyle = '#1D1D1B'; x.font = '78px Bubblegum'; x.textAlign = 'center'; x.fillText((S.flavor ? S.flavor.nome : 'Meu milkshake').toUpperCase(), W / 2, Hh - 120);
  x.font = '600 24px "Lemon Milk", sans-serif'; x.fillText('MILKY MOO · SITE CONCEITO', W / 2, Hh - 60);
  const a = document.createElement('a'); a.download = 'meu-milkshake-moo.png'; a.href = o.toDataURL('image/png'); a.click();
});

/* ---------- etapas ---------- */
const MSG = ['copo', 'calda', 'cobertura', 'canudo', 'pedido'];
function setStep(n) {
  S.step = n; if (n !== 1) disarm();
  $$('.pane').forEach(p => p.classList.toggle('on', +p.dataset.pane === n));
  $$('#steps li').forEach(li => { const i = +li.dataset.s; li.classList.toggle('on', i === n); li.classList.toggle('done', i < n); });
  $('#btn-back').disabled = n === 0; const nx = $('#btn-next'); nx.hidden = n === 4;
  $('#next-t').textContent = n === 3 ? 'Ver o pedido' : 'Continuar'; nx.disabled = n === 0 && !S.flavor;
  if (n === 4) updateTicket(); if (n === 1) updateCaldaStat();
  $('.panes').scrollTop = 0; if (ready) say(MSG[n]);
}
$('#btn-next').addEventListener('click', () => { if (S.step === 0 && !S.flavor) return toast('Escolha um sabor primeiro.'); setStep(Math.min(4, S.step + 1)); });
$('#btn-back').addEventListener('click', () => setStep(Math.max(0, S.step - 1)));
$$('#steps li').forEach(li => li.addEventListener('click', () => { const i = +li.dataset.s; if (i > 0 && !S.flavor) return toast('Escolha um sabor primeiro.'); setStep(i); }));
$('#btn-spin').addEventListener('click', () => { cup.spinT = (cup.spinT || 0) + Math.PI / 2; stage.invalidate(); });
function resetAll() { cup.reset(); Object.assign(S, { flavor: null, calda: null, tops: {}, straw: 'nenhum' }); renderSizes(); renderPanelFlavors(); renderTops(); renderStraws(); renderCaldas(); showDetail(); setStep(0); updateTicket(); }

/* ---------- chantilly: saco de confeiteiro ---------- */
const bag = $('#bag');
function bagFollow(c) {
  const [x, y] = stage.worldToScreen(c.pipeTipWorld()); bag.style.opacity = 1; bag.style.transform = `translate3d(${x}px,${y}px,0) rotate(-8deg)`;
}

/* ---------- init ---------- */
function intro() {
  document.body.classList.remove('loading');
  if (reduced) return;
  gsap.from('.h-xl .ln>span', { yPercent: 115, duration: 1, ease: 'power4.out', stagger: 0.1, delay: 0.15 });
  gsap.from(['.hero .kicker', '.hero .lead', '.cta-row', '.hero-tags li'], { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.55 });
  gsap.from('.hero-cow', { xPercent: -80, duration: 1, ease: 'back.out(1.4)', delay: 0.7 });
  const cp = { s: 0 }; hero.fit = 0.001; gsap.to(hero, { fit: 1.18, duration: 1.2, ease: 'back.out(1.5)', delay: 0.3, onUpdate: () => stage.invalidate() });
}
function reveal() {
  $$('.rv').forEach((e, i) => ScrollTrigger.create({ trigger: e, start: 'top 90%', once: true, onEnter: () => gsap.to(e, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', delay: (i % 5) * 0.06 }) }));
  if (!reduced) { gsap.utils.toArray('.fcard').forEach(() => { }); }
}

async function boot() {
  renderShowcase(); reveal();
  if (!reduced && !touch && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 }); lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  await Promise.all([loadImages(), document.fonts ? document.fonts.ready : 0]);
  try { stage = new Stage($('#gl'), { pipe: bagFollow, pipeEnd: () => gsap.to(bag, { opacity: 0, duration: 0.4, delay: 0.15 }) }); }
  catch (e) { document.body.classList.remove('loading'); console.warn(e); return; }
  hero = new Cup(stage, { seed: 2, hero: true }); hero.fit = 1.18; stage.add(hero, $('#anchor-hero'));
  const lol = byId(FLAVORS, 'lolita'); hero.setFlavor(lol, true); hero.pourAuto(byId(CALDAS, 'morango'), 0, true);
  hero.setTopping('chantilly', 2, true); hero.setTopping('granulado', 1, true); hero.setTopping('cereja', 1, true); hero.setStraw('malhado', true);
  cup = new Cup(stage, { seed: 1 }); cup.fit = innerWidth < 820 ? 1.15 : 1.2; cup.dx = innerWidth < 820 ? 0 : 0.2; stage.add(cup, $('#anchor-build'));
  cup.prewarm(); [hero, cup].forEach(c => { c.group.visible = true; c.dome.visible = c.synTop.visible = c.dust.visible = true; }); stage.renderer.compile(stage.scene, stage.camera); stage.place(hero); stage.place(cup);
  cup.endPrewarm(); cup.dome.visible = cup.synTop.visible = cup.dust.visible = false;
  gsap.ticker.add((t, dt) => stage.tick(Math.min(dt, 100) / 1000));
  renderSizes(); renderPanelFlavors(); renderCaldas(); renderTops(); renderStraws(); setStep(0); updateTicket();
  ready = true; window.__mm = { domeXY: () => { const e = cup.top.matrixWorld.elements; return stage.worldToScreen(stage.camera.position.clone().set(e[12], e[13] + 0.2, e[14])); }, stage, hero, cup, S, pickFlavor, setStep, armCalda, applyRecipe, setTop, goTo, get lenis() { return lenis; } };
  stage.invalidate();
  setTimeout(intro, 700);
  if (params.get('fps') === '1') fpsCounter();
}
function fpsCounter() {
  const f = $('#fps'); f.hidden = false; let last = performance.now(), acc = [], rend = 0; stage.cb.rendered = () => rend++;
  const loop = t => { acc.push(t - last); last = t; if (acc.length >= 30) { const a = acc.reduce((x, y) => x + y) / acc.length; f.textContent = `${(1000 / a).toFixed(0)} fps  ${a.toFixed(1)} ms  render ${rend}  dpr ${stage.dpr.toFixed(2)}`; acc = []; rend = 0; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
boot();

