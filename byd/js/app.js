import * as THREE from 'three';
import { MODELS, byId, WHEEL_FINISHES, ASOF } from './data.js';
import { loadCar } from './cars.js';
import { Studio, SCENARIOS } from './studio.js';
import { Drive } from './drive.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

const $ = s => document.querySelector(s);
const CFG = window.BYD_CONFIG || {};
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const Q = new URLSearchParams(location.search);

/* ---------- renderer ---------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor('#e5e8ec');

const input = new Input(), sound = new Sound();
const studio = new Studio(renderer); studio.setScenario('claro');
const drive = new Drive(renderer, input, sound);

/* ---------- estado ---------- */
const S = { model: null, ver: null, color: null, wheel: 'orig', tint: false, lights: false, scene: 'claro', step: 0, mode: 'hero' };
let car = null, steps = [], loading = 0;
const M = () => byId(S.model);

function setMode(m) {
  S.mode = m; document.body.className = 'mode-' + m + (document.body.classList.contains('is-loading') ? ' is-loading' : '');
  $('#hero').hidden = m !== 'hero'; $('#build').hidden = m !== 'build'; $('#drive').hidden = m !== 'drive';
  $('#btn-swap').hidden = m === 'hero'; $('#btn-drive-top').hidden = m !== 'build'; $('#total').hidden = !(m === 'build' && totalOf() != null);
  studio.active = m !== 'drive'; drive.active = m === 'drive';
  resize();
}
function totalOf() { const m = M(); if (!m || !m.versions.length) return null; const v = m.versions.find(x => x.id === S.ver); return v ? v.price : null; }
function updateTotal() { const t = totalOf(); $('#total').hidden = !(S.mode === 'build' && t != null); if (t != null) $('#total-v').textContent = brl(t); }

/* ---------- carro ---------- */
async function getCar(id) {
  loading++; $('#st-load').hidden = S.mode !== 'build';
  const c = await loadCar(id);
  loading--; if (!loading) $('#st-load').hidden = true; return c;
}
function applyConfig(c) {
  const m = M(), col = m.colors.find(x => x.id === S.color) || m.colors[0];
  c.setPaint(col.hex, col.type);
  const w = WHEEL_FINISHES.find(x => x.id === S.wheel); c.setRimColor(w && w.hex);
  c.setGlassTint(S.tint); c.setLights(S.lights);
  studio.syncMirror();
}
async function useModel(id, { hero = false } = {}) {
  S.model = id; const m = M();
  if (!m.colors.find(c => c.id === S.color)) S.color = m.colors[0].id;
  if (m.versions.length && !m.versions.find(v => v.id === S.ver)) S.ver = m.versions[0].id;
  if (!m.versions.length) S.ver = null;
  const c = await getCar(id); if (S.model !== id) return;
  car = c; studio.setCar(c); applyConfig(c);
}

/* ---------- hero ---------- */
function buildCards() {
  const el = $('#cards');
  el.innerHTML = MODELS.map(m => {
    const from = m.versions.length ? `<span>${brl(Math.min(...m.versions.map(v => v.price)))}</span><small>a partir de, tabela ${ASOF.slice(3)}</small>` : `<span>Sem preço no Brasil</span><small>modelo não vendido aqui</small>`;
    return `<button class="card" role="listitem" type="button" data-id="${m.id}" style="--ac:${m.accent}"><span class="c-k">${m.body}</span><span class="c-n">${m.name}</span>
      <span class="c-br">${m.br ? `No Brasil: <b>${m.br.name}</b>` : 'Ainda não vendido no Brasil'}</span><span class="c-p">${from}</span><span class="c-go">Montar este</span></button>`;
  }).join('');
  el.querySelectorAll('.card').forEach(b => {
    const id = b.dataset.id;
    b.addEventListener('mouseenter', () => heroShow(id)); b.addEventListener('focus', () => heroShow(id));
    b.addEventListener('click', () => { startBuild(id); });
  });
}
let heroId = null;
async function heroShow(id) {
  if (S.mode !== 'hero' || heroId === id) return; heroId = id;
  document.querySelectorAll('.card').forEach(c => c.classList.toggle('on', c.dataset.id === id));
  const m = byId(id); $('#hi-name').textContent = m.name; $('#hi-note').textContent = m.br ? `Equivalente BR: ${m.br.name}` : 'Ainda não vendido no Brasil';
  await useModel(id, { hero: true }); if (heroId !== id) return;
  studio.view('three'); studio.setSpin(true); studio.trad *= .8;
}

