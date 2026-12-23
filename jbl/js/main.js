import * as THREE from 'three';
import { createScene } from './scene.js';
import { Engine, TRACKS } from './audio.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
document.documentElement.classList.toggle('reduced', reduced);

/* ---------- rolagem ---------- */
let lenis = null;
if (!reduced && window.Lenis) lenis = new window.Lenis({ lerp: 0.11 });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t); else t.scrollIntoView();
}));

/* ---------- áudio e interface ---------- */
const audio = new Engine();
let shakeOn = !reduced;

const volume = $('#volume-range');
const ui = () => {
  document.body.classList.toggle('playing', audio.playing);
  $$('[data-act="play"]').forEach(b => {
    b.setAttribute('aria-pressed', audio.playing);
    $('.lbl', b).textContent = audio.playing ? 'pausar' : b.dataset.idle;
  });
  $$('[data-act="mute"]').forEach(b => {
    b.setAttribute('aria-pressed', audio.muted);
    $('.lbl', b).textContent = audio.muted ? 'sem som' : 'mudo';
  });
  $$('[data-act="shake"]').forEach(b => {
    b.setAttribute('aria-pressed', shakeOn);
    $('.lbl', b).textContent = shakeOn ? 'tremor ligado' : 'tremor desligado';
  });
  const bb = $('#boost');
  bb.setAttribute('aria-pressed', audio.boost);
  $('.state', bb).textContent = audio.boost ? 'ligado' : 'desligado';
  volume.value = Math.round(audio.volume * 100);
  volume.style.setProperty('--v', volume.value + '%');
  $('#volume-out').textContent = audio.muted ? 'mudo' : volume.value + '%';
  $$('.track').forEach((b, i) => b.setAttribute('aria-pressed', !audio.fileName && i === audio.track));
};
audio.onChange(ui);

$$('[data-act="play"]').forEach(b => b.addEventListener('click', () => audio.toggle()));
$$('[data-act="mute"]').forEach(b => b.addEventListener('click', () => audio.setMuted(!audio.muted)));
$$('[data-act="shake"]').forEach(b => b.addEventListener('click', () => { shakeOn = !shakeOn; ui(); }));
$('#boost').addEventListener('click', () => audio.setBoost(!audio.boost));
volume.addEventListener('input', () => audio.setVolume(volume.value / 100));
$$('.track').forEach((b, i) => b.addEventListener('click', () => {
  if (audio.playing && !audio.fileName && audio.track === i) audio.pause(); else audio.select(i);
}));
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  const msg = $('#file-msg');
  msg.textContent = 'o arquivo fica só no seu computador.';
  try { await audio.loadFile(f); }
  catch { msg.textContent = 'não consegui tocar esse arquivo. tente mp3, wav ou ogg.'; }
  e.target.value = '';
});
document.addEventListener('keydown', e => {
  if (e.target.closest('input, button, a, label')) return;
  if (e.code === 'Space' && audio.ctx) { e.preventDefault(); audio.toggle(); }
  if (e.key === 'm' || e.key === 'M') audio.setMuted(!audio.muted);
});
motionQuery.addEventListener('change', e => {
  reduced = e.matches;
  if (reduced) { shakeOn = false; lenis?.destroy(); lenis = null; }
  document.documentElement.classList.toggle('reduced', reduced);
  ui();
});

/* ---------- modo de luz ---------- */
const lightColor = new THREE.Color('#ff3300');
let pickColor = new THREE.Color('#ff3300');
let pattern = 'pulso';
let cycle = false;
function chooseColor(hex, btn) {
  pickColor = new THREE.Color(hex);
  cycle = false;
  $$('.swatch').forEach(s => s.setAttribute('aria-pressed', s === btn));
  $('#cycle').setAttribute('aria-pressed', 'false');
  document.documentElement.style.setProperty('--light', hex);
}
$$('.swatch[data-color]').forEach(b => b.addEventListener('click', () => chooseColor(b.dataset.color, b)));
$('#custom').addEventListener('input', e => chooseColor(e.target.value, null));
$('#cycle').addEventListener('click', () => {
  cycle = !cycle;
  $('#cycle').setAttribute('aria-pressed', cycle);
  if (cycle) $$('.swatch').forEach(s => s.setAttribute('aria-pressed', 'false'));
});
$$('.pattern').forEach(b => b.addEventListener('click', () => {
  pattern = b.dataset.pattern;
  $$('.pattern').forEach(o => o.setAttribute('aria-pressed', o === b));
}));
ui();

/* ---------- câmera guiada pelo scroll ----------
   a caixa fica sempre no centro: cada pose só diz o ângulo e quanto da altura da tela ela ocupa */
