// Texturas procedurais das pulseiras (cor + relevo), uma por tira. Sem compressao: 16 px/mm.
import * as THREE from 'three';

export const PXMM = 16;
function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function css(c) { return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function shade(c, k) { return k >= 0 ? mix(c, [255, 255, 255], k) : mix(c, [0, 0, 0], -k); }
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function tile(w, h, fn) { const c = cv(w, h), x = c.getContext('2d'); fn(x, w, h); return c; }

// trama de tecido (loop): fileiras horizontais com leve variacao
function weaveTile(base, light, dark, pitch, seed) {
  return tile(pitch * 8, pitch * 8, (x, w, h) => {
    const r = rng(seed);
    x.fillStyle = css(base); x.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const px = i * pitch, py = j * pitch, up = (i + j) % 2 === 0;
      const g = x.createLinearGradient(px, py, px, py + pitch);
      const k = 0.05 + r() * 0.08;
      g.addColorStop(0, css(shade(base, up ? k : -k * 1.2))); g.addColorStop(0.55, css(base)); g.addColorStop(1, css(shade(base, up ? -k * 1.4 : k * 0.8)));
      x.fillStyle = g; x.fillRect(px, py + 0.5, pitch - 0.5, pitch - 0.5);
    }
  });
}
function weaveBump(pitch, seed) {
  return tile(pitch * 8, pitch * 8, (x, w, h) => {
    const r = rng(seed); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const px = i * pitch, py = j * pitch, up = (i + j) % 2 === 0;
      const g = x.createLinearGradient(px, py, px, py + pitch);
      g.addColorStop(0, up ? '#cfcfcf' : '#555'); g.addColorStop(0.5, up ? '#ffffff' : '#7a7a7a'); g.addColorStop(1, up ? '#555' : '#e0e0e0');
      x.fillStyle = g; x.fillRect(px, py, pitch - 1, pitch - 1);
    }
  });
}
function fillPattern(ctx, tileC, W, H) { ctx.fillStyle = ctx.createPattern(tileC, 'repeat'); ctx.fillRect(0, 0, W, H); }

