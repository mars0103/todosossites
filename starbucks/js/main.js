import { CONFIG } from './config.js';
import { MENU } from './menu.js';
import { Cup3D } from './cup3d.js';
import { SIZES, TEMPS, BASES, MILKS, SYRUPS, WALLS, TOPS, FOAMS, RECIPES, newB, compose, notesFor, order, brl, baseOf, refPrice } from './build.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = ['Copo', 'Base', 'Gelo e shots', 'Sabores', 'Cobertura', 'Pedido'];
const S = { step: 0, B: newB(), name: '', anim: true };
let cup, heroCup;

// ---------- helpers de UI ----------
const sw = (c, ring) => `<i class="sw-c" style="background:${c}${ring ? ';box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.14)' : ''}"></i>`;
function tile({ act, val, d, on, name, sub, price, color, dis, drop = true, extra = '' }) {
  return `<button type="button" class="tile rv ${on ? 'on' : ''}" data-act="${act}" data-val="${esc(val ?? '')}" ${d ? `data-d="${d}"` : ''} ${drop && !dis ? `data-drop="1"` : ''} ${dis ? 'disabled' : ''}>${color ? sw(color, true) : ''}<span class="tt"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${price ? `<em>${esc(price)}</em>` : ''}${extra}</button>`;
}
function stepper({ act, val, n, max, name, sub, price, color }) {
  return `<div class="tile step rv ${n ? 'on' : ''}" ${n < max ? 'data-drop="1"' : ''} data-act="${act}" data-val="${esc(val)}" data-d="1">${color ? sw(color, true) : ''}<span class="tt"><b>${esc(name)}</b><small>${esc(sub || '')}${price ? ' · ' + price : ''}</small></span><span class="stp"><button type="button" data-act="${act}" data-val="${esc(val)}" data-d="-1" aria-label="Menos" ${n ? '' : 'disabled'}>−</button><output>${n}</output><button type="button" data-act="${act}" data-val="${esc(val)}" data-d="1" aria-label="Mais" ${n >= max ? 'disabled' : ''}>+</button></span></div>`;
}
const toggle = ({ act, on, name, sub, dis }) => `<div class="tile tog rv ${on ? 'on' : ''} ${dis ? 'dis' : ''}"><span class="tt"><b>${name}</b><small>${sub || ''}</small></span><button type="button" class="swt" data-act="${act}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}><i></i></button></div>`;
const hint = t => `<p class="hint rv">${t}</p>`;

