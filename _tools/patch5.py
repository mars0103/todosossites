import os,re
D=os.path.join('D:'+os.sep,'sites','duo')
p=os.path.join(D,'scene.js'); t=open(p,encoding='utf-8').read()
a=t.index("    win: ["); b=t.index("    fim: [")
novo="""    win: [
      ['burst', null, 6, 8, 130, -12, 0, 7, 8], ['burst', null, 70, 14, 150, 10, 1, 8, 8],
      ['flag', 'jp', 3, 36, 52, -14, 0, 5.5, 14], ['flag', 'br', 86, 32, 52, 12, 1.2, 6, -10], ['flag', 'de', 88, 56, 44, -8, 2, 5, 18], ['flag', 'fr', 2, 58, 44, 10, .6, 5.6, 12],
      ['star', '#FFE066', 22, 6, 18, 0, .3, 3.5, 6], ['star', '#fff', 88, 6, 14, 0, 1.1, 4, 8], ['star', '#FFE066', 50, 3, 14, 0, 1.8, 3.2, 8],
      ['coin', null, 93, 44, 14, 12, .5, 4.5, 10], ['coin', null, 6, 50, 12, -10, 1.3, 4.2, 10], ['flame', null, 3, 22, 22, -8, .9, 5, 8], ['gem', null, 94, 22, 20, 8, .2, 5, 8]
    ],
"""
t=t[:a]+novo+t[b:]
open(p,'w',encoding='utf-8').write(t)
p=os.path.join(D,'style.css'); c=open(p,encoding='utf-8').read()
c+="""
/* baloes menores para caber em duas linhas no celular */
.panel .mwrap{width:132px}
#s2 .mwrap{width:168px}
.panel .bubble{max-width:calc(100% - 152px);padding:12px 14px}
"""
open(p,'w',encoding='utf-8').write(c)
print('ok')
