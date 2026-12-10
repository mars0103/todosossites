import * as THREE from 'three';
import { PROFILE } from './js/profile.js';
import { createWorld, SUN_DIR } from './js/world.js';
import { createBottle, PART_INFO, drawLogo } from './js/bottle.js';
import { createGlass, LAYERS } from './js/glass.js';
import { createPost } from './js/post.js';
import { createSlices } from './js/slices.js';
import { createCine } from './js/cine.js';
import { Notes, scramble } from './js/hud.js';

const qs = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const mobile = innerWidth < 760 || (coarse && innerWidth < 1000) || qs.has('mobile');
const NOADAPT = qs.has('noadapt');
const sm = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const win = (p, a, b, f) => sm(p, a, a + f) * (1 - sm(p, b - f, b));
const bell = (p, c, s) => Math.exp(-(((p - c) / s) ** 2));

const B = new THREE.Vector3(0, 6, -12);
const CHAPTERS = [
  { n: '01', t: 'A garrafa', p: 0.0, s: 0, short: 'A garrafa' },
  { n: '02', t: 'Anatomia', p: 0.39, s: 0.35, short: 'Anatomia' },
  { n: '03', t: 'Mergulho <em>no líquido</em>', p: 0.6, s: 0.585, short: 'Mergulho' },
  { n: '04', t: 'O <em>servir</em>', p: 0.7, s: 0.685, short: 'O servir' },
  { n: '05', t: "L'ora dello <em>Spritz</em>", p: 0.93, s: 0.885, short: 'A hora' },
];
const mapP = g => clamp(g / 0.785, 0, 1) * 0.915;

/* ---------------- preloader ---------------- */
const preSvg = $('#pre-bottle');
const pre = (() => {
  const S = 19.6, cx = 60, H = 296;
  const pts = []; PROFILE.body.forEach(([z, r]) => pts.push([cx + r * S, H - z * S]));
  pts.push([cx + 0.745 * S, H - 14.3 * S], [cx + 0.745 * S, H - 14.75 * S], [cx - 0.745 * S, H - 14.75 * S], [cx - 0.745 * S, H - 14.3 * S]);
  PROFILE.body.slice().reverse().forEach(([z, r]) => pts.push([cx - r * S, H - z * S]));
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + 'Z';
  preSvg.innerHTML = `<defs><clipPath id="pc"><path d="${d}"/></clipPath><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd21f"/><stop offset=".25" stop-color="#ff8a2b"/><stop offset="1" stop-color="#e8310a"/></linearGradient></defs>
  <path d="${d}" fill="rgba(255,255,255,.14)"/><g clip-path="url(#pc)"><path id="pw" fill="url(#pg)" d=""/></g><path d="${d}" fill="none" stroke="#fff" stroke-width="1.6"/>
  <rect x="${cx - 0.745 * S}" y="${H - 14.75 * S}" width="${1.49 * S}" height="${1.1 * S}" fill="#14204A" opacity=".9"/>`;
  const pw = $('#pw'); let shown = 0;
  return {
    set(p, t) {
      shown = p; const y = 296 - (296 - 84) * p; let s = `M0,300 L0,${y}`;
      for (let x = 0; x <= 120; x += 6) s += ` L${x},${(y + Math.sin(x * 0.12 + t * 4) * 2.2).toFixed(1)}`; s += ' L120,300Z'; pw.setAttribute('d', s);
      $('#pre-n').textContent = String(Math.round(p * 100)).padStart(3, '0');
    },
  };
})();

const loadState = { img: 0, fonts: 0, build: 0, shader: 0, cine: 0 };
let preT = 0, preRAF;
const t0 = performance.now(); const minT = reduce ? 600 : 2600;
function prePaint() {
  const real = (loadState.img * 0.1 + loadState.fonts * 0.1 + loadState.cine * 0.2 + loadState.build * 0.3 + loadState.shader * 0.3);
  const time = clamp((performance.now() - t0) / minT, 0, 1);
  const p = Math.min(real, time * (real > 0.98 ? 1 : 0.92)); preT = (performance.now() - t0) / 1000;
  pre.set(Math.max(p, 0), preT); if (!pre.done) preRAF = requestAnimationFrame(prePaint);
  return p;
}
prePaint();

