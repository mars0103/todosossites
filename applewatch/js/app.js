import { WatchStage } from './watch.js';
import { MODELS, MATERIALS, BANDS, FACES, FACE_COLORS, COMPS, CASE_DIM } from './data.js';
import { thumbFace } from './faces.js';
import { bandCanvases } from './bandtex.js';
import { WHATSAPP_NUMBER, WHATSAPP_INTRO } from './config.js';

const $ = s => document.querySelector(s);
const STEPS = ['Modelo', 'Caixa', 'Pulseira', 'Mostrador', 'Resumo'];
const S = { step: 0, model: 's12', size: 46, finish: 'natural', band: 'sport', bandColor: 'azul', face: 'metro', faceColor: 'laranja', comps: ['act', 'wx'] };
const model = () => MODELS.find(m => m.id === S.model);
const finish = () => model().finishes.find(f => f.id === S.finish);
const faceHex = () => FACE_COLORS.find(c => c.id === S.faceColor).hex;
const bandCol = () => BANDS[S.band].colors.find(c => c.id === S.bandColor) || BANDS[S.band].colors[0];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function cfg() { return { model: S.model, size: S.size, finish: S.finish, band: S.band, bandColor: bandCol().id, face: S.face, faceColor: S.faceColor, faceHex: faceHex(), comps: S.comps.slice() }; }

let stage;
function push(opt) { stage && stage.apply(cfg(), opt); caption(); tint(); }

function tint() {
  const f = finish(); const st = $('#stage');
  const c = f.hex;
  st.style.setProperty('--tint', c);
}
function caption() {
  const m = model(), f = finish(), b = BANDS[S.band], bc = bandCol(), fc = FACES[S.face];
  $('#capName').textContent = m.nome;
  $('#capSub').textContent = `${S.size} mm · ${MATERIALS[f.mat].nome} ${f.nome} · ${b.nome} ${bc.nome} · ${fc.nome}`;
  const w = $('#bgword'); if (w.dataset.t !== m.curto) { w.dataset.t = m.curto; w.textContent = m.curto; if (!reduced) gsap.fromTo(w, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }); }
  $('#price').innerHTML = `<small>a partir de</small><b>${m.from}</b>`;
}

// ---------- regras de compatibilidade ----------
function fixFinish() {
  const m = model(); const ok = m.finishes.filter(f => f.sizes.includes(S.size));
  if (!ok.find(f => f.id === S.finish)) S.finish = ok[0].id;
}
function setModel(id) {
  if (id === S.model) return; S.model = id; const m = model();
  S.size = m.sizes[m.sizes.length - 1]; if (m.id === 's12') S.size = 46;
  fixFinish();
  if (!m.bands.includes(S.band)) { S.band = m.band; S.bandColor = BANDS[S.band].colors[0].id; }
  S.face = m.face;
  push(); render();
}
function setSize(sz) { if (sz === S.size) return; S.size = sz; fixFinish(); push(); render(); }

// ---------- miniaturas ----------
function bandThumb(type, colorId) {
  const spec = BANDS[type], col = spec.colors.find(c => c.id === colorId) || spec.colors[0];
  const c = bandCanvases(type, col.hex, col.hex2, 18, 22, false);
  const out = document.createElement('canvas'); out.width = 160; out.height = 160;
  const x = out.getContext('2d'); x.fillStyle = '#f5f5f7'; x.fillRect(0, 0, 160, 160);
  // tira inclinada
  x.save(); x.translate(80, 80); x.rotate(-0.38); x.beginPath(); x.roundRect(-34, -90, 68, 180, 12); x.clip();
  x.drawImage(c.map, 0, 0, c.map.width, c.map.height, -34, -90, 68, 180); x.restore();
  return out;
}
function faceThumb(id) { return thumbFace(id, faceHex(), S.comps.slice(0, FACES[id].slots), 200, 0.86); }

