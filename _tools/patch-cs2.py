import os, re
D = os.path.join('D:' + os.sep, 'sites', 'coca-site')

# ---------------- HTML ----------------
p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
h = h.replace("family=Bebas+Neue&family=Poppins:wght@500;600;700;800&family=Space+Mono:wght@400;700", "family=Noto+Sans:wght@400;500;700;800;900&family=Space+Mono:wght@400;700")

# menu
a = h.index('<header class="nav"'); b = h.index('</header>', a) + len('</header>')
nav = '''<header class="nav" id="nav">
  <a class="brand" href="#topo" aria-label="Coca-Cola"><span class="logo"></span></a>
  <nav class="nav-l" aria-label="Principal">
    <a href="#como">Como funciona</a>
    <a href="#produtos">Sabores</a>
    <a href="#maquina">Máquina</a>
    <a href="#sobre">Sobre</a>
    <a href="#faq">Perguntas</a>
  </nav>
  <div class="nav-r">
    <span class="aviso">Conceito não oficial</span>
    <a class="cta" href="#maquina">Ir pra máquina</a>
  </div>
</header>'''
h = h[:a] + nav + h[b:]

# hero: sem fundo gelado, textos novos, sem faixa
h = h.replace('<div class="hero-bg"></div>', '')
h = h.replace('<p class="kick">Gelada e na hora</p>', '<p class="kick">Máquina gelada</p>')
h = h.replace('<h1>Aperta o número.<br><em>A gelada</em> desce.</h1>', '<h1>Aperte o número. A gelada desce.</h1>')
h = h.replace('''        <ul class="hero-stats"><li><b>6</b><span>sabores</span></li><li><b>3°C</b><span>de gelada</span></li><li><b>0</b><span>filas</span></li></ul>\n''', '')
a = h.index('<div class="marq"'); b = h.index('</div></div>', a) + len('</div></div>')
h = h[:a] + '''<div class="tabs"><div class="tabs-in"><a href="#como">Como funciona</a><a href="#produtos">Sabores</a><a class="on" href="#maquina">Máquina</a></div></div>

  <!-- Como funciona -->
  <section class="sec como" id="como">
    <div class="wrap center">
      <h2>Uma máquina de verdade, na sua tela</h2>
      <p class="sub">Escolha o refrigerante pelo número, pague com nota ou moeda, veja a lata cair, abra e sirva no copo com gelo.</p>
      <h3 class="mini">Como funciona?</h3>
      <ol class="steps">
        <li><span class="circ">1</span><b>Digite o número</b><p>Use o painel da máquina. Cada sabor tem um número de 1 a 6.</p></li>
        <li><span class="circ">2</span><b>Pague</b><p>Clique nas notas e moedas. Se passar do valor, vem troco.</p></li>
        <li><span class="circ">3</span><b>Retire e sirva</b><p>Pegue a lata na bandeja, abra e derrame no copo.</p></li>
      </ol>
    </div>
  </section>''' + h[b:]

# produtos
h = h.replace('<p class="kick dark">Os sabores</p>\n      <h2>Escolha o seu <em>número.</em></h2>', '<h2 class="left">Escolha o seu número</h2>')
h = h.replace('<p class="kick">A máquina</p>\n        <h2>Digite, pague e <em>retire.</em></h2>', '<h2>Digite, pague e retire</h2>')
h = h.replace('<p class="kick dark">Sobre este conceito</p>\n        <h2>Uma máquina que dá <em>vontade.</em></h2>', '<h2 class="left">Uma máquina que dá vontade</h2>')

