// Pintor de rótulos: reproduz em vetor (canvas) os rótulos oficiais dos body splashes wepink.
// Medidas tiradas das fotos oficiais (frasco de frente, 1000 px), normalizadas na altura do rótulo = 773 unidades.
// Cada rótulo gera 2 canvases: cor (sRGB) e "mr" (G = roughness, B = metalness) para o foil dourado virar metal de verdade.
import { SPLASHES } from './data.js';

const LOGO_D = [
  'M0 7.18094H4.11732L6.52467 16.5257L11.5941 7.18094H13.2804L15.7158 16.5257L20.7744 7.18094H25.3128L15.8367 24.621H13.7769L11.4085 15.4038L6.44478 24.621H4.43038L0 7.18094Z',
  'M39.1782 19.5174L42.9415 21.4694C42.0973 22.5783 40.981 23.4559 39.5863 24.1022C38.1937 24.7464 36.6478 25.0706 34.9508 25.0706C32.293 25.0706 30.1987 24.3227 28.6658 22.8269C27.135 21.331 26.3685 19.3423 26.3685 16.8651C26.3685 14.0333 27.3272 11.6361 29.2422 9.67547C31.1573 7.71487 33.4718 6.73349 36.1836 6.73349C37.8158 6.73349 39.2711 7.09232 40.5471 7.80782C41.8231 8.52332 42.8292 9.56523 43.5654 10.9335C44.3017 12.3019 44.6709 13.7869 44.6709 15.3887C44.6709 15.8902 44.6169 16.4781 44.5111 17.1526H30.6132C30.6564 18.3652 31.0537 19.3315 31.8072 20.0492C32.5585 20.769 33.5971 21.1278 34.9206 21.1278C36.5226 21.1278 37.9411 20.5917 39.1804 19.5174H39.1782ZM40.2664 14.0096C39.9468 12.9417 39.4114 12.1311 38.6665 11.582C37.9195 11.0308 37.017 10.7563 35.9612 10.7563C34.9054 10.7563 33.9706 11.0395 33.1285 11.6058C32.2843 12.1722 31.6453 12.9741 31.207 14.0096H40.2685H40.2664Z',
  'M52.9292 7.18095V9.1048C53.7194 8.31364 54.5723 7.72136 55.4899 7.32578C56.4075 6.9302 57.3898 6.73349 58.4348 6.73349C60.7083 6.73349 62.6407 7.59382 64.2297 9.31448C65.821 11.0351 66.6155 13.2422 66.6155 15.9356C66.6155 18.629 65.7929 20.7041 64.1498 22.4507C62.5068 24.1973 60.5593 25.0706 58.3053 25.0706C57.3013 25.0706 56.3686 24.8912 55.5028 24.5346C54.6392 24.1757 53.7799 23.5921 52.9249 22.7793V31.0022H48.5852V7.18095H52.9249H52.9292ZM57.5237 10.7714C56.1462 10.7714 55.0041 11.2427 54.0973 12.183C53.1905 13.1233 52.7371 14.3533 52.7371 15.8707C52.7371 17.3882 53.1905 18.6722 54.0973 19.6298C55.0041 20.5852 56.1462 21.0651 57.5237 21.0651C58.9012 21.0651 59.9807 20.5788 60.894 19.606C61.8073 18.6333 62.2628 17.3947 62.2628 15.888C62.2628 14.3814 61.8137 13.1665 60.9177 12.2089C60.0217 11.2535 58.8904 10.7736 57.5237 10.7736V10.7714Z',
  'M71.9419 0C72.7084 0 73.3647 0.278851 73.9131 0.834391C74.4615 1.38993 74.7357 2.06436 74.7357 2.85336C74.7357 3.64235 74.4637 4.29949 73.9218 4.84855C73.3798 5.39976 72.73 5.67429 71.9743 5.67429C71.2186 5.67429 70.5342 5.39328 69.9858 4.83342C69.4374 4.27139 69.1632 3.59048 69.1632 2.79067C69.1632 1.99087 69.4352 1.36399 69.9772 0.81926C70.5213 0.274528 71.1733 0.00216163 71.9419 0.00216163V0ZM69.7569 7.18095H74.1269V24.621H69.7569V7.18095Z',
  'M78.0974 7.18095H82.4673V8.96862C83.4583 8.13207 84.3565 7.55059 85.1618 7.22418C85.9672 6.89777 86.7898 6.73349 87.6318 6.73349C89.3591 6.73349 90.8251 7.33659 92.0276 8.54494C93.0402 9.57172 93.5476 11.0892 93.5476 13.0973V24.6232H89.2252V16.9861C89.2252 14.9045 89.1324 13.5232 88.9467 12.8401C88.761 12.157 88.435 11.6361 87.9729 11.2794C87.5087 10.9227 86.9388 10.7433 86.2565 10.7433C85.3734 10.7433 84.6134 11.0395 83.9808 11.6318C83.3461 12.224 82.9078 13.0433 82.6617 14.0895C82.5343 14.6343 82.4695 15.8145 82.4695 17.6281V24.6253H78.0996V7.18095H78.0974Z',
  'M97.8053 0.449615H102.175V14.3705L108.611 7.18095H114.1L106.597 15.54L114.998 24.621H109.572L102.175 16.5841V24.621H97.8053V0.449615Z'
];
const LOGO = new Path2D(LOGO_D.join(' '));

// unidades do rótulo
export const LH = 773;                       // altura
export const LW = LH * Math.PI / 2.2;        // circunferência (frasco: diâmetro D, rótulo 2.2 D de altura)
const CX = LW / 2;                           // centro da frente
const FOIL = 'rgb(0,96,235)';                // roughness .38 / metal .92
const PAPER = 'rgb(0,80,0)';                 // filme brilhante impresso
const MATTE = 'rgb(0,150,0)';                // adesivo branco fosco

const F = (w, s, fam = 'Montserrat', st = 'normal') => `${st} ${w} ${s}px ${fam === 'Montserrat' ? 'Montserrat' : `"${fam}"`}`;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

