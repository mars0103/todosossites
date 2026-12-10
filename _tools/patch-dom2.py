import os, re
from PIL import Image
D = os.path.join('D:' + os.sep, 'sites', 'dominos')
O = os.path.join(D, 'img')

# tampa: recorte final sem faixa cinza
im = Image.open(os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'dom', 'lid.png')).convert('RGB'); w, h = im.size
im.crop((int(w * .055), int(h * .045), int(w * .945), int(h * .975))).resize((900, 900), Image.LANCZOS).save(os.path.join(O, 'caixa-tampa.webp'), quality=86, method=6)

p = os.path.join(D, 'style.css'); s = open(p, encoding='utf-8').read()
s = re.sub(r"\.inside\{[^}]*\}", ".inside{position:absolute;inset:0;background:#d9d2c3 url(img/caixa-interior.webp) 0 0/100% 100%;border-radius:3px;box-shadow:0 26px 50px rgba(0,0,0,.5),0 4px 8px rgba(0,0,0,.25)}", s, 1)
s = re.sub(r"\.liner\{[^}]*\}", ".liner{display:none}", s, 1)
s = s.replace(".pizza{position:absolute;left:50%;top:50%;width:80%;", ".pizza{position:absolute;left:50%;top:52.5%;width:66%;", 1)
s = re.sub(r"\.lid \.front\{[^}]*\}", ".lid .front{background:#e9e6df url(img/caixa-tampa.webp) 0 0/100% 100%;box-shadow:0 26px 50px rgba(0,0,0,.5),0 4px 8px rgba(0,0,0,.28)}", s, 1)
s = re.sub(r"\.lid \.back\{[^}]*\}", ".lid .back{background:#b89a72 url(img/caixa-verso.webp) 0 0/100% 100%;transform:rotateX(180deg);box-shadow:0 4px 8px rgba(0,0,0,.3)}", s, 1)
s = re.sub(r"\.lid \.edge\{[^}]*\}", ".lid .edge{display:none}", s, 1)
s = re.sub(r"\.lid-flap\{[^}]*\}", ".lid-flap{display:none}", s, 1)
s = re.sub(r"\.lid-logo\{[^}]*\}", ".lid-logo{position:absolute;left:50%;top:17%;width:38%;transform:translateX(-50%);mix-blend-mode:multiply;opacity:.93;filter:saturate(.92) contrast(1.02)}", s, 1)
s = s.replace("top:61%;text-align:center;font-weight:800;", "top:60%;text-align:center;mix-blend-mode:multiply;opacity:.93;font-weight:800;", 1)
s = s.replace("bottom:11%;transform:translateX(-50%);padding:9px 18px", "bottom:15%;transform:translateX(-50%);padding:9px 18px", 1)
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
a = j.index("  var ING = ["); b = j.index("  var BY = {}")
ing = """  var ING = [
    { id: 'mussarela', nome: 'Muçarela',   preco: 3.5, n: 7,  w: 17, z: 1, max: 3 },
    { id: 'tomate',    nome: 'Tomate',     preco: 2.5, n: 8,  w: 13, z: 2, max: 3 },
    { id: 'cebola',    nome: 'Cebola',     preco: 2.0, n: 9,  w: 13, z: 3, max: 3 },
    { id: 'pimentao',  nome: 'Pimentão',   preco: 2.5, n: 8,  w: 13, z: 3, max: 3 },
    { id: 'cogumelo',  nome: 'Cogumelo',   preco: 3.0, n: 7,  w: 12, z: 4, max: 3 },
    { id: 'bacon',     nome: 'Bacon',      preco: 4.0, n: 8,  w: 6,  z: 5, max: 3 },
    { id: 'azeitona',  nome: 'Azeitona',   preco: 2.5, n: 12, w: 7,  z: 6, max: 3 },
    { id: 'pepperoni', nome: 'Pepperoni',  preco: 4.5, n: 10, w: 13, z: 7, max: 3 },
    { id: 'manjericao',nome: 'Manjericão', preco: 2.0, n: 6,  w: 14, z: 8, max: 3 }
  ];
"""
j = j[:a] + ing + j[b:]
a = j.index("  /* ---------- jogar ingrediente ---------- */"); b = j.index("  function removerIng(id) {")
novo = """  /* ---------- jogar ingrediente ---------- */
  /* cada soltada manda uma porção fixa, espalhada pela pizza inteira (sorteia o ponto mais vazio) */
  function pontoLivre(id) {
    var melhor = null, md = -1;
    for (var k = 0; k < 18; k++) {
      var a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * .66, x = Math.cos(a) * r, y = Math.sin(a) * r, dmin = 9;
      for (var i = 0; i < S.pts.length; i++) {
        var q = S.pts[i], d = Math.hypot(q.x - x, q.y - y) * (q.id === id ? 1 : 1.7);
        if (d < dmin) dmin = d;
      }
      if (dmin > md) { md = dmin; melhor = { x: x, y: y }; }
    }
    return melhor;
  }
  function jogar(clientX, clientY) {
    var c = BY[S.hold]; if (!c) return;
    var r = pizza.getBoundingClientRect(), R = r.width / 2;
    var nx = (clientX - (r.left + R)) / R, ny = (clientY - (r.top + R)) / R;
    if (Math.hypot(nx, ny) > 1.12) return false;
    if ((S.doses[c.id] || 0) >= c.max) { toast('Já tem ' + c.nome.toLowerCase() + ' de sobra. Tire uma porção na nota.'); return; }
    S.doses[c.id] = (S.doses[c.id] || 0) + 1;
    for (var i = 0; i < c.n; i++) {
      var pt = pontoLivre(c.id); pt.id = c.id; S.pts.push(pt);
      var el = new Image(); el.className = 'top-piece'; el.alt = ''; el.draggable = false;
      el.src = img(c.id, 1 + Math.floor(Math.random() * 9));
      el.style.width = c.w + '%'; el.style.left = (50 + pt.x * 50) + '%'; el.style.top = (50 + pt.y * 50) + '%';
      el.style.zIndex = c.z * 100 + (++S.zc % 99);
      el.dataset.id = c.id;
      tops.appendChild(el);
      var rot = Math.round(rnd(-180, 180));
      gsap.set(el, { xPercent: -50, yPercent: -50, rotation: rot });
      S.pecas.push(el);
      if (!REDUZIDO) {
        var tcx = r.left + R + pt.x * R, tcy = r.top + R + pt.y * R;
        gsap.from(el, { x: clientX - tcx, y: clientY - tcy - 40, scale: rnd(1.5, 2), opacity: 0, rotation: rot + rnd(-200, 200), duration: rnd(.5, .75), delay: i * .05, ease: 'power3.out' });
        gsap.fromTo(el, { scaleX: 1.12, scaleY: .86 }, { scaleX: 1, scaleY: 1, duration: .5, delay: .6 + i * .05, ease: 'elastic.out(1,.4)' });
      }
    }
    if (!REDUZIDO) {
      gsap.fromTo(held, { y: 0 }, { y: 7, duration: .09, yoyo: true, repeat: 1, ease: 'power1.out' });
      gsap.fromTo(pizza, { y: 0 }, { y: 3, duration: .08, delay: .5, yoyo: true, repeat: 1 });
    }
    atualizaNota();
    return true;
  }
"""
j = j[:a] + novo + j[b:]
j = j.replace("pecas: [], zc: 0,", "pecas: [], pts: [], zc: 0,", 1)
j = j.replace("    S.pecas = S.pecas.filter(function (p) { return p.dataset.id !== id; });", "    S.pecas = S.pecas.filter(function (p) { return p.dataset.id !== id; });\n    S.pts = S.pts.filter(function (q) { return q.id !== id; });", 1)
j = j.replace("S.pecas = []; S.zc = 0;", "S.pecas = []; S.pts = []; S.zc = 0;", 1)
j = j.replace("'Clique na pizza para jogar ' + c.nome.toLowerCase() + '.'", "'Solte sobre a pizza: vai uma porção de ' + c.nome.toLowerCase() + '.'", 1)
j = j.replace("' porção') + ' na pizza. Pode fazer o pedido.'", "' porção') + ' de ingredientes. Pode fazer o pedido.'", 1)
open(p, 'w', encoding='utf-8').write(j)
print('ok')
