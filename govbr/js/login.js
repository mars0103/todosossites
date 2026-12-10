/* Login SIMULADO por "escaneamento facial" + sessão que renova sem perder o lugar.
   100% demonstração: não usa câmera, não captura nem guarda imagem, sem senha e sem captcha.
   Único dado guardado: um flag de sessão demo em sessionStorage (expiração) e o ponto de retomada (rota e rolagem). */
(function () {
  const A = window.GOVAPP, GV = window.GOVINHO;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduce = A.reduce, ic = A.ic;
  const KEY = 'govc:sess', RKEY = 'govc:resume';
  const NORMAL = 15 * 60 * 1000, DEMO = 20 * 1000;
  const rd = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  const wr = (k, v) => { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch (e) { /* ignore */ } };
  let sess = rd(KEY); if (sess && sess.exp <= Date.now()) { sess = null; wr(KEY, null); }
  const logged = () => !!sess && sess.exp > Date.now();
  let warnEl = null, endEl = null, menuOpen = false, warned = false;

  /* ---------- cabeçalho: Entrar / avatar com anel de sessão / Sair ---------- */
  const C = 2 * Math.PI * 19;
  function renderAuth() {
    const host = $('#auth');
    if (!logged()) {
      host.innerHTML = `<button type="button" class="enter-btn" id="enter-btn">${ic('user')}<span>Entrar</span></button>`;
      $('#enter-btn').addEventListener('click', () => open({ reason: '', goPanel: true }));
      return;
    }
    host.innerHTML = `<div class="av-wrap"><button type="button" class="avatar" id="avatar" aria-haspopup="true" aria-expanded="${menuOpen}" aria-label="Sessão de Pessoa Exemplo (demonstração)"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="rb" cx="24" cy="24" r="19"/><circle class="rf" id="ring" cx="24" cy="24" r="19" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><b>PE</b></button>
      <div class="av-menu" id="av-menu" ${menuOpen ? '' : 'hidden'}><div class="av-t"><b>Pessoa Exemplo</b><small>Conta de demonstração</small></div><div class="av-time" id="av-time"></div><button type="button" id="demo-exp">${ic('clock')}Demonstrar expiração (20 s)</button><a href="#/painel" data-vt>${ic('home')}Meu painel</a></div></div>
      <button type="button" class="logout" id="logout">Sair</button>`;
    $('#avatar').addEventListener('click', () => { menuOpen = !menuOpen; $('#av-menu').hidden = !menuOpen; $('#avatar').setAttribute('aria-expanded', menuOpen); });
    $('#demo-exp').addEventListener('click', () => { demoExpire(); menuOpen = false; renderAuth(); });
    $('#logout').addEventListener('click', () => logout(true));
    $('#av-menu').addEventListener('click', (e) => { if (e.target.closest('a')) { menuOpen = false; $('#av-menu').hidden = true; } });
    tick();
  }
  document.addEventListener('click', (e) => { if (menuOpen && !e.target.closest('.av-wrap')) { menuOpen = false; const m = $('#av-menu'); if (m) m.hidden = true; const a = $('#avatar'); if (a) a.setAttribute('aria-expanded', 'false'); } });

  function startSession(demo) { sess = { exp: Date.now() + (demo ? DEMO : NORMAL), total: demo ? DEMO : NORMAL, demo: !!demo }; wr(KEY, sess); warned = false; hideWarn(); hideEnd(); renderAuth(); }
  function logout(manual) {
    sess = null; wr(KEY, null); hideWarn(); renderAuth();
    if (manual) { A.toast('Você saiu. Até já!'); if ((location.hash || '').startsWith('#/painel')) A.renderRoute(true); }
  }
  function demoExpire() { if (!logged()) return; sess.exp = Date.now() + DEMO; sess.total = DEMO; sess.demo = true; wr(KEY, sess); warned = false; hideWarn(); A.toast('Expiração em 20 s (demonstração)'); }

  /* ---------- relógio da sessão ---------- */
  const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function tick() {
    if (!sess) return;
    const left = sess.exp - Date.now(), frac = Math.max(0, Math.min(1, left / sess.total));
    const ring = $('#ring'); if (ring) { ring.style.strokeDashoffset = (C * (1 - frac)).toFixed(1); ring.classList.toggle('warn', left < Math.max(10000, sess.total * 0.2)); }
    const t = $('#av-time'); if (t) t.textContent = 'Sessão: ' + fmt(left);
    const warnAt = sess.demo ? 12000 : 60000;
    if (left <= warnAt && left > 0 && !warned) { warned = true; showWarn(); }
    if (warnEl) { const b = $('.sw-bar i', warnEl); if (b) b.style.width = Math.max(0, left / warnAt * 100) + '%'; }
    if (left <= 0) softEnd();
  }
  setInterval(() => { if (sess) tick(); }, 250);

  /* ---------- aviso gentil + renovação com mini-scan ---------- */
  function showWarn() {
    if (warnEl) return;
    warnEl = document.createElement('div'); warnEl.className = 'sess-card'; warnEl.setAttribute('role', 'alertdialog'); warnEl.setAttribute('aria-label', 'Sua sessão está acabando');
    warnEl.innerHTML = `<div class="sc-g"></div><div class="sc-b"><b>Quer continuar?</b><span>Vou renovar com um olhar rápido. Você não perde nada do que está fazendo.</span><div class="sw-bar"><i></i></div><div class="sc-btns"><button type="button" class="btn btn-primary" id="sw-ok">${ic('user')}Renovar com um olhar</button><button type="button" class="btn btn-ghost" id="sw-no">Agora não</button></div></div>`;
    document.body.append(warnEl);
    const g = GV.mk($('.sc-g', warnEl)); g.dataset.state = 'wave'; GV.bounce(g);
    $('#sw-ok').focus({ preventScroll: true });
    $('#sw-ok').addEventListener('click', () => renew(g));
    $('#sw-no').addEventListener('click', () => { hideWarn(); A.toast('Tudo bem. Vou guardar seu lugar se precisar.'); });
    A.SND.play('pop');
  }
  function hideWarn() { if (warnEl) { warnEl.remove(); warnEl = null; } }
  async function renew(g) {
    const card = warnEl; if (!card) return;
    $('.sc-b', card).innerHTML = `<div class="mini-scan" role="status" aria-live="polite"><svg viewBox="0 0 80 100" aria-hidden="true"><ellipse class="mr" cx="40" cy="50" rx="28" ry="38"/><ellipse class="mf" cx="40" cy="50" rx="18" ry="24"/></svg><span>Só um olhar…</span></div>`;
    g.dataset.state = 'think'; await sleep(reduce ? 200 : 1000);
    sess.exp = Date.now() + (sess.demo ? DEMO : NORMAL); sess.total = sess.demo ? DEMO : NORMAL; wr(KEY, sess); warned = false;
    g.dataset.state = 'happy'; $('.sc-b', card).innerHTML = `<div class="mini-scan ok" role="status"><svg viewBox="0 0 24 24" aria-hidden="true">${'<path d="M5 12.5l5 5 9-10.5"/>'}</svg><span>Pronto! Sessão renovada.</span></div>`;
    A.SND.play('star'); await sleep(reduce ? 300 : 1100); hideWarn(); A.toast('Sessão renovada. Seu lugar foi mantido.');
  }

  /* ---------- encerramento suave + retomada ---------- */
  function softEnd() {
    if (!sess) return;
    wr(RKEY, { hash: location.hash || '#/', y: Math.round(scrollY) });
    sess = null; wr(KEY, null); hideWarn(); renderAuth();
    if ((location.hash || '').startsWith('#/painel')) A.renderRoute(true);
    showEnd();
  }
  function showEnd() {
    if (endEl) return;
    endEl = document.createElement('div'); endEl.className = 'sess-card end'; endEl.setAttribute('role', 'status');
    endEl.innerHTML = `<div class="sc-g"></div><div class="sc-b"><b>Salvei seu lugar.</b><span>Volto quando você chegar.</span><div class="sc-btns"><button type="button" class="btn btn-primary" id="se-go">${ic('user')}Entrar com o rosto</button><button type="button" class="btn btn-ghost" id="se-x">Depois</button></div></div>`;
    document.body.append(endEl);
    const g = GV.mk($('.sc-g', endEl)); g.dataset.state = 'idle'; g.dataset.prop = 'clip';
    $('#se-go').addEventListener('click', () => open({ reason: 'Que bom que voltou!', resume: true }));
    $('#se-x').addEventListener('click', hideEnd);
  }
  function hideEnd() { if (endEl) { endEl.remove(); endEl = null; } }

  /* ---------- cena de escaneamento ---------- */
  function scannerSVG() {
    let mesh = '', dots = '', k = 0;
    const rows = []; for (let y = 96; y <= 250; y += 22) rows.push(y);
    rows.forEach((y, ri) => { const t = (y - 170) / 118, w = 92 * Math.sqrt(Math.max(0, 1 - t * t)); const pts = []; for (let c = -3; c <= 3; c++) pts.push([150 + (w * c) / 3, y]); rows[ri] = pts; mesh += `<path d="M${pts.map((p) => p.join(' ')).join('L')}"/>`; pts.forEach((p) => { dots += `<circle class="md" cx="${p[0].toFixed(1)}" cy="${p[1]}" r="2.6" style="--i:${k++}"/>`; }); });
    for (let c = 0; c < 7; c++) mesh += `<path d="M${rows.map((r) => r[c].join(' ')).join('L')}"/>`;
    return `<svg viewBox="0 0 300 380" class="lgs" aria-hidden="true">
      <defs><clipPath id="lgclip"><ellipse cx="150" cy="170" rx="92" ry="118"/></clipPath><linearGradient id="lgbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFCD07" stop-opacity="0"/><stop offset=".55" stop-color="#FFCD07" stop-opacity=".5"/><stop offset="1" stop-color="#FFCD07" stop-opacity="0"/></linearGradient></defs>
      <path d="M36 380c0-72 52-100 114-100s114 28 114 100z" fill="#C9D9F2"/><rect x="128" y="250" width="44" height="40" rx="14" fill="#B7CBEA"/>
      <ellipse cx="150" cy="170" rx="78" ry="100" fill="#DBE8FB"/><path d="M72 150c0-60 36-92 78-92s78 32 78 92c-14-30-40-46-78-46s-64 16-78 46z" fill="#9DB5DD"/>
      <g fill="#7C95BD"><ellipse cx="123" cy="168" rx="7.500" ry="4.500"/><ellipse cx="177" cy="168" rx="7.500" ry="4.500"/></g><path d="M150 176v22q-6 4-10 0M120 206q30 18 60 0" stroke="#7C95BD" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g class="mesh" clip-path="url(#lgclip)"><g class="ml" fill="none">${mesh}</g><g>${dots}</g><g clip-path="url(#lgclip)"><rect class="bar" x="40" y="40" width="220" height="56" fill="url(#lgbar)"/></g></g>
      <g class="frame"><ellipse class="ring" cx="150" cy="170" rx="104" ry="132" fill="none"/><g class="br" fill="none" stroke-linecap="round"><path d="M24 70V40q0-16 16-16h30M276 70V40q0-16-16-16h-30M24 290v30q0 16 16 16h30M276 290v30q0 16-16 16h-30"/></g></g></svg>`;
  }
  let lg = null;
  async function open(o = {}) {
    if (lg) return;
    const prevFocus = document.activeElement;
    lg = document.createElement('div'); lg.className = 'lg'; lg.dataset.s = 'ready'; lg.setAttribute('role', 'dialog'); lg.setAttribute('aria-modal', 'true'); lg.setAttribute('aria-labelledby', 'lg-bub');
    lg.innerHTML = `<div class="lg-back"></div><div class="lg-card">
      <button type="button" class="lg-x" aria-label="Fechar">${ic('x')}</button>
      <div class="lg-scan">${scannerSVG()}<div class="lg-prog" aria-hidden="true"><i></i></div><div class="lg-seal" aria-hidden="true">${ic('check')}VERIFICADO</div></div>
      <div class="lg-side"><div class="lg-top"><div class="lg-gov"></div><div class="lg-bub" id="lg-bub"></div></div>
        <ol class="lg-steps" aria-hidden="true"><li data-k="pos" class="on">Posicionar</li><li data-k="scan">Escanear</li><li data-k="ok">Verificado</li></ol>
        <div class="lg-acc"><label for="lg-acc">Conta de exemplo</label><input id="lg-acc" value="Pessoa Exemplo" readonly aria-readonly="true"><small>Demonstração: sem CPF, sem senha, sem quebra-cabeça.</small></div>
        <div class="lg-btns"><button type="button" class="btn btn-primary btn-xl" id="lg-go">${ic('user')}<span>Escanear</span></button></div>
        <button type="button" class="lg-fail" id="lg-fail" aria-pressed="false">Simular falha (demonstração)</button></div>
      <p class="lg-note">${ic('shield')}Simulação do conceito: sua câmera não é usada. Não há reconhecimento facial real e nenhum dado é coletado.</p>
      <p class="sr-only" id="lg-live" role="status" aria-live="polite"></p></div>`;
    document.body.append(lg);
    const gsvg = GV.mk($('.lg-gov', lg)); const bub = $('#lg-bub', lg), live = $('#lg-live', lg), prog = $('.lg-prog i', lg), go = $('#lg-go', lg);
    let failNext = false, busy = false, closed = false; const ref = {};
    const state = (s) => { lg.dataset.s = s; };
    const stepOn = (k) => $$('.lg-steps li', lg).forEach((li, i) => { const order = ['pos', 'scan', 'ok']; li.classList.toggle('on', order.indexOf(li.dataset.k) <= order.indexOf(k)); });
    const say = async (t, st, prop) => { live.textContent = t; if (st) gsvg.dataset.state = st; if (prop !== undefined) gsvg.dataset.prop = prop; GV.bounce(gsvg); await A.typeInto(bub, t, ref); };
    const hello = (o.reason ? o.reason + ' ' : '') + 'Vou te reconhecer! Olhe para mim 😊';
    say(hello, 'wave');
    setTimeout(() => { if (gsvg.dataset.state === 'wave') gsvg.dataset.state = 'idle'; }, 1800);
    go.focus({ preventScroll: true });
    function close(restore) { if (closed) return; closed = true; lg.classList.add('out'); setTimeout(() => { lg.remove(); lg = null; }, reduce ? 0 : 260); document.removeEventListener('keydown', onKey, true); if (restore !== false && prevFocus && prevFocus.focus) { try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!busy) { close(); o.onCancel && o.onCancel(); } }
      else if (e.key === 'Tab') { const f = $$('button:not([disabled]), input', lg).filter((x) => x.offsetParent !== null); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1)) { e.preventDefault(); f[0].focus(); } }
    }
    document.addEventListener('keydown', onKey, true);
    $('.lg-x', lg).addEventListener('click', () => { if (!busy) { close(); o.onCancel && o.onCancel(); } });
    $('.lg-back', lg).addEventListener('click', () => { if (!busy) { close(); o.onCancel && o.onCancel(); } });
    $('#lg-fail', lg).addEventListener('click', (e) => { failNext = !failNext; e.currentTarget.setAttribute('aria-pressed', failNext); e.currentTarget.classList.toggle('on', failNext); A.toast(failNext ? 'A próxima tentativa vai falhar (demonstração)' : 'Falha desligada'); });

    async function run() {
      if (busy) return; busy = true; go.disabled = true; $('span', go).textContent = 'Escaneando…'; prog.style.width = '0%';
      state('pos'); stepOn('pos'); gsvg.dataset.prop = ''; await say('Posicione o rosto no centro da moldura.', 'listen'); A.SND.play('tap'); await sleep(reduce ? 200 : 1000);
      state('scan'); stepOn('scan'); live.textContent = 'Escaneando. Fique parado.';
      const tips = [['Fique parado, está quase.', ''], ['Mais luz ajuda.', ''], ['Tire os óculos, se tiver.', 'glasses']];
      const T = reduce ? 900 : 3400, t0 = performance.now(); let ti = -1, failed = false;
      await new Promise((res) => {
        (function f(t) {
          const p = Math.min(1, (t - t0) / T); prog.style.width = (p * 100).toFixed(0) + '%'; lg.style.setProperty('--p', p.toFixed(3));
          const k = Math.min(2, Math.floor(p * 3)); if (k !== ti) { ti = k; say(tips[k][0], 'think', tips[k][1]); }
          if (failNext && p >= 0.62) { failed = true; res(); return; }
          if (p >= 1) { res(); return; } requestAnimationFrame(f);
        })(t0);
      });
      if (failed) {
        failNext = false; $('#lg-fail', lg).setAttribute('aria-pressed', 'false'); $('#lg-fail', lg).classList.remove('on');
        state('fail'); await say('Não consegui te ver bem. Tente com mais luz e sem óculos.', 'worry', '');
        go.disabled = false; $('span', go).textContent = 'Tentar de novo'; go.focus({ preventScroll: true }); busy = false; return;
      }
      state('ok'); stepOn('ok'); $('span', go).textContent = 'Entrando…'; gsvg.dataset.prop = 'stamp'; A.SND.play('stamp'); await sleep(reduce ? 50 : 350);
      const r = $('.lg-seal', lg).getBoundingClientRect(); A.confetti(r.left + r.width / 2, r.top + r.height / 2, 60); A.SND.play('win');
      await say('Verificado! Bem-vinda, Pessoa Exemplo.', 'happy', ''); await sleep(reduce ? 400 : 1300);
      startSession(false); close(false); busy = false;
      if (o.resume) { const rs = rd(RKEY); wr(RKEY, null); if (rs) { hideEnd(); if ((location.hash || '#/') !== rs.hash) { await new Promise((res) => { A.go(rs.hash, null); setTimeout(res, 700); }); } else A.renderRoute(true); window.scrollTo(0, rs.y || 0); A.toast('Voltei ao ponto onde você estava.'); } }
      else if (o.onOk) o.onOk();
      else if (o.goPanel) { if ((location.hash || '').startsWith('#/painel')) A.renderRoute(true); else A.go('#/painel', null); }
      hideEnd();
    }
    go.addEventListener('click', run);
  }
  function require(reason, onOk, onCancel) { if (logged()) { onOk && onOk(); return; } open({ reason, onOk, onCancel }); }

  A.auth = { logged, open, require, logout, demoExpire };
  A.requireLogin = (reason) => new Promise((res) => require(reason, () => res(true), () => res(false)));
  renderAuth();
  /* atalho de demonstração: Alt+E expira a sessão em 20 s */
  document.addEventListener('keydown', (e) => { if (e.altKey && e.key.toLowerCase() === 'e') { e.preventDefault(); demoExpire(); renderAuth(); } });
})();