// ---------- passos ----------
function pane0() {
  const B = S.B;
  return `<div class="pane"><h2 class="pt rv">Qual é o copo?</h2><p class="ps rv">Monte do zero, ingrediente por ingrediente. Clique ou arraste cada item para dentro do copo.</p>
  <h3 class="sub rv">Como vai a bebida</h3>
  <div class="tiles c3 rv">${TEMPS.map(t => `<button type="button" class="big ${B.temp === t.id ? 'on' : ''}" data-act="temp" data-val="${t.id}"><span class="ico ico-${t.id}"></span><b>${t.nome}</b><small>${t.sub}</small></button>`).join('')}</div>
  <h3 class="sub rv">Tamanho</h3>
  <div class="tiles c3 rv">${SIZES.map(z => `<button type="button" class="big size ${B.size === z.k ? 'on' : ''}" data-act="size" data-val="${z.k}"><svg viewBox="0 0 40 56" width="${26 + SIZES.indexOf(z) * 6}" height="${38 + SIZES.indexOf(z) * 8}" aria-hidden="true"><path d="M5 6h30l-4 46H9z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 24h24l-2.6 28H10.6z" fill="currentColor" opacity=".22"/></svg><b>${z.nome}</b><small>${z.ml} ml</small></button>`).join('')}</div>
  <h3 class="sub rv">Ou comece por uma receita pronta</h3>
  <div class="chips rv">${RECIPES.map(r => `<button type="button" class="chip" data-act="recipe" data-val="${r.id}">${esc(r.nome)}</button>`).join('')}</div>
  ${hint('As receitas só pré-preenchem o copo. Você pode mudar tudo nos próximos passos.')}</div>`;
}
function pane1() {
  const B = S.B; const bases = BASES.filter(b => b.t.includes(B.temp));
  const showMilk = B.base && baseOf(B).milk;
  const bs = baseOf(B);
  const rp = B.base ? refPrice(B) : null;
  return `<div class="pane"><h2 class="pt rv">Escolha a base</h2><p class="ps rv">A base é o primeiro líquido a cair no copo.</p>
  <div class="tiles c2">${bases.map(b => tile({ act: 'base', val: b.id, on: B.base === b.id, name: b.nome, sub: b.sub, color: b.col })).join('')}</div>
  ${(bs && (bs.id.startsWith('cha-') || bs.ref || bs.id === 'chai') && B.temp !== 'batido' && !B.milk) ? `<h3 class="sub rv">Extra</h3>${toggle({ act: 'limonada', on: B.limonada, name: 'Com limonada', sub: 'camada de limonada no fundo' })}` : ''}
  ${showMilk ? `<h3 class="sub rv">Leite</h3><div class="tiles c1">${(bs.needMilk ? [] : [{ n: '', p: 0, c: '#fff' }]).concat(MILKS).map(m => tile({ act: 'milk', val: m.n, on: (B.milk || '') === m.n, name: m.n ? m.n.replace('Leite Vegetal de ', 'Vegetal de ').replace('Leite ', 'Leite ') : 'Sem leite', price: m.n ? (m.p ? '+ ' + brl(m.p) : 'sem custo') : '', color: m.n ? m.c : '#fff' })).join('')}</div>` : ''}
  ${bs && bs.ref ? `<h3 class="sub rv">Cremoso</h3>${toggle({ act: 'coco', on: B.milk === 'Leite Vegetal de Coco com Castanha', name: 'Com leite de coco', sub: 'estilo Pink Drink, + R$ 5,50' })}` : ''}
  ${rp ? hint('Preço de referência no cardápio: ' + esc(rp.d.name) + ' ' + brl(rp.s.price) + '.') : ''}</div>`;
}
function pane2() {
  const B = S.B; const hot = B.temp === 'quente', frap = B.temp === 'batido';
  const ice = (!hot && !frap) ? toggle({ act: 'ice', on: B.ice, name: 'Com gelo', sub: 'cubos caem dentro do copo' }) : `<p class="empty rv">${hot ? 'Bebida quente não leva gelo.' : 'No Frappuccino o gelo já vai batido.'}</p>`;
  const sh = B.base === 'espresso' || true;
  return `<div class="pane"><h2 class="pt rv">Gelo e shots</h2><p class="ps rv">Shots de espresso viram uma camada de café no copo.</p>
  <h3 class="sub rv">Gelo</h3>${ice}
  <h3 class="sub rv">Shots de espresso</h3>
  ${stepper({ act: 'shots', val: 'n', n: B.shots, max: 4, name: 'Doses de espresso', sub: B.shots > 1 ? (B.shots - 1) + ' extra' : (B.shots ? '1 incluso na receita' : 'nenhum'), price: B.shots > 1 ? '+ ' + brl(4.9 * (B.shots - 1)) : '+ R$ 4,90 por extra', color: '#2E170C' })}
  ${hint('A primeira dose já vem na receita. Cada Dose Extra de Café custa R$ 4,90 no cardápio.')}</div>`;
}
function pane3() {
  const B = S.B;
  return `<div class="pane"><h2 class="pt rv">Sabores e bombas</h2><p class="ps rv">Cada bomba (pump) engrossa a camada de sabor no copo. Cada sabor extra custa R$ 4,90 no cardápio.</p>
  <h3 class="sub rv">Xaropes e essências</h3>
  ${SYRUPS.map(s => stepper({ act: 'syr', val: s.id, n: B.syr[s.id] || 0, max: 4, name: s.n, sub: (B.syr[s.id] || 0) ? `${B.syr[s.id]} ${B.syr[s.id] > 1 ? 'bombas' : 'bomba'}` : 'bombas', price: brl(s.p), color: s.c })).join('')}
  ${B.temp !== 'quente' ? `<h3 class="sub rv">Calda escorrendo no copo</h3><div class="tiles c1">${[{ id: '', n: 'Sem calda no copo', c: '#fff' }, ...WALLS].map(w => tile({ act: 'wall', val: w.id, on: (B.wall || '') === w.id, name: w.id ? w.n.replace('Cobertura', 'Calda') : w.n, price: w.p ? brl(w.p) : '', color: w.c })).join('')}</div>` : ''}
  </div>`;
}
function pane4() {
  const B = S.B; const frap = B.temp === 'batido';
  return `<div class="pane"><h2 class="pt rv">Cobertura</h2><p class="ps rv">O chantilly cai, as caldas escorrem e os toppings chovem.</p>
  <h3 class="sub rv">Chantilly</h3>
  ${toggle({ act: 'cream', on: B.cream > 0, name: 'Chantilly', sub: frap ? 'incluso no Frappuccino' : 'pedido no balcão, preço na loja' })}
  ${toggle({ act: 'cream2', on: B.cream > 1, name: 'Chantilly extra', sub: 'preço na loja', dis: !B.cream })}
  <h3 class="sub rv">Cold foam (espuma grossa)</h3><div class="tiles c2">${[{ id: '', n: 'Sem cold foam', col: '#fff' }, ...FOAMS].map(f => tile({ act: 'foam', val: f.id, on: (B.foam || '') === f.id, name: f.id ? 'Foam de ' + f.n.toLowerCase() : f.n, price: f.id ? 'preço na loja' : '', color: f.col })).join('')}</div>
  <h3 class="sub rv">Caldas por cima</h3>
  ${WALLS.map(w => stepper({ act: 'drz', val: w.id, n: B.drz[w.id] || 0, max: 2, name: w.n, sub: 'por cima', price: brl(w.p), color: w.c })).join('')}
  <h3 class="sub rv">Toppings</h3>
  ${TOPS.map(t => stepper({ act: 'top', val: t.id, n: B.tops[t.id] || 0, max: 2, name: t.n, sub: 'topping', price: t.p ? brl(t.p) : 'preço na loja', color: t.id === 'chip' ? '#2E170C' : (t.id.startsWith('bisc') ? '#8a5e36' : '#4a2a17') })).join('')}
  <h3 class="sub rv">Bar de condimentos</h3>
  ${toggle({ act: 'canela', on: B.canela, name: 'Canela em pó', sub: 'cortesia do balcão' })}
  ${toggle({ act: 'cacau', on: B.cacau, name: 'Cacau em pó', sub: 'cortesia do balcão' })}</div>`;
}
function pane5() {
  return `<div class="pane"><h2 class="pt rv">Pronto. Confira a comanda.</h2><p class="ps rv">O nome vai escrito à mão no copo. Mude aqui ou no campo sob o copo.</p>
  <div class="receipt-wrap rv" id="receipt-wrap">${receiptHTML()}</div>
  <div class="actions rv">
    <button type="button" class="btn btn-wa" data-act="wa"><span>Pedir no WhatsApp</span></button>
    <button type="button" class="btn btn-ifood" data-act="ifood"><span>Pedir no iFood</span></button>
    <a class="btn btn-ghost-d" href="${CONFIG.siteOficialPedido}" target="_blank" rel="noopener"><span>Site oficial</span></a>
    <button type="button" class="btn btn-ghost-d" data-act="copy"><span>Copiar pedido</span></button>
  </div>
  <p class="fine rv">Site conceito. O pedido sai como mensagem de texto e não gera cobrança. Preços de referência do cardápio oficial.</p></div>`;
}
const PANES = [pane0, pane1, pane2, pane3, pane4, pane5];

