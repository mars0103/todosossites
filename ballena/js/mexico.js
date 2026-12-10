// Paisagem mexicana em camadas SVG (estilo cartaz chapado, contorno de tinta como a baleia da marca). Gera tudo em código.
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const INK = '#1b1011', W = 3840, H = 1080;
const f1 = n => Math.round(n * 10) / 10;
const svg = (inner, defs = '') => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${inner}</svg>`;

function agave(cx, by, L, fill, fill2, sw = 5) {
  // roseta em 3 fileiras (folhas externas escuras e baixas, internas claras e eretas), nervura clara, espinhos nas bordas e espinho terminal
  const rows = [{ n: 11, span: 1.75, len: 0.78, w: 0.13, c: fill, shade: 0.0 }, { n: 11, span: 1.38, len: 0.92, w: 0.115, c: fill2, shade: 0.12 }, { n: 9, span: 0.86, len: 1.0, w: 0.1, c: fill2, shade: 0.26 }];
  let o = '';
  rows.forEach((r, ri) => {
    const leaves = [];
    for (let i = 0; i < r.n; i++) {
      const t = i / (r.n - 1) - 0.5, a = t * Math.PI * r.span + (ri % 2 ? 0.07 : 0), len = L * r.len * (0.82 + 0.18 * Math.cos(a)), w = L * r.w;
      const dx = Math.sin(a), dy = -Math.cos(a), px = Math.cos(a), py = Math.sin(a);
      const tx = cx + dx * len, ty = by + dy * len * 0.98, mx = cx + dx * len * 0.5, my = by + dy * len * 0.5;
      leaves.push({ a: Math.abs(a), tx, ty, mx, my, px, py, w, i });
    }
    leaves.sort((p, q) => q.a - p.a);
    leaves.forEach(l => {
      const bx0 = f1(cx - l.px * l.w * 0.5), by0 = f1(by - l.py * l.w * 0.5), bx1 = f1(cx + l.px * l.w * 0.5), by1 = f1(by + l.py * l.w * 0.5);
      const c1x = f1(l.mx - l.px * l.w), c1y = f1(l.my - l.py * l.w), c2x = f1(l.mx + l.px * l.w), c2y = f1(l.my + l.py * l.w);
      o += `<path d="M${bx0} ${by0}Q${c1x} ${c1y} ${f1(l.tx)} ${f1(l.ty)}Q${c2x} ${c2y} ${bx1} ${by1}Z" fill="${r.c}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      o += `<path d="M${f1(cx)} ${f1(by)}Q${f1(l.mx)} ${f1(l.my)} ${f1(l.tx)} ${f1(l.ty)}" fill="none" stroke="#9FF0DF" stroke-opacity="${0.28 + r.shade}" stroke-width="${sw * 0.7}" stroke-linecap="round"/>`;
      // dentes ao longo da borda
      for (let k = 1; k <= 3; k++) { const q = 0.18 + k * 0.2, ex = f1(l.mx * 2 * q * (1 - q) / (2 * 0.25) * 0 + (1 - q) * (1 - q) * cx + 2 * q * (1 - q) * l.mx + q * q * l.tx), ey = f1((1 - q) * (1 - q) * by + 2 * q * (1 - q) * l.my + q * q * l.ty); o += `<circle cx="${ex}" cy="${ey}" r="${f1(sw * 0.55)}" fill="${INK}" fill-opacity=".55"/>`; }
    });
  });
  // sombra de base e coração
  o += `<ellipse cx="${f1(cx)}" cy="${f1(by + 6)}" rx="${f1(L * 0.16)}" ry="${f1(L * 0.045)}" fill="${INK}" fill-opacity=".35"/>`;
  return o;
}
function saguaro(x, by, h, col) {
  const w = h * 0.13, a1 = h * 0.28, a2 = h * 0.22;
  return `<g fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"><path d="M${x} ${by}V${f1(by - h)}"/><path d="M${x} ${f1(by - h * 0.42)}H${f1(x - a1)}V${f1(by - h * 0.7)}"/><path d="M${x} ${f1(by - h * 0.55)}H${f1(x + a2)}V${f1(by - h * 0.8)}"/></g>`;
}
function nopal(x, by, s, g1, g2) {
  const pads = [[0, 0, 1, 0], [-0.55, -0.85, 0.85, -0.3], [0.5, -0.9, 0.8, 0.35], [-0.2, -1.65, 0.7, 0.1], [0.75, -1.7, 0.6, 0.5], [-0.85, -1.7, 0.55, -0.55]];
  let o = '';
  pads.forEach(([px, py, ps, r], i) => {
    const cx = x + px * s * 0.7, cy = by + py * s * 0.7, rx = s * 0.34 * ps, ry = s * 0.46 * ps;
    o += `<g transform="rotate(${r * 28} ${f1(cx)} ${f1(cy)})"><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${i % 2 ? g1 : g2}" stroke="${INK}" stroke-width="5"/>`;
    for (let k = 0; k < 7; k++) { const a = k * 2.4, rr = 0.55 * (0.4 + (k % 3) * 0.25); o += `<circle cx="${f1(cx + Math.cos(a) * rx * rr)}" cy="${f1(cy + Math.sin(a) * ry * rr)}" r="3" fill="${INK}" fill-opacity=".55"/>`; }
    o += '</g>';
  });
  [[-0.2, -2.1], [0.75, -2.05], [-0.85, -2.05]].forEach(([px, py], i) => { o += `<circle cx="${f1(x + px * s * 0.7)}" cy="${f1(by + py * s * 0.7)}" r="${s * 0.1}" fill="${i ? '#EE5A8F' : '#E8452C'}" stroke="${INK}" stroke-width="4"/>`; });
  return o;
}
function mesas(R, x0, x1, base, hMin, hMax, fill, fillB, seedTag) {
  let x = x0, d = `M${x0} ${H}V${base}`;
  while (x < x1) {
    const w = 260 + R() * 420, h = hMin + R() * (hMax - hMin), sl = 40 + R() * 90, fl = w * (0.35 + R() * 0.4);
    d += `L${f1(x + sl)} ${f1(base - h)}L${f1(x + sl + fl)} ${f1(base - h)}L${f1(x + w)} ${f1(base - h * (0.05 + R() * 0.3))}`; x += w;
  }
  d += `V${H}Z`;
  return `<path d="${d}" fill="url(#${seedTag})"/>`;
}
function pyramid(x, by, w, h, c1, c2) {
  const n = 9; let o = '';
  for (let i = 0; i < n; i++) { const t = i / n, ww = w * (1 - t * 0.8), hh = h / (n + 1.5); o += `<rect x="${f1(x - ww / 2)}" y="${f1(by - (i + 1) * hh)}" width="${f1(ww)}" height="${f1(hh + 1)}" fill="${i % 2 ? c1 : c2}"/>`; }
  const tw = w * 0.2 * 0.9; o += `<rect x="${f1(x - tw / 2)}" y="${f1(by - h)}" width="${f1(tw)}" height="${f1(h * 0.13)}" fill="${c1}"/><rect x="${f1(x - tw / 2 + 6)}" y="${f1(by - h * 0.9)}" width="${f1(tw - 12)}" height="${f1(h * 0.04)}" fill="${c2}"/>`;
  o += `<path d="M${f1(x - 14)} ${by}V${f1(by - h * 0.82)}H${f1(x + 14)}V${by}Z" fill="${c2}" opacity=".6"/>`;
  return o;
}
function papel(xs, xe, y0, dip, R) {
  const cols = ['#EE5A8F', '#FDEBD3', '#2BB5B0'];
  let o = `<path d="M${xs} ${y0}Q${(xs + xe) / 2} ${y0 + dip} ${xe} ${y0}" fill="none" stroke="${INK}" stroke-width="4"/>`;
  const n = Math.round((xe - xs) / 230);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * xs + 2 * t * (1 - t) * (xs + xe) / 2 + t * t * xe, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (y0 + dip / 2 * 1) + t * t * y0;
    const sl = (2 * (1 - t) * ((xs + xe) / 2 - xs) + 2 * t * (xe - (xs + xe) / 2)); const slY = 2 * (1 - t) * (dip / 2) + 2 * t * (-dip / 2); const ang = Math.atan2(slY, sl) * 57.3;
    const c = cols[(i + (R() * 2 | 0)) % cols.length];
    const hole = `M37 26l9 11-9 11-9-11zM12 12h10v10H12zM52 12h10v10H52zM37 62a6 6 0 1 0 .1 0zM16 46l6 6-6 6-6-6zM58 46l6 6-6 6-6-6z`;
    o += `<g transform="translate(${f1(x - 37)} ${f1(y)}) rotate(${f1(ang * 0.6)} 37 0)"><path fill-rule="evenodd" d="M0 0H74V84l-9-8-9 8-9-8-9 8-9-8-9 8-9-8-10 8z${hole}" fill="${c}" stroke="${INK}" stroke-opacity=".35" stroke-width="2.5"/></g>`;
  }
  return o;
}
function wavePath(x0, x1, y, amp, len, ph) {
  let d = `M${x0} ${H}V${y}`; for (let x = x0; x <= x1; x += 20) d += `L${x} ${f1(y + Math.sin((x + ph) / len * 6.283) * amp)}`; return d + `V${H}Z`;
}

