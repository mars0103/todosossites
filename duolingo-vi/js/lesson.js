/* Missão = lição de 5 questões no estilo Duolingo: múltipla escolha, montar frase (pt<->idioma), ouvir. */
(function (G) {
  'use strict';
  const { $, $$ } = G;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = t => t.split('|')[0].replace(/[¿?¡!,.;:。、！？"“”]/g, '').trim().toLowerCase();
  const PICK = { mc: 'Escolha a resposta correta', mean: 'Selecione o significado correto', outen: 'Traduza esta frase para o ', inpt: 'Traduza esta frase', listen: 'Toque no que você ouvir' };

  let L = null, onClose = null;
  const overlay = () => $('#lesson');

  function hearts() {
    $('#ls-hearts').innerHTML = Array.from({ length: Math.max(L.max, L.hearts) }, (_, i) => '<svg class="heart' + (i < L.hearts ? '' : ' lost') + '" viewBox="0 0 32 28"><use href="#i-heart"/></svg>').join('') + '<span>' + L.hearts + '</span>';
  }
  function progress() { $('#ls-fill').style.width = (L.done / L.total * 100) + '%'; }

  function showText(q) { // texto exibido do token (minúsculo, exceto nomes próprios/I)
    return null;
  }
  function tileText(tok, idx, first) {
    let t = tok.split('|')[0].replace(/[¿?¡!,.;:。、！？]/g, '');
    if (/^[A-Za-zÀ-ÿ]/.test(t) && t !== 'I' && idx === 0 && first) t = t.charAt(0).toLowerCase() + t.slice(1);
    return t;
  }

  G.lesson = {
    start(id) {
      const m = G.missions.find(x => x.id === id); if (!m) return;
      const d = G.districts.find(x => x.id === m.d);
      const gold = G.state.goldHeart;
      L = { m, d, queue: m.qs.map((q, i) => Object.assign({ i, retried: false }, q)), done: 0, total: m.qs.length, hearts: gold ? 6 : 5, max: gold ? 6 : 5, mistakes: 0, cur: null, state: 'brief' };
      if (gold) { G.state.goldHeart = false; G.save(); }
      G.map.stop(); G.audio.play('start');
      const el = overlay(); el.hidden = false; el.style.setProperty('--dc', d.neon); el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
      document.body.classList.add('in-lesson');
      hearts(); progress(); brief();
      $('#ls-close').onclick = askExit;
    }
  };

  function brief() {
    L.state = 'brief';
    $('#ls-main').innerHTML = '<div class="brief"><div class="brief-card"><div class="brief-tag">' + G.flagSVG(L.d.code) + '<span>' + esc(L.d.name) + ' · ' + esc(L.d.lang) + '</span></div>' +
      '<small class="brief-k">NOVA MISSÃO</small><h2>' + esc(L.m.title) + '</h2><p>' + esc(L.m.brief) + '</p>' +
      '<ul class="brief-meta"><li><b>5</b> questões</li><li><b>' + L.hearts + '</b> corações</li><li><b>+10</b> XP</li></ul></div>' +
      '<img class="brief-duo" src="assets/duo-ameaca.png" alt="Duo com o celular na mão, cobrando você" width="705" height="699"></div>';
    $('#ls-foot').className = 'ls-foot';
    $('#ls-foot').innerHTML = '<button class="btn btn-green btn-xl" id="go" type="button">COMEÇAR</button>';
    $('#go').onclick = () => { G.audio.play('click'); next(); };
    setTimeout(() => $('#go') && $('#go').focus(), 60);
  }

  function next() {
    if (!L.queue.length) return finish(true);
    const q = L.cur = L.queue.shift(); L.state = 'ask'; L.sel = null; L.checked = false;
    const main = $('#ls-main'); main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
    if (q.t === 'mc') renderMC(q); else renderBuild(q);
    footAsk();
  }

  function footAsk() {
    const f = $('#ls-foot'); f.className = 'ls-foot';
    f.innerHTML = '<button class="btn btn-ghost" id="skip" type="button">NÃO POSSO OUVIR AGORA</button><button class="btn btn-green btn-xl" id="chk" type="button" disabled>VERIFICAR</button>';
    const sk = $('#skip');
    if (L.cur.t !== 'listen') sk.style.visibility = 'hidden';
    sk.onclick = () => { revealListen(); sk.style.visibility = 'hidden'; };
    $('#chk').onclick = check;
  }

  function promptHTML(text, rom, speak, big) {
    return '<div class="say"><img class="say-duo" src="assets/duo-base.png" alt="" width="601" height="766"><div class="bubble">' +
      (speak ? '<button class="spk" id="spk" type="button" aria-label="Ouvir"><svg><use href="#i-speaker"/></svg></button>' : '') +
      '<div class="bubble-t"><span class="' + (big ? 'cjk' : '') + '">' + esc(text) + '</span>' + (rom ? '<em>' + esc(rom) + '</em>' : '') + '</div></div></div>';
  }
  function bindSpeak(text) {
    const b = $('#spk'); if (!b) return;
    const go = () => { G.audio.speak(text, L.d.tts); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 900); };
    b.onclick = go;
  }

  /* ---- múltipla escolha ---- */
  function renderMC(q) {
    const order = shuffle(q.o.map((t, i) => ({ t, ok: i === q.a })));
    q._ord = order;
    $('#ls-main').innerHTML = '<div class="q"><small class="q-k">' + (/^(O que significa|“)/.test(q.q) ? PICK.mean : PICK.mc) + '</small>' + promptHTML(q.q, null, !!q.say && !/^(Como se diz|Qual frase)/.test(q.q), false) +
      '<div class="opts">' + order.map((o, i) => '<button class="opt" type="button" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o.t) + '</span></button>').join('') + '</div></div>';
    $$('.opt').forEach(b => b.onclick = () => { if (L.checked) return; $$('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); L.sel = +b.dataset.i; $('#chk').disabled = false; G.audio.play('select'); });
    if (q.say && !/^(Como se diz|Qual frase)/.test(q.q)) { bindSpeak(q.say); }
  }

  /* ---- montar frase / ouvir ---- */
  function renderBuild(q) {
    const listen = q.t === 'listen', out = q.t === 'build' && q.dir === 'out';
    const isCJK = L.d.id === 'jp' || L.d.id === 'kr';
    const tokensAll = q.ans.concat(q.extra);
    const tiles = shuffle(tokensAll.map((tok, i) => ({ id: i, tok, text: tileText(tok, i, i === 0), rom: tok.split('|')[1] || '' })));
    L.tiles = tiles; L.answer = [];
    let head, label;
    if (listen) {
      label = PICK.listen;
      head = '<div class="listen"><button class="big-spk" id="spk" type="button" aria-label="Ouvir a frase"><svg><use href="#i-speaker"/></svg></button><button class="slow-spk" id="spk2" type="button" aria-label="Ouvir mais devagar">DEVAGAR</button><div class="listen-reveal" id="reveal" hidden></div></div>';
    } else if (out) {
      label = PICK.outen + L.d.lang.toLowerCase();
      head = promptHTML(q.prompt, null, false, false);
    } else {
      label = PICK.inpt;
      head = promptHTML(q.prompt, q.rom, true, isCJK);
    }
    $('#ls-main').innerHTML = '<div class="q"><small class="q-k">' + label + '</small>' + head +
      '<div class="ans" id="ans" aria-label="Sua resposta"></div><div class="bank" id="bank"></div></div>';
    if (listen) {
      const sp = $('#spk'); sp.onclick = () => { G.audio.speak(q.say, L.d.tts); sp.classList.add('on'); setTimeout(() => sp.classList.remove('on'), 1000); };
      $('#spk2').onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(q.say); u.lang = L.d.tts; u.rate = .5; speechSynthesis.speak(u); } catch (e) { } };
      setTimeout(() => G.audio.speak(q.say, L.d.tts), 450);
    } else if (!out) bindSpeak(q.say);
    drawTiles();
  }
  function tileHTML(t, cls) { return '<button type="button" class="tile ' + (cls || '') + '" data-id="' + t.id + '"><span>' + esc(t.text) + '</span>' + (t.rom ? '<em>' + esc(t.rom) + '</em>' : '') + '</button>'; }
  function drawTiles() {
    const used = new Set(L.answer);
    $('#ans').innerHTML = L.answer.map(id => tileHTML(L.tiles.find(t => t.id === id), 'in-ans')).join('');
    $('#bank').innerHTML = L.tiles.map(t => used.has(t.id) ? '<span class="tile ghost"><span>' + esc(t.text) + '</span>' + (t.rom ? '<em>&nbsp;</em>' : '') + '</span>' : tileHTML(t)).join('');
    $$('#bank .tile:not(.ghost)').forEach(b => b.onclick = () => { if (L.checked) return; L.answer.push(+b.dataset.id); G.audio.play('select'); drawTiles(); });
    $$('#ans .tile').forEach(b => b.onclick = () => { if (L.checked) return; L.answer = L.answer.filter(i => i !== +b.dataset.id); drawTiles(); });
    const chk = $('#chk'); if (chk) chk.disabled = !L.answer.length;
  }
  function revealListen() {
    const r = $('#reveal'); if (!r) return; const q = L.cur; r.hidden = false;
    r.innerHTML = '<span>' + esc(q.say) + '</span>';
  }

  /* ---- verificar ---- */
  function check() {
    const q = L.cur; if (L.checked) return; L.checked = true;
    let ok, right;
    if (q.t === 'mc') { ok = q._ord[L.sel].ok; right = q.o[q.a]; $$('.opt').forEach((b, i) => { b.disabled = true; if (q._ord[i].ok) b.classList.add('right'); else if (i === L.sel) b.classList.add('wrong'); }); }
    else {
      const got = L.answer.map(id => norm(L.tiles.find(t => t.id === id).tok));
      ok = got.length === q.ans.length && got.every((g, i) => g === norm(q.ans[i]));
      const cjk = L.d.id === 'jp';
      right = q.t === 'build' && q.dir === 'in' ? q.ans.join(' ') : (q.t === 'listen' ? q.say : q.ans.map(t => t.split('|')[0]).join(cjk ? '' : ' '));
      if (q.t === 'build' && q.dir === 'out') { const rom = q.ans.map(t => t.split('|')[1]).filter(Boolean).join(' '); right = q.ans.map(t => t.split('|')[0]).join(cjk ? '' : ' ') + (rom ? '  (' + rom + ')' : ''); }
      if (q.t === 'build' && q.dir === 'in') right = q.ans.join(' ');
      $$('.tile').forEach(t => t.classList.add('locked'));
      $('#ans').classList.add(ok ? 'right' : 'wrong');
    }
    const f = $('#ls-foot'); f.className = 'ls-foot ' + (ok ? 'ok' : 'bad');
    if (ok) {
      G.audio.play('ok'); L.done++; progress();
      f.innerHTML = '<div class="fb"><div class="fb-ic"><svg><use href="#i-check"/></svg></div><div><b>' + G.rand(G.okLines) + '</b><span>' + (q.t === 'mc' ? '' : esc(right)) + '</span></div></div><button class="btn btn-green btn-xl" id="cont" type="button">CONTINUAR</button>';
      if (L.done === L.total) G.flash('rgba(137,226,25,.18)');
    } else {
      G.audio.play('bad'); L.hearts--; L.mistakes++; hearts();
      const hs = $$('#ls-hearts .heart'); const lost = hs[L.hearts]; if (lost) { lost.classList.add('break'); }
      f.innerHTML = '<div class="fb"><div class="fb-ic bad"><svg><use href="#i-x"/></svg></div><div><b>Resposta correta:</b><span>' + esc(right) + '</span><i>' + G.rand(G.badLines) + '</i></div></div><button class="btn btn-red btn-xl" id="cont" type="button">CONTINUAR</button>';
      if (!q.retried) { q.retried = true; L.queue.push(q); }
      G.shake();
    }
    $('#cont').onclick = () => { if (L.hearts <= 0 && !ok) finish(false); else next(); };
    setTimeout(() => $('#cont') && $('#cont').focus(), 50);
  }

  /* ---- fim ---- */
  function finish(pass) {
    L.state = 'end'; try { speechSynthesis.cancel(); } catch (e) { }
    const m = L.m, st = G.state;
    const first = !st.done[m.id];
    let xp = 0, money = 0, lvUp = false;
    if (pass) {
      const lv0 = G.level();
      xp = 10; money = first ? 250 : 100; st.xp += xp; st.money += money; st.done[m.id] = true; if (L.mistakes === 0) { money += 50; st.money += 50; }
      lvUp = G.level() > lv0;
      const oldW = G.wanted(); G.study(); G.save();
      showResult(true, { xp, money, lvUp, oldW, perfect: L.mistakes === 0, first });
    } else showResult(false, {});
    closeLesson();
  }
  function closeLesson() { overlay().hidden = true; document.body.classList.remove('in-lesson'); }
  G.lesson.abort = function () { closeLesson(); L = null; G.map.start(); };

  function askExit() {
    const el = document.createElement('div'); el.className = 'confirm'; el.innerHTML = '<div class="cf-card"><img src="assets/duo-chorando.png" alt="" width="744" height="698"><h3>Vai desistir mesmo?</h3><p>Você perde o progresso desta missão. A coruja vai anotar.</p><div><button class="btn btn-green" id="cf-stay" type="button">CONTINUAR MISSÃO</button><button class="btn btn-ghost" id="cf-out" type="button">SAIR</button></div></div>';
    overlay().appendChild(el); $('#cf-stay').focus();
    $('#cf-stay').onclick = () => el.remove();
    $('#cf-out').onclick = () => { el.remove(); G.lesson.abort(); };
  }

  /* ---- resultado ---- */
  function showResult(pass, r) {
    const el = $('#result'), body = $('#rs-body'), m = L.m;
    el.hidden = false; el.className = 'overlay ' + (pass ? 'pass' : 'fail'); el.style.setProperty('--dc', L.d.neon);
    if (pass) {
      G.audio.play('passed'); G.flash('rgba(255,200,0,.22)');
      body.innerHTML = '<div class="rs-col"><div class="rs-pass1 pop">MISSION</div><div class="rs-pass2 pop">PASSED</div>' +
        '<div class="rs-est">ESTUDOU <b>+</b></div>' +
        '<p class="rs-title">' + esc(m.title) + '</p>' +
        '<div class="rs-rew"><div class="rw rw-xp"><small>EXPERIÊNCIA</small><b>+<span data-n="' + r.xp + '">0</span> XP</b></div><div class="rw rw-money"><small>GRANA</small><b>+$<span data-n="' + r.money + '">0</span></b></div><div class="rw rw-fire"><small>OFENSIVA</small><b><svg class="ic"><use href="#i-flame"/></svg><span data-n="' + G.state.streak + '">0</span></b></div></div>' +
        (r.perfect ? '<div class="rs-bonus">Sem erros: +$50 de bônus. A coruja está orgulhosa. Quase.</div>' : '') +
        (r.lvUp ? '<div class="rs-bonus lv">NÍVEL ' + G.level() + '!</div>' : '') +
        '<div class="rs-wanted"><div class="stars" id="rs-stars">' + G.starsHTML(r.oldW) + '</div><span id="rs-wt">' + (r.oldW ? 'Procurado: ' + r.oldW + (r.oldW === 1 ? ' estrela' : ' estrelas') : 'Sem procurado') + '</span></div>' +
        '<button class="btn btn-green btn-xl" id="rs-go" type="button">CONTINUAR</button></div>' +
        '<img class="rs-duo" src="assets/duo-festa.png" alt="Duo comemorando a missão cumprida" width="895" height="787">';
      // contagem
      $$('[data-n]', body).forEach((s, i) => { const n = +s.dataset.n, t0 = performance.now() + 700 + i * 150; const tick = t => { const k = Math.max(0, Math.min(1, (t - t0) / 900)); s.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); G.audio.play('coin'); });
      // estrelas apagando
      const stars = $$('#rs-stars .star'); let on = r.oldW;
      const down = () => { if (on <= 0) { $('#rs-wt').textContent = 'Você despistou a coruja… por hoje.'; G.refresh(); return; } stars[on - 1].classList.remove('on'); on--; G.audio.play('select'); setTimeout(down, 330); };
      if (r.oldW) setTimeout(down, 1700); else setTimeout(() => G.refresh(), 800);
    } else {
      G.audio.play('failed');
      body.innerHTML = '<div class="rs-col"><div class="rs-fail1 pop">MISSÃO</div><div class="rs-fail2 pop">FALHOU</div>' +
        '<p class="rs-sub2">' + G.rand(G.failLines) + '</p><p class="rs-title">' + esc(m.title) + '</p>' +
        '<div class="rs-btns"><button class="btn btn-green btn-xl" id="rs-retry" type="button">TENTAR DE NOVO</button><button class="btn btn-ghost btn-xl" id="rs-go" type="button">VOLTAR AO MAPA</button></div></div>' +
        '<img class="rs-duo sad" src="assets/duo-chorando.png" alt="Duo chorando" width="744" height="698">';
      const rt = $('#rs-retry'); rt.onclick = () => { el.hidden = true; G.lesson.start(m.id); };
    }
    const go = $('#rs-go'); go.onclick = () => { el.hidden = true; G.audio.play('click'); G.map.start(); G.pickObjective(); L = null; };
    setTimeout(() => go.focus(), 900);
  }
})(window.G);