const POSE = {
  hero:   { theta: 0.42,  phi: 1.50, fill: 0.76, grid: 1,    dark: 0, sway: 1 },
  volume: { theta: -0.16, phi: 1.53, fill: 0.78, grid: 1,    dark: 0, sway: 0.6 },
  d0:     { theta: 0.30,  phi: 1.56, fill: 0.86, grid: 0.06, dark: 0, sway: 0.4, mag: 2.3, w0: 1 },
  d1:     { theta: -0.48, phi: 1.30, fill: 0.86, grid: 0.06, dark: 0, sway: 0.3, mag: 2.9, w1: 1 },
  d2:     { theta: 0.14,  phi: 0.66, fill: 0.72, grid: 1,    dark: 0, sway: 0.3, mag: 2.6, w2: 1 },
  d3:     { theta: 2.20,  phi: 1.40, fill: 0.80, grid: 1,    dark: 0, sway: 0.3, mag: 2.7, w3: 1 },
  d4:     { theta: 3.45,  phi: 1.44, fill: 0.80, grid: 1,    dark: 0, sway: 0.3 },
  luz:    { theta: 5.87,  phi: 1.52, fill: 0.78, grid: 0.55, dark: 1, sway: 0.8 },
  f0:     { theta: 7.10,  phi: 1.48, fill: 0.74, grid: 1,    dark: 0, sway: 0.5 },
  f1:     { theta: 5.45,  phi: 1.48, fill: 0.74, grid: 1,    dark: 0, sway: 0.5 },
  fim:    { theta: 6.62,  phi: 1.50, fill: 0.72, grid: 1,    dark: 0, sway: 1 },
};
// visita guiada: mag aproxima a câmera e w0..w3 escolhem o ponto que vai para o centro
for (const p of Object.values(POSE)) Object.assign(p, { mag: 1, w0: 0, w1: 0, w2: 0, w3: 0, ...p });
const FIELDS = ['theta', 'phi', 'fill', 'grid', 'dark', 'sway', 'mag', 'w0', 'w1', 'w2', 'w3'];
const view = { ...POSE.hero };
const goal = { ...POSE.hero };

const SECTIONS = [
  { id: 'inicio', poses: ['hero'] },
  { id: 'som', poses: ['volume'] },
  { id: 'detalhes', poses: ['d0', 'd1', 'd2', 'd3', 'd4'], stepped: true },
  { id: 'luz', poses: ['luz'] },
  { id: 'ficha', poses: ['f0', 'f1'], stepped: true },
  { id: 'fim', poses: ['fim'] },
];
let stops = [];
function layout() {
  const vh = window.innerHeight;
  stops = [];
  for (const s of SECTIONS) {
    const el = document.getElementById(s.id);
    s.top = el.offsetTop; s.height = el.offsetHeight;
    if (s.stepped) {
      const span = s.height / s.poses.length;
      s.poses.forEach((p, i) => stops.push(
        { y: s.top + span * i - (i ? span * 0.18 : 0), pose: POSE[p] },
        { y: s.top + span * i + span * 0.22, pose: POSE[p] }));
    } else {
      stops.push({ y: s.top, pose: POSE[s.poses[0]] }, { y: s.top + Math.max(0, s.height - vh), pose: POSE[s.poses[0]] });
    }
  }
}
const ease = t => t * t * (3 - 2 * t);
function poseAt(y, out) {
  let i = 0;
  while (i < stops.length - 1 && stops[i + 1].y <= y) i++;
  const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
  const t = a === b || b.y === a.y ? 0 : ease(Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))));
  for (const k of FIELDS) out[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * t;
}

// qual bloco de texto está nos cantos agora
const panels = $$('.panel');
let current = panels[0], section = SECTIONS[0], step = 0;
function updatePanel() {
  const y = window.scrollY + window.innerHeight * 0.5;
  section = SECTIONS.findLast(s => y >= s.top) || SECTIONS[0];
  step = Math.min(section.poses.length - 1, Math.max(0, Math.floor((y - section.top) / (section.height / section.poses.length))));
  const next = panels.find(p => p.dataset.for === section.id && +(p.dataset.step || 0) === step);
  if (next && next !== current) {
    current.classList.remove('on');
    next.classList.add('on');
    current = next;
  }
}

/* ---------- cena ---------- */
const canvas = $('#gl');
const loading = $('#loading');
let stage = null;
createScene(canvas, p => { loading.textContent = `carregando a caixa ${Math.round(p * 100)}%`; })
  .then(s => { stage = s; loading.remove(); document.body.classList.add('loaded'); layout(); poseAt(window.scrollY, view); })
  .catch(err => { console.error(err); loading.textContent = 'não foi possível carregar o 3d neste navegador. o player continua funcionando.'; });

window.addEventListener('resize', () => { stage?.resize(); layout(); });
window.addEventListener('load', layout);
document.fonts?.ready.then(layout);
layout();

/* ---------- loop ---------- */
const pointer = { x: 0, y: 0 }, pointerT = { x: 0, y: 0 };
window.addEventListener('pointermove', e => {
  pointerT.x = e.clientX / window.innerWidth - 0.5;
  pointerT.y = e.clientY / window.innerHeight - 0.5;
}, { passive: true });

