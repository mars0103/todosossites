import os
M = os.path.join('D:' + os.sep, 'sites', 'mercadolivre')
p = os.path.join(M, 'app.js'); s = open(p, encoding='utf-8').read()
old = "gsap.delayedCall(1.6, function () { setState('ok'); printReceipt(); gsap.delayedCall(2.6, function () { finish('Cartão de crédito em ' + par + 'x', 'aprovado'); }); });"
assert old in s
new = "gsap.delayedCall(1.6, function () { setState('ok'); printReceipt(); gsap.delayedCall(2.2, function () { enableTear(par); }); });"
s = s.replace(old, new)
fn = r'''
    /* rasgar o comprovante com o mouse */
    function rip() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), n = Math.floor(ctx.sampleRate * .38), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.4) * (Math.random() > .5 ? 1 : .2);
        var src = ctx.createBufferSource(); src.buffer = buf; var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500; var g = ctx.createGain(); g.gain.value = .45;
        src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      } catch (e) {}
    }
    function enableTear(par) {
      var torn = false, dragR = false, sx0 = 0, sy0 = 0, fin = function () { finish('Cartão de crédito em ' + par + 'x', 'aprovado'); };
      hint.innerHTML = 'Segure o <b>comprovante</b> e puxe<br>para destacar da maquininha ✂️'; hint.classList.add('is-ready');
      var go2 = document.createElement('button'); go2.className = 'lnk'; go2.type = 'button'; go2.textContent = 'ou concluir o pedido'; $('#manual').replaceWith(go2); go2.addEventListener('click', function () { if (!torn) { torn = true; fin(); } });
      receipt.classList.add('tearable'); gsap.fromTo(receipt, { rotation: -1.5 }, { rotation: 1.5, duration: .35, yoyo: true, repeat: 5, ease: 'sine.inOut', clearProps: 'rotation' });
      receipt.addEventListener('pointerdown', function (e) {
        if (torn) return; dragR = true; sx0 = e.clientX; sy0 = e.clientY; receipt.setPointerCapture(e.pointerId); receipt.style.zIndex = 6; receipt.classList.add('grab');
        gsap.to(receipt, { scale: 1.05, duration: .2, overwrite: 'auto' });
      });
      receipt.addEventListener('pointermove', function (e) {
        if (!dragR) return; var dx = e.clientX - sx0, dy = e.clientY - sy0, dist = Math.hypot(dx, dy);
        gsap.to(receipt, { x: dx, y: dy, rotation: clamp(dx * .07, -20, 20), duration: .25, ease: 'power3.out', overwrite: 'auto' });
        receipt.classList.toggle('ready', dist > 110);
      });
      function up(e) {
        if (!dragR) return; dragR = false; receipt.classList.remove('grab'); var dx = e.clientX - sx0, dy = e.clientY - sy0;
        if (Math.hypot(dx, dy) > 110) {
          torn = true; rip(); receipt.classList.remove('ready');
          gsap.to(receipt, { x: dx + (dx >= 0 ? 320 : -320), y: dy - 240, rotation: dx >= 0 ? 34 : -34, autoAlpha: 0, duration: .75, ease: 'power2.in' });
          hint.innerHTML = 'Comprovante destacado ✂️'; say('Rasgou! Finalizando seu pedido…');
          gsap.delayedCall(1.1, fin);
        } else { receipt.classList.remove('ready'); gsap.to(receipt, { x: 0, y: 0, rotation: 0, scale: 1, duration: .8, ease: 'elastic.out(1,.55)', overwrite: 'auto', onComplete: function () { receipt.style.zIndex = ''; } }); }
      }
      receipt.addEventListener('pointerup', up); receipt.addEventListener('pointercancel', up);
    }
'''
s = s.replace("    function startPay() {\n      busy = true;", fn + "    function startPay() {\n      busy = true;", 1)
open(p, 'w', encoding='utf-8').write(s)
c = os.path.join(M, 'style.css'); t = open(c, encoding='utf-8').read()
t += """
.pt-receipt.tearable{cursor:grab;touch-action:none;pointer-events:auto;transition:box-shadow .25s}
.pt-receipt.tearable::after{content:"puxe ✂";position:absolute;left:50%;top:-1.9em;transform:translateX(-50%);background:var(--y);color:#111;font-weight:800;font-size:.82em;padding:.3em .8em;border-radius:99px;white-space:nowrap;animation:bob 1s ease-in-out infinite alternate}
@keyframes bob{to{transform:translateX(-50%) translateY(-.4em)}}
.pt-receipt.grab{cursor:grabbing;box-shadow:0 1.6em 2.6em rgba(0,0,0,.45)}.pt-receipt.grab::after{display:none}
.pt-receipt.ready{box-shadow:0 0 0 .3em rgba(0,166,80,.65),0 1.6em 2.6em rgba(0,0,0,.45)}
"""
open(c, 'w', encoding='utf-8').write(t)
print('ok')