class P {
  constructor(c, m) { this.c = c; this.m = m; }
  both(fn) { fn(this.c, false); if (this.m) fn(this.m, true); }
  gold(ctx, y0, y1, x0 = 0, x1 = 0) {
    const g = ctx.createLinearGradient(x0, y0, x1 || x0, y1);
    g.addColorStop(0, '#b07a26'); g.addColorStop(.28, '#f6d58a'); g.addColorStop(.5, '#cf9b45'); g.addColorStop(.72, '#fbe3a2'); g.addColorStop(1, '#a97424');
    return g;
  }
  fillStyle(ctx, isM, o, y0, y1) {
    if (isM) return o.foil ? FOIL : (o.mr || null);
    if (o.fill === 'gold') return this.gold(ctx, y0, y1);
    return o.fill;
  }
  text(str, x, y, o) {
    this.both((ctx, isM) => {
      const fs = this.fillStyle(ctx, isM, o, y - (o.size || 20), y + 4); if (!fs) return;
      ctx.save(); ctx.font = o.font; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'alphabetic';
      ctx.letterSpacing = (o.ls || 0) + 'px';
      if (o.sx) { ctx.translate(x, y); ctx.scale(o.sx, 1); x = 0; y = 0; }
      ctx.fillStyle = fs; ctx.fillText(str, x, y); ctx.restore();
    });
  }
  shape(build, o) {
    this.both((ctx, isM) => {
      ctx.save(); build(ctx);
      if (o.fill !== undefined || (isM && o.mr && !o.stroke)) {
        const fs = this.fillStyle(ctx, isM, o, o.y0 || 0, o.y1 || 100); if (fs) { ctx.fillStyle = fs; ctx.fill(o.rule || 'nonzero'); }
      }
      if (o.stroke) {
        const ss = isM ? (o.foil ? FOIL : o.mr) : (o.stroke === 'gold' ? this.gold(ctx, o.y0 || 0, o.y1 || 100) : o.stroke);
        if (ss) { ctx.strokeStyle = ss; ctx.lineWidth = o.lw || 2; ctx.lineCap = o.cap || 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
      }
      ctx.restore();
    });
  }
  logo(x, y, w, o) { // x,y = centro
    const s = w / 115;
    this.both((ctx, isM) => {
      const fs = isM ? (o.foil ? FOIL : o.mr) : (o.fill === 'gold' ? null : o.fill); if (isM && !fs) return;
      ctx.save(); ctx.translate(x - w / 2, y - 16 * s); ctx.scale(s, s);
      ctx.fillStyle = fs || this.gold(ctx, 0, 31); ctx.fill(LOGO); ctx.restore();
    });
  }
  fitSize(str, font100, w) { const c = this.c; c.save(); c.font = font100; c.letterSpacing = '0px'; const mw = c.measureText(str).width; c.restore(); return 100 * w / mw; }
}

// ---------- blocos comuns ----------
function bodyBlock(p, o) {
  const w2 = o.word2 || 'splash.';
  const s = p.fitSize(w2, F(800, 100), o.w);
  const font = F(800, s);
  const fill = o.fill || '#fff';
  p.text(o.word1 || 'body', CX + o.x, o.y1, { font, fill, align: 'left', size: s, foil: fill === 'gold', ls: -s * 0.01 });
  p.text(w2, CX + o.x, o.y2, { font, fill, align: 'left', size: s, foil: fill === 'gold', ls: -s * 0.01 });
}
function careBox(p, o) {
  const x = CX + o.x, y = o.y, w = o.w || 150, h = o.h || 60, col = o.color;
  p.shape(c => { c.beginPath(); c.roundRect(x, y, w, h, 7); }, { stroke: col, lw: 2.4, foil: col === 'gold', y0: y, y1: y + h });
  const fs = h * 0.33;
  const t1 = o.t1 || 'cuidado', t2 = o.t2 || 'essencial';
  p.text(t1, x + h * 0.23, y + h * 0.43, { font: F(600, fs, 'Montserrat', 'italic'), fill: col, align: 'left', size: fs, foil: col === 'gold' });
  p.text(t2, x + h * 0.23, y + h * 0.82, { font: F(600, fs, 'Montserrat', 'italic'), fill: col, align: 'left', size: fs, foil: col === 'gold' });
}
function volume(p, o) {
  const x = CX + o.x, y = o.y, col = o.color || '#fff', k = o.k || 1;
  const c = p.c; c.save(); c.font = F(500, 30 * k); const w1 = c.measureText(o.t1 || '200ml').width; c.restore();
  p.text(o.t1 || '200ml', x, y, { font: F(500, 30 * k), fill: col, align: 'left' });
  p.shape(cx => { cx.beginPath(); cx.rect(x + w1 + 9 * k, y - 22 * k, 2.2 * k, 27 * k); }, { fill: col });
  p.text(o.t2 || '6.76 fl. oz', x + w1 + 20 * k, y, { font: F(500, 22 * k), fill: col, align: 'left' });
}
// adesivo branco (Fatal Pink / Fatal Black)
function whitePanel(p, x0, x1, y0, y1) {
  p.shape(c => { c.beginPath(); c.rect(CX + x0, y0, x1 - x0, y1 - y0); }, { fill: '#fdfcfb', mr: MATTE });
  for (const yy of [y0 + 6, y1 - 9]) {
    p.shape(c => {
      c.beginPath(); c.rect(CX + x0 + 6, yy, x1 - x0 - 12, 3.2);
    }, { fill: 'gold', foil: true, y0: yy, y1: yy + 3 });
  }
}
function fatalTitle(p, title, y0, forHer) {
  p.logo(CX, y0, 76, { fill: 'gold', foil: true });
  const s = p.fitSize(title, F(700, 100, 'Playfair Display'), forHer ? 160 : 146);
  p.text(title, CX, y0 + 43, { font: F(700, s, 'Playfair Display'), fill: '#111', size: s, ls: s * 0.02 });
  return s;
}
function flourish(p, x, y, sc, col, flip = 1) { // ornamento barroco claro nas laterais
  p.shape(c => {
    c.translate(CX + x, y); c.scale(sc * flip, sc); c.beginPath();
    c.moveTo(0, 0); c.bezierCurveTo(30, -18, 62, -6, 58, 18); c.bezierCurveTo(55, 36, 30, 34, 32, 18); c.bezierCurveTo(34, 6, 48, 10, 46, 20);
    c.moveTo(0, 0); c.bezierCurveTo(-10, 30, 20, 58, 48, 52); c.bezierCurveTo(70, 46, 74, 70, 56, 76);
    c.moveTo(10, 8); c.bezierCurveTo(40, 26, 80, 22, 96, 0); c.bezierCurveTo(104, -12, 120, -6, 116, 6);
  }, { stroke: col, lw: 1.3 / sc });
}

// ---------- fundos ----------
function vgrad(c, stops) { const g = c.createLinearGradient(0, 0, 0, LH); for (const [o, col] of stops) g.addColorStop(o, col); return g; }
function fillBg(p, style) { p.c.save(); p.c.fillStyle = style; p.c.fillRect(-2, -2, LW + 4, LH + 4); p.c.restore(); }
function quilt(p, from = 0, cw = 76, chh = 64) {
  const c = p.c; c.save();
  for (let row = -1; row < LH / (chh / 2) + 2; row++) {
    for (let col = -1; col < LW / cw + 2; col++) {
      const x = col * cw + (row % 2 ? cw / 2 : 0), y = row * chh / 2;
      if (y < from - chh) continue;
      const g = c.createLinearGradient(x - cw / 2, y - chh / 2, x + cw / 2, y + chh / 2);
      g.addColorStop(0, 'rgba(255,170,215,.32)'); g.addColorStop(.5, 'rgba(255,120,190,.06)'); g.addColorStop(1, 'rgba(120,0,60,.20)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y - chh / 2); c.lineTo(x + cw / 2, y); c.lineTo(x, y + chh / 2); c.lineTo(x - cw / 2, y); c.closePath(); c.fill();
    }
  }
  c.restore();
  for (let row = -1; row < LH / (chh / 2) + 2; row++) for (let col = -1; col < LW / cw + 2; col++) {
    const x = col * cw + (row % 2 ? cw / 2 : 0) + cw / 2, y = row * chh / 2;
    if (y < from) continue;
    p.shape(cc => { cc.beginPath(); cc.arc(x, y, 3.6, 0, Math.PI * 2); }, { fill: 'gold', foil: true, y0: y - 4, y1: y + 4 });
  }
}
function dashes(p, col) {
  const c = p.c, r = rng(7); c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 2.6;
  for (let y = 4; y < LH; y += 11.5) for (let x = (y * 0.55) % 15; x < LW; x += 15) {
    const j = r(); if (j < .12) continue;
    c.globalAlpha = .45 + r() * .4; c.beginPath(); const xx = x + r() * 3, yy = y + r() * 2; c.moveTo(xx, yy); c.lineTo(xx + 5.5, yy - 3.6); c.stroke();
  }
  c.restore();
}
function marble(p, seed) { // veios dourados tipo kintsugi
  const r = rng(seed);
  const vein = (x, y, ang, len, w) => {
    const pts = [[x, y]];
    for (let i = 0; i < len; i++) { ang += (r() - .5) * .9; x += Math.cos(ang) * 9; y += Math.sin(ang) * 9; pts.push([x, y]); }
    p.shape(c => {
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    }, { stroke: 'gold', lw: w, foil: true, y0: y - 60, y1: y + 60 });
    return pts;
  };
  const blob = (x, y, s) => {
    p.shape(c => {
      c.beginPath(); const n = 9;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = s * (.55 + r() * .7); const px = x + Math.cos(a) * rr * 1.6, py = y + Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath();
    }, { fill: 'gold', foil: true, y0: y - s, y1: y + s });
  };
  for (let i = 0; i < 26; i++) {
    let x = r() * LW, y = r() * LH;
    if (Math.abs(x - CX) < 120 && y > 60 && y < 700) x += (x < CX ? -150 : 150);
    const pts = vein(x, y, r() * Math.PI * 2, 6 + (r() * 16 | 0), 1.2 + r() * 3.4);
    if (r() < .55) { const q = pts[(r() * pts.length) | 0]; vein(q[0], q[1], r() * 6.28, 3 + (r() * 6 | 0), .9 + r() * 1.5); }
    { const q = pts[pts.length - 1]; if (r() < .35 && Math.abs(q[0] - CX) > 150) blob(q[0], q[1], 6 + r() * 14); }
  }
  // alguns veios cruzam a frente, como no rótulo real (passam por trás do texto)
  vein(CX + 200, 40, 2.6, 14, 3); vein(CX - 230, 230, -.3, 8, 2.2); vein(CX + 150, 470, 1.9, 9, 2.6); vein(CX - 200, 640, .15, 6, 2.4); vein(CX + 240, 650, 3.3, 6, 2);
}

// ---------- monogramas / brasões ----------
function vfMonogram(p, cx, top, h, fill, foil) {
  const s = h / 0.71;
  p.text('V', cx - h * 0.17, top + h, { font: F(400, s, 'Playfair Display'), fill, foil, size: s });
  p.text('F', cx + h * 0.2, top + h * 0.99, { font: F(400, s * 0.98, 'Playfair Display'), fill, foil, size: s });
}
function crest(p, cx, top, sc) {
  const o = { stroke: 'gold', foil: true, lw: 2.2, y0: 40, y1: 180 };
  const T = (c) => { c.translate(cx, top); c.scale(sc, sc); };
  // coroa
  p.shape(c => { T(c); c.beginPath(); c.moveTo(-20, 34); c.lineTo(-24, 10); c.lineTo(-11, 22); c.lineTo(0, 2); c.lineTo(11, 22); c.lineTo(24, 10); c.lineTo(20, 34); c.closePath(); }, { fill: 'gold', foil: true, y0: 0, y1: 36 });
  for (const x of [-24, 0, 24]) p.shape(c => { T(c); c.beginPath(); c.arc(x, x ? 8 : 0, 3.2, 0, 7); }, { fill: 'gold', foil: true, y0: -4, y1: 12 });
  // escudo duplo
  const shield = (c, k) => { c.beginPath(); c.moveTo(-50 * k, 42); c.quadraticCurveTo(0, 52 - 14 * k, 50 * k, 42); c.lineTo(50 * k, 100); c.quadraticCurveTo(48 * k, 150, 0, 178 - (1 - k) * 30); c.quadraticCurveTo(-48 * k, 150, -50 * k, 100); c.closePath(); };
  p.shape(c => { T(c); shield(c, 1); }, { ...o, lw: 3 });
  p.shape(c => { T(c); shield(c, .86); }, { ...o, lw: 1.4 });
  p.text('H', cx, top + 128 * sc, { font: F(400, 64 * sc, 'Playfair Display'), fill: 'gold', foil: true, size: 64 * sc });
  // ramos de louro: folhas em pares ao longo de um caule curvo
  for (const side of [-1, 1]) {
    const pt = t => [side * (56 + Math.sin(t * Math.PI * .85) * 30), 178 - t * 168];
    p.shape(c => { T(c); c.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = pt(i / 20 * .96); i ? c.lineTo(x, y) : c.moveTo(x, y); } }, { stroke: 'gold', foil: true, lw: 2, y0: 0, y1: 180 });
    for (let i = 0; i < 10; i++) {
      const t = .04 + i / 10 * .92, [x, y] = pt(t), [x2, y2] = pt(t + .01), a = Math.atan2(y2 - y, x2 - x);
      const L = 13 - t * 4;
      for (const k of [-1, 1]) p.shape(c => { T(c); c.translate(x, y); c.rotate(a + k * .72); c.beginPath(); c.ellipse(L * .9, 0, L, L * .38, 0, 0, 7); }, { fill: 'gold', foil: true, y0: -12, y1: 12 });
    }
    p.shape(c => { T(c); const [x, y] = pt(.97); c.translate(x, y); c.beginPath(); c.ellipse(0, -7, 4.4, 10, side * -.3, 0, 7); }, { fill: 'gold', foil: true, y0: -16, y1: 4 });
  }
}
function bombIcon(p, cx, cy, s) {
  p.shape(c => { c.beginPath(); c.arc(cx, cy + 4 * s, 11 * s, 0, 7); c.rect(cx - 4 * s, cy - 12 * s, 8 * s, 6 * s); c.rect(cx - 6.5 * s, cy - 19 * s, 13 * s, 7 * s); }, { fill: 'gold', foil: true, y0: cy - 20 * s, y1: cy + 16 * s });
}

// ---------- rótulos (frente) ----------
const FRONTS = {
  'fatal-pink'(p) {
    fillBg(p, '#e8269c');
    const g = p.c.createRadialGradient(CX - 60, 380, 40, CX, 380, 560); g.addColorStop(0, 'rgba(255,90,190,.35)'); g.addColorStop(1, 'rgba(160,0,90,0)'); fillBg(p, g);
    flourish(p, -170, 18, 1, 'rgba(255,170,220,.45)'); flourish(p, 170, 18, 1, 'rgba(255,170,220,.45)', -1);
    whitePanel(p, -102, 102, 41, 352);
    fatalTitle(p, 'FATAL PINK', 161);
    p.text('EXTRAORDINARY', CX, 312, { font: F(400, 16.5), fill: '#1a1a1a', ls: .6 });
    p.text('COLLECTION', CX, 330, { font: F(400, 16.5), fill: '#1a1a1a', ls: .6 });
    bodyBlock(p, { x: -110, y1: 479, y2: 540, w: 215 });
    careBox(p, { x: -108, y: 584, w: 150, h: 60, color: 'gold' });
    volume(p, { x: -109, y: 712 });
  },
  'bomb-one'(p) {
    fillBg(p, '#e52fa3'); quilt(p, 0);
    p.shape(c => { c.beginPath(); c.rect(CX - 146, 10, 292, 429); }, { fill: '#e62fa3' });
    p.shape(c => { c.beginPath(); c.rect(CX - 146, 10, 292, 429); }, { stroke: 'gold', lw: 2.6, foil: true, y0: 10, y1: 440 });
    p.logo(CX, 94, 92, { fill: 'gold', foil: true });
    const peach = '#ffc9a8';
    p.text('BOMB', CX + 6, 160, { font: F(400, 47, 'Josefin Sans'), fill: peach, ls: 14 });
    p.text('ONE', CX + 7, 204, { font: F(300, 31, 'Josefin Sans'), fill: peach, ls: 11 });
    bombIcon(p, CX, 242, 1);
    p.text('EXTRAORDINARY SWEET', CX, 328, { font: F(400, 20.5), fill: peach, ls: .3 });
    p.text('FRAGRANCE', CX - 40, 362, { font: F(400, 17.5), fill: peach, ls: .3 });
    p.logo(CX + 52, 357, 58, { fill: 'gold', foil: true });
    bodyBlock(p, { x: -94, y1: 520, y2: 577, w: 208, fill: 'gold' });
    careBox(p, { x: -94, y: 620, w: 146, h: 59, color: 'gold' });
    volume(p, { x: -94, y: 741, color: '#ffe9f4' });
  },
  'ruby-rhodolite'(p) {
    fillBg(p, vgrad(p.c, [[0, '#9c066a'], [.5, '#a90f78'], [1, '#a00a72']]));
    dashes(p, '#d65bb1');
    p.logo(CX, 82, 140, { fill: 'gold', foil: true });
    p.text('RUBY', CX, 284, { font: F(400, 62, 'Cinzel'), fill: 'gold', foil: true, ls: 4, size: 62 });
    p.text('RHODOLITE', CX, 316, { font: F(400, 22, 'Cinzel'), fill: 'gold', foil: true, ls: 1.2, size: 22 });
    bodyBlock(p, { x: -104, y1: 484, y2: 540, w: 198 });
    careBox(p, { x: -100, y: 604, w: 164, h: 66, color: 'gold' });
    volume(p, { x: -98, y: 760 });
  },
  vf(p) {
    fillBg(p, vgrad(p.c, [[0, '#f8a33c'], [.3, '#f38a45'], [.55, '#ee6a4c'], [.78, '#e0364c'], [1, '#c9002f']]));
    p.logo(CX, 102, 104, { fill: 'gold', foil: true });
    vfMonogram(p, CX, 172, 158, 'gold', true);
    p.text('VIRGINIA FONSECA', CX, 370, { font: F(400, 25, 'Cinzel'), fill: 'gold', foil: true, ls: .5, size: 25 });
    bodyBlock(p, { x: -130, y1: 488, y2: 554, w: 240 });
    careBox(p, { x: -128, y: 614, w: 170, h: 70, color: 'gold' });
    volume(p, { x: -127, y: 742, k: 1.08 });
  },
  'vf-golden'(p) {
    const g = p.c.createLinearGradient(0, 0, LW, 0);
    const st = ['#d9982c', '#f6c968', '#e3a63a', '#fbd57c', '#d4952a', '#f2c25c', '#dc9e33'];
    st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c)); fillBg(p, g);
    fillBg(p, vgrad(p.c, [[0, 'rgba(255,230,160,.18)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(120,70,0,.18)']]));
    if (p.m) { p.m.fillStyle = 'rgb(0,74,220)'; p.m.fillRect(-2, -2, LW + 4, LH + 4); }
    p.logo(CX, 131, 122, { fill: '#ffffff', mr: PAPER });
    vfMonogram(p, CX, 192, 124, '#141010', false);
    p.shape(c => { c.beginPath(); c.rect(CX - 92, 186, 184, 140); }, { mr: PAPER });
    p.text('VIRGINIA FONSECA', CX, 337, { font: F(400, 18.5, 'Cinzel'), fill: '#141010', mr: PAPER, ls: .3 });
    p.text('Golden', CX + 4, 392, { font: F(400, 60, 'Great Vibes'), fill: '#141010', mr: PAPER });
    p.shape(c => { c.beginPath(); c.rect(CX - 125, 400, 250, 300); }, { mr: PAPER });
    bodyBlock(p, { x: -115, y1: 494, y2: 549, w: 218 });
    careBox(p, { x: -113, y: 606, w: 132, h: 58, color: '#141010' });
    volume(p, { x: -112, y: 731 });
  },
  obsessed(p) {
    fillBg(p, vgrad(p.c, [[0, '#191816'], [.3, '#221a19'], [.5, '#4c2a2b'], [.6, '#77333a'], [.7, '#9c323a'], [1, '#a5343c']]));
    p.logo(CX, 54, 92, { fill: 'gold', foil: true });
    p.c.save(); p.m.save();
    for (const c of [p.c, p.m]) { c.translate(CX + 36, 454); c.rotate(-Math.PI / 2); }
    const s = 74;
    p.c.font = F(400, s, 'Playfair Display'); const mw = p.c.measureText('obsessed').width;
    const sx = 356 / mw;
    p.both((c, isM) => { c.font = F(400, s, 'Playfair Display'); c.scale(sx, 1); c.textAlign = 'left'; c.fillStyle = isM ? FOIL : p.gold(c, -s, 0, 0, 0); c.fillText('obsessed', 0, 0); });
    p.c.restore(); p.m.restore();
    bodyBlock(p, { x: -104, y1: 524, y2: 584, w: 213 });
    careBox(p, { x: -100, y: 629, w: 147, h: 60, color: '#e6b98a' });
    volume(p, { x: -100, y: 752 });
  },
  'heaven-v'(p) {
    fillBg(p, vgrad(p.c, [[0, '#04837c'], [1, '#027a72']]));
    const c = p.c; c.save(); c.globalAlpha = .05; c.strokeStyle = '#bff3e7'; c.lineWidth = 1.2; // damasco sutil
    for (let y = 0; y < LH; y += 46) for (let x = (y / 46 % 2) * 30; x < LW; x += 60) { c.beginPath(); c.ellipse(x, y, 16, 22, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x, y + 22); c.stroke(); }
    c.restore();
    crest(p, CX, 6, 1.0);
    p.logo(CX, 254, 86, { fill: 'gold', foil: true });
    p.text('V', CX, 386, { font: F(400, 150, 'Playfair Display'), fill: 'gold', foil: true, size: 150 });
    p.shape(cc => { cc.beginPath(); cc.rect(CX - 92, 304, 184, 34); }, { fill: '#047e77', mr: PAPER });
    p.text('HEAVEN', CX, 336, { font: F(400, 38, 'Cinzel'), fill: 'gold', foil: true, ls: 1, size: 38 });
    p.text('EXTRAORDINARY', CX, 421, { font: F(400, 16.5), fill: '#bfe6dc', ls: .6 });
    p.text('COLLECTION', CX, 440, { font: F(400, 16.5), fill: '#bfe6dc', ls: .6 });
    bodyBlock(p, { x: -105, y1: 526, y2: 584, w: 210, fill: 'gold' });
    careBox(p, { x: -105, y: 627, w: 148, h: 62, color: '#e2f3ee' });
    volume(p, { x: -105, y: 752, color: '#f4ecd2' });
  },
  'fatal-black'(p) {
    fillBg(p, vgrad(p.c, [[0, '#5a2470'], [.45, '#672b80'], [1, '#662b7e']]));
    flourish(p, -170, 22, 1, 'rgba(200,150,230,.35)'); flourish(p, 170, 22, 1, 'rgba(200,150,230,.35)', -1);
    whitePanel(p, -96, 96, 124, 419);
    fatalTitle(p, 'FATAL BLACK', 237, true);
    p.shape(c => { c.beginPath(); c.rect(CX - 40, 291, 80, 21); }, { fill: '#5c2a84' });
    p.text('FOR HER', CX, 307, { font: F(500, 13.5), fill: '#fff', ls: .6 });
    p.text('EXTRAORDINARY', CX, 380, { font: F(400, 16), fill: '#1a1a1a', ls: .6 });
    p.text('COLLECTION', CX, 398, { font: F(400, 16), fill: '#1a1a1a', ls: .6 });
    bodyBlock(p, { x: -98, y1: 537, y2: 596, w: 204 });
    careBox(p, { x: -95, y: 631, w: 165, h: 65, color: 'gold' });
    volume(p, { x: -95, y: 754 });
  },
  infinity(p) {
    fillBg(p, vgrad(p.c, [[0, '#ed0c96'], [.5, '#f0149c'], [.62, '#f13ea8'], [.8, '#f5a8d2'], [.92, '#f6d2e6'], [1, '#f6dfec']]));
    p.logo(CX, 206, 70, { fill: 'gold', foil: true });
    p.text('infinity', CX + 8, 360, { font: F(400, 104, 'Great Vibes'), fill: 'gold', foil: true, size: 104 });
    p.shape(c => { c.beginPath(); c.moveTo(CX - 330, 352); c.bezierCurveTo(CX - 250, 350, CX - 170, 342, CX - 128, 330); }, { stroke: 'gold', lw: 2.2, foil: true, y0: 320, y1: 360 });
    p.shape(c => { c.beginPath(); c.moveTo(CX + 112, 312); c.bezierCurveTo(CX + 170, 300, CX + 260, 296, CX + 340, 300); }, { stroke: 'gold', lw: 2, foil: true, y0: 290, y1: 320 });
    bodyBlock(p, { x: -127, y1: 522, y2: 582, w: 219 });
    careBox(p, { x: -127, y: 619, w: 162, h: 70, color: 'gold' });
    volume(p, { x: -127, y: 754, color: '#e3148d' });
  },
  'haylas-vanille'(p) {
    fillBg(p, '#e5509c');
    fillBg(p, vgrad(p.c, [[0, 'rgba(240,40,140,.5)'], [1, 'rgba(225,40,130,.45)']]));
    marble(p, 31);
    p.logo(CX, 89, 96, { fill: 'gold', foil: true });
    p.shape(c => { c.beginPath(); c.roundRect(CX - 55, 139, 110, 195, 55); }, { fill: '#e64a9a', stroke: 'gold', lw: 2.2, foil: true, y0: 139, y1: 334 });
    p.text('HAY', CX, 222, { font: F(400, 50, 'Cinzel'), fill: 'gold', foil: true, sx: .78, size: 50 });
    p.text('LAS', CX, 280, { font: F(400, 50, 'Cinzel'), fill: 'gold', foil: true, sx: .78, size: 50 });
    p.text('VANILLE', CX, 383, { font: F(400, 33, 'Cinzel'), fill: 'gold', foil: true, ls: .5, size: 33 });
    p.shape(c => { c.beginPath(); c.moveTo(CX - 62, 416); c.lineTo(CX - 12, 416); c.moveTo(CX + 12, 416); c.lineTo(CX + 62, 416); }, { stroke: 'gold', lw: 1.6, foil: true, y0: 410, y1: 420 });
    p.shape(c => { c.beginPath(); c.moveTo(CX, 404); c.bezierCurveTo(CX + 9, 410, CX + 9, 418, CX, 428); c.bezierCurveTo(CX - 9, 418, CX - 9, 410, CX, 404); c.moveTo(CX - 4, 416); c.quadraticCurveTo(CX - 14, 404, CX - 18, 414); c.moveTo(CX + 4, 416); c.quadraticCurveTo(CX + 14, 404, CX + 18, 414); }, { fill: 'gold', stroke: 'gold', lw: 1.2, foil: true, y0: 400, y1: 430 });
    bodyBlock(p, { x: -104, y1: 486, y2: 542, w: 210 });
    careBox(p, { x: -100, y: 586, w: 145, h: 60, color: '#fff0f7' });
    volume(p, { x: -100, y: 709 });
  }
};

