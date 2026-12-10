import os
D = os.path.join('D:' + os.sep, 'sites', 'dominos')

p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
splash = '''<!-- Splash de abertura -->
<div class="splash" id="splash" role="presentation">
  <i class="sp-ring sp-r1"></i><i class="sp-ring sp-r2"></i><i class="sp-ring sp-r3"></i>
  <div class="sp-in">
    <img class="sp-logo" src="img/logo-domino.webp" alt="Domino's">
    <p class="sp-name">Domino's <span>Pizza</span></p>
    <div class="sp-bar"><i></i></div>
    <p class="sp-t">Esquentando o forno</p>
  </div>
</div>

'''
h = h.replace('<header class="top">', splash + '<header class="top">', 1)
open(p, 'w', encoding='utf-8').write(h)

p = os.path.join(D, 'style.css'); s = open(p, encoding='utf-8').read()
s += '''
/* ---------- splash ---------- */
.splash{position:fixed;inset:0;z-index:200;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 42%,#0A86C4,#006491 55%,#00476B);transition:transform .75s cubic-bezier(.77,0,.18,1)}
.splash.sai{transform:translateY(-100%)}
.sp-ring{position:absolute;left:50%;top:44%;width:30vmin;height:30vmin;margin:-15vmin 0 0 -15vmin;border-radius:50%;border:3px solid rgba(255,255,255,.35);opacity:0;animation:spRing 2.4s cubic-bezier(.2,.7,.3,1) infinite}
.sp-r2{animation-delay:.5s}.sp-r3{animation-delay:1s}
@keyframes spRing{0%{opacity:.8;transform:scale(.6)}100%{opacity:0;transform:scale(3.4)}}
.sp-in{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.sp-logo{width:min(46vmin,260px);height:auto;filter:drop-shadow(0 22px 22px rgba(0,0,0,.35));animation:spLogo 1.1s var(--pop) both,spBalanca 3s ease-in-out 1.1s infinite}
@keyframes spLogo{0%{transform:translateY(-70vh) rotate(-200deg) scale(.5);opacity:0}55%{opacity:1}75%{transform:translateY(0) rotate(8deg) scale(1.12,.9)}100%{transform:none}}
@keyframes spBalanca{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) translateY(-6px)}}
.sp-name{margin:6px 0 0;font-weight:800;font-size:clamp(34px,7vmin,54px);letter-spacing:-.04em;color:#fff;line-height:.95;animation:spUp .6s var(--ease) .7s both}
.sp-name span{display:block;font-size:.46em;letter-spacing:.34em;text-transform:uppercase;color:#fff;opacity:.9;margin-top:6px}
.sp-bar{width:min(56vw,240px);height:8px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden;margin-top:12px;animation:spUp .5s var(--ease) .9s both}
.sp-bar i{display:block;height:100%;width:0;border-radius:99px;background:#fff;animation:spCarrega 2s cubic-bezier(.4,0,.2,1) 1s forwards}
@keyframes spCarrega{to{width:100%}}
.sp-t{margin:0;font-size:13px;font-weight:600;color:rgba(255,255,255,.85);letter-spacing:.04em;animation:spUp .5s var(--ease) 1s both}
@keyframes spUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
'''
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
j = j.replace("  gsap.set(lid, { rotationX: 0 });", """  /* splash: some sozinha depois de carregar, ou ao clicar */
  (function () {
    var sp = $('#splash'), ido = false;
    function some() { if (ido) return; ido = true; sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 800); }
    sp.addEventListener('click', some);
    setTimeout(some, REDUZIDO ? 500 : 3200);
  })();
  gsap.set(lid, { rotationX: 0 });""", 1)
open(p, 'w', encoding='utf-8').write(j)
print('ok')
