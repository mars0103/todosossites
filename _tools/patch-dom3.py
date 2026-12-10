import os, re
D = os.path.join('D:' + os.sep, 'sites', 'dominos')

p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
h = h.replace('<div class="crust-bake" id="crustbake"></div>', '<img class="massa massa-bake" src="img/massa-assada.webp" alt="" draggable="false">', 1)
h = h.replace('<meta name="theme-color" content="#006491">', '<meta name="theme-color" content="#006491">', 1)
open(p, 'w', encoding='utf-8').write(h)

p = os.path.join(D, 'style.css'); s = open(p, encoding='utf-8').read()
s = s.replace("background:#8E979F url(img/bancada.webp) center/cover fixed", "background:#0A6FA0 url(img/bancada-azul.webp) center/cover fixed", 1)
s = s.replace("radial-gradient(ellipse at 50% 46%,rgba(255,255,255,.1),rgba(20,30,40,.38) 100%)", "radial-gradient(ellipse at 50% 46%,rgba(255,255,255,.08),rgba(0,30,60,.42) 100%)", 1)
s = re.sub(r"\.pizza\{position:absolute;[^}]*\}", ".pizza{position:absolute;left:50%;top:52.5%;width:66%;aspect-ratio:1;opacity:0;--bake:0;filter:drop-shadow(0 8px 10px rgba(0,0,0,.4))}", s, 1)
s = s.replace(".massa{width:100%;height:100%;object-fit:contain;user-select:none}", ".massa{width:100%;height:100%;object-fit:contain;user-select:none}\n.massa-bake{position:absolute;inset:0;opacity:var(--bake)}", 1)
s = re.sub(r"\.crust-bake\{[^}]*\}", "", s, 1)
s = s.replace(".top-piece{position:absolute;height:auto;", ".top-piece,.top-bk{position:absolute;height:auto;", 1)
s = s.replace(".top-piece.melt{", ".top-piece.melt-unused{", 1)
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
# mussarela ralada
j = j.replace("{ id: 'mussarela', nome: 'Muçarela',   preco: 3.5, n: 7,  w: 17, z: 1, max: 3 }", "{ id: 'mussarela', nome: 'Muçarela',   preco: 3.5, n: 9,  w: 15, z: 1, max: 3 }", 1)
# gemeo assado
j = j.replace("      el.dataset.id = c.id;\n      tops.appendChild(el);\n      var rot = Math.round(rnd(-180, 180));\n      gsap.set(el, { xPercent: -50, yPercent: -50, rotation: rot });\n      S.pecas.push(el);",
"""      el.dataset.id = c.id;
      tops.appendChild(el);
      var rot = Math.round(rnd(-180, 180));
      gsap.set(el, { xPercent: -50, yPercent: -50, rotation: rot });
      S.pecas.push(el);
      /* versao assada da mesma peca, escondida ate o forno */
      var bk = new Image(); bk.className = 'top-bk'; bk.alt = ''; bk.draggable = false;
      bk.src = el.src.replace(/-(\\d)\\.png$/, '-b-$1.png');
      bk.style.cssText = el.style.cssText; bk.style.zIndex = (parseInt(el.style.zIndex, 10) + 50);
      bk.dataset.id = c.id; tops.appendChild(bk);
      gsap.set(bk, { xPercent: -50, yPercent: -50, rotation: rot, opacity: 0 });
      el.__bk = bk;""", 1)
j = j.replace("xs.forEach(function (p, i) { gsap.to(p, {", "xs.forEach(function (p, i) { if (p.__bk) p.__bk.remove(); gsap.to(p, {", 1)
j = j.replace("S.pecas.forEach(function (p) { p.remove(); });", "S.pecas.forEach(function (p) { if (p.__bk) p.__bk.remove(); p.remove(); });", 1)
# forno: troca pelas versoes assadas
a = j.index("    tl.add(function () { tt.textContent = 'Derretendo o queijo';")
b = j.index("    tl.add(bolhas, D * .45);")
j = j[:a] + """    tl.add(function () {
      tt.textContent = 'Derretendo o queijo';
      S.pecas.forEach(function (p, i) {
        var bk = p.__bk; if (!bk) return;
        var d = rnd(0, D * .35);
        gsap.to(bk, { opacity: 1, scale: p.dataset.id === 'mussarela' ? 1.12 : 1, duration: D * .45, delay: d, ease: 'power1.inOut' });
        gsap.to(p, { opacity: 0, duration: D * .3, delay: d + D * .25, ease: 'power1.in' });
      });
    }, D * .25);
""" + j[b:]
j = j.replace("tl.add(bolhas, D * .45);", "tl.add(bolhas, D * .5);", 1)
j = j.replace("gsap.set(pizza, { '--bake': 0, opacity: 0, scale: .9, xPercent: -50, yPercent: -50, y: 0 });", "gsap.set(pizza, { '--bake': 0, opacity: 0, scale: .9, xPercent: -50, yPercent: -50, y: 0 });", 1)
open(p, 'w', encoding='utf-8').write(j)
print('ok')