// ---------- verso do rótulo (não aparece nas fotos oficiais: composição conceitual com dados oficiais) ----------
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
function eanBits(code) {
  const d = code.split('').map(Number), par = EAN_P[d[0]];
  let s = '101';
  for (let i = 1; i <= 6; i++) s += (par[i - 1] === 'L' ? EAN_L : EAN_G)[d[i]];
  s += '01010';
  for (let i = 7; i <= 12; i++) s += EAN_R[d[i]];
  return s + '101';
}
const INK = { 'fatal-pink': '#fff', 'bomb-one': '#ffe9f4', 'ruby-rhodolite': '#fff', vf: '#fff', 'vf-golden': '#141010', obsessed: '#f1e2d2', 'heaven-v': '#f4ecd2', 'fatal-black': '#fff', infinity: '#fff', 'haylas-vanille': '#fff' };
function back(p, s, x0) {
  const ink = INK[s.id];
  const X = x0;
  p.logo(X, 92, 96, { fill: ink, mr: PAPER });
  p.text((s.full || s.name).toUpperCase(), X, 150, { font: F(700, 21), fill: ink, ls: 1.6 });
  p.text('desodorante colônia · body splash', X, 178, { font: F(500, 15.5), fill: ink });
  const words = s.tagline.split(' '); let line = '', y = 236; const lines = [];
  p.c.save(); p.c.font = F(500, 20, 'Montserrat', 'italic');
  for (const w of words) { const t = line ? line + ' ' + w : w; if (p.c.measureText(t).width > 250) { lines.push(line); line = w; } else line = t; }
  lines.push(line); p.c.restore();
  for (const l of lines) { p.text(l, X, y, { font: F(500, 20, 'Montserrat', 'italic'), fill: ink }); y += 27; }
  y += 22;
  p.text('família olfativa', X, y, { font: F(700, 14), fill: ink, ls: 1.4 }); y += 24;
  p.text(s.familia.join(' · '), X, y, { font: F(500, 17), fill: ink }); y += 40;
  p.text('sensação', X, y, { font: F(700, 14), fill: ink, ls: 1.4 }); y += 24;
  p.text(s.sensacao.join(' · '), X, y, { font: F(500, 17), fill: ink });
  // código de barras (EAN oficial do produto)
  const bits = eanBits(s.ean), bw = 1.9, bx = X - (bits.length * bw) / 2 - 12, by = 560;
  p.shape(c => { c.beginPath(); c.roundRect(bx, by, bits.length * bw + 24, 96, 6); }, { fill: '#fdfcfb', mr: MATTE });
  p.shape(c => { c.beginPath(); for (let i = 0; i < bits.length; i++) if (bits[i] === '1') c.rect(bx + 12 + i * bw, by + 10, bw, (i < 3 || (i > 44 && i < 50) || i > 91) ? 66 : 60); }, { fill: '#111' });
  p.text(s.ean, X, by + 89, { font: F(500, 12.5), fill: '#111', ls: 2.2 });
  p.text('200ml | 6.76 fl. oz', X, 712, { font: F(600, 17), fill: ink });
}