function edgeVignette(ctx, W, H, strength = 0.28) {
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

/**
 * Retorna { map, bump } (canvas). u = largura da tira, v = comprimento (0 no case ... 1 na ponta).
 * v do canvas esta invertido (flipY): y=0 do canvas = ponta (v=1) por padrao do THREE; compensamos com flipY=false.
 */
export function bandCanvases(type, c1, c2, wMm, lenMm, top) {
  const W = Math.round(wMm * PXMM), H = Math.round(lenMm * PXMM);
  const map = cv(W, H), bump = cv(W, H), m = map.getContext('2d'), b = bump.getContext('2d');
  const A = rgb(c1), B = rgb(c2);
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  const seed = top ? 11 : 23, r = rng(seed);
  // y = 0 : junto ao case ; y = H : ponta
  if (type === 'sport' || type === 'ocean') {
    const g = m.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, css(shade(A, -0.12))); g.addColorStop(0.5, css(shade(A, 0.05))); g.addColorStop(1, css(shade(A, -0.12)));
    m.fillStyle = g; m.fillRect(0, 0, W, H);
    // granulado fino
    for (let i = 0; i < W * H / 160; i++) { m.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.025 + r() * 0.03})`; m.fillRect(r() * W, r() * H, 1.6, 1.6); }
    if (type === 'sport' && !top) {
      // furos da tira longa
      const n = 7, y0 = H * 0.42, y1 = H * 0.86;
      for (let i = 0; i < n; i++) {
        const y = y0 + (y1 - y0) * i / (n - 1), rad = PXMM * 1.05;
        const g2 = m.createRadialGradient(W / 2, y, 0, W / 2, y, rad);
        g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(0.8, 'rgba(0,0,0,.75)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g2; m.beginPath(); m.arc(W / 2, y, rad, 0, 6.3); m.fill();
        b.fillStyle = '#000'; b.beginPath(); b.arc(W / 2, y, rad * 0.86, 0, 6.3); b.fill();
        b.strokeStyle = '#fff'; b.lineWidth = 3; b.beginPath(); b.arc(W / 2, y, rad * 1.05, 0, 6.3); b.stroke();
      }
    }
    if (type === 'ocean') {
      // furos de ventilacao ao longo do centro nas duas tiras
      for (let y = PXMM * 14; y < H - PXMM * 6; y += PXMM * 6.4) {
        for (const dx of [-0.2, 0.2]) {
          const x = W / 2 + dx * W * 0.5; m.fillStyle = 'rgba(0,0,0,.45)'; m.beginPath(); m.ellipse(x, y, PXMM * 0.55, PXMM * 0.8, 0, 0, 6.3); m.fill();
          b.fillStyle = '#222'; b.beginPath(); b.ellipse(x, y, PXMM * 0.55, PXMM * 0.8, 0, 0, 6.3); b.fill();
        }
      }
    }
    edgeVignette(m, W, H, 0.18);
  } else if (type === 'loop') {
    const p = Math.round(PXMM * 0.42);
    fillPattern(m, weaveTile(A, 0.1, -0.1, p, seed), W, H); fillPattern(b, weaveBump(p, seed), W, H);
    // fibras
    for (let i = 0; i < W * H / 60; i++) { m.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.05})`; m.fillRect(r() * W, r() * H, 3 + r() * 6, 1); }
    edgeVignette(m, W, H, 0.3);
  } else if (type === 'trail') {
    const p = Math.round(PXMM * 0.5);
    const tw = weaveTile(A, 0.1, -0.1, p, seed);
    fillPattern(m, tw, W, H); fillPattern(b, weaveBump(p, seed), W, H);
    // faixas da cor 2, em diagonal sutil (chevron) e listras laterais
    const cw = W / 7;
    for (let i = 0; i < 7; i++) {
      if (i % 2 === 1) { m.fillStyle = css(B); m.globalAlpha = 0.95; m.fillRect(i * cw, 0, cw, H); m.globalAlpha = 1; }
    }
    m.globalCompositeOperation = 'multiply'; fillPattern(m, weaveTile([255, 255, 255], 0.1, -0.1, p, seed + 3), W, H); m.globalCompositeOperation = 'source-over';
    edgeVignette(m, W, H, 0.3);
  } else if (type === 'alpine') {
    const p = Math.round(PXMM * 0.62);
    fillPattern(m, weaveTile(A, 0.12, -0.12, p, seed), W, H); fillPattern(b, weaveBump(p, seed + 1), W, H);
    // tiras e costura da cor 2 nas bordas
    m.fillStyle = css(B); m.globalAlpha = 0.95; m.fillRect(W * 0.04, 0, W * 0.035, H); m.fillRect(W * 0.925, 0, W * 0.035, H); m.globalAlpha = 1;
    // lacos chunky
    for (let y = 0; y < H; y += PXMM * 1.1) {
      m.strokeStyle = 'rgba(0,0,0,.22)'; m.lineWidth = 1.5; m.beginPath(); m.moveTo(W * 0.1, y); m.lineTo(W * 0.9, y); m.stroke();
      b.strokeStyle = '#2a2a2a'; b.lineWidth = 2; b.beginPath(); b.moveTo(W * 0.1, y); b.lineTo(W * 0.9, y); b.stroke();
    }
    edgeVignette(m, W, H, 0.34);
  } else if (type === 'milan') {
    // malha: trama losangular fina com brilho horizontal
    const p = Math.round(PXMM * 0.3);
    m.fillStyle = css(A); m.fillRect(0, 0, W, H);
    const t1 = tile(p * 4, p * 4, (x, w, h) => {
      x.fillStyle = css(A); x.fillRect(0, 0, w, h);
      x.strokeStyle = css(shade(A, -0.4)); x.lineWidth = 1.4;
      for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * p, 0); x.lineTo(i * p + h, h); x.stroke(); }
      x.strokeStyle = css(shade(A, 0.45)); x.lineWidth = 1;
      for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * p + 3, h); x.lineTo(i * p + 3 + h, 0); x.stroke(); }
    });
    fillPattern(m, t1, W, H);
    const t2 = tile(p * 4, p * 4, (x, w, h) => {
      x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.strokeStyle = '#000'; x.lineWidth = 2;
      for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * p, 0); x.lineTo(i * p + h, h); x.stroke(); }
      x.strokeStyle = '#fff'; for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * p + 3, h); x.lineTo(i * p + 3 + h, 0); x.stroke(); }
    });
    fillPattern(b, t2, W, H);
    // bordas de aco dobrado
    const g = m.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, css(shade(A, 0.4))); g.addColorStop(0.04, css(shade(A, -0.35))); g.addColorStop(0.1, 'rgba(0,0,0,0)'); g.addColorStop(0.9, 'rgba(0,0,0,0)'); g.addColorStop(0.96, css(shade(A, -0.35))); g.addColorStop(1, css(shade(A, 0.4)));
    m.fillStyle = g; m.fillRect(0, 0, W, H);
  } else if (type === 'modern') {
    // textura tipo tecido encorpado/couro com costura
    m.fillStyle = css(A); m.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 22; i++) { const k = r(); m.fillStyle = `rgba(${k > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.05})`; m.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); b.fillStyle = k > 0.5 ? '#9a9a9a' : '#6a6a6a'; b.fillRect(r() * W, r() * H, 2, 2); }
    // linhas finas diagonais (efeito twill)
    m.strokeStyle = 'rgba(255,255,255,.035)'; m.lineWidth = 1;
    for (let y = -W; y < H; y += 4) { m.beginPath(); m.moveTo(0, y); m.lineTo(W, y + W); m.stroke(); }
    // costura
    m.setLineDash([PXMM * 0.9, PXMM * 0.5]); m.lineWidth = PXMM * 0.14; m.strokeStyle = css(shade(A, 0.28)); m.lineCap = 'round';
    for (const x of [W * 0.07, W * 0.93]) { m.beginPath(); m.moveTo(x, 0); m.lineTo(x, H); m.stroke(); }
    m.setLineDash([]);
    edgeVignette(m, W, H, 0.22);
  } else if (type === 'link') {
    const L = PXMM * 6.2, gap = PXMM * 0.45;
    m.fillStyle = css(A); m.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += L) {
      const gr = m.createLinearGradient(0, y, 0, y + L);
      gr.addColorStop(0, css(shade(A, -0.28))); gr.addColorStop(0.08, css(shade(A, 0.22))); gr.addColorStop(0.5, css(shade(A, 0.05))); gr.addColorStop(0.92, css(shade(A, -0.1))); gr.addColorStop(1, css(shade(A, -0.45)));
      m.fillStyle = gr; m.fillRect(0, y, W, L - gap);
      m.fillStyle = 'rgba(0,0,0,.65)'; m.fillRect(0, y + L - gap, W, gap);
      // placa central + pinos
      m.fillStyle = css(shade(A, 0.1)); m.fillRect(W * 0.3, y + L * 0.12, W * 0.4, L * 0.7);
      m.strokeStyle = css(shade(A, -0.35)); m.lineWidth = 2; m.strokeRect(W * 0.3, y + L * 0.12, W * 0.4, L * 0.7);
      for (const x of [W * 0.09, W * 0.91]) { m.fillStyle = css(shade(A, -0.3)); m.beginPath(); m.arc(x, y + L * 0.5, PXMM * 0.4, 0, 6.3); m.fill(); }
      b.fillStyle = '#000'; b.fillRect(0, y + L - gap, W, gap); b.fillStyle = '#b0b0b0'; b.fillRect(W * 0.3, y + L * 0.12, W * 0.4, L * 0.7);
    }
    edgeVignette(m, W, H, 0.25);
  }
  return { map, bump };
}

export function texFrom(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false; // y=0 do canvas = junto ao case
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true; return t;
}

// parametros de material por tipo
export const BAND_MAT = {
  sport:  { metalness: 0, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.45, bump: 0.5, env: 0.8 },
  ocean:  { metalness: 0, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.35, bump: 0.7, env: 0.9 },
  loop:   { metalness: 0, roughness: 0.95, sheen: 1, sheenRoughness: 0.55, bump: 1.4, env: 0.6 },
  trail:  { metalness: 0, roughness: 0.95, sheen: 1, sheenRoughness: 0.5, bump: 1.4, env: 0.6 },
  alpine: { metalness: 0, roughness: 0.98, sheen: 1, sheenRoughness: 0.6, bump: 2.4, env: 0.6 },
  milan:  { metalness: 0.92, roughness: 0.34, bump: 1.1, env: 1.3 },
  modern: { metalness: 0, roughness: 0.62, sheen: 0.6, sheenRoughness: 0.5, bump: 0.9, env: 0.7 },
  link:   { metalness: 1, roughness: 0.3, bump: 2.0, env: 0.95 }
};