function renderPane() {
  const el = $('#panes'); const top = el.scrollTop;
  el.innerHTML = PANES[S.step](); el.dataset.step = S.step;
  if (S.anim && !reduce && window.gsap) { gsap.fromTo($$('#panes .rv'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .025, ease: 'power3.out', clearProps: 'transform,opacity' }); }
  else $$('#panes .rv').forEach(e => e.style.opacity = 1);
  el.scrollTop = S.anim ? 0 : top; S.anim = false;
}
function renderSteps() {
  $('#steps').innerHTML = STEPS.map((n, i) => `<li><button type="button" class="${i === S.step ? 'on' : ''} ${i < S.step ? 'done' : ''}" data-step="${i}" ${(!S.B.base && i > 1) ? 'disabled' : ''}><i>${i + 1}</i><span>${n}</span></button></li>`).join('');
  $('#btn-back').style.visibility = S.step === 0 ? 'hidden' : 'visible';
  $('#btn-next').style.display = S.step === 5 ? 'none' : '';
  $('#btn-next').disabled = S.step === 1 && !S.B.base;
}
function apply() {
  const B = S.B; const o = order(B);
  cup.setSpec(compose(B, S.name, notesFor(B)));
  $('#bar-total').textContent = o ? brl(o.total) : 'R$ 0,00';
  $('#bar-lbl').textContent = !o ? 'Escolha a base' : (o.consult ? 'Referência + consulta' : 'Referência do cardápio');
  const bs = baseOf(B), tn = TEMPS.find(t => t.id === B.temp).nome, sz = SIZES.find(s => s.k === B.size);
  $('#stage-tag').innerHTML = `<b>${bs ? esc(bs.nome) + (B.milk ? ' com leite' : '') : 'Seu copo'}</b><span>${tn} · ${sz.nome} ${sz.ml} ml</span>`;
  $('#btn-lid').setAttribute('aria-pressed', String(B.lid)); $('#btn-lid span').textContent = B.lid ? 'Tirar tampa' : 'Pôr tampa';
  renderSteps();
  if (S.step === 5) { const w = $('#receipt-wrap'); if (w) w.innerHTML = receiptHTML(); }
}
function goStep(n) {
  if (!S.B.base && n > 1) n = 1;
  S.step = Math.max(0, Math.min(5, n)); S.B.lid = S.step === 5; S.anim = true;
  renderPane(); apply();
}