/* ---------------- assets ---------------- */
const img = new Image(); img.src = 'assets/aperol-photo.jpg';
await new Promise(r => { img.onload = r; img.onerror = r; }); loadState.img = 1;
try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]); await Promise.race([Promise.all(['700 20px "Space Grotesk"', '600 20px "Space Grotesk"', '500 20px "Space Grotesk"', '400 20px "Space Grotesk"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
loadState.fonts = 1;
await new Promise(r => requestAnimationFrame(r));

/* ---------------- renderer ---------------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
const TM = { none: THREE.NoToneMapping, aces: THREE.ACESFilmicToneMapping, cineon: THREE.CineonToneMapping, linear: THREE.LinearToneMapping, reinhard: THREE.ReinhardToneMapping, agx: THREE.AgXToneMapping }; renderer.toneMapping = TM[qs.get('tm') || 'linear']; const EXPO = +(qs.get('ex') || 1.0);
renderer.setClearColor(0x0a3fb0);
canvas.addEventListener('webglcontextlost', e => e.preventDefault());
let qLevel = 0; const Q = [1, 0.85, 0.7, 0.55];
const prCap = () => Math.min(devicePixelRatio || 1, mobile ? 1.5 : innerWidth > 1800 ? 1.5 : 2) * (qs.has('lowres') ? 0.6 : 1);
let W = innerWidth, H = innerHeight, PR = prCap() * Q[qLevel];
renderer.setPixelRatio(PR); renderer.setSize(W, H, false);

const world = createWorld({ renderer, mobile, B });
const { scene } = world;
const slices = createSlices({ mobile, B }); scene.add(slices.group);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.02, 3000);
const bottle = createBottle({ img, mobile }); bottle.root.position.copy(B); scene.add(bottle.root);
drawLogo(img, $('#logo'));
const glass = createGlass({ mobile }); glass.root.position.set(B.x, B.y - 1.5, B.z); glass.root.visible = false; scene.add(glass.root);
const podium = new THREE.Mesh(new THREE.BoxGeometry(9, 10, 9), new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.45, metalness: 0, envMapIntensity: 0.6 }));
podium.rotation.y = Math.PI / 4; podium.position.set(B.x, B.y - 6.5, B.z); podium.visible = false; scene.add(podium);
const panelTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); const g = x.createRadialGradient(256, 270, 20, 256, 270, 330); g.addColorStop(0, '#2a6df0'); g.addColorStop(0.45, '#0d3fb8'); g.addColorStop(1, '#041659'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const panel = new THREE.Mesh(new THREE.PlaneGeometry(34, 20), new THREE.MeshBasicMaterial({ map: panelTex, fog: false, toneMapped: false })); panel.position.set(B.x, B.y - 0.2, B.z - 2.6); panel.visible = false; scene.add(panel);
loadState.build = 1;
const cine = await createCine({ onProgress: v => { loadState.cine = v; } }); loadState.cine = 1;
const post = createPost(renderer, scene, camera, { mobile, w: W, h: H, pr: PR }, { overlay: [cine.scene, cine.camera] });
world.setPixelScale(H * PR * 0.5 / Math.tan(THREE.MathUtils.degToRad(20)) * 0.5);
loadState.shader = 0.5;
camera.position.set(-6, 16, 32); camera.lookAt(0, 5, -12);
try { await renderer.compileAsync(scene, camera); } catch (e) { try { renderer.compile(scene, camera); } catch (e2) {} }
loadState.shader = 1;

/* ---------------- camara: spline CatmullRom + nós de scroll ---------------- */
const KN = [
  // p,   posicao,            alvo
  [0.00, [0, 5.4, -6.4], [0, 6.1, -12]],
  [0.09, [0.8, 5.6, -6.5], [0, 6.0, -12]],
  [0.14, [0.7, 5.7, -9.6], [0, 5.65, -12]],
  [0.19, [-0.9, 6.4, -9.9], [0, 6.35, -12]],
  [0.24, [-1.8, 4.0, -8.4], [0, 6.4, -12]],
  [0.29, [0, 6.0, -6.4], [0, 6.0, -12]],
  [0.35, [0, 6.2, -5.5], [0, 6.2, -12]],
  [0.42, [0, 6.5, -2.0], [0, 6.45, -12]],
  [0.50, [0, 6.35, -0.4], [0, 6.35, -12]],
  [0.60, [0, 6.35, -0.4], [0, 6.35, -12]],
  [0.63, [0.2, 6.3, -4.0], [0, 6.4, -12]],
  [0.68, [0, 6.7, -7.0], [0, 6.6, -12]],
  [0.715, [0, 6.6, -11.0], [0, 7.5, -12.5]],
  [0.755, [0.4, 7.8, -12.4], [0.4, 11, -12]],
  [0.785, [0, 6.2, -9.5], [0, 6, -12]],
  [0.815, [0.6, 6.4, -4.6], [0, 6.0, -12]],
  [0.915, [0.9, 6.4, -4.4], [0, 6.0, -12]],
  [0.955, [-0.8, 3.2, 5.2], [0, 5.6, -12]],
  [1.00, [0.4, 3.0, 6.4], [0, 5.9, -12]],
];
const posC = new THREE.CatmullRomCurve3(KN.map(k => new THREE.Vector3(...k[1])), false, 'centripetal');
const lookC = new THREE.CatmullRomCurve3(KN.map(k => new THREE.Vector3(...k[2])), false, 'centripetal');
function knotU(p) {
  for (let i = 1; i < KN.length; i++) if (p <= KN[i][0]) { const a = KN[i - 1][0], b = KN[i][0]; let f = (p - a) / (b - a); f = lerp(f, f * f * (3 - 2 * f), 0.55); return (i - 1 + f) / (KN.length - 1); }
  return 1;
}

/* ---------------- estado ---------------- */
const S = { target: 0, p: 0, vel: 0, yawUser: 0, yawVel: 0, dragging: false, moved: 0, mx: 0, my: 0, smx: 0, smy: 0, assemble: 1, asmT: 1, pour: 0, pouring: false, focus: null, focusT: 0, hover: null, down: false, sound: false, lastLayer: 0, menu: false };
const focusPos = new THREE.Vector3(), focusLook = new THREE.Vector3();

/* ---------------- scroll ---------------- */
gsap.registerPlugin(ScrollTrigger);
const lenis = new Lenis({ lerp: reduce ? 1 : 0.1, smoothWheel: !reduce, wheelMultiplier: 0.85 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
ScrollTrigger.create({ trigger: '#scroller', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { S.target = s.progress; } });
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
const goP = (p, dur = 2.4) => lenis.scrollTo(p * maxScroll(), { duration: reduce ? 0.01 : dur, easing: t => 1 - Math.pow(1 - t, 3) });
lenis.stop();

/* ---------------- HUD / anotacoes ---------------- */
const notes = new Notes($('#notes'), $('#lines'));
const tmpV = new THREE.Vector3();
const A = (id) => (out) => bottle.anchorWorld(id, out);
// cristal (coluna fixa a direita, linhas-guia ate o objeto)
const colR = (f, cf) => (W_, H_, bw) => W_ < 760 ? [W_ - bw - 8, H_ * cf] : [W_ * 0.69, H_ * f];
notes.add({ group: 'gelada', title: 'Aperol Aperitivo', sub: 'poco alcolico', anchor: A('label'), pos: colR(0.26, 0.2), delay: 0 });
notes.add({ group: 'gelada', title: '11% vol.', sub: 'leve · cítrico · amargo', anchor: A('liquid'), pos: colR(0.44, 0.33), delay: 120 });
notes.add({ group: 'gelada', title: 'Receita original de 1919', sub: 'Ricetta originale', anchor: A('neckLabel'), pos: colR(0.13, 0.12), delay: 240 });
notes.add({ group: 'gelada', title: 'Barbieri · Pádua', sub: 'Itália · 700 ml', anchor: A('base'), pos: colR(0.7, 0.62), delay: 360 });
// anatomia
const partNotes = {};
// liquido: ancoras relativas a camera
[['Laranja amarga', 'Citrus aurantium', -1.9, -0.4, 7.5], ['Ruibarbo', 'Rheum', 2.0, -0.7, 8.5], ['Genciana', 'Gentiana lutea', -2.3, -1.5, 9], ['Cinchona', 'a casca do amargo', 2.1, -1.6, 7.8]].forEach(([t, s2, x, y, d], i) => {
  notes.add({ group: 'liquid', cls: 'bot', title: t, sub: s2, anchor: o => { const k = Math.min(1, camera.aspect / 1.4); return o.set(x * k + Math.sin(clock.t * 0.4 + i) * 0.2, y + Math.cos(clock.t * 0.3 + i * 2) * 0.18, -d).applyMatrix4(camera.matrixWorld); }, dx: 120, dy: i < 2 ? 20 : 70, side: i % 2 ? 1 : -1, minY: H > 600 ? 330 : 280, delay: i * 140 });
});
// spritz
LAYERS.forEach((L, i) => notes.add({ group: 'ly' + i, cls: 'dark', n: String(L.parts), title: L.name, sub: i === 0 ? '3 partes · borbulhante' : i === 1 ? '2 partes · laranja amarga' : '1 parte · leveza', anchor: o => glass.anchorLayer(i, o), dx: 170, dy: i === 1 ? -10 : i === 0 ? 50 : -60, side: -1 }));
notes.add({ group: 'spfix', title: 'Fatia de laranja', sub: 'o toque final', anchor: o => glass.root.localToWorld(o.set(0.75, 3.0, 0.1)), dx: 150, dy: -50, side: 1, delay: 100 });
notes.add({ group: 'spfix', title: 'Gelo', sub: 'cubos cheios', anchor: o => glass.root.localToWorld(o.set(-0.1, 1.75, 0.2)), dx: 120, dy: 100, side: 1, delay: 200 });

/* anatomia: pontos numerados + cartao unico */
const NSs = 'http://www.w3.org/2000/svg';
const aline = document.createElementNS(NSs, 'path'); aline.setAttribute('class', 'nline'); $('#lines').appendChild(aline);
const acard = $('#acard'), acN = $('#ac-n'), acT = $('#ac-t'), acD = $('#ac-d');
const dots = PART_INFO.map(pi => { const b = document.createElement('button'); b.className = 'pdot'; b.textContent = pi.n; b.setAttribute('aria-label', pi.name); b.dataset.cursor = 'ver'; b.addEventListener('pointerenter', () => setHover(pi.id)); b.addEventListener('pointerleave', () => setHover(null)); b.addEventListener('click', () => selectPart(pi.id)); $('#notes').appendChild(b); return b; });
const acV = new THREE.Vector3(); let lastAct = null;
function anatomyUI(p, e, W, H, camera) {
  const aw = sm(e, 0.3, 0.8) * sm(p, 0.43, 0.48) * (1 - sm(p, 0.605, 0.625));
  const seq = clamp(Math.floor(((p - 0.5) / 0.1) * 7), 0, 6);
  const act = S.focus || (S.hover && S.hover !== 'x' ? S.hover : null) || PART_INFO[seq].id;
  const vis = aw > 0.02; const mob = W < 760;
  acard.style.visibility = vis ? 'visible' : 'hidden'; acard.style.opacity = aw.toFixed(3); aline.style.opacity = vis && !mob ? aw : 0;
  PART_INFO.forEach((pi, i) => {
    const d = dots[i]; d.style.visibility = vis ? 'visible' : 'hidden'; d.style.pointerEvents = vis ? 'auto' : 'none'; d.style.opacity = aw.toFixed(3);
    const part = bottle.parts[pi.id]; acV.set(0, pi.id === 'bodyGlass' ? -0.95 : pi.id === 'label' ? part.anchor.y + 0.1 : part.anchor.y, 0); part.group.localToWorld(acV); acV.project(camera);
    const x = (acV.x * 0.5 + 0.5) * W, y = (-acV.y * 0.5 + 0.5) * H; d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` + (pi.id === act ? ' scale(1.25)' : ''); d.classList.toggle('on', pi.id === act);
    if (pi.id === act) { acard._ax = x; acard._ay = y; }
  });
  if (act !== lastAct) { lastAct = act; const pi = PART_INFO.find(q => q.id === act); acN.textContent = pi.n; scramble(acT, pi.name, 380); acD.textContent = pi.text;
    $$('#parts li').forEach(l => l.classList.toggle('on', l.dataset.id === act)); }
  if (vis) {
    if (mob) { acard.style.transform = ''; }
    else { const cw = acard.offsetWidth, ch = acard.offsetHeight; const side = (acard._ax < W * 0.5 ? 1 : 1); let bx = acard._ax + 110, by = acard._ay - ch / 2; bx = Math.min(bx, W - cw - 28); by = clamp(by, 84, H - ch - 84);
      acard.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`; aline.setAttribute('d', `M${(acard._ax + 14).toFixed(1)},${acard._ay.toFixed(1)} L${bx.toFixed(1)},${(by + ch / 2).toFixed(1)}`); }
  }
}

/* lista de pecas */
const partsUl = $('#parts');
PART_INFO.forEach(pi => { const li = document.createElement('li'); li.dataset.id = pi.id; li.dataset.cursor = 'ver'; li.innerHTML = `<i>${pi.n}</i><span>${pi.name}</span>`; li.addEventListener('pointerenter', () => setHover(pi.id)); li.addEventListener('pointerleave', () => setHover(null)); li.addEventListener('click', () => selectPart(pi.id)); partsUl.appendChild(li); });

function setHover(id) {
  if (S.focus) return; if (S.hover === id) return; S.hover = id; bottle.setHover(id);
  if (id) audio.clink(0.35, id);
}
function selectPart(id) {
  if (S.assemble < 0.5) { S.assemble = 1; updateAsmBtn(); }
  S.focus = id; S.hover = id; bottle.setHover(id);
  $('#unfocus').classList.add('show'); audio.clink(0.7, id);
}
function clearFocus() { S.focus = null; S.hover = null; bottle.setHover(null); $('#unfocus').classList.remove('show'); }
$('#unfocus').addEventListener('click', clearFocus);
function updateAsmBtn() { $('#asm-t').textContent = S.assemble > 0.5 ? 'Montar' : 'Desmontar'; }
$('#asm').addEventListener('click', () => { S.assemble = S.assemble > 0.5 ? 0 : 1; if (S.assemble < 0.5 && S.focus) clearFocus(); updateAsmBtn(); audio.clink(0.8, 'asm'); });

/* ---------------- audio ---------------- */
const audio = (() => {
  let ctx, master, pad, noise, on = false;
  const init = () => {
    if (ctx) return; ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4; lp.connect(master);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 320; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    [146.83, 220, 293.66, 369.99, 440, 554.37].forEach((f, i) => { for (const dt of [-7, 6]) { const o = ctx.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = dt; const g = ctx.createGain(); g.gain.value = 0.05 / (1 + i * 0.35); o.connect(g); g.connect(lp); o.start(); } });
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = 0.97 * l + 0.03 * (Math.random() * 2 - 1); d[i] = l * 3; }
    noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 420; const ng = ctx.createGain(); ng.gain.value = 0.35; noise.connect(nf); nf.connect(ng); ng.connect(master);
    const l2 = ctx.createOscillator(), lg2 = ctx.createGain(); l2.frequency.value = 0.11; lg2.gain.value = 0.18; l2.connect(lg2); lg2.connect(ng.gain); l2.start(); noise.start();
  };
  return {
    toggle() { init(); on = !on; if (ctx.state === 'suspended') ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(on ? 0.5 : 0, ctx.currentTime + 1.2); return on; },
    clink(v = 0.5, seed = '') {
      if (!on || !ctx) return; const t = ctx.currentTime; const base = 1800 + ((String(seed).length * 211) % 900) + Math.random() * 300;
      [1, 1.5, 2.01, 2.76].forEach((m, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = base * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08 * v / (i + 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5 + 0.5 / (i + 1)); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.2); });
    },
    tinkle() { if (!on) return; for (let i = 0; i < 3; i++) setTimeout(() => this.clink(0.4, 'ice' + i), i * 90 + Math.random() * 60); },
    pour(active) { if (!on || !ctx) return; master.gain.setTargetAtTime(active ? 0.62 : 0.5, ctx.currentTime, 0.2); },
  };
})();
const sndBtn = $('#snd');
sndBtn.addEventListener('click', () => { const on = audio.toggle(); S.sound = on; sndBtn.classList.toggle('on', on); sndBtn.setAttribute('aria-pressed', on); $('#snd-t').textContent = on ? 'som on' : 'som off'; setTimeout(() => audio.clink(0.8, 'hi'), 300); });

/* ---------------- menu ---------------- */
const menuEl = $('#menu'), menuList = $('#menu-list');
CHAPTERS.forEach((c, i) => { const li = document.createElement('li'); li.innerHTML = `<a href="#" data-i="${i}" data-cursor="ir"><span>${c.n}</span>${c.t}</a>`; menuList.appendChild(li); li.querySelector('a').addEventListener('click', e => { e.preventDefault(); toggleMenu(false); setTimeout(() => goP(c.p, 2.6), 350); }); });
function toggleMenu(open) {
  S.menu = open = open ?? !S.menu; S.menu = open; menuEl.classList.toggle('open', open); $('#menu-btn').setAttribute('aria-expanded', open); menuEl.setAttribute('aria-hidden', !open);
  gsap.killTweensOf(menuEl); gsap.to(menuEl, { backgroundColor: open ? 'rgba(255,92,26,.86)' : 'rgba(255,92,26,0)', backdropFilter: open ? 'blur(14px)' : 'blur(0px)', duration: 0.6, ease: 'power2.out' });
  const items = menuList.querySelectorAll('a'); if (open) { gsap.fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.05, ease: 'expo.out', delay: 0.1 }); lenis.stop(); } else if (!document.body.classList.contains('loading')) lenis.start();
}
$('#menu-btn').addEventListener('click', () => toggleMenu());
$('#idx').addEventListener('click', e => { e.preventDefault(); toggleMenu(true); });
$('#totop').addEventListener('click', e => { e.preventDefault(); goP(0, 3); });
$('#mark').addEventListener('click', e => { e.preventDefault(); goP(0, 3); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (S.menu) toggleMenu(false); else if (S.focus) clearFocus(); } });

/* ---------------- pointer: parallax, drag, hover, pour ---------------- */
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
const allPartMeshes = Object.values(bottle.parts).flatMap(p => p.meshes);
let inAnatomy = false, inSpritz = false, inTurn = false;
let downX = 0, downY = 0, lastX = 0;
canvas.addEventListener('pointerdown', e => {
  S.down = true; downX = lastX = e.clientX; downY = e.clientY; S.moved = 0;
  if (inSpritz && !S.menu) startPour();
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});
addEventListener('pointerup', e => {
  if (S.down && S.moved < 6 && inAnatomy && !S.menu) { const id = pick(e.clientX, e.clientY); if (id) selectPart(id); else if (S.focus) clearFocus(); }
  S.down = false; S.dragging = false; stopPour();
});
addEventListener('pointermove', e => {
  S.mx = e.clientX / innerWidth * 2 - 1; S.my = e.clientY / innerHeight * 2 - 1;
  cur.tx = e.clientX; cur.ty = e.clientY;
  if (S.down && (inTurn || inAnatomy) && !S.menu && !(e.target.closest && e.target.closest('button,a,li,.note'))) {
    const dx = e.clientX - lastX; lastX = e.clientX; S.moved += Math.abs(dx);
    if (S.moved > 4) { S.dragging = true; S.yawVel = dx * 0.012; S.yawUser += dx * 0.012; }
  }
  if (S.down && inSpritz && !S.menu) { const dxk = e.clientX - lastX; lastX = e.clientX; glass.kick(THREE.MathUtils.clamp(dxk * 0.004, -0.2, 0.2)); }
  if (inAnatomy && !S.down && !S.focus && e.target === canvas) { const id = pick(e.clientX, e.clientY); if (id !== S.hover) setHover(id); }
  else if (inAnatomy && !S.focus && e.target === canvas && S.down) {}
});
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(allPartMeshes, false)[0]; return hit ? hit.object.userData.partId : null;
}
function startPour() { S.pouring = true; $('#pour').classList.add('hold'); audio.pour(true); }
function stopPour() { if (!S.pouring) return; S.pouring = false; $('#pour').classList.remove('hold'); audio.pour(false); }
const pourBtn = $('#pour');
pourBtn.addEventListener('pointerdown', e => { e.preventDefault(); startPour(); pourBtn.setPointerCapture?.(e.pointerId); });
pourBtn.addEventListener('pointerup', stopPour); pourBtn.addEventListener('pointercancel', stopPour); pourBtn.addEventListener('pointerleave', () => { if (!S.down) stopPour(); });
pourBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') startPour(); }); pourBtn.addEventListener('keyup', stopPour);
$('#reset').addEventListener('click', () => { gsap.to(S, { pour: 0, duration: 1.1, ease: 'power2.inOut' }); audio.tinkle(); });

