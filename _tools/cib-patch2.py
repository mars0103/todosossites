R='D:/sites/chinainbox/'
t=R+'_build/index.tpl.html'; h=open(t,encoding='utf8').read()
a='<span class="box__plush"><img id="boxPlush" src="assets/img/plush-tigre.webp" alt="" width="246" height="232"></span>'
assert a in h
h=h.replace(a,'<span class="box__plush" id="boxPlush"><img data-id="tigre" src="assets/img/plush-tigre.webp" alt="Pelúcia Tigre Branco" width="237" height="231"><img data-id="passaro" src="assets/img/plush-passaro.webp" alt="Pelúcia Pássaro Vermelho" width="245" height="249"><img data-id="dragao" src="assets/img/plush-dragao.webp" alt="Pelúcia Dragão Azul" width="233" height="249"></span>')
open(t,'w',encoding='utf8').write(h)
j=R+'js/main.js'; m=open(j,encoding='utf8').read()
a="""el('div', 'slot', `<img src="${g.img}" alt=""><span>${g.curto}</span>`)"""
assert a in m; m=m.replace(a,"""el('div', 'slot', `<img class="sil" src="${g.img}" alt=""><img class="col" src="${g.img}" alt=""><span>${g.curto}</span>`)""")
a="boxPlush.src = g.img; boxPlush.alt = `Pelúcia ${g.nome}`;"
assert a in m; m=m.replace(a,"$$('img', boxPlush).forEach(im => { const on = im.dataset.id === g.id; im.style.opacity = on ? 1 : 0; im.setAttribute('aria-hidden', on ? 'false' : 'true'); });")
open(j,'w',encoding='utf8').write(m)
c=R+'css/style.css'; s=open(c,encoding='utf8').read()
a=""".slot img{width:84%;height:auto;filter:brightness(0) opacity(.28);transition:filter .6s}
.slot.is-got{background:var(--cream)}
.slot.is-got img{filter:none}"""
assert a in s
s=s.replace(a,""".slot{transition:background-color .5s}
.slot img{position:absolute;left:8%;top:50%;width:84%;height:auto;transform:translateY(-50%)}
.slot .sil{filter:brightness(0);opacity:.28}
.slot .col{opacity:0;transition:opacity .6s}
.slot.is-got{background:var(--cream)}
.slot.is-got .sil{opacity:0}
.slot.is-got .col{opacity:1}""")
a=".box__plush img{width:100%;height:auto;filter:drop-shadow(0 18px 20px rgba(0,0,0,.35))}"
assert a in s
s=s.replace(a,".box__plush{height:250px}\n.box__plush img{position:absolute;left:0;bottom:0;width:100%;height:auto;filter:drop-shadow(0 18px 20px rgba(0,0,0,.35));opacity:0}")
open(c,'w',encoding='utf8').write(s)
print('ok')