/* ---------- montador ---------- */
function stepsFor(m) {
  const s = [];
  if (m.versions.length) s.push({ id: 'ver', label: 'Versão' });
  s.push({ id: 'cor', label: 'Cor' }, { id: 'rod', label: 'Rodas' }, { id: 'det', label: 'Detalhes' }, { id: 'res', label: 'Resumo' });
  return s;
}
async function startBuild(id) {
  heroId = null; S.step = 0; S.wheel = 'orig'; S.tint = false; S.lights = false;
  S.model = null; S.color = null; S.ver = null;
  setMode('build'); buildScenes();
  await useModel(id); steps = stepsFor(M());
  studio.view('three'); studio.setSpin(false); markViews('three'); renderStep(); hashWrite();
  updateTotal(); caption();
}
function caption() {
  const m = M(), col = m.colors.find(c => c.id === S.color), v = m.versions.find(x => x.id === S.ver);
  $('#cap-n').textContent = m.name; $('#cap-s').textContent = [v && 'Versão ' + v.name, col && col.name].filter(Boolean).join(' · ');
}
function renderSteps() {
  $('#steps ol').innerHTML = steps.map((s, i) => `<li class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}"><button type="button" data-i="${i}">${i + 1}. ${s.label}</button></li>`).join('');
  $('#steps').querySelectorAll('button').forEach(b => b.onclick = () => { S.step = +b.dataset.i; renderStep(); });
}
function opt(attrs, inner, on) { return `<button type="button" class="opt${on ? ' on' : ''}" ${attrs}>${inner}</button>`; }
function renderStep() {
  const m = M(), st = steps[S.step]; renderSteps();
  const kick = $('#p-kick'), title = $('#p-title'), desc = $('#p-desc'), opts = $('#p-opts');
  kick.textContent = `${m.name} · etapa ${S.step + 1} de ${steps.length}`;
  let h = '', next = 'Próximo';
  if (st.id === 'ver') {
    title.textContent = 'Escolha a versão';
    desc.textContent = `Dados do ${m.br.name} no site oficial da BYD Brasil (ficha técnica de 13/07/2026). Preço de tabela do ano-modelo 2027, consultado em ${ASOF}.`;
    h += m.versions.map(v => opt(`data-ver="${v.id}"`, `<span class="chk"></span><span><span class="o-t">${v.name}</span><span class="o-s">${v.specs.slice(0, 2).map(s => s[1]).join(' · ')}</span></span><span class="o-p">${brl(v.price)}<small>tabela</small></span>`, S.ver === v.id)).join('');
    const v = m.versions.find(x => x.id === S.ver);
    if (v) h += `<dl class="specs">${v.specs.map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}${m.common.map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl>`;
    h += `<p class="note"><b>Sobre o nome.</b> ${m.br.note}</p>`;
  } else if (st.id === 'cor') {
    title.textContent = 'Cor da pintura';
    desc.textContent = m.br ? `Cores oficiais do ${m.br.name} no Brasil. O tom na tela é uma aproximação do nome oficial.` : 'Cores divulgadas para a China (fonte secundária). Tom na tela aproximado.';
    h += m.colors.map(c => opt(`data-col="${c.id}"`, `<span class="sw" style="background:${c.hex}"></span><span><span class="o-t">${c.name}</span><span class="o-s">${c.type === 'metal' ? 'Metálica' : 'Perolizada'}</span></span><span class="chk"></span>`, S.color === c.id)).join('');
    if (!m.br) h += `<p class="note warn">${m.noBR}</p>`;
    else h += `<p class="note">Valor de pintura: a ficha oficial não lista custo extra por cor, então o total não muda.</p>`;
  } else if (st.id === 'rod') {
    title.textContent = 'Rodas e aros';
    desc.textContent = `Os pneus oficiais do modelo são ${(m.common.find(x => x[0] === 'Pneus') || [0, 'conforme o modelo 3D'])[1]}. Aqui você muda só o acabamento visual.`;
    h += WHEEL_FINISHES.map(w => opt(`data-wh="${w.id}"`, `<span class="sw" style="background:${w.hex || 'conic-gradient(#8e939c,#d0d4da,#8e939c,#5a5f68,#8e939c)'}"></span><span><span class="o-t">${w.name}</span><span class="o-s">${w.note}</span></span><span class="chk"></span>`, S.wheel === w.id)).join('');
    h += `<p class="note">Acabamentos de rodas aqui são só visuais, sem preço e sem vínculo com o catálogo da BYD.</p>`;
  } else if (st.id === 'det') {
    title.textContent = 'Detalhes';
    desc.textContent = 'Ajustes de visual para ver o carro como você gosta.';
    h += opt('data-tog="lights"', `<span class="chk"></span><span><span class="o-t">Faróis acesos</span><span class="o-s">Luz de rodagem e lanternas</span></span><span></span>`, S.lights);
    h += opt('data-tog="tint"', `<span class="chk"></span><span><span class="o-t">Vidros mais escuros</span><span class="o-s">Só visual, não é item de catálogo</span></span><span></span>`, S.tint);
    h += `<p class="note">Acessórios com preço não aparecem: a BYD Brasil não publica tabela de acessórios no site e não vamos inventar valores. Portas articuladas também não: os modelos 3D não têm portas separadas.</p>`;
  } else {
    title.textContent = 'Seu BYD'; desc.textContent = 'Resumo da montagem.'; next = 'Test drive';
    const col = m.colors.find(c => c.id === S.color), v = m.versions.find(x => x.id === S.ver), w = WHEEL_FINISHES.find(x => x.id === S.wheel), t = totalOf();
    h += `<div class="sum"><div><span>Modelo 3D</span><span>${m.name}</span></div>`;
    if (m.br) h += `<div><span>Equivalente no Brasil</span><span>${m.br.name}${v ? ' ' + v.name : ''}</span></div>`;
    h += `<div><span>Cor</span><span>${col.name}</span></div><div><span>Rodas</span><span>${w.name}</span></div>`;
    if (S.tint) h += `<div><span>Vidros</span><span>Escurecidos (visual)</span></div>`;
    h += t != null ? `<div class="tot"><span>Total estimado</span><span>${brl(t)}</span></div>` : `<div class="tot"><span>Total estimado</span><span style="font-size:18px">sem preço no Brasil</span></div>`;
    h += `</div>`;
    if (t != null) h += `<p class="note">Preço de tabela (ano-modelo 2027, ${ASOF}), sem frete, emplacamento ou ofertas. <a href="${m.ficha}" target="_blank" rel="noopener">Ficha técnica oficial</a> e <a href="https://www.byd.com/br/ofertas" target="_blank" rel="noopener">ofertas</a>.</p>`;
    else h += `<p class="note warn">${m.noBR}</p>`;
    h += `<div class="btns"><button type="button" class="btn wa" id="b-wa"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 00-8.5 14.9L2 22l5.25-1.4A9.9 9.9 0 1012.04 2zm5.8 14c-.25.7-1.45 1.33-2 1.4-.53.07-1.2.1-1.93-.12a17.4 17.4 0 01-1.75-.65c-3.07-1.33-5.07-4.43-5.22-4.63-.15-.2-1.25-1.67-1.25-3.17s.8-2.25 1.07-2.55c.28-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.85 2.07.93 2.22.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.32.38-.45.5-.15.15-.3.3-.13.6.17.3.77 1.27 1.65 2.05 1.13 1 2.1 1.32 2.4 1.47.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.82 2.02.97.3.15.5.22.57.35.08.12.08.72-.17 1.42z"/></svg>Falar com a concessionária</button><button type="button" class="btn ghost" id="b-copy">Copiar link da montagem</button></div>`;
  }
  opts.innerHTML = h; $('#next-t').textContent = next; $('#btn-prev').style.visibility = S.step ? 'visible' : 'hidden';
  opts.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { S.ver = b.dataset.ver; afterChange(true); });
  opts.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { S.color = b.dataset.col; afterChange(); });
  opts.querySelectorAll('[data-wh]').forEach(b => b.onclick = () => { S.wheel = b.dataset.wh; afterChange(); });
  opts.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const k = b.dataset.tog; S[k] = !S[k]; afterChange(); });
  const wa = $('#b-wa'); if (wa) wa.onclick = openWA; const cp = $('#b-copy'); if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => toast('Link copiado.'), () => toast('Copie o endereço da barra do navegador.')); };
  $('#p-scroll').scrollTop = 0;
}
function afterChange(rerender = true) { applyConfig(car); updateTotal(); caption(); hashWrite(); if (rerender) renderStep(); else renderStep(); }

