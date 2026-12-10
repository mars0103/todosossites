/* =========================================================
   ATACADÃO 3D (conceito não oficial) | main.js
   Seções:
   01 Imports, constantes e estado
   02 Utilidades e referências DOM
   03 i18n
   04 Renderer, cena, câmera, luzes
   05 Texturas procedurais (rótulos, placas, piso)
   06 Mundo: galpão (piso, paredes, teto, luminárias)
   07 Mundo: gôndolas, produtos (InstancedMesh), ilhas, placas
   08 Carrinho 3D (acompanha a câmera)
   09 Controles (teclado, mouse, pointer lock, toque)
   10 Movimento, colisão e head bob
   11 Mira, destaque e pegar produto (arco até o carrinho)
   12 Carrinho: estado, painel e modal
   13 Áudio (WebAudio gerado)
   14 Minimapa
   15 Loop principal e boot
   ========================================================= */

/* ---------- 01 Imports, constantes e estado ---------- */
import * as THREE from 'three';
import { PRODUCTS, AISLES, I18N } from './data.js';

const WORLD = { x0: -21, x1: 21, z0: -42, z1: 12, h: 6 };
const AISLE_X = [-14, -7, 0, 7, 14];          // eixo de cada gôndola
const G = { z0: -10, z1: -36, w: 1.4 };       // extensão em Z das gôndolas
const SHELF_Y = [0.3, 0.8, 1.3, 1.8];         // 4 prateleiras
const EYE = 1.65, RADIUS = 0.32;
const ISLANDS = [{ x: -9, z: 2, types: ['cerveja', 'refri'], sign: 'SUPER OFERTAS' },
                 { x: 0, z: 2, types: ['fralda', 'cafe'], sign: 'PREÇO BAIXO TODO DIA' },
                 { x: 9, z: 2, types: ['chocolate', 'detergente'], sign: 'SUPER OFERTAS' }];
const CATS = ['Cervejas', 'Limpeza', 'Chocolates', 'Bebês', 'Leites', 'Cafés', 'Higiene e perfumaria', 'Biscoitos', 'Super Ofertas'];
const BRAND = { blue: '#0B3C8C', blueD: '#072A66', blueDD: '#041A44', orange: '#FF8A00', amber: '#FFB000' };

const isTouch = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && innerWidth < 1100);
const state = {
  playing: false, uiOpen: false, locked: false, lockOK: true, muted: false, lang: 'pt',
  yaw: 0, pitch: -0.04, vel: new THREE.Vector3(), pos: new THREE.Vector3(0, EYE, 9),
  bob: 0, aimed: null, found: new Set(), unitsDone: 0, moved: false,
};
const cart = new Map();       // id -> quantidade
const typeIndex = Object.fromEntries(PRODUCTS.map((p, i) => [p.id, i]));

/* ---------- 02 Utilidades e DOM ---------- */
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tick = () => new Promise((r) => setTimeout(r, 0));
const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function lum(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
const dom = {
  canvas: $('#gl'), hud: $('#hud'), reticle: $('#reticle'), tip: $('#tip'), toast: $('#toast'),
  cartBtn: $('#cartBtn'), cnt: $('#cartCount'), tot: $('#cartTotal'), panel: $('#cartPanel'), scrim: $('#scrim'),
  list: $('#cartList'), cpTotal: $('#cpTotal'), modal: $('#modal'), mdBody: $('#mdBody'), loader: $('#loader'),
  enter: $('#enterBtn'), fill: $('#ldFill'), pct: $('#ldPct'), mini: $('#minimap'), joy: $('#joy'), hint: $('#hint'),
  hintTxt: $('#hintTxt'), mission: $('#mission'), lockhint: $('#lockhint'), mute: $('#muteBtn'),
};
if (isTouch) document.body.classList.add('touch');

/* ---------- 03 i18n ---------- */
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.pt[k] || k;
function applyLang(l) {
  state.lang = l;
  document.documentElement.lang = l === 'pt' ? 'pt-BR' : l;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('.lang button').forEach((b) => { const on = b.dataset.lang === l; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  dom.hintTxt.textContent = isTouch ? t('ctrlMobile') : t('ctrlDesktop');
  dom.mute.setAttribute('aria-label', state.muted ? t('unmute') : t('mute'));
  $('#cartClose').setAttribute('aria-label', t('close'));
  dom.cartBtn.setAttribute('aria-label', t('cart'));
  if (typeof renderCart === 'function') renderCart();
  if (dom.modal.classList.contains('on')) renderModal(modalStage);
  if (state.aimed) showTip(state.aimed.def); 
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => {
  // em telas estreitas só o idioma ativo aparece; tocar nele alterna PT > EN > ES
  if (matchMedia('(max-width:560px)').matches && b.classList.contains('on')) { const o = ['pt', 'en', 'es']; applyLang(o[(o.indexOf(state.lang) + 1) % 3]); } else applyLang(b.dataset.lang);
}));

/* ---------- 04 Renderer, cena, câmera, luzes ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // atualizado só quando o sol muda de célula ou um produto sai
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.autoClear = false;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#dfe7f3');
scene.fog = new THREE.FogExp2('#dfe7f3', 0.0055);
const cartScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 140);
camera.rotation.order = 'YXZ';

const hemi = new THREE.HemisphereLight('#ffffff', '#b9c6dd', 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 1.35);
sun.position.set(6, 16, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 40;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun, sun.target);
cartScene.add(new THREE.HemisphereLight('#ffffff', '#9fb0cc', 1.35));
const cartKey = new THREE.DirectionalLight('#ffffff', 1.1); cartKey.position.set(-1, 2, 1); cartScene.add(cartKey);

/* Ambiente leve para reflexo: sala falsa com tiras emissivas (PMREM) */
let envTex = null;
function buildEnv() {
  const es = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(60, 14, 60), new THREE.MeshBasicMaterial({ color: '#9db0cf', side: THREE.BackSide }));
  es.add(room);
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.6) });
  for (let x = -24; x <= 24; x += 7) for (let z = -24; z <= 24; z += 8) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 4.5), strip); m.position.set(x, 6.6, z); es.add(m); }
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(es, 0.03).texture;
  pm.dispose();
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 78 : 68;
  camera.updateProjectionMatrix();
  cartScaleBase = clamp(0.35 + (w / h) * 0.75, 0.66, 1);
}
let cartScaleBase = 1;
addEventListener('resize', resize);

