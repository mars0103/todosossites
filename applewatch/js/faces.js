// Mostradores desenhados em canvas 2D (originais, inspirados no estilo dos mostradores do Apple Watch).
// Ponteiros e dados sao vivos: hora real, segundos continuos.
const FONT = 'Inter, system-ui, sans-serif';
const TAU = Math.PI * 2;

function clock(now) {
  const d = new Date(now);
  const ms = d.getMilliseconds(), s = d.getSeconds() + ms / 1000;
  const m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  return { d, h, m, s };
}
const pad = n => String(n).padStart(2, '0');
const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- complicacoes ----------
function disc(ctx, cx, cy, r, fill = '#1b1b1f') {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}
function txt(ctx, s, x, y, size, color, weight = 600, align = 'center', base = 'middle') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function ring(ctx, cx, cy, r, w, frac, color, track) {
  ctx.lineCap = 'round'; ctx.lineWidth = w;
  ctx.strokeStyle = track; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
}
function heart(ctx, cx, cy, s, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.6, cy - s * 0.1, cx - s * 0.9, cy - s * 1.2, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.2, cx + s * 1.6, cy - s * 0.1, cx, cy + s * 0.9);
  ctx.fill();
}
function comp(ctx, id, cx, cy, r, accent, t) {
  disc(ctx, cx, cy, r);
  if (id === 'act') {
    const f = [0.78, 0.62, 0.9], c = ['#fa114f', '#9ef01a', '#1ee3cf'], tr = ['#3a0c18', '#243808', '#08332f'];
    for (let i = 0; i < 3; i++) ring(ctx, cx, cy, r * (0.74 - i * 0.22), r * 0.16, f[i], c[i], tr[i]);
  } else if (id === 'wx') {
    ctx.strokeStyle = '#ffd60a'; ctx.fillStyle = '#ffd60a'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
    const sy = cy - r * 0.26, sr = r * 0.2;
    ctx.beginPath(); ctx.arc(cx, sy, sr, 0, TAU); ctx.fill();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * sr * 1.45, sy + Math.sin(a) * sr * 1.45); ctx.lineTo(cx + Math.cos(a) * sr * 1.95, sy + Math.sin(a) * sr * 1.95); ctx.stroke(); }
    txt(ctx, '24°', cx, cy + r * 0.38, r * 0.5, '#fff', 600);
  } else if (id === 'hr') {
    const k = 1 + 0.07 * Math.max(0, Math.sin(t / 1000 * TAU * 1.2));
    heart(ctx, cx, cy - r * 0.3, r * 0.28 * k, '#ff375f');
    txt(ctx, '72', cx, cy + r * 0.33, r * 0.5, '#fff', 600);
    txt(ctx, 'BPM', cx, cy + r * 0.68, r * 0.2, '#ff375f', 600);
  } else if (id === 'bat') {
    ring(ctx, cx, cy, r * 0.7, r * 0.17, 0.82, '#32d466', '#12351d');
    ctx.fillStyle = '#32d466'; ctx.beginPath();
    ctx.moveTo(cx + r * 0.08, cy - r * 0.34); ctx.lineTo(cx - r * 0.2, cy + r * 0.06); ctx.lineTo(cx - r * 0.02, cy + r * 0.06);
    ctx.lineTo(cx - r * 0.08, cy + r * 0.34); ctx.lineTo(cx + r * 0.2, cy - r * 0.06); ctx.lineTo(cx + r * 0.02, cy - r * 0.06); ctx.closePath(); ctx.fill();
  } else if (id === 'cmp') {
    ctx.strokeStyle = '#4a4a50'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(cx, cy, r * 0.76, 0, TAU); ctx.stroke();
    const a = Math.sin(t / 2600) * 0.5 - 0.35;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = '#ff453a'; ctx.beginPath(); ctx.moveTo(0, -r * 0.62); ctx.lineTo(r * 0.14, 0); ctx.lineTo(-r * 0.14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5e5ea'; ctx.beginPath(); ctx.moveTo(0, r * 0.62); ctx.lineTo(r * 0.14, 0); ctx.lineTo(-r * 0.14, 0); ctx.closePath(); ctx.fill();
    ctx.restore(); txt(ctx, 'N', cx, cy - r * 0.9 + r * 0.02, r * 0.2, '#fff', 700);
  }
}
function comps(ctx, list, slots, accent, t) {
  for (let i = 0; i < slots.length && i < list.length; i++) comp(ctx, list[i], slots[i][0], slots[i][1], slots[i][2], accent, t);
}