// ---------- ações ----------
function runAct(act, val, d) {
  const B = S.B; const bs = () => baseOf(B);
  switch (act) {
    case 'temp': B.temp = val; if (B.base && !bs().t.includes(val)) { B.base = null; B.milk = null; } B.ice = val === 'gelado'; if (!B.creamTouched) B.cream = 0; B.lid = false; cup.kick(.6); break;
    case 'size': B.size = val; cup.kick(.5); break;
    case 'recipe': { const r = RECIPES.find(x => x.id === val); const keep = { size: B.size }; S.B = { ...newB(), ...JSON.parse(JSON.stringify(r.b)), ...keep, creamTouched: true }; S.B.ice = S.B.temp === 'gelado'; S.B.syr = { ...(r.b.syr || {}) }; break; }
    case 'base': { B.base = val; const b = bs(); if (!b.milk) B.milk = null; else if (b.needMilk && !B.milk) B.milk = 'Leite Integral'; B.shots = val === 'espresso' ? 1 : 0; if (B.temp === 'batido' && !B.creamTouched) B.cream = 1; B.limonada = false; if (b.ref && B.milk && B.milk !== 'Leite Vegetal de Coco com Castanha') B.milk = null; break; }
    case 'milk': B.milk = val || null; cup.kick(.5); break;
    case 'coco': B.milk = B.milk ? null : 'Leite Vegetal de Coco com Castanha'; break;
    case 'limonada': B.limonada = !B.limonada; break;
    case 'ice': B.ice = !B.ice; break;
    case 'shots': B.shots = Math.max(0, Math.min(4, B.shots + (d || 0))); break;
    case 'syr': { const n = Math.max(0, Math.min(4, (B.syr[val] || 0) + d)); if (n) B.syr[val] = n; else delete B.syr[val]; break; }
    case 'wall': B.wall = val || null; break;
    case 'cream': B.cream = B.cream ? 0 : 1; B.creamTouched = true; break;
    case 'cream2': if (B.cream) B.cream = B.cream > 1 ? 1 : 2; break;
    case 'foam': B.foam = val || null; break;
    case 'drz': { const n = Math.max(0, Math.min(2, (B.drz[val] || 0) + d)); if (n) B.drz[val] = n; else delete B.drz[val]; break; }
    case 'top': { const n = Math.max(0, Math.min(2, (B.tops[val] || 0) + d)); if (n) B.tops[val] = n; else delete B.tops[val]; break; }
    case 'canela': B.canela = !B.canela; break;
    case 'cacau': B.cacau = !B.cacau; break;
    default: return;
  }
  renderPane(); apply();
}
let suppress = false;
$('#panes').addEventListener('click', e => {
  if (suppress) return;
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const act = t.dataset.act;
  if (act === 'wa') return sendWA(); if (act === 'ifood') return sendIfood(); if (act === 'copy') return copyOrder(t);
  if (t.matches('.step') && e.target.closest('.stp')) return;
  runAct(act, t.dataset.val, +(t.dataset.d || 0));
});
$('#steps').addEventListener('click', e => { const b = e.target.closest('button[data-step]'); if (b && !b.disabled) goStep(+b.dataset.step); });
$('#btn-next').addEventListener('click', () => goStep(S.step + 1));
$('#btn-back').addEventListener('click', () => goStep(S.step - 1));
$('#name').addEventListener('input', e => { S.name = e.target.value.replace(/[^\p{L}\p{N} '.\-]/gu, '').slice(0, 14); apply(); });
$('#btn-lid').addEventListener('click', () => { S.B.lid = !S.B.lid; apply(); });
$('#btn-png').addEventListener('click', async () => { const blob = await cup.toBlob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'meu-copo-starbucks.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });

// ---------- arrastar ingrediente para o copo ----------
const stage = $('#stage'); let drag = null, ghost = null;
$('#panes').addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') return; const t = e.target.closest('[data-drop]'); if (!t || e.target.closest('.stp')) return;
  drag = { t, x: e.clientX, y: e.clientY, on: false };
});
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
    drag.on = true; ghost = document.createElement('div'); ghost.className = 'ghost'; ghost.innerHTML = drag.t.querySelector('.tt b')?.outerHTML || ''; const c = drag.t.querySelector('.sw-c'); if (c) ghost.prepend(c.cloneNode()); document.body.appendChild(ghost); document.body.classList.add('dragging');
  }
  if (drag.on) { ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; stage.classList.toggle('over', overStage(e)); }
});
addEventListener('pointerup', e => {
  if (!drag) return;
  if (drag.on) { const t = drag.t; const ok = overStage(e); suppress = true; setTimeout(() => suppress = false, 60); if (ok) { cup.kick(.8); runAct(t.dataset.act, t.dataset.val, +(t.dataset.d || 0)); } }
  ghost?.remove(); ghost = null; drag = null; document.body.classList.remove('dragging'); stage.classList.remove('over');
});
function overStage(e) { const r = stage.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }

// ---------- comanda / pedido ----------
let orderNo = (Math.floor(Date.now() / 1000) % 9000) + 1000;
function receiptHTML() {
  const o = order(S.B); const dt = new Date(); const pad = n => String(n).padStart(2, '0');
  if (!o) return '<p class="empty">Escolha uma base para ver a comanda.</p>';
  return `<article class="receipt" aria-label="Comanda">
    <header><img src="img/siren.png" alt="" width="38" height="38"><div><span class="wm" role="img" aria-label="Starbucks"></span><small>Comanda do conceito</small></div><span class="no">#${orderNo}</span></header>
    <div class="who"><small>NOME NO COPO</small><b class="hand">${esc(S.name || 'Seu nome')}</b></div>
    <div class="meta"><span>${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}</span><span>${pad(dt.getHours())}:${pad(dt.getMinutes())}</span><span>${S.B.temp === 'quente' ? 'QUENTE' : S.B.temp === 'batido' ? 'BATIDO' : 'GELADO'}</span></div>
    <ul>${o.lines.map(l => `<li class="${l.sub ? 'rs' : ''}"><span class="lt">${esc(l.t)}${l.d ? `<em>${esc(l.d)}</em>` : ''}</span><i></i><span class="lp">${typeof l.p === 'number' ? brl(l.p) : (l.p === 'consultar' ? 'consultar' : '')}</span></li>`).join('')}</ul>
    <div class="tot"><span>TOTAL PELO CARDÁPIO</span><b>${brl(o.total)}</b></div>
    ${o.consult ? '<p class="cons">Há itens com preço a consultar na loja.</p>' : ''}
    <div class="bars" aria-hidden="true"></div>
    <footer><small>Preço base de referência: ${esc(o.ref || 'a consultar')}. Fonte: ${esc(CONFIG.precoFonte)}.</small></footer>
  </article>`;
}
function orderText() {
  const o = order(S.B); const L = ['Olá! Quero este pedido (conceito Starbucks):', ''];
  o.lines.forEach(l => L.push((l.sub ? '  + ' : '* ') + l.t + (l.d ? ' (' + l.d + ')' : '') + (typeof l.p === 'number' ? ' ' + brl(l.p) : (l.p === 'consultar' ? ' (preço na loja)' : ''))));
  L.push('', 'Nome no copo: ' + (S.name || '(sem nome)'), 'Total pelo cardápio: ' + brl(o.total) + (o.consult ? ' + itens a consultar' : ''));
  return L.join('\n');
}
function sendWA() { const n = (CONFIG.whatsappNumber || '').replace(/\D/g, ''); window.open(`https://wa.me/${n}?text=${encodeURIComponent(orderText())}`, '_blank', 'noopener'); }
function sendIfood() { window.open(CONFIG.ifoodUrl || CONFIG.ifoodBusca, '_blank', 'noopener'); }
async function copyOrder(btn) { try { await navigator.clipboard.writeText(orderText()); const sp = btn.querySelector('span'); const o = sp.textContent; sp.textContent = 'Copiado'; setTimeout(() => sp.textContent = o, 1400); } catch { prompt('Copie o pedido:', orderText()); } }

// ---------- stage ----------
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); cup.pointer.tx = ((e.clientX - r.left) / r.width - .5) * 2; cup.pointer.ty = ((e.clientY - r.top) / r.height - .5) * 2; });
stage.addEventListener('pointerleave', () => { cup.pointer.tx = 0; cup.pointer.ty = 0; });
$('#cup').addEventListener('pointerdown', () => cup.kick(.9));

