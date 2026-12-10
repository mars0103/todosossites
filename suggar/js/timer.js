// Timer de Dupla Função (Tanquinho Lavamax Eco 10kg): botão giratório + simulação ilustrativa.
const NS = 'http://www.w3.org/2000/svg';
const P = (a, r) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
const arc = (a0, a1, r) => { const [x0, y0] = P(a0, r), [x1, y1] = P(a1, r); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };

// posições inspiradas no painel real: à direita o programa com molho, à esquerda a faixa sem molho
const STOPS = [
  { a: 0, k: 'off' },
  { a: 24, k: 'leve', label: 'Leve' },
  { a: 90, k: 'medio', label: 'Médio' },
  { a: 152, k: 'pesado', label: 'Pesado' },
  { a: 206, k: 'intenso', label: 'Intenso' },
  { a: 336, k: 'continuo', label: 'Ciclo contínuo' },
];
const SEM = [224, 318];
const TXT = {
  off: ['Desligado', 'Gire o botão', 'Com molho: até 21 minutos, para sujeira leve, média, pesada ou intensa. Sem molho: até 8 minutos, ciclo direto.'],
  leve: ['Lavagem com molho', 'Sujeira leve', 'Pausas de molho deixam o sabão agir antes da agitação. O programa com molho vai até 21 minutos.'],
  medio: ['Lavagem com molho', 'Sujeira média', 'O molho potencializa a ação do sabão, que precisa de tempo para agir.'],
  pesado: ['Lavagem com molho', 'Sujeira pesada', 'Remove melhor sujeiras como barro, suor e gordura.'],
  intenso: ['Lavagem com molho', 'Sujeira intensa', 'Melhor resultado em roupas brancas e muito encardidas. Até 21 minutos.'],
  sem: ['Lavagem sem molho', 'Até 8 minutos', 'Ciclo contínuo, direto e eficiente. Ideal para roupas delicadas ou pouco sujas, na correria do dia a dia.'],
  continuo: ['Lavagem sem molho', 'Ciclo contínuo', 'Modo especial de lavagem ágil: agitação sem pausas, do começo ao fim.'],
};