# faq e rodape
a = h.index('<footer class="foot">'); b = h.index('</footer>', a) + len('</footer>')
faq = '''<section class="sec faq" id="faq">
  <div class="wrap center">
    <h2>Perguntas frequentes</h2>
    <div class="acc">
      <details><summary>Isso vende refrigerante de verdade?</summary><p>Não. É um site de conceito, feito para demonstração. Nenhuma compra ou pagamento real acontece aqui.</p></details>
      <details><summary>Posso comprar mais de uma bebida?</summary><p>Pode. Depois de servir no copo, clique em "Pegar outra" e a máquina fica liberada de novo.</p></details>
      <details><summary>O que acontece se eu pagar a mais?</summary><p>A máquina devolve o troco em moedas no copinho. Clique nele para recolher.</p></details>
    </div>
    <a class="btn btn-red" href="#maquina">Ir pra máquina</a>
  </div>
</section>
</main>

<footer class="foot">
  <div class="foot-in">
    <div class="foot-top"><span class="the">THE</span><span class="logo"></span><span class="the">COMPANY</span></div>
    <div class="foot-cols">
      <div><h4>Sobre o conceito</h4><a href="#como">Como funciona</a><a href="#produtos">Sabores</a><a href="#sobre">Sobre</a></div>
      <div><h4>Precisa de ajuda?</h4><a href="#faq">Perguntas frequentes</a><a href="#maquina">A máquina</a></div>
      <div><h4>Legal</h4><a>Site de conceito não oficial</a><a>Preços de exemplo</a></div>
    </div>
    <p class="foot-note">Site de conceito não oficial, criado para demonstração. Coca-Cola, Fanta, Sprite e Kuat são marcas de seus titulares. Nenhuma venda real é feita neste site.</p>
  </div>
</footer>'''
h = h[:a] + faq + h[b:]
# o </main> original ficava antes do footer; remover a duplicata anterior
h = h.replace('</section>\n</main>\n\n<section class="sec faq"', '</section>\n\n<section class="sec faq"', 1)
open(p, 'w', encoding='utf-8').write(h)