// ---------- hero demo ----------
const DEMOS = ['cfrap', 'pink', 'macg', 'mocha', 'cb'];
const DNAMES = ['Ana', 'Lu', 'Pedro', 'Bia', 'Téo'];
let demoI = 0, demoT = 0, demoLid = false, demoB = null;
function setDemo(i) {
  const r = RECIPES.find(x => x.id === DEMOS[i % DEMOS.length]); const B = { ...newB(), ...JSON.parse(JSON.stringify(r.b)), size: i % 2 ? 'grande' : 'venti' };
  demoB = B; heroCup.setSpec(compose(B, DNAMES[i % DNAMES.length], notesFor(B))); demoLid = false; demoT = 0;
}
function tickDemo(dt) {
  demoT += dt;
  if (!demoLid && demoT > 8.4 && heroCup.liquidDone) { demoLid = true; demoB.lid = true; heroCup.setSpec(compose(demoB, DNAMES[demoI % DNAMES.length], notesFor(demoB))); }
  if (demoT > 12.5) { demoI++; setDemo(demoI); }
}

// ---------- marquee ----------
const minPrice = d => Math.min(...d.bases.map(b => b.sizes[0].price));
function buildMarquee() {
  const picks = ['Caramelo Frappuccino', 'Refresher de Pitaya com Limonada', 'Caramelo Macchiato', 'Cold Brew Baunilha', 'Matcha Latte Gelado', 'Brigadeiro Frappuccino', 'Café Mocha', 'Pink Drink', 'Doce de Leite Latte', 'Chai Latte Quente', 'Dragon Drink', 'Choco Chip Frappuccino'];
  const items = picks.map(n => MENU.find(d => d.name === n)).filter(Boolean);
  const html = items.map(d => `<span class="mq"><img src="${d.img}" alt="" loading="lazy" width="64" height="64"><b>${esc(d.name)}</b><em>${brl(minPrice(d))}</em></span>`).join('');
  $('#marq').innerHTML = html + html;
}