/* ---------- 05 Texturas procedurais ---------- */
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = opts.aniso || 4;
  return tx;
}
function wrapText(g, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  lines.push(cur); return lines;
}
function drawIcon(g, name, x, y, s, col) {
  g.save(); g.translate(x, y); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = s * 0.12; g.lineCap = 'round'; g.lineJoin = 'round';
  const ell = (cx, cy, rx, ry, rot) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, 7); g.fill(); };
  switch (name) {
    case 'wheat': g.beginPath(); g.moveTo(0, s * 0.9); g.lineTo(0, -s * 0.6); g.stroke();
      for (let i = 0; i < 3; i++) { ell(-s * 0.26, -s * 0.5 + i * s * 0.42, s * 0.2, s * 0.1, -0.7); ell(s * 0.26, -s * 0.5 + i * s * 0.42, s * 0.2, s * 0.1, 0.7); } ell(0, -s * 0.8, s * 0.1, s * 0.2, 0); break;
    case 'bean': ell(-s * 0.2, 0, s * 0.45, s * 0.28, -0.6); ell(s * 0.3, s * 0.1, s * 0.4, s * 0.25, 0.5); break;
    case 'cup': g.beginPath(); g.roundRect(-s * 0.55, -s * 0.2, s * 0.9, s * 0.7, s * 0.14); g.fill(); g.beginPath(); g.arc(s * 0.42, s * 0.12, s * 0.25, -1.2, 1.2); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.3, -s * 0.35); g.quadraticCurveTo(-s * 0.15, -s * 0.55, -s * 0.3, -s * 0.8); g.moveTo(s * 0.05, -s * 0.35); g.quadraticCurveTo(s * 0.2, -s * 0.55, s * 0.05, -s * 0.8); g.stroke(); break;
    case 'star': g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.34 : s * 0.8, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); break;
    case 'bubble': g.beginPath(); g.arc(-s * 0.2, s * 0.15, s * 0.42, 0, 7); g.fill(); g.beginPath(); g.arc(s * 0.38, -s * 0.3, s * 0.26, 0, 7); g.fill(); g.beginPath(); g.arc(s * 0.35, s * 0.5, s * 0.16, 0, 7); g.fill(); break;
    case 'sun': g.beginPath(); g.arc(0, 0, s * 0.38, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58); g.lineTo(Math.cos(a) * s * 0.82, Math.sin(a) * s * 0.82); g.stroke(); } break;
    case 'drop': g.beginPath(); g.moveTo(0, -s * 0.85); g.bezierCurveTo(s * 0.8, s * 0.1, s * 0.5, s * 0.8, 0, s * 0.8); g.bezierCurveTo(-s * 0.5, s * 0.8, -s * 0.8, s * 0.1, 0, -s * 0.85); g.fill(); break;
    case 'heart': g.beginPath(); g.moveTo(0, s * 0.75); g.bezierCurveTo(-s * 1.1, -s * 0.1, -s * 0.5, -s * 0.9, 0, -s * 0.3); g.bezierCurveTo(s * 0.5, -s * 0.9, s * 1.1, -s * 0.1, 0, s * 0.75); g.fill(); break;
    case 'leaf': g.beginPath(); g.moveTo(-s * 0.7, s * 0.6); g.bezierCurveTo(-s * 0.7, -s * 0.5, s * 0.1, -s * 0.9, s * 0.75, -s * 0.7); g.bezierCurveTo(s * 0.8, s * 0.1, s * 0.1, s * 0.7, -s * 0.7, s * 0.6); g.fill(); break;
    case 'cloud': g.beginPath(); g.arc(-s * 0.35, s * 0.15, s * 0.32, 0, 7); g.arc(0, -s * 0.1, s * 0.42, 0, 7); g.arc(s * 0.4, s * 0.15, s * 0.3, 0, 7); g.fill(); g.fillRect(-s * 0.35, s * 0.15, s * 0.75, s * 0.3); break;
  }
  g.restore();
}
/* Rótulo do produto: nome, cor e ícone simples (256x256) */
function makeLabel(def) {
  return canvasTex(256, 256, (g) => {
    const light = lum(def.bg) > 0.72;
    g.fillStyle = def.bg; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(0, 176); g.quadraticCurveTo(128, 118, 256, 190); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
    g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(230, 40, 120, 0, 7); g.fill();
    g.fillStyle = light ? BRAND.blue : 'rgba(255,255,255,.95)'; g.fillRect(0, 0, 256, 50);
    g.fillStyle = light ? '#fff' : (lum(def.bg) > 0.45 ? BRAND.blueD : def.bg); g.font = '800 25px "Bricolage Grotesque", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(def.brand, 128, 27, 236);
    g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.arc(128, 104, 38, 0, 7); g.fill();
    drawIcon(g, def.icon, 128, 104, 30, light ? def.ink : def.bg);
    const ink = def.ink; g.fillStyle = ink; g.textBaseline = 'alphabetic';
    let size = 27; g.font = `800 ${size}px "Bricolage Grotesque", Arial, sans-serif`;
    let lines = wrapText(g, def.name, 224);
    if (lines.length > 2) { size = 22; g.font = `800 ${size}px "Bricolage Grotesque", Arial, sans-serif`; lines = wrapText(g, def.name, 230); }
    lines.slice(0, 3).forEach((l, i) => g.fillText(l, 128, 170 + i * (size + 2), 232));
    g.font = '700 21px Manrope, Arial, sans-serif'; g.fillStyle = light ? BRAND.blue : 'rgba(255,255,255,.88)';
    g.fillText(def.weight, 128, 247);
    if (def.offer) { // selo OFERTA
      g.save(); g.translate(206, 78); g.rotate(0.22); g.fillStyle = '#E11D2E'; g.beginPath();
      for (let i = 0; i < 24; i++) { const r = i % 2 ? 29 : 37, a = i * Math.PI / 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.font = '800 15px "Bricolage Grotesque", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('OFERTA', 0, 1); g.restore();
    }
  });
}
function makeSign(w, h, draw) { return canvasTex(w, h, draw, { aniso: 8 }); }
function aisleSignTex(i) {
  return makeSign(1024, 256, (g, w, h) => {
    g.fillStyle = BRAND.blueD; g.fillRect(0, 0, w, h);
    g.fillStyle = BRAND.orange; g.fillRect(0, 0, 250, h);
    g.fillStyle = '#fff'; g.font = '800 170px "Bricolage Grotesque", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(AISLES[i].n, 125, 138);
    g.textAlign = 'left'; g.font = '800 110px "Bricolage Grotesque", Arial, sans-serif'; g.fillText(AISLES[i].name, 290, 140, 700);
    g.fillStyle = BRAND.amber; g.fillRect(250, 0, 10, h); g.fillRect(0, h - 12, w, 12);
  });
}
function endcapTex(i) {
  return makeSign(512, 512, (g, w, h) => {
    g.fillStyle = BRAND.blueD; g.fillRect(0, 0, w, h);
    g.fillStyle = BRAND.orange; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 230px "Bricolage Grotesque", Arial, sans-serif'; g.fillText(AISLES[i].n, w / 2, 190);
    g.fillStyle = BRAND.amber; g.font = '800 62px "Bricolage Grotesque", Arial, sans-serif'; g.fillText(AISLES[i].name, w / 2, 370, 470);
  });
}
function promoSignTex(text, big) {
  return makeSign(1536, big ? 320 : 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, BRAND.blueD); gr.addColorStop(1, BRAND.blue);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = BRAND.orange; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20);
    g.fillStyle = BRAND.amber; g.fillRect(0, 20, w, 6);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${big ? 150 : 120}px "Bricolage Grotesque", Arial, sans-serif`;
    g.fillText(text, w / 2, h / 2 + 4, w - 100);
  });
}
function bannerTex(text) {
  return makeSign(768, 384, (g, w, h) => {
    g.fillStyle = BRAND.blue; g.fillRect(0, 0, w, h);
    g.fillStyle = BRAND.orange; g.fillRect(0, h - 70, w, 70);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 92px "Bricolage Grotesque", Arial, sans-serif';
    const lines = wrapText(g, text, w - 80); lines.forEach((l, i) => g.fillText(l, w / 2, (h - 70) / 2 + (i - (lines.length - 1) / 2) * 96, w - 70));
    g.font = '800 38px "Bricolage Grotesque", Arial, sans-serif'; g.fillStyle = BRAND.blueD; g.fillText('comparou, compensou', w / 2, h - 34);
  });
}
function backWallTex() {
  return makeSign(2048, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d4aa8'); gr.addColorStop(1, BRAND.blueDD);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = BRAND.orange; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h - 70); g.lineTo(w, h - 150); g.lineTo(w, h); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 230px "Bricolage Grotesque", Arial, sans-serif'; g.fillText('Comparou,', w * 0.3, 190); g.fillStyle = BRAND.amber; g.fillText('compensou.', w * 0.72, 330);
    g.fillStyle = '#fff'; g.font = '700 54px Manrope, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('Preço de atacado em cada corredor.', 90, 430);
  });
}
function floorTex() {
  const W = 1024, H = 1316;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#e9edf3'; g.fillRect(0, 0, W, H);
    const px = W / 42, tile = 1.5 * px;
    for (let y = 0; y < H; y += tile) for (let x = 0; x < W; x += tile) { const v = ((x / tile + y / tile) % 2) ? 0.015 : 0; g.fillStyle = `rgba(11,60,140,${0.025 + v})`; g.fillRect(x, y, tile, tile); }
    g.strokeStyle = 'rgba(80,100,140,.22)'; g.lineWidth = 1.2; g.beginPath();
    for (let x = 0; x <= W; x += tile) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += tile) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    const X = (x) => (x - WORLD.x0) * px, Z = (z) => (z - WORLD.z0) * px;
    // faixas de circulação azul e laranja ao longo dos corredores
    const aisles = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5];
    aisles.forEach((ax) => { g.fillStyle = 'rgba(11,60,140,.10)'; g.fillRect(X(ax) - 18, Z(-37), 36, Z(12) - Z(-37)); g.fillStyle = 'rgba(255,138,0,.55)'; g.fillRect(X(ax) - 2, Z(-37), 4, Z(-9) - Z(-37)); });
    AISLE_X.forEach((gx) => { g.fillStyle = 'rgba(7,42,102,.20)'; g.fillRect(X(gx - 1.05), Z(-36.4), 2.1 * px, Z(-9.6) - Z(-36.4)); });
    g.fillStyle = 'rgba(255,138,0,.28)'; g.fillRect(0, Z(-9.7), W, 10);
    ISLANDS.forEach((s) => { g.fillStyle = 'rgba(255,138,0,.22)'; g.beginPath(); g.roundRect(X(s.x - 2.4), Z(s.z - 1.6), 4.8 * px, 3.2 * px, 20); g.fill(); });
  }, { aniso: 8 });
}
function glowTex() {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gv = g.createLinearGradient(0, 0, 0, h); gv.addColorStop(0, 'rgba(0,0,0,1)'); gv.addColorStop(0.15, 'rgba(0,0,0,0)'); gv.addColorStop(0.85, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gv; g.fillRect(0, 0, w, h);
  });
}
function gridTex() { // malha do carrinho (alpha)
  return canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.strokeStyle = '#e8eef8'; g.lineWidth = 7;
    g.beginPath(); for (let i = 0; i <= 128; i += 32) { g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); } g.stroke();
  });
}

/* ---------- 06 Mundo: galpão ---------- */
const colliders = [];    // AABBs {x0,x1,z0,z1}
const occluders = [];    // meshes que bloqueiam a mira
const matCache = new Map();
const stdMat = (color, o = {}) => { const k = color + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o })); return matCache.get(k); };

/* Une as malhas estáticas simples por material (reduz draw calls). Objetos userData.keep ficam intactos. */
function mergeStatic() {
  scene.updateMatrixWorld(true);
  const buckets = new Map(), old = [];
  scene.children.forEach((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || Array.isArray(o.material) || !o.geometry.index || !o.geometry.attributes.uv) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g); old.push(o);
  });
  old.forEach((o) => { scene.remove(o); o.geometry.dispose(); });
  buckets.forEach((list, mat) => {
    let nv = 0, ni = 0; list.forEach((g) => { nv += g.attributes.position.count; ni += g.index.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
    let vo = 0, io = 0;
    list.forEach((g) => {
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); uv.set(g.attributes.uv.array, vo * 2);
      for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.array[i] + vo;
      vo += g.attributes.position.count; io += g.index.count; g.dispose();
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  });
}
function box(w, h, d, mat, x, y, z, parent = scene, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}

function buildShell() {
  // piso levemente reflexivo
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.26, metalness: 0.08, envMap: envTex, envMapIntensity: 0.55 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 54), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -15); floor.receiveShadow = true; scene.add(floor);

  // paredes + faixas de cor da marca
  const wallMat = stdMat('#eef2f8', { roughness: 0.9 });
  const blue = stdMat(BRAND.blue, { roughness: 0.6 }), orange = stdMat(BRAND.orange, { roughness: 0.5 }), deep = stdMat(BRAND.blueD, { roughness: 0.7 });
  const cx = (WORLD.x0 + WORLD.x1) / 2, cz = (WORLD.z0 + WORLD.z1) / 2, lx = WORLD.x1 - WORLD.x0, lz = WORLD.z1 - WORLD.z0;
  const walls = [
    { w: lx, d: 0.2, x: cx, z: WORLD.z0, nx: 0, nz: 1 }, { w: lx, d: 0.2, x: cx, z: WORLD.z1, nx: 0, nz: -1 },
    { w: 0.2, d: lz, x: WORLD.x0, z: cz, nx: 1, nz: 0 }, { w: 0.2, d: lz, x: WORLD.x1, z: cz, nx: -1, nz: 0 },
  ];
  walls.forEach((wl) => {
    box(wl.w, WORLD.h, wl.d, wallMat, wl.x, WORLD.h / 2, wl.z, scene, false);
    const ox = wl.nx * 0.12, oz = wl.nz * 0.12;
    const band = (y, hh, mat) => box(wl.nx ? 0.04 : wl.w, hh, wl.nz ? 0.04 : wl.d, mat, wl.x + ox, y, wl.z + oz, scene, false);
    band(0.55, 1.1, deep); band(1.15, 0.12, orange); band(3.55, 0.9, blue); band(4.08, 0.1, orange);
  });
  // letreiro na parede do fundo
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: backWallTex(), fog: true }));
  bw.position.set(0, 3.0, WORLD.z0 + 0.16); scene.add(bw);
  // banners de categorias reais nas paredes laterais
  CATS.forEach((c, i) => {
    const left = i % 2 === 0, z = 2 - Math.floor(i / 2) * 9.5 - (left ? 0 : 4.5);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: bannerTex(c) }));
    m.position.set(left ? WORLD.x0 + 0.17 : WORLD.x1 - 0.17, 2.2, z); m.rotation.y = left ? Math.PI / 2 : -Math.PI / 2; scene.add(m);
  });
  // parede frontal: marca grande voltada para dentro
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(14, 3), new THREE.MeshBasicMaterial({ map: promoSignTex('Atacadão', true) }));
  fw.position.set(0, 2.6, WORLD.z1 - 0.15); fw.rotation.y = Math.PI; scene.add(fw);

  // teto, vigas e luminárias lineares emissivas
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(42, 54), stdMat('#c4cfe0', { roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WORLD.h, -15); scene.add(ceil);
  for (let z = 10; z > -42; z -= 6) box(42, 0.35, 0.3, deep, 0, WORLD.h - 0.18, z, scene, false);
  const lampX = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5], lampZ = [];
  for (let z = 9; z > -41; z -= 6) lampZ.push(z);
  const lampGeo = new THREE.BoxGeometry(0.22, 0.07, 4);
  const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5) }), lampX.length * lampZ.length);
  const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 4.4), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), lampX.length * lampZ.length);
  const streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 4.6), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), lampX.length * lampZ.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); let k = 0;
  const rodMat = stdMat('#33405c');
  lampX.forEach((x) => lampZ.forEach((z) => {
    mtx.compose(new THREE.Vector3(x, WORLD.h - 0.75, z), q, one); lamps.setMatrixAt(k, mtx);
    q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); mtx.compose(new THREE.Vector3(x, WORLD.h - 0.8, z), q, one); glows.setMatrixAt(k, mtx);
    q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); mtx.compose(new THREE.Vector3(x, 0.012, z), q, one); streaks.setMatrixAt(k, mtx); q.identity(); k++;
    box(0.03, 0.7, 0.03, rodMat, x, WORLD.h - 0.4, z - 1.6, scene, false); box(0.03, 0.7, 0.03, rodMat, x, WORLD.h - 0.4, z + 1.6, scene, false);
  }));
  scene.add(lamps, glows, streaks);
  // limites de colisão
  colliders.push();
}

/* ---------- 07 Mundo: gôndolas, produtos, ilhas, placas ---------- */
const kinds = []; // por tipo: { geo, mats, mesh, items:[{matrix, taken}] }
const slots = [];
const addSlot = (ti, x, y, z, rotY) => slots.push({ ti, x, y, z, rotY });

function makeKinds() {
  PRODUCTS.forEach((p, i) => {
    const label = makeLabel(p);
    const labelMat = new THREE.MeshStandardMaterial({ map: label, roughness: p.shape === 'bottle' || p.shape === 'can' ? 0.32 : 0.65, metalness: p.shape === 'can' ? 0.35 : 0 });
    let geo, mats;
    if (p.shape === 'bottle' || p.shape === 'can') {
      const [r, h] = p.size;
      geo = new THREE.CylinderGeometry(p.shape === 'can' ? r : r * 0.55, r, h, 16); geo.rotateY(Math.PI);
      const cap = new THREE.MeshStandardMaterial({ color: p.shape === 'can' ? '#c9d1dc' : '#f4f6fa', roughness: 0.3, metalness: p.shape === 'can' ? 0.8 : 0 });
      mats = [labelMat, cap, cap];
    } else {
      geo = new THREE.BoxGeometry(...p.size); mats = labelMat;
    }
    kinds[i] = { def: p, geo, mats, mesh: null, items: [], halfH: p.shape === 'bottle' || p.shape === 'can' ? p.size[1] / 2 : p.size[1] / 2,
      w: p.shape === 'bottle' || p.shape === 'can' ? p.size[0] * 2 : p.size[0], d: p.shape === 'bottle' || p.shape === 'can' ? p.size[0] * 2 : p.size[2] };
  });
}

function buildGondolas() {
  const rand = rng(7);
  const spineMat = stdMat('#e6ecf6', { roughness: 0.6 }), baseMat = stdMat(BRAND.blue, { roughness: 0.5 }), headMat = stdMat(BRAND.blueD, { roughness: 0.5 });
  const orange = stdMat(BRAND.orange, { roughness: 0.45 }), board = stdMat('#f4f6fb', { roughness: 0.5 }), blueLip = stdMat('#1a56b8', { roughness: 0.45 });
  const len = Math.abs(G.z0 - G.z1), zc = (G.z0 + G.z1) / 2;
  AISLE_X.forEach((gx, ai) => {
    const sp = box(0.08, 2.3, len, spineMat, gx, 1.15, zc); sp.userData.keep = true; occluders.push(sp);
    box(1.5, 0.22, len + 0.04, baseMat, gx, 0.11, zc); box(1.52, 0.04, len + 0.06, orange, gx, 0.24, zc);
    box(1.5, 0.26, len + 0.04, headMat, gx, 2.43, zc); box(1.52, 0.05, len + 0.06, orange, gx, 2.27, zc);
    SHELF_Y.forEach((y, si) => {
      box(G.w, 0.04, len, board, gx, y - 0.02, zc);
      [-1, 1].forEach((side) => box(0.03, 0.08, len + 0.02, si % 2 ? blueLip : orange, gx + side * 0.69, y - 0.03, zc, scene, false));
    });
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 2.3), new THREE.MeshStandardMaterial({ map: endcapTex(ai), roughness: 0.6 }));
    cap.position.set(gx, 1.15, G.z0 + 0.05); cap.receiveShadow = true; scene.add(cap);
    colliders.push({ x0: gx - 0.78, x1: gx + 0.78, z0: G.z1 - 0.1, z1: G.z0 + 0.1 });
    // placas suspensas de corredor (duas por corredor)
    [-8.6, -23].forEach((sz) => {
      const tx = aisleSignTex(ai);
      const side = stdMat(BRAND.blueD);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.775, 0.08), [side, side, side, side, new THREE.MeshBasicMaterial({ map: tx }), new THREE.MeshBasicMaterial({ map: tx })]);
      sign.position.set(gx, 4.55, sz); scene.add(sign);
      [-1.3, 1.3].forEach((dx) => box(0.03, 1.1, 0.03, stdMat('#33405c'), gx + dx, 5.5, sz, scene, false));
    });
    // preenchimento das prateleiras (duas faces)
    const types = PRODUCTS.map((p, i) => [p, i]).filter(([p]) => p.aisle === ai).map(([, i]) => i);
    [-1, 1].forEach((side) => {
      SHELF_Y.forEach((y, si) => {
        let z = G.z0 - 0.12, ti = (si * 2 + (side > 0 ? 1 : 0) + Math.floor(rand() * 3)) % types.length, guard = 0;
        while (z > G.z1 + 0.15 && guard++ < 60) {
          const kd = kinds[types[ti % types.length]]; const blk = 3 + Math.floor(rand() * 4);
          for (let b = 0; b < blk; b++) {
            const w = kd.w + 0.022; if (z - w < G.z1 + 0.1) { z = G.z1; break; }
            addSlot(types[ti % types.length], gx + side * 0.43, y + kd.halfH, z - w / 2, (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (rand() - 0.5) * 0.07);
            z -= w;
          }
          ti++;
        }
      });
    });
  });
}

function buildIslands() {
  const rand = rng(21);
  const body = stdMat(BRAND.blue, { roughness: 0.5 }), top = stdMat('#f4f6fb', { roughness: 0.5 }), orange = stdMat(BRAND.orange, { roughness: 0.45 });
  ISLANDS.forEach((is, n) => {
    const w = 3.6, d = 1.9;
    const tb = box(w, 0.74, d, body, is.x, 0.37, is.z); tb.userData.keep = true; occluders.push(tb);
    box(w + 0.06, 0.06, d + 0.06, orange, is.x, 0.77, is.z); box(w, 0.02, d, top, is.x, 0.8, is.z);
    colliders.push({ x0: is.x - w / 2 - 0.1, x1: is.x + w / 2 + 0.1, z0: is.z - d / 2 - 0.1, z1: is.z + d / 2 + 0.1 });
    // pilha de produtos em duas camadas
    for (let layer = 0; layer < 2; layer++) {
      let x = is.x - w / 2 + 0.16, col = 0;
      while (x < is.x + w / 2 - 0.12) {
        const ti = typeIndex[is.types[Math.floor(col / 4) % is.types.length]], kd = kinds[ti];
        const wx = kd.w + 0.03; if (x + wx > is.x + w / 2 - 0.08) break;
        const rows = Math.max(1, Math.floor((d - 0.2) / (kd.d + 0.035)));
        for (let r = 0; r < rows; r++) {
          if (layer === 1 && (col < 2 || r === 0 || r === rows - 1)) continue;
          const zz = is.z - (rows - 1) * (kd.d + 0.035) / 2 + r * (kd.d + 0.035);
          addSlot(ti, x + wx / 2, 0.81 + kd.halfH + layer * (kd.halfH * 2 + 0.01), zz, (rand() - 0.5) * 0.1);
        }
        x += wx; col++;
      }
    }
    // placa PREÇO BAIXO TODO DIA
    const big = n === 1;
    const sw = big ? 6.2 : 3.4, sh = big ? 1.3 : 0.85, tx = promoSignTex(is.sign, big);
    const sd = stdMat(BRAND.blueD);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.1), [sd, sd, sd, sd, new THREE.MeshBasicMaterial({ map: tx }), new THREE.MeshBasicMaterial({ map: tx })]);
    sign.position.set(is.x, 4.05, is.z); scene.add(sign);
    [-1, 1].forEach((s) => box(0.04, 1.6, 0.04, stdMat('#33405c'), is.x + s * (sw / 2 - 0.3), 5.2, is.z, scene, false));
  });
}

/* Cria os InstancedMesh (um por produto) a partir dos slots */
function buildInstances() {
  const counts = new Array(PRODUCTS.length).fill(0);
  slots.forEach((s) => counts[s.ti]++);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  kinds.forEach((kd, i) => {
    kd.mesh = new THREE.InstancedMesh(kd.geo, kd.mats, Math.max(1, counts[i]));
    kd.mesh.castShadow = true; kd.mesh.receiveShadow = true; kd.mesh.userData.ti = i;
  });
  const fill = new Array(PRODUCTS.length).fill(0);
  slots.forEach((s) => {
    const kd = kinds[s.ti], id = fill[s.ti]++;
    q.setFromEuler(e.set(0, s.rotY, 0)); m.compose(new THREE.Vector3(s.x, s.y, s.z), q, one);
    kd.mesh.setMatrixAt(id, m); kd.items[id] = { m: m.clone(), taken: false };
  });
  kinds.forEach((kd) => { kd.mesh.count = kd.items.length || 1; kd.mesh.instanceMatrix.needsUpdate = true; kd.mesh.computeBoundingSphere(); scene.add(kd.mesh); });
}

/* ---------- 08 Carrinho 3D ---------- */
const cartRoot = new THREE.Group(); cartRoot.matrixAutoUpdate = false; cartScene.add(cartRoot);
const cartPivot = new THREE.Group(); cartRoot.add(cartPivot);
const CART = { x: 0, y: -0.6, z: -0.98, tilt: 0.55, floorY: -0.15, kick: 0, sway: 0 };
let cartUnits = [];
function buildCartPose() { cartPivot.position.set(CART.x, CART.y, CART.z); cartPivot.rotation.x = CART.tilt; }
function buildCart() {
  buildCartPose();
  const metal = new THREE.MeshStandardMaterial({ color: '#d4dbe6', metalness: 0.7, roughness: 0.32, envMap: envTex, envMapIntensity: 1 });
  const org = new THREE.MeshStandardMaterial({ color: BRAND.orange, roughness: 0.4 });
  const mesh = new THREE.MeshStandardMaterial({ map: gridTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5, envMap: envTex });
  const bw = 0.66, bd = 0.54, bh = 0.3;
  const add = (g, m, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); cartPivot.add(o); return o; };
  add(new THREE.PlaneGeometry(bw, bd), new THREE.MeshStandardMaterial({ color: '#cdd7e8', roughness: 0.6 }), 0, -bh / 2 + 0.005, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(bw, bh), mesh, 0, 0, bd / 2); add(new THREE.PlaneGeometry(bw, bh), mesh, 0, 0, -bd / 2);
  add(new THREE.PlaneGeometry(bd, bh), mesh, -bw / 2, 0, 0, 0, Math.PI / 2); add(new THREE.PlaneGeometry(bd, bh), mesh, bw / 2, 0, 0, 0, Math.PI / 2);
  const rimY = bh / 2;
  add(new THREE.BoxGeometry(bw + 0.03, 0.03, 0.03), org, 0, rimY, bd / 2); add(new THREE.BoxGeometry(bw + 0.03, 0.03, 0.03), org, 0, rimY, -bd / 2);
  add(new THREE.BoxGeometry(0.03, 0.03, bd), org, -bw / 2, rimY, 0); add(new THREE.BoxGeometry(0.03, 0.03, bd), org, bw / 2, rimY, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new THREE.BoxGeometry(0.025, bh, 0.025), metal, sx * bw / 2, 0, sz * bd / 2));
  // barra de empurrar perto do jogador
  [-1, 1].forEach((s) => { add(new THREE.BoxGeometry(0.03, 0.03, 0.34), metal, s * 0.28, rimY + 0.03, bd / 2 + 0.17); add(new THREE.BoxGeometry(0.03, 0.2, 0.03), metal, s * 0.28, rimY - 0.06, bd / 2 + 0.34); });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 12), org); grip.rotation.z = Math.PI / 2; grip.position.set(0, rimY + 0.03, bd / 2 + 0.34); cartPivot.add(grip);
  // plaquinha com a marca no pegador
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), new THREE.MeshBasicMaterial({ map: promoSignTex('Atacadão', false) }));
  plate.position.set(0, rimY + 0.0, bd / 2 + 0.05); plate.rotation.x = 0; cartPivot.add(plate);
}
const CART_COLS = 4, CART_ROWS = 3;
function cartSlot(i, kd) {
  const layer = Math.floor(i / (CART_COLS * CART_ROWS)), r = i % (CART_COLS * CART_ROWS);
  const col = r % CART_COLS, row = Math.floor(r / CART_COLS), s = 0.55;
  const jx = ((i * 37) % 7 - 3) * 0.006, jz = ((i * 53) % 7 - 3) * 0.006;
  return new THREE.Vector3(-0.255 + col * 0.17 + jx + (layer % 2) * 0.04, CART.floorY + kd.halfH * s + layer * 0.14 + 0.01, -0.18 + row * 0.18 + jz);
}
const CART_ITEM_SCALE = 0.55;
function spawnCartUnit(ti, i, animate) {
  const kd = kinds[ti]; const o = new THREE.Mesh(kd.geo, kd.mats);
  o.scale.setScalar(CART_ITEM_SCALE); o.position.copy(cartSlot(i, kd)); o.rotation.y = ((i * 53) % 9 - 4) * 0.12;
  cartPivot.add(o); cartUnits.push({ mesh: o, ti });
  if (animate) { o.scale.setScalar(0.01); gsap.to(o.scale, { x: CART_ITEM_SCALE, y: CART_ITEM_SCALE, z: CART_ITEM_SCALE, duration: 0.45, ease: 'back.out(2.4)' }); }
  return o;
}
function rebuildCartUnits() {
  cartUnits.forEach((u) => cartPivot.remove(u.mesh)); cartUnits = [];
  let i = 0;
  for (const [id, q] of cart) for (let k = 0; k < q && i < 36; k++) spawnCartUnit(typeIndex[id], i++, false);
}
const _cp = new THREE.Vector3(), _cq = new THREE.Quaternion(), _ce = new THREE.Euler(), _cs = new THREE.Vector3(), _cm = new THREE.Matrix4();
function updateCartRoot(dt) {
  camera.updateMatrixWorld();
  const s = cartScaleBase;
  _cp.set(CART.sway, CART.kick, 0); _cq.setFromEuler(_ce.set(0, 0, -CART.sway * 0.8)); _cs.set(s, s, s);
  _cm.compose(_cp, _cq, _cs);
  cartRoot.matrix.multiplyMatrices(camera.matrixWorld, _cm); cartRoot.matrixWorld.copy(cartRoot.matrix);
  cartRoot.updateMatrixWorld(true);
}

/* ---------- 09 Controles ---------- */
const keys = new Set();
const joy = { x: 0, y: 0, id: null };
let lookId = null, lookStart = null;
const worldFlags = { dragging: false };

addEventListener('keydown', (e) => {
  if (!state.playing) return;
  if (e.code === 'Escape') { if (dom.modal.classList.contains('on')) closeModal(); else if (state.uiOpen) closeCart(); return; }
  if (state.uiOpen) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Space') { pickAimed(); return; }
  if (e.code === 'KeyC') { openCart(); return; }
  keys.add(e.code); state.moved = true;
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

document.addEventListener('pointerlockchange', () => {
  state.locked = document.pointerLockElement === dom.canvas;
  dom.lockhint.hidden = state.locked || !state.playing || state.uiOpen || isTouch || !state.lockOK || !state.shownLockHint;
  if (!state.locked) keys.clear();
});
document.addEventListener('pointerlockerror', () => { state.lockOK = false; });
function tryLock() {
  if (isTouch || state.locked || !state.lockOK || state.uiOpen) return;
  try { const p = dom.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { state.lockOK = false; }); } catch (e) { state.lockOK = false; }
}

function look(dx, dy, k) {
  state.yaw -= dx * k; state.pitch = clamp(state.pitch - dy * k, -1.35, 1.35);
}
dom.canvas.addEventListener('pointerdown', (e) => {
  if (!state.playing || state.uiOpen) return;
  dom.canvas.focus({ preventScroll: true });
  if (e.pointerType === 'mouse') {
    if (e.button !== 0) return;
    lookId = 'mouse'; lookStart = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    if (state.locked) { pickAimed(); lookStart = null; lookId = null; }
  } else if (lookId === null) {
    lookId = e.pointerId; lookStart = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, lx: e.clientX, ly: e.clientY };
    try { dom.canvas.setPointerCapture(e.pointerId); } catch (_) {}
  }
});
addEventListener('pointermove', (e) => {
  if (!state.playing || state.uiOpen) return;
  if (e.pointerType === 'mouse') {
    if (state.locked) { look(e.movementX, e.movementY, 0.0022); }
    else if (lookId === 'mouse' && lookStart && (e.buttons & 1)) { lookStart.moved += Math.abs(e.movementX) + Math.abs(e.movementY); look(e.movementX, e.movementY, 0.0032); }
  } else if (e.pointerId === lookId && lookStart) {
    const dx = e.clientX - lookStart.lx, dy = e.clientY - lookStart.ly; lookStart.lx = e.clientX; lookStart.ly = e.clientY; lookStart.moved += Math.abs(dx) + Math.abs(dy);
    look(dx, dy, 0.0048);
  }
});
addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse' ? lookId === 'mouse' : e.pointerId === lookId) {
    const s = lookStart; lookId = null; lookStart = null;
    if (s && state.playing && !state.uiOpen && s.moved < 8 && performance.now() - s.t < 450) {
      pickAimed();
      if (e.pointerType === 'mouse') tryLock();
    }
  }
});
addEventListener('pointercancel', (e) => { if (e.pointerId === lookId) { lookId = null; lookStart = null; } });

/* joystick virtual */
dom.joy.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; try { dom.joy.setPointerCapture(e.pointerId); } catch (_) {} setJoy(e); state.moved = true; });
dom.joy.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) setJoy(e); });
const endJoy = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; dom.joy.firstElementChild.style.transform = ''; } };
dom.joy.addEventListener('pointerup', endJoy); dom.joy.addEventListener('pointercancel', endJoy);
function setJoy(e) {
  const r = dom.joy.getBoundingClientRect(), R = r.width / 2;
  let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const d = Math.hypot(dx, dy);
  if (d > R * 0.7) { dx *= R * 0.7 / d; dy *= R * 0.7 / d; }
  joy.x = dx / (R * 0.7); joy.y = dy / (R * 0.7);
  dom.joy.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
}

/* ---------- 10 Movimento, colisão e head bob ---------- */
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3();
let yawVel = 0, lastStep = 0;
function collide(p) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of colliders) {
      const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < RADIUS * RADIUS) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * RADIUS; p.z = cz + dz / d * RADIUS; }
        else { const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], mi = o.indexOf(Math.min(...o)); if (mi === 0) p.x = b.x0 - RADIUS; else if (mi === 1) p.x = b.x1 + RADIUS; else if (mi === 2) p.z = b.z0 - RADIUS; else p.z = b.z1 + RADIUS; }
      }
    }
  }
  p.x = clamp(p.x, WORLD.x0 + 0.6, WORLD.x1 - 0.6); p.z = clamp(p.z, WORLD.z0 + 0.6, WORLD.z1 - 0.6);
}
function updateMove(dt) {
  let fx = 0, fz = 0;
  if (!state.uiOpen && state.playing) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) fz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) fz -= 1;
    if (keys.has('KeyD')) fx += 1; if (keys.has('KeyA')) fx -= 1;
    if (keys.has('ArrowLeft')) { state.yaw += 1.9 * dt; yawVel = 1; } if (keys.has('ArrowRight')) { state.yaw -= 1.9 * dt; yawVel = -1; }
    fx += joy.x; fz -= joy.y;
  }
  const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.55 : 1;
  const speed = 3.9 * run;
  _f.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)); _r.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  _t.set(0, 0, 0).addScaledVector(_f, fz * speed).addScaledVector(_r, fx * speed);
  const k = 1 - Math.exp(-dt * (l > 0.01 ? 7 : 9)); // aceleração / desaceleração suaves
  state.vel.lerp(_t, k);
  state.pos.x += state.vel.x * dt; state.pos.z += state.vel.z * dt;
  collide(state.pos);
  const sp = Math.hypot(state.vel.x, state.vel.z), f = clamp(sp / 3.9, 0, 1.4);
  state.bob += sp * dt * 2.35;
  const by = Math.abs(Math.sin(state.bob)) * 0.042 * f, bx = Math.cos(state.bob) * 0.018 * f;
  camera.position.set(state.pos.x + _r.x * bx, EYE + by, state.pos.z + _r.z * bx);
  camera.rotation.set(state.pitch, state.yaw, Math.sin(state.bob) * 0.0045 * f);
  const stepIdx = Math.floor(state.bob / Math.PI);
  if (stepIdx !== lastStep) { lastStep = stepIdx; if (sp > 0.8) footstep(); }
  CART.sway += ((-yawVel * 0.02) - CART.sway) * Math.min(1, dt * 6); yawVel *= 0.85;
  // sombra segue o jogador em passos de 3 m
  const sx = Math.round(state.pos.x / 3) * 3, sz = Math.round(state.pos.z / 3) * 3;
  if (sun.target.position.x !== sx || sun.target.position.z !== sz) { sun.target.position.set(sx, 0, sz); sun.position.set(sx + 6, 16, sz + 5); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }
}

/* ---------- 11 Mira, destaque e pegar produto ---------- */
const raycaster = new THREE.Raycaster(); raycaster.far = 3.6;
const hlOutline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: BRAND.amber, side: THREE.BackSide, fog: false }));
const hlGlow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
hlOutline.userData.keep = hlGlow.userData.keep = true;
hlOutline.visible = hlGlow.visible = false; hlOutline.matrixAutoUpdate = hlGlow.matrixAutoUpdate = false;
hlOutline.frustumCulled = hlGlow.frustumCulled = false;
scene.add(hlOutline, hlGlow);
const aimOffsets = [[0, 0], [0.03, 0], [-0.03, 0], [0, 0.05], [0, -0.05]];
let pickables = [], aimTick = 0;
function computeAim() {
  camera.updateMatrixWorld();
  for (const [ox, oy] of aimOffsets) {
    raycaster.setFromCamera({ x: ox * (innerHeight / innerWidth), y: oy }, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (const h of hits) {
      if (h.object.isInstancedMesh) {
        const kd = kinds[h.object.userData.ti], it = kd.items[h.instanceId];
        if (it && !it.taken) return { kd, def: kd.def, id: h.instanceId, ti: h.object.userData.ti };
      } else break; // bloqueado por gôndola/ilha
    }
  }
  return null;
}
function showTip(def) {
  const tip = dom.tip;
  tip.querySelector('.tip-name').textContent = def.name;
  tip.querySelector('.tip-weight').textContent = def.weight;
  tip.querySelector('.tip-price').innerHTML = def.old ? `<s>${money(def.old)}</s>${money(def.price)}` : money(def.price);
  let flag = tip.querySelector('.tip-flag');
  if (def.offer) { if (!flag) { flag = document.createElement('span'); flag.className = 'tip-flag'; flag.textContent = 'OFERTA'; tip.prepend(flag); } } else if (flag) flag.remove();
}
function setAim(a) {
  const prev = state.aimed;
  if ((prev && a && prev.ti === a.ti && prev.id === a.id) || (!prev && !a)) return;
  state.aimed = a;
  dom.reticle.classList.toggle('hot', !!a); dom.tip.classList.toggle('on', !!a);
  if (a) {
    showTip(a.def);
    const m = new THREE.Matrix4().multiplyMatrices(a.kd.items[a.id].m, new THREE.Matrix4().makeScale(1.07, 1.07, 1.07));
    hlOutline.geometry = a.kd.geo; hlGlow.geometry = a.kd.geo;
    hlOutline.matrix.copy(m); hlOutline.matrixWorld.copy(m);
    const m2 = new THREE.Matrix4().multiplyMatrices(a.kd.items[a.id].m, new THREE.Matrix4().makeScale(1.015, 1.015, 1.015));
    hlGlow.matrix.copy(m2); hlGlow.matrixWorld.copy(m2);
    hlOutline.visible = hlGlow.visible = true;
  } else hlOutline.visible = hlGlow.visible = false;
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
function pickAimed() {
  if (!state.playing || state.uiOpen) return;
  setAim(computeAim());
  const a = state.aimed; if (!a) return;
  const it = a.kd.items[a.id]; if (it.taken) return;
  it.taken = true;
  it.m.decompose(_p, _q, _s);
  const startWorld = _p.clone(), qWorld = _q.clone();
  // esconde a instância (matriz com escala 0)
  const z = new THREE.Matrix4().compose(_p, new THREE.Quaternion(), new THREE.Vector3(0, 0, 0));
  a.kd.mesh.setMatrixAt(a.id, z); a.kd.mesh.instanceMatrix.needsUpdate = true;
  setAim(null); renderer.shadowMap.needsUpdate = true;
  flyToCart(a.ti, startWorld, qWorld);
}
let inFlight = 0;
function flyToCart(ti, startWorld, qWorld) {
  const kd = kinds[ti];
  updateCartRoot(0); cartPivot.updateWorldMatrix(true, false);
  const mesh = new THREE.Mesh(kd.geo, kd.mats); cartPivot.add(mesh);
  const start = cartPivot.worldToLocal(startWorld.clone());
  const parentQ = cartPivot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const q0 = parentQ.clone().multiply(qWorld);
  const idx = cartUnits.length + inFlight++;
  const end = idx < 36 ? cartSlot(idx, kd) : cartSlot(35, kd);
  const worldScale = new THREE.Vector3().setFromMatrixScale(cartPivot.matrixWorld).x;
  mesh.position.copy(start); mesh.quaternion.copy(q0); mesh.scale.setScalar(1 / worldScale);
  const qEnd = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ((idx * 53) % 9 - 4) * 0.12, 0));
  const dist = start.distanceTo(end), lift = 0.28 + dist * 0.16, prog = { t: 0 };
  gsap.to(prog, { t: 1, duration: 0.5 + dist * 0.12, ease: 'power1.inOut',
    onUpdate() {
      const t = prog.t;
      mesh.position.lerpVectors(start, end, t); mesh.position.y += 4 * lift * t * (1 - t);
      mesh.quaternion.slerpQuaternions(q0, qEnd, t);
      mesh.scale.setScalar((1 / worldScale) * (1 - t) + CART_ITEM_SCALE * t);
    },
    onComplete() {
      inFlight--; mesh.scale.setScalar(CART_ITEM_SCALE);
      if (idx < 36) cartUnits.push({ mesh, ti }); else cartPivot.remove(mesh);
      gsap.fromTo(CART, { kick: 0 }, { kick: -0.028, duration: 0.09, yoyo: true, repeat: 1, ease: 'power2.out' });
      addToCart(kd.def.id, false);
      beep();
    } });
}

/* ---------- 12 Carrinho: estado, painel e modal ---------- */
const cartCount = () => [...cart.values()].reduce((a, b) => a + b, 0);
const cartTotal = () => [...cart].reduce((a, [id, q]) => a + PRODUCTS[typeIndex[id]].price * q, 0);
const cartSavings = () => [...cart].reduce((a, [id, q]) => { const p = PRODUCTS[typeIndex[id]]; return a + (p.old ? (p.old - p.price) * q : 0); }, 0);
let toastTl = null;
function toast(msg) {
  dom.toast.innerHTML = '<span></span>'; dom.toast.firstChild.textContent = msg;
  if (toastTl) toastTl.kill();
  toastTl = gsap.timeline().fromTo(dom.toast, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }).to(dom.toast, { opacity: 0, y: -8, duration: 0.4, delay: 1.7, ease: 'power2.in' });
}
function bump() {
  gsap.fromTo([dom.cnt, dom.tot], { scale: 1.5 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.1,0.5)', overwrite: true });
  gsap.fromTo(dom.cartBtn, { y: 0 }, { y: -4, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' });
}
function addToCart(id, fromPanel) {
  const p = PRODUCTS[typeIndex[id]];
  cart.set(id, (cart.get(id) || 0) + 1);
  if (fromPanel && cartCount() <= 36) spawnCartUnit(typeIndex[id], cartUnits.length, true);
  renderCart(); bump();
  if (!fromPanel) {
    toast(`${p.name} ${t('added')}`);
    if (p.offer && !state.found.has(id)) { state.found.add(id); updateMission(); }
  }
}
function updateMission() {
  const n = Math.min(3, state.found.size);
  dom.mission.querySelectorAll('.m-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
  if (n >= 3 && !dom.mission.classList.contains('done')) {
    dom.mission.classList.add('done'); dom.mission.querySelector('.m-t').textContent = t('missionDone'); dom.mission.querySelector('.m-t').removeAttribute('data-i18n');
    dom.mission.querySelector('.m-h').style.display = 'none';
    gsap.fromTo(dom.mission, { scale: 1.08 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1,0.5)' });
    setTimeout(() => toast(t('missionDone')), 2300);
  } else if (n < 3) gsap.fromTo(dom.mission, { scale: 1.05 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
}
function swatch(p) { const w = p.brand.split(' '); return w.length > 1 ? w.slice(0, 2).map((x) => x[0]).join('') : p.brand.slice(0, 2); }
function renderCart() {
  const n = cartCount(), tot = cartTotal();
  dom.cnt.textContent = n; dom.tot.textContent = money(tot); dom.cpTotal.textContent = money(tot);
  $('#checkoutBtn').disabled = n === 0;
  if (!n) { dom.list.innerHTML = `<div class="cp-empty"><div><strong>${t('empty')}</strong>${t('emptyHint')}</div></div>`; return; }
  dom.list.innerHTML = [...cart].map(([id, q]) => {
    const p = PRODUCTS[typeIndex[id]], light = lum(p.bg) > 0.72;
    return `<div class="ln" data-id="${id}"><div class="ln-sw" style="background:${p.bg};color:${light ? BRAND.blue : '#fff'}">${swatch(p)}</div>
      <div><div class="ln-n">${p.name}</div><div class="ln-m">${p.weight} · ${money(p.price)} ${t('unit')}</div><button class="ln-rm" data-act="rm">${t('remove')}</button></div>
      <div class="ln-r"><div class="ln-p">${money(p.price * q)}</div><div class="ln-q"><button data-act="dec" aria-label="-">−</button><span>${q}</span><button data-act="inc" aria-label="+">+</button></div></div></div>`;
  }).join('');
}
dom.list.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const id = b.closest('.ln').dataset.id, act = b.dataset.act;
  if (act === 'inc') addToCart(id, true);
  else if (act === 'dec') { const q = (cart.get(id) || 0) - 1; if (q <= 0) cart.delete(id); else cart.set(id, q); rebuildCartUnits(); renderCart(); bump(); }
  else if (act === 'rm') { cart.delete(id); rebuildCartUnits(); renderCart(); bump(); }
});
function openCart() {
  if (state.uiOpen) return; state.uiOpen = true; keys.clear(); joy.x = joy.y = 0;
  try { document.exitPointerLock(); } catch (_) {}
  dom.panel.classList.add('on'); dom.panel.setAttribute('aria-hidden', 'false'); dom.scrim.classList.add('on'); $('#cartClose').focus();
}
function closeCart() {
  dom.panel.classList.remove('on'); dom.panel.setAttribute('aria-hidden', 'true'); dom.scrim.classList.remove('on'); state.uiOpen = false;
  dom.canvas.focus({ preventScroll: true });
}
dom.cartBtn.addEventListener('click', () => { if (!state.playing) return; state.uiOpen ? closeCart() : openCart(); });
$('#cartClose').addEventListener('click', closeCart); dom.scrim.addEventListener('click', () => { if (dom.modal.classList.contains('on')) closeModal(); else closeCart(); });
$('#checkoutBtn').addEventListener('click', () => { if (cartCount()) openModal(); });

let modalStage = 'summary';
function renderModal(stage) {
  modalStage = stage;
  if (stage === 'done') {
    dom.mdBody.innerHTML = `<div class="md-ok"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg></div>
      <h3 id="mdTitle">${t('thanks')}</h3><p class="md-sub">${t('thanksSub')}</p><div class="md-actions"><button class="btn-primary" id="mdAgain">${t('again')}</button></div>`;
    $('#mdAgain').addEventListener('click', () => { cart.clear(); rebuildCartUnits(); renderCart(); closeModal(); closeCart(); });
    return;
  }
  const rows = [...cart].map(([id, q]) => { const p = PRODUCTS[typeIndex[id]]; return `<div class="md-row"><span>${q}× ${p.name} <small style="color:#5b6b88">${p.weight}</small></span><b>${money(p.price * q)}</b></div>`; }).join('');
  const sv = cartSavings();
  dom.mdBody.innerHTML = `<h3 id="mdTitle">${t('modalTitle')}</h3><p class="md-sub">${t('modalSub')}</p>
    <div class="md-rows">${rows}</div>
    ${sv > 0 ? `<div class="md-save">${t('savings')}: ${money(sv)}</div>` : ''}
    <div class="md-sum"><span>${t('items')}: ${cartCount()}</span><strong>${money(cartTotal())}</strong></div>
    <p class="md-note">${t('noPay')}</p>
    <div class="md-actions"><button class="btn-primary" id="mdConfirm">${t('confirm')}</button><button class="btn-ghost" id="mdBack">${t('back')}</button></div>`;
  $('#mdConfirm').addEventListener('click', () => renderModal('done'));
  $('#mdBack').addEventListener('click', () => { closeModal(); closeCart(); });
}
function openModal() { renderModal('summary'); dom.modal.classList.add('on'); dom.modal.setAttribute('aria-hidden', 'false'); setTimeout(() => { const b = $('#mdConfirm'); if (b) b.focus(); }, 60); }
function closeModal() { dom.modal.classList.remove('on'); dom.modal.setAttribute('aria-hidden', 'true'); }
dom.modal.addEventListener('click', (e) => { if (e.target === dom.modal) closeModal(); });

/* ---------- 13 Áudio (WebAudio gerado, sem arquivos) ---------- */
const audio = { ctx: null, master: null, noiseBuf: null };
function initAudio() {
  if (audio.ctx) { audio.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = audio.ctx = new AC(); const m = audio.master = ctx.createGain(); m.gain.value = state.muted ? 0 : 1; m.connect(ctx.destination);
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
  audio.noiseBuf = buf;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = ctx.createGain(); g.gain.value = 0.16;
  src.connect(lp).connect(g).connect(m); src.start();
  const src2 = ctx.createBufferSource(); src2.buffer = buf; src2.loop = true; src2.playbackRate.value = 1.7;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.6; const g2 = ctx.createGain(); g2.gain.value = 0.012;
  src2.connect(bp).connect(g2).connect(m); src2.start();
  [50, 100.4].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = i ? 0.006 : 0.012; o.connect(og).connect(m); o.start(); });
  setInterval(() => { if (state.playing && !document.hidden) chime(); }, 52000);
}
function tone(freq, t0, dur, vol, type = 'sine') {
  const ctx = audio.ctx; if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + t0);
  g.gain.setValueAtTime(0.0001, ctx.currentTime + t0); g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
  o.connect(g).connect(audio.master); o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.05);
}
function beep() { tone(988, 0, 0.12, 0.16); tone(1319, 0.09, 0.2, 0.16); }
function chime() { tone(659, 0, 1.2, 0.025); tone(523, 0.45, 1.5, 0.025); }
function footstep() {
  const ctx = audio.ctx; if (!ctx || state.muted) return;
  const s = ctx.createBufferSource(); s.buffer = audio.noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
  s.connect(f).connect(g).connect(audio.master); s.start(0, Math.random() * 2, 0.14);
}
dom.mute.addEventListener('click', () => {
  state.muted = !state.muted; dom.mute.classList.toggle('muted', state.muted); dom.mute.setAttribute('aria-label', state.muted ? t('unmute') : t('mute'));
  if (audio.master) audio.master.gain.setTargetAtTime(state.muted ? 0 : 1, audio.ctx.currentTime, 0.05);
});

/* ---------- 14 Minimapa ---------- */
const mg = dom.mini.getContext('2d');
function drawMini() {
  const W = dom.mini.width, H = dom.mini.height, sx = W / 42, sz = H / 54, X = (x) => (x - WORLD.x0) * sx, Z = (z) => (z - WORLD.z0) * sz;
  mg.clearRect(0, 0, W, H);
  mg.fillStyle = 'rgba(233,238,247,.95)'; mg.fillRect(0, 0, W, H);
  mg.fillStyle = 'rgba(255,138,0,.28)'; mg.fillRect(0, Z(-9.8), W, 4); mg.strokeStyle = BRAND.blueD; mg.lineWidth = 4; mg.strokeRect(2, 2, W - 4, H - 4);
  AISLE_X.forEach((gx, i) => {
    mg.fillStyle = BRAND.blue; mg.beginPath(); mg.roundRect(X(gx - 1.3), Z(G.z1), 2.6 * sx, Z(G.z0) - Z(G.z1), 6); mg.fill();
    mg.fillStyle = BRAND.orange; mg.beginPath(); mg.arc(X(gx), Z(G.z0) + 22, 15, 0, 7); mg.fill();
    mg.fillStyle = '#fff'; mg.font = '800 17px Manrope, sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText(i + 1, X(gx), Z(G.z0) + 23);
  });
  ISLANDS.forEach((s) => { mg.fillStyle = BRAND.orange; mg.beginPath(); mg.roundRect(X(s.x - 2.1), Z(s.z - 1.2), 4.2 * sx, 2.4 * sz, 6); mg.fill(); });
  // corredor atual
  let cur = '';
  AISLE_X.forEach((gx, i) => { if (Math.abs(state.pos.x - gx) < 3.5 && state.pos.z < G.z0 && state.pos.z > G.z1) cur = `${AISLES[i].n} ${AISLES[i].name}`; });
  if (cur) { mg.fillStyle = 'rgba(7,42,102,.9)'; mg.fillRect(0, 0, W, 34); mg.fillStyle = '#fff'; mg.font = '800 18px Manrope, sans-serif'; mg.textAlign = 'center'; mg.fillText(cur, W / 2, 18, W - 10); }
  // jogador: cone de visão + seta
  const px = X(state.pos.x), pz = Z(state.pos.z);
  mg.save(); mg.translate(px, pz); mg.rotate(-state.yaw);
  mg.fillStyle = 'rgba(255,138,0,.28)'; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 46, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); mg.closePath(); mg.fill();
  mg.fillStyle = BRAND.orange; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -13); mg.lineTo(9, 10); mg.lineTo(0, 5); mg.lineTo(-9, 10); mg.closePath(); mg.fill(); mg.stroke();
  mg.restore();
}

/* ---------- 15 Loop principal e boot ---------- */
let last = performance.now(), frameN = 0, running = false, raf = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; frameN++;
  if (state.playing) {
    updateMove(dt);
    if (frameN % 3 === 0 && !state.uiOpen) setAim(computeAim());
    if (frameN % 3 === 0) drawMini();
    if (state.aimed) hlOutline.material.color.setHSL(0.11, 1, 0.5 + Math.sin(now / 160) * 0.08);
  } else { // pré-entrada: câmera lenta flutuando
    camera.position.set(Math.sin(now / 5000) * 1.2, 2.6, 9); camera.rotation.set(-0.1, Math.sin(now / 7000) * 0.2, 0);
  }
  updateCartRoot(dt);
  renderer.info.reset(); renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(cartScene, camera);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(raf); running = false; if (audio.ctx) audio.ctx.suspend(); keys.clear(); }
  else if (!running) { last = performance.now(); running = true; raf = requestAnimationFrame(frame); if (audio.ctx && !state.muted) audio.ctx.resume(); }
});

let shown = 0;
function progress(v, label) {
  gsap.to({ v: shown }, { v, duration: 0.35, ease: 'power1.out', onUpdate() { shown = this.targets()[0].v; dom.fill.style.width = shown + '%'; dom.pct.textContent = Math.round(shown) + '%'; } });
  if (label) $('#ldTxt').textContent = label;
}
async function boot() {
  applyLang('pt');
  progress(6);
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('700 20px Manrope')]), new Promise((r) => setTimeout(r, 2500))]); } catch (_) {}
  resize(); await tick();
  buildEnv(); progress(14); await tick();
  makeKinds(); progress(30); await tick();
  buildShell(); progress(52); await tick();
  buildGondolas(); progress(68); await tick();
  buildIslands(); progress(78); await tick();
  buildInstances(); pickables = [...kinds.map((k) => k.mesh), ...occluders]; progress(90); await tick();
  buildCart(); renderCart();
  mergeStatic();
  // congela matrizes dos objetos estáticos
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o !== sun.target && !o.isLight) { o.matrixAutoUpdate = false; } });
  hlOutline.matrixAutoUpdate = hlGlow.matrixAutoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  progress(100, t('ready')); await tick();
  running = true; raf = requestAnimationFrame(frame);
  setTimeout(() => { dom.enter.disabled = false; dom.enter.focus(); }, 500);
}
dom.enter.addEventListener('click', () => {
  initAudio();
  state.playing = true; state.shownLockHint = true; state.pos.set(0, EYE, 9); state.yaw = 0; state.pitch = -0.04;
  dom.hud.hidden = false;
  gsap.to(dom.loader, { opacity: 0, duration: 0.7, ease: 'power2.inOut', onComplete: () => { dom.loader.style.display = 'none'; } });
  tryLock();
  setTimeout(() => { dom.hint.classList.add('off'); }, 14000);
  if (!isTouch) setTimeout(() => { dom.lockhint.hidden = state.locked; setTimeout(() => (dom.lockhint.hidden = true), 5000); }, 800);
});

/* Hooks de teste/depuração (não afetam o uso normal) */
window.__atacadao = {
  state, cart, kinds, camera, CART, cartPivot,
  fill(ids) { ids.forEach((id) => cart.set(id, (cart.get(id) || 0) + 1)); rebuildCartUnits(); renderCart(); buildCartPose(); },
  pose(o) { Object.assign(CART, o); buildCartPose(); },
  info: () => ({ x: state.pos.x, z: state.pos.z, yaw: state.yaw, pitch: state.pitch, count: cartCount(), total: cartTotal(), aimed: state.aimed && state.aimed.def.id, locked: state.locked, instances: kinds.reduce((a, k) => a + k.items.length, 0), types: kinds.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  /* posiciona o jogador diante da instância mais próxima de um produto e olha para ela */
  aimAt(id) {
    const ti = typeIndex[id], kd = kinds[ti]; let best = null, bd = 1e9;
    kd.items.forEach((it, i) => { if (it.taken) return; const p = new THREE.Vector3().setFromMatrixPosition(it.m); const d = p.distanceTo(state.pos); if (d < bd) { bd = d; best = { it, i, p }; } });
    if (!best) return false;
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(best.it.m));
    state.pos.set(best.p.x + n.x * 1.3, EYE, best.p.z + n.z * 1.3); state.vel.set(0, 0, 0);
    const dx = best.p.x - state.pos.x, dz = best.p.z - state.pos.z, dy = best.p.y - EYE;
    state.yaw = Math.atan2(-dx, -dz); state.pitch = Math.atan2(dy, Math.hypot(dx, dz)); return true;
  },
};

if (!window.WebGLRenderingContext) { $('#ldTxt').textContent = 'WebGL indisponível'; }
else boot().catch((e) => { console.error(e); $('#ldTxt').textContent = 'Erro ao carregar'; });