const shaken = [canvas, $('#ui')];
const spectrum = $('#spectrum'), sctx = spectrum.getContext('2d');
const meter = $('#meter-fill');
const spot = $('#spot'), spotLine = $('#spot-line'), spotDot = $('#spot-dot');
const hsl = new THREE.Color();
const shake = { x: 0, y: 0 };
// enquanto o mouse se move sobre um botão, o tremor alivia para não atrapalhar o clique
let aimedAt = -1e4, damp = 1;
document.addEventListener('pointermove', e => { aimedAt = e.target.closest('button, a, input, label') ? performance.now() : -1e4; }, { passive: true });
let trauma = 0, last = performance.now(), time = 0, shaking = false;
let frames = 0;

function drawSpectrum() {
  const w = spectrum.width, h = spectrum.height, n = 36;
  sctx.clearRect(0, 0, w, h);
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    // escala logarítmica para o grave ocupar mais barras
    const bin = Math.floor(Math.pow(460, i / n)) + 1;
    const v = audio.playing && audio.freq ? audio.freq[bin] / 255 : 0;
    const bh = Math.max(3, Math.pow(v, 2.2) * h);
    sctx.fillStyle = i < 9 ? '#ffd2b5' : '#fff7f2';
    sctx.fillRect(i * bw + 1, h - bh, bw - 3, bh);
  }
}

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (document.hidden) return;
  time += dt;
  lenis?.raf(t);

  const a = audio.analyse(dt, time);
  const vol = audio.muted ? 0 : audio.volume;
  const gain = audio.muted ? 0.3 : (0.3 + 0.7 * audio.volume) * (audio.boost ? 1.22 : 1);

  // tremor: proporcional ao grave medido, ao volume e ao realce
  const power = shakeOn && !reduced ? Math.pow(vol, 1.3) * (audio.boost ? 1.75 : 1) : 0;
  if (a.kick) trauma = Math.min(1, trauma + 0.75);
  trauma *= Math.exp(-dt / 0.1);
  damp += ((t - aimedAt < 900 ? 0.15 : 1) - damp) * (1 - Math.exp(-dt / 0.07));
  const amp = (trauma * 8 + Math.pow(a.bass, 3) * 3.5) * power * damp;
  if (amp > 0.15) {
    shake.x = Math.sin(time * 83) * amp * 0.7;
    shake.y = (Math.sin(time * 61 + 1.3) * 0.7 + Math.sin(time * 113) * 0.3) * amp;
    const rot = Math.sin(time * 47) * amp * 0.018;
    shaken.forEach(el => {
      const zoom = el === canvas ? ` scale(${1 + amp * 0.0022}) rotate(${rot}deg)` : '';
      el.style.transform = `translate3d(${shake.x.toFixed(2)}px, ${shake.y.toFixed(2)}px, 0)${zoom}`;
    });
    shaking = true;
  } else if (shaking) {
    shake.x = shake.y = 0;
    shaken.forEach(el => { el.style.transform = ''; });
    shaking = false;
  }
  meter.style.transform = `scaleX(${Math.min(1, amp / 14).toFixed(3)})`;

  if (cycle) {
    hsl.setHSL((time / 14) % 1, 1, 0.5);
    lightColor.copy(hsl);
  } else lightColor.copy(pickColor);

  updatePanel();
  if (section.id === 'som') drawSpectrum();

  if (!stage) return;

  poseAt(window.scrollY, goal);
  const k = reduced ? 1 : 1 - Math.exp(-dt / 0.16);
  for (const p of FIELDS) view[p] += (goal[p] - view[p]) * k;
  pointer.x += (pointerT.x - pointer.x) * 0.05;
  pointer.y += (pointerT.y - pointer.y) * 0.05;

  stage.frame({
    dt, time, bass: a.bass, mid: a.mid, high: a.high, kick: a.kick, gain, view, lightColor, pattern, reduced, shake,
    pointer: reduced ? { x: 0, y: 0 } : pointer,
    idle: audio.playing || reduced ? 0 : Math.sin(time * 1.4) * 0.12,
  });
  frames++;

  // hotspot da visita guiada: liga o texto do canto inferior esquerdo ao ponto na caixa
  const showSpot = section.id === 'detalhes' && step < 4;   // o último passo não aponta um lugar específico
  spot.classList.toggle('on', showSpot);
  if (showSpot) {
    const p = stage.project(step);
    const col = current.firstElementChild;
    const y0 = col.offsetTop + 12;
    // o trecho vertical passa ao lado da caixa; só a ponta final entra nela
    const x0 = Math.min(p.x - 24, (window.innerWidth - stage.box().w) / 2 - 22);
    const w = col.querySelector('h3').offsetWidth;
    spotDot.setAttribute('transform', `translate(${p.x} ${p.y})`);
    spotLine.setAttribute('d', `M${col.offsetLeft + w + 16} ${y0} L${x0} ${y0} L${x0} ${p.y} L${p.x} ${p.y}`);
  }
}
requestAnimationFrame(loop);

// gancho usado apenas para verificação local
window.__jbl = { audio, ready: () => !!stage, frames: () => frames, info: () => stage?.info(), box: () => stage?.box() };