// ---------- painel ----------
const body = $('#pbody');
function head(n, t, sub) {
  const h = el('div', 'phead'); h.innerHTML = `<span class="eyebrow">${n} de 5</span><h2>${t}</h2><p>${sub}</p>`; return h;
}
function group(label, extra) { const g = el('section', 'grp'); const l = el('div', 'glabel'); l.innerHTML = `<span>${label}</span>${extra || ''}`; g.append(l); return g; }

function stepModel() {
  const f = document.createDocumentFragment();
  f.append(head(1, 'Escolha o modelo', 'Comece pela base. Todo o resto você ajusta depois.'));
  const g = group('Modelo'); const list = el('div', 'cards models');
  for (const m of MODELS) {
    const b = el('button', 'card model' + (m.id === S.model ? ' on' : ''));
    b.type = 'button'; b.setAttribute('aria-pressed', m.id === S.model);
    b.innerHTML = `<span class="row"><b>${m.nome}</b>${m.tag ? `<i class="tag">${m.tag}</i>` : ''}</span><span class="sub">${m.desc}</span><span class="from">a partir de <b>${m.from}</b></span>`;
    b.onclick = () => setModel(m.id); list.append(b);
  }
  g.append(list); f.append(g);
  const g2 = group('Tamanho da caixa'); const seg = el('div', 'seg');
  for (const sz of model().sizes) { const b = el('button', S.size === sz ? 'on' : '', `${sz} mm`); b.type = 'button'; b.setAttribute('aria-pressed', S.size === sz); b.onclick = () => setSize(sz); seg.append(b); }
  if (model().sizes.length === 1) seg.append(el('span', 'note', 'Tamanho único neste modelo.'));
  g2.append(seg); f.append(g2);
  return f;
}
function stepCase() {
  const f = document.createDocumentFragment(); const m = model();
  f.append(head(2, 'Material e cor da caixa', 'Alumínio, titânio ou cerâmica, conforme o modelo e o tamanho.'));
  const mats = [...new Set(m.finishes.map(x => x.mat))];
  for (const mid of mats) {
    const g = group(MATERIALS[mid].nome); const sw = el('div', 'swatches big');
    for (const fi of m.finishes.filter(x => x.mat === mid)) {
      const avail = fi.sizes.includes(S.size);
      const b = el('button', 'sw' + (fi.id === S.finish ? ' on' : ''), `<i style="--c:${fi.hex}" class="dotc ${fi.mat}"></i><span>${fi.nome}</span>${avail ? '' : `<em>${fi.sizes.join('/')} mm</em>`}`);
      b.type = 'button'; b.disabled = !avail; b.setAttribute('aria-pressed', fi.id === S.finish); b.title = avail ? fi.nome : `Disponível em ${fi.sizes.join(' e ')} mm`;
      b.onclick = () => { S.finish = fi.id; push(); render(); }; sw.append(b);
    }
    g.append(sw); f.append(g);
  }
  return f;
}
function stepBand() {
  const f = document.createDocumentFragment(); const m = model();
  f.append(head(3, 'Pulseira', 'Troque o tipo e a cor. A pulseira desliza na caixa em tempo real.'));
  const g = group('Tipo'); const list = el('div', 'cards bands');
  for (const id of m.bands) {
    const sp = BANDS[id]; const on = id === S.band;
    const b = el('button', 'card band' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on);
    const th = bandThumb(id, on ? S.bandColor : sp.colors[0].id); th.className = 'bthumb';
    b.append(th); const t = el('span', 'btxt', `<b>${sp.nome}</b><span>${sp.nota}</span>`); b.append(t);
    b.onclick = () => { if (S.band === id) return; S.band = id; S.bandColor = sp.colors[0].id; push(); render(); };
    list.append(b);
  }
  g.append(list); f.append(g);
  const g2 = group('Cor', `<span class="cname">${bandCol().nome}</span>`); const sw = el('div', 'swatches');
  for (const c of BANDS[S.band].colors) {
    const two = c.hex2 !== c.hex;
    const b = el('button', 'sw round' + (c.id === S.bandColor ? ' on' : ''), `<i class="dotc" style="--c:${c.hex};${two ? `--c2:${c.hex2}` : ''}" ${two ? 'data-two' : ''}></i>`);
    b.type = 'button'; b.title = c.nome; b.setAttribute('aria-label', c.nome); b.setAttribute('aria-pressed', c.id === S.bandColor);
    b.onclick = () => { S.bandColor = c.id; push(); render(); }; sw.append(b);
  }
  g2.append(sw); f.append(g2);
  return f;
}
function stepFace() {
  const f = document.createDocumentFragment();
  f.append(head(4, 'Mostrador e complicações', 'Ponteiros e dados ao vivo. Escolha cor e o que aparece na tela.'));
  const g = group('Mostrador'); const grid = el('div', 'cards faces');
  for (const id of Object.keys(FACES)) {
    const sp = FACES[id], on = S.face === id; const b = el('button', 'card face' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on);
    const th = faceThumb(id); th.className = 'fthumb'; th.dataset.face = id; b.append(th); b.append(el('span', 'ftxt', `<b>${sp.nome}</b>`));
    b.onclick = () => { S.face = id; push(); render(); }; grid.append(b);
  }
  g.append(grid); f.append(g);
  const g2 = group('Cor de destaque', `<span class="cname">${FACE_COLORS.find(c => c.id === S.faceColor).nome}</span>`); const sw = el('div', 'swatches');
  for (const c of FACE_COLORS) {
    const b = el('button', 'sw round' + (c.id === S.faceColor ? ' on' : ''), `<i class="dotc" style="--c:${c.hex}"></i>`); b.type = 'button'; b.title = c.nome; b.setAttribute('aria-label', c.nome); b.setAttribute('aria-pressed', c.id === S.faceColor);
    b.onclick = () => { S.faceColor = c.id; push(); render(); }; sw.append(b);
  }
  g2.append(sw); f.append(g2);
  const slots = FACES[S.face].slots;
  const g3 = group('Complicações', `<span class="cname">${Math.min(S.comps.length, slots)} de ${slots}</span>`); const chips = el('div', 'chips');
  for (const c of COMPS) {
    const on = S.comps.includes(c.id); const b = el('button', 'chip' + (on ? ' on' : ''), c.nome); b.type = 'button'; b.setAttribute('aria-pressed', on);
    b.onclick = () => { S.comps = on ? S.comps.filter(x => x !== c.id) : [...S.comps, c.id]; if (S.comps.length > slots && !on) S.comps = S.comps.slice(-slots); push(); render(); };
    chips.append(b);
  }
  g3.append(chips); g3.append(el('p', 'note', 'Cada mostrador comporta um número de complicações. Ao passar do limite, a mais antiga sai.')); f.append(g3);
  return f;
}
function summaryText() {
  const m = model(), fi = finish(), b = BANDS[S.band], bc = bandCol(), fc = FACES[S.face];
  const comps = S.comps.slice(0, fc.slots).map(id => COMPS.find(c => c.id === id).nome).join(', ') || 'nenhuma';
  return [
    ['Modelo', m.nome], ['Tamanho', `${S.size} mm`], ['Caixa', `${MATERIALS[fi.mat].nome} ${fi.nome}`],
    ['Pulseira', `${b.nome}, ${bc.nome}`], ['Mostrador', `${fc.nome}, ${FACE_COLORS.find(c => c.id === S.faceColor).nome}`], ['Complicações', comps]
  ];
}
function waLink() {
  const rows = summaryText().map(([k, v]) => `• ${k}: ${v}`).join('\n');
  const t = `${WHATSAPP_INTRO}\n\n${rows}\n\nValor inicial do modelo no site: ${model().from}. Pode confirmar o preço final e a disponibilidade?`;
  return `https://wa.me/${(WHATSAPP_NUMBER || '').replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
}
function stepSummary() {
  const f = document.createDocumentFragment();
  f.append(head(5, 'Seu Apple Watch', 'Confira a configuração e peça pelo WhatsApp.'));
  const g = el('section', 'grp'); const list = el('dl', 'sum');
  const stepOf = { Modelo: 0, Tamanho: 0, Caixa: 1, Pulseira: 2, Mostrador: 3, 'Complicações': 3 };
  for (const [k, v] of summaryText()) { const r = el('div', 'srow'); r.innerHTML = `<dt>${k}</dt><dd>${v}</dd>`; const e = el('button', 'edit', 'Editar'); e.type = 'button'; e.onclick = () => go(stepOf[k]); r.append(e); list.append(r); }
  g.append(list); f.append(g);
  const pr = el('div', 'sumprice', `<span>Valor inicial do modelo</span><b>a partir de ${model().from}</b><small>Preço exibido em apple.com/br para o ${model().curto}. O valor final varia com tamanho, material e pulseira, e é confirmado no pedido.</small>`);
  f.append(pr);
  const cta = el('div', 'cta');
  const wa = el('a', 'solid big', 'Pedir pelo WhatsApp'); wa.href = waLink(); wa.target = '_blank'; wa.rel = 'noopener'; wa.id = 'wa';
  const cp = el('button', 'ghost big', 'Copiar configuração'); cp.type = 'button';
  cp.onclick = async () => { const txt = summaryText().map(([k, v]) => `${k}: ${v}`).join('\n'); try { await navigator.clipboard.writeText(txt); cp.textContent = 'Copiado'; } catch { cp.textContent = 'Não foi possível copiar'; } setTimeout(() => cp.textContent = 'Copiar configuração', 1800); };
  cta.append(wa, cp); f.append(cta);
  return f;
}
const RENDER = [stepModel, stepCase, stepBand, stepFace, stepSummary];

function render(animate = false) {
  const keep = body.scrollTop;
  body.replaceChildren(RENDER[S.step]());
  const lg = el('p', 'legal legal-m', 'Conceito de design, sem vínculo oficial com a Apple. Marcas e imagens pertencem aos titulares.'); body.append(lg);
  body.scrollTop = animate ? 0 : keep;
  if (animate && !reduced) gsap.fromTo(body.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out' });
  document.querySelectorAll('#steps button').forEach((b, i) => { b.classList.toggle('on', i === S.step); b.classList.toggle('done', i < S.step); b.setAttribute('aria-current', i === S.step ? 'step' : 'false'); });
  const ab=document.querySelector('#steps button.on'); if (ab) { const n=$('#steps'); n.scrollTo({left: ab.offsetLeft - n.clientWidth/2 + ab.clientWidth/2, behavior: 'smooth'}); }
  $('#btnBack').style.visibility = S.step === 0 ? 'hidden' : 'visible';
  const last = S.step === STEPS.length - 1; $('#btnNext').textContent = last ? 'Recomeçar' : 'Continuar';
  document.body.dataset.step = S.step;
}
function go(i) { S.step = Math.max(0, Math.min(STEPS.length - 1, i)); render(true); }

function buildSteps() {
  const n = $('#steps');
  STEPS.forEach((t, i) => { const b = el('button', '', `<b>${i + 1}</b><span>${t}</span>`); b.type = 'button'; b.onclick = () => go(i); n.append(b); });
  $('#sumTop').onclick = () => go(4);
  $('#btnBack').onclick = () => go(S.step - 1);
  $('#btnNext').onclick = () => { if (S.step === STEPS.length - 1) go(0); else go(S.step + 1); };
}

// ---------- start ----------
async function start() {
  buildSteps();
  try { await Promise.all([document.fonts.load('600 40px Inter'), document.fonts.load('700 40px Inter'), document.fonts.load('500 20px Inter')]); } catch (e) {}
  stage = new WatchStage($('#gl'));
  stage.apply(cfg()); caption(); tint(); render(true);
  window.__aw = { stage, S, go, setModel, setSize, push, render, cfg, bandCol, ready: false };
  stage.onReady = () => {
    window.__aw.ready = true;
    setTimeout(() => { document.body.classList.remove('loading'); }, 450);
    stage.warm(cfg());
  };
}
start();
