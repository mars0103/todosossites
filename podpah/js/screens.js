// Artes desenhadas em canvas: telão, placas, fitas e telas. Os logos e fotos são recortes das referências.
import { AGENDA, QUADROS } from './data.js';

export const AMBAR = '#fbc02d';
export const AMARELO = '#fee557';
const PRETO = '#0e0d0b';
export const IMG = {};

export async function loadArt() {
  const names = ['logo', 'logo-tv', 'mascote', 'logo-podpah-mic', 'logo-rango', 'logo-visita', 'logo-originais', 'logo-bate',
    ...new Set(AGENDA.itens.map(i => i.foto))];
  await Promise.all(names.map(n => new Promise(res => {
    const i = new Image(); i.onload = () => { IMG[n] = i; res(); }; i.onerror = res; i.src = `assets/img/${n}.png`;
  })));
  await Promise.all(['italic 900 60px BarlowC', 'italic 800 60px BarlowC', '500 30px Barlow', '600 30px Barlow']
    .map(f => document.fonts.load(f)));
}

export function hojeISO() {
  if (AGENDA.hoje !== 'auto') return AGENDA.hoje;
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const iso = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const ds = AGENDA.itens.map(i => i.data).sort();
  return iso >= ds[0] && iso <= ds[ds.length - 1] ? iso : AGENDA.reserva;
}

export const dias = () => [...new Set(AGENDA.itens.map(i => i.data))].sort();
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const diaInfo = iso => {
  const d = new Date(iso + 'T12:00');
  return { sem: SEMANA[d.getDay()], num: `${iso.slice(8)}/${iso.slice(5, 7)}` };
};

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const F = (px, w = 900) => `italic ${w} ${px}px BarlowC, sans-serif`;

function cover(g, img, x, y, w, h) {
  if (!img) return;
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function contain(g, img, x, y, w, h) {
  if (!img) return;
  const k = Math.min(w / img.width, h / img.height);
  g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
}
function wrap(g, text, maxW) {
  const out = []; let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
  }
  out.push(line);
  return out;
}

export function drawLogoScreen(g, w, h, legenda) {
  g.fillStyle = AMARELO; g.fillRect(0, 0, w, h);
  const img = IMG['logo-tv'];
  if (img) {
    const s = h * (legenda ? .72 : .84), sw = s * img.width / img.height;
    // o recorte tem o mesmo amarelo do telão; multiply tira a borda
    g.drawImage(img, (w - sw) / 2, (h - s) / 2 - (legenda ? h * .06 : 0), sw, s);
  }
  if (legenda) { g.fillStyle = PRETO; g.font = F(72, 800); g.textAlign = 'center'; g.fillText(legenda, w / 2, h - 70); g.textAlign = 'left'; }
}

/* vinheta em looping do telão, limpa como a TV do estúdio: amarelo liso e a logo, que respira no ritmo com ondas finas saindo dela */
export function drawTVLoop(g, w, h, t) {
  const cx = w / 2, cy = h / 2, beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.1)), 8);
  g.fillStyle = AMARELO; g.fillRect(0, 0, w, h);
  g.strokeStyle = PRETO; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const k = (t * .22 + i / 3) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * .22;
    g.beginPath(); g.arc(cx, cy, h * (.36 + k * .5), 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
  const logo = IMG['logo'];
  if (!logo) return;
  const s = h * .66 * (1 + beat * .035), sw = s * logo.width / logo.height;
  g.save(); g.translate(cx, cy + Math.sin(t * 1.6) * h * .008); g.rotate(Math.sin(t * .9) * .018);
  g.drawImage(logo, -sw / 2, -s / 2, sw, s); g.restore();
}

function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// Agenda no telão, no estilo do card semanal. Devolve as áreas clicáveis.
export function drawAgenda(g, W, H, sel) {
  const hoje = hojeISO(), ds = dias(), hits = [];
  g.fillStyle = PRETO; g.fillRect(0, 0, W, H);
  g.fillStyle = AMBAR; g.font = F(170); g.fillText('AGENDA', 44, 172);
  g.fillStyle = '#fff'; g.font = F(62, 800);
  g.fillText(`${diaInfo(ds[0]).num} a ${diaInfo(ds[ds.length - 1]).num}`, 560, 165);
  contain(g, IMG['mascote'], W - 190, 24, 160, 160);
  const gap = 16, peso = d => d === hoje ? 1.5 : 1;
  const unit = (W - 60 - gap * (ds.length - 1)) / ds.reduce((s, d) => s + peso(d), 0);
  let x = 30;
  for (const d of ds) {
    const w = unit * peso(d), isHoje = d === hoje, passou = d < hoje, y = 212, h = H - y - 26;
    g.fillStyle = isHoje ? AMBAR : '#26231c'; round(g, x, y, w, h, 26); g.fill();
    const info = diaInfo(d);
    g.fillStyle = isHoje ? PRETO : AMBAR; g.font = F(92); g.fillText(info.sem.toUpperCase(), x + 18, y + 92);
    g.font = F(46, 800); g.fillStyle = isHoje ? PRETO : '#fff';
    g.fillText(isHoje ? `${info.num}  HOJE` : info.num, x + 20, y + 142);
    const itens = AGENDA.itens.map((it, i) => ({ ...it, i })).filter(it => it.data === d);
    const slot = (h - 164) / itens.length;
    itens.forEach((it, k) => {
      const cx = x + 12, cy = y + 164 + k * slot, cw = w - 24, ch = slot - 12, on = sel === it.i, um = itens.length === 1;
      g.fillStyle = on ? '#fff' : isHoje ? PRETO : passou ? '#a5832a' : AMBAR;
      round(g, cx, cy, cw, ch, 18); g.fill();
      const ph = um ? Math.min(ch * .46, cw * .9) : ch * .5;
      g.save(); round(g, cx + 8, cy + 8, cw - 16, ph - 8, 12); g.clip();
      cover(g, IMG[it.foto], cx + 8, cy + 8, cw - 16, ph - 8);
      g.restore();
      g.fillStyle = AMBAR; round(g, cx + 14, cy + 14, 104, 56, 28); g.fill();
      g.fillStyle = PRETO; g.font = F(46); g.textAlign = 'center'; g.fillText(it.hora, cx + 66, cy + 58); g.textAlign = 'left';
      const txt = it.nome.toUpperCase();
      let fs = um ? (isHoje ? 96 : 58) : 46;
      g.font = F(fs);
      while (fs > 24 && txt.split(' ').some(p => g.measureText(p).width > cw - 24)) g.font = F(--fs);
      const lines = wrap(g, txt, cw - 24);
      g.fillStyle = !on && isHoje ? '#fff' : PRETO;
      lines.forEach((l, n) => g.fillText(l, cx + 14, cy + ph + fs * .98 + n * fs * .9));
      const logo = IMG[QUADROS[it.quadro].logo];
      if (um && logo) {
        g.fillStyle = AMBAR; round(g, cx + 12, cy + ch - 150, cw - 24, 138, 14); g.fill();
        contain(g, logo, cx + 20, cy + ch - 146, cw - 40, 130);
      }
      hits.push({ x: cx, y: cy, w: cw, h: ch, i: it.i });
    });
    x += w + gap;
  }
  return hits;
}