export class Timer {
  constructor({ stage }) {
    this.stage = stage;
    this.svg = document.getElementById('dial');
    this.cv = document.getElementById('drum'); this.cx = this.cv.getContext('2d');
    this.angle = 0; this.target = 0; this.mode = 'off';
    this.isOpen = false; this.run = null; this.t = 0; this.spin = 0; this.agit = 0; this.last = performance.now();
    this.clothes = Array.from({ length: 6 }, (_, i) => ({ a: i * 1.05, r: 52 + (i % 3) * 18, s: 22 + (i % 2) * 8, c: ['#A9153D', '#F5F3F1', '#007BAF', '#EFA642', '#00ACA5', '#D9D4CC'][i] }));
    this.bub = [];
    this.build();
    document.getElementById('tRun').addEventListener('click', () => this.simulate());
  }
  build() {
    const s = this.svg; s.innerHTML = '';
    const el = (n, at, parent = s) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); parent.appendChild(e); return e; };
    const defs = el('defs', {});
    const rg = el('radialGradient', { id: 'kn', cx: '40%', cy: '35%', r: '70%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#4a4f58' }, rg); el('stop', { offset: '.6', 'stop-color': '#1f2228' }, rg); el('stop', { offset: '1', 'stop-color': '#0d0f13' }, rg);
    el('circle', { r: 158, fill: '#0c0e12' });
    el('circle', { r: 157, fill: 'none', stroke: 'rgba(255,255,255,.08)', 'stroke-width': 1 });
    for (let a = 0; a < 360; a += 6) { const [x0, y0] = P(a, 100), [x1, y1] = P(a, a % 30 ? 103 : 106); el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: 'rgba(255,255,255,.18)', 'stroke-width': 1.2 }); }
    // faixas: molho (ciano) entre os níveis, sem molho (vermelho) do lado esquerdo
    for (const [a0, a1] of [[36, 78], [102, 140], [164, 196]]) el('path', { d: arc(a0, a1, 114), stroke: '#00ACA5', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'butt' });
    el('path', { d: arc(SEM[0], SEM[1], 114), stroke: '#C8285A', 'stroke-width': 8, fill: 'none' });
    const lbl = (a, r, t, size, col, w = 600) => { const [x, y] = P(a, r); const e = el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': size, 'font-weight': w, fill: col || '#e9eef7' }); e.textContent = t; return e; };
    for (const st of STOPS.slice(1)) {
      const [x, y] = P(st.a, 136);
      if (st.k === 'continuo') { lbl(st.a, 136, 'Ciclo', 10.5); const t = lbl(st.a, 136, 'contínuo', 10.5); t.setAttribute('y', y + 12); continue; }
      lbl(st.a, 136, st.label, 11.5);
      el('circle', { cx: P(st.a, 122)[0], cy: P(st.a, 122)[1], r: 2.2, fill: '#fff' });
    }
    for (const a of [57, 121, 180]) { const t = lbl(a, 96, 'MOLHO', 8.5, '#7fe3ee', 700); t.setAttribute('transform', `rotate(${a > 90 && a < 270 ? a - 180 : a} ${P(a, 96)[0]} ${P(a, 96)[1]})`); t.setAttribute('letter-spacing', '1.5'); }
    { const t = lbl(271, 96, 'SEM MOLHO', 8.5, '#ff8b9b', 700); t.setAttribute('transform', `rotate(-90 ${P(271, 96)[0]} ${P(271, 96)[1]})`); t.setAttribute('letter-spacing', '1.5'); }
    // ícone liga/desliga no topo
    el('path', { d: 'M-5 -138 A7 7 0 1 0 5 -138', stroke: '#fff', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' });
    el('line', { x1: 0, y1: -145, x2: 0, y2: -137, stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    // botão
    const knob = el('g', {}); this.knob = knob;
    el('circle', { r: 76, fill: 'rgba(0,0,0,.5)', transform: 'translate(0 4)' }, knob);
    for (let a = 0; a < 360; a += 10) { const [x, y] = P(a, 74); el('circle', { cx: x, cy: y, r: 4.2, fill: '#16181d' }, knob); }
    el('circle', { r: 72, fill: '#16181d' }, knob);
    el('circle', { r: 64, fill: 'url(#kn)', stroke: 'rgba(255,255,255,.12)', 'stroke-width': 1 }, knob);
    el('rect', { x: -2.5, y: -58, width: 5, height: 34, rx: 2.5, fill: '#F5F3F1' }, knob);
    this.glow = el('circle', { r: 64, fill: 'none', stroke: '#00ACA5', 'stroke-width': 2, opacity: 0 });
    // arrastar
    const ang = e => { const r = s.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; };
    let drag = false;
    s.addEventListener('pointerdown', e => { if (this.run) return; drag = true; s.setPointerCapture(e.pointerId); this.setAngle(ang(e), false); });
    s.addEventListener('pointermove', e => { if (drag) this.setAngle(ang(e), false); });
    s.addEventListener('pointerup', e => { if (!drag) return; drag = false; this.setAngle(ang(e), true); });
    s.addEventListener('keydown', e => {
      if (this.run) return;
      const order = ['off', 'leve', 'medio', 'pesado', 'intenso', 'sem', 'continuo'];
      let i = order.indexOf(this.mode);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') i = Math.min(order.length - 1, i + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') i = Math.max(0, i - 1);
      else return;
      e.preventDefault(); this.setMode(order[i]);
    });
  }
  setMode(k) {
    const st = STOPS.find(s => s.k === k);
    this.setAngle(st ? st.a : (SEM[0] + SEM[1]) / 2, true);
  }
  classify(a) {
    if (a >= SEM[0] - 4 && a <= SEM[1] + 4) return { k: 'sem', a: Math.min(Math.max(a, SEM[0]), SEM[1]) };
    let best = STOPS[0], bd = 999;
    for (const s of STOPS) { const d = Math.min(Math.abs(a - s.a), 360 - Math.abs(a - s.a)); if (d < bd) { bd = d; best = s; } }
    return { k: best.k, a: best.a };
  }
  setAngle(a, snap) {
    const c = this.classify(a);
    this.target = snap ? c.a : a;
    if (c.k !== this.mode) { this.mode = c.k; this.read(); }
  }
  read() {
    const [m, b, d] = TXT[this.mode];
    document.getElementById('tMode').textContent = m;
    document.getElementById('tBig').textContent = b;
    document.getElementById('tDesc').textContent = d;
    const com = ['leve', 'medio', 'pesado', 'intenso'].includes(this.mode);
    document.getElementById('tMode').style.color = com ? '#7fe3ee' : this.mode === 'off' ? '' : '#ff8b9b';
    document.getElementById('tRun').disabled = this.mode === 'off';
    this.glow.setAttribute('stroke', com ? '#00ACA5' : '#C8285A');
    this.glow.setAttribute('opacity', this.mode === 'off' ? 0 : 0.9);
    this.phases = com ? [['ag', 'Agitação'], ['mo', 'Molho'], ['ag', 'Agitação'], ['mo', 'Molho'], ['ag', 'Agitação']]
      : this.mode === 'off' ? [] : [['sm', this.mode === 'continuo' ? 'Agitação contínua' : 'Agitação direta, sem pausa']];
    const ph = document.getElementById('tPhases');
    ph.innerHTML = this.phases.map(p => `<div class="${p[0]}"><i></i><span>${p[1]}</span></div>`).join('');
  }
  simulate() {
    if (this.run || !this.phases.length) return;
    const each = this.phases.length > 1 ? 1.7 : 5.5;
    this.run = { t0: performance.now(), each, n: this.phases.length };
    document.getElementById('tRun').disabled = true;
  }
  open() { this.isOpen = true; if (this.mode === 'off') this.read(); }
  close() { this.isOpen = false; this.stop(); }
  stop() {
    this.run = null; this.stage.setAgitate(0);
    document.getElementById('tRun').disabled = this.mode === 'off';
    document.querySelectorAll('#tPhases i').forEach(i => (i.style.width = '0'));
  }
  frame() {
    const now = performance.now(); const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
    if (!this.isOpen) return;
    // botão gira suave até o alvo
    let d = this.target - this.angle; if (d > 180) d -= 360; if (d < -180) d += 360;
    this.angle = (this.angle + d * (1 - Math.exp(-dt * 14)) + 360) % 360;
    this.knob.setAttribute('transform', `rotate(${this.angle.toFixed(2)})`);
    // simulação
    let phase = null;
    if (this.run) {
      const el = (now - this.run.t0) / 1000; const i = Math.floor(el / this.run.each);
      const bars = document.querySelectorAll('#tPhases i');
      bars.forEach((b, j) => (b.style.width = (j < i ? 100 : j === i ? ((el % this.run.each) / this.run.each) * 100 : 0) + '%'));
      if (i >= this.run.n) { this.stop(); document.getElementById('tBig').textContent = 'Lavagem concluída'; setTimeout(() => this.isOpen && this.read(), 1600); }
      else phase = this.phases[i][0];
    }
    const ag = phase === 'ag' || phase === 'sm';
    this.agit += ((ag ? 1 : 0) - this.agit) * (1 - Math.exp(-dt * 6));
    this.stage.setAgitate(this.run ? this.agit : 0);
    this.t += dt;
    this.drawDrum(dt, phase);
  }
  drawDrum(dt, phase) {
    const x = this.cx, W = 300, c = W / 2;
    x.clearRect(0, 0, W, W);
    // cuba
    x.fillStyle = '#f2f4f6'; x.beginPath(); x.arc(c, c, 146, 0, 7); x.fill();
    const g = x.createRadialGradient(c, c, 10, c, c, 134);
    g.addColorStop(0, phase === 'mo' ? '#9fdde8' : '#8ccbe0'); g.addColorStop(1, '#3d8fb8');
    x.fillStyle = g; x.beginPath(); x.arc(c, c, 134, 0, 7); x.fill();
    const swirl = this.agit;
    this.spin += dt * (swirl * 5.5 * Math.sin(this.t * 6) + (phase === 'mo' ? 0.08 : 0));
    // roupas
    for (const p of this.clothes) {
      p.a += dt * swirl * (1.4 + 0.3 * Math.sin(this.t * 6 + p.r)) * (p.r > 60 ? 1 : 1.3);
      const px = c + Math.cos(p.a) * p.r, py = c + Math.sin(p.a) * p.r;
      x.fillStyle = p.c; x.globalAlpha = 0.88; x.beginPath(); x.ellipse(px, py, p.s, p.s * 0.62, p.a + 0.6, 0, 7); x.fill(); x.globalAlpha = 1;
    }
    // ondas
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2;
    for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(c, c, 70 + k * 24, this.spin * (1 + k * 0.2) + k, this.spin * (1 + k * 0.2) + k + 1.2 + swirl); x.stroke(); }
    // batedor
    x.save(); x.translate(c, c); x.rotate(this.spin * 2.2);
    x.fillStyle = '#e8ecef'; x.strokeStyle = 'rgba(0,0,0,.12)';
    for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(-7, 0); x.quadraticCurveTo(-4, -40, 0, -44); x.quadraticCurveTo(4, -40, 7, 0); x.fill(); x.stroke(); }
    x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.restore();
    // bolhas de sabão no molho
    if (phase === 'mo' && Math.random() < 0.5) this.bub.push({ x: c + (Math.random() - 0.5) * 220, y: c + (Math.random() - 0.5) * 220, r: 3 + Math.random() * 6, l: 0 });
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.4;
    this.bub = this.bub.filter(b => (b.l += dt * 0.6) < 1 && Math.hypot(b.x - c, b.y - c) < 128);
    for (const b of this.bub) { x.globalAlpha = Math.sin(b.l * Math.PI); x.beginPath(); x.arc(b.x, b.y - b.l * 10, b.r, 0, 7); x.stroke(); }
    x.globalAlpha = 1;
  }
}