export function buildMexico(root) {
  const R = rng(1905);
  const L = {};
  const mk = (id, cls, html) => { const e = document.createElement('div'); e.id = id; e.className = 'mxl ' + cls; e.innerHTML = html; root.appendChild(e); L[id] = e; return e; };
  const sun = document.createElement('div'); sun.id = 'mx-sun'; sun.innerHTML = '<i></i>'; root.appendChild(sun); L.sun = sun;
  const gr = (id, c1, c2) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  // cena limpa: sol, uma silhueta de mesas com a pirâmide, colinas com poucos saguaros, chão com poucas agaves, um fio discreto de papel picado
  { let s = mesas(R, 0, W, 760, 150, 300, '', '', 'gFar');
    s += pyramid(2500, 770, 520, 330, '#D8668F', '#E58AAC');
    mk('mxl-far', 'far', svg(s, gr('gFar', '#EE82AA', '#D9608C'))); }
  { let s = `<path d="M0 ${H}V900`; for (let x = 0; x <= W; x += 40) s += `L${x} ${f1(870 - Math.sin(x / 300) * 40 - Math.sin(x / 110) * 9)}`; s += `V${H}Z" fill="url(#gNear)"/>`;
    [900, 2000, 3100].forEach((x, i) => { s += saguaro(x + R() * 80, 905, 118 + i % 2 * 34, '#A4405F'); });
    mk('mxl-near', 'near', svg(s, gr('gNear', '#C4502F', '#9E3A28'))); }
  { let s = `<path d="M0 ${H}V960C600 930 1200 975 1900 945C2500 920 3200 965 3840 940V${H}Z" fill="url(#gSand)"/>`;
    [[760, 1000, 230], [1900, 1010, 260], [2750, 1006, 210], [3450, 1010, 240]].forEach(([x, y, l]) => { s += agave(x, y, l, '#1E8076', '#32B3A3', 5); });
    mk('mxl-ground', 'ground', svg(s, gr('gSand', '#F0AE55', '#D6843A'))); }
  { const s = papel(0, 3840, 70, 110, R).replace(/stroke-width="4"/, 'stroke-width="3" opacity=".75"');
    mk('mxl-papel', 'papel', svg(s)); }
  { let s = agave(1000, 1140, 560, '#16685F', '#2DB09F', 8) + agave(2420, 1130, 420, '#16685F', '#2DB09F', 7) + agave(3420, 1140, 560, '#16685F', '#2DB09F', 8) + agave(130, 1130, 470, '#16685F', '#2DB09F', 8);
    mk('mxfg', 'fg', svg(s)); }
  return L;
}
