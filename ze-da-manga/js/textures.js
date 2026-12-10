// Texturas procedurais pequenas (canvas). Sem arquivos de imagem para a manga.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// value noise periódico em x
function makeNoise(seed, W = 16, H = 16) {
  const r = rng(seed), g = new Float32Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const sm = t => t * t * (3 - 2 * t);
  return (x, y, px = W) => { // x em [0,1) periódico; y livre
    const X = x * px, Y = y * H, xi = Math.floor(X), yi = Math.floor(Y), fx = sm(X - xi), fy = sm(Y - yi);
    const a = (xx, yy) => g[(((yy % H) + H) % H) * W + (((xx % px) + px) % px) % W];
    return (a(xi, yi) * (1 - fx) + a(xi + 1, yi) * fx) * (1 - fy) + (a(xi, yi + 1) * (1 - fx) + a(xi + 1, yi + 1) * fx) * fy;
  };
}
const N1 = makeNoise(11), N2 = makeNoise(23), N3 = makeNoise(37);
const fbm = (x, y) => N1(x, y, 4) * .55 + N2(x, y * 2, 8) * .3 + N3(x, y * 4, 16) * .15;

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function tex(canvas, { repeat = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true; return t;
}

export function skinCanvas(m) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
  const A = hex(m.skin.a), B = hex(m.skin.b), Cc = hex(m.skin.c), BL = m.skin.blush ? hex(m.skin.blush) : null;
  for (let y = 0; y < H; y++) {
    const v = y / H; // 0 haste ... 1 ponta
    for (let x = 0; x < W; x++) {
      const u = x / W, n = fbm(u, v * 1.2), n2 = N2(u, v * 3, 8);
      let col = v < .5 ? mix(A, B, sstep(0.05, .5, v)) : mix(B, Cc, sstep(.5, 1, v));
      col = mix(col, mix(col, A, .5), n2 * .5);
      col = col.map(k => k * (0.88 + n * .22));
      if (BL) {
        // rubor de sol em um lado, manchado
        const side = Math.cos((u - .78) * Math.PI * 2) * .5 + .5;
        const k = sstep(.35, .95, side * .9 + n * .55 - .12) * (0.55 + .45 * sstep(.15, .6, v));
        col = mix(col, BL, k * .95);
      }
      const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // pintinhas (lenticelas)
  const r = rng(99), dot = hex(m.skin.dots);
  for (let i = 0; i < 700; i++) {
    const x = r() * W, y = (0.08 + r() * .88) * H, s = 0.7 + r() * 1.5;
    ctx.fillStyle = `rgba(${dot[0]},${dot[1]},${dot[2]},${.35 + r() * .4})`;
    for (const ox of [0, -W, W]) { ctx.beginPath(); ctx.ellipse(x + ox, y, s, s * .8, 0, 0, 6.3); ctx.fill(); }
  }
  // brilho de cera: faixas suaves
  const gl = ctx.createLinearGradient(0, 0, W, 0); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.5, 'rgba(255,255,255,.05)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  return c;
}
export const skinTexture = m => tex(skinCanvas(m));

export function fleshCanvas(m) {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
  const A = hex(m.flesh.a), B = hex(m.flesh.b);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const fib = N2(u, v * .5, 24) * .6 + N3(u, v * .8, 16) * .4; // fibras estiradas em v
    const n = N1(u, v, 4);
    let col = mix(A, B, sstep(.15, .85, fib * .8 + n * .35));
    col = col.map(k => Math.min(255, k * (0.94 + fib * .12)));
    const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c;
}
export const fleshTexture = m => tex(fleshCanvas(m));

export function woodTexture() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  ctx.fillStyle = '#D9A566'; ctx.fillRect(0, 0, W, H);
  const r = rng(5);
  for (let i = 0; i < 90; i++) {
    const y = r() * H, h = 1 + r() * 5;
    ctx.fillStyle = `rgba(${r() > .5 ? '120,68,26' : '255,220,160'},${.05 + r() * .12})`;
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x * .02 + i) * 3);
    for (let x = W; x >= 0; x -= 32) ctx.lineTo(x, y + h + Math.sin(x * .02 + i) * 3);
    ctx.fill();
  }
  return tex(c);
}

export function clothTexture() {
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF1C9'; ctx.fillRect(0, 0, W, W);
  const n = 8, s = W / n;
  ctx.fillStyle = 'rgba(242,154,46,.32)';
  for (let i = 0; i < n; i += 2) { ctx.fillRect(i * s, 0, s, W); }
  ctx.fillStyle = 'rgba(242,154,46,.32)';
  for (let i = 0; i < n; i += 2) { ctx.fillRect(0, i * s, W, s); }
  const t = tex(c, { repeat: true }); t.repeat.set(10, 6); return t;
}

export function blobTexture(color = '0,0,0', a = .45) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(.6, `rgba(${color},${a * .45})`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); return tex(c);
}

export function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16, 16, 13, 0, 6.3); ctx.fill();
  const t = new THREE.CanvasTexture(c); return t;
}

export function maskCanvas(w = 1024, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); return c;
}
