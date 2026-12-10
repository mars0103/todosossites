import os
p=os.path.join('D:'+os.sep,'sites','duo','main.js'); j=open(p,encoding='utf-8').read()
j=j.replace("      void c.offsetWidth; c.classList.add('sel');\n      st.sel = c.dataset.val;","      void c.offsetWidth; c.classList.add('sel');\n      if (window.Scene) Scene.brilho(e.clientX, e.clientY);\n      st.sel = c.dataset.val;",1)
j=j.replace("    DuoDress.monta($('#m3'), 'ameaca');","    DuoDress.monta($('#m1'), 'joinha');\n    DuoDress.monta($('#m3'), 'ameaca');",1)
j=j.replace("      b.addEventListener('click', function () {\n        $$('.look', lista)","      b.addEventListener('click', function (e) {\n        if (window.Scene) Scene.brilho(e.clientX, e.clientY);\n        $$('.look', lista)",1)
# gemas ganham +10 a cada acerto
j=j.replace("    st.fase = 'feedback-ok';\n    w.classList.remove('fecha', 'on');","    st.fase = 'feedback-ok'; ganhaGemas(10);\n    w.classList.remove('fecha', 'on');",1)
j=j.replace("  function telona(passo) {","""  /* gemas do menu: +10 a cada resposta certa, com contador animado */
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
  function telona(passo) {""",1)
j=j.replace("    st.vidas = 5; $('#hearts-n').textContent = 5;\n    st.sel = null;","    st.vidas = 5; $('#hearts-n').textContent = 5;\n    gemas = 500; $('#gems-n').textContent = 500;\n    st.sel = null;",1)
# cenarios e bandeira da Turquia
j=j.replace("  /* ---------- provador do Duo ---------- */","  /* ---------- cenarios ilustrados ---------- */\n  if (window.Scene) { Scene.mountAll(); Scene.parallax(); $('#flag-tr').innerHTML = Scene.flag('tr'); }\n\n  /* ---------- provador do Duo ---------- */",1)
open(p,'w',encoding='utf-8').write(j)
print('ok')
