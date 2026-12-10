import os
M=os.path.join('D:'+os.sep,'sites','mercadolivre')
p=os.path.join(M,'app.js'); s=open(p,encoding='utf-8').read()
old="var io = new IntersectionObserver(function (en) { $('#sbar').classList.toggle('on', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }); io.observe($('#buyNow')); }"
assert old in s
s=s.replace(old,"var sb = $('#sbar'), io = new IntersectionObserver(function (en) { if (!document.body.contains(sb)) { io.disconnect(); return; } sb.classList.toggle('on', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }); io.observe($('#buyNow')); }")
open(p,'w',encoding='utf-8').write(s)