// ---------- API ----------
export const LABEL_W = 3072, LABEL_H = Math.round(3072 * 2.2 / Math.PI);
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export function paintSplash(id, w = LABEL_W) {
  const s = SPLASHES.find(x => x.id === id);
  const h = Math.round(w * 2.2 / Math.PI);
  const col = mk(w, h), mr = mk(w >> 1, h >> 1);
  const c = col.getContext('2d'), m = mr.getContext('2d');
  m.fillStyle = PAPER; m.fillRect(0, 0, mr.width, mr.height);
  c.setTransform(w / LW, 0, 0, h / LH, 0, 0); m.setTransform(mr.width / LW, 0, 0, mr.height / LH, 0, 0);
  c.imageSmoothingQuality = 'high';
  const p = new P(c, m);
  FRONTS[id](p);
  back(p, s, 0); back(p, s, LW);
  return { color: col, mr };
}

// cabeçalho reaproveitável (tubo de body cream / perfume)
export function paintHeaderInto(p, id) { /* reservado */ }

// ---------- body cream (tubo) ----------
// Canvas em unidades: largura 600 (frente = 150..450), altura 760 (0 = crimpagem, 760 = ombro da tampa)
export const TUBE_W = 2048, TUBE_H = 2600;
export function paintCream(cr) {
  const U = 600, V = 760;
  const col = mk(TUBE_W, TUBE_H), mr = mk(TUBE_W >> 1, TUBE_H >> 1);
  const c = col.getContext('2d'), m = mr.getContext('2d');
  m.fillStyle = PAPER; m.fillRect(0, 0, mr.width, mr.height);
  c.setTransform(TUBE_W / U, 0, 0, TUBE_H / V, 0, 0); m.setTransform(mr.width / U, 0, 0, mr.height / V, 0, 0);
  const p = new P(c, m); const X = 300;
  const fill = st => { c.save(); c.fillStyle = st; c.fillRect(-2, -2, U + 4, V + 4); c.restore(); };
  const vg = stops => { const g = c.createLinearGradient(0, 0, 0, V); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
  const id = cr.of; let ink = '#fff', box = 'gold', bodyFill = '#fff', sub = '#fff';
  // centro X da frente = 300; o pintor da frente usa CX global, então desenhamos com offset
  const T = (fn) => { c.save(); m.save(); fn(); c.restore(); m.restore(); };
  const txt = (s, x, y, o) => p.text(s, x, y, o);
  if (id === 'fatal-pink' || id === 'fatal-black') {
    fill(id === 'fatal-pink' ? vg([[0, '#e0208f'], [1, '#e9289c']]) : vg([[0, '#5c2675'], [1, '#6a2c82']]));
    p.shape(cc => { cc.beginPath(); cc.rect(X - 75, 110, 150, 190); }, { fill: '#fdfcfb', mr: MATTE });
    for (const yy of [115, 292]) p.shape(cc => { cc.beginPath(); cc.rect(X - 70, yy, 140, 2.6); }, { fill: 'gold', foil: true, y0: yy, y1: yy + 3 });
    p.logo(X, 168, 56, { fill: 'gold', foil: true });
    const t = id === 'fatal-pink' ? 'FATAL PINK' : 'FATAL BLACK';
    txt(t, X, 198, { font: F(700, 19, 'Playfair Display'), fill: '#111', ls: .4 });
    if (id === 'fatal-black') { p.shape(cc => { cc.beginPath(); cc.rect(X - 30, 207, 60, 16); }, { fill: '#5c2a84' }); txt('FOR HER', X, 219, { font: F(500, 10), fill: '#fff', ls: .5 }); }
    txt('EXTRAORDINARY', X, 262, { font: F(400, 12), fill: '#1a1a1a', ls: .4 }); txt('COLLECTION', X, 276, { font: F(400, 12), fill: '#1a1a1a', ls: .4 });
  } else if (id === 'obsessed') {
    fill(vg([[0, '#151413'], [.28, '#1d1716'], [.5, '#5d1f24'], [.68, '#b3232f'], [1, '#c62835']]));
    p.logo(X, 112, 74, { fill: 'gold', foil: true });
    txt('obsessed', X, 175, { font: F(400, 66, 'Playfair Display'), fill: 'gold', foil: true, size: 66 });
  } else if (id === 'vf-golden') {
    const g = c.createLinearGradient(0, 0, U, 0); ['#d9982c', '#f6c968', '#e3a63a', '#fbd57c', '#d4952a'].forEach((s, i) => g.addColorStop(i / 4, s)); fill(g);
    m.fillStyle = 'rgb(0,74,220)'; m.fillRect(-2, -2, U + 4, V + 4);
    ink = '#fff'; box = '#141010';
    p.logo(X, 108, 92, { fill: '#141010', mr: PAPER });
    vfMonogram(p, X - CX + CX, 128, 60, '#141010', false); // vfMonogram usa cx absoluto
    txt('VIRGINIA FONSECA', X, 226, { font: F(400, 13, 'Cinzel'), fill: '#141010', mr: PAPER });
    txt('Golden', X + 4, 264, { font: F(400, 44, 'Great Vibes'), fill: '#141010', mr: PAPER });
    p.shape(cc => { cc.beginPath(); cc.rect(X - 170, 90, 340, 620); }, { mr: PAPER });
  } else if (id === 'bomb-one') {
    fill('#e52fa3');
    const cc = c; // acolchoado simples
    for (let row = -1; row < 30; row++) for (let colI = -1; colI < 12; colI++) {
      const x = colI * 60 + (row % 2 ? 30 : 0), y = row * 26;
      const g = cc.createLinearGradient(x - 30, y - 26, x + 30, y + 26); g.addColorStop(0, 'rgba(255,170,215,.3)'); g.addColorStop(1, 'rgba(120,0,60,.2)');
      cc.fillStyle = g; cc.beginPath(); cc.moveTo(x, y - 26); cc.lineTo(x + 30, y); cc.lineTo(x, y + 26); cc.lineTo(x - 30, y); cc.closePath(); cc.fill();
      if (row % 2 === 0) p.shape(q => { q.beginPath(); q.arc(x + 30, y, 2.6, 0, 7); }, { fill: 'gold', foil: true, y0: y - 3, y1: y + 3 });
    }
    p.shape(q => { q.beginPath(); q.rect(X - 72, 104, 144, 180); }, { fill: '#e62fa3', stroke: 'gold', lw: 2.2, foil: true, y0: 104, y1: 284 });
    p.logo(X, 136, 52, { fill: 'gold', foil: true });
    txt('BOMB', X + 4, 176, { font: F(400, 30, 'Josefin Sans'), fill: '#ffc9a8', ls: 8 });
    txt('ONE', X + 4, 203, { font: F(300, 19, 'Josefin Sans'), fill: '#ffc9a8', ls: 6 });
    bombIcon(p, X, 228, .7);
    txt('wepink FRAGRANCE', X, 262, { font: F(600, 11), fill: '#ffc9a8', ls: .4 });
  } else if (id === 'ruby-rhodolite') {
    fill(vg([[0, '#a20b74'], [1, '#ad1a80']]));
    c.save(); c.strokeStyle = '#d65bb1'; c.lineWidth = 2; c.lineCap = 'round'; const r = rng(5);
    for (let y = 4; y < V; y += 10) for (let x = (y * .55) % 13; x < U; x += 13) { if (r() < .12) continue; c.globalAlpha = .4 + r() * .4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4.6, y - 3); c.stroke(); }
    c.restore();
    p.logo(X, 140, 100, { fill: 'gold', foil: true });
    txt('RUBY', X, 214, { font: F(400, 52, 'Cinzel'), fill: 'gold', foil: true, ls: 4, size: 52 });
    txt('RHODOLITE', X, 242, { font: F(400, 18, 'Cinzel'), fill: 'gold', foil: true, ls: 1, size: 18 });
  }
  // bloco inferior comum
  const by = { 'fatal-pink': 362, 'fatal-black': 372, obsessed: 286, 'vf-golden': 340, 'bomb-one': 360, 'ruby-rhodolite': 340 }[id];
  const fsz = p.fitSize('cream.', F(800, 100), 172);
  txt('body', X - 88, by, { font: F(800, fsz), fill: bodyFill, align: 'left' });
  txt('cream.', X - 88, by + fsz * 0.86, { font: F(800, fsz), fill: bodyFill, align: 'left' });
  let y = by + fsz * 0.86 + 40;
  if (id === 'obsessed') { txt('Loção Hidratante Desodorante', X - 88, y, { font: F(700, 14.5), fill: '#fff', align: 'left' }); txt('Hidrata e Perfuma', X - 88, y + 18, { font: F(600, 14.5), fill: 'gold', foil: true, align: 'left', size: 14 }); }
  else { txt('Loção Corporal', X - 88, y, { font: F(700, 17), fill: sub, align: 'left' }); txt('Hidrata e Perfuma', X - 88, y + 19, { font: F(400, 15), fill: sub, align: 'left' }); }
  y += 50;
  cr.lines.forEach((l, i) => { const it = i < 2; txt(l, X - 88, y + i * 15.5 + (it ? 0 : 6), { font: F(it ? 700 : 500, it ? 11.8 : 11, 'Montserrat', it ? 'italic' : 'normal'), fill: sub, align: 'left' }); });
  y += 90;
  p.shape(cc => { cc.beginPath(); cc.roundRect(X - 88, y, 118, 44, 6); }, { stroke: box, lw: 2, foil: box === 'gold', y0: y, y1: y + 44 });
  txt('hidratação', X - 80, y + 19, { font: F(600, 15, 'Montserrat', 'italic'), fill: box, foil: box === 'gold', align: 'left', size: 15 });
  txt('essencial', X - 80, y + 36, { font: F(600, 15, 'Montserrat', 'italic'), fill: box, foil: box === 'gold', align: 'left', size: 15 });
  txt('200ml | 6.76 fl. oz', X - 88, y + 80, { font: F(500, 16), fill: ink, align: 'left' });
  // verso: logo + nome
  for (const bx of [0, U]) { p.logo(bx, 200, 80, { fill: id === 'vf-golden' ? '#141010' : '#fff', mr: PAPER }); txt(cr.name.replace('Body Cream ', '').toUpperCase(), bx, 240, { font: F(700, 14), fill: id === 'vf-golden' ? '#141010' : '#fff', ls: 1.4 }); txt('desodorante hidratante · 200ml', bx, 262, { font: F(500, 12), fill: id === 'vf-golden' ? '#141010' : '#fff' }); }
  return { color: col, mr };
}