# ---------------- CSS ----------------
p = os.path.join(D, 'style.css'); s = open(p, encoding='utf-8').read()
s += r'''

/* =====================================================================
   Estilo da Coca-Cola: Noto Sans, barra branca, painel vermelho, rodapé preto
   ===================================================================== */
:root{--gray:#f4f4f4;--vermelho:#e60000;--font:'Noto Sans',system-ui,sans-serif}
body{font-family:var(--font);background:var(--gray);color:#000}
h1,h2,h3,h4{font-family:var(--font);font-weight:800;letter-spacing:-.045em}

/* menu */
.nav{display:flex;align-items:center;gap:0;height:72px;background:#fff;color:#000;box-shadow:0 1px 0 rgba(0,0,0,.08)}
.brand{order:1;width:118px;height:36px;color:var(--vermelho);margin-right:34px}
.brand:hover{transform:none}
.nav-l{order:2;gap:clamp(16px,2.2vw,34px);flex:1}
.nav-l a{font-weight:700;font-size:14px;padding:6px 2px;color:#000}
.nav-l a::after{background:#000;height:2px}
.nav-r{order:3;gap:16px}
.aviso{color:#6c6c6c;font-weight:500}
.cta{background:var(--vermelho);color:#fff;box-shadow:none;font-weight:700;padding:11px 22px}
.cta:hover{background:#c40000;transform:none;box-shadow:none}

/* hero: painel vermelho arredondado */
.hero{margin:92px 20px 0;min-height:calc(100vh - 112px);padding-top:0;border-radius:28px;background:linear-gradient(100deg,#650000 0%,#a30000 34%,#e60000 100%);box-shadow:0 20px 50px rgba(120,0,0,.25)}
.hero::before{content:"";position:absolute;right:-8%;top:50%;width:70%;aspect-ratio:1;transform:translateY(-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,80,70,.55),rgba(255,40,40,0) 62%)}
.hero-in{padding:0 clamp(28px,5vw,84px)}
.kick{font-family:var(--font);font-weight:700;font-size:14px;letter-spacing:0;text-transform:none;opacity:.9}
.hero h1{margin:14px 0 20px;font-family:var(--font);font-weight:800;font-size:clamp(46px,5.6vw,92px);line-height:1;letter-spacing:-.05em;text-shadow:none;max-width:9.5em}
.lead{font-size:clamp(16px,1.2vw,19px);max-width:30em;line-height:1.5}
.btn{height:50px;padding:0 28px;font-weight:700;font-size:15px;box-shadow:none}
.btn-w{background:#fff;color:#000}.btn-w:hover{background:#f0f0f0;transform:none;box-shadow:none}
.btn-o{border:1.5px solid #fff;color:#fff}.btn-o:hover{background:#fff;color:#000}
.btn-red{background:var(--vermelho);color:#fff;margin-top:34px}.btn-red:hover{background:#c40000}
.scroll{display:none}

/* faixa de abas */
.tabs{display:flex;justify-content:center;margin:26px 0 0}
.tabs-in{display:flex;gap:4px;padding:6px;border-radius:14px;background:#6c6c6c;box-shadow:0 8px 22px rgba(0,0,0,.18)}
.tabs-in a{padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;color:rgba(255,255,255,.7);position:relative}
.tabs-in a.on{color:#fff}
.tabs-in a.on::after{content:"";position:absolute;left:22px;right:22px;bottom:6px;height:2px;background:#fff}
.tabs-in a:hover{color:#fff}

/* seções claras */
.sec{padding:clamp(60px,7vw,100px) 0;background:transparent}
.sec h2,.maq-head h2{font-family:var(--font);font-weight:800;font-size:clamp(30px,3.4vw,52px);line-height:1.05;letter-spacing:-.05em;margin:0}
.center{text-align:center}
.center h2{max-width:20em;margin:0 auto}
.sub{max-width:44em;margin:18px auto 0;font-size:16px;line-height:1.6;color:#353535}
.mini{margin:54px 0 30px;font-size:26px;letter-spacing:-.04em}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;max-width:1000px;margin:0 auto}
.steps li{display:flex;flex-direction:column;align-items:center;gap:10px}
.circ{display:grid;place-items:center;width:54px;height:54px;border-radius:50%;border:2.5px solid #000;font-weight:800;font-size:24px;letter-spacing:0}
.steps b{font-size:15px;margin-top:6px}
.steps p{font-size:14px;line-height:1.5;color:#353535;max-width:18em}

.cards{gap:20px}
.card{border-radius:22px;box-shadow:none}
.card h3{font-family:var(--font);font-weight:800;font-size:34px;letter-spacing:-.05em;line-height:1.02;max-width:58%}
.card p{font-size:14px;font-weight:500}
.card .num{font-family:var(--font);font-weight:900;font-size:74px;letter-spacing:-.06em}
.card .go{font-weight:700;box-shadow:none}
.left{text-align:left}

/* máquina: painel escuro arredondado */
.maq{margin:0 20px;border-radius:28px;padding:44px 0 40px;min-height:0}
.maq-wrap{max-width:1500px}
.maq-head{margin-bottom:10px}
.maq-head h2{font-size:clamp(28px,2.8vw,42px);color:#fff}
.maq-bg{border-radius:28px}
.passos li{font-weight:500}
.wallet h3{font-family:var(--font);letter-spacing:.1em}

/* sobre */
.sobre-g{align-items:center}
.sobre .txt{font-size:16px;color:#353535;line-height:1.6}
.feat li{background:#fff;border:0;border-radius:18px}
.feat b{font-family:var(--font);font-weight:800;letter-spacing:-.04em;font-size:30px}
.feat span{font-weight:700;font-size:16px}

/* faq */
.acc{max-width:820px;margin:34px auto 0;text-align:left}
.acc details{border-bottom:1px solid #d5d5d5;padding:18px 4px}
.acc summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:17px;letter-spacing:-.03em}
.acc summary::-webkit-details-marker{display:none}
.acc summary::after{content:"";width:9px;height:9px;border-right:2px solid #000;border-bottom:2px solid #000;transform:rotate(45deg) translateY(-2px);transition:transform .25s}
.acc details[open] summary::after{transform:rotate(-135deg)}
.acc p{margin-top:12px;font-size:15px;line-height:1.6;color:#353535;max-width:46em}

/* rodapé preto */
.foot{background:#000;color:#fff;padding:60px 0 40px;margin-top:40px}
.foot-in{display:block;max-width:1360px;grid-template-columns:none}
.foot-top{display:flex;align-items:center;gap:10px;padding-bottom:28px;border-bottom:1px solid #353535}
.foot-top .the{font-size:11px;font-weight:700;letter-spacing:.14em}
.foot-top .logo{width:150px;height:46px;color:#fff}
.foot-cols{display:grid;grid-template-columns:repeat(3,200px);gap:40px;padding:34px 0}
.foot-cols h4{margin:0 0 14px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#bdbdbd}
.foot-cols a{display:block;margin-bottom:10px;font-size:13px;font-weight:700;letter-spacing:0;color:#fff}
.foot-note{max-width:60em;padding-top:26px;border-top:1px solid #353535;font-size:12px;line-height:1.6;color:#bdbdbd;opacity:1}

/* textos flutuantes e splash sem Bebas */
#fly .fl{font-family:var(--font);font-weight:900;letter-spacing:-.04em;font-size:48px;text-transform:uppercase}
.sp-in p{font-family:var(--font);font-weight:700;font-size:20px;letter-spacing:0}

@media (max-width:1180px){.hero{margin:84px 12px 0}.steps{grid-template-columns:1fr}.foot-cols{grid-template-columns:1fr 1fr}.maq{margin:0 12px}}
'''
open(p, 'w', encoding='utf-8').write(s)

# JS: reveal nao deve pegar kick inexistente; ok. Ajustes de rolagem
p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
open(p, 'w', encoding='utf-8').write(j)
print('ok')
