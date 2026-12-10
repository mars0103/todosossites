/* Cacau Show builder · geometria e desenho vetorial (caixas, ovo, tampa, papel, laço, cartão) */
(function () {
  const PW = 200, PH = 91, GAP = 22, PAD = 34, WALL = 30, M = 56;

  /* ---------- cores ---------- */
  const h2r = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };
  const r2h = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = h2r(a), y = h2r(b); return r2h(x.map((v, i) => v + (y[i] - v) * t)); };
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#000000', t);
  const lum = (c) => { const [r, g, b] = h2r(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

  /* ---------- paletas ---------- */
  const BOXES = [
    { id: 'choc', name: 'Chocolate', c: '#4a2012' },
    { id: 'vinho', name: 'Vinho', c: '#8f1230' },
    { id: 'dourado', name: 'Dourado', c: '#c8932f' },
    { id: 'creme', name: 'Creme', c: '#efd9ba' },
    { id: 'rosa', name: 'Rosé', c: '#e3a1b2' }
  ];
  const RIBBONS = [
    { id: 'ouro', name: 'Ouro', c: '#d9a441' },
    { id: 'vinho', name: 'Vinho', c: '#a3173a' },
    { id: 'choc', name: 'Chocolate', c: '#5a2a18' },
    { id: 'creme', name: 'Creme', c: '#f4e3c8' },
    { id: 'rosa', name: 'Rosé', c: '#e88aa3' },
    { id: 'verde', name: 'Verde', c: '#2f6b4a' }
  ];
  const RSTYLES = [
    { id: 'largo', name: 'Cetim largo' },
    { id: 'fino', name: 'Fita fina' },
    { id: 'faixa', name: 'Faixa única' },
    { id: 'nenhum', name: 'Sem laço' }
  ];
  const PAPERS = [
    { id: 'nenhum', name: 'Sem papel' },
    { id: 'kraft', name: 'Kraft' },
    { id: 'vinho', name: 'Vinho e ouro' },
    { id: 'bolinha', name: 'Creme bolinhas' },
    { id: 'coracao', name: 'Rosé corações' },
    { id: 'onda', name: 'Onda cacau' }
  ];
  const CARDS = [
    { id: 'creme', name: 'Creme', bg: '#fbf0de', ink: '#3a180c', ac: '#b8863b' },
    { id: 'vinho', name: 'Vinho', bg: '#7d1530', ink: '#fbe9d0', ac: '#e0b05a' },
    { id: 'kraft', name: 'Kraft', bg: '#cfa877', ink: '#3a180c', ac: '#6b3a1e' }
  ];
  const SHELLS = [
    { id: 'leite', name: 'Ao leite', c: '#6b3319', hi: '#9a5a33' },
    { id: 'branco', name: 'Branco', c: '#f1e0bd', hi: '#fff8e6' },
    { id: 'amargo', name: 'Meio amargo', c: '#341309', hi: '#5c2c1a' },
    { id: 'duo', name: 'Duo', c: '#6b3319', c2: '#f1e0bd', hi: '#a6683d' }
  ];
  const FILLS = [
    { id: 'brigadeiro', name: 'Brigadeiro', c: '#3d1a0e', hi: '#7a4129' },
    { id: 'doce', name: 'Doce de leite', c: '#b9772f', hi: '#e6a757' },
    { id: 'avela', name: 'Avelã', c: '#7a4a2c', hi: '#b27a50' },
    { id: 'pistache', name: 'Pistache', c: '#8fab62', hi: '#c1d68d' },
    { id: 'ninho', name: 'Leite ninho', c: '#f1e3c9', hi: '#fffaf0' },
    { id: 'morango', name: 'Morango', c: '#d9697f', hi: '#f2a2b1' }
  ];
  const SPRINK = [
    { id: 'nenhum', name: 'Sem cobertura' },
    { id: 'granulado', name: 'Granulado' },
    { id: 'confete', name: 'Confete' },
    { id: 'raspas', name: 'Raspas' }
  ];

  /* ---------- geometria ---------- */
  const rr = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
  const circ = (cx, cy, r) => `M${cx - r},${cy}A${r},${r} 0 1 1 ${cx + r},${cy}A${r},${r} 0 1 1 ${cx - r},${cy}Z`;
  const poly = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';
  function inside(pt, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function heartPts(s, N) {
    N = N || 180; const p = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      p.push([16 * Math.pow(Math.sin(t), 3) * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]);
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    p.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return { pts: p.map((q) => [q[0] - cx, q[1] - cy]), w: x1 - x0, h: y1 - y0 };
  }
  const scalePts = (pts, k) => pts.map((q) => [q[0] * k, q[1] * k]);
  function eggPts(a, b, N) {
    N = N || 160; const p = [];
    for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2; p.push([a * Math.sin(t) * (1 - 0.17 * Math.cos(t)), -b * Math.cos(t)]); }
    return p;
  }

  const TARGET = { P: 7, M: 11, G: 17 };
  const RECT = { P: [2, 3], M: [2, 4], G: [3, 4] };
  const RINGS = { P: [6], M: [7, 3], G: [9, 4] };
  const EGG_SZ = { P: 0.88, M: 1, G: 1.1 };
  const EGG_N = { P: 5, M: 7, G: 11 };

  function layout(kind, shape, size) {
    const L = { kind, shape, size, PW, PH, slots: [], M };
    if (kind === 'egg') return eggLayout(size);
    if (shape === 'rect') {
      const [c, r] = RECT[size];
      const iw = c * PW + (c - 1) * GAP + 2 * PAD, ih = r * PH + (r - 1) * GAP + 2 * PAD;
      L.VW = iw + 2 * WALL + 2 * M; L.VH = ih + 2 * WALL + 2 * M; L.cx = L.VW / 2; L.cy = L.VH / 2;
      for (let j = 0; j < r; j++) for (let i = 0; i < c; i++)
        L.slots.push({ x: L.cx - iw / 2 + PAD + PW / 2 + i * (PW + GAP), y: L.cy - ih / 2 + PAD + PH / 2 + j * (PH + GAP), rot: 0 });
      L.shapeD = (g) => rr(L.cx - iw / 2 - WALL - g, L.cy - ih / 2 - WALL - g, iw + 2 * WALL + 2 * g, ih + 2 * WALL + 2 * g, 62 + g);
      L.innerD = rr(L.cx - iw / 2, L.cy - ih / 2, iw, ih, 34);
      L.bw = iw; L.bh = ih; L.bow = [L.cx, L.cy];
    } else if (shape === 'circle') {
      const rings = RINGS[size]; const R = [];
      let ext = 0;
      rings.forEach((n, k) => { const r = (PW + GAP) / (2 * Math.sin(Math.PI / n)); R.push(r); if (k === 0) ext = Math.hypot(r + PH / 2, PW / 2); });
      const Ri = ext + PAD * 0.6, Ro = Ri + WALL;
      L.VW = L.VH = 2 * Ro + 2 * M; L.cx = L.cy = L.VW / 2;
      rings.forEach((n, k) => { for (let i = 0; i < n; i++) { const th = ((i + (k % 2) * 0.5) / n) * Math.PI * 2; L.slots.push({ x: L.cx + R[k] * Math.sin(th), y: L.cy - R[k] * Math.cos(th), rot: (th * 180) / Math.PI }); } });
      if (size === 'P') L.slots.push({ x: L.cx, y: L.cy, rot: -18 });
      L.shapeD = (g) => circ(L.cx, L.cy, Ro + g);
      L.innerD = circ(L.cx, L.cy, Ri); L.bw = L.bh = Ri * 2; L.bow = [L.cx, L.cy];
    } else { /* heart */
      let best = null;
      for (let s = 12; s < 40; s += 0.5) {
        const H = heartPts(s, 72), T = scalePts(H.pts, 0.97);
        let dipY = 1e9; { let bd = 1e9; H.pts.forEach((q) => { if (q[1] < 0 && Math.abs(q[0]) < bd) { bd = Math.abs(q[0]); dipY = q[1]; } }); }
        const rowH = PH + 14;
        const pitch = PW + 14;
        let top = -H.h / 2 + 6, found = null;
        const corners = [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [-PW / 2, PH / 2], [PW / 2, PH / 2]];
        for (let off = 0; off < rowH; off += rowH / 5) {
          const sl = []; let ri = 0;
          for (let y = top + off + PH / 2; y < H.h / 2; y += rowH, ri++) {
            let pick = null;
            for (const par of [ri % 2, (ri + 1) % 2]) {
              const xs = [];
              for (let k = -8; k <= 8; k++) {
                const x = (k + (par ? 0.5 : 0)) * pitch;
                if (Math.abs(x) < PW * 0.75 && y - PH / 2 < dipY + 26) continue;
                if (corners.every((q) => inside([x + q[0], y + q[1]], T))) xs.push(x);
              }
              if (!pick || xs.length > pick.length) pick = xs;
            }
            pick.forEach((x) => sl.push({ x, y, rot: 0 }));
          }
          if (!found || sl.length > found.length) found = sl;
        }
        best = { s, H, sl: found };
        if (found.length >= TARGET[size]) break;
      }
      const { s, sl } = best; const H = heartPts(s, 180);
      const gw = H.w + 2 * WALL, gh = H.h + 2 * WALL;
      L.VW = gw + 2 * M; L.VH = gh + 2 * M; L.cx = L.VW / 2; L.cy = L.VH / 2;
      sl.forEach((q) => L.slots.push({ x: L.cx + q.x, y: L.cy + q.y, rot: 0 }));
      const mk = (k) => poly(scalePts(H.pts, k).map((q) => [q[0] + L.cx, q[1] + L.cy]));
      L.shapeD = (g) => mk(1 + (WALL + g) / (H.w / 2));
      L.innerD = mk(1); L.bw = H.w * 0.8; L.bh = H.h * 0.8; L.bow = [L.cx, L.cy - H.h * 0.1];
    }
    L.logoW = Math.min(L.bw * 0.5, 560);
    return L;
  }

  function eggLayout(size) {
    const sc = EGG_SZ[size], n = EGG_N[size];
    const L = { kind: 'egg', size, VW: 860, VH: 940, M, slots: [], PW: 170, PH: 77 };
    L.cx = L.VW / 2; L.cy = L.VH / 2;
    L.gx = L.cx - 262; L.gy = L.cy + 276; L.gk = 0.84;
    L.open = { rx: 340 * sc, ry: 305 * sc, fx: 276 * sc, fy: 244 * sc };
    const chordR = (k) => (L.PW + 14) / (2 * Math.sin(Math.PI / k));
    const ring = n === 5 ? 5 : n === 7 ? 6 : 8;
    const R1 = chordR(ring);
    for (let i = 0; i < ring; i++) { const th = (i / ring) * Math.PI * 2 + (ring === 5 ? 0 : Math.PI / ring); L.slots.push({ x: L.cx + R1 * Math.sin(th), y: L.cy + 8 - R1 * 0.9 * Math.cos(th), rot: (th * 180) / Math.PI }); }
    if (n === 7) L.slots.push({ x: L.cx, y: L.cy + 8, rot: -10 });
    if (n === 11) { const R2 = chordR(3); for (let i = 0; i < 3; i++) { const th = (i / 3) * Math.PI * 2 + 0.5; L.slots.push({ x: L.cx + R2 * Math.sin(th), y: L.cy + 8 - R2 * 0.9 * Math.cos(th), rot: (th * 180) / Math.PI }); } }
    const a = 232 * sc, b = 304 * sc;
    L.egg = { a, b, cy: L.cy - 10 };
    const ep = eggPts(a, b).map((q) => [q[0] + L.cx, q[1] + L.egg.cy]);
    L.shapeD = (g) => poly(eggPts(a + g, b + g * 1.1).map((q) => [q[0] + L.cx, q[1] + L.egg.cy]));
    L.innerD = poly(ep);
    L.bw = a * 2; L.bh = b * 2; L.bow = [L.cx, L.egg.cy - b * 0.36];
    L.logoW = 0;
    return L;
  }

  /* ---------- SVG base (caixa aberta / ovo aberto) ---------- */
  let uid = 0;
  function baseSVG(L, st) {
    const id = 'b' + (++uid);
    if (L.kind === 'egg') return eggOpenSVG(L, st, id);
    const bc = BOXES.find((b) => b.id === st.boxColor).c;
    let s = `<svg viewBox="0 0 ${L.VW} ${L.VH}" width="${L.VW}" height="${L.VH}" aria-hidden="true"><defs>
      <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(bc, 0.28)}"/><stop offset=".5" stop-color="${bc}"/><stop offset="1" stop-color="${dk(bc, 0.38)}"/></linearGradient>
      <radialGradient id="${id}t" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#4a2316"/><stop offset="1" stop-color="#1f0c06"/></radialGradient>
      <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e2c3"/><stop offset="1" stop-color="#c9a672"/></linearGradient>
      <linearGradient id="${id}ci" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1b10"/><stop offset="1" stop-color="#5d3321"/></linearGradient>
    </defs>`;
    s += `<defs><filter id="${id}bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter></defs><path d="${L.shapeD(8)}" transform="translate(0 26)" fill="rgba(0,0,0,.55)" filter="url(#${id}bl)"/>`;
    s += `<path d="${L.shapeD(0)}" fill="url(#${id}w)"/>`;
    s += `<path d="${L.shapeD(-2)}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="3"/>`;
    s += `<path d="${L.shapeD(-WALL + 6)}" fill="${dk(bc, 0.5)}"/>`;
    s += `<path d="${L.innerD}" fill="url(#${id}t)"/>`;
    s += `<path d="${L.innerD}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="7"/>`;
    s += `<path d="${L.innerD}" fill="none" stroke="rgba(255,214,160,.16)" stroke-width="1.5" transform="translate(0 2)"/>`;
    L.slots.forEach((q, i) => {
      s += `<g class="sl" data-i="${i}" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.rot.toFixed(1)})"><g class="sli">
        <rect x="${-PW / 2 - 9}" y="${-PH / 2 - 9}" width="${PW + 18}" height="${PH + 18}" rx="${PH / 2 + 9}" fill="rgba(0,0,0,.35)" transform="translate(0 4)"/>
        <rect x="${-PW / 2 - 9}" y="${-PH / 2 - 9}" width="${PW + 18}" height="${PH + 18}" rx="${PH / 2 + 9}" fill="url(#${id}c)"/>
        <rect x="${-PW / 2 - 9}" y="${-PH / 2 - 9}" width="${PW + 18}" height="${PH + 18}" rx="${PH / 2 + 9}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>
        ${[...Array(10)].map((_, k) => `<path d="M${-PW / 2 - 4 + k * 22},${-PH / 2 - 8}v5" stroke="rgba(120,80,40,.25)" stroke-width="2"/>`).join('')}
        <rect class="hole" x="${-PW / 2}" y="${-PH / 2}" width="${PW}" height="${PH}" rx="${PH / 2}" fill="url(#${id}ci)"/>
        <rect class="ring" x="${-PW / 2 - 8}" y="${-PH / 2 - 8}" width="${PW + 16}" height="${PH + 16}" rx="${PH / 2 + 8}" fill="none" stroke="#ffa600" stroke-width="4" stroke-dasharray="10 9" opacity="0"/>
      </g></g>`;
    });
    return s + '</svg>';
  }

  function eggShellFill(sh, id, rev) {
    return sh.c2 ? `url(#${id}duo)` : `url(#${id}sh)`;
  }
  function eggOpenSVG(L, st, id) {
    const sh = SHELLS.find((x) => x.id === st.egg.shell), fl = FILLS.find((x) => x.id === st.egg.fill);
    const o = L.open, cx = L.cx, cy = L.cy;
    const light0 = lum(sh.c) > 0.6;
    let s = `<svg viewBox="0 0 ${L.VW} ${L.VH}" width="${L.VW}" height="${L.VH}" aria-hidden="true"><defs>
      <radialGradient id="${id}sh" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="${sh.hi}"/><stop offset=".55" stop-color="${sh.c}"/><stop offset="1" stop-color="${dk(sh.c, 0.45)}"/></radialGradient>
      <linearGradient id="${id}duo" x1="0" y1="0" x2="1" y2="0"><stop offset=".5" stop-color="${sh.c}"/><stop offset=".5" stop-color="${sh.c2 || sh.c}"/></linearGradient>
      <radialGradient id="${id}in" cx=".5" cy=".62" r=".7"><stop offset="0" stop-color="${lt(sh.c, 0.05)}"/><stop offset="1" stop-color="${light0 ? mix(sh.c, '#7a4a2a', 0.5) : dk(sh.c, 0.55)}"/></radialGradient>
      <radialGradient id="${id}fl" cx=".4" cy=".32" r=".85"><stop offset="0" stop-color="${fl.hi}"/><stop offset=".5" stop-color="${fl.c}"/><stop offset="1" stop-color="${dk(fl.c, 0.35)}"/></radialGradient>
      <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(0,0,0,.5)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
    </defs>`;
    s += `<ellipse cx="${cx}" cy="${cy + 26}" rx="${o.rx + 20}" ry="${o.ry + 14}" fill="url(#${id}g)"/>`;
    const light = lum(sh.c) > 0.6;
    s += `<ellipse cx="${cx}" cy="${cy + 10}" rx="${o.rx}" ry="${o.ry}" fill="${light ? mix(sh.c, '#7a4a2a', 0.45) : dk(sh.c, 0.5)}"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${o.rx}" ry="${o.ry}" fill="${eggShellFill(sh, id)}"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${o.rx - 3}" ry="${o.ry - 3}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="3"/>`;
    s += `<ellipse cx="${cx}" cy="${cy + 4}" rx="${o.rx - 30}" ry="${o.ry - 28}" fill="url(#${id}in)"/>`;
    s += `<ellipse cx="${cx}" cy="${cy + 8}" rx="${o.fx}" ry="${o.fy}" fill="url(#${id}fl)"/>`;
    s += `<ellipse cx="${cx}" cy="${cy + 8}" rx="${o.fx}" ry="${o.fy}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5"/>`;
    // brilho e ondulações do recheio
    s += `<path d="M${cx - o.fx * 0.7},${cy - o.fy * 0.35} Q${cx - o.fx * 0.2},${cy - o.fy * 0.85} ${cx + o.fx * 0.35},${cy - o.fy * 0.55}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="16" stroke-linecap="round"/>`;
    for (let k = 0; k < 3; k++) s += `<ellipse cx="${cx}" cy="${cy + 8}" rx="${o.fx * (0.9 - k * 0.22)}" ry="${o.fy * (0.9 - k * 0.22)}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="5"/>`;
    // cobertura (granulado, confete, raspas)
    const sp = st.egg.sprinkle;
    if (sp !== 'nenhum') {
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const cols = sp === 'confete' ? ['#e8505b', '#f6c142', '#4fb0c6', '#8bc34a', '#ff8fb1', '#fff'] : sp === 'granulado' ? ['#3a180c', '#5c2c1a', '#7a4129'] : ['#f6e6c9', '#e9cf9f', '#fff4dc'];
      const nn = sp === 'raspas' ? 90 : 150;
      for (let k = 0; k < nn; k++) {
        const th = rnd() * 6.283, rd = Math.sqrt(rnd()) * 0.93; const x = cx + Math.cos(th) * o.fx * rd, y = cy + 8 + Math.sin(th) * o.fy * rd; const c = cols[Math.floor(rnd() * cols.length)];
        if (sp === 'confete') s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${5 + rnd() * 4}" fill="${c}"/>`;
        else if (sp === 'granulado') s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${14 + rnd() * 6}" height="5" rx="2.5" fill="${c}" transform="rotate(${(rnd() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
        else s += `<path d="M${x.toFixed(1)},${y.toFixed(1)}q${6 + rnd() * 10},${-4 - rnd() * 8} ${14 + rnd() * 10},${rnd() * 6}q${-6},${6} ${-14 - rnd() * 6},${-1}z" fill="${c}" opacity=".92" transform="rotate(${(rnd() * 360).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    }
    // marcadores dos encaixes (toppings)
    L.slots.forEach((q, i) => {
      s += `<g class="sl" data-i="${i}" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.rot.toFixed(1)})"><g class="sli">
        <rect class="hole" x="${-L.PW / 2}" y="${-L.PH / 2}" width="${L.PW}" height="${L.PH}" rx="${L.PH / 2}" fill="rgba(0,0,0,.18)" stroke="rgba(255,255,255,.55)" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>
        <rect class="ring" x="${-L.PW / 2 - 8}" y="${-L.PH / 2 - 8}" width="${L.PW + 16}" height="${L.PH + 16}" rx="${L.PH / 2 + 8}" fill="none" stroke="#ffa600" stroke-width="4" stroke-dasharray="10 9" opacity="0"/>
      </g></g>`;
    });
    return s + '</svg>';
  }

  /* ---------- papéis de embrulho ---------- */
  function paperDefs(id, p) {
    let bg = '#fff', body = '';
    if (p === 'kraft') { bg = '#c79f70'; body = '<path d="M5 12l16-3M40 40l12 4M70 8l14 2M95 60l-14 6M20 80l15-5M60 100l12-2M100 100l10 3M8 55l10 2" stroke="#a97f52" stroke-width="2" opacity=".55"/>'; }
    if (p === 'vinho') { bg = '#7a1430'; body = '<path d="M-10 70L70 -10M30 90L90 30M-10 110L110 -10" stroke="#d9a441" stroke-width="2.4"/><circle cx="14" cy="14" r="3" fill="#d9a441"/><circle cx="74" cy="74" r="3" fill="#d9a441"/>'; }
    if (p === 'bolinha') { bg = '#f3e1c6'; body = '<circle cx="15" cy="15" r="7" fill="#6b3420"/><circle cx="75" cy="15" r="4" fill="#c9923f"/><circle cx="45" cy="60" r="7" fill="#6b3420"/><circle cx="105" cy="60" r="4" fill="#c9923f"/>'; }
    if (p === 'coracao') { bg = '#f2b8c4'; const h = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 8C-12 -2 -10 -14 0 -8C10 -14 12 -2 0 8Z" fill="#b0173f"/>`; body = h(20, 24, 1.1) + h(80, 24, 0.7) + h(50, 78, 1.1) + h(110, 78, 0.7); }
    if (p === 'onda') { bg = '#3a180c'; body = '<path d="M-10 30Q15 0 40 30T90 30T140 30" fill="none" stroke="#c99a4b" stroke-width="7" stroke-linecap="round"/><path d="M-10 90Q15 60 40 90T90 90T140 90" fill="none" stroke="#7a3a22" stroke-width="7" stroke-linecap="round"/>'; }
    const sz = p === 'onda' ? 120 : p === 'bolinha' ? 120 : p === 'coracao' ? 120 : 110;
    return `<pattern id="${id}" width="${sz}" height="${p === 'bolinha' ? 90 : sz}" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><rect width="${sz}" height="${sz}" fill="${bg}"/>${body}</pattern>`;
  }
  const paperBase = (p) => ({ kraft: '#c79f70', vinho: '#7a1430', bolinha: '#f3e1c6', coracao: '#f2b8c4', onda: '#3a180c' }[p] || '#fff');

  /* ---------- laço ---------- */
  function bowSVG(c, k, thin) {
    const l1 = lt(c, 0.38), d1 = dk(c, 0.3), d2 = dk(c, 0.5);
    const id = 'bw' + (++uid);
    const loop = (sx, rot, sc) => `<g transform="scale(${sx * sc} ${sc}) rotate(${rot})"><path d="M0,0C-55,-100 -185,-120 -178,-34C-172,42 -78,48 0,0Z" fill="url(#${id}l)"/><path d="M-6,-6C-52,-80 -140,-92 -146,-40C-150,-4 -84,20 -12,-4Z" fill="rgba(255,255,255,.14)"/><path d="M-30,-8C-80,-40 -140,-50 -160,-36" fill="none" stroke="${d1}" stroke-width="2" opacity=".6"/><path d="M-20,6C-70,20 -120,20 -150,6" fill="none" stroke="${d2}" stroke-width="2" opacity=".5"/></g>`;
    const tail = (sx) => `<g transform="scale(${sx} 1)"><path d="M-4,10C-26,55 -82,104 -96,206L-66,184L-48,212C-34,140 -10,76 12,22Z" fill="url(#${id}t)"/><path d="M-30,60C-60,100 -80,150 -86,196" fill="none" stroke="${d1}" stroke-width="2" opacity=".55"/></g>`;
    return `<g class="bow" transform="scale(${k})"><defs>
      <linearGradient id="${id}l" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d1}"/><stop offset=".45" stop-color="${lt(c, 0.12)}"/><stop offset="1" stop-color="${l1}"/></linearGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(c, 0.2)}"/><stop offset="1" stop-color="${d1}"/></linearGradient>
      <radialGradient id="${id}k" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${l1}"/><stop offset="1" stop-color="${d2}"/></radialGradient></defs>
      <g class="bt">${tail(1)}${tail(-1)}</g>
      <g class="bl">${loop(1, 14, 0.88)}${loop(-1, 14, 0.88)}${loop(1, -4, 1)}${loop(-1, -4, 1)}</g>
      <g class="bk"><rect x="-32" y="-28" width="64" height="56" rx="24" fill="url(#${id}k)"/><path d="M-20,-14Q0,-24 20,-14" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"/></g></g>`;
  }
  function bandGrad(id, c, horiz) {
    const a = horiz ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"';
    return `<linearGradient id="${id}" ${a}><stop offset="0" stop-color="${dk(c, 0.28)}"/><stop offset=".25" stop-color="${c}"/><stop offset=".5" stop-color="${lt(c, 0.38)}"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="${dk(c, 0.32)}"/></linearGradient>`;
  }

  /* ---------- camadas de cima: tampa, papel, laço ---------- */
  function lidSVG(L, st) {
    const id = 'l' + (++uid);
    let c, lc;
    if (L.kind === 'egg') { const sh = SHELLS.find((x) => x.id === st.egg.shell); c = sh.c; lc = null; }
    else c = BOXES.find((b) => b.id === st.boxColor).c;
    const dark = lum(c) < 0.45;
    const logo = dark ? 'logo-gold.svg' : 'logo-brown.svg';
    let s = `<svg viewBox="0 0 ${L.VW} ${L.VH}" width="${L.VW}" height="${L.VH}" aria-hidden="true"><defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(c, 0.3)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk(c, 0.32)}"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.16)"/><stop offset=".4" stop-color="rgba(255,255,255,0)"/><stop offset=".62" stop-color="rgba(255,255,255,.05)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient>
      <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(0,0,0,.5)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
    </defs>`;
    if (L.kind === 'egg') {
      const g = L.egg;
      s += `<defs><filter id="${id}bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="20"/></filter></defs><ellipse cx="${L.cx + 18}" cy="${g.cy + g.b + 6}" rx="${g.a * 1.05}" ry="${g.a * 0.22}" fill="rgba(0,0,0,.6)" filter="url(#${id}bl)"/>`;
      s += `<path d="${L.shapeD(0)}" fill="url(#${id}a)"/><path d="${L.shapeD(0)}" fill="url(#${id}b)"/>`;
      s += `<ellipse cx="${L.cx - g.a * 0.42}" cy="${g.cy - g.b * 0.42}" rx="${g.a * 0.18}" ry="${g.b * 0.3}" fill="rgba(255,255,255,.22)" transform="rotate(26 ${L.cx - g.a * 0.42} ${g.cy - g.b * 0.42})"/>`;
      if (st.egg.shell === 'duo') s += `<path d="${L.shapeD(0)}" fill="${SHELLS[3].c2}" clip-path="url(#${id}h)" opacity=".95"/><clipPath id="${id}h"><rect x="${L.cx}" y="0" width="${L.VW}" height="${L.VH}"/></clipPath>`;
      s += `<path d="${L.shapeD(0)}" fill="url(#${id}b)"/>`;
      s += `<image href="assets/ui/${st.egg.shell === 'branco' ? 'logo-brown' : 'logo-gold'}.svg" x="${L.cx - 120}" y="${g.cy + g.b * 0.28}" width="240" height="40"/>`;
    } else {
      s += `<path d="${L.shapeD(0)}" fill="rgba(0,0,0,.0)"/>`;
      s += `<path d="${L.shapeD(-3)}" fill="url(#${id}a)"/>`;
      s += `<path d="${L.shapeD(-3)}" fill="url(#${id}b)"/>`;
      s += `<path d="${L.shapeD(-3)}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>`;
      s += `<path d="${L.shapeD(-30)}" fill="none" stroke="${dark ? 'rgba(224,176,90,.65)' : 'rgba(58,24,12,.45)'}" stroke-width="2.5"/>`;
      const rs = st.ribbon.style; let lw = L.logoW, lx = L.cx, ly = L.cy;
      if (rs === 'largo' || rs === 'fino') { lw = L.logoW * 0.55; lx = L.cx - L.bw * 0.25; ly = L.cy - L.bh * 0.27; }
      else if (rs === 'faixa') { lw = L.logoW * 0.8; ly = L.cy - L.bh * 0.24; }
      s += `<image href="assets/ui/${logo}" x="${lx - lw / 2}" y="${ly - lw / 12}" width="${lw}" height="${lw / 6}"/>`;
    }
    return s + '</svg>';
  }

  function paperSVG(L, st) {
    const p = st.paper; if (p === 'nenhum') return '';
    const id = 'p' + (++uid);
    const g = L.kind === 'egg' ? 6 : 12;
    return `<svg viewBox="0 0 ${L.VW} ${L.VH}" width="${L.VW}" height="${L.VH}" aria-hidden="true"><defs>${paperDefs(id + 'p', p)}
      <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.28)"/><stop offset=".3" stop-color="rgba(255,255,255,0)"/><stop offset=".55" stop-color="rgba(0,0,0,.16)"/><stop offset=".7" stop-color="rgba(255,255,255,.08)"/><stop offset="1" stop-color="rgba(0,0,0,.28)"/></linearGradient></defs>
      <path d="${L.shapeD(g)}" fill="url(#${id}p)"/>
      <path d="${L.shapeD(g)}" fill="url(#${id}f)"/>
      <path d="${L.shapeD(g - 3)}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>
      ${L.kind === 'egg' ? '' : `<path d="M${L.cx - L.bw * 0.5},${L.cy - L.bh * 0.12} L${L.cx + L.bw * 0.5},${L.cy - L.bh * 0.12}" stroke="rgba(0,0,0,.12)" stroke-width="4"/>`}
    </svg>`;
  }

  function ribbonSVG(L, st) {
    const r = st.ribbon; if (r.style === 'nenhum') return '';
    const id = 'r' + (++uid);
    const c = RIBBONS.find((x) => x.id === r.color).c;
    const g = (st.paper !== 'nenhum' ? 12 : -3) + (L.kind === 'egg' ? 0 : 0);
    const [bx, by] = L.bow; const W = L.VW, H = L.VH;
    const bw = r.style === 'largo' ? 78 : r.style === 'fino' ? 22 : 100;
    const bows = r.style === 'largo' ? 1.0 : r.style === 'fino' ? 0.72 : 0.86;
    let bands = '';
    const hband = `<rect class="bh" x="0" y="${by - bw / 2}" width="${W}" height="${bw}" fill="url(#${id}h)"/>`;
    const vband = `<rect class="bv" x="${bx - bw / 2}" y="0" width="${bw}" height="${H}" fill="url(#${id}v)"/>`;
    const sh = (x, y, w, h) => `<rect x="${x + 5}" y="${y + 6}" width="${w}" height="${h}" fill="rgba(0,0,0,.28)"/>`;
    if (r.style === 'faixa') bands = sh(0, by - bw / 2, W, bw) + hband;
    else bands = sh(bx - bw / 2, 0, bw, H) + vband + sh(0, by - bw / 2, W, bw) + hband;
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${bandGrad(id + 'h', c, true)}${bandGrad(id + 'v', c, false)}<clipPath id="${id}c"><path d="${L.shapeD(g)}"/></clipPath></defs>
      <g clip-path="url(#${id}c)">${bands}</g>
      <g class="bowg" transform="translate(${bx} ${by})"><ellipse cx="0" cy="62" rx="150" ry="26" fill="rgba(0,0,0,.22)"/>${bowSVG(c, bows)}</g></svg>`;
  }

  /* ---------- cartão de presente ---------- */
  const esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  function cardHTML(card) {
    const cs = CARDS.find((x) => x.id === card.style);
    const to = card.to.trim(), msg = card.msg.trim(), from = card.from.trim();
    const logo = lum(cs.bg) < 0.5 ? 'logo-gold' : 'logo-brown';
    return `<div class="gc" style="--bg:${cs.bg};--ink:${cs.ink};--ac:${cs.ac}"><i class="gc-hole"></i><div class="gc-in">
      <img class="gc-logo" src="assets/ui/${logo}.svg" alt="">
      <p class="gc-to">${to ? 'Para ' + esc(to) : 'Para quem você ama'}</p>
      <p class="gc-msg">${msg ? esc(msg).replace(/\n/g, '<br>') : 'Sua mensagem aparece aqui, do jeito que você escrever.'}</p>
      <p class="gc-from">${from ? 'Com carinho, ' + esc(from) : ''}</p></div></div>`;
  }

  /* ---------- miniatura de papel (UI) ---------- */
  function paperThumb(p) {
    if (p === 'nenhum') return '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f6ead7"/><path d="M8 8L52 52M52 8L8 52" stroke="#b9a38a" stroke-width="3"/></svg>';
    const id = 'pt' + p;
    return `<svg viewBox="0 0 60 60"><defs>${paperDefs(id, p)}</defs><rect width="60" height="60" fill="url(#${id})"/></svg>`;
  }

  window.CSART = { layout, baseSVG, lidSVG, paperSVG, ribbonSVG, cardHTML, paperThumb, BOXES, RIBBONS, RSTYLES, PAPERS, CARDS, SHELLS, FILLS, SPRINK, mix, lt, dk, lum, paperBase, PW, PH };
})();