/* cursor */
const cur = { x: -100, y: -100, tx: -100, ty: -100, el: $('#cursor'), t: $('#cursor-t'), label: '', big: false };
if (!coarse) document.documentElement.classList.add('hascursor');
document.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-cursor]'); cur.ui = t ? t.dataset.cursor : ''; });
/* magneticos */
const mags = $$('[data-mag]');
addEventListener('pointermove', e => {
  if (coarse) return;
  for (const el of mags) { const r = el.getBoundingClientRect(); if (!r.width) continue; const cx = r.left + r.width / 2, cy = r.top + r.height / 2; const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy); const R = Math.max(r.width, r.height) * 0.9 + 30; if (d < R) { el.style.translate = `${dx * 0.25}px ${dy * 0.3}px`; el._m = 1; } else if (el._m) { el.style.translate = '0 0'; el._m = 0; } }
});

/* ---------------- resize / visibilidade ---------------- */
let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) last = performance.now(); });
function resize() {
  W = innerWidth; H = innerHeight; PR = prCap() * Q[qLevel]; renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix(); post.setSize(W, H, PR); world.setPixelScale(H * PR * 0.5 / Math.tan(THREE.MathUtils.degToRad(20)) * 0.5);
  ScrollTrigger.refresh();
}
addEventListener('resize', resize); resize();

