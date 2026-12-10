import { reduced, isMobile, clamp, lerp } from './js/common.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const fmt = n => 'US$ ' + Math.round(n).toLocaleString('pt-BR');

/* ---------------- Lenis + ScrollTrigger ---------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
}
const scrollToEl = (target, opt = {}) => lenis ? lenis.scrollTo(target, { duration: 1.4, ...opt }) : (typeof target === 'number' ? window.scrollTo({ top: target, behavior: 'smooth' }) : document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' }));
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const h = a.getAttribute('href'); if (h.length < 2) return;
  const t = $(h); if (!t) return; e.preventDefault();
  if (a.dataset.tab) setTab(a.dataset.tab);
  $('#navLinks').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
  scrollToEl(t, { offset: h === '#coin' ? 0 : -10 });
}));

/* ---------------- SplitText manual (por linha) ---------------- */
function splitLines(el) {
  if (el.dataset.splitDone) return;
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map(w => `<span class="w" style="display:inline-block">${w}</span>`).join(' ');
  const ws = $$('.w', el); const lines = []; let lastTop = null;
  ws.forEach(w => { const t = w.offsetTop; if (lastTop === null || Math.abs(t - lastTop) > 4) { lines.push([]); lastTop = t; } lines[lines.length - 1].push(w.textContent); });
  el.innerHTML = lines.map(l => `<span class="ln"><span class="li">${l.join(' ')}</span></span>`).join('');
  el.classList.add('split-ready'); el.dataset.splitDone = '1';
}
function prepareSplits() { $$('[data-split]').forEach(splitLines); }

/* ---------------- contadores ---------------- */
function countUp(el, delay = 0) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: 1.8, delay, ease: 'power3.out', onUpdate: () => el.textContent = pre + o.v.toFixed(dec).replace('.', ',') + suf });
}

/* ---------------- cursor customizado + botões magnéticos ---------------- */
function initCursor() {
  if (!fine || reduced) return;
  document.body.classList.add('has-cursor');
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring'), lab = $('.c-ring span');
  const xd = gsap.quickTo(dot, 'x', { duration: .08 }), yd = gsap.quickTo(dot, 'y', { duration: .08 });
  const xr = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), yr = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
  addEventListener('pointermove', e => {
    xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
    const t = e.target.closest?.('a,button,input,[data-cursor]');
    const dc = e.target.closest?.('[data-cursor]');
    cur.classList.toggle('hov', !!t && !dc);
    cur.classList.toggle('lbl', !!dc && !e.target.closest('button,a'));
    if (dc) lab.textContent = dc.dataset.cursor;
    cur.classList.toggle('dark', !!e.target.closest('.coin-wrap,.cta-card,.yield-card,.card-night,.nav .btn,#loader'));
  }, { passive: true });
  // magnéticos
  $$('.mag').forEach(el => {
    const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
  // tilt nos cartões
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(el, { rotateY: x * 5, rotateX: -y * 5, transformPerspective: 900, duration: .5, ease: 'power3' }); });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: .8, ease: 'power3' }));
  });
}

/* ---------------- nav ---------------- */
function initNav() {
  const nav = $('#nav'); let lastY = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
    const y = s.scroll();
    nav.classList.toggle('solid', y > 60);
    nav.classList.toggle('hide', y > 600 && y > lastY + 4 && !$('#navLinks').classList.contains('open'));
    if (y < lastY - 4) nav.classList.remove('hide');
    lastY = y;
  } });
  $('#burger').addEventListener('click', e => { const b = e.currentTarget; const o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); $('#navLinks').classList.toggle('open', o); });
}

/* ---------------- seções: reveals ---------------- */
function initReveals() {
  $$('[data-split]').forEach(el => {
    if (el.closest('.hero')) return;
    const li = $$('.li', el); if (!li.length) return;
    if (reduced) return;
    gsap.set(li, { yPercent: 110 });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(li, { yPercent: 0, duration: 1.1, stagger: .09, ease: 'power4.out' }) });
  });
  if (reduced) return;
  $$('[data-fade]').forEach(el => { if (el.closest('.hero')) return; gsap.set(el, { y: 20, opacity: 0 }); ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(el, { y: 0, opacity: 1, duration: 1, ease: 'power3.out' }) }); });
  $$('[data-reveal]').forEach((el, i) => { gsap.set(el, { y: 60, opacity: 0 }); ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(el, { y: 0, opacity: 1, duration: 1.1, delay: (i % 3) * .1, ease: 'power3.out', clearProps: 'opacity' }) }); });
}