function waMessage() {
  const m = M(), col = m.colors.find(c => c.id === S.color), v = m.versions.find(x => x.id === S.ver), w = WHEEL_FINISHES.find(x => x.id === S.wheel), t = totalOf();
  const L = [CFG.whatsappIntro || 'Olá!', `Modelo: ${m.br ? m.br.name : m.name}${v ? ' ' + v.name : ''}`, `Cor: ${col.name}`, `Rodas: ${w.name} (visual)`];
  L.push(t != null ? `Total estimado: ${brl(t)} (tabela ${ASOF})` : 'Modelo ainda sem preço no Brasil');
  L.push(location.href); return L.join('\n');
}
function openWA() {
  const n = (CFG.whatsappNumber || '').replace(/\D/g, '');
  if (!n) toast('Número da concessionária não configurado (js/config.js). Escolha o contato no WhatsApp.');
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(waMessage())}`, '_blank', 'noopener');
}
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 4200); }

function hashWrite() { const p = new URLSearchParams({ m: S.model, c: S.color, w: S.wheel }); if (S.ver) p.set('v', S.ver); if (S.tint) p.set('t', 1); if (S.lights) p.set('l', 1); history.replaceState(null, '', '#' + p.toString()); }
function hashRead() {
  const p = new URLSearchParams(location.hash.slice(1)); const id = p.get('m'); if (!id || !byId(id)) return null;
  return { id, c: p.get('c'), w: p.get('w'), v: p.get('v'), t: p.get('t') === '1', l: p.get('l') === '1' };
}

function buildScenes() {
  $('#scenes').innerHTML = SCENARIOS.map(s => `<button type="button" data-sc="${s.id}" class="${S.scene === s.id ? 'on' : ''}">${s.name}</button>`).join('');
  $('#scenes').querySelectorAll('button').forEach(b => b.onclick = () => { S.scene = b.dataset.sc; studio.setScenario(S.scene); $('#scenes').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
}
function markViews(v) { document.querySelectorAll('#views button').forEach(b => b.classList.toggle('on', b.dataset.view === v)); }
document.querySelectorAll('#views button').forEach(b => b.onclick = () => {
  const v = b.dataset.view; if (v === 'spin') { const on = !(b.classList.contains('on')); studio.setSpin(on); markViews(on ? 'spin' : null); } else { studio.view(v); markViews(v); }
});
studio.onSpin = () => markViews(null);
$('#btn-next').onclick = () => { if (S.step < steps.length - 1) { S.step++; renderStep(); } else startDrive(); };
$('#btn-prev').onclick = () => { if (S.step > 0) { S.step--; renderStep(); } };
$('#btn-swap').onclick = () => goHero();
$('#btn-drive-top').onclick = () => startDrive();
$('#d-exit').onclick = () => endDrive();
$('#d-mute').onclick = () => toggleMute();
function toggleMute() { sound.setMuted(!sound.muted); const b = $('#d-mute'); b.textContent = 'Som: ' + (sound.muted ? 'desligado' : 'ligado'); b.setAttribute('aria-pressed', sound.muted); }

async function goHero() {
  S.model = null; car = null; heroId = null; setMode('hero'); studio.setScenario('claro'); S.scene = 'claro'; history.replaceState(null, '', location.pathname + location.search);
  $('#st-load').hidden = true; await heroShow(S.model || MODELS[0].id);
}

/* ---------- test drive ---------- */
const DRIVE_A0 = { seal5: 5.2, seagull: 3.1, seal06gt: 5.4 };
function startDrive() {
  if (!car) return;
  sound.start(); renderer.toneMappingExposure = 1.0;
  const m = M(); setMode('drive');
  drive.setCar(car, { vmax: m.drive.vmax / 3.6, a0: DRIVE_A0[m.id] || 4.5, kind: m.drive.kind });
  car.setLights(true); S.lights = true; drive.enter();
  $('#d-name').textContent = m.name; $('#d-spec').textContent = `${m.colors.find(c => c.id === S.color).name} · velocidade máxima limitada em ${m.drive.vmax} km/h${m.br ? ' (ficha oficial)' : ''}`;
  $('#h-gear').textContent = m.drive.kind === 'ev' ? 'EV' : 'DM-i';
  $('#d-conn').classList.toggle('gone', input.padInfo.connected); syncPadUI(); lastSpd = -1;
  $('#d-help').style.opacity = 1; helpT = 14;
}
function endDrive() {
  drive.leave(); S.lights = car.lightsOn; studio.setScenario(S.scene); setMode('build'); studio.setCar(car); applyConfig(car); studio.view('three'); markViews('three'); renderStep(); caption();
}
let helpT = 0, lastSpd = -1, lastCam = '', lastHb = null, lastLt = null;
function syncPadUI() {
  const p = input.padInfo, chip = $('#d-pad');
  if (p.connected) { chip.textContent = 'Controle: ' + (p.id.replace(/\(.*?\)/g, '').replace(/Vendor.*$/i, '').trim().slice(0, 28) || 'conectado') + (p.standard ? '' : ' (mapeamento não padrão)'); chip.classList.add('ok'); $('#d-conn').classList.add('gone'); }
  else { chip.textContent = 'Teclado'; chip.classList.remove('ok'); }
  $('#hp-pad').hidden = !p.connected; $('#hp-key').hidden = p.connected;
}
input.onChange = () => syncPadUI();
input.onGesture = () => { if (S.mode === 'drive') { sound.start(); if (!input.padInfo.connected) $('#d-conn').classList.add('gone'); } };
function cycleColor(dir) {
  const m = M(), i = m.colors.findIndex(c => c.id === S.color); S.color = m.colors[(i + dir + m.colors.length) % m.colors.length].id; applyConfig(car); hashWrite();
  $('#d-spec').textContent = `${m.colors.find(c => c.id === S.color).name} · velocidade máxima limitada em ${m.drive.vmax} km/h${m.br ? ' (ficha oficial)' : ''}`;
}
function hudUpdate(dt) {
  const h = drive.hud, v = Math.round(h.speed);
  if (v !== lastSpd) { lastSpd = v; $('#spd-v').textContent = v; }
  $('#spd-fill').style.transform = `scaleX(${Math.min(1, h.speed / (M().drive.vmax))})`;
  if (h.camName !== lastCam) { lastCam = h.camName; $('#h-cam').textContent = h.camName; }
  if (h.hb !== lastHb) { lastHb = h.hb; $('#h-hb').hidden = !h.hb; }
  if (car.lightsOn !== lastLt) { lastLt = car.lightsOn; $('#h-lt').textContent = car.lightsOn ? 'Faróis ligados' : 'Faróis desligados'; }
  const g = $('#h-gear'), gt = h.rev ? 'R' : (M().drive.kind === 'ev' ? 'EV' : 'DM-i'); if (g.textContent !== gt) g.textContent = gt;
  if (helpT > 0) { helpT -= dt; if (helpT <= 0) $('#d-help').style.opacity = .0; }
}

/* ---------- loop ---------- */
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  const panel = S.mode === 'build' ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panel')) || 468 : (S.mode === 'hero' ? -Math.min(w * .34, 560) : 0);
  studio.resize(w, h, panel); drive.resize(w, h);
}
addEventListener('resize', resize);
let last = performance.now(), fpsBuf = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, .05); last = now; if (window.__byd) { window.__byd.ft.push(now); if (window.__byd.ft.length > 4000) window.__byd.ft.shift(); }
  input.poll();
  if (S.mode === 'drive') {
    if (input.pressed.has('exit')) { endDrive(); return; }
    if (input.pressed.has('mute')) toggleMute();
    if (input.pressed.has('prev')) cycleColor(-1); if (input.pressed.has('next')) cycleColor(1);
    drive.update(dt); hudUpdate(dt); renderer.render(drive.scene, drive.camera);
  } else { studio.update(dt); studio.render(); }
}

/* ---------- boot ---------- */
window.__byd = {
  ready: false, ft: [], input, studio, drive, sound, S, sim: o => input.sim(o), renderer,
  select: id => startBuild(id), go: m => m === 'drive' ? startDrive() : m === 'hero' ? goHero() : null, endDrive,
  get car() { return car; }, setState(o) { Object.assign(S, o); if (car) { applyConfig(car); caption(); updateTotal(); } },
  key(code) { input._carry.add(code); }
};
buildCards(); setMode('hero'); resize();
(async function boot() {
  const t0 = performance.now();
  const hs = hashRead();
  // splash: exatamente 3 s
  requestAnimationFrame(frame);
  if (hs) {
    S.color = hs.c; S.wheel = hs.w || 'orig'; S.tint = hs.t; S.lights = hs.l; S.ver = hs.v;
    await startBuild(hs.id);
    S.color = byId(hs.id).colors.find(c => c.id === hs.c) ? hs.c : S.color; S.ver = byId(hs.id).versions.find(v => v.id === hs.v) ? hs.v : S.ver;
    if (hs.t) S.tint = true; if (hs.l) S.lights = true; if (hs.w) S.wheel = hs.w;
    applyConfig(car); caption(); updateTotal(); renderStep();
  } else await heroShow(MODELS[0].id);
  window.__byd.ready = true;
  if (Q.has('drive')) { if (!car) await startBuild(Q.get('drive') || MODELS[0].id); startDrive(); }
})();
