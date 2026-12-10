import os
R = os.path.join('D:' + os.sep, 'sites', 'dona-maria')
p = os.path.join(R, 'main.js')
s = open(p, encoding='utf-8').read()
a = s.index("  function positionBowls() {"); b = s.index("  function refreshTaken")
new = """  function positionBowls() {
    const bs = $$('.bowl', el.bowls); const n = bs.length; if (!n) return;
    const mB = Math.ceil(n / 2), mA = n - mB, maxm = mB;
    let D = Math.min(15, mB > 1 ? (51.5 - 4.5 * (mB - 1)) / mB : 15);
    D = mobile ? 13 : Math.max(11.5, D);
    bs.forEach((b) => b.style.setProperty('--bs', D * U + 'px'));
    if (mobile) { bs.forEach((b) => { b.style.left = b.style.top = ''; }); return; }
    const p = maxm > 1 ? Math.min(D + 4, (51.5 - D) / (maxm - 1)) : 0;
    const even = mA === mB;
    bs.forEach((b, i) => {
      const colB = i % 2 === 0, k = Math.floor(i / 2), m = colB ? mB : mA;
      const y = (k - (m - 1) / 2) * p + (even ? (colB ? -p / 4 : p / 4) : 0);
      const x = (colB ? 24.5 : 9.5) + 2.5 * (1 - Math.pow(y / 28, 2));
      b.style.left = (x + 31) * U + 'px'; b.style.top = (36 + y) * U + 'px';
    });
  }
"""
s = s[:a] + new + s[b:]
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(R, 'style.css')
s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    assert a in s, a
    s = s.replace(a, b)
rep("#card{position:absolute;z-index:3;left:calc(var(--u)*2);bottom:calc(var(--u)*2.6);width:calc(var(--u)*22.5);", "#card{position:absolute;z-index:3;left:calc(var(--u)*38);bottom:calc(var(--u)*2.4);width:calc(var(--u)*31);")
rep("#tray-wrap{position:absolute;z-index:3;left:calc(var(--u)*32.5);top:calc(50% - var(--u)*16.6);width:calc(var(--u)*51);}", "#tray-wrap{position:absolute;z-index:3;left:calc(var(--u)*37.5);top:calc(50% - var(--u)*21);width:calc(var(--u)*46);}")
rep("#foot{position:absolute;z-index:4;left:50%;bottom:calc(var(--u)*.9);transform:translateX(-50%);", "#foot{position:absolute;z-index:4;left:50%;margin-left:calc(var(--u)*17);bottom:calc(var(--u)*1);")
rep(".bowl .food{position:absolute;left:14%;top:14%;width:72%;height:72%;", ".bowl .food{position:absolute;left:11%;top:11%;width:78%;height:78%;")
rep(".bowl:hover{transform:scale(1.07) rotate(-2deg);", ".bowl:hover{transform:scale(1.1) rotate(-2deg);z-index:6;")
rep("white-space:nowrap;font-weight:800;font-size:calc(var(--u)*.78);line-height:1.1;text-transform:uppercase;border:calc(var(--u)*.12) solid var(--black);background:var(--cream);box-shadow:calc(var(--u)*.14) calc(var(--u)*.14) 0 var(--black);pointer-events:none;max-width:calc(var(--bs) * 1.55)}",
    "font-weight:800;font-size:calc(var(--u)*1.12);line-height:1.05;text-transform:uppercase;border:calc(var(--u)*.16) solid var(--black);background:var(--cream);box-shadow:calc(var(--u)*.2) calc(var(--u)*.2) 0 var(--black);pointer-events:none;width:max-content;max-width:calc(var(--bs) * 1.15)}")
rep(".bowl .tag b{padding:calc(var(--u)*.22) calc(var(--u)*.4);overflow:hidden;text-overflow:ellipsis;font-weight:800}", ".bowl .tag b{padding:calc(var(--u)*.3) calc(var(--u)*.5);font-weight:800;flex:1;align-self:center}")
rep("padding:calc(var(--u)*.22) calc(var(--u)*.4);font-family:var(--display);font-weight:400;letter-spacing:.03em;font-size:1.05em}", "padding:calc(var(--u)*.3) calc(var(--u)*.55);display:grid;place-items:center;font-family:var(--display);font-weight:400;letter-spacing:.03em;font-size:1.25em}")
rep("bottom:calc(var(--u)*-.9);transform:translateX(-50%) rotate(-3deg)", "bottom:calc(var(--u)*-1.5);transform:translateX(-50%) rotate(-3deg)")
rep(".bowl .key{position:absolute;left:2%;top:4%;width:22%;height:22%;border-radius:50%;background:var(--black);color:var(--cream);font-weight:800;font-size:calc(var(--u)*.85);", ".bowl .key{position:absolute;left:0;top:2%;width:22%;height:22%;border:calc(var(--u)*.15) solid var(--cream);border-radius:50%;background:var(--black);color:var(--cream);font-weight:800;font-size:calc(var(--u)*1.5);")
rep(".bowl .stamp{position:absolute;right:-4%;top:-2%;width:30%;height:30%;", ".bowl .stamp{position:absolute;right:-2%;top:-2%;width:28%;height:28%;")
rep("  #card{left:calc(var(--u)*1.4);top:calc(var(--u)*32.4);", "  #card{left:calc(var(--u)*1.4);top:calc(var(--u)*31.4);")
rep("#table-wrap{left:0;top:auto;bottom:calc(var(--u)*7.4);width:100%;height:calc(var(--u)*17.6)}", "#table-wrap{left:0;top:auto;bottom:calc(var(--u)*7.2);width:100%;height:calc(var(--u)*22.5)}")
rep("padding:calc(var(--u)*1.2) calc(var(--u)*3) calc(var(--u)*2.6);align-items:flex-start;", "padding:calc(var(--u)*1.4) calc(var(--u)*3) calc(var(--u)*3);align-items:flex-start;")
rep("width:calc(var(--u)*10);height:calc(var(--u)*10);touch-action:pan-x}", "touch-action:pan-x}")
rep("  .bowl .tag{font-size:calc(var(--u)*1)}\n  .bowl .tag{max-width:calc(var(--u)*19)}", "  .bowl .tag{font-size:calc(var(--u)*1.25);max-width:calc(var(--u)*14);bottom:calc(var(--u)*-2)}\n  .bowl .key{font-size:calc(var(--u)*1.6)}")
rep("  #foot{bottom:calc(var(--u)*5.6);", "  #foot{margin-left:0;transform:translateX(-50%);bottom:calc(var(--u)*5.5);")
rep("brightness(.9)", "brightness(.72)")
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(R, 'js', 'data.js')
s = open(p, encoding='utf-8').read()
rep("cx: .253, cy: .511, w: .420, h: .840, r: 9", "cx: .252, cy: .511, w: .412, h: .830, r: 9")
open(p, 'w', encoding='utf-8').write(s)