/* ---------------- cartões ---------------- */
function initCards() {
  $$('.cards [data-count]').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => countUp(el, .3) }));
  // liquidez
  const btn = $('#liqBtn'), fill = $('#liqFill'), note = $('#liqNote'), amt = $('#liqAmt');
  let busy = false;
  btn.addEventListener('click', () => {
    if (busy) return; busy = true; note.textContent = 'Liquidando on-chain…';
    gsap.fromTo(fill, { width: '0%' }, { width: '100%', duration: .9, ease: 'power2.inOut', onComplete: () => { note.textContent = '✓ Recebido em 0,9 s · sem taxas'; amt.textContent = '$12.400 → carteira'; setTimeout(() => { fill.style.width = '0%'; note.textContent = 'Pronto · sem carência'; amt.textContent = '$12.400'; busy = false; }, 2200); } });
  });
  // interruptores automáticos
  const sw = $$('.auto .sw'); let k = 0;
  ScrollTrigger.create({ trigger: '.auto', start: 'top 90%', once: true, onEnter: () => sw.forEach((s, i) => setTimeout(() => s.classList.add('on'), 500 + i * 380)) });
  setInterval(() => { const s = sw[k++ % sw.length]; s.classList.remove('on'); setTimeout(() => s.classList.add('on'), 500); }, 3200);
}

