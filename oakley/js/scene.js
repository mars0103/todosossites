// Composição 2D: cenário, rosto, óculos, sombra, hastes e alças de ajuste.
export const ELLIPSE_PATH = 'M60 3C27 3 3 14 3 30s24 27 57 27 57-11 57-27S93 3 60 3zm4 10c21 0 38 6.3 38 14.5S85 42 64 42 26 36 26 28 43 13 64 13z';
const DEG = Math.PI / 180;

export function layout(face, W, H) {
  if (face.user) {
    const k = Math.min(W * .82 / face.w, H * .84 / face.h);
    return { k, ox: (W - face.w * k) / 2, oy: (H - face.h * k) / 2 - H * .02 };
  }
  // foto como cartão ancorado embaixo; o topo fica livre para o nome gigante atrás do rosto
  const top = photoTop(W, H);
  const k = Math.min((H - top) / face.h, W * .96 / face.w);
  return { k, ox: (W - face.w * k) / 2, oy: H - face.h * k };
}
export const photoTop = (W, H) => H * (W / H > .9 ? .2 : .15);

// matriz do rosto (espaço da imagem) -> tela
export function frameMatrix(face, W, H, view) {
  const L = layout(face, W, H), cx = W / 2, cy = H / 2, z = view.z;
  return { s: L.k * z, tx: cx + view.px + (L.ox - cx) * z, ty: cy + view.py + (L.oy - cy) * z };
}

// matriz dos óculos no espaço do rosto + utilitários de tela
export function glassesMatrix(sc, W, H, view) {
  const { face, sprite, model, fit } = sc;
  const fm = frameMatrix(face, W, H, view);
  const e = face.eyes, ex = e[1][0] - e[0][0], ey = e[1][1] - e[0][1];
  const ipd = Math.hypot(ex, ey), roll0 = Math.atan2(ey, ex);
  const mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2;
  const s0 = ipd * model.wf / model.w * fit.m;
  const yaw = fit.yaw * DEG, tilt = fit.t * DEG;
  const sx = s0 * Math.cos(yaw), sy = s0 * Math.cos(tilt), sk = Math.sin(yaw) * .22;
  const roll = roll0 + fit.r * DEG, cr = Math.cos(roll), sr = Math.sin(roll);
  // deslocamento perpendicular à linha dos olhos (altura) em unidades de IPD
  const ox = -sr * ((fit.h + .025) * ipd) , oy = cr * ((fit.h + .025) * ipd);
  const cx = mx + fit.dx + ox, cy = my + fit.dy + oy;
  const a = cr * sx - sr * sk * sx, b = sr * sx + cr * sk * sx, c = -sr * sy, d = cr * sy;
  const w = model.w, h = model.h, ax = model.ax * w, ay = model.ay * h;
  const sp = { a, b, c, d, e: cx, f: cy };
  const toFace = (u, v) => ({ x: a * u + c * v + cx, y: b * u + d * v + cy });
  const toScreen = (u, v) => { const p = toFace(u, v); return { x: fm.tx + p.x * fm.s, y: fm.ty + p.y * fm.s }; };
  const det = a * d - b * c;
  const toLocal = (X, Y) => {
    const fx = (X - fm.tx) / fm.s - cx, fy = (Y - fm.ty) / fm.s - cy;
    return { x: (d * fx - c * fy) / det, y: (-b * fx + a * fy) / det };
  };
  return { m: sp, fm, ipd, toFace, toScreen, toLocal, s0: fm.s * s0, hw: Math.max(ax, w - ax), hh: Math.max(ay, h - ay), x0: -ax, x1: w - ax, y0: -ay, y1: h - ay, w, h, ax, ay };
}

