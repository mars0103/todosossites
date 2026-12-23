import * as THREE from 'three';
import { PLACES, byCode, distKm, durationMin, fmtDur, brl, basePrice, FARES, occupancy, flightMeta, hash } from './data.js';
import { createWorld, toVec } from './world.js';
import { buildPlane, makeEnv } from './plane.js';
import { createCabin } from './cabin.js';
import { createTicketScene } from './ticket.js';
import { createFlight } from './flight.js';

const $ = (s, r = document) => r.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const raf = () => new Promise(r => requestAnimationFrame(r));
const t00 = performance.now();

// ---------- renderer ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const fmtD = d => `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = new Date(); today.setHours(12, 0, 0, 0);

// ---------- estado ----------
import { campaignFor, HERO, END, CABIN, SKY, preload } from './campaign.js';
const S = { origin: null, dest: null, round: true, dep: addD(today, 24), ret: addD(today, 31), fare: 'basica', pax: 1, seats: [], name: '', cal: { y: addD(today, 24).getFullYear(), m: addD(today, 24).getMonth() }, step: 'splash', meta: null, occ: new Set(), seatPhase: 'map' };

// ---------- fábrica de estágios ----------
const stages = {}; let stage = null; let ready = {};
const bl = $('#bl'), br = $('#br'), tip = $('#tip'), toastEl = $('#toast'), fade = $('#fade'), labels = $('#labels');
let toastT = 0;
function toast(msg, ms = 2400) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); }
let mouse = { x: 0, y: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; tip.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 14}px)`; });
function showTip(txt) { if (!txt) { tip.classList.remove('on'); return; } tip.textContent = txt; tip.classList.add('on'); tip.style.transform = `translate(${mouse.x + 16}px,${mouse.y + 14}px)`; }

function setStep(name) {
  S.step = name;
  const order = ['rota', 'preco', 'assento', 'pagamento', 'bilhete', 'voo'];
  const idx = order.indexOf(name);
  document.querySelectorAll('#steps li').forEach(li => { const i = order.indexOf(li.dataset.s); li.classList.toggle('on', i === idx); li.classList.toggle('done', i < idx); });
}
function panels(blHtml, brHtml) { bl.innerHTML = blHtml || ''; br.innerHTML = brHtml || ''; }
async function transition(fn, ms = 480) { fade.classList.add('on'); await sleep(ms); await fn(); await raf(); await raf(); fade.classList.remove('on'); }
function useStage(name) {
  stage && (stage.enabled = false);
  stage = stages[name]; stage.enabled = true; stage.name = name;
  renderer.toneMapping = name === 'world' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = name === 'flight' ? 1.05 : name === 'cabin' ? 1.0 : 1.0;
  labels.style.display = name === 'world' ? 'block' : 'none';
  document.body.classList.toggle('cine', name === 'flight' || name === 'ticket');
  stage.resize && stage.resize(innerWidth, innerHeight);
  showTip(null);
}

// ---------- campanha ----------
const dcard = $('#dcard');
function showDest(on) {
  if (!on || !S.dest) { dcard.classList.remove('on'); return; }
  const c = campaignFor(S.dest);
  dcard.innerHTML = `<div class="ph" style="background-image:url(${c.img})"></div><div class="cc"><i style="background:${c.hex}"></i><small>o azul de ${S.dest.name.split(' (')[0]}</small></div><span class="tx">${S.dest.name}, ${S.dest.country || ''}</span>`;
  dcard.firstChild.style.position = 'relative'; dcard.classList.add('on');
}
const endbg = $('#endbg');
function showEnd(on) { endbg.classList.toggle('on', on); if (on) { const k = [...endbg.children]; const j = Math.floor(Math.random() * 2); k.forEach((e, i) => { e.style.backgroundImage = `url(${END[i]})`; e.classList.toggle('on', i === j); }); } }
const hero = $('#hero');
(function heroInit() { const k = [...hero.querySelectorAll('i')]; k.forEach((e, i) => e.style.backgroundImage = `url(${HERO[i]})`); k[0].classList.add('on'); let n = 0; window.__heroT = setInterval(() => { if (!document.body.contains(hero)) return; n = (n + 1) % 2; k.forEach((e, i) => e.classList.toggle('on', i === n)); }, 5000); preload(HERO.concat(END, [CABIN, SKY])); })();

// ---------- cálculo ----------
const kmOf = () => Math.round(distKm(S.origin, S.dest));
const fareOf = () => FARES.find(f => f.id === S.fare);
function fareTotal() {
  const f = fareOf(); const a = basePrice(S.origin, S.dest, iso(S.dep)) * f.mult;
  const b = S.round ? basePrice(S.dest, S.origin, iso(S.ret)) * f.mult : 0;
  return { ida: a, volta: b, total: (a + b) * S.pax };
}
const seatExtra = () => S.seats.reduce((s, id) => s + (stages.cabin.seats.find(q => q.id === id)?.extra || 0), 0);

// ---------- painéis ----------
const legend = `<div class="leg"><span><i class="dot" style="background:#0a3cc0;box-shadow:0 0 0 2px #fff"></i>Cidades do Brasil</span><span><i class="dot" style="background:#ffb02e"></i>Internacional (citado em fontes)</span><span><i class="dot" style="background:#9fd0ff"></i>Destino de conceito</span><span><i class="dot" style="background:#35ff8c"></i>Origem escolhida</span></div>`;
function viewOrigin() {
  setStep('rota'); showDest(false); showEnd(false);
  panels(`<div class="panel"><h2>De onde você parte?</h2><p>Gire o globo, aproxime com a roda do mouse e clique em uma cidade, em um estado do Brasil ou em um país.</p>${legend}</div>`, '');
}
function viewDest() {
  setStep('rota');
  panels(`<div class="panel"><div class="chips" style="margin:0 0 8px"><span class="chip"><i class="dot" style="background:#35ff8c"></i>Origem <b>${S.origin.name} (${S.origin.code})</b></span><button class="chip" data-a="reorigin" style="cursor:pointer">trocar</button></div><h2>Para onde vamos?</h2><p>Escolha o destino. Os destinos internacionais em azul claro são ideias de conceito, não rotas anunciadas.</p></div>`, '');
}
function viewRouting() {
  setStep('rota');
  panels(`<div class="panel"><h2>${S.origin.name} para ${S.dest.name}</h2><p>Traçando a rota, ${kmOf().toLocaleString('pt-BR')} km em linha reta.</p></div>`, '');
}
function calHtml() {
  const { y, m } = S.cal; const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(); const off = first.getDay();
  let g = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(w => `<div class="w">${w}</div>`).join('');
  for (let i = 0; i < off; i++) g += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const dt = new Date(y, m, d, 12); const past = dt < today; const isA = iso(dt) === iso(S.dep), isB = S.round && iso(dt) === iso(S.ret), inr = S.round && dt > S.dep && dt < S.ret;
    g += `<button class="d ${past ? 'x' : ''} ${isA ? 'a' : ''} ${isB ? 'b' : ''} ${inr ? 'in' : ''}" data-d="${iso(dt)}">${d}</button>`;
  }
  return `<div class="cal"><div class="hd"><button data-a="pm" aria-label="Mês anterior">‹</button><span>${MESL[m]} de ${y}</span><button data-a="nm" aria-label="Próximo mês">›</button></div><div class="g">${g}</div></div>`;
}
function viewPrice() {
  setStep('preco'); showDest(true);
  const km = kmOf(), dur = durationMin(km), pr = fareOf(), tt = fareTotal();
  const left = `<div class="panel"><h3>Datas</h3><div class="seg" data-seg="round"><button data-r="1" class="${S.round ? 'on' : ''}">Ida e volta</button><button data-r="0" class="${S.round ? '' : 'on'}">Só ida</button></div>${calHtml()}<p class="note">Ida ${fmtD(S.dep)}${S.round ? `, volta ${fmtD(S.ret)}` : ''}</p></div>`;
  const right = `<div class="panel"><h2>${S.origin.name} para ${S.dest.name}</h2>
    <div class="row"><span>Distância</span><b>${km.toLocaleString('pt-BR')} km</b></div>
    <div class="row"><span>Duração estimada</span><b>${fmtDur(dur)}</b></div>
    <div class="row"><span>Passageiros</span><div class="step"><button data-a="pm1">−</button><b id="paxn">${S.pax}</b><button data-a="pp1">+</button></div></div>
    <div class="fares">${FARES.map(f => `<button class="fare ${f.id === S.fare ? 'on' : ''}" data-f="${f.id}"><b>${f.nome}</b><small>${f.itens}</small></button>`).join('')}</div>
    <div class="price"><b id="ptotal">${brl(tt.total)}</b><span>preço ilustrativo, total</span></div>
    <p class="note">Valor inventado para o conceito, não é tarifa real.${S.round ? '' : ''}</p>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost sm" data-a="reroute">Trocar rota</button><button class="btn full" data-a="seat">Escolher assento</button></div></div>`;
  panels(left, right);
}
function refreshPrice() {
  const tt = fareTotal(); const p = $('#ptotal'); if (p) p.textContent = brl(tt.total); const n = $('#paxn'); if (n) n.textContent = S.pax;
  document.querySelectorAll('.fare').forEach(b => b.classList.toggle('on', b.dataset.f === S.fare));
  const cal = $('.cal'); if (cal) cal.outerHTML = calHtml();
  const note = bl.querySelector('.note'); if (note) note.textContent = `Ida ${fmtD(S.dep)}${S.round ? `, volta ${fmtD(S.ret)}` : ''}`;
  bl.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', (b.dataset.r === '1') === S.round));
}
function viewSeat() {
  setStep('assento'); showDest(false);
  const cb = stages.cabin;
  const left = `<div class="panel"><div class="thumb" style="background-image:url(${CABIN})"></div><h2>Escolha o assento</h2><p>Airbus A320neo, 29 fileiras em 3 + 3. Clique em um assento livre. Role o mouse para andar pela cabine.</p>
    <div class="seg" style="margin-top:10px"><button data-v="oblique" class="on">Cabine em 3D</button><button data-v="plan">Mapa de cima</button></div>
    <div class="leg"><span><i class="sq" style="background:#1f55c4"></i>Livre</span><span><i class="sq" style="background:#3b4660"></i>Ocupado</span><span><i class="sq" style="background:#16b9e7"></i>Espaço Azul, mais espaço</span><span><i class="sq" style="background:#f6a124"></i>Saída de emergência</span><span><i class="sq" style="background:#58ff9a"></i>Seu assento</span></div>
    <div class="chips"><button class="chip" data-g="1" style="cursor:pointer">ir para a fileira 1</button><button class="chip" data-g="16" style="cursor:pointer">saída, fileira 16</button><button class="chip" data-g="24" style="cursor:pointer">fundo, fileira 24</button></div></div>`;
  panels(left, seatRight());
}
function seatRight() {
  const cb = stages.cabin; const need = S.pax; const ex = seatExtra();
  const list = S.seats.length ? S.seats.map(id => { const s = cb.seats.find(q => q.id === id); return `<span class="chip"><b>${id}</b> ${s.pos}${s.espaco ? ', Espaço Azul' : s.saida ? ', saída' : ''}${s.extra ? ` +${brl(s.extra)}` : ''}</span>`; }).join('') : '<span class="chip">nenhum assento ainda</span>';
  const inView = S.seatPhase === 'seat';
  return `<div class="panel"><h3>Seus assentos, ${S.seats.length} de ${need}</h3><div class="chips" style="margin:0 0 8px">${list}</div>
    ${inView ? `<div class="seg" style="margin-bottom:8px"><button data-a="front">Olhar para frente</button><button data-a="window" class="on">Ver pela janela</button></div><button class="btn ghost full sm" data-a="map" style="margin-bottom:8px">Voltar ao mapa da cabine</button>` : ''}
    <div class="row"><span>Passagens</span><b>${brl(fareTotal().total)}</b></div><div class="row"><span>Assentos</span><b>${brl(ex)}</b></div>
    <div class="price"><b>${brl(fareTotal().total + ex)}</b><span>preço ilustrativo, total</span></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn ghost sm" data-a="price">Voltar</button><button class="btn full" data-a="pay" ${S.seats.length === need ? '' : 'disabled'}>Continuar</button></div></div>`;
}
function viewPay() {
  setStep('pagamento');
  const left = `<div class="panel"><h2>Pagamento simulado</h2><p>Esta etapa é só uma demonstração. Nenhum dado de cartão ou documento é pedido, digitado ou guardado.</p></div>`;
  const right = `<div class="panel"><h3>Nome no bilhete</h3><input type="text" id="nm" maxlength="26" placeholder="Digite um nome qualquer" autocomplete="off" spellcheck="false" value="${S.name}">
    <p class="note">Use só o nome que quer ver no bilhete. Não digite documentos.</p>
    <div class="card"><em>demonstração</em><div>Cartão fictício</div><div class="n">0000 0000 0000 0000</div><div style="display:flex;justify-content:space-between;color:#cfe0ff"><span>Titular de teste</span><span>00/00</span></div></div>
    <div class="row"><span>Total</span><b>${brl(fareTotal().total + seatExtra())}</b></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn ghost sm" data-a="toseat">Voltar</button><button class="btn full" data-a="confirm">Confirmar pagamento simulado</button></div></div>`;
  panels(left, right);
}
function viewTicketWait() { setStep('bilhete'); panels(`<div class="panel plain"><p>Imprimindo o seu bilhete...</p></div>`, ''); }
function viewTicketDone() {
  setStep('bilhete');
  panels(`<div class="panel"><h2>Bilhete pronto</h2><p>Mova o mouse para inclinar o cartão. Você pode salvar a imagem no seu computador, nada é enviado para a internet.</p><button class="btn ghost full sm" data-a="png" style="margin-top:10px">Salvar bilhete em PNG</button></div>`,
    `<div class="panel plain"><button class="btn" data-a="fly" style="padding:14px 26px;font-size:14px">Embarcar e decolar</button></div>`);
}
const PHASES = [[0, 'Taxiando até a cabeceira'], [4.4, 'Alinhando na pista'], [9, 'Pista {rwy}, motores em potência'], [11.3, 'Decolagem autorizada'], [18.6, 'Rotação e subida'], [20.8, 'Trem de pouso recolhido'], [27, 'Rumo ao destino'], [33, 'Acima das nuvens'], [41, 'Chegando a {dest}']];
function viewFlight() { setStep('voo'); panels(`<div class="panel plain"><p id="hud" style="font-size:13px;color:#fff;font-weight:500"></p><p style="font-size:11.5px">${S.meta.num} · ${S.origin.name} para ${S.dest.name}</p></div>`, `<div class="panel plain"><button class="btn ghost sm" data-a="skip">Pular para a chegada</button></div>`); }
function viewEnd() {
  showEnd(true);
  panels(`<div class="panel"><h2>Chegamos a ${S.dest.name}</h2><p>${S.name || 'Passageiro'}, o voo ${S.meta.num} pousou depois de ${fmtDur(durationMin(kmOf()))} de viagem. Isto foi um conceito, nenhuma passagem foi vendida.</p></div>`,
    `<div class="panel plain" style="display:flex;gap:8px"><button class="btn ghost" data-a="again2">Rever o bilhete</button><button class="btn" data-a="again">Voar de novo</button></div>`);
}

