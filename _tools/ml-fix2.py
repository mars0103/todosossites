import os
M=os.path.join('D:'+os.sep,'sites','mercadolivre')
p=os.path.join(M,'app.js'); s=open(p,encoding='utf-8').read()
s=s.replace("    ScrollTrigger.create({ trigger: '#chap1', start: 'top 52px', end: 'bottom 52px', onToggle: function (t) { $('#hd').classList.toggle('dk', t.isActive); } });\n","")
s=s.replace("pin: big, anticipatePin: 1 } });","pin: big, anticipatePin: 1, onToggle: function (t) { $('#hd').classList.toggle('dk', t.isActive); } } });")
s=s.replace("$('#sov').hidden = true; document.body.classList.remove('lock');","$('#sov').hidden = true; document.body.classList.remove('lock'); $('#hd').classList.remove('dk');")
open(p,'w',encoding='utf-8').write(s)
