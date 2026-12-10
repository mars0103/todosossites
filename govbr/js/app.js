/* Govinho: atendimento lúdico do conceito gov.br fácil. Vanilla JS. Sem coleta de dados: só localStorage de preferências/progresso. */
(function () {
  const G = window.GOV, S = window.GOVSEARCH, ART = window.GOVART, GV = window.GOVINHO;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('govc:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('govc:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M5 12.5l5 5 9-10.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="M14.6 9.3c-.6-.8-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2s1 1.7 2.7 2c1.7.3 2.7.9 2.7 2.1s-1.1 2-2.7 2c-1.2 0-2.2-.5-2.8-1.4M12 6v2M12 16v2"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    building: '<path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6M4 21h16"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>', bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    plane: '<path d="M3 11l18-8-8 18-2-8z"/><path d="M11 13l10-10"/>', car: '<path d="M5 16V12l2-5h10l2 5v4M3 16h18M7 16v2M17 16v2"/><circle cx="8" cy="13" r=".8"/><circle cx="16" cy="13" r=".8"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>', umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3M3 12v5c0 1.7 2.7 3 6 3 3.3 0 6-1.3 6-3M21 12c0 1.7-2.7 3-6 3s-6-1.3-6-3 2.7-3 6-3 6 1.3 6 3z"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-2 5.5-2 6 0M15 10h3M15 14h3"/>', store: '<path d="M4 9l1-5h14l1 5a3 3 0 0 1-5.3 2 3 3 0 0 1-5.4 0A3 3 0 0 1 4 9zM5 12v8h14v-8"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>', scroll: '<path d="M7 3h10a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-1h3"/><path d="M5 17V5a2 2 0 0 1 2-2M10 8h6M10 12h6"/>',
    phone: '<path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.7l-5.4 3 1.2-6.1L3.3 9.4l6.1-.8z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', ticket: '<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4v0a2 2 0 0 0 0-4V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 17v.5"/>', play: '<path d="M7 4l13 8-13 8z"/>'
  };
  const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.file}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svc = (id) => S.svcById(id), sit = (id) => S.sitById(id);
  const domain = (u) => { try { return new URL(u).hostname; } catch (e) { return u; } };
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); };
  const authOk = () => { try { const o = JSON.parse(sessionStorage.getItem('govc:sess')); return !!o && o.exp > Date.now(); } catch (e) { return false; } };
  const first = (t) => (t.match(/^[^.!?]+[.!?]/) || [t])[0];
  const pad = (n) => String(n).padStart(3, '0');

  /* ---------- som sintético (desligado por padrão) ---------- */
  const SND = {
    on: store.get('snd', false), ctx: null,
    ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
    tone(f, t0, d, type = 'sine', g = 0.08) { const c = this.ensure(); if (!c) return; const o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.value = f; const t = c.currentTime + t0; gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(gn); gn.connect(c.destination); o.start(t); o.stop(t + d + 0.05); },
    noise(t0, d, g = 0.05) { const c = this.ensure(); if (!c) return; const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = c.createBufferSource(), gn = c.createGain(); gn.gain.value = g; s.buffer = b; s.connect(gn); gn.connect(c.destination); s.start(c.currentTime + t0); },
    play(k) {
      if (!this.on) return;
      const m = { tap: () => this.tone(660, 0, 0.07, 'sine', 0.06), pop: () => { this.tone(420, 0, 0.09, 'sine', 0.07); this.tone(640, 0.05, 0.09, 'sine', 0.06); }, print: () => { for (let i = 0; i < 6; i++) this.tone(1100 + (i % 2) * 200, i * 0.07, 0.04, 'square', 0.025); this.noise(0, 0.4, 0.02); }, stamp: () => { this.tone(95, 0, 0.2, 'sine', 0.2); this.noise(0, 0.07, 0.07); }, star: () => { this.tone(988, 0, 0.1, 'triangle', 0.07); this.tone(1319, 0.08, 0.14, 'triangle', 0.06); }, win: () => [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.11, 0.3, 'triangle', 0.09)) };
      try { (m[k] || (() => {}))(); } catch (e) { /* ignore */ }
    }
  };
  const sndBtn = $('#snd');
  const applySnd = () => { sndBtn.setAttribute('aria-pressed', SND.on); sndBtn.setAttribute('aria-label', SND.on ? 'Som ligado' : 'Som desligado'); sndBtn.classList.toggle('is-on', SND.on); };
  sndBtn.addEventListener('click', () => { SND.on = !SND.on; store.set('snd', SND.on); applySnd(); if (SND.on) { SND.ensure(); SND.play('pop'); } toast(SND.on ? 'Som ligado' : 'Som desligado'); });
  applySnd();

  /* ---------- confete ---------- */
  function confetti(x, y, count) {
    if (reduce) return;
    const cv = $('#confetti'); cv.width = innerWidth; cv.height = innerHeight; const c = cv.getContext('2d');
    const cols = ['#1351B4', '#FFCD07', '#168821', '#E52207', '#6C9BEA', '#fff'];
    const ps = Array.from({ length: count || 130 }, () => ({ x: x ?? innerWidth / 2, y: y ?? innerHeight * 0.4, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }));
    let t0 = performance.now();
    (function f(t) {
      const dt = Math.min(2, (t - t0) / 16.7); t0 = t; c.clearRect(0, 0, cv.width, cv.height); let alive = 0;
      ps.forEach((p) => { p.vy += 0.35 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.vx *= 0.995; if (p.y < cv.height + 20) { alive++; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); c.restore(); } });
      if (alive) requestAnimationFrame(f); else c.clearRect(0, 0, cv.width, cv.height);
    })(t0);
  }

  /* ---------- digitação em balão ---------- */
  async function typeInto(el, text, ref) {
    const tok = (ref.t = (ref.t || 0) + 1); el.textContent = '';
    const w = text.split(' ');
    for (let i = 0; i < w.length; i++) { if (ref.t !== tok) return false; el.textContent += (i ? ' ' : '') + w[i]; if (!reduce) await sleep(26); }
    return ref.t === tok;
  }

  /* ---------- dicas "você sabia?" (todas tiradas das fichas conferidas) ---------- */
  const DICA = { passaporte: 'Menores de 12 anos não precisam ir retirar o passaporte.', cnh: 'A CNH Digital vale igual à de papel.', ctps: 'A carteira de papel ainda comprova vínculos antigos.', seguro: 'O pedido leva só uns 5 minutos.', aposentadoria: 'O pedido é feito 100% pela internet.', ir: 'Existe serviço para restituição não resgatada no banco.', cpf: 'Consultar o CPF é grátis.', mei: 'A inscrição funciona 24 horas por dia.', bolsa: 'Quem cobra para incluir sua família é golpe.', certidao: 'Em regra, o registro do bebê vai até 15 dias.' };
  const onlineLabel = (s) => (s.id === 'passaporte' ? 'Online + presencial' : /^(Não|Só)/.test(s.onde.presencial) ? 'Online' : 'Online ou presencial');
  const docIcon = (t) => { const x = S.norm(t); return /conta gov/.test(x) ? 'user' : /celular|app/.test(x) ? 'phone' : /comprovant|requerimento|extrato|certid|dados/.test(x) ? 'file' : /cpf|identific|rg|cin|cnh|documento/.test(x) ? 'id' : 'file'; };
  const shortDoc = (t) => { const x = t.replace(/\s*\(.*?\)/g, ''); return x.length > 58 ? x.slice(0, 55) + '…' : x; };

  /* ---------- navegação com elemento compartilhado ---------- */
  let lastHash = null;
  function go(href, srcEl) {
    if (!href.startsWith('#')) { location.href = href; return; }
    if (href === location.hash) return;
    if (!document.startViewTransition || reduce) { location.hash = href; return; }
    $$('[style*="view-transition-name"]').forEach((e) => { if (!e.hasAttribute('data-vt-target')) e.style.viewTransitionName = ''; });
    if (srcEl) srcEl.style.viewTransitionName = 'vt-hero';
    const t = document.startViewTransition(() => { location.hash = href; lastHash = href; renderRoute(true); });
    t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
    t.finished.catch(() => {}).finally(() => { $$('[style*="view-transition-name"]').forEach((e) => { if (!e.hasAttribute('data-vt-target')) e.style.viewTransitionName = ''; }); });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-vt]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); go(a.getAttribute('href'), a.closest('[data-vt-src]') || a);
  });
  window.addEventListener('hashchange', () => { if (location.hash === lastHash) return; renderRoute(false); });

  /* ---------- acessibilidade ---------- */
  const root = document.documentElement;
  let fs = store.get('fs', 0);
  const applyFs = () => root.setAttribute('data-fs', String(fs));
  $('#fs-plus').addEventListener('click', () => { fs = Math.min(3, fs + 1); store.set('fs', fs); applyFs(); });
  $('#fs-minus').addEventListener('click', () => { fs = Math.max(-1, fs - 1); store.set('fs', fs); applyFs(); });
  const hcBtn = $('#hc');
  const applyHc = (on) => { root.setAttribute('data-hc', on ? '1' : '0'); hcBtn.setAttribute('aria-pressed', on); };
  hcBtn.addEventListener('click', () => { const on = root.getAttribute('data-hc') !== '1'; applyHc(on); store.set('hc', on); });
  applyFs(); applyHc(store.get('hc', false));

  let io;
  function reveal() {
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    $$('.rv', main).forEach((el) => io.observe(el));
  }

  /* =====================================================================
     HOME: balcão de atendimento com o Govinho
     ===================================================================== */
  const CARDS = [
    { id: 'docs', label: 'Documentos', icon: 'id', bg: '#DBE8FB', fg: '#1351B4' },
    { id: 'work', label: 'Trabalho', icon: 'briefcase', bg: '#E3F5E1', fg: '#0F6B18' },
    { id: 'family', label: 'Família', icon: 'heart', bg: '#FFF3BF', fg: '#8A6500' },
    { id: 'biz', label: 'Negócio', icon: 'store', bg: '#EAF2FF', fg: '#0C326F' },
    { id: 'retire', label: 'Aposentadoria', icon: 'sun', bg: '#F0F2F6', fg: '#071D41' },
    { id: 'scam', label: 'Golpe!', icon: 'shield', bg: '#FDE0DB', fg: '#C41D05' }
  ];

  function sceneBack() {
    return `<svg class="sc-back" viewBox="0 0 1120 430" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="1120" height="430" rx="40" fill="#E8F0FD"/>
      <circle cx="560" cy="150" r="190" fill="#F3F7FE"/><circle cx="980" cy="330" r="110" fill="#DDEAFB"/><circle cx="150" cy="330" r="70" fill="#FFF3BF" opacity=".7"/>
      <path d="M130 0v62M270 0v62" stroke="#8A93A3" stroke-width="3"/>
      <g class="sc-sign"><rect x="86" y="62" width="228" height="54" rx="14" fill="#168821"/><rect x="86" y="62" width="228" height="8" rx="4" fill="#0F6B18"/><text x="200" y="98" text-anchor="middle" font-family="Rawline,sans-serif" font-weight="800" font-size="22" letter-spacing="3" fill="#fff">ATENDIMENTO</text></g>
      <g class="sc-clock"><circle cx="200" cy="208" r="46" fill="#fff" stroke="#071D41" stroke-width="6"/><g stroke="#8A93A3" stroke-width="3" stroke-linecap="round"><path d="M200 172v7M200 237v7M164 208h7M229 208h7"/></g><path id="clk-h" d="M200 208v-22" stroke="#071D41" stroke-width="6" stroke-linecap="round" style="transform-origin:200px 208px"/><path id="clk-m" d="M200 208v-32" stroke="#1351B4" stroke-width="4" stroke-linecap="round" style="transform-origin:200px 208px"/><circle cx="200" cy="208" r="5" fill="#FFCD07"/></g>
      
    </svg>`;
  }
  function sceneFront() {
    return `<svg class="sc-front" viewBox="0 0 1120 210" aria-hidden="true" preserveAspectRatio="none">
      <g class="sc-plant"><path d="M122 62q-36-6-40-44 30 6 40 44zM140 56q-6-40 24-52 6 34-24 52zM130 60q-18-26-6-52 18 22 6 52z" fill="#168821"/><path d="M110 60h44l-6 32h-32z" fill="#C98F00"/></g>
      <g class="sc-bell"><path d="M818 90a22 22 0 0 1 44 0z" fill="#FFCD07"/><rect x="812" y="88" width="56" height="6" rx="3" fill="#C98F00"/><circle cx="840" cy="62" r="5" fill="#C98F00"/></g>
      <g><rect x="930" y="44" width="130" height="54" rx="12" fill="#071D41"/><rect x="946" y="62" width="98" height="9" rx="4.500" fill="#000"/><circle cx="1046" cy="56" r="4" fill="#4CD964"/><text x="946" y="88" font-family="Rawline,sans-serif" font-weight="700" font-size="11" letter-spacing="2" fill="#9fb4d8">SENHAS</text></g>
      <path d="M0 96h1120v22H0z" fill="#fff"/><rect x="0" y="116" width="1120" height="94" fill="#1351B4"/><rect x="0" y="116" width="1120" height="7" fill="#FFCD07"/>
      <g stroke="#1A5CC4" stroke-width="3"><path d="M280 123v87M560 123v87M840 123v87"/></g>
      <rect x="0" y="92" width="1120" height="6" fill="#D5DEEC"/>
    </svg>`;
  }
  function Home() {
    return `<section class="stage" id="stage">
      <div class="scene" id="scene">
        ${sceneBack()}
        <div class="led" aria-label="Painel de senhas"><small>SENHA</small><b id="led-n">042</b></div>
        <div class="gov-wrap" id="gov-wrap" style="left:50%"><div class="gov-big" id="gov-big"></div>
          <div class="bubble" id="bubble" role="status" aria-live="polite"><span id="bubble-t">Oi! O que você veio resolver hoje?</span><em class="bubble-tip" id="bubble-tip" hidden></em></div></div>
        ${sceneFront()}
        <div class="slip" id="slip" aria-hidden="true"><small>SENHA</small><b id="slip-n">043</b></div>
      </div>
      <div class="stage-ui" id="stage-ui" aria-label="Opções"></div>
      <form class="talk" id="talk" autocomplete="off">
        <input id="talk-in" type="text" maxlength="160" aria-label="Fale com o Govinho" placeholder="Ou escreva aqui. Ex.: perdi minha CNH">
        <button type="button" class="mic" id="talk-mic" aria-label="Falar em vez de digitar" hidden>${ic('mic')}</button>
        <button type="submit" class="go" aria-label="Enviar">${ic('arrow')}</button>
      </form>
    </section>`;
  }
  function bindHome() {
    GV.setHome(true);
    const svg = GV.mk($('#gov-big')), wrap = $('#gov-wrap'), bub = $('#bubble'), bt = $('#bubble-t'), tip = $('#bubble-tip'), ui = $('#stage-ui'), led = $('#led-n'), slip = $('#slip'), slipN = $('#slip-n'), inp = $('#talk-in');
    let ticketNo = 42; const ref = {}; let lastText = bt.textContent, X = 50;
    const mood = (m, prop) => { svg.dataset.state = m; if (prop !== undefined) svg.dataset.prop = prop; };
    const clockTick = () => { const d = new Date(); const h = $('#clk-h'), m = $('#clk-m'); if (h) { h.style.transform = `rotate(${(d.getHours() % 12) * 30 + d.getMinutes() / 2}deg)`; m.style.transform = `rotate(${d.getMinutes() * 6}deg)`; } };
    clockTick(); const clk = setInterval(() => { if (!$('#clk-h')) clearInterval(clk); else clockTick(); }, 20000);
    async function say(text, o = {}) {
      bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); tip.hidden = true; lastText = text;
      mood(o.mood || 'talk', o.prop);
      const ok = await typeInto(bt, text, ref); if (!ok) return;
      mood(o.after || 'idle'); if (o.tip) { tip.textContent = 'Você sabia? ' + o.tip; tip.hidden = false; }
    }
    function walk(x) { X = x; wrap.style.left = x + '%'; svg.classList.add('walk'); setTimeout(() => svg.classList.remove('walk'), reduce ? 0 : 900); bub.dataset.side = x > 56 ? 'l' : 'r'; }
    function jump() { svg.classList.remove('jump'); void svg.getBoundingClientRect(); svg.classList.add('jump'); SND.play('pop'); }
    function cards() {
      ui.innerHTML = `<div class="cards">${CARDS.map((c, i) => `<button type="button" class="card6" data-id="${c.id}" style="--bg:${c.bg};--fg:${c.fg};--d:${i * 60}ms"><span class="ci">${ic(c.icon)}</span><b>${c.label}</b></button>`).join('')}</div>`;
      $$('.card6', ui).forEach((b, i) => b.addEventListener('click', () => { SND.play('tap'); jump(); walk(36 + i * 5.6); node(b.dataset.id); }));
    }
    function choices(items, o = {}) {
      ui.innerHTML = `<div class="choices n${items.length}">${items.map((c, i) => `<button type="button" class="chc" style="--d:${i * 70}ms"><span class="ci">${ic(c.icon || 'check')}</span><b>${esc(c.label)}</b></button>`).join('')}</div><button type="button" class="backb">${ic('undo')} Voltar</button>`;
      $$('.chc', ui).forEach((b, i) => b.addEventListener('click', () => { SND.play('tap'); jump(); items[i].run(); }));
      $('.backb', ui).addEventListener('click', () => { SND.play('tap'); walk(50); mood('idle', ''); say('Certo! O que mais?', { mood: 'happy' }); cards(); });
      const f = $('.chc', ui); if (f && o.focus !== false) f.focus({ preventScroll: true });
    }
    async function ask(q, items, prop) { mood('think', prop); await say(q, { prop }); choices(items); }
    const svcT = (id, tipText, marks) => ticket({ kind: 'svc', id, tip: tipText });
    const sitT = (id, tipText, marks) => ticket({ kind: 'sit', id, tip: tipText, marks });
    const NODES = {
      docs: () => ask('Qual documento?', [
        { label: 'CNH', icon: 'car', run: () => flowCnh() }, { label: 'Passaporte', icon: 'plane', run: () => svcT('passaporte', DICA.passaporte) }, { label: 'CPF', icon: 'id', run: () => svcT('cpf', DICA.cpf) },
        { label: 'Certidão', icon: 'scroll', run: () => svcT('certidao', DICA.certidao) }, { label: 'Imposto de Renda', icon: 'coins', run: () => svcT('ir', DICA.ir) }, { label: 'Perdi vários', icon: 'alert', run: () => sitT('documentos', 'Comece protegendo seus dados: cuidado com golpes de 2ª via.') }], 'glasses'),
      work: () => ask('O que aconteceu?', [
        { label: 'Perdi o emprego', icon: 'alert', run: () => flowEmprego() }, { label: 'Carteira de Trabalho', icon: 'briefcase', run: () => svcT('ctps', DICA.ctps) }, { label: 'Seguro-desemprego', icon: 'umbrella', run: () => svcT('seguro', DICA.seguro) }], 'clip'),
      family: () => ask('Qual momento?', [
        { label: 'Meu filho nasceu', icon: 'heart', run: () => flowFilho() }, { label: 'Bolsa Família', icon: 'coins', run: () => svcT('bolsa', DICA.bolsa) }, { label: 'Certidão', icon: 'scroll', run: () => svcT('certidao', DICA.certidao) }], 'clip'),
      biz: () => ask('Vamos abrir um negócio?', [
        { label: 'Abrir MEI', icon: 'store', run: () => svcT('mei', DICA.mei) }, { label: 'Meu plano completo', icon: 'route', run: () => sitT('negocio', 'Primeiro veja se o seu negócio cabe no MEI.') }, { label: 'CPF em dia?', icon: 'id', run: () => svcT('cpf', DICA.cpf) }], 'clip'),
      retire: () => ask('Aposentadoria?', [
        { label: 'Quero me aposentar', icon: 'sun', run: () => sitT('aposentar', 'Confira o seu extrato (CNIS) antes de pedir.') }, { label: 'Pedido por idade', icon: 'file', run: () => svcT('aposentadoria', DICA.aposentadoria) }], 'glasses'),
      scam: async () => { mood('worry', ''); await say('Golpe! Vem, eu te mostro.', { mood: 'worry', after: 'worry' }); await sleep(700); go('#/golpes', $('.card6[data-id="scam"]')); }
    };
    function node(id) { NODES[id](); }
    /* fluxos guiados curtos */
    function flowCnh() {
      const q2 = () => ask('Tinha a CNH Digital no celular?', [
        { label: 'Sim', icon: 'check', run: () => svcT('cnh', 'A CNH Digital vale igual à de papel, segundo a página oficial.') },
        { label: 'Não', icon: 'x', run: () => svcT('cnh', 'A 2ª via é no Detran do seu estado. As taxas variam: confira.') }], 'glasses');
      return ask('Sua CNH estava na validade?', [
        { label: 'Sim', icon: 'check', run: q2 }, { label: 'Já venceu', icon: 'clock', run: () => svcT('cnh', 'Venceu? O caminho costuma ser renovar no Detran. Confira.') }, { label: 'Não sei', icon: 'question', run: () => svcT('cnh', 'Veja a validade no app CNH do Brasil ou no Detran.') }], 'glasses');
    }
    function flowFilho() {
      const q2 = (reg) => ask('A renda da família é baixa?', ['Sim', 'Não', 'Não sei'].map((l, i) => ({ label: l, icon: ['check', 'x', 'question'][i], run: () => sitT('filho', reg ? (i === 0 ? 'O Cadastro Único é feito no CRAS da sua cidade.' : 'Tudo certo com o registro. Veja o resto do plano.') : 'Registro do bebê: em regra até 15 dias. Confirme no cartório.', reg ? [1] : []) })), 'clip');
      mood('happy'); return ask('Parabéns! O bebê já foi registrado?', [{ label: 'Já registrei', icon: 'check', run: () => q2(true) }, { label: 'Ainda não', icon: 'clock', run: () => q2(false) }], 'clip');
    }
    function flowEmprego() {
      const q2 = () => ask('Há quanto tempo foi a demissão?', [
        { label: 'Menos de 7 dias', icon: 'clock', run: () => svcT('seguro', 'O pedido abre no 7º dia. Guarde o requerimento.') },
        { label: '7 a 120 dias', icon: 'check', run: () => svcT('seguro', 'Você está na janela indicada pelo gov.br. Confira o seu caso.') },
        { label: 'Mais de 120', icon: 'alert', run: () => svcT('seguro', 'O prazo pode ter passado. Confirme no 158.') }], 'clip');
      return ask('Foi sem justa causa?', [{ label: 'Sim', icon: 'check', run: q2 }, { label: 'Não', icon: 'x', run: () => svcT('seguro', 'Justa causa muda as regras. Confirme no 158.') }, { label: 'Não sei', icon: 'question', run: () => svcT('seguro', 'Veja o termo de rescisão: ele diz.') }], 'clip');
    }
    /* senha (ticket) */
    async function ticket(o) {
      const isSvc = o.kind === 'svc', obj = isSvc ? svc(o.id) : sit(o.id); const name = isSvc ? obj.nome : obj.nome, icon = isSvc ? obj.icon : 'route';
      ui.innerHTML = ''; mood('think', 'stamp'); walk(76); await sleep(reduce ? 50 : 850);
      ticketNo++; SND.play('print'); slipN.textContent = pad(ticketNo); slip.classList.remove('out'); void slip.offsetWidth; slip.classList.add('out'); await sleep(reduce ? 50 : 700);
      led.textContent = pad(ticketNo); led.classList.remove('blink'); void led.offsetWidth; led.classList.add('blink'); mood('happy', ''); jump();
      const href = isSvc ? '#/servico/' + o.id : '#/situacao/' + o.id;
      ui.innerHTML = `<div class="ticket-w"><div class="ticket" data-vt-src><div class="tk-l"><small>SENHA</small><b>${pad(ticketNo)}</b></div><div class="tk-m"><span class="tk-ic">${ic(icon)}</span><b>${esc(name)}</b></div><a class="btn btn-primary tk-go" href="${href}" data-vt>Vamos lá ${ic('arrow')}</a></div><button type="button" class="backb">${ic('undo')} Voltar</button></div>`;
      $('.backb', ui).addEventListener('click', () => { walk(50); say('Certo! O que mais?', { mood: 'happy' }); cards(); });
      const go1 = $('.tk-go', ui);
      go1.addEventListener('click', (e) => { e.preventDefault(); if (o.marks && o.marks.length) { const k = 'sit:' + o.id; store.set(k, [...new Set([...store.get(k, []), ...o.marks])]); } SND.play('tap'); go(href, $('.ticket', ui)); });
      go1.focus({ preventScroll: true });
      await say(o.tip || first(isSvc ? obj.oqueS : obj.intro), { tip: o.tip && DICA[o.id] && o.tip !== DICA[o.id] ? DICA[o.id] : undefined });
    }
    /* texto livre -> NLU local */
    async function onTalk(text) {
      const r = GV.interpret(text); mood('think'); walk(50);
      const back = () => { cards(); };
      switch (r.k) {
        case 'pii': await say('Ops! Não digite dados pessoais aqui.', { mood: 'worry' }); return back();
        case 'greet': await say('Oi! Toque numa carta ou me conte.', { mood: 'wave', after: 'idle' }); return back();
        case 'thanks': await say('Por nada!', { mood: 'happy' }); return;
        case 'who': await say('Sou o Govinho, um assistente simulado. Toque numa carta!', { mood: 'wave' }); return back();
        case 'a11y': $(r.v === 'big' ? '#fs-plus' : r.v === 'small' ? '#fs-minus' : '#hc').click(); return say('Pronto!', { mood: 'happy' });
        case 'simple': return say('Eu já falo simples!', { mood: 'happy' });
        case 'scam': return NODES.scam();
        case 'compare': await say('Vou te mostrar online e presencial.', { mood: 'happy' }); await sleep(500); return go('#/comparar', null);
        case 'panel': await say('Vamos ver o painel de exemplo.', { mood: 'happy' }); await sleep(500); return go('#/painel', null);
        case 'flow': return r.id === 'cnh' ? flowCnh() : r.id === 'filho' ? flowFilho() : flowEmprego();
        case 'sit': return sitT(r.id, undefined);
        case 'svc': { const s = svc(r.id); const m = r.facet === 'cost' ? `${s.nome}: ${s.custo}. Confirme no site oficial.` : r.facet === 'time' ? `${s.nome}: ${s.demora}. Confirme no site oficial.` : undefined; return ticket({ kind: 'svc', id: r.id, tip: m || DICA[r.id] }); }
        case 'ext': { const e = G.EXTERNOS.find((x) => x.id === r.id); await say(`${e.nome}: eu levo você ao site oficial.`, {}); choices([{ label: 'Abrir site oficial', icon: 'external', run: () => { if (confirm('Abrir ' + e.url + ' em uma nova aba?')) window.open(e.url, '_blank', 'noopener,noreferrer'); } }]); return; }
        case 'notcov': await say('Esse eu não cubro. O caminho é o site oficial.', { mood: 'worry' }); choices([{ label: 'Abrir gov.br', icon: 'external', run: () => { if (confirm('Abrir www.gov.br em uma nova aba?')) window.open('https://www.gov.br', '_blank', 'noopener,noreferrer'); } }]); return;
        default: await say('Hmm, não entendi. Toque numa carta!', { mood: 'think', after: 'idle' }); return back();
      }
    }
    $('#talk').addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; inp.value = ''; onTalk(v); });
    let pt = 0;
    inp.addEventListener('focus', () => mood('listen'));
    inp.addEventListener('blur', () => { if (svg.dataset.state === 'listen') mood('idle'); });
    inp.addEventListener('input', () => {
      clearTimeout(pt); mood(inp.value ? 'listen' : 'idle');
      pt = setTimeout(() => { const v = inp.value.trim(); if (!v) { ref.t++; bt.textContent = lastText; return; } const r = S.search(v); const tp = r.top[0]; if (tp && r.best >= 0.85) { const [ty, id] = tp.split(':'); const n = ty === 'svc' ? svc(id).nome : ty === 'sit' ? sit(id).nome : G.EXTERNOS.find((x) => x.id === id).nome; ref.t++; bt.textContent = 'Achei: ' + n + '. Aperte Enter!'; mood('happy'); } }, 350);
    });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const mic = $('#talk-mic'); mic.hidden = false; let rec = null; mic.addEventListener('click', () => { try { if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = 'pt-BR'; rec.onstart = () => { mic.classList.add('on'); mood('listen'); }; rec.onresult = (ev) => { const t = ev.results[0][0].transcript; if (t) onTalk(t); }; rec.onerror = () => {}; rec.onend = () => { mic.classList.remove('on'); rec = null; }; rec.start(); } catch (e) { rec = null; } }); }
    /* vida própria: acena de vez em quando */
    const idle = setInterval(() => { if (!$('#gov-big')) { clearInterval(idle); return; } if (document.activeElement === inp || svg.dataset.state !== 'idle' || !$('.cards', ui) || reduce) return; mood('wave'); setTimeout(() => { if (svg.dataset.state === 'wave') mood('idle'); }, 1800); }, 11000);
    svg.addEventListener('click', () => { jump(); mood('happy'); setTimeout(() => mood('idle'), 1200); });
    cards(); setTimeout(() => { mood('wave'); setTimeout(() => mood('idle'), 1800); }, 500);
    window.__stage = { say, walk, node, ticket, onTalk };
  }

  /* =====================================================================
     TRILHA (tabuleiro): Govinho caminha de etapa em etapa
     ===================================================================== */
  function mountTrail(host, o) {
    const steps = o.steps, n = steps.length; let done = store.get(o.key, []).filter((i) => i < n);
    host.innerHTML = `<div class="trail" style="--n:${n + 1}"><div class="tr-line"><i></i></div>
      <div class="tr-gov" id="tr-gov"><div class="tr-say" hidden><span></span></div><div class="tr-gov-m"></div></div>
      <ol class="tr-st">${steps.map((st, i) => `<li class="st" data-i="${i}"><span class="st-dot"><i>${i + 1}</i>${ic('check')}</span><div class="st-card"><button type="button" class="st-t" aria-label="Explicar: ${esc(st.t)}">${esc(st.t)}</button>${st.pill ? `<span class="pill y">${esc(st.pill)}</span>` : ''}<div class="st-act">${st.act || ''}<button type="button" class="st-done" aria-pressed="false">Feito</button></div><span class="stamp" aria-hidden="true">FEITO</span></div></li>`).join('')}
      <li class="st end"><span class="st-dot">${ic('flag')}</span><div class="st-card"><b>Pronto!</b></div></li></ol></div>`;
    const gov = $('#tr-gov', host), gsvg = GV.mk($('.tr-gov-m', host)), sayEl = $('.tr-say', host), sayT = $('span', sayEl), lineI = $('.tr-line i', host); const ref = {}; let backT = 0;
    const lis = $$('.st', host);
    const cur = () => { for (let i = 0; i < n; i++) if (!done.includes(i)) return i; return n; };
    function pos(at, quick) {
      const i = at ?? cur(); const frac = (i + 0.5) / (n + 1);
      if (!quick && !reduce) { gsvg.classList.add('walk'); setTimeout(() => gsvg.classList.remove('walk'), 900); }
      gov.style.left = frac * 100 + '%'; gov.classList.toggle('left', frac > 0.55); lineI.style.width = (cur() / n * 100) + '%';
    }
    function paint() { lis.forEach((li, i) => { if (i >= n) return; const d = done.includes(i); li.classList.toggle('done', d); const b = $('.st-done', li); b.setAttribute('aria-pressed', d); b.textContent = d ? 'Feito' : 'Marcar'; if (d) b.insertAdjacentHTML('afterbegin', ic('check')); }); lis[n].classList.toggle('done', done.length === n); if (o.onChange) o.onChange(done.length, n); }
    async function say(t, ms = 4200) { sayEl.hidden = false; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop'); gsvg.dataset.state = 'talk'; await typeInto(sayT, t, ref); gsvg.dataset.state = 'idle'; clearTimeout(backT); backT = setTimeout(() => { sayEl.hidden = true; pos(); }, ms); }
    lis.forEach((li, i) => {
      if (i >= n) return;
      $('.st-t', li).addEventListener('click', () => { SND.play('tap'); pos(i); say(steps[i].d || steps[i].t); });
      $('.st-done', li).addEventListener('click', async () => {
        const d = done.includes(i);
        if (d) { done = done.filter((x) => x !== i); store.set(o.key, done); paint(); pos(); return; }
        done.push(i); store.set(o.key, done); gsvg.dataset.prop = 'stamp'; pos(i, true); gsvg.classList.add('stamping');
        await sleep(reduce ? 0 : 260); li.classList.add('stamp-on'); SND.play('stamp'); li.classList.remove('shake'); void li.offsetWidth; li.classList.add('shake'); paint();
        SND.play('star'); await sleep(reduce ? 0 : 420); gsvg.classList.remove('stamping');
        if (done.length === n) { pos(n); gsvg.dataset.state = 'happy'; gsvg.dataset.prop = ''; const r = lis[n].getBoundingClientRect(); confetti(r.left + r.width / 2, r.top); SND.play('win'); gsvg.classList.add('jump'); say(o.final || 'Parabéns! Tudo pronto!', 6000); } else { pos(); }
      });
    });
    paint(); pos(undefined, true);
    return { say, done: () => done };
  }

  /* =====================================================================
     FICHA ENXUTA
     ===================================================================== */
  function Ficha(id) {
    const s = svc(id); if (!s) return NotFound();
    const rec = store.get('recent', []).filter((x) => x !== id); rec.unshift(id); store.set('recent', rec.slice(0, 4));
    return `<div class="wrap page fp">
      <div class="fh"><div class="fh-g" id="fh-g"></div><div class="fh-b" id="fh-b" role="status" aria-live="polite"><span id="fh-t">${esc(DICA[id] ? 'Você sabia? ' + DICA[id] : 'Toque nos cartões.')}</span></div></div>
      <div class="fh-title"><span class="fi">${ic(s.icon)}</span><h1 data-vt-target style="view-transition-name:vt-hero">${esc(s.nome)}</h1></div>
      <p class="fl">${esc(first(s.oqueS))}</p>
      <div class="chips3">
        <button type="button" class="chip3" data-say="${esc(s.custoNota)}">${ic('coin')}<small>Custo</small><b>${esc(s.custo)}</b></button>
        <button type="button" class="chip3" data-say="${esc(s.demoraNota)}">${ic('clock')}<small>Prazo</small><b>${esc(s.demora)}</b></button>
        <button type="button" class="chip3" data-say="Online: ${esc(s.onde.online)} Presencial: ${esc(s.onde.presencial)}">${ic(onlineLabel(s) === 'Online' ? 'globe' : 'building')}<small>Onde</small><b>${esc(onlineLabel(s))}</b></button>
      </div>
      <div class="sec-m rv"><h2>O que levar</h2><span class="starcount" id="dstars"></span></div>
      <div class="docs-grid rv">${s.docs.map((d, i) => `<button type="button" class="dcard" data-i="${i}" aria-pressed="false" title="${esc(d.n || '')}"><span class="di">${ic(docIcon(d.t))}</span><span class="dt">${esc(shortDoc(d.t))}</span><span class="dstar">${ic('star')}</span></button>`).join('')}</div>
      <div class="sec-m rv"><h2>Passo a passo</h2><span class="starcount" id="tstars"></span></div>
      <div class="rv" id="trail-host"></div>
      <div class="sec-m rv"><h2>Quer saber mais?</h2></div>
      <div class="qchips rv"><button type="button" class="qc" data-say="${esc(s.quemS)}">${ic('question')}Para quem é?</button>${s.faq.map((f) => `<button type="button" class="qc" data-say="${esc(f.a)}">${ic('question')}${esc(f.q)}</button>`).join('')}</div>
      <div class="cta-bar rv"><a class="btn btn-primary btn-xl" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Ir ao serviço oficial ${ic('external')}</a><button type="button" class="btn btn-ghost btn-xl" id="save">${ic('bookmark')}<span>Salvar no painel</span></button><span class="warnchip">${ic('alert')}Confirme no site oficial</span><span class="dom">${ic('shield')}${esc(domain(s.url))}</span></div>
      <p class="srcline">Fonte: ${esc(s.fonte)} · conferido em ${G.CONF}</p>
    </div>`;
  }
  function bindFicha(id) {
    GV.setHome(false);
    const s = svc(id), key = 'chk:' + id; const ref = {};
    const gsvg = GV.mk($('#fh-g')), bt = $('#fh-t');
    const fsay = async (t, prop) => { gsvg.dataset.state = 'talk'; if (prop !== undefined) gsvg.dataset.prop = prop; GV.bounce(gsvg); const ok = await typeInto(bt, t, ref); if (ok) gsvg.dataset.state = 'idle'; };
    const refresh = () => {
      const arr = store.get(key, []); $$('.dcard').forEach((b) => { const on = arr.includes(+b.dataset.i); b.setAttribute('aria-pressed', on); });
      $('#dstars').innerHTML = `${ic('star')} ${arr.length}/${s.docs.length}`;
    };
    window.GOVAPP.refreshDocs = refresh; refresh();
    $$('.dcard').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.i; let arr = store.get(key, []); const on = arr.includes(i);
      arr = on ? arr.filter((x) => x !== i) : [...arr, i]; store.set(key, arr); refresh();
      if (!on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); SND.play('star'); gsvg.classList.remove('jump'); void gsvg.getBoundingClientRect(); gsvg.classList.add('jump'); }
      if (arr.length === s.docs.length && !on) { gsvg.dataset.state = 'happy'; const r = b.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top); SND.play('win'); fsay('Documentos prontos! Agora é seguir a trilha.'); }
    }));
    $$('[data-say]').forEach((b) => b.addEventListener('click', () => { SND.play('tap'); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); fsay(b.dataset.say, ''); }));
    const saveB = $('#save');
    const paintSave = () => { const on = store.get('saved', []).includes(id); saveB.classList.toggle('on', on); $('span', saveB).textContent = on ? 'Salvo no painel' : 'Salvar no painel'; };
    paintSave();
    saveB.addEventListener('click', () => {
      const doSave = () => { const arr = store.get('saved', []); if (!arr.includes(id)) { store.set('saved', [id, ...arr]); SND.play('star'); toast('Salvei no seu painel (demonstração)'); } paintSave(); fsay('Salvei no seu painel. É só um exemplo!'); };
      if (authOk()) doSave(); else if (window.GOVAPP.auth) window.GOVAPP.auth.require('Para salvar, eu preciso te reconhecer.', doSave);
    });
    const steps = s.passos.map((p) => ({ t: p.t, pill: p.q, d: p.s || p.d }));
    const tr = mountTrail($('#trail-host'), { steps, key: 'trail:' + id, final: 'Parabéns! Você concluiu todas as etapas.', onChange: (d, n) => { const el = $('#tstars'); if (el) el.innerHTML = `${ic('star')} ${d}/${n}`; } });
    void tr; reveal();
    setTimeout(() => { GV.bounce(gsvg); }, 100);
  }

  /* =====================================================================
     SITUAÇÃO = trilha
     ===================================================================== */
  function Situacao(id) {
    const s = sit(id); if (!s) return NotFound();
    return `<div class="wrap page fp">
      <div class="sit-top"><div class="sit-art" data-vt-target style="view-transition-name:vt-hero">${ART[s.art]}</div>
        <div><h1>${esc(s.nome)}</h1><p class="fl">${esc(first(s.intro))}</p><span class="starcount big" id="tstars"></span></div></div>
      <div id="trail-host" class="rv"></div>
      <div class="others">${G.SITUACOES.filter((x) => x.id !== id).map((x) => `<a class="chip" data-vt href="#/situacao/${x.id}">${esc(x.curto)}</a>`).join('')}</div>
    </div>`;
  }
  function bindSituacao(id) {
    GV.setHome(false); const s = sit(id);
    const steps = s.passos.map((p) => {
      const sv = p.svc && svc(p.svc);
      const act = sv ? `<a class="st-link" data-vt href="#/servico/${sv.id}" aria-label="Ver ficha: ${esc(sv.nome)}" title="Ver ficha">${ic(sv.icon)}</a>` : p.ext ? `<a class="st-link" href="${esc(p.ext.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(p.ext.label)}" title="${esc(p.ext.label)}">${ic('external')}</a>` : p.link ? `<a class="st-link" data-vt href="${p.link}" aria-label="Golpes" title="Golpes">${ic('shield')}</a>` : '';
      return { t: p.t, pill: p.quando, d: p.d, act };
    });
    mountTrail($('#trail-host'), { steps, key: 'sit:' + id, final: 'Parabéns! Plano completo!', onChange: (d, n) => { const el = $('#tstars'); if (el) el.innerHTML = `${ic('star')} ${d}/${n}`; } });
    reveal();
  }

  /* =====================================================================
     COMPARAR / GOLPES / PAINEL (visuais, pouco texto)
     ===================================================================== */
  function pageHead(title, say, prop) { return `<div class="fh"><div class="fh-g" id="fh-g" data-prop="${prop || ''}"></div><div class="fh-b"><span id="fh-t">${esc(say)}</span></div></div><h1 class="ph">${esc(title)}</h1>`; }
  function bindHead(state, prop) { GV.setHome(false); const g = GV.mk($('#fh-g')); g.dataset.state = state || 'idle'; g.dataset.prop = prop || ''; GV.bounce(g); }
  function Comparar() {
    return `<div class="wrap page fp">${pageHead('Online ou presencial?', 'Toque num serviço.', '')}
      <div class="cmpgrid">${G.SERVICES.map((s) => { const pres = !/^(Não|Só)/.test(s.onde.presencial); return `<a class="cmpc rv" data-vt data-vt-src data-svc="${s.id}" href="#/servico/${s.id}"><span class="ci">${ic(s.icon)}</span><b>${esc(s.nome.split(':')[0])}</b><span class="tags"><i class="tg on">${ic('globe')}Online</i><i class="tg ${pres ? 'on' : 'off'}">${ic('building')}${pres ? 'Presencial' : 'Só online'}</i></span><small>${esc(s.custo)}</small></a>`; }).join('')}</div></div>`;
  }
  function Golpes() {
    const tips = [['globe', '.gov.br', 'O endereço certo termina em .gov.br.'], ['coin', 'Grátis é grátis', 'Ninguém cobra para "liberar" benefício.'], ['lock', 'Código é segredo', 'Nunca passe senha ou código por mensagem.'], ['clock', 'Pressa? Pare.', '"Só hoje!" é sinal de golpe.'], ['search', 'Digite você', 'Evite links de mensagem.'], ['alert', 'Caiu? Aja rápido', 'Troque senhas e avise o banco.']];
    return `<div class="wrap page fp">${pageHead('Golpe! Fique esperto', 'Veja estas seis regras.', '')}
      <div class="url-demo"><div class="url ok">${ic('check')}<span>https://www.gov.br/…</span></div><div class="url no">${ic('x')}<span>gov-br-beneficio.com</span></div></div>
      <div class="tips6">${tips.map((t, i) => `<div class="tip6 rv" style="--d:${i * 60}ms"><span class="ci">${ic(t[0])}</span><b>${t[1]}</b><small>${t[2]}</small></div>`).join('')}</div></div>`;
  }
  function Painel() {
    if (!authOk()) return `<div class="wrap page fp">${pageHead('Meu painel', 'Para abrir o painel eu preciso te reconhecer.', '')}<div class="card login-demo"><span class="badge">demonstração</span><h2>Entrar com o rosto</h2><p>Simulação: sem senha, sem quebra-cabeça.</p><button class="btn btn-primary btn-xl" data-login>Entrar com o rosto ${ic('arrow')}</button></div></div>`;
    const tr = (title, steps, cur) => `<div class="card track rv"><h3>${title}<span class="pill y">Exemplo</span></h3><div class="st">${steps.map((x, i) => `<div class="${i < cur ? 'd' : i === cur ? 'c' : ''}">${x}</div>`).join('')}</div></div>`;
    const recent = [...new Set([...store.get('saved', []), ...store.get('recent', [])])].map(svc).filter(Boolean);
    const mes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const rems = store.get('rem', []).map((r) => { const d = new Date(r.ts); return `<div class="rem" data-rem="${esc(r.id)}"><div class="dt"><small>${mes[d.getMonth()]}</small><span>${d.getDate()}</span></div><div><b>${esc(r.title)}</b><small class="s">Criado pelo Govinho</small></div></div>`; }).join('');
    return `<div class="wrap page fp">${pageHead('Meu painel', 'Tudo de exemplo!', '')}
      <div class="demo-banner" role="note">${ic('alert')}<span>DEMONSTRAÇÃO: dados fictícios.</span></div>
      <div class="pgrid"><div>${tr('Passaporte', ['Formulário', 'Pago', 'Agendado', 'Atendimento', 'Retirar'], 2)}${tr('Seguro-desemprego', ['Pedido', 'Análise', 'Liberado', 'Parcela 1'], 1)}${tr('Restituição do IR', ['Declaração', 'Processada', 'Na fila', 'Paga'], 2)}</div>
      <div><div class="card rv" style="margin-bottom:20px"><div class="cardh"><h3>Lembretes</h3>${ic('bell')}</div>${rems}<div class="rem warn"><div class="dt"><small>em</small><span>45d</span></div><div><b>CNH vencendo (exemplo)</b></div></div><div class="rem"><div class="dt"><small>mai</small><span>30</span></div><div><b>Imposto de Renda (exemplo)</b></div></div></div>
      <div class="card rv"><div class="cardh"><h3>Salvos e recentes</h3>${ic('bookmark')}</div><div class="recent">${recent.length ? recent.map((s) => `<a data-vt href="#/servico/${s.id}">${ic(s.icon)}${esc(s.nome)}</a>`).join('') : '<p style="padding:12px;color:var(--muted)">Nada ainda.</p>'}</div></div>
      </div></div></div>`;
  }
  function NotFound() { return `<div class="wrap page fp"><h1>Não achei essa página</h1><p class="fl"><a data-vt href="#/">Voltar ao balcão</a></p></div>`; }

  /* ---------- roteador ---------- */
  function renderRoute(fromVT) {
    const h = location.hash || '#/'; lastHash = h;
    const [r, a] = h.replace(/^#\/?/, '').split('/');
    let html, after, title = 'Govinho: atendimento do conceito gov.br fácil';
    window.GOVAPP.refreshDocs = null;
    if (r === 'servico') { html = Ficha(a); after = () => bindFicha(a); title = (svc(a) ? svc(a).nome : 'Serviço') + ' · Govinho'; }
    else if (r === 'situacao') { html = Situacao(a); after = () => bindSituacao(a); title = (sit(a) ? sit(a).nome : 'Momento') + ' · Govinho'; }
    else if (r === 'comparar') { html = Comparar(); after = () => { bindHead('idle'); reveal(); }; title = 'Online ou presencial · Govinho'; }
    else if (r === 'golpes') { html = Golpes(); after = () => { bindHead('worry'); reveal(); }; title = 'Golpes · Govinho'; }
    else if (r === 'painel') { html = Painel(); after = () => { bindHead('happy'); reveal(); const en = $('[data-login]'); if (en) en.addEventListener('click', () => window.GOVAPP.auth && window.GOVAPP.auth.open({ reason: 'Para abrir o painel eu preciso te reconhecer.', goPanel: true })); }; title = 'Meu painel (demo) · Govinho'; }
    else { html = Home(); after = bindHome; }
    main.innerHTML = html; document.title = title; main.classList.toggle('is-home', !r);
    if (r || !fromVT) window.scrollTo(0, 0);
    after();
    if (!fromVT) main.focus({ preventScroll: true });
  }
  window.GOVAPP = { go, store, toast, svc, sit, ic, esc, reduce, renderRoute, refreshDocs: null, SND, confetti, authOk, auth: null, typeInto };
  renderRoute(true);
  GV.init();
  GV.setHome(!location.hash || location.hash === '#/' || location.hash === '#');
})();