// ---------- ações ----------
async function pickPlace(p, info) {
  if (!p) { if (info && info.reg) toast('Sem voo de conceito aqui, escolha outro ponto'); return; }
  const w = stages.world;
  if (S.phase === 'origin') {
    S.origin = p; S.phase = 'dest'; w.setSelection(S.origin, null); w.focus(p.lat, p.lon, Math.min(w.st.tDist, 3.2));
    viewDest(); toast(`Origem: ${p.name}`);
  } else if (S.phase === 'dest') {
    if (p === S.origin) { toast('Escolha um destino diferente da origem'); return; }
    S.dest = p; S.phase = 'route'; w.enabled = false; showTip(null); showDest(true);
    w.setSelection(S.origin, S.dest); w.buildRoute(S.origin, S.dest); w.frameRoute(); viewRouting();
    await ready.plane;
    await sleep(900);
    w.playRoute(Math.min(7, 3.8 + kmOf() / 4000), () => { S.phase = 'price'; w.enabled = true; viewPrice(); });
  }
}
async function startSeat() {
  await ready.cabin;
  await transition(() => {
    const cb = stages.cabin; S.seats = []; S.seatPhase = 'map';
    S.meta = flightMeta(S.origin, S.dest, iso(S.dep)); S.occ = occupancy(S.origin.code + S.dest.code + iso(S.dep));
    cb.setOccupied(S.occ); cb.setSelected([]); cb.reset(); useStage('cabin'); viewSeat();
  });
}
async function startTicket() {
  await ready.ticket;
  const tk = stages.ticket; const cb = stages.cabin; const first = cb.seats.find(q => q.id === S.seats[0]);
  await transition(async () => {
    const extra = S.pax > 1 ? `Com ${S.seats.slice(1).join(', ')}` : '';
    await tk.setData({ name: S.name || 'Passageiro Conceito', from: S.origin, to: S.dest, fnum: S.meta.num, gate: S.meta.gate, seat: S.seats[0], board: S.meta.board, date: fmtD(S.dep), fare: fareOf().nome, extra });
    tk.reset(); tk.onDone = () => { if (stage === tk) viewTicketDone(); };
    useStage('ticket'); viewTicketWait();
    setTimeout(() => tk.play(), 500);
  });
}
async function startFlight() {
  await ready.flight;
  const fl = stages.flight;
  await transition(() => {
    fl.setRunway(S.meta.runway); useStage('flight'); viewFlight(); fl.play(); lastPhase = -1;
    fl.onEnd = () => { if (stage === fl) viewEnd(); };
  });
}
async function restart() {
  await transition(() => {
    const w = stages.world; S.origin = S.dest = null; S.phase = 'origin'; S.seats = []; w.clearRoute(); w.setSelection(null, null); w.focus(-14, -52, 4.3); w.enabled = true; useStage('world'); viewOrigin();
  });
}
let lastPhase = -1;

