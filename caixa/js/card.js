// Cartão CAIXA 3D (conceito). Three.js r160, sem dependências além do importmap.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const TAU = Math.PI * 2;

// Paleta oficial (cores-nm-root.css do site caixa.gov.br)
export const VARIANTS = {
  azul:    { label: 'Azul',    bg: '#0033FF', a: '#FF8A16', b: '#FFFFFF', ink: '#FFFFFF', edge: '#001FBB', back: '#0A2FD0', deco: '#0029D6' },
  laranja: { label: 'Laranja', bg: '#FF8A16', a: '#0033FF', b: '#FFFFFF', ink: '#001364', edge: '#C75300', back: '#E3650D', deco: '#FFA743' },
  verde:   { label: 'Verde',   bg: '#00B62E', a: '#FFD746', b: '#FFFFFF', ink: '#FFFFFF', edge: '#206946', back: '#0B8F2A', deco: '#009E28' },
  rosa:    { label: 'Rosa',    bg: '#F25A94', a: '#620537', b: '#FFFFFF', ink: '#FFFFFF', edge: '#9A1F55', back: '#D8407C', deco: '#E4467F' },
  lilas:   { label: 'Lilás',   bg: '#AD74EF', a: '#2F0C3D', b: '#FFFFFF', ink: '#2F0C3D', edge: '#7B4BC4', back: '#9560DD', deco: '#BC8AF4' },
  marinho: { label: 'Marinho', bg: '#001364', a: '#FF8A16', b: '#0080FF', ink: '#FFFFFF', edge: '#000A33', back: '#000F4D', deco: '#001B8A' },
};

const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb2css = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const KEYS = ['bg', 'a', 'b', 'ink', 'edge', 'back', 'deco'];
const colorsOf = v => Object.fromEntries(KEYS.map(k => [k, hex2rgb(VARIANTS[v][k])]));
const mixColors = (A, B, t) => Object.fromEntries(KEYS.map(k => [k, A[k].map((x, i) => x + (B[k][i] - x) * t)]));

// Logo oficial (nm-caixa-neg-02.svg): viewBox 109.9 x 26.6
const XP = {
  a1: 'm71.8,7.8v10.6s-7.1,5.9-7.9,6.6c-.8.7-1.9,1.2-3.1,1.2h-2v-7.5l13-10.9h0Z',
  b1: 'm71.8,7.8v10.6s7.1,5.9,7.9,6.6c.8.7,1.9,1.2,3.1,1.2h2v-7.5l-13-10.9h0Z',
  b2: 'm63.9,1.2c-.8-.7-1.9-1.2-3.1-1.2h-2v7.5l6.6,5.6,6.4-5.3h0s-7.1-6-7.9-6.6Z',
  a2: 'm82.8,0C81.6,0,80.5.5,79.7,1.2c-.8.6-7.9,6.6-7.9,6.6h0l6.4,5.3,6.6-5.5V.1h-2V0Z',
};
const WORD = [
  'm106.8,2.3C104.7.5,101.9,0,98.3,0h-8.9v6.7h7.1c3.7,0,5.4.7,5.7,3.4h-2.7c-8.2,0-12.6,3.2-12.6,9,0,5.2,3.6,7.5,8.1,7.5,2.8,0,5.5-.9,7.5-3.2.6,1.6,1.8,2.8,4.1,2.8h3.3v-15.4c-.1-3.6-.9-6.6-3.1-8.5h0Zm-4.7,14.2c0,2.6-2.1,4.2-4.6,4.2-2,0-3.1-.9-3.1-2.4,0-1.8,1.4-3,5.7-3h2.1v1.2h-.1Z',
  'm40.7,2.3C38.6.5,35.8,0,32.2,0h-8.9v6.7h7.1c3.7,0,5.4.7,5.7,3.4h-2.7c-8.2,0-12.6,3.2-12.6,9,0,5.2,3.6,7.5,8.1,7.5,2.8,0,5.5-.9,7.5-3.2.6,1.6,1.8,2.8,4.1,2.8h3.3v-15.4c0-3.6-.9-6.6-3.1-8.5h0Zm-4.6,14.2c0,2.6-2.1,4.2-4.6,4.2-2,0-3.1-.9-3.1-2.4,0-1.8,1.4-3,5.7-3h2.1v1.2h-.1Z',
  'm8,13.1c0,4.1,2.6,6.4,6.8,6.4h4v6.7h-4.6c-8.4,0-14.2-4.3-14.2-13.1S5.8,0,14.2,0h4.5v6.7h-4c-4.1.1-6.7,2.3-6.7,6.4h0Z',
  'M47.5 0h8v26.2h-8z',
];
const P = Object.fromEntries(Object.entries(XP).map(([k, v]) => [k, new Path2D(v)]));
const PW = WORD.map(d => new Path2D(d));