export function drawScene(ctx, W, H, DPR, bg, sc, view, o = {}) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bg, 0, 0, W, H);
  const { face, sprite } = sc;
  const fm = frameMatrix(face, W, H, view);
  ctx.setTransform(DPR * fm.s, 0, 0, DPR * fm.s, DPR * fm.tx, DPR * fm.ty);
  if (face.user) {
    // moldura do cartão da foto enviada
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40; ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, face.w, face.h); ctx.restore();
  }
  if (face.user || !ctx.roundRect) ctx.drawImage(face.img, 0, 0);
  else { ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, face.w, face.h, [26 / fm.s, 26 / fm.s, 0, 0]); ctx.clip(); ctx.drawImage(face.img, 0, 0); ctx.restore(); }
  if (!sprite) return;
  ctx.save();
  if (o.cmpX != null) { ctx.beginPath(); const x = (o.cmpX - fm.tx) / fm.s; ctx.rect(x, -4000, 12000, 12000); ctx.clip(); }
  drawGlasses(ctx, sc, W, H, view);
  ctx.restore();
  if (o.gizmo) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); drawGizmo(ctx, sc, W, H, view, o); }
}

function drawGlasses(ctx, sc, W, H, view) {
  const { face, sprite, model } = sc;
  const gm = glassesMatrix(sc, W, H, view);
  const { a, b, c, d, e, f } = gm.m;
  const w = gm.w, h = gm.h;
  // hastes (atrás da armação)
  const hy = (model.hy * h) - gm.ay;
  const hl = gm.toFace(gm.x0 + w * .012, hy), hr = gm.toFace(gm.x1 - w * .012, hy);
  const head = face.head || [face.w * .18, face.w * .82];
  const ipd = gm.ipd;
  const armW = Math.max(2, h * (model.armW || .062) * Math.hypot(a, b));
  const col = sprite.arm;
  const drawArm = (p, ex, sgn) => {
    const q = { x: ex + sgn * ipd * .03, y: p.y + ipd * .1 };
    const g = ctx.createLinearGradient(p.x, p.y, q.x, q.y);
    g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},1)`);
    g.addColorStop(.55, `rgba(${col[0] * .8 | 0},${col[1] * .8 | 0},${col[2] * .8 | 0},.92)`);
    g.addColorStop(1, `rgba(${col[0] * .5 | 0},${col[1] * .5 | 0},${col[2] * .5 | 0},0)`);
    ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = armW;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  };
  ctx.save();
  drawArm(hl, head[0], 1); drawArm(hr, head[1], -1);
  ctx.restore();
  // sombra suave sobre a pele
  ctx.save(); ctx.transform(a, b, c, d, e, f);
  if (sprite.shadow) {
    ctx.globalAlpha = .5; ctx.drawImage(sprite.shadow, gm.x0, gm.y0 + h * .05, w, h);
    ctx.globalAlpha = .28; ctx.drawImage(sprite.shadow, gm.x0 + w * .004, gm.y0 + h * .02, w, h);
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(sprite.canvas, gm.x0, gm.y0, w, h);
  ctx.restore();
}

function drawGizmo(ctx, sc, W, H, view, o) {
  const gm = glassesMatrix(sc, W, H, view);
  const p = [gm.toScreen(gm.x0, gm.y0), gm.toScreen(gm.x1, gm.y0), gm.toScreen(gm.x1, gm.y1), gm.toScreen(gm.x0, gm.y1)];
  const top = gm.toScreen((gm.x0 + gm.x1) / 2, gm.y0);
  const up = { x: p[0].x - p[3].x, y: p[0].y - p[3].y }, ul = Math.hypot(up.x, up.y) || 1;
  const rot = { x: top.x + up.x / ul * 52, y: top.y + up.y / ul * 52 };
  const hov = o.hover;
  ctx.save();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,229,0,.7)'; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y); ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(rot.x, rot.y); ctx.stroke();
  ctx.fillStyle = '#ffe500';
  ctx.beginPath(); ctx.arc(rot.x, rot.y, hov === 'r' ? 10 : 7.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#09090a'; ctx.beginPath(); ctx.arc(rot.x, rot.y, 2.6, 0, 6.2832); ctx.fill();
  const q = p[2], sz = hov === 's' ? 13 : 10; ctx.fillStyle = '#ffe500'; ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
  ctx.restore();
}