/* ---------------- loop ---------------- */
const clock = { t: 0 }; let last = performance.now(); let frame = 0, ema = 1 / 60;
const photoEls = $$('.photo').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, f: +el.dataset.fade, cells: [...el.querySelectorAll('.ph')] }));
const chEls = $$('.ch').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, f: +el.dataset.fade, g: !!el.dataset.g, on: false, k: el.querySelector('.kicker') }));
const pctEl = $('#pct'), barEl = $('#barfill'), chn = $('#chn'), cht = $('#cht'), hint = $('#hint');
const asmP = (p) => sm(p, 0.43, 0.495);
const camL = new THREE.Vector3(), camP = new THREE.Vector3(), sunV = new THREE.Vector3(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
let lastLy = -1, lastChap = -1, lastSec = 0;
const wState = {};

function frameFn(now) {
  requestAnimationFrame(frameFn);
  if (!visible) return;
  let dt = Math.min((now - last) / 1000, 0.1); last = now; if (dt <= 0) dt = 1 / 60; clock.t += dt; const t = clock.t;
  frame++; ema = lerp(ema, dt, 0.05);
  // suavizacao do scroll
  const k = reduce ? 1 : 1 - Math.pow(0.0015, dt);
  const pp = S.p; S.p += (S.target - S.p) * k; S.vel = lerp(S.vel, (S.p - pp) / dt, 0.2);
  const g = S.p; const p = mapP(g);
  const gate3 = 1 - sm(g, 0.83, 0.86);
  inAnatomy = p > 0.46 && p < 0.61; inSpritz = p > 0.81 && p < 0.925; inTurn = p > 0.08 && p <= 0.3;

  // ---- pesos
  const w = wState;
  w.mist = 0;
  w.clouds = 0;
  w.sky = 1 - sm(p, 0.69, 0.715) + sm(p, 0.79, 0.81);
  w.particles = clamp(0.8 * (1 - sm(p, 0.4, 0.5)) + 0.5 * sm(p, 0.9, 0.97), 0, 1);
  w.liquid = win(p, 0.685, 0.80, 0.03); w.liquidWorld = sm(p, 0.685, 0.722) * (1 - sm(p, 0.77, 0.808));
  w.floaters = 0;
  w.slices = 0.8 * (1 - sm(p, 0.38, 0.43));
  w.glow = 0; w.deep = 0;
  w.seaAmp = 1; w.pq = qLevel >= 3 ? 0 : 1;
  const lw = w.liquidWorld;
  w.fogDensity = lerp(0.0015, 0.085, lw);
  w.fogR = lerp(0.16, 0.95, lw); w.fogG = lerp(0.56, 0.24, lw); w.fogB = lerp(0.88, 0.03, lw);
  world.update(t, dt, camera, w);
  slices.update(t, dt, w.slices, S.smx, S.smy, p, W / H);

  // ---- garrafa / cristal / taca
  const YK = [[0, 0], [0.09, 0.35], [0.14, Math.PI * 2], [0.19, Math.PI * 2 + 0.7], [0.24, Math.PI * 2 + Math.PI * 1.2], [0.30, Math.PI * 4], [0.5, Math.PI * 4], [0.6, Math.PI * 4 + 0.6]];
  const yawKnot = (q) => { for (let i = 1; i < YK.length; i++) if (q <= YK[i][0]) { const a0 = YK[i - 1], b0 = YK[i]; let f = (q - a0[0]) / (b0[0] - a0[0]); f = lerp(f, f * f * (3 - 2 * f), 0.5); return lerp(a0[1], b0[1], f); } return YK[YK.length - 1][1]; };
  const yawBase = yawKnot(p) + Math.sin(t * 0.25) * 0.04 * (1 - sm(p, 0.05, 0.1));
  if (!S.down) { S.yawVel *= Math.pow(0.02, dt); if (!inAnatomy && !S.focus) S.yawUser *= Math.pow(0.2, dt); }
  const yaw = yawBase + S.yawUser;
  bottle.spin.rotation.y = yaw; bottle.root.position.y = B.y + Math.sin(t * 0.8) * 0.05 * (1 - sm(p, 0.4, 0.5));
  S.asmT += (S.assemble - S.asmT) * Math.min(1, dt * 2.6);
  const finalW = sm(p, 0.925, 0.95); const e = asmP(p) * S.asmT * (1 - finalW); const expVel = (e - (S._pe ?? e)) / dt; S._pe = e; bottle.setExplode(e);
  bottle.root.rotation.z = 0; bottle.root.visible = p < 0.72 || p > 0.93; bottle.root.position.x = B.x + 1.2 * finalW;
  const yawRate = (yaw - (S._py ?? yaw)) / dt; S._py = yaw; bottle.update(dt, THREE.MathUtils.clamp(yawRate, -15, 15), clamp(S.vel, -3, 3), clamp(expVel, -6, 6));
  glass.root.visible = p > 0.775; glass.root.rotation.y = Math.sin(t * 0.3) * 0.2 + sm(p, 0.8, 0.93) * 0.6; glass.root.position.x = B.x - 1.25 * finalW;
  podium.visible = false; if (false) podium.position.y = B.y - 1.5 - 5 - (1 - sm(p, 0.9, 0.94)) * 12;
  panel.visible = p > 0.78 && gate3 > 0.01; panel.scale.setScalar(0.1 + 0.9 * sm(p, 0.79, 0.84));
  // servir
  if (S.pouring && inSpritz) S.pour = Math.min(1, S.pour + dt * 0.16);
  const pourShown = S.pour + (1 - S.pour) * finalW; glass.setPour(pourShown, (S.pouring || S.pouringOverride) && inSpritz && S.pour < 0.999);
  glass.update(t, dt, H * PR * 0.5 / Math.tan(THREE.MathUtils.degToRad(20)) * 0.5);
  const ly = S.pour < 0.003 ? -1 : glass.layerIdx; if (ly !== lastLy) { if (ly >= 0 && lastLy !== -1 && ly > lastLy) audio.clink(0.9, 'ly' + ly); if (ly === 0 && lastLy === -1) audio.tinkle(); lastLy = ly; }
  $$('.ly').forEach((el, i) => { const L = LAYERS[i]; const f = clamp((S.pour - L.a) / (L.b - L.a), 0, 1); el.classList.toggle('on', ly === i && S.pour < 0.999); el.classList.toggle('done', f >= 0.999); el.querySelector('i').style.width = f * 100 + '%'; });
  $('#pour-t').textContent = S.pour >= 0.999 ? 'Saúde! Servido' : S.pour > 0.01 ? 'Continue segurando' : 'Segure para servir';

  // ---- camera
  const u = knotU(p);
  posC.getPoint(u, camP); lookC.getPoint(u, camL);
  const asp = W / H; const kp = asp < 1 ? Math.min(1.75, 1 + (1 / asp - 1) * 0.5) : 1;
    const anW = sm(p, 0.40, 0.46) * (1 - sm(p, 0.62, 0.66));
  tv.copy(camP).sub(camL).multiplyScalar(lerp(lerp(lerp(1 + (kp - 1) * 0.3, kp, sm(p, 0.08, 0.14)), 1, lw), asp < 1 ? 1.3 : 1, anW)); camP.copy(camL).add(tv);
  if (S.focus) { S.focusT = Math.min(1, S.focusT + dt * 1.6); } else S.focusT = Math.max(0, S.focusT - dt * 2.2);
  if (S.focusT > 0.001) {
    const id = S.focus || S._lastFocus; if (S.focus) S._lastFocus = S.focus;
    if (id) {
      bottle.partWorldCenter(id, focusLook);
      tv2.copy(camP).sub(camL).normalize(); tv2.y *= 0.4; tv2.normalize();
      const dist = (id === 'liquid' || id === 'label' || id === 'bodyGlass' ? 4.6 : 3.4) * (asp < 1 ? 1.5 : 1);
      focusPos.copy(focusLook).addScaledVector(tv2, dist);
      if (asp >= 1) { focusLook.x -= 0.0; focusPos.x += 0; }
      const f = sm(S.focusT, 0, 1); camP.lerp(focusPos, f); camL.lerp(focusLook, f);
    }
  }
  S.smx = lerp(S.smx, S.mx, 1 - Math.pow(0.05, dt)); S.smy = lerp(S.smy, S.my, 1 - Math.pow(0.05, dt));
  const par = reduce ? 0 : 1; const pw = 1 - lw * 0.7;
  camera.position.copy(camP);
  camera.lookAt(camL);
  camera.translateX(S.smx * 0.55 * par * pw); camera.translateY(-S.smy * 0.3 * par * pw);
  camera.rotateY(-S.smx * 0.012 * par); camera.rotateX(-S.smy * 0.008 * par);
  if (!reduce) { camera.position.x += Math.sin(t * 0.37) * 0.05; camera.position.y += Math.cos(t * 0.43) * 0.04; }
  camera.fov = lerp(40, 46, 1 - Math.min(1, asp / 1.6)); camera.fov = lerp(camera.fov, 52, lw * 0.6); camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  scene.visible = g < 0.86;
  cine.update(g, t, W / H, S.smx, S.smy, reduce);
  { const R = 1.6 * Math.max(W / H, 1); let r = 0;
    if (g >= 0.78 && g < 0.83) r = R * sm(g, 0.785, 0.825); else if (g >= 0.83) r = 3;
    cine.U.uIris.value.set(0.5, 0.52, g >= 0.83 ? 3 : Math.max(r, 0.0001)); cine.quad.visible = cine.quad.visible && g >= 0.78; }
  { const bh = Math.min(Math.max(0, (H - W / 2.39) / 2), H * (W < 760 ? 0.07 : 0.14)); const bg = sm(g, 0.80, 0.82) * (1 - sm(g, 0.865, 0.885));
    const px = (bh * clamp(bg, 0, 1)).toFixed(1) + 'px'; $('#barT').style.height = px; $('#barB').style.height = px; }
  // ---- HUD
  const gw = {
    gelada: win(p, 0.12, 0.29, 0.03), anatomy: win(p, 0.455, 0.585, 0.02) * (S.assemble > 0.5 ? 1 : 0.6) * sm(e, 0.12, 0.5), liquid: win(p, 0.72, 0.775, 0.02),
    ly0: inSpritz && S.pour > 0.02 ? win(p, 0.82, 0.915, 0.015) : 0, ly1: inSpritz && S.pour > 0.52 ? win(p, 0.82, 0.915, 0.015) : 0, ly2: inSpritz && S.pour > 0.85 ? win(p, 0.82, 0.915, 0.015) : 0,
    spfix: win(p, 0.84, 0.91, 0.015) * (S.pour > 0.5 ? 1 : 0),
  };
  if (S.pour > 0.995) { gw.ly0 = gw.ly1 = gw.ly2 = win(p, 0.82, 0.915, 0.015); }
  notes.update(camera, W, H, gw, dt, W < 760);
  anatomyUI(p, e, W, H, camera);
  for (const c of chEls) {
    const v = c.g ? win(g, c.a, c.b, c.f) : win(p, c.a, c.b, c.f) * gate3; const vis = v > 0.003;
    c.el.style.visibility = vis ? 'visible' : 'hidden'; c.el.style.opacity = v.toFixed(3); c.el.style.transform = `translate3d(0,${((1 - v) * 24).toFixed(1)}px,0)`;
    if (vis && !c.on && v > 0.3) { c.on = true; if (c.k && !reduce) scramble(c.k, c.k.dataset.t || (c.k.dataset.t = c.k.textContent), 700); } else if (!vis) c.on = false;
  }
  for (const ph of photoEls) {
    const v = win(p, ph.a, ph.b, ph.f) * gate3; ph.el.style.visibility = v > 0.002 ? 'visible' : 'hidden';
    ph.cells.forEach((cell, i) => { const q = clamp(v * 1.6 - i * 0.25, 0, 1); const e2 = 1 - Math.pow(1 - q, 3); cell.style.clipPath = `inset(${((1 - e2) * 100).toFixed(1)}% 0 0 0)`; cell.firstElementChild.style.transform = `scale(${(1.25 - 0.25 * e2).toFixed(3)}) translate3d(0,${((p - ph.a) * -120).toFixed(1)}px,0)`; });
  }
  $('#bl').style.opacity = $('#br').style.opacity = 1;
  $('#unfocus').style.pointerEvents = S.focus ? 'auto' : 'none';
  if (!inAnatomy && S.focus) clearFocus();
  if (!inAnatomy && S.hover && !S.focus) { S.hover = null; bottle.setHover(null); }
  const pct = Math.round(g * 100); pctEl.textContent = String(pct).padStart(3, '0'); barEl.style.width = (g * 100).toFixed(1) + '%';
  let ci = 0; CHAPTERS.forEach((c, i) => { if (g >= c.s) ci = i; });
  if (ci !== lastChap) { lastChap = ci; chn.textContent = CHAPTERS[ci].n; scramble(cht, CHAPTERS[ci].short, 500); audio.clink(0.25, 'c' + ci); }
  

  // cursor
  const over = cur.ui || (inAnatomy && S.hover ? 'ver' : '') || '';
  const lab = over || (S.down && S.dragging ? 'girar' : (inSpritz ? 'servir' : ''));
  const big = !!over || (S.dragging && (inTurn || inAnatomy)) || (inSpritz && S.down);
  cur.x += (cur.tx - cur.x) * (1 - Math.pow(0.0005, dt)); cur.y += (cur.ty - cur.y) * (1 - Math.pow(0.0005, dt));
  cur.el.style.transform = `translate3d(${cur.x}px,${cur.y}px,0)`; if (cur.label !== lab) { cur.label = lab; cur.t.textContent = lab; }
  if (cur.big !== big) { cur.big = big; cur.el.classList.toggle('big', big); }

  // ---- pos
  const U = post.u; U.uTime.value = t;
  const spd = Math.min(0.03, Math.abs(S.vel) * 0.4);
  U.uCA.value = (0.005 + spd * 0.6) * (reduce ? 0.3 : 1); const pad = 0; U.uGrain.value = (reduce ? 0.02 : 0.035); U.uVig.value = 0.24 + 0.34 * lw + 0.3 * pad; U.uDist.value = 0.05 + spd * 2;
  U.uFlash.value = clamp(0.62 * bell(p, 0.703, 0.013) + 0.55 * bell(p, 0.792, 0.014), 0, 0.7);
  sunV.copy(camera.position).addScaledVector(SUN_DIR, 800).project(camera);
  const inView = sunV.z < 1 ? 1 : 0; const edge = 1 - Math.min(1, Math.max(Math.abs(sunV.x), Math.abs(sunV.y)) - 0.6) * 1.4;
  U.uSun.value.set(sunV.x * 0.5 + 0.5, sunV.y * 0.5 + 0.5);
  U.uSunStr.value = gate3 * 0.4 * inView * clamp(edge, 0, 1) * (1 - sm(p, 0.3, 0.45)) * (1 - sm(p, 0.68, 0.7)) + inView * clamp(edge, 0, 1) * sm(p, 0.93, 0.97) * 0.5;
  post.bloom.strength = 0.15; post.bloom.radius = 0.3; post.bloom.threshold = 1.25; post.bloom.enabled = qLevel < 2 && !qs.has('nobloom');
  renderer.toneMappingExposure = EXPO;
  post.render(dt);

  // ---- qualidade adaptativa
  if (!NOADAPT && frame > 90 && frame % 90 === 0 && ema > 1 / 34 && qLevel < 3 && !document.body.classList.contains('loading')) { qLevel++; resize(); world.setParticleQuality(qLevel >= 3 ? 0 : 1); }
}

/* ---------------- intro ---------------- */
async function intro() {
  pre.done = true; cancelAnimationFrame(preRAF);
  const wait = Math.max(0, minT - (performance.now() - t0)); await new Promise(r => setTimeout(r, wait));
  pre.set(1, preT); await new Promise(r => setTimeout(r, 250));
  const el = $('#pre');
  const tl = gsap.timeline({ onComplete: () => { el.style.display = 'none'; } });
  tl.to(el, { clipPath: 'inset(0 0 100% 0)', duration: reduce ? 0.01 : 1.2, ease: 'expo.inOut' });
  document.body.classList.remove('loading'); if (!S.menu) lenis.start();
  if (!reduce) { tl.from('.herotag > *', { y: 16, opacity: 0, duration: 1, stagger: 0.15, ease: 'power3.out' }, 0.9); tl.from('.mark, .tr', { opacity: 0, duration: 1, stagger: 0.1 }, 0.8); }
}
el_start();
function el_start() { document.documentElement.style.setProperty('--ready', 1); requestAnimationFrame(frameFn); intro(); }

/* ---------------- ganchos de teste ---------------- */
window.__go = (p) => { lenis.scrollTo(p * maxScroll(), { immediate: true, force: true }); S.target = S.p = p; };
window.__cine = cine;
window.__pour = (v, pouring = false) => { S.pour = v; S.pouringOverride = pouring; };
window.__s = S; window.__world = world; window.__bottle = bottle; window.__post = post; window.__w = wState; window.__cam = camera; window.__q = () => ({ qLevel, ema, PR });
window.__hover = id => setHover(id); window.__select = id => selectPart(id); window.__asm = v => { S.assemble = v; S.asmT = v; updateAsmBtn(); };