// ---------- ponteiros ----------
function hand(ctx, cx, cy, ang, len, back, w, color, lume) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w;
  
  ctx.beginPath(); ctx.moveTo(0, back); ctx.lineTo(0, -len); ctx.stroke();
  if (lume) { ctx.strokeStyle = lume; ctx.lineWidth = w * 0.42; ctx.beginPath(); ctx.moveTo(0, -len * 0.16); ctx.lineTo(0, -len * 0.9); ctx.stroke(); }
  ctx.restore();
}
function hands(ctx, cx, cy, R, c, accent, o = {}) {
  const hw = R * (o.hw || 0.075);
  hand(ctx, cx, cy, c.h / 12 * TAU, R * 0.5, 0, hw * 1.1, '#f5f5f7', o.lume);
  hand(ctx, cx, cy, c.m / 60 * TAU, R * 0.82, 0, hw * 0.78, '#f5f5f7', o.lume);
  hand(ctx, cx, cy, c.s / 60 * TAU, R * 0.9, R * 0.2, hw * 0.2, accent);
  disc(ctx, cx, cy, hw * 0.78, accent); disc(ctx, cx, cy, hw * 0.3, '#000');
}

// ---------- mostradores ----------
const faces = {
  metro(ctx, W, H, st, c) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.5;
    // minutos
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, big = i % 5 === 0;
      ctx.strokeStyle = big ? 'rgba(255,255,255,.0)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = R * 0.012;
      ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * R * 0.96, cy - Math.cos(a) * R * 0.96); ctx.lineTo(cx + Math.sin(a) * R * 0.915, cy - Math.cos(a) * R * 0.915); ctx.stroke();
    }
    // numerais
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * TAU, rad = R * 0.76;
      ctx.save(); ctx.translate(cx + Math.sin(a) * rad * 1.02, cy - Math.cos(a) * rad * 1.02 * (H / W > 1.05 ? 1.1 : 1));
      ctx.scale(0.9, 1.08);
      txt(ctx, String(i), 0, 0, R * 0.27, i % 3 === 0 ? st.accent : '#f5f5f7', 700);
      ctx.restore();
    }
    comps(ctx, st.comps, [[cx, cy - R * 0.3, R * 0.17], [cx, cy + R * 0.3, R * 0.17]], st.accent, st.t);
    hands(ctx, cx, cy, R * 0.86, c, st.accent, { hw: 0.065 });
  },
  explorer(ctx, W, H, st, c) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.5;
    const A = st.accent;
    // anel externo
    ctx.fillStyle = '#0d0d10'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, TAU); ctx.fill();
    for (let i = 0; i < 120; i++) {
      const a = i / 120 * TAU, big = i % 10 === 0, mid = i % 2 === 0;
      ctx.strokeStyle = big ? A : (mid ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.4)'); ctx.lineWidth = big ? R * 0.026 : R * 0.012;
      const r0 = R * (big ? 0.78 : mid ? 0.84 : 0.87);
      ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * R * 0.94, cy - Math.cos(a) * R * 0.94); ctx.lineTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); ctx.stroke();
    }
    for (const [n, a] of [['12', 0], ['3', 90], ['6', 180], ['9', 270]]) {
      const r = a * Math.PI / 180;
      txt(ctx, n, cx + Math.sin(r) * R * 0.66, cy - Math.cos(r) * R * 0.66, R * 0.24, '#f5f5f7', 700);
    }
    ctx.fillStyle = A; ctx.beginPath(); ctx.moveTo(cx, cy - R * 0.99); ctx.lineTo(cx - R * 0.045, cy - R * 0.9); ctx.lineTo(cx + R * 0.045, cy - R * 0.9); ctx.closePath(); ctx.fill();
    // paineis
    const slots = [[cx, cy - R * 0.33, R * 0.17], [cx - R * 0.37, cy + R * 0.12, R * 0.17], [cx + R * 0.37, cy + R * 0.12, R * 0.17]];
    for (let i = 0; i < 3; i++) {
      const s = slots[i]; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = R * 0.012; ctx.beginPath(); ctx.arc(s[0], s[1], s[2] * 1.12, 0, TAU); ctx.stroke();
    }
    comps(ctx, st.comps, slots, A, st.t);
    txt(ctx, `${DIAS[c.d.getDay()]} ${c.d.getDate()}`, cx, cy + R * 0.52, R * 0.12, A, 600);
    hands(ctx, cx, cy, R * 0.88, c, A, { hw: 0.07, lume: 'rgba(235,255,210,.95)' });
  },
  modular(ctx, W, H, st, c) {
    const A = st.accent, pxm = W * 0.075;
    txt(ctx, `${DIAS[c.d.getDay()]} ${c.d.getDate()}`, pxm * 1.0, H * 0.095, W * 0.075, A, 600, 'left');
    txt(ctx, '84%', W - pxm, H * 0.095, W * 0.075, '#8e8e93', 600, 'right');
    // hora grande
    const t = `${c.d.getHours() % 12 || 12}:${pad(c.d.getMinutes())}`;
    ctx.save(); ctx.translate(W * 0.5, H * 0.38); ctx.scale(1, 1);
    txt(ctx, t, 0, 0, W * 0.34, '#f5f5f7', 600);
    ctx.restore();
    // segundos
    const bw = W * 0.84, bx = W * 0.08, by = H * 0.56;
    ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, bx, by, bw, W * 0.012, 3); ctx.fill();
    ctx.fillStyle = A; rr(ctx, bx, by, Math.max(4, bw * c.s / 60), W * 0.012, 3); ctx.fill();
    const rr0 = W * 0.115;
    comps(ctx, st.comps, [[W * 0.22, H * 0.76, rr0], [W * 0.5, H * 0.76, rr0], [W * 0.78, H * 0.76, rr0]], A, st.t);
  },
  activity(ctx, W, H, st, c) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.5, A = st.accent;
    const f = [0.74, 0.58, 0.88], col = ['#fa114f', '#9ef01a', '#1ee3cf'], tr = ['#3a0c18', '#243808', '#08332f'];
    for (let i = 0; i < 3; i++) ring(ctx, cx, cy, R * (0.9 - i * 0.075), R * 0.055, f[i], col[i], tr[i]);
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, big = i % 5 === 0;
      ctx.strokeStyle = big ? '#f5f5f7' : 'rgba(255,255,255,.35)'; ctx.lineWidth = big ? R * 0.025 : R * 0.01;
      const r1 = R * (big ? 0.58 : 0.64);
      ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * R * 0.69, cy - Math.cos(a) * R * 0.69); ctx.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); ctx.stroke();
    }
    for (const [n, a] of [['12', 0], ['3', 90], ['6', 180], ['9', 270]]) {
      const r = a * Math.PI / 180;
      txt(ctx, n, cx + Math.sin(r) * R * 0.46, cy - Math.cos(r) * R * 0.46, R * 0.15, '#f5f5f7', 600);
    }
    comps(ctx, st.comps, [[cx, cy - R * 0.22, R * 0.14], [cx, cy + R * 0.22, R * 0.14]], A, st.t);
    hands(ctx, cx, cy, R * 0.68, c, A, { hw: 0.075 });
  },
  numerals(ctx, W, H, st, c) {
    const A = st.accent;
    const hh = c.d.getHours() % 12 || 12, mm = pad(c.d.getMinutes());
    ctx.save(); ctx.translate(W * 0.5, H * 0.3); ctx.scale(0.82, 1.0);
    txt(ctx, String(hh), 0, 0, H * 0.37, '#f5f5f7', 700);
    ctx.restore();
    ctx.save(); ctx.translate(W * 0.5, H * 0.62); ctx.scale(0.82, 1.0);
    const g = ctx.createLinearGradient(0, -H * 0.2, 0, H * 0.2); g.addColorStop(0, A); g.addColorStop(1, A);
    txt(ctx, mm, 0, 0, H * 0.37, g, 700);
    ctx.restore();
    txt(ctx, `${DIAS[c.d.getDay()]} ${c.d.getDate()}`, W * 0.5, H * 0.07, W * 0.06, '#8e8e93', 600);
    const r0 = W * 0.095;
    comps(ctx, st.comps, [[W * 0.2, H * 0.89, r0], [W * 0.8, H * 0.89, r0]], A, st.t);
    // segundos como ponto
    const sa = c.s / 60 * TAU; ctx.fillStyle = A;
    ctx.beginPath(); ctx.arc(W / 2 + Math.sin(sa) * W * 0.47, H / 2 - Math.cos(sa) * H * 0.47, W * 0.014, 0, TAU); ctx.fill();
  }
};

export function drawFace(ctx, W, H, st) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const c = clock(st.now);
  faces[st.face](ctx, W, H, st, c);
}

// miniatura estatica (hora fixa 10:09:30)
export function thumbFace(face, accent, compsList, size = 168, aspect = 0.86) {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size / aspect);
  const ctx = cv.getContext('2d');
  const d = new Date(2026, 0, 2, 10, 9, 30, 0);
  drawFace(ctx, cv.width, cv.height, { face, accent, comps: compsList, now: d.getTime(), t: 4000 });
  return cv;
}
