import os
D=os.path.join('D:'+os.sep,'sites','duo')
p=os.path.join(D,'index.html'); h=open(p,encoding='utf-8').read()
h=h.replace('<h1 class="q">Escolha o look do Duo</h1>\n      <div class="prova">','<h1 class="q">Escolha o look do Duo</h1>\n      <div class="fala0" id="fala0" aria-live="polite"><span id="fala-t">Me veste aí, vai.</span></div>\n      <div class="prova">',1)
open(p,'w',encoding='utf-8').write(h)
p=os.path.join(D,'style.css'); c=open(p,encoding='utf-8').read()
c=c.replace('.prova{position:relative;width:min(46%,184px);margin:40px auto 10px}','.prova{position:relative;width:min(46%,184px);margin:30px auto 10px}',1)
c+='''
/* balao de fala do Duo no provador */
.fala0{position:relative;z-index:3;align-self:center;max-width:min(88%,330px);margin:8px auto 0;padding:11px 16px;border:2px solid var(--borda);border-radius:18px;background:#fff;font-size:17px;line-height:1.25;font-weight:800;text-align:center;color:var(--texto)}
.fala0::before,.fala0::after{content:"";position:absolute;left:50%;border:10px solid transparent;transform:translateX(-50%)}
.fala0::before{top:100%;border-top-color:var(--borda)}
.fala0::after{top:calc(100% - 3px);border-top-color:#fff}
.fala0.pop{animation:balaoPop .5s var(--pop)}
@keyframes balaoPop{0%{opacity:0;transform:scale(.7) translateY(10px)}100%{opacity:1;transform:none}}
'''
open(p,'w',encoding='utf-8').write(c)
p=os.path.join(D,'main.js'); j=open(p,encoding='utf-8').read()
j=j.replace("""  (function provador() {
    var lista = $('#looks'), prev = $('#prev'), legenda = $('.legenda');""","""  /* o Duo comenta cada roupa */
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
    var lista = $('#looks'), prev = $('#prev'), legenda = $('.legenda'), escolhido = 'natural';""",1)
j=j.replace("""        $('#leg-n').textContent = o.nome; $('#leg-s').textContent = o.legenda;""","""        escolhido = o.id; fala(o.id);
        $('#leg-n').textContent = o.nome; $('#leg-s').textContent = o.legenda;""",1)
j=j.replace("""    setBtn('Bora', {});
  })();""","""    prev.addEventListener('click', function () { fala(escolhido); });
    fala('natural');
    setBtn('Bora', {});
  })();""",1)
open(p,'w',encoding='utf-8').write(j)
print('ok')