document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const a = t.dataset.a;
  if (t.dataset.d) { const d = new Date(t.dataset.d + 'T12:00'); if (S.round && S.pickRet && d > S.dep) { S.ret = d; S.pickRet = false; } else { S.dep = d; if (S.round) { S.pickRet = true; if (S.ret <= d) S.ret = addD(d, 7); } } refreshPrice(); return; }
  if (t.dataset.r !== undefined) { S.round = t.dataset.r === '1'; refreshPrice(); return; }
  if (t.dataset.f) { S.fare = t.dataset.f; refreshPrice(); return; }
  if (t.dataset.v) { stages.cabin.setMode(t.dataset.v); t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); return; }
  if (t.dataset.g) { const k = +t.dataset.g; const row = stages.cabin.seats.find(s => s.row === k); stages.cabin.gotoX(row.x - 4.5); t.parentElement.parentElement.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('on', i === 0)); stages.cabin.setMode('oblique'); return; }
  switch (a) {
    case 'pm': S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } refreshPrice(); break;
    case 'nm': S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } refreshPrice(); break;
    case 'pm1': S.pax = Math.max(1, S.pax - 1); refreshPrice(); break;
    case 'pp1': S.pax = Math.min(4, S.pax + 1); refreshPrice(); break;
    case 'reorigin': case 'reroute': {
      const w = stages.world; S.phase = 'origin'; S.origin = S.dest = null; w.clearRoute(); w.setSelection(null, null); w.focus(-14, -52, 4.3); w.enabled = true; viewOrigin(); break; }
    case 'start': hero.classList.add('out'); clearInterval(window.__heroT); stages.world.enabled = true; setTimeout(() => hero.remove(), 900); break;
    case 'seat': startSeat(); break;
    case 'price': await transition(() => { useStage('world'); viewPrice(); }); break;
    case 'front': stages.cabin.lookWindow(false); break;
    case 'window': stages.cabin.lookWindow(true); break;
    case 'map': S.seatPhase = 'map'; stages.cabin.backToMap(); $('#br').innerHTML = seatRight(); break;
    case 'pay': viewPay(); stages.cabin.enabled = false; break;
    case 'toseat': stages.cabin.enabled = true; viewSeat(); break;
    case 'confirm': {
      const v = ($('#nm').value || '').replace(/[0-9]/g, '').trim(); S.name = v.replace(/\s+/g, ' ');
      t.textContent = 'Processando...'; t.disabled = true; await sleep(1100); startTicket(); break; }
    case 'png': { const c = stages.ticket.canvas; c.toBlob(b => { const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = 'bilhete-azul-conceito.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Bilhete salvo no seu computador'); }, 'image/png'); break; }
    case 'fly': startFlight(); break;
    case 'skip': stages.flight.t = 41.2; break;
    case 'again': restart(); break;
    case 'again2': { showEnd(false); const tk = stages.ticket; await transition(() => { tk.finalPose(); useStage('ticket'); viewTicketDone(); }); break; }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'nm') { const v = e.target.value.replace(/[0-9]/g, ''); if (v !== e.target.value) { e.target.value = v; toast('Só letras, sem números ou documentos'); } } });