export const CARD = { W: 1400, H: 883, ratio: 1400 / 883 };

function drawX(ctx, cx, cy, size, ca, cb) {
  ctx.save();
  ctx.translate(cx, cy); const k = size / 26.2; ctx.scale(k, k); ctx.translate(-71.8, -13.1);
  ctx.fillStyle = ca; ctx.fill(P.a1); ctx.fill(P.a2);
  ctx.fillStyle = cb; ctx.fill(P.b1); ctx.fill(P.b2);
  ctx.restore();
}
function drawWordmark(ctx, x, y, w, color, xa) {
  ctx.save(); ctx.translate(x, y); const k = w / 109.9; ctx.scale(k, k);
  ctx.fillStyle = color; PW.forEach(p => ctx.fill(p)); ctx.fill(P.b1); ctx.fill(P.b2);
  ctx.fillStyle = xa; ctx.fill(P.a1); ctx.fill(P.a2);
  ctx.restore();
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function drawFront(ctx, st) {
  const { W, H } = CARD, c = st.col;
  const bg = rgb2css(c.bg), a = rgb2css(c.a), b = rgb2css(c.b), ink = rgb2css(c.ink), deco = rgb2css(c.deco);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // formas chapadas ao fundo (linguagem da marca)
  ctx.fillStyle = deco;
  ctx.beginPath(); ctx.arc(W * 0.1, H * 1.05, H * 0.72, 0, TAU); ctx.fill();
  // X gigante cortado pela borda, como na identidade
  drawX(ctx, W * 0.79, H * 0.56, H * 0.96, a, b);
  // wordmark
  drawWordmark(ctx, W * 0.07, H * 0.085, W * 0.27, ink, a);
  // chip
  const cx = W * 0.075, cy = H * 0.36, cw = W * 0.135, ch = cw * 0.76;
  const g = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch); g.addColorStop(0, '#FFE08A'); g.addColorStop(1, '#E9AE3C');
  ctx.fillStyle = g; rr(ctx, cx, cy, cw, ch, cw * 0.16); ctx.fill();
  ctx.strokeStyle = 'rgba(140,86,10,.55)'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + ch * 0.34); ctx.lineTo(cx + cw * 0.34, cy + ch * 0.34); ctx.lineTo(cx + cw * 0.34, cy);
  ctx.moveTo(cx, cy + ch * 0.66); ctx.lineTo(cx + cw * 0.34, cy + ch * 0.66); ctx.lineTo(cx + cw * 0.34, cy + ch);
  ctx.moveTo(cx + cw, cy + ch * 0.34); ctx.lineTo(cx + cw * 0.66, cy + ch * 0.34); ctx.lineTo(cx + cw * 0.66, cy);
  ctx.moveTo(cx + cw, cy + ch * 0.66); ctx.lineTo(cx + cw * 0.66, cy + ch * 0.66); ctx.lineTo(cx + cw * 0.66, cy + ch);
  ctx.stroke();
  rr(ctx, cx + cw * 0.34, cy + ch * 0.28, cw * 0.32, ch * 0.44, cw * 0.06); ctx.stroke();
  // aproximação (contactless)
  ctx.strokeStyle = ink; ctx.lineWidth = 11; ctx.lineCap = 'round';
  const nx = cx + cw + W * 0.05, ny = cy + ch / 2;
  for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.arc(nx - 28, ny, 22 + i * 22, -0.62, 0.62); ctx.stroke(); }
  // número, validade, nome
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${W * 0.056}px CaixaText, sans-serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${W * 0.004}px`;
  ctx.fillText(st.number, W * 0.07, H * 0.735);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `500 ${W * 0.022}px CaixaText, sans-serif`;
  ctx.globalAlpha = 0.85; ctx.fillText('VÁLIDO ATÉ  11/31', W * 0.07, H * 0.815); ctx.globalAlpha = 1;
  let name = (st.name || 'SEU NOME AQUI').toUpperCase(), fs = W * 0.04;
  ctx.font = `700 ${fs}px CaixaDisplay, sans-serif`;
  while (ctx.measureText(name).width > W * 0.56 && fs > 20) { fs -= 2; ctx.font = `700 ${fs}px CaixaDisplay, sans-serif`; }
  ctx.fillText(name, W * 0.07, H * 0.915);
  // bandeira fictícia "vela"
  const bx = W * 0.915, by = H * 0.885;
  ctx.fillStyle = 'rgba(0,19,100,.38)'; rr(ctx, W * 0.745, H * 0.80, W * 0.18, H * 0.135, H * 0.067); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(W * 0.77, H * 0.905); ctx.lineTo(W * 0.77, H * 0.83); ctx.lineTo(W * 0.805, H * 0.905); ctx.closePath(); ctx.fill();
  ctx.font = `italic 700 ${W * 0.042}px CaixaDisplay, sans-serif`; ctx.fillText('vela', W * 0.815, by + 4);
}

function drawBack(ctx, st) {
  const { W, H } = CARD, c = st.col;
  const back = rgb2css(c.back), ink = rgb2css(c.ink);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = back; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgb2css(c.deco); ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.arc(W * 0.95, H * 1.0, H * 0.7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#0B0F1A'; ctx.fillRect(0, H * 0.11, W, H * 0.2);
  // faixa de assinatura
  const sx = W * 0.07, sy = H * 0.42, sw = W * 0.62, sh = H * 0.16;
  ctx.fillStyle = '#F6F9F9'; ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = 'rgba(0,51,255,.22)'; ctx.lineWidth = 3;
  for (let x = sx - sh; x < sx + sw; x += 26) { ctx.beginPath(); ctx.moveTo(x, sy + sh); ctx.lineTo(x + sh, sy); ctx.stroke(); }
  ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip(); ctx.restore();
  ctx.fillStyle = '#fff'; rr(ctx, sx + sw + W * 0.025, sy, W * 0.14, sh, 14); ctx.fill();
  ctx.fillStyle = '#0B0F1A'; ctx.font = `italic 700 ${W * 0.04}px CaixaText, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('123', sx + sw + W * 0.025 + W * 0.07, sy + sh * 0.7); ctx.textAlign = 'left';
  ctx.fillStyle = ink; ctx.globalAlpha = 0.9;
  ctx.font = `500 ${W * 0.0235}px CaixaText, sans-serif`;
  ctx.fillText('Cartão de conceito. Sem vínculo oficial com a CAIXA.', sx, H * 0.70);
  ctx.fillText('Nenhum dado real. Não use para compras.', sx, H * 0.75);
  ctx.globalAlpha = 1;
  drawWordmark(ctx, W * 0.07, H * 0.85, W * 0.2, ink, rgb2css(c.a));
  ctx.fillStyle = ink; ctx.font = `500 ${W * 0.02}px CaixaText, sans-serif`; ctx.textAlign = 'right';
  ctx.fillText('0800 000 0000', W * 0.93, H * 0.915); ctx.textAlign = 'left';
}

function rrShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function remapUV(geo, w, h) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
}

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

export function createStage(canvas, { name = '', variant = 'azul', number = '5412 7500 0000 2026' } = {}) {
  if (!webglOK()) return null;
  let renderer;
  // sem MSAA em renderizadores de software (swiftshader) para manter fluidez
  let aa = true;
  try {
    const t = document.createElement('canvas').getContext('webgl'); const e = t.getExtension('WEBGL_debug_renderer_info');
    if (e && /swiftshader|software/i.test(t.getParameter(e.UNMASKED_RENDERER_WEBGL))) aa = false;
  } catch (e) { /* ignore */ }
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: aa, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env;
  const WORLD_H = 10, FOV = 28;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 100);
  const camZ = (WORLD_H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); camera.position.set(0, 0, camZ);
  const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(-4, 6, 8); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbfd4ff, 0.55));

  // estado de cor/texto
  const st = { col: colorsOf(variant), name, number };
  const mk = () => { const c = document.createElement('canvas'); c.width = CARD.W; c.height = CARD.H; return c; };
  const fc = mk(), bc = mk(); const fx = fc.getContext('2d'), bx = bc.getContext('2d');
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const ft = tex(fc), bt = tex(bc);
  // redesenho por face e com limite durante a transição de cor (evita upload de textura a cada quadro)
  let fDirty = true, bDirty = true, tweening = false, tc = 0, facingFront = true, dirty = true;
  const redraw = (force) => {
    if (tweening && !force) {
      if (++tc % 3) return;
      if (facingFront) { drawFront(fx, st); ft.needsUpdate = true; bDirty = true; } else { drawBack(bx, st); bt.needsUpdate = true; fDirty = true; }
      return;
    }
    if (fDirty || force) { drawFront(fx, st); ft.needsUpdate = true; fDirty = false; }
    if (bDirty || force) { drawBack(bx, st); bt.needsUpdate = true; bDirty = false; }
    dirty = false;
  };

  // geometria
  const CW = 3.4, CH = CW / CARD.ratio, R = 0.17, BV = 0.026, DEP = 0.045;
  const group = new THREE.Group(); scene.add(group);
  const card = new THREE.Group(); group.add(card);
  const bodyGeo = new THREE.ExtrudeGeometry(rrShape(CW - 2 * BV, CH - 2 * BV, R - BV), { depth: DEP, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 4, curveSegments: 28 });
  bodyGeo.translate(0, 0, -DEP / 2);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x001fbb, roughness: 0.4, metalness: 0.05 });
  card.add(new THREE.Mesh(bodyGeo, edgeMat));
  const half = DEP / 2 + BV;
  const PWd = CW - 2 * BV - 0.012, PHd = CH - 2 * BV - 0.012;
  const faceMat = map => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.3, metalness: 0, envMapIntensity: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fGeo = new THREE.ShapeGeometry(rrShape(PWd, PHd, R - BV - 0.006), 28); remapUV(fGeo, PWd, PHd);
  const front = new THREE.Mesh(fGeo, faceMat(ft)); front.position.z = half + 0.0015; card.add(front);
  const back = new THREE.Mesh(fGeo.clone(), faceMat(bt)); back.rotation.y = Math.PI; back.position.z = -half - 0.0015; card.add(back);

  // sombra suave (plano atrás, como sombra projetada em parede)
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 340; const sx = sc.getContext('2d');
  sx.filter = 'blur(26px)'; sx.fillStyle = 'rgba(0,19,100,.9)'; sx.beginPath(); sx.roundRect(60, 60, 392, 220, 30); sx.fill();
  const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.33, CW * 1.33 * 340 / 512), new THREE.MeshBasicMaterial({ map: stex, transparent: true, opacity: 0.26, depthWrite: false }));
  shadow.position.set(0.18, -0.34, -0.55); card.add(shadow);

  // chave (Habitação)
  const keyG = new THREE.Group(); card.add(keyG);
  const yel = new THREE.MeshStandardMaterial({ color: 0xffd746, roughness: 0.35, emissive: 0xffa743, emissiveIntensity: 0.25, envMapIntensity: 0.6 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 18, 40), yel); keyG.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.25, 0.2), yel); shaft.position.y = -0.85; keyG.add(shaft);
  [[-0.95, 0.34], [-1.3, 0.28]].forEach(([y, l]) => { const t = new THREE.Mesh(new THREE.BoxGeometry(l, 0.17, 0.2), yel); t.position.set(0.1 + l / 2, y, 0); keyG.add(t); });
  keyG.position.set(-CW * 0.5 - 0.1, CH * 0.12, -0.06); keyG.rotation.z = -Math.PI / 2 + 0.25; keyG.scale.setScalar(0.001); keyG.visible = false;

  const corners = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(new THREE.Vector3(x * CW / 2, y * CH / 2, z * half));
  const v = new THREE.Vector3();
  let vw = innerWidth, vh = innerHeight, pxrMax = Math.min(devicePixelRatio || 1, 1.5), pxr = pxrMax;

  const api = {
    renderer, st, dirty: () => dirty,
    setPR(delta) { const n = Math.max(1, pxr + delta); if (n === pxr) return false; pxr = n; renderer.setPixelRatio(pxr); renderer.setSize(vw, vh, false); return true; },
     aspect: CARD.ratio, frontCanvas: fc, backCanvas: bc,
    resize(w = innerWidth, h = innerHeight) {
      vw = w; vh = h; pxr = Math.min(pxr || 99, pxrMax);
      renderer.setPixelRatio(pxr); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    },
    // pose em pixels de viewport; wpx = largura do cartão em px
    apply({ cx, cy, wpx, rx = 0, ry = 0, rz = 0, key: k = 0, shadow: sh = 1 }) {
      facingFront = Math.cos(ry) >= 0;
      const wpp = WORLD_H / vh, s = wpx * wpp / CW;
      group.position.set((cx - vw / 2) * wpp, -(cy - vh / 2) * wpp, 0);
      group.scale.setScalar(s);
      card.rotation.set(rx, ry, rz, 'YXZ');
      shadow.material.opacity = 0.26 * sh;
      const kk = Math.max(0.0001, k); keyG.visible = k > 0.01; keyG.scale.setScalar(kk);
    },
    setName(n) { st.name = n; dirty = true; fDirty = bDirty = true; },
    setVariant(name, dur = 0.7) {
      const from = JSON.parse(JSON.stringify(st.col)), to = colorsOf(name);
      if (api._tw) api._tw.kill();
      tweening = false;
      const o = { t: 0 };
      if (!window.gsap || dur <= 0) { st.col = to; dirty = true; fDirty = bDirty = true; return; }
      tweening = true;
      api._tw = window.gsap.to(o, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate() { st.col = mixColors(from, to, o.t); dirty = true; }, onComplete() { tweening = false; st.col = to; fDirty = bDirty = true; dirty = true; } });
    },
    rect() {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      card.updateWorldMatrix(true, false);
      for (const c of corners) {
        v.copy(c).applyMatrix4(card.matrixWorld).project(camera);
        const px = (v.x * 0.5 + 0.5) * vw, py = (-v.y * 0.5 + 0.5) * vh;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    },
    render() {
      if (dirty) { edgeMat.color.setRGB(...st.col.edge.map(c => c / 255), THREE.SRGBColorSpace); redraw(); }
      renderer.render(scene, camera);
    },
    redrawNow() { edgeMat.color.setRGB(...st.col.edge.map(c => c / 255), THREE.SRGBColorSpace); redraw(true); },
  };
  api.resize();
  api.redrawNow();
  // quando as fontes chegarem, redesenha a textura
  if (document.fonts) document.fonts.ready.then(() => { dirty = true; fDirty = bDirty = true; });
  return api;
}

