// Monta o sprite dos óculos: translucidez das lentes, espelho/tinta simulados e recolor da armação.
// Tudo roda uma única vez por combinação (modelo/cor/lente/armação), nunca por frame.
export const hexToRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ss = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

function maskData(model, maskImg) {
  if (maskImg.__m) return maskImg.__m;
  const w = maskImg.naturalWidth, h = maskImg.naturalHeight;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(maskImg, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4];
  return (maskImg.__m = m);
}

export function buildSprite(model, cw, img, maskImg, lens, frame) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const m = maskData(model, maskImg);
  const [lx0, ly0, lx1, ly1] = model.lb;
  const lh = Math.max(1, ly1 - ly0);

  // estatísticas: luminância média da lente e faixa de luminância da armação
  let ls = 0, ln = 0; const hist = new Uint32Array(256); let fn = 0;
  for (let i = 0, p = 0; i < m.length; i++, p += 4) {
    const a = d[p + 3]; if (a < 230) continue;
    const L = (d[p] * .299 + d[p + 1] * .587 + d[p + 2] * .114) | 0;
    if (m[i] > 200) { ls += L; ln++; } else if (m[i] < 20) { hist[L]++; fn++; }
  }
  const Lm = Math.max(8, ln ? ls / ln : 60);
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > fn * .04) { lo = v; break; } }
  acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > fn * .04) { hi = v; break; } }
  if (hi - lo < 20) { lo = Math.max(0, lo - 10); hi = lo + 40; }

  const la = lens ? lens.a : (cw.la ?? .93);
  const lensC = lens ? lens.c : null;
  const fT = frame ? frame.rgb || (frame.rgb = hexToRgb(frame.hex)) : null;
  const cxl = (lx0 + lx1) / 2;
  let ar = 0, ag = 0, ab = 0, an = 0;

  for (let y = 0, i = 0; y < h; y++) {
    const t = Math.min(1, Math.max(0, (y - ly0) / lh));
    let gr = 0, gg = 0, gb = 0;
    if (lensC) {
      const [A, B, C] = lensC;
      if (t < .5) { const u = ss(t * 2); gr = mix(A[0], B[0], u); gg = mix(A[1], B[1], u); gb = mix(A[2], B[2], u); }
      else { const u = ss((t - .5) * 2); gr = mix(B[0], C[0], u); gg = mix(B[1], C[1], u); gb = mix(B[2], C[2], u); }
    }
    for (let x = 0; x < w; x++, i++) {
      const p = i * 4, a = d[p + 3]; if (a === 0) continue;
      const mk = m[i] / 255;
      const r = d[p], gch = d[p + 1], b = d[p + 2];
      const L = r * .299 + gch * .587 + b * .114;
      if (mk > .004) {
        let nr = r, ng = gch, nb = b;
        if (lensC) {
          let k = Math.min(2.2, Math.max(.45, L / Lm)); k = Math.pow(k, .78);
          // escurece de leve nas bordas externas de cada lente (profundidade)
          const edge = 1 - .22 * Math.min(1, Math.abs(x - cxl) / ((lx1 - lx0) * .5)) ** 2.4;
          const sp = Math.max(0, L / Lm - 1.55) * 64;
          nr = gr * k * edge + sp; ng = gg * k * edge + sp; nb = gb * k * edge + sp;
        }
        d[p] = mix(r, nr, mk); d[p + 1] = mix(gch, ng, mk); d[p + 2] = mix(b, nb, mk);
        d[p + 3] = a * (1 - mk * (1 - la));
      } else if (a > 200) {
        if (fT) {
          const n = Math.min(1, Math.max(0, (L - lo) / (hi - lo)));
          const sh = .26 + .92 * n, hl = Math.pow(n, 6) * 46;
          d[p] = Math.min(255, fT[0] * sh + hl); d[p + 1] = Math.min(255, fT[1] * sh + hl); d[p + 2] = Math.min(255, fT[2] * sh + hl);
        }
        const edge = x < w * .1 || x > w * .9;
        if (edge && y > ly0 && y < ly1) { ar += d[p]; ag += d[p + 1]; ab += d[p + 2]; an++; }
      }
    }
  }
  g.putImageData(id, 0, 0);
  const arm = an > 40 ? [ar / an | 0, ag / an | 0, ab / an | 0] : [22, 22, 24];

  // sombra desfocada (pré-calculada)
  const sw = Math.max(64, Math.round(w / 4)), sh2 = Math.round(h / 4);
  const s = document.createElement('canvas'); s.width = sw; s.height = sh2;
  const sg = s.getContext('2d');
  if ('filter' in sg) sg.filter = 'brightness(0) blur(3px)';
  sg.drawImage(c, 0, 0, sw, sh2);
  return { canvas: c, shadow: s, w, h, arm, lens: lens && lens.id, frame: frame && frame.id };
}