/* ---------------- use cases + templo ---------------- */
const UC = {
  business: { t: 'Negócios', d: 'Aumente o engajamento oferecendo o USD Bloom, uma stablecoin segura lastreada em moeda fiduciária e com alto rendimento, para seus clientes ganharem sem esforço na sua plataforma.', m: [['+34%', 'retenção'], ['8,4%', 'APY ao usuário'], ['2 dias', 'para integrar']], tint: '#c8c2f6' },
  developers: { t: 'Desenvolvedores', d: 'Um ERC-20 limpo com saldo que rende sozinho. Encaixe no seu app DeFi com poucas linhas de código e deixe a valorização acontecer de forma nativa.', m: [['1 chamada', 'para depositar'], ['100%', 'componível'], ['5', 'redes']], tint: '#b7cbf5' },
  treasuries: { t: 'Tesourarias', d: 'Estacione o caixa operacional on-chain com liquidez diária e reservas transparentes. Renda sobre o capital parado sem abrir mão do acesso instantâneo.', m: [['D+0', 'resgate'], ['Tempo real', 'prova de reservas'], ['R$ 0', 'mínimo']], tint: '#dcc3f2' },
};
let temple = null, curTab = 'business';
const CODE = `<span class="c">// deposite e renda</span>
<span class="k">import</span> { bloom } <span class="k">from</span> <span class="s">'@bloomfi/sdk'</span>

<span class="k">await</span> bloom.deposit({
  amount: <span class="s">'2500'</span>,
  autoCompound: <span class="k">true</span>
})`;
function setTab(k, animate = true) {
  if (!UC[k] || (k === curTab && animate)) return; curTab = k;
  const d = UC[k], card = $('#ucCard');
  $$('.uc-tabs button').forEach(b => { const on = b.dataset.tab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const apply = () => {
    $('#ucTitle').textContent = d.t; $('#ucDesc').textContent = d.d;
    $('#ucMetrics').innerHTML = d.m.map(([b, s]) => `<li><b>${b}</b>${s}</li>`).join('');
    card.dataset.t = k;
  };
  temple?.setTint(d.tint);
  if (!animate || reduced) { apply(); return; }
  gsap.to('#ucText>*', { y: -14, opacity: 0, duration: .25, stagger: .03, onComplete: () => { apply(); gsap.fromTo('#ucText>*', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .06, ease: 'power3.out' }); } });
}
function initUseCases() {
  $('#ucCode').innerHTML = CODE;
  $$('.uc-tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  curTab = ''; setTab('business', false); curTab = 'business';
  window.__setTab = setTab;
}

/* ---------------- calculadora ---------------- */
function initYield() {
  const APY = 0.084, BANK = 0.004;
  const inAmt = $('#inAmt'), inTerm = $('#inTerm'), cv = $('#yChart'), ctx = cv.getContext('2d');
  const st = { t: 0, bal: 0, earn: 0, bank: 0 };
  let W = 0, H = 0, dpr = 1, anim = null;
  const val = (P, m, r) => P * Math.pow(1 + r / 12, m);
  const setP = el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%');
  function size() { const r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; draw(); }
  function petals(x, y, R, rot, n, col, col2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i / n * Math.PI * 2); const g = ctx.createLinearGradient(0, 0, 0, -R); g.addColorStop(0, col2); g.addColorStop(1, col); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -R * .55, R * .22, R * .55, 0, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#f4c98a'; ctx.beginPath(); ctx.arc(0, 0, R * .2, 0, 7); ctx.fill(); ctx.restore();
  }
  function draw() {
    if (!W) return;
    const P = +inAmt.value, M = +inTerm.value;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const padL = 24, padR = 44, padT = 70, padB = 46, cw = W - padL - padR, ch = H - padT - padB;
    const maxV = val(P, M, APY) * 1.08, minV = P * .96;
    const X = m => padL + (m / M) * cw, Y = v => padT + ch - ((v - minV) / (maxV - minV)) * ch;
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.font = '11px "Plus Jakarta Sans",sans-serif';
    for (let i = 0; i <= 4; i++) { const y = padT + ch * i / 4; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR + 10, y); ctx.stroke(); }
    const step = M <= 12 ? 2 : M <= 36 ? 6 : 12;
    for (let m = 0; m <= M; m += step) { ctx.fillText(m === 0 ? '0' : m + 'm', X(m) - 6, H - 20); }
    // principal
    ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(padL, Y(P)); ctx.lineTo(W - padR + 10, Y(P)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillText('principal', padL, Y(P) + 15);
    const T = st.t, mEnd = M * T;
    // poupança
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const m = M * i / 60; if (m > mEnd) break; const x = X(m), y = Y(val(P, m, BANK)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    // área
    const pts = []; const N = 90;
    for (let i = 0; i <= N; i++) { const m = M * i / N; if (m > mEnd + 1e-6) break; pts.push([X(m), Y(val(P, m, APY)), m]); }
    if (pts.length > 1) {
      const g = ctx.createLinearGradient(0, padT, 0, padT + ch); g.addColorStop(0, 'rgba(157,140,255,.38)'); g.addColorStop(1, 'rgba(157,140,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(pts[0][0], padT + ch); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(pts[pts.length - 1][0], padT + ch); ctx.closePath(); ctx.fill();
      // caule
      const lg = ctx.createLinearGradient(padL, 0, W - padR, 0); lg.addColorStop(0, '#6f5bd6'); lg.addColorStop(1, '#d8cfff');
      ctx.strokeStyle = lg; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
      // folhas
      const nL = Math.max(4, Math.min(14, Math.round(M / 4)));
      for (let i = 1; i < nL; i++) {
        const m = M * i / nL; if (m > mEnd) break; const x = X(m), y = Y(val(P, m, APY)); const grow = clamp((mEnd - m) / (M * .12), 0, 1); const side = i % 2 ? -1 : 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(side * -0.9 - 0.2); ctx.scale(grow, grow);
        const lgrad = ctx.createLinearGradient(0, 0, 0, -26); lgrad.addColorStop(0, '#7b67e0'); lgrad.addColorStop(1, '#c9bdff');
        ctx.fillStyle = lgrad; ctx.beginPath(); ctx.ellipse(0, -13, 6.5, 14, 0, 0, 7); ctx.fill(); ctx.restore();
        // botão de flor pequeno a cada 3 folhas
        if (i % 3 === 0) petals(x, y - 6, 7 * grow, i, 6, '#d8cfff', '#8d79f2');
      }
      // flor principal
      const [hx, hy] = pts[pts.length - 1]; const R = 8 + 26 * T;
      ctx.shadowColor = 'rgba(157,140,255,.9)'; ctx.shadowBlur = 24;
      petals(hx, hy, R, T * 1.6, 8, '#e9e3ff', '#8d79f2'); ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff'; ctx.font = '600 12px "Plus Jakarta Sans",sans-serif'; ctx.textAlign = 'right'; ctx.fillText('+' + fmt(val(P, mEnd, APY) - P), Math.min(hx + 4, W - 10), Math.max(hy - R - 10, 62)); ctx.textAlign = 'left';
    }
    $('#yTag').textContent = 'Mês ' + Math.round(mEnd);
  }
  function update(initial) {
    const P = +inAmt.value, M = +inTerm.value;
    setP(inAmt); setP(inTerm);
    $('#outAmt').textContent = fmt(P); $('#outTerm').textContent = M >= 12 ? (M / 12).toFixed(M % 12 ? 1 : 0).replace('.0', '').replace('.', ',') + (M === 12 ? ' ano' : ' anos') + (M % 12 ? ` (${M}m)` : '') : M + (M === 1 ? ' mês' : ' meses');
    const tb = val(P, M, APY), te = tb - P, tk = val(P, M, BANK);
    gsap.killTweensOf(st);
    gsap.to(st, { bal: tb, earn: te, bank: tk, duration: 1.1, ease: 'power3.out', onUpdate: () => { $('#rBal').textContent = fmt(st.bal); $('#rEarn').textContent = '+' + fmt(st.earn); $('#rBank').textContent = fmt(st.bank); } });
    st.t = 0; gsap.to(st, { t: 1, duration: reduced ? .01 : 1.6, ease: 'power2.inOut', onUpdate: draw });
  }
  inAmt.addEventListener('input', () => update()); inTerm.addEventListener('input', () => update());
  new ResizeObserver(size).observe(cv.parentElement);
  setP(inAmt); setP(inTerm);
  ScrollTrigger.create({ trigger: '.yield-card', start: 'top 75%', once: true, onEnter: () => update(true) });
  window.__yield = update;
}

/* ---------------- roadmap / faq / cta ---------------- */
function initRoadmap() {
  const items = $$('.tl-item');
  const vertical = matchMedia('(max-width:1000px)').matches;
  const fill = $('#tlFill');
  ScrollTrigger.create({ trigger: '#tl', start: 'top 80%', end: 'bottom 60%', scrub: .6, onUpdate: s => {
    gsap.set(fill, { scaleX: s.progress });
    items.forEach((it, i) => it.classList.toggle('lit', s.progress >= i / items.length - .02 || it.classList.contains('done') && s.progress > i / items.length - .05));
  } });
  if (!reduced) gsap.from(items, { y: 40, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '#tl', start: 'top 85%', once: true } });
}
function initFaq() {
  $$('.acc-i>button').forEach(b => b.addEventListener('click', () => {
    const it = b.parentElement, open = !it.classList.contains('open');
    $$('.acc-i').forEach(x => x.classList.remove('open')); it.classList.toggle('open', open);
    setTimeout(() => ScrollTrigger.refresh(), 600);
  }));
}
function initCta() {
  const f = $('#mailForm'), msg = $('#mailMsg');
  f.addEventListener('submit', e => {
    e.preventDefault(); const v = $('#mailIn').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { msg.textContent = 'Informe um e-mail válido.'; gsap.fromTo(f, { x: -8 }, { x: 0, duration: .6, ease: 'elastic.out(1,.3)' }); return; }
    msg.textContent = '✓ Você está na lista: uma semente foi plantada. (Apenas demonstração, nada foi enviado.)'; f.reset();
  });
  const card = $('#ctaCard');
  if (fine && !reduced) card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to('.o1', { x: x * 80, y: y * 60, duration: 1.2 }); gsap.to('.o2', { x: -x * 100, y: -y * 70, duration: 1.2 }); gsap.to('.o3', { x: x * 140, duration: 1.4 }); });
}

