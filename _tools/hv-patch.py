import os,re
p=os.path.join('D:'+os.sep,'sites','havaianas','main.js')
s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert a in s, a[:60]
    s=s.replace(a,b,cnt)
rep("}).then(iniciar);","}).then(function () { return window.Stage3D ? 0 : new Promise(function (r) { addEventListener('stage3d', r, { once: true }); }); }).then(function () { S3 = window.Stage3D; wire3d(); iniciar(); });")
rep("  var stage = $('#stage'), layer = $('#pinsLayer'), baseImg = $('#baseImg');","  var stage = $('#stage'), layer = $('#pinsLayer'), baseImg = $('#baseImg'), S3;\n  function wire3d() {\n    S3.onPick = function (it) { seleciona(it); };\n    S3.onMove = function (it, fora) { stage.classList.toggle('out', !!fora); };\n    S3.onDrop = function (it, fora) { stage.classList.remove('out'); if (fora) tira(it); };\n  }")
rep("    gsap.fromTo(baseImg, { opacity: 0, scale: .9, rotate: -4 }, { opacity: 1, scale: 1, rotate: 0, duration: .55, ease: 'back.out(1.6)' });\n    baseImg.src = c.img; baseImg.style.transform = '';","    loadImg(c.img).then(function (im) { if (S.base === c) S3.setBase(c, im); });")
rep("    stage.addEventListener('pointerdown', function (e) { if (e.target === stage || e.target === baseImg || e.target.classList.contains('stage-bg')) seleciona(null); });\n","")
# ghost drop
rep("if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) coloca(p, { x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height });","if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) coloca(p, S3.toStage(ev.clientX, ev.clientY));")
# coloca..acao block
a=s.index("  function coloca(p, at, silent) {")
b=s.index("  function seleciona(it)")
new='''  function coloca(p, at, silent) {
    if (S.placed.length >= MAXPINS) { toast('máximo de ' + MAXPINS + ' pins. tire um para colocar outro.'); return null; }
    at = at || livre(); var it = { uid: ++S.uid, data: p, x: clamp(at.x, .05, .95), y: clamp(at.y, .05, .95), r: rnd(-18, 18), s: 1 };
    it.wf = larguraPct(it) / 100; S.placed.push(it);
    loadImg(p.img).then(function (im) { if (S.placed.indexOf(it) >= 0) S3.addPin(it, im); });
    if (!silent) { seleciona(it); atualizaTray(); resumo(); }
    return it;
  }
  function posiciona(it) { it.wf = larguraPct(it) / 100; S3.updatePin(it); }
'''
s=s[:a]+new+s[b:]
rep("function seleciona(it) { S.sel = it; S.placed.forEach(function (p) { p.el.classList.toggle('sel', p === it); }); if (it) it.el.style.zIndex = 20 + it.uid; atualizaToolbar(); }","function seleciona(it) { S.sel = it; S3.select(it); atualizaToolbar(); }")
rep("    gsap.to(it.el, { scale: 1.6, opacity: 0, rotate: '+=40', duration: .35, ease: 'power2.in', onComplete: function () { it.el.remove(); } });","    S3.removePin(it);")
rep("S.placed.slice().forEach(function (p) { p.el.remove(); }); S.placed = []; S.sel = null;","S3.clear(); S.placed = []; S.sel = null; S3.select(null);")
rep("  addEventListener('resize', function () { S.placed.forEach(posiciona); });\n","")
# miniatura
a=s.index("  function miniatura() {")
b=s.index("  function adicionar()")
new='''  function miniatura() {
    return new Promise(function (res) {
      var im = new Image(); im.onload = function () {
        var W = 360, H = Math.round(360 * 1.06), c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
        x.fillStyle = TINTS[S.chin.indexOf(S.base) % TINTS.length]; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H); res(c.toDataURL('image/jpeg', .85));
      }; im.src = S3.snapshot();
    });
  }
'''
s=s[:a]+new+s[b:]
open(p,'w',encoding='utf-8').write(s)
