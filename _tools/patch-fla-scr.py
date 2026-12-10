import os
D = os.path.join('D:' + os.sep, 'sites', 'flamengo')
p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
h = h.replace('<span class="vtag" id="spotTag"></span>', '<canvas class="scratch" id="scratch"></canvas>\n          <span class="scr-hint" id="scrHint">raspe com o escudo</span>\n          <span class="vtag" id="spotTag"></span>', 1)
h = h.replace('<div class="cursor" id="cursor"', '<div class="crest-cur" id="crestCur" aria-hidden="true"></div>\n<div class="cursor" id="cursor"', 1)
open(p, 'w', encoding='utf-8').write(h)

p = os.path.join(D, 'style.css'); c = open(p, encoding='utf-8').read()
c += '''
/* raspadinha */
.scratch{position:absolute;inset:0;width:100%;height:100%;z-index:4;touch-action:none;cursor:none;transition:opacity .7s var(--ease)}
.scratch.done{opacity:0;pointer-events:none}
.spot-panel .vtag{z-index:5}
.scr-hint{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:5;padding:8px 18px;border-radius:99px;background:var(--red);color:#fff;font-family:var(--hand);font-weight:700;font-size:24px;white-space:nowrap;pointer-events:none;animation:pisca 1.2s steps(1) infinite;transition:opacity .4s}
.scr-hint.off{opacity:0}
.crest-cur{position:fixed;left:0;top:0;z-index:160;width:54px;height:67px;margin:-33px 0 0 -27px;pointer-events:none;opacity:0;background:url(img/crest.svg) center/contain no-repeat;filter:drop-shadow(0 8px 10px rgba(0,0,0,.4));transition:opacity .25s}
.crest-cur.on{opacity:1}
.crest-cur.on.down{filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
'''
open(p, 'w', encoding='utf-8').write(c)

p = os.path.join(D, 'main.js'); m = open(p, encoding='utf-8').read()
bloco = '''/* ====================== raspadinha: o escudo é o cursor ====================== */
const Scratch = (() => {
  const cv = $('#scratch'), ctx = cv.getContext('2d', { willReadFrequently: true }), cur = $('#crestCur'), hint = $('#scrHint');
  const crestImg = new Image(); crestImg.src = 'img/crest.svg';
  const done = new Set(); let id = null, down = false, last = null, tmr = 0, W = 0, H = 0;
  function foil() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); W = cv.width = Math.round(r.width * d); H = cv.height = Math.round(r.height * d);
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a1a18'); g.addColorStop(.5, '#4a2c28'); g.addColorStop(1, '#1b100f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .16; const s = W * .2, w = s * .81;
    for (let y = -s * .3, j = 0; y < H; y += s * 1.1, j++) for (let x = (j % 2 ? -w * .5 : 0); x < W; x += w * 1.3) if (crestImg.complete) ctx.drawImage(crestImg, x, y, w, s);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 900; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .08).toFixed(3) + ')'; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const sh = ctx.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
  }
  function cover(i) {
    id = i; clearTimeout(tmr);
    if (done.has(i)) { cv.classList.add('done'); hint.classList.add('off'); return; }
    cv.classList.remove('done'); hint.classList.remove('off'); foil();
  }
  function pos(e) { const r = cv.getBoundingClientRect(), d = W / r.width; return { x: (e.clientX - r.left) * d, y: (e.clientY - r.top) * d }; }
  function brush(a, b) {
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = W * .13;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function measure() {
    const sw = 40, sh = Math.max(10, Math.round(40 * H / W)), t = document.createElement('canvas'); t.width = sw; t.height = sh; const x = t.getContext('2d'); x.drawImage(cv, 0, 0, sw, sh);
    const d = x.getImageData(0, 0, sw, sh).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] < 90) n++; return n / (sw * sh);
  }
  function finish() { done.add(id); cv.classList.add('done'); hint.classList.add('off'); gsap.fromTo('#spotImg', { scale: 1.06 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.4)' }); }
  cv.addEventListener('pointerenter', () => cur.classList.add('on'));
  cv.addEventListener('pointerleave', () => { cur.classList.remove('on'); down = false; last = null; });
  cv.addEventListener('pointermove', e => {
    cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) rotate(' + (down ? -14 : -6) + 'deg)';
    if (!down) return; const p = pos(e); brush(last || p, p); last = p; hint.classList.add('off');
    clearTimeout(tmr); tmr = setTimeout(() => { if (measure() > .5) finish(); }, 120);
  });
  cv.addEventListener('pointerdown', e => { down = true; cur.classList.add('down'); cv.setPointerCapture(e.pointerId); last = pos(e); brush(last, last); });
  const up = () => { down = false; last = null; cur.classList.remove('down'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return { cover, done };
})();

'''
marc = '/* ====================== ídolos ====================== */'
m = m.replace(marc, bloco + marc, 1)
m = m.replace("    spotNome.textContent = d.nome.toLowerCase(); spotPos.textContent", "    Scratch.cover(d.i); spotNome.textContent = d.nome.toLowerCase(); spotPos.textContent", 1)
open(p, 'w', encoding='utf-8').write(m)
print('ok')
