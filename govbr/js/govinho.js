/* Govinho: mascote original (NÃO oficial) + assistente SIMULADO, 100% local e determinístico.
   Sem API externa, sem armazenar conversa. Responde só com o conteúdo de data.js. */
(function () {
  const G = window.GOV, S = window.GOVSEARCH;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const A = () => window.GOVAPP;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = S.norm;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================= MASCOTE ================= */
  const SVG = `<svg class="gv" viewBox="0 0 200 210" data-state="idle" role="img" aria-label="Govinho, assistente simulado do conceito">
  <ellipse class="gv-shadow" cx="100" cy="200" rx="54" ry="7" fill="#071D41" opacity=".14"/>
  <g class="gv-all">
   <g class="gv-body">
    <g class="gv-ant"><path d="M100 48C100 36 96 28 100 20" stroke="#071D41" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="100" cy="14" r="9.5" fill="#FFCD07"/><path d="M105 24c10-5 19-1 21 8-10 4-19 0-21-8z" fill="#168821"/></g>
    <circle class="stub-l" cx="38" cy="126" r="10" fill="#0C326F"/><circle class="stub-r" cx="162" cy="126" r="10" fill="#0C326F"/>
    <path d="M38 98C38 68 62 46 100 46s62 22 62 52v30c0 28-22 44-50 44H86l-28 22 6-26C46 160 38 146 38 128z" fill="#1351B4"/>
    <path d="M50 92C53 72 68 58 88 54" stroke="#6C9BEA" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="54" y="72" width="92" height="82" rx="38" fill="#EAF2FF"/>
    <circle cx="68" cy="130" r="8" fill="#FFCD07" opacity=".6"/><circle cx="132" cy="130" r="8" fill="#FFCD07" opacity=".6"/>
    <g class="gv-look">
     <g class="gv-eye"><ellipse cx="82" cy="106" rx="8" ry="11" fill="#071D41"/><circle cx="79" cy="101" r="3" fill="#fff"/></g>
     <g class="gv-eye b"><ellipse cx="118" cy="106" rx="8" ry="11" fill="#071D41"/><circle cx="115" cy="101" r="3" fill="#fff"/></g>
    </g>
    <g class="prop p-glasses" fill="none" stroke="#071D41" stroke-width="3.5"><circle cx="82" cy="106" r="15"/><circle cx="118" cy="106" r="15"/><path d="M97 104q3-3 6 0"/><path d="M67 102l-10-4M133 102l10-4"/></g>
    <path class="eyes-happy" d="M71 108q11-16 22 0M107 108q11-16 22 0" stroke="#071D41" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <path class="brow brow-l" d="M72 87q10-7 20-2M108 85q10-5 20 2" stroke="#071D41" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="brow brow-w" d="M71 90l21 -7M129 90l-21 -7" stroke="#071D41" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path class="m m-smile" d="M88 132q12 11 24 0" stroke="#071D41" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse class="m m-o" cx="100" cy="136" rx="5.5" ry="7" fill="#071D41"/>
    <path class="m m-flat" d="M89 137q5.500-4 11 0t11 0" stroke="#071D41" stroke-width="4.500" fill="none" stroke-linecap="round"/>
    <g class="m m-open"><ellipse cx="100" cy="136" rx="9" ry="8" fill="#071D41"/><ellipse cx="100" cy="141" rx="5" ry="3" fill="#E5686B"/></g>
    <g class="m m-big"><path d="M83 128q17 28 34 0z" fill="#071D41"/><path d="M92 138q8 6 16 0 -3 -4 -8 -4t-8 4z" fill="#E5686B"/></g>
    <path class="m m-frown" d="M89 142q11-11 22 0" stroke="#071D41" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path class="sweat" d="M146 80c6 9 9 14 9 19a9 9 0 0 1-18 0c0-5 3-10 9-19z" fill="#8FC2F5" stroke="#1351B4" stroke-width="2"/>
    <g class="dots" fill="#1351B4"><circle cx="146" cy="52" r="4.5"/><circle cx="160" cy="40" r="5.5"/><circle cx="176" cy="26" r="6.5"/></g>
    <g class="spark" fill="#FFCD07"><path d="M30 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M172 70l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z"/></g>
   </g>
   <g class="prop p-clip"><rect x="4" y="108" width="44" height="58" rx="7" fill="#C98F00"/><rect x="10" y="117" width="32" height="43" rx="3" fill="#fff"/><rect x="18" y="103" width="16" height="10" rx="4" fill="#071D41"/><path d="M16 130h20M16 139h20M16 148h12" stroke="#8A93A3" stroke-width="3" stroke-linecap="round"/><path d="M14 129l3 3 5-6" stroke="#168821" stroke-width="3" fill="none" stroke-linecap="round"/></g>
   <g class="prop p-stamp"><rect x="162" y="84" width="14" height="38" rx="6" fill="#C98F00"/><rect x="152" y="120" width="34" height="14" rx="4" fill="#E52207"/><rect x="150" y="134" width="38" height="7" rx="3" fill="#071D41"/></g>
   <g class="arm"><path d="M156 122h30" stroke="#0C326F" stroke-width="13" stroke-linecap="round"/><circle cx="190" cy="122" r="10" fill="#FFCD07"/></g>
  </g></svg>`;
  const ALL = new Set();
  const assist = new Set();
  function mk(host, isAssist) { host.innerHTML = SVG; const s = host.firstElementChild; ALL.add(s); if (isAssist) assist.add(s); return s; }
  let moodT = 0;
  function mood(st, ms) {
    assist.forEach((s) => { s.dataset.state = st; });
    clearTimeout(moodT);
    if (ms) moodT = setTimeout(() => assist.forEach((s) => { if (s.dataset.state === st) s.dataset.state = 'idle'; }), ms);
  }
  function bounce(svg) { svg.classList.remove('bounce'); void svg.getBoundingClientRect(); svg.classList.add('bounce'); }
  /* olhar segue o cursor */
  let mx = 0, my = 0, raf = 0;
  addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; if (!raf && !reduce) raf = requestAnimationFrame(look); }, { passive: true });
  function look() {
    raf = 0;
    ALL.forEach((s) => {
      if (!s.isConnected || s.dataset.state === 'point') return;
      const r = s.getBoundingClientRect(); if (!r.width) return;
      const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height * 0.5);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
      const f = s.classList.contains('flip') ? -1 : 1;
      s.style.setProperty('--ex', (dx / d * 4.5 * k * f).toFixed(2) + 'px');
      s.style.setProperty('--ey', (dy / d * 3.5 * k).toFixed(2) + 'px');
    });
  }

  /* ================= ESTADO / DOM ================= */
  const D = { ctx: { svc: null, sit: null, ext: null }, pending: null, turn: 0, fast: false, q: Promise.resolve(), log: [], open: false, wantFacet: null, flowData: {} };
  let panel, logEl, chipsEl, input, launcher, launchSvg, headSvg, spotEl, spotLbl, heroSvg, heroBub, tipEl, backEl;

  function init() {
    launcher = document.createElement('button');
    launcher.className = 'gvl'; launcher.id = 'gv-launch'; launcher.setAttribute('aria-label', 'Abrir conversa com o Govinho (atalho: G ou Ctrl+J)');
    launcher.innerHTML = '<span class="tip off" id="gv-tip">Oi! Pergunte ao Govinho</span><span class="gvm"></span>';
    document.body.append(launcher); launchSvg = mk($('.gvm', launcher), true); tipEl = $('#gv-tip');

    backEl = document.createElement('div'); backEl.className = 'gvp-back'; backEl.hidden = true; document.body.append(backEl);
    panel = document.createElement('section');
    panel.className = 'gvp'; panel.id = 'gv-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Conversa com o Govinho');
    const ic = (n) => A().ic(n);
    panel.innerHTML = `<header class="gvp-h"><div class="gvp-m" id="gv-head-m"></div><div><b>Govinho</b><small>Assistente simulado</small></div>
      <div class="gvp-tools"><button type="button" id="gv-new" aria-label="Nova conversa" title="Nova conversa">${ic('route')}</button><button type="button" id="gv-full" aria-label="Alternar tela cheia" title="Tela cheia">${ic('external')}</button><button type="button" id="gv-close" aria-label="Fechar conversa" title="Fechar (Esc)">${ic('x')}</button></div></header>
      <div class="gvp-log" id="gv-log" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversa"></div>
      <div class="gvp-chips" id="gv-chips" aria-label="Sugestões"></div>
      <form class="gvp-in" id="gv-form" autocomplete="off"><input id="gv-input" type="text" aria-label="Pergunte ao Govinho" placeholder="Pergunte ao Govinho…" maxlength="200"><button type="button" class="mic" id="gv-mic" aria-label="Falar em vez de digitar" hidden>${ic('phone')}</button><button type="submit" aria-label="Enviar">${ic('arrow')}</button></form>
      <p class="gvp-note">Assistente SIMULADO do conceito; respostas baseadas em dados de exemplo. Confirme no site oficial. Não digite dados pessoais (CPF, senha): nada é guardado.</p>`;
    document.body.append(panel);
    headSvg = mk($('#gv-head-m'), true);
    logEl = $('#gv-log'); chipsEl = $('#gv-chips'); input = $('#gv-input');
    spotEl = document.createElement('div'); spotEl.className = 'spot'; document.body.append(spotEl);
    spotLbl = document.createElement('div'); spotLbl.className = 'spot-lbl'; document.body.append(spotLbl);
    const tg = $('#open-gov .tg-m'); if (tg) mk(tg, true);

    launcher.addEventListener('click', () => open());
    
    $('#gv-close').addEventListener('click', close);
    $('#gv-new').addEventListener('click', reset);
    $('#gv-full').addEventListener('click', () => { const f = panel.classList.toggle('full'); backEl.hidden = !f; });
    backEl.addEventListener('click', () => { panel.classList.remove('full'); backEl.hidden = true; });
    $('#gv-form').addEventListener('submit', (e) => { e.preventDefault(); const v = input.value.trim(); if (v) { input.value = ''; send(v); } });
    input.addEventListener('input', () => { if (!panel.classList.contains('away')) mood(input.value ? 'listen' : 'idle'); });
    input.addEventListener('blur', () => { if (!D.busy) mood('idle'); });
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key.toLowerCase() === 'j' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (homeMode) { const ti = $('#talk-in'); if (ti) ti.focus(); } else toggle(); }
      else if (e.key.toLowerCase() === 'g' && homeMode && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const ti = $('#talk-in'); if (ti) ti.focus(); }
      else if (e.key.toLowerCase() === 'g' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !homeMode) { e.preventDefault(); toggle(); }
      else if (e.key === 'Escape') { if (!spotEl.classList.contains('on') && D.open) { if (panel.classList.contains('full')) { panel.classList.remove('full'); backEl.hidden = true; } else close(); } }
    });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const mic = $('#gv-mic'); mic.hidden = false; let rec = null;
      mic.addEventListener('click', () => {
        try {
          if (rec) { rec.stop(); return; }
          rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = false; rec.maxAlternatives = 1;
          rec.onstart = () => { mic.classList.add('on'); mood('listen'); };
          rec.onresult = (ev) => { const t = ev.results[0][0].transcript; if (t) send(t); };
          rec.onerror = () => {}; rec.onend = () => { mic.classList.remove('on'); rec = null; mood('idle'); };
          rec.start();
        } catch (e) { rec = null; }
      });
    }
    setTimeout(() => { if (!D.open) { tipEl.classList.remove('off'); setTimeout(() => tipEl.classList.add('off'), 6500); } }, 3000);
  }

  function open() {
    if (D.open) { input.focus(); return; }
    D.open = true; panel.hidden = false; launcher.hidden = true; panel.classList.remove('away');
    if (!logEl.children.length) welcome();
    mood('happy', 900); setTimeout(() => input.focus(), 60);
  }
  function close() {
    D.open = false; panel.hidden = true; launcher.hidden = homeMode; panel.classList.remove('full'); backEl.hidden = true; mood('idle');
    launcher.focus({ preventScroll: true });
  }
  function toggle() { D.open ? close() : open(); }
  function reset() { logEl.innerHTML = ''; chipsEl.innerHTML = ''; D.ctx = { svc: null, sit: null, ext: null }; D.pending = null; D.wantFacet = null; D.log = []; D.turn = 0; D.q = Promise.resolve(); welcome(); }

  /* ================= MENSAGENS ================= */
  function inline(str) {
    const words = (t) => t.split(/(\s+)/).map((x) => (/^\s*$/.test(x) ? x : `<span class="w">${esc(x)}</span>`)).join('');
    return str.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((p) => {
      let m;
      if ((m = p.match(/^\*\*([^*]+)\*\*$/))) return `<b>${words(m[1])}</b>`;
      if ((m = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) return `<a href="${esc(m[2])}" target="_blank" rel="noopener noreferrer">${words(m[1])}</a>`;
      return words(p);
    }).join('');
  }
  function fmt(text) {
    const lines = text.split('\n'); let out = '', list = null;
    const endList = () => { if (list) { out += `</${list}>`; list = null; } };
    lines.forEach((l) => {
      let m;
      if ((m = l.match(/^- (.*)/))) { if (list !== 'ul') { endList(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^\d+\. (.*)/))) { if (list !== 'ol') { endList(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; }
      else { endList(); if (l.trim()) out += `<div>${inline(l)}</div>`; }
    });
    endList(); return out;
  }
  const scrollEnd = () => { logEl.scrollTop = logEl.scrollHeight; };
  function setChips(arr) {
    chipsEl.innerHTML = '';
    (arr || []).forEach((c) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c.label;
      b.addEventListener('click', () => { if (c.run) { userSays(c.label); chipsEl.innerHTML = ''; enqueue(() => c.run()); } else send(c.label); });
      chipsEl.append(b);
    });
  }
  const PII = [/\b\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}\b/g, /\b\d{8,}\b/g, /[^\s@]+@[^\s@]+\.[^\s@]+/g, /\(?\b\d{2}\)?\s?9?\d{4}[- ]?\d{4}\b/g];
  function hasPII(t) { return PII.some((r) => { r.lastIndex = 0; return r.test(t); }) || /\b(minha|meu)\s+senha\b|senha\s+(e|eh|:)/i.test(t); }
  function mask(t) { let o = t; PII.forEach((r) => { o = o.replace(r, '•••••'); }); return o; }
  function userSays(text) {
    const m = document.createElement('div'); m.className = 'msg u'; m.textContent = hasPII(text) ? mask(text) : text; logEl.append(m); scrollEnd();
    D.log.push({ r: 'u', t: hasPII(text) ? '[dado pessoal removido]' : text });
  }
  function typing() { const t = document.createElement('div'); t.className = 'typing'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<i></i><i></i><i></i>'; logEl.append(t); scrollEnd(); return t; }
  const hsvg = () => heroSvg;

  async function say(text, o = {}) {
    D.busy = true;
    if (!D.fast) { mood('think'); const t = typing(); await sleep(Math.min(950, 380 + text.length * 2.5)); t.remove(); }
    const m = document.createElement('div'); m.className = 'msg g'; m.innerHTML = fmt(text); logEl.append(m);
    D.log.push({ r: 'g', t: text });
    mood('talk'); if (launchSvg) bounce(launchSvg); if (headSvg) bounce(headSvg);
    const ws = $$('.w', m);
    if (D.fast || reduce) ws.forEach((w) => w.classList.add('on'));
    else {
      logEl.setAttribute('aria-busy', 'true'); let skip = false; m.addEventListener('click', () => { skip = true; });
      const step = Math.max(8, Math.min(34, 2600 / ws.length));
      for (const w of ws) { w.classList.add('on'); scrollEnd(); if (!skip) await sleep(step); }
      logEl.removeAttribute('aria-busy');
    }
    if (o.acts && o.acts.length) {
      const row = document.createElement('div'); row.className = 'gv-acts';
      o.acts.forEach((a) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = a.label; if (a.p) b.className = 'p';
        b.addEventListener('click', () => { b.disabled = true; userSays(a.label); chipsEl.innerHTML = ''; enqueue(() => a.run()); setTimeout(() => { b.disabled = false; }, 800); });
        row.append(b);
      });
      m.append(row);
    }
    scrollEnd();
    mood(o.mood || 'idle', o.mood ? 1800 : 0);
    if (o.chips) setChips(o.chips);
    D.busy = false;
  }
  function doneCard(html, undo) {
    const d = document.createElement('div'); d.className = 'done'; d.innerHTML = `${A().ic('check')}<span><b>Govinho fez:</b> ${html}</span>`;
    if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Desfazer'; b.addEventListener('click', async () => { b.disabled = true; try { await undo(); d.querySelector('span').innerHTML += ' <i>(desfeito)</i>'; b.remove(); } catch (e) { /* ignore */ } }); d.append(b); }
    logEl.append(d); scrollEnd(); D.log.push({ r: 'a', t: html.replace(/<[^>]+>/g, '') });
  }
  function ask(question, options, mo) {
    D.pending = options;
    return say(question, { mood: mo, chips: options.map((o) => ({ label: o.label, run: () => choose(o) })) });
  }
  async function choose(o) { D.pending = null; chipsEl.innerHTML = ''; await o.next(); }
  function welcome() {
    say('Oi! Eu sou o **Govinho**. Sou um assistente **simulado**: respondo com os dados de exemplo deste conceito, tudo aqui no seu navegador. Eu também **faço as coisas na tela** para você: abro fichas, marco documentos, monto planos e crio lembretes.\nO que você quer resolver hoje?', {
      chips: [{ label: 'Perdi minha CNH' }, { label: 'Meu filho nasceu' }, { label: 'Perdi o emprego' }, { label: 'Como evitar golpes?' }, { label: 'O que você sabe fazer?' }]
    });
  }

  /* ================= AÇÕES NA INTERFACE ================= */
  const waitFor = async (sel, ms = 2600) => { const t = Date.now(); while (Date.now() - t < ms) { const e = $(sel); if (e) return e; await sleep(60); } return null; };
  async function nav(h) {
    if (location.hash === h) return;
    A().go(h, null);
    const t = Date.now();
    while (Date.now() - t < 2600) { if (location.hash === h && $('#main .page,#main .hero')) break; await sleep(60); }
    await sleep(h.includes('servico') ? 560 : 160);
  }
  async function spot(target, label) {
    const el = typeof target === 'string' ? await waitFor(target) : target;
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); await sleep(reduce || D.fast ? 40 : 600);
    const wasOpen = D.open;
    if (wasOpen) { panel.classList.add('away'); launcher.hidden = false; launcher.classList.add('away'); }
    const r = el.getBoundingClientRect(), p = 10;
    Object.assign(spotEl.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: Math.min(r.height, innerHeight * .7) + 2 * p + 'px' });
    spotEl.classList.add('on');
    if (label) { spotLbl.textContent = label; const ly = r.bottom + p + 12 < innerHeight - 70 ? r.bottom + p + 12 : Math.max(80, r.top - p - 52); Object.assign(spotLbl.style, { left: Math.max(16, r.left) + 'px', top: ly + 'px' }); spotLbl.classList.add('on'); }
    /* braço aponta do lançador */
    const sr = launchSvg.getBoundingClientRect(), cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2;
    const tx = r.left + r.width / 2, ty = r.top + Math.min(r.height, 200) / 2, dx = tx - cx, dy = ty - cy, left = dx < 0;
    launchSvg.classList.toggle('flip', left);
    const ang = Math.max(-80, Math.min(80, (left ? Math.atan2(dy, -dx) : Math.atan2(dy, dx)) * 180 / Math.PI));
    launchSvg.style.setProperty('--arm', ang.toFixed(0) + 'deg');
    const k = Math.hypot(dx, dy) || 1;
    launchSvg.style.setProperty('--ex', (dx / k * 4.5 * (left ? -1 : 1)).toFixed(1) + 'px'); launchSvg.style.setProperty('--ey', (dy / k * 3.5).toFixed(1) + 'px');
    mood('point'); tipEl.textContent = label || 'Olha aqui!'; tipEl.classList.remove('off');
    await new Promise((res) => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; setTimeout(fin, D.fast ? 80 : 2700); spotEl.onclick = fin; });
    spotEl.classList.remove('on'); spotLbl.classList.remove('on'); tipEl.classList.add('off'); launchSvg.classList.remove('flip');
    if (wasOpen && D.open) { panel.classList.remove('away'); launcher.classList.remove('away'); launcher.hidden = true; }
    else if (!D.open) launcher.hidden = homeMode;
    mood('happy', 1800);
  }
  const SVC = (id) => G.SERVICES.find((s) => s.id === id);
  const SIT = (id) => G.SITUACOES.find((s) => s.id === id);

  async function aOpenSvc(id) {
    const s = SVC(id); D.ctx = { svc: id, sit: null, ext: null }; const prev = location.hash || '#/';
    mood('think'); await nav('#/servico/' + id);
    await spot('.chips3', 'Custo, prazo e onde');
    doneCard(`abri a ficha de <b>${esc(s.nome)}</b>.`, () => nav(prev));
  }
  async function aOpenSit(id, marks) {
    const s = SIT(id); const prev = location.hash || '#/';
    const k = 'sit:' + id; const before = A().store.get(k, []);
    if (marks && marks.length) A().store.set(k, [...new Set([...before, ...marks])]);
    mood('think'); await nav('#/situacao/' + id);
    await spot('.trail', marks && marks.length ? 'Seu plano, com o que você já fez marcado' : 'Seu plano passo a passo');
    doneCard(`montei o plano <b>${esc(s.nome)}</b>${marks && marks.length ? ' e marquei o que você já fez' : ''}.`, async () => { A().store.set(k, before); await nav(prev); });
  }
  async function aOfficial(url, label) {
    await say(`Vou abrir **${label}** em uma nova aba. O endereço é **${(() => { try { return new URL(url).hostname; } catch (e) { return url; } })()}**. Pode abrir?`, {
      acts: [{ label: 'Abrir agora', p: true, run: async () => { window.open(url, '_blank', 'noopener,noreferrer'); doneCard(`abri <b>${esc(label)}</b> em nova aba.`); mood('happy', 1500); } }, { label: 'Agora não', run: async () => { await say('Tudo bem. Se mudar de ideia, é só pedir "me leve ao serviço oficial".'); } }]
    });
  }
  async function aCheckDocs(id) {
    const s = SVC(id);
    await say(`Quais destes documentos de **${s.nome}** você já tem? Marque e eu marco o checklist da ficha para você.`, {});
    const m = document.createElement('div'); m.className = 'msg g';
    m.innerHTML = `<div class="docpick">${s.docs.map((d, i) => `<label><input type="checkbox" value="${i}"><span>${esc(d.t)}</span></label>`).join('')}</div><div class="gv-acts"><button type="button" class="p">Marcar na ficha</button></div>`;
    logEl.append(m); scrollEnd();
    $('button', m).addEventListener('click', () => {
      const idx = $$('input:checked', m).map((x) => +x.value);
      if (!idx.length) { A().toast('Marque pelo menos um'); return; }
      userSays(idx.map((i) => s.docs[i].t).join('; ')); $('button', m).disabled = true;
      enqueue(async () => {
        const k = 'chk:' + id, before = A().store.get(k, []);
        const apply = (arr) => { A().store.set(k, arr); if (A().refreshDocs) A().refreshDocs(); };
        mood('think'); await nav('#/servico/' + id); await waitFor('.dcard'); await sleep(200);
        apply([...new Set([...before, ...idx])]);
        await spot('.docs-grid', 'Marquei aqui o que você já tem');
        doneCard(`marquei <b>${idx.length}</b> documento(s) na ficha de ${esc(s.nome)}.`, async () => { apply(before); });
        await say(`Pronto! Faltam **${s.docs.length - new Set([...before, ...idx]).size}** para ficar tudo certo. Quer que eu crie um lembrete para juntar o resto?`, { acts: [{ label: 'Criar lembrete', p: true, run: () => aRemind(id) }] });
      });
    });
  }
  const REM = { seguro: 'Pedir o seguro-desemprego', ir: 'Consultar a restituição do Imposto de Renda', cnh: 'Conferir a validade da CNH no Detran', passaporte: 'Retirar o passaporte (prazo oficial: 90 dias corridos)', mei: 'Fazer a inscrição como MEI', aposentadoria: 'Conferir o CNIS e simular a aposentadoria no Meu INSS' };
  async function aRemind(id) {
    const s = id && SVC(id); const title = s ? (REM[id] || `Ver a ficha: ${s.nome}`) : 'Resolver um assunto pendente';
    await ask(`Quando você quer ser lembrado de: **${title}**?`, [
      { label: 'Amanhã', next: () => mkRem(title, id, 1) }, { label: 'Em 7 dias', next: () => mkRem(title, id, 7) }, { label: 'Em 30 dias', next: () => mkRem(title, id, 30) }]);
  }
  async function mkRem(title, id, days) {
    if (!A().authOk()) { const ok = await new Promise((res) => A().auth.require('Para salvar o lembrete no painel, eu preciso te reconhecer.', () => res(true), () => res(false))); if (!ok) { await say('Sem problema. Quando quiser, é só pedir de novo.'); return; } }
    const ts = Date.now() + days * 864e5, rid = 'r' + ts; const st = A().store; const before = st.get('rem', []);
    st.set('rem', [{ id: rid, title, ts, svc: id }, ...before]); st.set('demo', true);
    mood('think'); await nav('#/painel');
    if (!$('[data-rem="' + rid + '"]')) A().renderRoute(true);
    await spot('[data-rem="' + rid + '"]', 'Lembrete criado (demonstração)');
    doneCard(`criei o lembrete <b>${esc(title)}</b> no seu painel (demonstração, só neste navegador).`, async () => { st.set('rem', before); if (location.hash === '#/painel') A().renderRoute(true); });
  }
  async function aCompare(id) {
    mood('think'); const prev = location.hash || '#/'; await nav('#/comparar');
    const row = id && $('[data-svc="' + id + '"]');
    await spot(row || '.cmpgrid', id ? 'Online × presencial deste serviço' : 'Online × presencial');
    doneCard('abri a comparação <b>online × presencial</b>.', () => nav(prev));
  }
  async function aSimple(on = true) {
    const st = A().store, before = st.get('simple', false); st.set('simple', on);
    const sw = $('#simple'); if (sw) { if ((sw.getAttribute('aria-pressed') === 'true') !== on) sw.click(); await spot(sw, on ? 'Modo explique simples ligado' : 'Modo explique simples desligado'); } else mood('happy', 1500);
    doneCard(`${on ? 'liguei' : 'desliguei'} o modo <b>explique simples</b>${sw ? '' : ' (vale para as próximas fichas)'}.`, async () => { st.set('simple', before); const s2 = $('#simple'); if (s2 && (s2.getAttribute('aria-pressed') === 'true') !== before) s2.click(); });
  }
  async function aA11y(kind) {
    const fs = A().store;
    if (kind === 'big') { $('#fs-plus').click(); doneCard('aumentei a letra.', () => $('#fs-minus').click()); }
    else if (kind === 'small') { $('#fs-minus').click(); doneCard('diminuí a letra.', () => $('#fs-plus').click()); }
    else { $('#hc').click(); doneCard('alternei o <b>alto contraste</b>.', () => $('#hc').click()); }
    const tools = $('.tools'); if (tools) await spot(tools, kind === 'hc' ? 'Alto contraste' : 'Tamanho da letra'); else mood('happy', 1200);
    void fs;
  }
  async function aScam() {
    const prev = location.hash || '#/'; mood('worry');
    await nav('#/golpes'); mood('worry');
    await spot('.url-demo', 'Compare os endereços');
    doneCard('abri a página <b>Golpes: como se proteger</b>.', () => nav(prev));
  }
  async function scamTalk() {
    await say('Boa pergunta, e importante. As regras de ouro:\n1. O endereço certo termina em **.gov.br**.\n2. **Serviço gratuito não cobra para "liberar"** benefício, seguro-desemprego ou dinheiro esquecido.\n3. **Nunca** passe senha, código de SMS ou foto do rosto por mensagem.\n4. Pressa ("só hoje!") é sinal de alerta.\nPosso abrir a página completa e te mostrar exemplos de endereços.', { mood: 'worry', acts: [{ label: 'Mostrar na tela', p: true, run: aScam }] });
  }

  /* ================= NLU / DIÁLOGO ================= */
  const GENERIC = new Set(['perdi', 'filho', 'filha', 'nasceu', 'bebe', 'nascimento', 'roubo', 'velhice', 'dirigir', 'demissao', 'desemprego', 'auxilio', 'renda minima', 'programa social', 'empreender', 'cnis', 'nis', 'maternidade', 'ir', 'desempregado', 'extraviei', 'idade']);
  const FACETS = [
    ['lost', /(e se eu (perdi|perdesse|roubaram|extraviei)|\bperdi\b|\bperdeu\b|roubaram|furtaram|extraviei|\bsumiu\b|vencid[ao]|\bvenceu\b)/],
    ['cost', /(quanto (custa|e|fica|pago|vou pagar|cobra)|\bcusta|preco|\bvalor\b|\btaxa|\bpagar\b|de graca|gratuito|gratis|cobr)/],
    ['time', /(quanto (tempo|demora)|\bdemora|\bprazo|quando (fica|chega|sai)|quantos dias|rapido)/],
    ['docs', /(o que (eu )?(levo|preciso levar|preciso|tenho que levar|devo levar|precisa)|documentos?|\blevar\b|papeis|exigid)/],
    ['steps', /(passo a passo|como (eu )?(faco|fazer|funciona|pedir|solicito|solicitar|tiro|tirar|consigo|conseguir|emitir|emito|abrir|abro)|etapas?|procedimento)/],
    ['who', /(quem pode|para quem|requisito|tenho direito|posso pedir|preciso ter|quem tem direito|elegivel|quem pode pedir)/],
    ['where', /(\bonde\b|presencial|\bonline\b|\bposto\b|agencia|cartorio|pela internet|pelo celular)/],
    ['what', /(o que (e|significa|quer dizer|faz)|oque e|resumo|me explica|explica|explique|fala sobre|como e )/]
  ];
  const facetOf = (n) => { for (const [k, r] of FACETS) if (r.test(n)) return k; return null; };
  const OUT = /(clima|previsao do tempo|futebol|jogo do|piada|receita de|bitcoin|cripto|presidente|eleicao|partido|politic|quem ganhou|que horas|namorad|musica|filme|video ?game|chatgpt|programar|codigo|signo|horoscopo|capital d[oae]|quanto e \d|\d \+ \d)/;
  const NOTCOV = /(\brg\b|identidade|titulo de eleitor|enem|\bpis\b|pasep|fies|prouni|sisu|pe de meia|auxilio (doenca|reclusao|brasil)|\bbpc\b|loas|incapacidade|auxilio emergencial|vacina|\bsus\b|cartao do sus|multa|ipva|licenciamento|crlv|documento do carro|dpvat|antecedentes|certidao negativa|pericia|aposentadoria (rural|por invalidez|por tempo)|seguro defeso|declarar|declaracao)/;
  const SIT_FOR = { cnh: 'documentos', certidao: 'filho', bolsa: 'filho', seguro: 'emprego', ctps: 'emprego', aposentadoria: 'aposentar', mei: 'negocio', cpf: 'documentos', passaporte: 'documentos', ir: null };

  function findEntity(raw, facet) {
    const n = N(raw), pad = ` ${n} `; let best = null;
    S.ENT.forEach((e) => e.phrases.forEach((p) => {
      if (p.length < 3 || !pad.includes(` ${p} `)) return;
      if (GENERIC.has(p) && (D.ctx.svc || D.ctx.sit) && facet) return;
      const sc = p.length + (e.type === 'svc' ? 2 : 0) + (p.includes(' ') ? 4 : 0);
      if (!best || sc > best.sc) best = { e, sc, p };
    }));
    if (best) return best.e;
    const toks = n.split(' ').filter((t) => t && !S.STOP.has(t));
    if (!toks.length || toks.every((t) => GENERIC.has(t))) return null;
    const r = S.rank(raw); if (!r.length) return null;
    if (r[0].s >= 0.85 && (!r[1] || r[0].s - r[1].s > 0.04) && toks.length <= 4) return r[0].e;
    return null;
  }
  function setCtx(e) {
    if (!e) return;
    if (e.type === 'svc') D.ctx = { svc: e.id, sit: null, ext: null };
    else if (e.type === 'sit') D.ctx = { svc: D.ctx.svc, sit: e.id, ext: null };
    else D.ctx = { svc: null, sit: null, ext: e.id };
  }

  const svcChips = (s) => [{ label: 'Quanto custa?' }, { label: 'O que eu levo?' }, { label: 'Passo a passo' }, { label: 'Abrir a ficha', run: () => aOpenSvc(s.id) }, { label: 'Criar lembrete', run: () => aRemind(s.id) }];
  const officialAct = (s) => ({ label: 'Me leve ao serviço oficial', run: () => aOfficial(s.url, s.nome) });
  const WARN = 'Valores e prazos mudam: **confirme no site oficial** antes de ir.';

  async function facetAnswer(f, s) {
    const open = { label: 'Abrir a ficha', p: true, run: () => aOpenSvc(s.id) };
    if (f === 'cost') return say(`**${s.nome}: ${s.custo}.**\n${s.custoNota}\n${WARN}`, { acts: [open, officialAct(s)], chips: svcChips(s) });
    if (f === 'time') return say(`**${s.nome}: ${s.demora}.**\n${s.demoraNota}\n${WARN}`, { acts: [open, { label: 'Criar lembrete', run: () => aRemind(s.id) }], chips: svcChips(s) });
    if (f === 'docs') return say(`Para **${s.nome}**, a ficha lista:\n${s.docs.map((d) => `- ${d.t}`).join('\n')}\nA lista oficial pode ter mais itens: **confira no site oficial**.`, { acts: [{ label: 'Marcar o que eu já tenho', p: true, run: () => aCheckDocs(s.id) }, open], chips: svcChips(s) });
    if (f === 'steps') return say(`O passo a passo de **${s.nome}**:\n${s.passos.map((p, i) => `${i + 1}. ${p.t}${p.q ? ` (${p.q})` : ''}`).join('\n')}`, { acts: [open, officialAct(s)], chips: svcChips(s) });
    if (f === 'where') return say(`**Online:** ${s.onde.online}\n**Presencial:** ${s.onde.presencial}`, { acts: [{ label: 'Comparar online × presencial', p: true, run: () => aCompare(s.id) }, open], chips: svcChips(s) });
    if (f === 'who') return say(`**Quem pode:** ${s.quemS}\nA regra completa está na página oficial.`, { acts: [open, officialAct(s)], chips: svcChips(s) });
    if (f === 'lost') return lostAnswer(s);
    return say(`**${s.nome}**: ${s.oqueS}\n- Custo: ${s.custo}\n- Prazo: ${s.demora}\n${WARN}`, { acts: [open, officialAct(s)], chips: svcChips(s) });
  }
  async function lostAnswer(s) {
    if (s.id === 'cnh') return flowCnh();
    const L = {
      passaporte: 'Se você perdeu um passaporte que **ainda era válido**, a taxa fica **R$ 514,50**, segundo a página oficial (taxa comum mais adicional). O processo é o mesmo: formulário, taxa, agendamento e atendimento presencial.',
      ctps: 'A Carteira de Trabalho **Digital** fica ligada ao seu CPF e à sua conta gov.br, então é só entrar de novo no app. Se você perdeu a de **papel**, ela ainda comprova vínculos antigos: **confira no site oficial** como proceder.',
      certidao: 'Para certidão perdida, o caminho é pedir a **2ª via** pelo portal do Registro Civil ou no cartório onde foi registrada. Custos variam: **confirme no cartório**.',
      cpf: 'O **número do CPF não se perde**. Você pode consultar a situação e emitir o comprovante de graça no serviço oficial.'
    };
    const t = L[s.id] || `Para **${s.nome}**, perder documentos costuma pedir um plano maior. Posso montar o plano **"Perdi meus documentos"** com a ordem certa.`;
    return say(t, { acts: [{ label: 'Abrir a ficha', p: true, run: () => aOpenSvc(s.id) }, { label: 'Plano: Perdi meus documentos', run: () => aOpenSit('documentos') }], chips: svcChips(s) });
  }

  /* ---- fluxos guiados ---- */
  async function flowCnh() {
    D.ctx = { svc: 'cnh', sit: 'documentos', ext: null }; const s = SVC('cnh');
    const fin = (extra) => say(`${extra}\nPosso fazer isto por você agora:`, {
      mood: 'happy', acts: [{ label: 'Abrir a ficha da CNH', p: true, run: () => aOpenSvc('cnh') }, { label: 'Montar plano: Perdi meus documentos', run: () => aOpenSit('documentos') }, { label: 'Como evitar golpes de 2ª via', run: scamTalk }, { label: 'Criar lembrete', run: () => aRemind('cnh') }], chips: svcChips(s)
    });
    await ask('Poxa, isso acontece e tem solução. Para te levar ao caminho certo: **sua CNH ainda estava dentro da validade?**', [
      { label: 'Sim, ainda valia', rx: /(sim|ainda|valia|valida|dentro)/, next: async () => {
        await say('Então o caminho costuma ser pedir a **2ª via** no **Detran do seu estado**. Ela é para CNH ainda na validade. As taxas variam por estado: **confirme no site do seu Detran**.');
        await ask('E você já tinha gerado a **CNH Digital** no celular?', [
          { label: 'Sim, tinha', rx: /(sim|tinha|gerei|ja)/, next: () => fin('Boa! Segundo a página oficial, a CNH Digital tem a **mesma validade jurídica** da física e fica no app CNH do Brasil.') },
          { label: 'Não tinha', rx: /(nao|n tinha|nunca)/, next: () => fin('Tudo bem. A CNH Digital pede CNH válida com QR Code e conta gov.br prata ou ouro: veja na ficha se vale para você.') }]);
      } },
      { label: 'Já tinha vencido', rx: /(venc|passou|expir)/, next: () => fin('Se já venceu, a 2ª via normalmente **não** se aplica: o caminho costuma ser **renovar** no Detran. Em alguns estados a renovação virou automática para o "bom condutor"; as regras mudaram recentemente, então **confira no Detran ou no app CNH do Brasil**.') },
      { label: 'Não sei', rx: /(nao sei|nao lembro|sei la|talvez)/, next: () => fin('Dá para ver a validade no app CNH do Brasil (se você a gerou) ou no Detran do seu estado.') }], null);
  }
  async function flowFilho() {
    D.ctx = { svc: 'certidao', sit: 'filho', ext: null }; let registrado = false;
    const renda = () => ask('Uma última pergunta: **a renda da sua família é baixa** (a ponto de poder entrar no Cadastro Único)?', [
      { label: 'Sim', rx: /(sim|baixa|pouca)/, next: async () => { D.ctx.svc = 'bolsa'; await say('Então vale fazer ou atualizar o **Cadastro Único**, a porta de entrada do Bolsa Família. O atendimento é **presencial**, no CRAS da sua cidade, e a entrada **não é automática**. Segundo a página oficial há um adicional para crianças de 0 a 7 anos, mas **valores mudam: confira**.'); return fecha(); } },
      { label: 'Não', rx: /(nao|alta|boa)/, next: async () => { await say('Certo, então você pode pular essa parte.'); return fecha(); } },
      { label: 'Não sei', rx: /(nao sei|talvez|sei la)/, next: async () => { await say('Sem problema. O CRAS da sua cidade pode orientar, e o atendimento é gratuito.'); return fecha(); } }]);
    const fecha = () => say('Pronto, já sei por onde começar. Quer que eu **monte o plano "Vou ter um filho"**' + (registrado ? ' com o registro já marcado' : '') + '?', {
      mood: 'happy', acts: [{ label: 'Montar meu plano', p: true, run: () => aOpenSit('filho', registrado ? [1] : []) }, { label: 'Abrir ficha: Certidões', run: () => aOpenSvc('certidao') }, { label: 'Criar lembrete', run: () => aRemind('certidao') }], chips: [{ label: 'Quanto custa a certidão?' }, { label: 'E o passaporte do bebê?' }]
    });
    await say('Que notícia boa, **parabéns!** Vou te ajudar com os primeiros papéis do bebê.', { mood: 'happy' });
    await ask('**O bebê já foi registrado no cartório?**', [
      { label: 'Ainda não', rx: /(ainda nao|nao|nem)/, next: async () => { await say('Então esse é o primeiro passo. Em regra o registro deve ser feito em **até 15 dias** do nascimento, segundo a lei dos registros públicos, e a primeira certidão costuma ser gratuita, segundo reportagens: **confirme no cartório**. A maternidade costuma entregar a Declaração de Nascido Vivo, que o cartório pede.'); return renda(); } },
      { label: 'Já registrei', rx: /(ja|registrei|registrado|sim)/, next: async () => { registrado = true; await say('Ótimo, um passo a menos!'); return renda(); } }]);
  }
  async function flowEmprego() {
    D.ctx = { svc: 'seguro', sit: 'emprego', ext: null }; const s = SVC('seguro');
    const acts = (more) => [{ label: 'Abrir a ficha do seguro', p: true, run: () => aOpenSvc('seguro') }, ...(more || []), { label: 'Montar meu plano', run: () => aOpenSit('emprego') }];
    await say('Sinto muito por isso. Vamos organizar com calma, são só duas perguntas.');
    await ask('**Você foi demitido sem justa causa?**', [
      { label: 'Sim', rx: /(^sim|sem justa|fui demitido)/, next: () => ask('**Há quanto tempo foi a demissão?**', [
        { label: 'Menos de 7 dias', rx: /(menos|poucos|ontem|hoje|dias atras|recente)/, next: () => say('Guarde o **requerimento do seguro-desemprego** que a empresa entrega. Segundo a página do gov.br, o pedido vale do **7º ao 120º dia** depois da demissão, então ainda não abriu. Quer um lembrete?', { mood: 'happy', acts: [{ label: 'Criar lembrete', p: true, run: () => aRemind('seguro') }, ...acts().slice(0, 1)], chips: svcChips(s) }) },
        { label: 'Entre 7 e 120 dias', rx: /(entre|semanas|meses|um mes|2 meses)/, next: () => say('Você está **dentro da janela** indicada pelo gov.br (do 7º ao 120º dia). O pedido leva até 5 minutos pelo app da Carteira de Trabalho Digital ou pelo portal. Você precisa do **requerimento** e do **CPF**. **Confira o seu caso.**', { mood: 'happy', acts: [...acts([officialAct(s)])], chips: svcChips(s) }) },
        { label: 'Mais de 120 dias', rx: /(mais de|muito|passou)/, next: () => say('Pode ser que o prazo indicado (120 dias) tenha passado. Eu **não consigo avaliar o seu caso**: confirme no telefone **158** ou no site oficial.', { acts: acts([officialAct(s)]), chips: svcChips(s) }) }]) },
      { label: 'Pedi demissão / justa causa', rx: /(pedi|justa causa|por justa)/, next: () => say('O seguro-desemprego é para demissão **sem justa causa**; em outros casos as regras são diferentes. Confirme no **158** ou no site oficial. O FGTS também pode ter regras próprias: veja o serviço oficial.', { acts: [{ label: 'Ver FGTS (site oficial)', p: true, run: () => aOfficial(G.EXTERNOS[0].url, 'Sacar o FGTS') }, { label: 'Montar meu plano', run: () => aOpenSit('emprego') }] }) },
      { label: 'Não sei', rx: /(nao sei|talvez|sei la)/, next: () => say('Quem diz é o **termo de rescisão**. Se ele indicar "sem justa causa", é o caso. Posso abrir a ficha para você ver os requisitos.', { acts: acts() }) }]);
  }

  async function sitIntro(sit) {
    const s = SIT(sit); D.ctx = { svc: D.ctx.svc, sit, ext: null };
    if (sit === 'filho') return flowFilho();
    if (sit === 'emprego') return flowEmprego();
    const first = s.passos.slice(0, 3).map((p, i) => `${i + 1}. ${p.t} (${p.quando})`).join('\n');
    return say(`Para **${s.nome}**, eu monto um plano com **${s.passos.length} passos** em ordem. Os primeiros:\n${first}\nQuer que eu abra o plano completo?`, { mood: sit === 'documentos' ? 'worry' : 'idle', acts: [{ label: 'Montar meu plano', p: true, run: () => aOpenSit(sit) }, ...(sit === 'documentos' ? [{ label: 'Cuidado com golpes', run: scamTalk }] : [])], chips: [{ label: 'O que você faz por mim?' }] });
  }
  async function extAnswer(e) {
    return say(`**${e.nome}** não tem ficha aqui (este conceito cobre só o básico), mas o caminho oficial é este: **${e.onde}**.\nValores, prazos e regras: **confirme no site oficial**.`, { acts: [{ label: 'Me leve ao site oficial', p: true, run: () => aOfficial(e.url, e.nome) }] });
  }
  function suggestions(raw) {
    const r = S.rank(raw).filter((x) => x.e.type !== 'ext').slice(0, 3).map((x) => (x.e.type === 'svc' ? SVC(x.e.id).nome : SIT(x.e.id).nome));
    const def = ['Perdi minha CNH', 'Quero tirar passaporte', 'Como abrir um MEI'];
    return (r.length ? r : def).map((l) => ({ label: l }));
  }

  async function respond(raw) {
    const n = N(raw); D.turn++;
    { const m = location.hash.match(/^#\/servico\/([a-z]+)/); if (m && !D.ctx.svc && SVC(m[1])) D.ctx.svc = m[1]; }
    /* dados pessoais */
    if (hasPII(raw)) { return say('Opa, **não digite dados pessoais aqui** (CPF, telefone, e-mail, senha). Este é só um conceito, e nada é guardado, mas é um bom hábito: dados pessoais só no **site oficial**. Já apaguei isso da conversa.\nMe conta o seu problema com palavras, sem números.', { mood: 'worry' }); }
    /* resposta pendente digitada */
    if (D.pending) { const o = D.pending.find((x) => x.rx && x.rx.test(n)); if (o) return choose(o); D.pending = null; }
    /* conversa */
    if (/^(oi+|ola|eai|e ai|opa|bom dia|boa tarde|boa noite|hello|salve|fala govinho)\b/.test(n)) return say('Oi! Que bom te ver por aqui. Me conta: **o que você precisa resolver hoje?**', { mood: 'happy', chips: [{ label: 'Perdi minha CNH' }, { label: 'Meu filho nasceu' }, { label: 'Perdi o emprego' }] });
    if (/(obrigad[oa]|valeu|brigad[oa]|agradeco)/.test(n)) return say('De nada! Fico feliz em ajudar. Se precisar de mais alguma coisa, é só chamar.', { mood: 'happy' });
    if (/(tchau|ate mais|ate logo|flw)/.test(n)) return say('Até mais! Lembre: confirme valores e prazos no site oficial antes de ir.', { mood: 'happy' });
    if (/(quem e voce|quem e vc|voce e (um )?(robo|ia|humano|real|de verdade)|o que voce (faz|sabe|pode)|como voce funciona|o que (voce )?faz por mim|^ajuda$|me ajuda$|preciso de ajuda)/.test(n)) {
      return say('Sou o **Govinho**, um assistente **simulado** deste conceito: não uso internet nem IA externa, só o conteúdo de exemplo conferido nas páginas oficiais. Eu sei do básico: **CNH, passaporte, Carteira de Trabalho, seguro-desemprego, aposentadoria, Imposto de Renda, CPF, MEI, Bolsa Família e certidões**.\nE eu **faço na tela**: abro fichas, marco documentos, monto planos, crio lembretes, comparo online × presencial, explico de forma simples e ajusto a letra ou o contraste.', { mood: 'happy', chips: [{ label: 'Perdi minha CNH' }, { label: 'Explique simples' }, { label: 'Aumentar a letra' }, { label: 'Como evitar golpes?' }] });
    }
    /* acessibilidade */
    if (/(desativ|desligu|tirar|sem) .*contraste/.test(n)) { if (document.documentElement.getAttribute('data-hc') === '1') return aA11y('hc'); return say('O alto contraste já está desligado.'); }
    if (/(aument\w* (a )?(letra|fonte|texto)|letra (maior|grande)|fonte (maior|grande)|texto (maior|grande)|nao enxergo|nao consigo ler)/.test(n)) { await say('Claro, vou aumentar a letra.', { mood: 'happy' }); return aA11y('big'); }
    if (/(diminu\w* (a )?(letra|fonte|texto)|letra menor|fonte menor)/.test(n)) { await say('Feito, vou diminuir a letra.'); return aA11y('small'); }
    if (/contraste/.test(n)) { await say('Vou alternar o **alto contraste** para você.'); return aA11y('hc'); }
    if (/(explic\w* (de forma |de jeito |de um jeito |em linguagem )?(mais )?(simples|facil)|linguagem simples|modo simples|simplific|\bexplique simples)/.test(n)) { await say('Pronto, vou ligar o **modo explique simples**. As fichas passam a usar frases mais curtas.', { mood: 'happy' }); return aSimple(true); }
    if (/(golpe|golpista|fraude|clonar|clonaram|phishing|site falso|e confiavel|me proteger|proteger|enganar)/.test(n)) return scamTalk();
    const facet = facetOf(n);
    const ent = findEntity(raw, facet);
    /* comandos que precisam de contexto */
    const svcId = (ent && ent.type === 'svc' && ent.id) || D.ctx.svc;
    if (/(compar\w*|online (x|ou|vs) presencial|presencial ou online|online ou presencial)/.test(n)) { if (ent && ent.type === 'svc') setCtx(ent); await say('Vou abrir a comparação **online × presencial**' + (svcId ? ' e destacar este serviço.' : '.'), { mood: 'happy' }); return aCompare(svcId); }
    if (/(site oficial|servico oficial|link oficial|me leve? (ao|para o|pro)|me leva (ao|para o|pro)|ir ao servico|abrir o site|fazer agora)/.test(n)) {
      if (ent) setCtx(ent);
      if (D.ctx.svc) { const s = SVC(D.ctx.svc); return officialAct(s).run(); }
      if (D.ctx.ext) { const e = G.EXTERNOS.find((x) => x.id === D.ctx.ext); return aOfficial(e.url, e.nome); }
      return say('Para qual serviço você quer ir ao site oficial?', { chips: G.POPULARES.slice(0, 5).map((id) => ({ label: SVC(id).nome, run: async () => { D.ctx = { svc: id, sit: null, ext: null }; await officialAct(SVC(id)).run(); } })) });
    }
    if (/(lembrete|me lembr\w*|me avis\w*|nao quero esquecer|criar alerta)/.test(n)) { if (ent) setCtx(ent); await say('Combinado, vou criar um lembrete no seu painel (é só uma demonstração).', { mood: 'happy' }); return aRemind(D.ctx.svc); }
    if (/(marc\w* .*(documento|tenho)|ja tenho (os |alguns )?documentos|marcar o que (eu )?(ja )?tenho)/.test(n)) {
      if (ent && ent.type === 'svc') setCtx(ent);
      if (D.ctx.svc) return aCheckDocs(D.ctx.svc);
      return say('De qual serviço são os documentos?', { chips: G.POPULARES.slice(0, 5).map((id) => ({ label: SVC(id).nome, run: () => { D.ctx = { svc: id, sit: null, ext: null }; return aCheckDocs(id); } })) });
    }
    if (/(montar? (o )?(meu )?plano|monta (o )?(meu )?plano|criar (um )?plano|meu plano|me guia|o que fazer primeiro)/.test(n)) {
      if (ent && ent.type === 'sit') D.ctx.sit = ent.id; else if (ent && ent.type === 'svc') { setCtx(ent); D.ctx.sit = SIT_FOR[ent.id] || null; }
      const sid = D.ctx.sit || (D.ctx.svc && SIT_FOR[D.ctx.svc]);
      if (sid) { await say(`Vou montar o plano **${SIT(sid).nome}**.`, { mood: 'happy' }); return aOpenSit(sid); }
      return say('Qual momento da sua vida eu monto o plano?', { chips: G.SITUACOES.map((x) => ({ label: x.nome, run: () => aOpenSit(x.id) })) });
    }
    if (/(\babr\w+ (a |o |pra mim|para mim|isso|ai|ela|ele)|pode abrir|abre (a )?ficha|mostr\w+ (a )?ficha|ver (a )?ficha|me mostr\w+|\bficha\b|quero ver)/.test(n) && !facet) {
      if (ent && ent.type === 'svc') setCtx(ent);
      if (D.ctx.svc) { await say('Claro! Vou abrir a ficha agora.', { mood: 'happy' }); return aOpenSvc(D.ctx.svc); }
      if (D.ctx.sit) { await say('Claro! Vou abrir o plano agora.', { mood: 'happy' }); return aOpenSit(D.ctx.sit); }
      return say('Abrir qual ficha?', { chips: G.POPULARES.map((id) => ({ label: SVC(id).nome, run: () => aOpenSvc(id) })) });
    }
    /* fluxos guiados e situações */
    if (ent && ent.type === 'svc' && ent.id === 'cnh' && (facet === 'lost' || /(perdi|roubaram|extraviei|furtaram|vencid)/.test(n))) return flowCnh();
    if (/(meu filho nasceu|minha filha nasceu|nasceu (meu|minha)|tive (um|uma) (bebe|filho|filha)|vou ter (um|uma) (filho|filha|bebe)|estou gravida|tive nenem|bebe nasceu)/.test(n)) return flowFilho();
    if (/(perdi (o|meu) emprego|fui demitid[oa]|mandad[oa] embora|estou desempregad[oa]|perdi o trabalho)/.test(n)) return flowEmprego();
    if (ent && ent.type === 'sit') { setCtx(ent); return sitIntro(ent.id); }
    if (!ent && !D.ctx.svc && !D.ctx.sit && NOTCOV.test(n)) return say('Esse assunto eu **ainda não cubro** neste conceito, e não quero inventar uma resposta. O caminho seguro é o **site oficial do gov.br**: lá você busca pelo serviço e confere valores e prazos.', { acts: [{ label: 'Abrir o gov.br', p: true, run: () => aOfficial('https://www.gov.br', 'o portal gov.br') }], chips: suggestions(raw) });
    if (!ent && OUT.test(n)) return say('Essa foge do que eu sei. Eu só ajudo com o **básico deste conceito**: CNH, passaporte, Carteira de Trabalho, seguro-desemprego, aposentadoria, Imposto de Renda, CPF, MEI, Bolsa Família e certidões.', { chips: suggestions(raw) });
    if (ent && ent.type === 'svc' && !facet && ((ent.id === 'aposentadoria' && /aposentar/.test(n)) || (ent.id === 'mei' && /(negocio|empresa)/.test(n)))) { setCtx(ent); return sitIntro(SIT_FOR[ent.id]); }
    /* serviço + faceta */
    if (ent && ent.type === 'ext') { setCtx(ent); return extAnswer(G.EXTERNOS.find((x) => x.id === ent.id)); }
    if (ent && ent.type === 'svc') {
      setCtx(ent); const s = SVC(ent.id);
      const fq = faqMatch(n, s); if (fq && (!facet || facet === 'what')) return say(`${fq.a}\n${WARN}`, { chips: svcChips(s), acts: [{ label: 'Abrir a ficha', p: true, run: () => aOpenSvc(s.id) }] });
      return facetAnswer(facet || 'summary', s);
    }
    /* facetas sem entidade nova: usa o contexto */
    if (facet && D.ctx.svc) { const s = SVC(D.ctx.svc); const fq = faqMatch(n, s); if (fq && facet === 'lost') return facetAnswer('lost', s); return facetAnswer(facet, s); }
    if (facet && facet !== 'what' && !D.ctx.svc) {
      return say('Sobre qual serviço você quer saber?', { chips: G.POPULARES.slice(0, 6).map((id) => ({ label: SVC(id).nome, run: async () => { D.ctx = { svc: id, sit: null, ext: null }; await facetAnswer(facet, SVC(id)); } })) });
    }
    if (/(nao entendi|nao compreendi|ficou confuso|complicado)/.test(n)) {
      return say('Sem problema, eu explico de outro jeito. Posso ligar o **modo explique simples** ou mostrar o **passo a passo**.', { acts: [{ label: 'Explique simples', p: true, run: () => aSimple(true) }, ...(D.ctx.svc ? [{ label: 'Passo a passo', run: () => facetAnswer('steps', SVC(D.ctx.svc)) }] : [])] });
    }
    /* fora do escopo */
    if (OUT.test(n)) return say('Essa foge do que eu sei. Eu só ajudo com o **básico deste conceito**: CNH, passaporte, Carteira de Trabalho, seguro-desemprego, aposentadoria, Imposto de Renda, CPF, MEI, Bolsa Família e certidões.', { chips: suggestions(raw) });
    if (NOTCOV.test(n)) return say('Esse assunto eu **ainda não cubro** neste conceito, e não quero inventar uma resposta. O caminho seguro é o **site oficial do gov.br**: lá você busca pelo serviço e confere valores e prazos.', { acts: [{ label: 'Abrir o gov.br', p: true, run: () => aOfficial('https://www.gov.br', 'o portal gov.br') }], chips: suggestions(raw) });
    /* não entendi */
    return say('Hmm, **não entendi bem**. Tenta me contar o seu problema com outras palavras, ou escolha uma destas ideias:', { chips: suggestions(raw) });
  }
  function faqMatch(n, s) {
    const qt = n.split(' ').filter((t) => t.length > 2 && !S.STOP.has(t)); if (qt.length < 2) return null;
    let best = null, bs = 0;
    s.faq.forEach((f) => { const ft = N(f.q).split(' ').filter((t) => t.length > 2); const hit = qt.filter((t) => ft.some((w) => w === t || (t.length > 4 && (w.startsWith(t.slice(0, 5)) && w.slice(0, 5) === t.slice(0, 5))))).length; const sc = hit / qt.length; if (sc > bs) { bs = sc; best = f; } });
    return bs >= 0.6 ? best : null;
  }

  /* ================= FILA / ENTRADA ================= */
  function enqueue(fn) { D.q = D.q.then(() => fn()).catch((e) => { console.warn('govinho', e); D.busy = false; }); return D.q; }
  function send(text) { userSays(text); chipsEl.innerHTML = ''; return enqueue(() => respond(text)); }
  async function ask$(text) { if (!D.open) open(); await send(text); return D.q; }

  /* ================= HERO ================= */
  function mountHero(host, inp) {
    if (!host) return;
    host.innerHTML = `<div class="bub"><span class="bt">Oi! Eu sou o Govinho. Me conta o que você precisa.</span><small>Assistente simulado</small></div><button type="button" class="gvh" aria-label="Abrir conversa com o Govinho"></button><button type="button" class="btn btn-primary btn-sm">Pergunte ao Govinho ${A().ic('arrow')}</button>`;
    heroSvg = mk($('.gvh', host), false); heroBub = $('.bt', host); const bub = $('.bub', host);
    const say2 = (t) => { heroBub.textContent = t; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); };
    $('.gvh', host).addEventListener('click', () => open()); $('.btn', host).addEventListener('click', () => open());
    let t = 0;
    inp.addEventListener('focus', () => { heroSvg.dataset.state = 'listen'; say2('Pode falar do seu jeito. Eu entendo erros de digitação!'); });
    inp.addEventListener('blur', () => { setTimeout(() => { if (heroSvg) heroSvg.dataset.state = 'idle'; }, 400); });
    inp.addEventListener('input', () => {
      clearTimeout(t); const v = inp.value.trim();
      if (!v) { heroSvg.dataset.state = 'listen'; say2('Pode falar do seu jeito.'); return; }
      heroSvg.dataset.state = 'think';
      t = setTimeout(() => {
        const n = N(v);
        if (/(golpe|pix|cobr|fraude|link)/.test(n)) { heroSvg.dataset.state = 'worry'; say2('Cuidado com golpes! Veja a página de proteção.'); return; }
        const r = S.search(v); const top = r.top[0];
        if (top && r.best >= 0.85) { heroSvg.dataset.state = 'happy'; const [ty, id] = top.split(':'); const name = ty === 'svc' ? SVC(id).nome : ty === 'sit' ? SIT(id).nome : G.EXTERNOS.find((x) => x.id === id).nome; say2(`Achei: ${name}. Aperte Enter!`); }
        else { heroSvg.dataset.state = 'listen'; say2('Hmm, tente outras palavras ou fale comigo.'); }
      }, 380);
    });
  }

  function interpret(raw) {
    const n = N(raw);
    if (hasPII(raw)) return { k: 'pii' };
    if (/^(oi+|ola|eai|e ai|opa|bom dia|boa tarde|boa noite|hello|salve|fala govinho)\b/.test(n) && n.split(' ').length <= 4) return { k: 'greet' };
    if (/(obrigad[oa]|valeu|brigad[oa])/.test(n)) return { k: 'thanks' };
    if (/(quem e voce|quem e vc|voce e (um )?(robo|ia|humano|real)|o que voce (faz|sabe|pode)|como voce funciona|^ajuda$|preciso de ajuda)/.test(n)) return { k: 'who' };
    if (/(aument\w* (a )?(letra|fonte|texto)|letra (maior|grande)|fonte (maior|grande)|nao enxergo)/.test(n)) return { k: 'a11y', v: 'big' };
    if (/(diminu\w* (a )?(letra|fonte|texto)|letra menor|fonte menor)/.test(n)) return { k: 'a11y', v: 'small' };
    if (/contraste/.test(n)) return { k: 'a11y', v: 'hc' };
    if (/(explic\w* (de forma |de jeito |de um jeito )?(mais )?(simples|facil)|linguagem simples|\bexplique simples)/.test(n)) return { k: 'simple' };
    if (/(golpe|golpista|fraude|clonar|clonaram|phishing|site falso|me proteger|proteger)/.test(n)) return { k: 'scam' };
    if (/(compar\w*|online (x|ou|vs) presencial|presencial ou online)/.test(n)) return { k: 'compare' };
    if (/(painel|lembrete|me lembr)/.test(n)) return { k: 'panel' };
    const facet = facetOf(n), ent = findEntity(raw, facet);
    if (ent && ent.type === 'svc' && ent.id === 'cnh' && (facet === 'lost' || /(perdi|roubaram|extraviei|furtaram|vencid)/.test(n))) return { k: 'flow', id: 'cnh' };
    if (/(meu filho nasceu|minha filha nasceu|nasceu (meu|minha)|tive (um|uma) (bebe|filho|filha)|vou ter (um|uma) (filho|filha|bebe)|estou gravida)/.test(n)) return { k: 'flow', id: 'filho' };
    if (/(perdi (o|meu) emprego|fui demitid[oa]|mandad[oa] embora|estou desempregad[oa]|perdi o trabalho)/.test(n)) return { k: 'flow', id: 'emprego' };
    if (ent && ent.type === 'sit') return { k: 'sit', id: ent.id };
    if (!ent && NOTCOV.test(n)) return { k: 'notcov' };
    if (!ent && OUT.test(n)) return { k: 'out' };
    if (ent && ent.type === 'ext') return { k: 'ext', id: ent.id };
    if (ent && ent.type === 'svc') {
      if (!facet && ent.id === 'aposentadoria' && /aposentar/.test(n)) return { k: 'sit', id: 'aposentar' };
      if (!facet && ent.id === 'mei' && /(negocio|empresa)/.test(n)) return { k: 'sit', id: 'negocio' };
      return { k: 'svc', id: ent.id, facet };
    }
    return { k: 'unknown' };
  }
  let homeMode = false;
  function setHome(v) { homeMode = !!v; if (launcher && !D.open) launcher.hidden = homeMode; }
  window.GOVINHO = { init, mountHero() {}, interpret, setHome, mk: (h) => mk(h, false), bounce, isHome: () => homeMode, open, close, ask: ask$, mood, get log() { return D.log; }, set fast(v) { D.fast = !!v; }, ctx: () => D.ctx, setHero: (s) => { if (heroSvg) heroSvg.dataset.state = s; }, reset, _D: D };
})();
