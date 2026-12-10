import os,re
M=os.path.join('D:'+os.sep,'sites','mercadolivre')
p=os.path.join(M,'app.js'); s=open(p,encoding='utf-8').read()
# remove tile MP e move Moda antes da Havaianas
mp=re.search(r"      '<a class=\"bt b-mp reveal\".*?</a>' \+\n",s,re.S).group(0)
s=s.replace(mp,'')
moda=re.search(r"      '<a class=\"bt b-moda reveal\".*?</a>' \+\n",s,re.S).group(0)
s=s.replace(moda,'')
hav=re.search(r"      '<a class=\"bt b-hav reveal\"",s).start()
s=s[:hav]+moda+s[hav:]
# header escuro sobre o capítulo da câmera
s=s.replace("    // contadores\n","    ScrollTrigger.create({ trigger: '#chap1', start: 'top 52px', end: 'bottom 52px', onToggle: function (t) { $('#hd').classList.toggle('dk', t.isActive); } });\n    // contadores\n")
s=s.replace("{ scale: .5, y: 140 }, { scale: 1.1, y: 0, ease: 'none', duration: 1 }","{ scale: .55, y: 120 }, { scale: 1, y: 0, ease: 'none', duration: 1 }")
open(p,'w',encoding='utf-8').write(s)
c=os.path.join(M,'apple.css'); t=open(c,encoding='utf-8').read()
t=t.replace(".chap-img{position:absolute;left:0;right:0;margin:auto;bottom:20vh;width:min(720px,78vw);height:auto;",".chap-img{position:absolute;left:0;right:0;margin:auto;bottom:19vh;height:min(44vh,440px);width:auto;max-width:86vw;")
t+="""
.hd.dk{background:rgba(0,0,0,.62);border-bottom-color:rgba(255,255,255,.14)}
.hd.dk .brand,.hd.dk .iconbtn,.hd.dk .cats a{color:#f5f5f7}.hd.dk .cats a:hover,.hd.dk .cats a.on,.hd.dk .iconbtn:hover{background:#ffffff1f;color:#fff}
.b-casa{background:var(--surface)}
"""
t=t.replace(".b-mp{",".b-mp-x{")
open(c,'w',encoding='utf-8').write(t)