// ---------- adesivo de perfume (frasco Fatal) ----------
export function paintFatalSticker(id) {
  const U = 200, V = 260, W = 1024, H = Math.round(W * V / U);
  const col = mk(W, H), mr = mk(W >> 1, H >> 1); const c = col.getContext('2d'), m = mr.getContext('2d');
  c.setTransform(W / U, 0, 0, H / V, 0, 0); m.setTransform(mr.width / U, 0, 0, mr.height / V, 0, 0);
  m.fillStyle = MATTE; m.fillRect(0, 0, U, V);
  c.fillStyle = '#fbfaf8'; c.fillRect(0, 0, U, V);
  const p = new P(c, m); const X = 100;
  p.shape(q => { q.beginPath(); q.rect(6, 6, U - 12, V - 12); }, { stroke: '#2a2a2a', lw: 1 });
  for (const yy of [12, V - 15]) p.shape(q => { q.beginPath(); q.rect(30, yy, 140, 3); }, { fill: 'gold', foil: true, y0: yy, y1: yy + 3 });
  p.logo(X, 96, 64, { fill: 'gold', foil: true });
  p.text(id === 'fatal-pink' ? 'FATAL PINK' : 'FATAL BLACK', X, 124, { font: F(700, 19, 'Playfair Display'), fill: '#111', ls: .6 });
  if (id === 'fatal-black') { p.shape(q => { q.beginPath(); q.rect(X - 26, 133, 52, 14); }, { fill: '#6a2f9a' }); p.text('FOR HER', X, 144, { font: F(500, 9.5), fill: '#fff', ls: .4 }); }
  p.text('EXTRAORDINARY', X, 210, { font: F(400, 12), fill: '#1a1a1a', ls: .5 });
  p.text('COLLECTION', X, 224, { font: F(400, 12), fill: '#1a1a1a', ls: .5 });
  return { color: col, mr };
}
// gravação no vidro da esfera Bomb One (transparente, só tinta)
export function paintBombPrint() {
  const W = 1024, H = 512; const col = mk(W, H); const c = col.getContext('2d');
  c.setTransform(W / 400, 0, 0, H / 200, 0, 0);
  const p = new P(c, null);
  p.logo(200, 62, 86, { fill: '#fff6fb' });
  p.text('BOMB', 204, 118, { font: F(400, 46, 'Josefin Sans'), fill: '#fff6fb', ls: 12 });
  p.text('ONE', 204, 152, { font: F(300, 26, 'Josefin Sans'), fill: '#fff6fb', ls: 10 });
  return col;
}
// tampa da caixa wepink
export function paintLid() {
  const W = 2048, H = 1536; const col = mk(W, H), mr = mk(W >> 1, H >> 1); const c = col.getContext('2d'), m = mr.getContext('2d');
  c.setTransform(W / 400, 0, 0, H / 300, 0, 0); m.setTransform(mr.width / 400, 0, 0, mr.height / 300, 0, 0);
  const g = c.createRadialGradient(170, 120, 20, 200, 150, 320); g.addColorStop(0, '#ff3aa0'); g.addColorStop(1, '#e8007a');
  c.fillStyle = g; c.fillRect(0, 0, 400, 300); m.fillStyle = 'rgb(0,120,0)'; m.fillRect(0, 0, 400, 300);
  const p = new P(c, m);
  p.logo(200, 150, 200, { fill: 'gold', foil: true });
  p.text('seu kit, do seu jeito', 200, 214, { font: F(500, 15, 'Montserrat', 'italic'), fill: '#ffe2f0', ls: .4 });
  return { color: col, mr };
}
