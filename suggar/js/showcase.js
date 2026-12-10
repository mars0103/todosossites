// Vitrine de abertura: painéis cheios, um produto por painel, nome enorme, transição para a cena.
import { VARIANTS, PRICE_DATE, brl } from './data.js';

export const SHOW = [
  {
    key: 'le10', slot: 'tanq', sel: { fam: 'le', size: '10', color: 'br' }, theme: 'blue-lav',
    name: 'Lavamax', kick: 'Lavanderia', badge: 'Lançamento',
    title: 'Com molho ou sem molho, no mesmo botão.',
    body: 'Tanquinho Lavamax Eco 10kg. O único do Brasil com Timer de Dupla Função.',
    facts: ['10 kg', '3 níveis de água', '0,08 kWh por ciclo'],
    detail: 'Timer de Dupla Função', from: ['le10-br', 'le10-pr', 'le10-pt'],
    cta: 'Monte na sua área de serviço', sign: 'Se tem rotina que precisa funcionar, tem',
  },
  {
    key: 'neo5', slot: 'cooker', sel: { fam: 'neo', size: '5', color: 'pt' }, theme: 'light-ocre',
    name: 'Neo Glass', kick: 'Cozinha',
    title: 'A conversa acontece no fogo certo.',
    body: 'Fogão Neo Glass 5 bocas, com mesa de vidro temperado e queimador Mega Chama.',
    facts: ['4 ou 5 bocas', 'Forno de até 90 litros', 'Acendimento automático total'],
    detail: 'Queimador Mega Chama', from: ['neo4-pt', 'neo4-prix', 'neo4-br', 'neo5-pt', 'neo5-prix', 'neo5-br'],
    cta: 'Monte na sua cozinha', sign: 'Se tem fogão, tem',
  },
  {
    key: 'dth80', slot: 'hood', sel: { fam: 'dth', size: '80', color: 'pt' }, theme: 'blue',
    name: 'Slim Touch', kick: 'Depuradores', badge: 'Novo',
    title: 'Controle eficiente de odores e vapores durante o preparo.',
    body: 'Depurador e Exaustor Slim Touch, com painel touch e relógio digital.',
    facts: ['60 ou 80 cm', '430 m³/h, 3 velocidades', 'Iluminação LED'],
    detail: 'Painel touch', from: ['dth60-pt', 'dth60-ix', 'dth80-pt', 'dth80-ix'],
    cta: 'Monte sobre o seu fogão', sign: 'Se tem depurador, tem',
  },
  {
    key: 'fe54', slot: 'oven', sel: { fam: 'fe', size: '54', color: null }, theme: 'warm',
    name: 'Forno 54 L', kick: 'Cozinha · Fornos elétricos',
    title: 'Do preparo ao servir, direto na bancada.',
    body: 'Forno Elétrico de Bancada 54 litros, com função grill e grade deslizante em 3 níveis.',
    facts: ['44, 54 ou 60 litros', 'De 100 a 250 °C', 'Função grill'],
    detail: 'Temperatura e tempo à mão', from: ['fe44', 'fe54', 'fe60'],
    cta: 'Monte na sua bancada', sign: 'Se tem encontro em casa, tem',
  },
  {
    key: 'mg5', slot: 'cooker', sel: { fam: 'mg', size: '5', color: 'prix' }, theme: 'graphite',
    name: 'Master Grill', kick: 'Cozinha · Linha Master',
    title: 'Acabamento refinado com desempenho preciso.',
    body: 'Fogão Master Grill 5 bocas, com porta de vidro espelhada e grill no forno.',
    facts: ['Tripla Chama e Ultra Chama', 'Forno de 90 litros com grill', 'Porta de vidro espelhada'],
    detail: 'Forno de 90 litros com grill', from: ['mg4-pt', 'mg4-prix', 'mg5-pt', 'mg5-prix'],
    cta: 'Monte na sua cozinha', sign: 'Se tem almoço no domingo, tem',
  },
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const minPrice = ids => Math.min(...ids.map(i => VARIANTS[i].price));

export class Showcase {
  constructor(root, { onEnter, onSkip }) {
    this.root = root; this.onEnter = onEnter; this.onSkip = onSkip;
    this.p = 0; this.target = 0; this.n = SHOW.length;
    this.open = false; this.autoplay = true; this.auto = 0; this.AUTO_S = 7;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    this._build();
    this._bind();
    this.frameTimes = [];
    const loop = now => { this._frame(now); requestAnimationFrame(loop); };
    this.last = performance.now();
    requestAnimationFrame(loop);
  }

  _build() {
    const slides = SHOW.map((s, i) => `
      <article class="sh-slide t-${s.theme}" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} de ${SHOW.length}: ${s.name}">
        <div class="sh-in">
          <div class="sh-tex" aria-hidden="true"></div>
          <h2 class="sh-name" aria-hidden="true"><span>${s.name}</span></h2>
          <div class="sh-prod p-${s.key}"><div class="pi"><i class="sh-floor"></i><img src="assets/intro/hero-${s.key}.webp" alt="${s.body.split(',')[0].split('.')[0]}" draggable="false"></div></div>
          <div class="sh-copy">
            <span class="sh-kick"><i></i>${s.kick}${s.badge ? `<b class="sh-badge">${s.badge}</b>` : ''}</span>
            <h3>${s.title}</h3>
            <p class="sh-body">${s.body}</p>
            <ul class="sh-facts">${s.facts.map(f => `<li>${f}</li>`).join('')}</ul>
            <p class="sh-price">a partir de <b>${brl(minPrice(s.from))}</b><span>Preço de referência da loja oficial em ${PRICE_DATE}</span></p>
            <div class="sh-act"><button class="btn sh-go" data-go="${i}"><span>${s.cta}</span><i class="arr"></i></button></div>
          </div>
          <figure class="sh-pill"><span><img src="assets/intro/det-${s.key}.webp" alt="" draggable="false"></span><figcaption>${s.detail}</figcaption></figure>
          <p class="sh-sign">${s.sign} <img src="assets/brand/logo-bb-${s.theme.startsWith('light') || s.theme === 'warm' ? 'blue' : 'white'}.svg" alt="Suggar"></p>
        </div>
      </article>`).join('');
    this.root.innerHTML = `
      <div class="sh-track">${slides}</div>
      <header class="sh-top">
        <span class="sh-brand"><img src="assets/brand/logo-bb-white.svg" alt="Suggar" class="lw"><img src="assets/brand/logo-bb-blue.svg" alt="" class="lb"></span>
        <span class="sh-ttl">Destaques</span>
        <button class="sh-skip" id="shSkip"><span>Pular introdução</span><b>Monte seu cenário</b><i class="arr"></i></button>
      </header>
      <nav class="sh-nav" aria-label="Produtos em destaque">
        <button class="sh-arw prev" aria-label="Anterior"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="sh-tabs">${SHOW.map((s, i) => `<button data-tab="${i}"><small>${String(i + 1).padStart(2, '0')}</small>${s.name}<i><u></u></i></button>`).join('')}</div>
        <button class="sh-arw next" aria-label="Próximo"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </nav>`;
    this.slides = [...this.root.querySelectorAll('.sh-slide')].map(el => ({
      el, inner: el.querySelector('.sh-in'), name: el.querySelector('.sh-name span'), prod: el.querySelector('.sh-prod'),
      copy: el.querySelector('.sh-copy'), pill: el.querySelector('.sh-pill'), sign: el.querySelector('.sh-sign'), tex: el.querySelector('.sh-tex'),
    }));
    this.tabs = [...this.root.querySelectorAll('[data-tab]')];
    this.fitNames();
    document.fonts && document.fonts.ready.then(() => this.fitNames());
    this.active = -1; this._setActive(0, true);
  }

  // o nome ocupa a largura disponível, como um letreiro
  fitNames() {
    const W = innerWidth * 0.94, H = innerHeight * 0.34;
    for (const s of this.slides) {
      s.name.style.fontSize = '100px';
      const w = s.name.offsetWidth;
      s.name.style.fontSize = Math.min(100 * W / w, H / 0.74).toFixed(1) + 'px';
    }
  }

  _bind() {
    const R = this.root;
    R.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.tab) { this.stopAuto(); return this.go(+t.dataset.tab); }
      if (t.classList.contains('prev')) { this.stopAuto(); return this.go(this.target - 1); }
      if (t.classList.contains('next')) { this.stopAuto(); return this.go(this.target + 1); }
      if (t.dataset.go) return this.onEnter(SHOW[+t.dataset.go]);
      if (t.id === 'shSkip') return this.onSkip();
    });
    // roda / trackpad: um painel por gesto
    let acc = 0, lock = 0;
    R.addEventListener('wheel', e => {
      if (!this.open) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const now = performance.now();
      if (now < lock) return;
      acc += d;
      if (Math.abs(acc) > 60) { this.stopAuto(); this.go(this.target + Math.sign(acc)); acc = 0; lock = now + 650; }
    }, { passive: false });
    // arrastar
    let drag = null;
    R.addEventListener('pointerdown', e => {
      if (!this.open || e.button !== 0 || e.target.closest('button, a')) return;
      drag = { x: e.clientX, p: this.p, t: performance.now(), moved: false };
      R.setPointerCapture(e.pointerId);
    });
    R.addEventListener('pointermove', e => {
      this.mouse.x = e.clientX / innerWidth * 2 - 1; this.mouse.y = e.clientY / innerHeight * 2 - 1;
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) { drag.moved = true; R.classList.add('is-drag'); this.stopAuto(); }
      this.target = this.p = clamp(drag.p - dx / innerWidth * 1.15, -0.25, this.n - 0.75);
      this._tw && this._tw.kill();
    });
    const end = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dt = performance.now() - drag.t;
      const v = dx / Math.max(dt, 1); // px/ms
      let to = Math.round(this.p);
      if (Math.abs(v) > 0.45 && Math.abs(dx) > 30) to = Math.round(drag.p) - Math.sign(dx);
      R.classList.remove('is-drag');
      drag = null;
      this.go(to);
    };
    R.addEventListener('pointerup', end); R.addEventListener('pointercancel', end);
    addEventListener('keydown', e => {
      if (!this.open) return;
      if (e.key === 'ArrowRight') { this.stopAuto(); this.go(this.target + 1); }
      if (e.key === 'ArrowLeft') { this.stopAuto(); this.go(this.target - 1); }
      if (e.key === 'Enter' && document.activeElement === document.body) this.onEnter(SHOW[this.target]);
    });
    R.addEventListener('pointerenter', () => (this.hover = true));
    R.addEventListener('pointerleave', () => (this.hover = false));
    addEventListener('resize', () => this.fitNames());
  }

  stopAuto() { this.autoplay = false; this.root.classList.add('no-auto'); }

  go(i, dur = 1.15) {
    i = clamp(i, 0, this.n - 1);
    this.target = i; this.auto = 0;
    this._tw && this._tw.kill();
    const o = { p: this.p };
    this._tw = gsap.to(o, { p: i, duration: dur, ease: 'expo.out', onUpdate: () => (this.p = o.p) });
    this._setActive(i);
  }

  _setActive(i, instant) {
    if (i === this.active) return;
    this.active = i;
    this.tabs.forEach((t, k) => t.classList.toggle('on', k === i));
    this._tone(i);
    const s = this.slides[i];
    if (instant) return;
    gsap.fromTo(s.copy.children, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06, delay: 0.18, ease: 'power3.out', overwrite: true });
    gsap.fromTo([s.pill, s.sign], { opacity: 0 }, { opacity: 1, duration: 0.9, delay: 0.45, ease: 'power2.out', overwrite: true });
  }

  _tone(i) {
    const th = SHOW[i].theme, tone = th.startsWith('light') || th === 'warm' ? 'light' : 'dark';
    if (this.root.dataset.tone !== tone) this.root.dataset.tone = tone;
    const bt = this.open ? tone : '';
    if (document.body.dataset.tone !== bt) document.body.dataset.tone = bt;
  }

  _frame(now) {
    const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
    if (!this.open) return;
    this.frameTimes.push(now); if (this.frameTimes.length > 600) this.frameTimes.shift();
    // autoplay com barra de progresso na aba ativa
    if (this.autoplay && !this.hover) {
      this.auto += dt / this.AUTO_S;
      if (this.auto >= 1) { this.auto = 0; this.go((this.target + 1) % this.n, 1.4); }
    }
    this.tabs[this.active].style.setProperty('--prog', this.autoplay ? this.auto.toFixed(4) : 1);
    const m = this.mouse;
    m.sx += (m.x - m.sx) * (1 - Math.exp(-dt * 3)); m.sy += (m.y - m.sy) * (1 - Math.exp(-dt * 3));
    const vw = innerWidth, t = now / 1000;
    for (let i = 0; i < this.n; i++) {
      const s = this.slides[i], d = i - this.p;   // d<0: saiu pela esquerda; 0<d<1: entrando pela direita
      if (d <= -1 || d >= 1) { if (!s.hidden) { s.el.style.visibility = 'hidden'; s.hidden = true; } continue; }
      if (s.hidden) { s.el.style.visibility = ''; s.hidden = false; }
      s.el.style.zIndex = d > 0 ? 3 : 2;
      let ox, ix;
      if (d > 0) { ox = d * vw; ix = -d * vw * 0.72; }       // cortina: entra pela direita e revela o conteúdo
      else { ox = d * vw * 0.28; ix = 0; }                     // o painel que sai recua devagar
      s.el.style.transform = `translate3d(${ox.toFixed(1)}px,0,0)`;
      s.inner.style.transform = `translate3d(${ix.toFixed(1)}px,0,0)`;
      const a = Math.abs(d);
      const bob = Math.sin(t * 0.9 + i) * 5;
      s.name.style.transform = `translate3d(${(d * vw * 0.22 - m.sx * 10).toFixed(1)}px,${(-m.sy * 6).toFixed(1)}px,0)`;
      s.prod.style.transform = `translate3d(${(d * vw * 0.38 + m.sx * 18).toFixed(1)}px,${(m.sy * 10 + bob).toFixed(1)}px,0) scale(${(1 - a * 0.08).toFixed(4)})`;
      s.pill.style.transform = `translate3d(${(d * vw * 0.5 + m.sx * 26).toFixed(1)}px,${(m.sy * 14).toFixed(1)}px,0)`;
      s.tex.style.transform = `translate3d(${(-d * vw * 0.1 - m.sx * 6).toFixed(1)}px,0,0)`;
    }
    const near = Math.round(this.p);
    this._tone(clamp(near, 0, this.n - 1));
    if (near !== this.active && Math.abs(this.p - near) < 0.5) this._setActive(near);
    this.root.querySelector('.prev').disabled = this.target <= 0;
    this.root.querySelector('.next').disabled = this.target >= this.n - 1;
  }

  show() { this.open = true; this.last = performance.now(); document.body.dataset.tone = this.root.dataset.tone; this.fitNames(); }
  hide() { this.open = false; document.body.dataset.tone = ''; }

  // a vitrine vira uma "janela" (pílula) que pousa exatamente no espaço do produto na cena
  closeInto(rect, dur = 1.25) {
    const R = this.root, W = innerWidth, H = innerHeight;
    const [x0, y0, x1, y1] = rect;
    const rad = Math.min(x1 - x0, y1 - y0) / 2;
    const s = this.slides[this.active];
    return new Promise(res => {
      const o = { t: 0 };
      gsap.to(o, {
        t: 1, duration: dur, ease: 'expo.inOut',
        onUpdate: () => {
          const e = o.t;
          const top = y0 * e, right = (W - x1) * e, bottom = (H - y1) * e, left = x0 * e;
          R.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${(rad * e).toFixed(1)}px)`;
          s.copy.style.opacity = s.sign.style.opacity = s.pill.style.opacity = String(1 - Math.min(1, e * 2.2));
        },
        onComplete: () => {
          gsap.to(R, { opacity: 0, duration: 0.45, ease: 'power2.out', onComplete: () => { this.hide(); R.classList.add('gone'); res(); } });
        },
      });
    });
  }
  // pular: cortina sobe
  lift(dur = 0.9) {
    const R = this.root;
    return new Promise(res => {
      gsap.fromTo(R, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, {
        clipPath: 'inset(0px 0px 100% 0px round 0px)', duration: dur, ease: 'expo.inOut',
        onComplete: () => { this.hide(); R.classList.add('gone'); res(); },
      });
    });
  }
  reopen(i = this.active) {
    const R = this.root;
    R.classList.remove('gone'); R.style.opacity = 1;
    const s = this.slides[this.active]; s.copy.style.opacity = s.sign.style.opacity = s.pill.style.opacity = '';
    this.p = this.target = i; this.active = -1; this._setActive(i, true);
    this.show();
    return new Promise(res => gsap.fromTo(R, { clipPath: 'inset(100% 0px 0px 0px round 0px)' }, { clipPath: 'inset(0% 0px 0px 0px round 0px)', duration: 1, ease: 'expo.inOut', onComplete: res }));
  }
  fpsStats() {
    const t = this.frameTimes; const d = [];
    for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]);
    d.sort((a, b) => a - b);
    const q = p => d[Math.min(d.length - 1, Math.floor(d.length * p))];
    return { n: d.length, p50: q(0.5), p95: q(0.95), p99: q(0.99) };
  }
}