export function guestCard(it) {
  const [c, g] = canvas(640, 500);
  g.fillStyle = AMBAR; g.fillRect(0, 0, 640, 500);
  g.save(); g.beginPath(); g.roundRect(20, 20, 600, 290, 18); g.clip(); cover(g, IMG[it.foto], 20, 20, 600, 290); g.restore();
  g.fillStyle = PRETO;
  const d = diaInfo(it.data);
  g.font = F(46, 800); g.fillText(`${d.sem} ${d.num}, ${it.hora}`, 26, 364);
  let fs = 68; g.font = F(fs);
  let lines = wrap(g, it.nome.toUpperCase(), 590);
  if (lines.length > 2) { g.font = F(fs = 52); lines = wrap(g, it.nome.toUpperCase(), 590); }
  lines.forEach((l, n) => g.fillText(l, 26, 364 + fs + n * fs * .88));
  return c;
}

export function quadroCard(key) {
  const q = QUADROS[key];
  const [c, g] = canvas(512, 448);
  g.fillStyle = AMBAR; g.fillRect(0, 0, 512, 448);
  g.fillStyle = PRETO; g.textAlign = 'center';
  if (IMG[q.logo]) contain(g, IMG[q.logo], 40, 30, 432, 280);
  else { g.font = F(92); ['FALHA DE', 'COBERTURA'].forEach((l, n) => g.fillText(l, 256, 150 + n * 92)); }
  let fs = 56; g.font = F(fs);
  while (g.measureText(q.nome).width > 470) g.font = F(--fs);
  g.fillText(q.nome, 256, 396);
  return c;
}

export function linkPlate(l) {
  const [c, g] = canvas(640, 400);
  g.fillStyle = l.cor; g.fillRect(0, 0, 640, 400);
  g.fillStyle = '#fff';
  let fs = 104; g.font = F(fs);
  while (g.measureText(l.nome).width > 570) g.font = F(--fs);
  g.fillText(l.nome, 36, 236);
  g.font = '500 40px Barlow'; g.fillText(l.desc, 38, 310);
  g.fillStyle = AMBAR; g.fillRect(38, 66, 90, 14);
  return c;
}

export function tape(text) {
  const [c, g] = canvas(1024, 96);
  g.fillStyle = '#f7c51e'; g.fillRect(0, 0, 1024, 96);
  g.fillStyle = PRETO;
  const faixa = (y, h) => { for (let x = -40; x < 1064; x += 64) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + 30, y + h); g.lineTo(x + 30 + h, y); g.lineTo(x + h, y); g.fill(); } };
  if (!text) faixa(10, 76);
  else {
    faixa(0, 18); faixa(78, 18);
    g.font = F(52); g.textAlign = 'center';
    g.fillText(text, 256, 67); g.fillText(text, 768, 67);
  }
  return c;
}

export function phoneScreen() {
  const [c, g] = canvas(540, 1140);
  g.fillStyle = PRETO; g.fillRect(0, 0, 540, 1140);
  g.fillStyle = AMBAR; g.fillRect(24, 110, 492, 820);
  contain(g, IMG['mascote'], 90, 290, 360, 360);
  g.fillStyle = '#fff'; g.font = F(120); g.textAlign = 'center'; g.fillText('REELS', 270, 1070);
  return c;
}

export function textSign(text, bg, fg) {
  const [c, g] = canvas(512, 160);
  g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.fillStyle = fg; g.font = F(110); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 86);
  return c;
}

// logo queimado no tampo: transforma o recorte do telão em máscara escura
export function burnedLogo() {
  const img = IMG['logo-tv'];
  const [c, g] = canvas(img.width, img.height);
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const lum = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
    p[i + 3] = lum < 170 ? (170 - lum) / 170 * 235 : 0;
    p[i] = 62; p[i + 1] = 30; p[i + 2] = 10;
  }
  g.putImageData(d, 0, 0);
  return c;
}
