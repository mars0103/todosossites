/* Adesivos aplicados sobre os 30 quadros do giro.
   Cada região (capô, porta, lateral traseira) foi rastreada quadro a quadro no giro oficial (homografia por quadro).
   A arte é desenhada em canvas, deformada em perspectiva na região, recortada pela máscara de pintura
   (derivada da versão branca do mesmo quadro) e escurecida pelo sombreamento do próprio quadro. */
(function () {
  const N = 30;
  const INK = { preto: '#0c0c0e', branco: '#f6f6f2', vermelho: '#b3121f' };

  /* ---------- artes ---------- */
  function scorpion(ctx, w, h, color, flip) {
    const s = Math.min(w, h) / 100;
    ctx.save();
    ctx.translate(w / 2, h / 2); if (flip) ctx.scale(-1, 1); ctx.scale(s * 0.92, s * 0.92); ctx.translate(-50, -50);
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineJoin = 'miter'; ctx.miterLimit = 4; ctx.lineCap = 'butt';
    const poly = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); };
    poly([[41, 27], [50, 22], [59, 27], [57, 38], [43, 38]]);
    poly([[39, 40], [61, 40], [64, 53], [50, 60], [36, 53]]);
    poly([[41, 62], [59, 62], [57, 70], [43, 70]]);
    poly([[43, 72], [57, 72], [54, 79], [46, 79]]);
    poly([[46, 81], [54, 81], [50, 89]]);
    // garras
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(42, 34); ctx.lineTo(28, 24); ctx.lineTo(22, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 34); ctx.lineTo(70, 24); ctx.lineTo(74, 12); ctx.stroke();
    poly([[22, 12], [10, 6], [12, -4], [24, 2], [30, 8]]);
    poly([[74, 12], [86, 6], [84, -4], [72, 2], [66, 8]]);
    // pernas
    ctx.lineWidth = 5;
    const leg = (a, b, c) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); };
    leg([40, 43], [26, 40], [18, 46]); leg([39, 48], [24, 50], [15, 58]); leg([40, 53], [27, 60], [22, 70]); leg([43, 58], [32, 70], [30, 80]);
    leg([60, 43], [74, 40], [82, 46]); leg([61, 48], [76, 50], [85, 58]); leg([60, 53], [73, 60], [78, 70]); leg([57, 58], [68, 70], [70, 80]);
    // cauda
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(56, 76); ctx.lineTo(70, 74); ctx.lineTo(82, 62); ctx.lineTo(86, 46); ctx.lineTo(80, 34); ctx.stroke();
    poly([[76, 36], [84, 34], [88, 22], [80, 26]]);
    ctx.restore();
  }
  function hoodMatte(ctx, w, h, border) {
    const px = (a, b) => [a * w, b * h];
    const trap = (inset, col, fill) => {
      const t = [px(0.17 + inset, 0.1 + inset), px(0.83 - inset, 0.1 + inset), px(0.74 - inset, 0.88 - inset), px(0.26 + inset, 0.88 - inset)];
      ctx.beginPath(); const r = 14;
      for (let i = 0; i < 4; i++) {
        const p0 = t[(i + 3) % 4], p1 = t[i], p2 = t[(i + 1) % 4];
        const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
        const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
        const a = [p1[0] + v1[0] / l1 * r, p1[1] + v1[1] / l1 * r], b = [p1[0] + v2[0] / l2 * r, p1[1] + v2[1] / l2 * r];
        if (i === 0) ctx.moveTo(a[0], a[1]); else ctx.lineTo(a[0], a[1]);
        ctx.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = col; ctx.fill(); } else { ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke(); }
    };
    if (border) { trap(0, '#2a2a2e', false); trap(0.045, '#2a2a2e', true); } else trap(0.02, '#25252a', true);
  }
  function abarthStripe(ctx, w, h, color, fontReady) {
    // linhas horizontais que somem para trás + palavra ABARTH com cortes
    ctx.fillStyle = color;
    const n = 9, gap = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * gap + gap * 0.18;
      const g = ctx.createLinearGradient(0, 0, w * 0.5, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = 1; ctx.fillRect(w * 0.02, y, w * 0.8, gap * 0.34); ctx.restore();
    }
    // máscara de fade na esquerda
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    const gm = ctx.createLinearGradient(0, 0, w * 0.32, 0); gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gm; ctx.fillRect(0, 0, w * 0.32, h); ctx.restore();
    // letras: apagam as linhas e escrevem sólido por cima
    const txt = 'ABARTH';
    ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let fs = h * 0.98; ctx.font = `800 ${fs}px FuturaPT, Futura, Arial, sans-serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (h * 0.05) + 'px';
    const tw = ctx.measureText(txt).width; const target = w * 0.48; fs = fs * target / tw; ctx.font = `800 ${fs}px FuturaPT, Futura, Arial, sans-serif`;
    const x0 = w * 0.3, y0 = h * 0.52;
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = h * 0.12; ctx.strokeStyle = '#000'; ctx.strokeText(txt, x0, y0);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = color; ctx.fillText(txt, x0, y0);
    ctx.restore();
  }
  function friso(ctx, w, h, hex) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shade(hex, 1.12)); g.addColorStop(0.5, hex); g.addColorStop(1, shade(hex, 0.78));
    ctx.fillStyle = g; ctx.beginPath(); roundRect(ctx, 0, h * 0.28, w, h * 0.5, h * 0.22); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(w * 0.01, h * 0.34, w * 0.98, h * 0.06);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function shade(hex, k) { const c = [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))); return `rgb(${c})`; }

  /* ---------- definições por acessório (PN) ---------- */
  const TEX = { hood: [640, 520], door: [1400, 100], quart: [400, 400] };
  const DEFS = {};
  const add = (pn, o) => { DEFS[pn] = o; };
  const ink = k => INK[k];
  // Pulse Abarth
  [['7094860', 'preto'], ['7094862', 'vermelho'], ['7094866', 'branco']].forEach(([pn, k]) => add(pn, { model: 'pulse', parts: [{ region: 'hood', tex: 'hood', draw: (c, w, h) => scorpion(c, w, h, ink(k)) }], focus: 'hood' }));
  [['7094858', 'preto'], ['7094868', 'vermelho'], ['7094864', 'branco']].forEach(([pn, k]) => add(pn, { model: 'pulse', parts: [
    { region: 'quartR', tex: 'quart', draw: (c, w, h) => scorpion(c, w, h, ink(k), false) },
    { region: 'quartL', tex: 'quart', draw: (c, w, h) => scorpion(c, w, h, ink(k), true) }], focus: 'quartR' }));
  [['7094857', 'preto'], ['7094867', 'vermelho'], ['7094863', 'branco']].forEach(([pn, k]) => add(pn, { model: 'pulse', parts: [
    { region: 'doorR', tex: 'door', draw: (c, w, h) => abarthStripe(c, w, h, ink(k)) },
    { region: 'doorL', tex: 'door', draw: (c, w, h) => abarthStripe(c, w, h, ink(k)) }], focus: 'doorR' }));
  add('100270299', { model: 'pulse', parts: [{ region: 'hood', tex: 'hood', draw: (c, w, h) => hoodMatte(c, w, h, false) }], focus: 'hood' });
  add('100258263', { model: 'pulse', parts: [{ region: 'hood', tex: 'hood', draw: (c, w, h) => hoodMatte(c, w, h, true) }], focus: 'hood' });
  // frisos laterais pintados (cor do nome)
  const FR = { '7095163': '#f2f2ee', '7095162': '#8e9196', '7095164': '#5a5e63', '7095166': '#b3121f', '7095161': '#b9bcc0', '7095165': '#111114', '7095155': '#1f4f9e' };
  Object.entries(FR).forEach(([pn, hex]) => add(pn, { model: 'pulse', parts: [
    { region: 'doorR', tex: 'door', draw: (c, w, h) => friso(c, w, h, hex) },
    { region: 'doorL', tex: 'door', draw: (c, w, h) => friso(c, w, h, hex) }], focus: 'doorR' }));

  const frisoDef = (model, pn, hex) => add(pn, { model, parts: [
    { region: 'doorR', tex: 'door', draw: (c, w, h) => friso(c, w, h, hex) },
    { region: 'doorL', tex: 'door', draw: (c, w, h) => friso(c, w, h, hex) }], focus: 'doorR' });
  [['100258032', '#b9bcc0'], ['100258017', '#f2f2ee'], ['100259774', '#8e9196'], ['100258027', '#111114'], ['100259769', '#b3121f']].forEach(([pn, hex]) => frisoDef('mobi', pn, hex));
  frisoDef('strada', '50928967', '#1a1a1d'); DEFS['50928967'].vers = ['bkp'];
  // pontos de foco: [quadro, x, y no quadro original, zoom]
  const FOCUS = { pulse: { hood: [28, 330, 262, 1.7], doorR: [7, 545, 408, 1.55], quartR: [9, 250, 215, 2.0] }, mobi: { doorR: [8, 545, 425, 1.6] }, strada: { doorR: [9, 605, 411, 1.5] } };

  /* ---------- máscaras ---------- */
  const masks = {}; // model -> [ {mask, dark} ]
  function loadMasks(model) {
    if (masks[model] && masks[model].p) return masks[model].p;
    const rec = masks[model] = { f: new Array(N).fill(null) };
    rec.p = Promise.all(Array.from({ length: N }, (_, i) => new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => {
        const w = im.naturalWidth, h = im.naturalHeight;
        const a = document.createElement('canvas'); a.width = w; a.height = h; const x = a.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, w, h); const dat = d.data;
        const mk = new ImageData(w, h), dk = new ImageData(w, h);
        for (let p = 0; p < dat.length; p += 4) {
          mk.data[p + 3] = dat[p + 3];
          const s = dat[p] / 255 * 1.05; const da = Math.max(0, Math.min(0.62, 1 - s)) * 0.95;
          dk.data[p + 3] = dat[p + 3] ? Math.round(da * 255) : 0;
        }
        const mc = document.createElement('canvas'); mc.width = w; mc.height = h; mc.getContext('2d').putImageData(mk, 0, 0);
        const dc = document.createElement('canvas'); dc.width = w; dc.height = h; dc.getContext('2d').putImageData(dk, 0, 0);
        rec.f[i] = { mask: mc, dark: dc, w, h }; res();
      };
      im.onerror = () => res();
      im.src = `assets/stk/${model}/${String(i).padStart(2, '0')}.png`;
    })));
    return rec.p;
  }

  /* ---------- camadas ---------- */
  const texCache = new Map(); // pn|part -> canvas
  function partTex(pn, pi, def) {
    const k = pn + '|' + pi; let t = texCache.get(k); if (t) return t;
    const part = def.parts[pi]; const [w, h] = TEX[part.tex];
    const base = document.createElement('canvas'); base.width = w; base.height = h; part.draw(base.getContext('2d'), w, h);
    t = [base];
    for (let cw = w, ch = h; cw > 24 && ch > 8;) { cw = Math.max(8, cw >> 1); ch = Math.max(4, ch >> 1); const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t[t.length - 1], 0, 0, cw, ch); t.push(c); }
    texCache.set(k, t); return t;
  }
  const layers = new Map(); // pn|frame -> canvas|null
  function getLayer(model, pn, f) {
    const def = DEFS[pn]; if (!def || def.model !== model) return null;
    const key = pn + '|' + f; if (layers.has(key)) return layers.get(key);
    const mk = masks[model] && masks[model].f[f]; if (!mk) return null;
    const STK = window.FIAT_STK[model]; let any = false;
    const cv = document.createElement('canvas'); cv.width = mk.w; cv.height = mk.h; const ctx = cv.getContext('2d');
    def.parts.forEach((part, pi) => {
      const e = STK[part.region] && STK[part.region][f]; if (!e) return;
      const q = e.q.map(p => [p[0] / 2, p[1] / 2]);
      const lv = partTex(pn, pi, def);
      const qw = (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])) / 2;
      const qh = (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) / 2;
      // pré-reduz a arte de forma anisotrópica para o tamanho da região neste quadro (evita serrilhado)
      const base = lv[0]; let tw = Math.max(6, Math.min(base.width, Math.round(qw * 2.2))), th = Math.max(4, Math.min(base.height, Math.round(qh * 2.2)));
      let src = base, sw = base.width, sh = base.height;
      while (sw / 2 > tw * 1.0 || sh / 2 > th * 1.0) {
        const nw = Math.max(tw, Math.ceil(sw / 2)), nh = Math.max(th, Math.ceil(sh / 2));
        const c = document.createElement('canvas'); c.width = nw; c.height = nh; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, nw, nh); src = c; sw = nw; sh = nh;
      }
      let pick = src;
      ctx.globalAlpha = e.a; window.TTutil.drawQuadTexture(ctx, pick, q, 14, 3); ctx.globalAlpha = 1; any = true;
    });
    if (!any) { layers.set(key, null); return null; }
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mk.mask, 0, 0);
    ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(mk.dark, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    layers.set(key, cv); return cv;
  }
  function drop(pn) { for (const k of [...layers.keys()]) if (k.startsWith(pn + '|')) layers.delete(k); for (const k of [...texCache.keys()]) if (k.startsWith(pn + '|')) texCache.delete(k); }

  /* ---------- API ---------- */
  const API = {
    DEFS, FOCUS, _dbg: { getLayer: (m, p, f) => getLayer(m, p, f), masks },
    has(model, pn, ver) { const d = DEFS[pn]; return !!(d && d.model === model && window.FIAT_STK && window.FIAT_STK[model] && (!d.vers || !ver || d.vers.includes(ver))); },
    focus(model, pn) { const d = DEFS[pn]; return d && FOCUS[model] && FOCUS[model][d.focus]; },
    active: new Map(), // pn -> alpha
    async add(tt, model, pn) {
      await loadMasks(model);
      API.active.set(pn, { a: 0 }); API.bind(tt, model);
      return API.active.get(pn);
    },
    remove(pn) { drop(pn); },
    clear() { API.active.clear(); layers.clear(); texCache.clear(); },
    bind(tt, model) {
      tt.stickerFn = (ctx, fi, dx, dy, s) => {
        if (!API.active.size) return;
        const mk = masks[model] && masks[model].f[fi]; if (!mk) return;
        const dw = mk.w * 2 * s, dh = mk.h * 2 * s;
        API.active.forEach((st, pn) => {
          if (st.a <= 0.003) return;
          const L = getLayer(model, pn, fi); if (!L) return;
          ctx.globalAlpha = st.a; ctx.drawImage(L, dx, dy, dw, dh);
        });
        ctx.globalAlpha = 1;
      };
    }
  };
  window.FiatStickers = API;
})();