/* ---------------- 3D ---------------- */
let hero = null, coin = null, coinST = null;
async function init3D() {
  const set = {};
  try { const { initHero } = await import('./js/hero.js'); hero = initHero($('#heroCanvas'), $('#heroCard')); } catch (e) { console.error('hero3d', e); }
  try { const { initCoin } = await import('./js/coin.js'); coin = initCoin($('#coinCanvas'), $('#coinWrap')); } catch (e) { console.error('coin3d', e); }
  try { const { initTemple } = await import('./js/temple.js'); temple = initTemple($('#templeCanvas'), $('#ucCard')); } catch (e) { console.error('temple3d', e); }
  window.__3d = { hero, coin, temple };
}
function initCoinScroll() {
  if (!coin) return;
  const prog = $('#coinProg'), tx = $('#coinToggleTx');
  coinST = ScrollTrigger.create({
    trigger: '#coin', start: 'top top', end: '+=' + (isMobile ? 220 : 260) + '%', pin: true, scrub: true, anticipatePin: 1,
    onUpdate: s => { coin.setProgress(s.progress); gsap.set(prog, { scaleX: s.progress }); tx.textContent = s.progress > .5 ? 'Montar' : 'Desmontar'; },
  });
  window.__coinST = coinST;
  $('#coinToggle').addEventListener('click', () => {
    const open = coinST.progress > .5;
    const y = coinST.start + (coinST.end - coinST.start) * (open ? 0.02 : 0.92);
    lenis ? lenis.scrollTo(y, { duration: 1.8, easing: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }) : window.scrollTo({ top: y, behavior: 'smooth' });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') coin.select(null); });
}

/* ---------------- loader + intro ---------------- */
async function boot() {
  const num = $('#ldNum'); const prog = { v: 0 };
  const tl = gsap.to(prog, { v: 90, duration: 2.2, ease: 'power1.out', onUpdate: () => num.textContent = Math.round(prog.v) });
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]); } catch (e) {}
  prepareSplits();
  await init3D();
  initCursor(); initNav(); initCards(); initUseCases(); initYield(); initRoadmap(); initFaq(); initCta();
  initReveals(); initCoinScroll();
  $$('[data-count]').forEach(el => { if (el.closest('.hero')) el.textContent = (el.dataset.pre || '') + '0' + (el.dataset.suf || ''); });
  tl.kill();
  await new Promise(r => gsap.to(prog, { v: 100, duration: .5, ease: 'power2.out', onUpdate: () => num.textContent = Math.round(prog.v), onComplete: r }));
  await new Promise(r => setTimeout(r, reduced ? 50 : 350));
  const L = $('#loader');
  document.body.classList.remove('is-loading');
  const heroLi = $$('.hero-title .li');
  gsap.set(heroLi, { yPercent: 115 });
  gsap.set('.hero-ui [data-fade],.hero-hint,.hero-stats,.nav', { opacity: 0, y: 24 });
  const intro = hero?.intro || { v: 1 };
  intro.v = 0;
  const t = gsap.timeline({ defaults: { ease: 'power4.out' } });
  t.to(L, { yPercent: -100, duration: 1.1, ease: 'power4.inOut' })
    .to(intro, { v: 1, duration: 2.6, ease: 'power3.out' }, 0.1)
    .to(heroLi, { yPercent: 0, duration: 1.3, stagger: .12 }, .55)
    .to('.hero-ui [data-fade]', { opacity: 1, y: 0, duration: 1, stagger: .12 }, .95)
    .to('.hero-hint,.hero-stats', { opacity: 1, y: 0, duration: 1 }, 1.3)
    .to('.nav', { opacity: 1, y: 0, duration: 1, clearProps: 'transform,opacity' }, .9)
    .add(() => { $$('.hero [data-count]').forEach(el => countUp(el)); L.remove(); ScrollTrigger.refresh(); }, 1.1);
  window.__ready = true;
  addEventListener('resize', () => ScrollTrigger.refresh());
}
boot().catch(e => { console.error('boot', e); document.body.classList.remove('is-loading'); $('#loader')?.remove(); $$('[data-split]').forEach(el => el.classList.add('split-ready')); });
