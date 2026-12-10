p='D:/sites/stanley/js/cup3d.js'; s=open(p,encoding='utf8').read()
s=s.replace("const mesh=(geo,mat,part,cast=true)=>{ const m=new THREE.Mesh(geo,mat); m.userData.part=part; m.castShadow=cast; m.receiveShadow=true;","const mesh=(geo,mat,part,cast=true)=>{ const m=new THREE.Mesh(geo,mat); m.userData.part=part; m.castShadow=cast&&part!=='straw'; m.receiveShadow=part!=='straw';")
s=s.replace("kind==='slide'?0.5:3.5);","kind==='slide'?0.5:(this.strawLen||8)*0.85+1);")
s=s.replace("const L1=Rd*0.5,W1=0.9;","const L1=Rd*0.4,W1=0.9;")
s=s.replace("const L2=Rd*0.62,W2=1.4;","const L2=Rd*0.42,W2=1.45;")
s=s.replace("const x=pos?this.R*0.62:0;","const x=pos?this.R*0.52:0;")
open(p,'w',encoding='utf8').write(s)
m='D:/sites/stanley/js/main.js'; s=open(m,encoding='utf8').read()
s=s.replace("app.dataset.theme=theme;","app.dataset.theme=theme; document.body.dataset.theme=theme;")
open(m,'w',encoding='utf8').write(s)
c='D:/sites/stanley/css/style.css'; s=open(c,encoding='utf8').read()
s=s.replace(".hint{position:absolute;left:44px;top:calc(var(--top) + 300px);",".hint{position:absolute;left:44px;top:calc(var(--top) + 270px);width:200px;white-space:normal!important;line-height:1.5;border-radius:14px!important;")
s=s.replace("/* painel */","""body[data-theme=light] .top{color:var(--ink);background:none}
body[data-theme=light] .brand-logo{color:var(--ink)}
body[data-theme=light] .tbtn{background:rgba(16,32,26,.1);color:var(--ink)}
body[data-theme=light] .tbtn:hover:not(:disabled){background:rgba(16,32,26,.2)}
/* painel */""")
open(c,'w',encoding='utf8').write(s)
h='D:/sites/stanley/index.html'; s=open(h,encoding='utf8').read()
s=s.replace('Arraste para girar &middot; Role para zoom &middot; Clique numa parte para personalizar','Arraste: girar 360&deg;<br>Role: zoom<br>Clique numa parte: personalizar')
open(h,'w',encoding='utf8').write(s)
