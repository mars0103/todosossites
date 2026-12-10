// Copo fiel: plástico translúcido fosco com sereia grande impressa, tampa-domo, canudo verde largo;
// copo quente de papel branco com manga verde, sereia e tampa preta.
import { Cup } from './cup.js';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const GREEN = '#00A862';

export class Cup2 extends Cup {
  constructor(canvas, opts = {}) {
    super(canvas, { vh: 720, top: 170, ...opts });
    this.frost = this._frost();
    const r = rng(77); this.cond = [];
    for (let i = 0; i < 70; i++) this.cond.push({ u: r() * 2 - 1, v: .06 + r() * .9, r: 1.2 + Math.pow(r(), 2) * 4.2, a: .5 + r() * .5 });
  }
  _frost() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = rng(5);
    for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,255,255,${.1 + r() * .35})`; x.beginPath(); x.arc(r() * 128, r() * 128, .4 + r() * 1, 0, TAU); x.fill(); }
    return this.ctx.createPattern(c, 'repeat');
  }
  geom() {
    const s = this.sz, hot = this.spec ? this.spec.hot : false; const g = {};
    g.cx = 300; g.botY = 830; g.hot = hot;
    if (hot) { g.topHW = lerp(118, 132, s); g.botHW = lerp(86, 96, s); g.height = lerp(400, 470, s); }
    else { g.topHW = lerp(136, 158, s); g.botHW = lerp(100, 114, s); g.height = lerp(380, 450, s); }
    g.rimY = g.botY - g.height; g.ry = g.topHW * 0.17;
    g.hw = y => lerp(g.topHW, g.botHW, clamp((y - g.rimY) / g.height));
    g.wall = hot ? 15 : 8;
    g.fillBot = hot ? g.rimY + g.height * 0.52 : g.botY - 16;
    g.fillTop = g.rimY + (hot ? 30 : 36);
    g.Hi = g.fillBot - g.fillTop;
    return g;
  }
  _lobeH(i) { return 50 - i * 2; }

  // ---------- tinta ----------
  _inkLine(c, ln, cx, y, size, maxW, o = {}) {
    if (!ln) return 0; const txt = ln.chars.map(z => z.c).join('');
    let fs = size; c.save(); c.font = `${fs}px "Caveat Brush", cursive`;
    const probe = txt || o.ph || ''; let w = c.measureText(probe).width;
    if (w > maxW) { fs = size * maxW / w; c.font = `${fs}px "Caveat Brush", cursive`; w = maxW; }
    c.translate(cx - w / 2, y); c.rotate(o.rot ?? -0.03);
    c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    if (!txt && o.ph) { c.globalAlpha = .85; c.fillStyle = '#1a1a1a'; c.fillText(o.ph, 0, 0); c.restore(); return fs; }
    let x = 0; const now = this.t; let pen = null;
    for (const ch of ln.chars) {
      const adv = c.measureText(ch.c).width; const p = clamp((now - ch.t0) / (o.dur || .2));
      if (p > 0) {
        c.save(); c.translate(x, ch.dy * (fs / 40)); c.rotate(ch.r);
        c.beginPath(); c.rect(-3, -fs * 1.1, (adv + 6) * easeOut(p), fs * 1.5); c.clip();
        if (o.halo) { c.lineWidth = fs * .22; c.strokeStyle = 'rgba(255,255,255,.55)'; c.strokeText(ch.c, 0, 0); }
        c.fillStyle = '#0d0d0d'; c.fillText(ch.c, 0, 0); c.lineWidth = Math.max(1, fs * .03); c.strokeStyle = '#0d0d0d'; c.strokeText(ch.c, 0, 0); c.restore();
        if (p < 1) pen = [x + adv * easeOut(p), ch.dy - fs * .15];
      }
      x += adv;
    }
    if (o.squig && txt) {
      const t0 = Math.max(...ln.chars.map(z => z.t0)) + .25; const pr = clamp((now - t0) / .45);
      if (pr > 0) {
        c.lineWidth = Math.max(2, fs * .07); c.lineCap = 'round'; c.strokeStyle = '#111'; c.beginPath();
        for (let k = 0; k <= 28; k++) { const u = k / 28; if (u > easeOut(pr)) break; const xx = u * w, yy = fs * .28 + Math.sin(u * 13) * fs * .06 - u * 3; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
        c.stroke();
      }
    }
    if (pen) this._pen(c, pen[0], pen[1]);
    c.restore(); return fs;
  }

  // ---------- gelado ----------
  _drawCold(c, g, sp = this.spec) {
    const cx = g.cx;
    // parede traseira fosca
    this._cupPath(c, g, 2);
    const bgr = c.createLinearGradient(cx - g.topHW, 0, cx + g.topHW, 0);
    bgr.addColorStop(0, 'rgba(255,255,255,.36)'); bgr.addColorStop(.5, 'rgba(255,255,255,.16)'); bgr.addColorStop(1, 'rgba(255,255,255,.32)');
    c.fillStyle = bgr; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW, g.ry, 0, Math.PI, TAU); c.stroke();
    this._liquid(c, g, sp);
    // neblina do plástico fosco por cima do líquido
    c.save(); this._cupPath(c, g, 3); c.clip();
    const hz = c.createLinearGradient(0, g.rimY, 0, g.botY); hz.addColorStop(0, 'rgba(255,255,255,.20)'); hz.addColorStop(.5, 'rgba(255,255,255,.12)'); hz.addColorStop(1, 'rgba(255,255,255,.2)');
    c.fillStyle = hz; c.fillRect(0, g.rimY, 600, g.height + 4);
    c.globalAlpha = .55; c.fillStyle = this.frost; c.fillRect(0, g.rimY, 600, g.height + 4);
    c.restore();
    this._creamLayer(c, g); this._drizzleLayer(c, g); this._topsLayer(c, g);
    this._strawPart(c, g, sp, true);
    this._plasticFront(c, g);
    // sereia grande impressa
    const midY = g.rimY + g.height * .57; const S = g.hw(midY) * 2 * .56;
    this._sirenBig(c, cx, midY, S);
    // nome escrito à mão no plástico, acima da sereia
    const nameY = midY - S * .5 - 14;
    this._inkLine(c, this.ink.lines[0], cx, nameY, 40, g.hw(nameY) * 1.5, { halo: true, squig: true, ph: 'Seu nome', rot: -.05 });
    const nl = this.ink.lines[1]; if (nl) this._inkLine(c, nl, cx, midY + S * .5 + 28, 19, g.hw(midY + S * .5) * 1.6, { halo: true, rot: .02, dur: .12 });
    // condensação
    for (const d of this.cond) {
      const y = g.rimY + d.v * g.height; const x = cx + d.u * (g.hw(y) - 10);
      const rg = c.createRadialGradient(x - d.r * .3, y - d.r * .3, .2, x, y, d.r);
      rg.addColorStop(0, `rgba(255,255,255,${.75 * d.a})`); rg.addColorStop(.7, `rgba(255,255,255,${.12 * d.a})`); rg.addColorStop(1, `rgba(20,60,40,${.18 * d.a})`);
      c.fillStyle = rg; c.beginPath(); c.arc(x, y, d.r, 0, TAU); c.fill();
    }
    this._lid(c, g, sp);
  }
  _sirenBig(c, x, y, s) {
    if (!this.siren.complete || !this.siren.naturalWidth) return;
    c.save(); c.shadowColor = 'rgba(0,40,25,.25)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    c.drawImage(this.siren, x - s / 2, y - s / 2, s, s * (516 / 512)); c.restore();
  }
  _plasticFront(c, g) {
    const cx = g.cx; c.save();
    this._cupPath(c, g, 0); c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineWidth = 2.5; c.stroke();
    this._cupPath(c, g, 7); c.strokeStyle = 'rgba(0,50,30,.10)'; c.lineWidth = 1.2; c.stroke();
    const hwT = g.hw(g.rimY), hwB = g.hw(g.botY);
    // reflexos suaves de plástico
    c.beginPath(); c.moveTo(cx - hwT + 12, g.rimY + 14); c.lineTo(cx - hwT + 36, g.rimY + 14); c.lineTo(cx - hwB + 30, g.botY - 30); c.lineTo(cx - hwB + 12, g.botY - 30); c.closePath();
    const rg = c.createLinearGradient(0, g.rimY, 0, g.botY); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(.55, 'rgba(255,255,255,.2)'); rg.addColorStop(1, 'rgba(255,255,255,.06)');
    c.fillStyle = rg; c.fill();
    c.beginPath(); c.moveTo(cx + hwT - 24, g.rimY + 26); c.lineTo(cx + hwT - 14, g.rimY + 26); c.lineTo(cx + hwB - 10, g.botY - 60); c.lineTo(cx + hwB - 20, g.botY - 60); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
    // aro com lábio grosso
    c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 5; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW, g.ry, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = 'rgba(0,70,45,.14)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, g.rimY + 5, g.topHW - 6, g.ry - 1, 0, 0, Math.PI); c.stroke();
    // base
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - hwB + 8, g.botY - 12); c.quadraticCurveTo(cx, g.botY - 2, cx + hwB - 8, g.botY - 12); c.stroke();
    c.restore();
  }

  // ---------- quente ----------
  _drawHot(c, g, sp = this.spec) {
    const cx = g.cx, H = g.height;
    // corpo de papel branco
    this._cupPath(c, g, 0, g.rimY, g.botY, 14);
    const pg = c.createLinearGradient(cx - g.topHW, 0, cx + g.topHW, 0);
    pg.addColorStop(0, '#E4DFD4'); pg.addColorStop(.2, '#FFFFFF'); pg.addColorStop(.72, '#F7F4EE'); pg.addColorStop(1, '#D3CDBF');
    c.fillStyle = pg; c.fill();
    // janela de corte
    const wTop = g.rimY + 14, wBot = g.fillBot + 2;
    c.save(); this._cupPath(c, g, 15, wTop, wBot, 14); c.fillStyle = '#ECE6D9'; c.fill(); c.restore();
    c.save(); this._cupPath(c, g, 15, wTop, wBot, 14); c.clip(); this._liquid(c, { ...g, wall: 14 }, sp); c.restore();
    this._cupPath(c, g, 15, wTop, wBot, 14); c.lineWidth = 2.5; c.strokeStyle = 'rgba(0,112,74,.55)'; c.stroke();
    this._cupPath(c, g, 11, wTop - 3, wBot + 3, 16); c.lineWidth = 1; c.setLineDash([5, 6]); c.strokeStyle = 'rgba(0,112,74,.35)'; c.stroke(); c.setLineDash([]);
    // chantilly por cima
    this._creamLayer(c, g); this._drizzleLayer(c, g); this._topsLayer(c, g);
    // nome na faixa branca
    const ny = g.rimY + H * .545, nh = H * .13;
    const nameBase = ny + nh * .68;
    this._inkLine(c, this.ink.lines[0], cx, nameBase, 36, g.hw(ny) * 1.55, { squig: true, ph: 'Seu nome', rot: -.03 });
    const nl = this.ink.lines[1]; if (nl) this._inkLine(c, nl, cx, nameBase + 20, 15, g.hw(ny) * 1.6, { rot: .01, dur: .1 });
    // manga verde com sereia
    const y1 = g.rimY + H * .70, y2 = g.rimY + H * .955;
    c.save(); this._cupPath(c, g, -3, y1, y2, 4); const sg = c.createLinearGradient(cx - g.topHW, 0, cx + g.topHW, 0);
    sg.addColorStop(0, '#007C47'); sg.addColorStop(.25, GREEN); sg.addColorStop(.7, '#00B56A'); sg.addColorStop(1, '#00763F'); c.fillStyle = sg; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - g.hw(y1) - 3, y1 + 6); c.lineTo(cx + g.hw(y1) + 3, y1 + 6); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - g.hw(y1) - 3, y1); c.lineTo(cx + g.hw(y1) + 3, y1); c.stroke();
    c.restore();
    const sy = (y1 + y2) / 2, S = (y2 - y1) * .82;
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, sy, S * .54, 0, TAU); c.fill(); c.restore();
    this._sirenBig(c, cx, sy, S * .98);
    // aro enrolado + contorno
    c.lineWidth = 6; c.strokeStyle = '#FFFFFF'; c.beginPath(); c.ellipse(cx, g.rimY, g.topHW + 3, g.ry + 1, 0, 0, Math.PI); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(80,70,50,.25)'; c.beginPath(); c.ellipse(cx, g.rimY + 3, g.topHW + 3, g.ry + 1, 0, 0, Math.PI); c.stroke();
    this._cupPath(c, g, 0, g.rimY, g.botY, 14); c.lineWidth = 1.4; c.strokeStyle = 'rgba(30,57,50,.25)'; c.stroke();
    for (const s of this.steam) { const a = Math.sin(clamp(s.t / s.life) * Math.PI) * .26; const rg = c.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r); rg.addColorStop(0, `rgba(255,255,255,${a})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); }
    this._lid(c, g, sp);
  }

  // ---------- tampa e canudo ----------
  _lidH(g, sp) { const topY = Math.min(g.rimY, this._top(g.cx)); return sp.cream > 0 ? clamp(g.rimY - topY + 24, 52, 230) : 46; }
  _strawGeom(g, sp) { const dh = this._lidH(g, sp); const y = g.rimY - 2; const a = 0.06; const px = g.cx + 24, py = y - dh * .92; return { a, px, py, y, len: g.botY - 36 - py, dh }; }
  _strawPart(c, g, sp, inside) {
    if (!sp.straw) return; const st = this._strawGeom(g, sp);
    const f = this.lidFall === undefined ? 1 : this.lidFall; const drop = f * 420;
    c.save(); c.translate(0, -drop);
    if (inside) { c.beginPath(); c.rect(0, st.y - 4, 600, 900); c.clip(); this._cupPath(c, g, g.wall + 1, g.rimY, g.botY - 12, 12); c.clip(); }
    else { c.beginPath(); c.rect(0, -500, 600, st.y - 4 + 500); c.clip(); }
    c.translate(st.px, st.py); c.rotate(-st.a);
    const sg = c.createLinearGradient(-12, 0, 12, 0); sg.addColorStop(0, '#007A45'); sg.addColorStop(.4, '#25C98A'); sg.addColorStop(1, '#007A45');
    c.globalAlpha = inside ? .85 : 1; const top = -150;
    c.fillStyle = sg; c.beginPath(); c.roundRect(-12, top, 24, -top + st.len, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-7, top, 4, -top + st.len);
    if (!inside) { c.fillStyle = '#005C33'; c.beginPath(); c.ellipse(0, top, 12, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#0a7a4a'; c.beginPath(); c.ellipse(0, top, 8, 2.4, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  _lid(c, g, sp) {
    if (!sp.lid && this.lidT <= 0 && (this.lidFall === undefined || this.lidFall >= 1)) return;
    const f = this.lidFall === undefined ? 1 : this.lidFall; const drop = f * 420; const cx = g.cx;
    const dome = sp.cream > 0 || !g.hot; const dh = g.hot && !dome ? 26 : this._lidH(g, sp);
    const R = g.topHW + 6, ry = g.ry + 2, y = g.rimY - 2;
    c.save(); c.translate(0, -drop);
    if (g.hot && !(sp.cream > 0)) {
      // tampa preta de café quente
      c.beginPath(); c.moveTo(cx - R, y); c.lineTo(cx - R + 10, y - 26); c.lineTo(cx + R - 10, y - 26); c.lineTo(cx + R, y); c.ellipse(cx, y, R, ry, 0, 0, Math.PI); c.closePath();
      const lg = c.createLinearGradient(cx - R, 0, cx + R, 0); lg.addColorStop(0, '#1d2120'); lg.addColorStop(.3, '#4b514f'); lg.addColorStop(.75, '#2a2f2d'); lg.addColorStop(1, '#161a19');
      c.fillStyle = lg; c.fill();
      c.beginPath(); c.ellipse(cx, y - 26, R - 10, ry - 2, 0, 0, TAU); c.fillStyle = '#343a38'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.ellipse(cx + R * .42, y - 25, 15, 5.5, 0, 0, TAU); c.fillStyle = '#0c0f0e'; c.fill();
      c.beginPath(); c.moveTo(cx - R * .6, y - 29); c.quadraticCurveTo(cx - R * .2, y - 33, cx + R * .1, y - 29); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
      c.beginPath(); c.ellipse(cx, y, R, ry, 0, 0, Math.PI); c.lineWidth = 6; c.strokeStyle = '#111514'; c.stroke();
    } else {
      // domo transparente
      c.beginPath(); c.moveTo(cx - R, y);
      c.bezierCurveTo(cx - R * 1.0, y - dh * .55, cx - R * .62, y - dh, cx, y - dh); c.bezierCurveTo(cx + R * .62, y - dh, cx + R * 1.0, y - dh * .55, cx + R, y);
      c.ellipse(cx, y, R, ry, 0, 0, Math.PI); c.closePath();
      const lg = c.createLinearGradient(cx - R, 0, cx + R, 0); lg.addColorStop(0, 'rgba(255,255,255,.40)'); lg.addColorStop(.3, 'rgba(255,255,255,.12)'); lg.addColorStop(.8, 'rgba(255,255,255,.10)'); lg.addColorStop(1, 'rgba(255,255,255,.38)');
      c.fillStyle = lg; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
      // ressalto do furo
      c.beginPath(); c.ellipse(cx + 24, y - dh * .9, 22, 6.5, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.34)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.stroke();
      // brilho
      c.beginPath(); c.moveTo(cx - R * .78, y - dh * .5); c.quadraticCurveTo(cx - R * .55, y - dh * .95, cx - R * .15, y - dh * .97); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
      c.beginPath(); c.moveTo(cx + R * .7, y - dh * .45); c.quadraticCurveTo(cx + R * .78, y - dh * .3, cx + R * .86, y - dh * .12); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.45)'; c.stroke();
    }
    // saia da tampa com nervuras
    if (!(g.hot && !(sp.cream > 0))) {
      c.beginPath(); c.moveTo(cx - R, y); c.ellipse(cx, y, R, ry, 0, Math.PI, 0, true);
      c.lineTo(cx + R, y + 16); c.ellipse(cx, y + 16, R, ry, 0, 0, Math.PI); c.lineTo(cx - R, y); c.closePath();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(0,70,45,.18)'; c.lineWidth = 1.2;
      for (let k = -15; k <= 15; k++) { const a = k / 15 * (Math.PI * .46); const xx = cx + Math.sin(a) * R; const yy = y + Math.cos(a) * ry + 2; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 13); c.stroke(); }
    }
    c.restore();
    if (sp.straw) this._strawPart(c, g, sp, false);
  }
}