// Fallback 2D (sem WebGL): imagem do cartão com a mesma lógica de pose
export function createFallback(el, opts = {}) {
  const st = { col: colorsOf(opts.variant || 'azul'), name: opts.name || '', number: '5412 7500 0000 2026' };
  const fc = document.createElement('canvas'); fc.width = CARD.W; fc.height = CARD.H;
  const bc = document.createElement('canvas'); bc.width = CARD.W; bc.height = CARD.H;
  const img = new Image(); img.alt = 'Cartão CAIXA'; img.className = 'fb-img'; img.draggable = false;
  el.appendChild(img);
  let dirty = true, cur = 'front';
  const api = {
    aspect: CARD.ratio, st, dirty: () => false, setPR: () => false,
    setName(n) { st.name = n; dirty = true; },
    setVariant(name) { st.col = colorsOf(name); dirty = true; },
    resize() {},
    apply({ cx, cy, wpx, ry = 0, rz = 0 }) {
      const side = Math.cos(ry) >= 0 ? 'front' : 'back';
      if (dirty || side !== cur) { drawFront(fc.getContext('2d'), st); drawBack(bc.getContext('2d'), st); img.src = (side === 'front' ? fc : bc).toDataURL('image/webp', 0.9); cur = side; dirty = false; }
      const h = wpx / CARD.ratio;
      img.style.cssText = `width:${wpx}px;height:${h}px;transform:translate(${cx - wpx / 2}px,${cy - h / 2}px) rotate(${rz}rad) scaleX(${Math.max(0.12, Math.abs(Math.cos(ry)))})`;
    },
    rect() { const r = img.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; },
    render() {},
  };
  return api;
}