addEventListener('pointermove', e => { if (stages.ticket) { stages.ticket.mx = e.clientX / innerWidth * 2 - 1; stages.ticket.my = e.clientY / innerHeight * 2 - 1; } });

// ---------- inicialização ----------
async function loadFonts() { await Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 20px Figtree`))); }
async function init() {
  await loadFonts();
  const world = await createWorld(renderer, labels);
  stages.world = world;
  world.onPick = pickPlace;
  world.onHover = (pin, reg) => {
    if (pin) showTip(`${pin.name} (${pin.code}), ${pin.country}${pin.kind === 'intl' && !pin.c ? ', destino de conceito' : ''}`);
    else if (reg) showTip(reg.region.name); else showTip(null);
  };
  S.phase = 'origin'; world.enabled = false;
  useStage('world');
  return world;
}
const initP = init();
let planeObj = null;
function startBackground() {
  ready.plane = (async () => {
    await initP; await sleep(80);
    planeObj = await buildPlane({ reg: 'PR-YAZ' });
    const w = stages.world; w.scene.environment = makeEnv(renderer); w.scene.environmentIntensity = 1.0; w.setPlane(planeObj.group.clone(true));
    return planeObj;
  })();
  ready.cabin = (async () => {
    await ready.plane; await sleep(120);
    const env = makeEnv(renderer, '#c8d4ea', '#dfe6f2', '#e8e2d6', '#6b7893');
    const cabinPlane = planeObj.group.clone(true);
    const cb = await createCabin(renderer, cabinPlane, env);
    cb.onHover = (s, e) => { if (!s) { showTip(null); return; } showTip(s.occupied ? `${s.id}, ocupado` : `${s.id}, ${s.pos}${s.espaco ? ', Espaço Azul' : s.saida ? ', saída de emergência' : ''}${s.extra ? `, +${brl(s.extra)}` : ''}`); };
    cb.onPick = async s => {
      if (s.occupied) { toast('Este assento já está ocupado'); return; }
      const i = S.seats.indexOf(s.id);
      if (i >= 0) { S.seats.splice(i, 1); cb.setSelected(S.seats); $('#br').innerHTML = seatRight(); return; }
      if (S.seats.length >= S.pax) { if (S.pax === 1) S.seats = []; else { toast(`Você já escolheu ${S.pax} assentos, toque em um deles para trocar`); return; } }
      S.seats.push(s.id); cb.setSelected(S.seats); S.seatPhase = 'seat'; showTip(null);
      cb.seatView(s.id, false); $('#br').innerHTML = seatRight();
      const mine = s.id; await sleep(2200); if (S.seatPhase === 'seat' && cb.cam.seatId === mine) { cb.lookWindow(true); }
    };
    stages.cabin = cb; return cb;
  })();
  ready.ticket = (async () => { await ready.cabin; await sleep(120); stages.ticket = await createTicketScene(renderer); return stages.ticket; })();
  ready.flight = (async () => { await ready.ticket; await sleep(160); stages.flight = await createFlight(renderer, planeObj, labels); return stages.flight; })();
}

// ---------- loop ----------
let last = performance.now(), tm = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; tm += dt;
  if (stage) {
    stage.update(dt, tm);
    if (stage.name === 'flight') {
      const f = stage; let k = 0; for (let i = 0; i < PHASES.length; i++) if (f.t >= PHASES[i][0]) k = i;
      if (k !== lastPhase) { lastPhase = k; const h = $('#hud'); if (h) h.textContent = PHASES[k][1].replace('{rwy}', S.meta.runway).replace('{dest}', S.dest.name); }
    }
    renderer.render(stage.scene, stage.camera);
  }
}
renderer.setAnimationLoop(loop);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); for (const k in stages) stages[k].resize && stages[k].resize(innerWidth, innerHeight); });

// ---------- abertura de 3 s ----------
(async () => {
  const w = await initP;
  const wait = 3000 - (performance.now() - t00); if (wait > 0) await sleep(wait);
  const sp = $('#splash'); sp.classList.add('out'); document.body.classList.remove('loading');
  w.enabled = false; viewOrigin(); w.st.dist = 7.5; w.st.lon = -130; w.st.lat = 12; w.focus(-14, -52, 4.3);
  setTimeout(() => sp.remove(), 600);
  startBackground();
  window.__splashMs = performance.now() - t00;
})();

// ganchos de teste
window.__azul = {
  S, stages, get stage() { return stage; }, renderer, toast,
  screenOf(code) { const w = stages.world; const p = byCode(code); const v = p.vec.clone().multiplyScalar(1.006).applyMatrix4(w.scene.children.find(o => o.isGroup).matrixWorld).project(w.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; },
  seatScreen(id) { const cb = stages.cabin; const s = cb.seats.find(q => q.id === id); const v = new THREE.Vector3(s.x, -0.1, s.z).project(cb.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; },
  ready: () => !!(stages.flight), useStage, startFlight, viewEnd,
};
