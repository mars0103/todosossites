/* Lição paródia: 3 passos + tela final. Tudo por clique/toque, sem som. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REDUZIDO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var app = $('#app'), foot = $('#foot'), btn = $('#btn'), fb = {
    ico: $('#fb-ico'), t: $('#fb-t'), s: $('#fb-s'), duo: $('#fb-duo')
  };
  var TOTAL = 3;
  var CORES = ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600', '#FF4B4B'];

  /* ---------- estado ---------- */
  var st = {
    passo: 0,        // 0 = provador, 1..3 = passos, 4 = final
    sel: null,       // valor do cartão selecionado
    fase: 'resposta',// 'resposta' | 'feedback-ok' | 'feedback-erro'
    vidas: 5,
    corrigindo: false,
    trava: false
  };

  /* ---------- imagens com placeholder cinza caso não existam ---------- */
  function fallbackImgs() {
    $$('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        var ph = document.createElement('div');
        ph.className = 'ph'; ph.textContent = 'DUO AQUI';
        img.replaceWith(ph);
      }, { once: true });
      if (img.complete && img.naturalWidth === 0) img.dispatchEvent(new Event('error'));
    });
  }

  /* ---------- avisos rápidos ---------- */
  var toastTm;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTm); toastTm = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  /* ---------- progresso e corações ---------- */
  function setProgresso(feitos) {
    var pct = Math.round(feitos / TOTAL * 100);
    $('#fill').style.width = pct + '%';
    $('#bar').setAttribute('aria-valuenow', pct);
  }
  function perdeVida() {
    var h = $('#heart'), box = $('#hearts');
    h.classList.remove('break'); void h.getBoundingClientRect(); h.classList.add('break');
    st.vidas -= 1;
    var msg = null;
    if (st.vidas <= 0) { st.vidas = 5; msg = 'Acabaram os corações. Brinks, toma mais 5.'; }
    setTimeout(function () {
      $('#hearts-n').textContent = st.vidas;
      box.classList.remove('perde'); void box.offsetWidth; box.classList.add('perde');
      h.classList.remove('break');
      if (msg) toast(msg);
    }, 900);
  }

  /* ---------- botão principal ---------- */
  function setBtn(texto, opts) {
    opts = opts || {};
    btn.textContent = texto;
    btn.disabled = !!opts.off;
    btn.classList.toggle('erro', !!opts.erro);
  }
  function limpaFaixa() {
    foot.classList.remove('ok', 'bad');
    setBtn('Verificar', { off: true });
  }

  /* ---------- cartões ---------- */
  function limpaSelecao() {
    st.sel = null;
    $$('#s' + st.passo + ' .card').forEach(function (c) { c.classList.remove('sel'); });
  }
  $$('.opts').forEach(function (grupo) {
    grupo.addEventListener('click', function (e) {
      var c = e.target.closest('.card'); if (!c || st.fase !== 'resposta' || st.trava) return;
      $$('.card', grupo).forEach(function (x) { x.classList.remove('sel'); });
      void c.offsetWidth; c.classList.add('sel');
      if (window.Scene) Scene.brilho(e.clientX, e.clientY);
      st.sel = c.dataset.val;
      setBtn('Verificar', {});
    });
  });

  /* ---------- troca de passos com slide + fade ---------- */
  function vaiPara(n) {
    var atual = $('#s' + st.passo), prox = $('#s' + n);
    st.trava = true;
    atual.classList.add('sai');
    setTimeout(function () {
      atual.hidden = true; atual.classList.remove('sai');
      prox.hidden = false; st.passo = n; app.dataset.step = n;
      $('#stage').scrollTop = 0;
      st.trava = false;
      if (n === 3) setTimeout(function () { $('#txt').focus({ preventScroll: true }); }, 350);
    }, REDUZIDO ? 0 : 300);
  }

  /* ---------- feedback ---------- */
  var ICO_OK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="#58A700" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_ERRO = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#FF4B4B" stroke-width="3.6" stroke-linecap="round"/></svg>';

  /* telona verde de acerto: pose do Duo + frase grande */
  var WIN = {
    1: { pose: 'base',   t: 'Ok, delícia.', s: 'Vamos começar.' },
    2: { pose: 'festa',  t: 'Correto!',   s: 'Que peru bonito, hein.' },
    3: { pose: 'joinha', t: 'Perfeito.',  s: 'Pronúncia nativa.' }
  };
  /* gemas do menu: +10 a cada resposta certa, com contador animado */
  var gemas = 500;
  function ganhaGemas(n) {
    var de = gemas; gemas += n;
    var el = $('#gems-n'), pill = $('#gems'), t0 = performance.now();
    pill.classList.remove('pop'); void pill.offsetWidth; pill.classList.add('pop');
    (function tick(t) {
      var k = Math.min(1, (t - t0) / 700);
      el.textContent = Math.round(de + (gemas - de) * k);
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function telona(passo) {
    var d = WIN[passo], w = $('#win');
    DuoDress.trocaPose($('#win-duo'), d.pose); $('#win-t').textContent = d.t; $('#win-s').textContent = d.s;
    st.fase = 'feedback-ok'; ganhaGemas(10);
    w.classList.remove('fecha', 'on'); w.hidden = false; void w.offsetWidth; w.classList.add('on');
    if (typeof window.confetti === 'function' && !REDUZIDO) {
      window.confetti({ particleCount: 40, spread: 70, startVelocity: 32, origin: { y: .62 }, colors: CORES, zIndex: 70, scalar: .9 });
    }
  }
  function fechaTelona() {
    var w = $('#win'); w.classList.remove('on'); w.classList.add('fecha');
    setTimeout(function () { w.hidden = true; w.classList.remove('fecha'); }, REDUZIDO ? 0 : 450);
  }

  /* acerto vira telona; erro continua como faixa vermelha no rodape */
  function mostraFeedback(ok, titulo, sub) {
    if (ok) return;
    foot.classList.remove('ok', 'bad'); void foot.offsetWidth;
    foot.classList.add('bad');
    fb.ico.innerHTML = ICO_ERRO;
    fb.t.textContent = titulo; fb.s.textContent = sub || '';
    fb.s.style.display = sub ? '' : 'none';
    st.fase = 'feedback-erro';
    setBtn('Continuar', { erro: true });
  }

  /* ---------- verificar ---------- */
  function verificar() {
    if (st.passo === 1) {
      telona(1);
    } else if (st.passo === 2) {
      if (st.sel === 'peru') {
        telona(2);
      } else {
        var sub = st.sel === 'turquia' ? 'Turquia é o país. O bicho é outro.' : 'Frango é chicken. Turkey tem mais pena.';
        mostraFeedback(false, 'Quase. Pensa no Natal.', sub);
        perdeVida();
        $('.opts[data-group="peru"]').classList.add('shake');
        setTimeout(function () { $('.opts[data-group="peru"]').classList.remove('shake'); limpaSelecao(); }, 450);
      }
    } else if (st.passo === 3) {
      telona(3);
    }
  }

  /* ---------- continuar ---------- */
  function continuar() {
    if (st.fase === 'feedback-erro') {      // tenta de novo no mesmo passo
      st.fase = 'resposta'; limpaFaixa();
      return;
    }
    var feitos = st.passo;
    st.fase = 'resposta'; limpaFaixa(); fechaTelona();
    setProgresso(feitos);
    if (st.passo < TOTAL) {
      st.sel = null;
      vaiPara(st.passo + 1);
    } else {
      final();
    }
  }

  btn.addEventListener('click', function () {
    if (btn.disabled || st.trava) return;
    if (st.fase === 'final') reiniciar();
    else if (st.passo === 0) comecar();
    else if (st.fase === 'resposta') verificar();
    else continuar();
  });

  $('#win-btn').addEventListener('click', function () { if (st.fase === 'feedback-ok') continuar(); });

  /* ---------- splash verde: some sozinha ou ao tocar ---------- */
  (function () {
    var sp = $('#splash'), ido = false;
    function some() {
      if (ido) return; ido = true;
      sp.classList.add('sai');
      setTimeout(function () { sp.remove(); }, 700);
    }
    sp.addEventListener('click', some);
    setTimeout(some, REDUZIDO ? 600 : 2600);
  })();

  /* ---------- passo 3: autocorretor ---------- */
  /* o que o autocorretor escreve no lugar. Opcoes: 'Tchau, trouxa.' | 'Quem leu é corno.' | 'Sei lá, mano.' | 'Fui, otário.' */
  var ALVO_AUTOCORRECAO = 'Quem leu é corno.';
  var txt = $('#txt'), campo = $('.field'), corrigeTm = null, ocupado = false;
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function autocorrige() {
    ocupado = true; campo.classList.add('corrige'); btn.disabled = true;
    txt.readOnly = true;
    var ritmo = REDUZIDO ? 0 : 1;
    // apaga letra por letra
    while (txt.value.length) { txt.value = txt.value.slice(0, -1); await espera(55 * ritmo); }
    await espera(260 * ritmo);
    // redigita sozinho
    var alvo = ALVO_AUTOCORRECAO, ms = Math.min(230, 1700 / alvo.length);
    for (var i = 0; i < alvo.length; i++) { txt.value += alvo[i]; await espera(ms * ritmo); }
    txt.readOnly = false; campo.classList.remove('corrige');
    ocupado = false;
    txt.focus({ preventScroll: true });
    setBtn('Verificar', {});
  }
  txt.addEventListener('input', function () {
    if (ocupado) return;
    clearTimeout(corrigeTm);
    if (!txt.value.length) { setBtn('Verificar', { off: true }); return; }
    setBtn('Verificar', { off: true });
    corrigeTm = setTimeout(autocorrige, 600);
  });

  /* ---------- tela final ---------- */
  function confete() {
    if (typeof window.confetti !== 'function' || REDUZIDO) return;
    window.confetti({ particleCount: 150, spread: 90, startVelocity: 48, origin: { y: .32 }, colors: CORES, zIndex: 50 });
    var fim = Date.now() + 1400;
    (function lado() {
      window.confetti({ particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: .7 }, colors: CORES, zIndex: 50 });
      window.confetti({ particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: .7 }, colors: CORES, zIndex: 50 });
      if (Date.now() < fim) requestAnimationFrame(lado);
    })();
  }
  var notifTm;
  function final() {
    st.fase = 'final';
    foot.classList.remove('ok', 'bad');
    btn.textContent = 'Jogar de novo'; btn.disabled = false; btn.classList.remove('erro'); btn.classList.add('amarelo');
    vaiPara(4);
    setTimeout(confete, REDUZIDO ? 0 : 450);
    notifTm = setTimeout(function () { $('#notif').classList.add('on'); }, 1500 + 300);
  }
  function reiniciar() {
    clearTimeout(notifTm); $('#notif').classList.remove('on');
    st.vidas = 5; $('#hearts-n').textContent = 5;
    gemas = 500; $('#gems-n').textContent = 500;
    st.sel = null; st.fase = 'resposta'; st.trava = false;
    $$('.card').forEach(function (c) { c.classList.remove('sel'); });
    txt.value = ''; txt.readOnly = false; campo.classList.remove('corrige'); ocupado = false;
    $('#fill').style.transition = 'none'; setProgresso(0); void $('#fill').offsetWidth; $('#fill').style.transition = '';
    btn.classList.remove('amarelo'); setBtn('Bora', {});
    $('#s4').hidden = true; $('#s0').hidden = false; st.passo = 0; app.dataset.step = 0;
    $('#stage').scrollTop = 0;
  }
  /* ---------- extras: mascote clicável ---------- */
  var FALAS = ['Tá olhando o quê?', 'Não me toca.', 'Faz a lição, delícia.', 'Eu sei onde você mora.', 'Cadê o seu streak?', 'Isso é assédio, sabia?'];
  var POSES = ['assets/duo-1.png', 'assets/duo-2.png'];
  $$('.mascot').forEach(function (m) {
    var pose0 = m.getAttribute('src');
    m.addEventListener('click', function () {
      m.classList.remove('pula'); void m.offsetWidth; m.classList.add('pula');
      var bolha = m.closest('.say') && $('.word', m.closest('.say'));
      var orig = bolha && bolha.dataset.orig;
      if (bolha) {
        if (!bolha.dataset.orig) bolha.dataset.orig = bolha.textContent;
        bolha.textContent = FALAS[Math.floor(Math.random() * FALAS.length)];
        bolha.parentNode.classList.add('fala');
        clearTimeout(bolha._tm);
        bolha._tm = setTimeout(function () { bolha.textContent = bolha.dataset.orig; bolha.parentNode.classList.remove('fala'); }, 1600);
      }
      if (m.classList.contains('dress') || !m.dataset.pose) return;
      var pose = POSES[Math.floor(Math.random() * POSES.length)];
      m.src = pose;
      clearTimeout(m._tm); m._tm = setTimeout(function () { m.src = pose0; }, 1100);
    });
  });

  /* ---------- X do topo ---------- */
  $('#btn-x').addEventListener('click', function () { toast('Desistir? Que feio.'); });

  /* ---------- cenarios ilustrados ---------- */
  if (window.Scene) { Scene.mountAll(); Scene.parallax(); $('#flag-tr').innerHTML = Scene.flag('tr'); }

  /* ---------- provador do Duo ---------- */
  function comecar() {
    st.fase = 'resposta'; setBtn('Verificar', { off: true });
    vaiPara(1);
  }
  /* o Duo comenta cada roupa */
  var FALA_LOOK = {
    natural:  'Me veste aí, vai.',
    calcolao: 'Que safadeza é essa, me vendo de calcinha?',
    biquini:  'Tá olhando o biquíni de novo? Tô vendo, hein.',
    sunga:    'Tá olhando o quê? Nunca viu uma sunga cavada?',
    peru:     'Glu glu. Me poupa na ceia, por favor.',
    quinta:   'Professora, esqueci o dever. Posso ir no banheiro?',
    heroi:    'Sou herói, mas esqueci a calça em casa.',
    boia:     'Não sei nadar, mas olha o meu estilo.'
  };
  function fala(id) {
    var b = $('#fala0'); $('#fala-t').textContent = FALA_LOOK[id] || '';
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  (function provador() {
    var lista = $('#looks'), prev = $('#prev'), legenda = $('.legenda'), escolhido = 'natural';
    DuoDress.monta(prev, 'base');
    DuoDress.monta($('#m1'), 'joinha');
    DuoDress.monta($('#m3'), 'ameaca');
    DuoDress.monta($('#fb-duo'), 'chorando');
    DuoDress.monta($('#win-duo'), 'base');
    DuoDress.monta($('#festa'), 'festa');
    DuoDress.OUTFITS.forEach(function (o) {
      var b = document.createElement('button');
      b.className = 'look' + (o.id === 'natural' ? ' sel' : ''); b.dataset.id = o.id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', o.nome);
      b.innerHTML = '<div class="mini"></div><span class="nm">' + o.nome + '</span>';
      DuoDress.monta($('.mini', b), 'base', o.id);
      b.addEventListener('click', function (e) {
        if (window.Scene) Scene.brilho(e.clientX, e.clientY);
        $$('.look', lista).forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        DuoDress.aplica(o.id);
        escolhido = o.id; fala(o.id);
        $('#leg-n').textContent = o.nome; $('#leg-s').textContent = o.legenda;
        legenda.classList.remove('troca'); void legenda.offsetWidth; legenda.classList.add('troca');
        prev.classList.remove('pop'); void prev.offsetWidth; prev.classList.add('pop');
      });
      lista.appendChild(b);
    });
    prev.addEventListener('click', function () { fala(escolhido); });
    fala('natural');
    setBtn('Bora', {});
  })();

  fallbackImgs();
  setProgresso(0);
})();