// ---------- loop e init ----------
let last = performance.now(); const vis = { hero: true, build: false };
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (vis.hero) { heroCup.frame(dt); tickDemo(dt); }
  if (vis.build) cup.frame(dt);
  requestAnimationFrame(loop);
}
async function init() {
  buildMarquee();
  cup = new Cup3D($('#cup'), { siren: 'img/siren.png', maxPR: 2 });
  heroCup = new Cup3D($('#cup-hero'), { siren: 'img/siren.png', maxPR: 2 });
  try { await document.fonts.load('40px "Caveat Brush"'); await document.fonts.load('700 40px sodoSansBase'); } catch { }
  renderSteps(); renderPane(); apply(); setDemo(0);
  const io = new IntersectionObserver(es => es.forEach(e => { vis[e.target.id === 'hero' ? 'hero' : 'build'] = e.isIntersecting; }), { threshold: 0.02 });
  io.observe($('#hero')); io.observe($('#montar'));
  new ResizeObserver(() => cup.resize()).observe($('#cup'));
  new ResizeObserver(() => heroCup.resize()).observe($('#cup-hero'));
  let lenis = null;
  if (window.Lenis && !reduce) { lenis = new Lenis({ duration: 1.1, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  $$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = document.getElementById(a.dataset.go); const off = -64; lenis ? lenis.scrollTo(t, { offset: off }) : window.scrollTo({ top: t.offsetTop + off, behavior: 'smooth' }); }));
  document.body.classList.remove('loading');
  const sp = $('#splash');
  if (window.gsap && !reduce) {
    const tl = gsap.timeline();
    tl.to(sp, { opacity: 0, duration: .5, delay: Math.max(0, 2.5 - performance.now() / 1000), onComplete: () => sp.remove() });
    tl.from('.hero .kicker', { y: 16, opacity: 0, duration: .6, ease: 'power3.out' }, '-=.2');
    tl.from('.hero .h-xl .ln > span', { yPercent: 110, duration: .9, stagger: .12, ease: 'expo.out' }, '-=.45');
    tl.from('.hero .lead, .hero .cta-row, .hero-facts li', { y: 20, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out' }, '-=.6');
    tl.from('.hero-cup', { y: 40, opacity: 0, duration: 1, ease: 'power3.out' }, '-=1.2');
  } else setTimeout(() => sp.remove(), Math.max(0, 3000 - performance.now()));
  requestAnimationFrame(loop);
  window.__sb = { S, cup, heroCup, goStep, apply, runAct, vis };
}
init();
