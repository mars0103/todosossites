import json, os, sys, numpy as np, cv2
from PIL import Image
R = 'D:/sites/fiat/assets/cars/'
crop = json.load(open('D:/sites/_tools/fiat-raw/crop.json'))
TR = json.load(open('D:/sites/_tools/fiat-raw/regions-tracked.json'))
BODY = {'pulse': 'anp', 'mobi': 'agw', 'strada': 'bkp'}
out = {}
for m, regs in TR.items():
    cx, cy, cw, ch = crop[m]
    # máscaras de tinta a partir da variante branca
    d = f'D:/sites/fiat/assets/stk/{m}'; os.makedirs(d, exist_ok=True)
    for f in range(30):
        im = np.array(Image.open(f'{R}{m}/{BODY[m]}/249/{f:02d}.webp').convert('RGBA'))[cy:cy + ch, cx:cx + cw]
        rgb = im[..., :3].astype(np.float32); a = im[..., 3].astype(np.float32) / 255
        gray = rgb.mean(2); mx = rgb.max(2); mn = rgb.min(2); sat = mx - mn
        body = (gray > 112) & (sat < 55) & (a > 0.9)
        mask = body.astype(np.float32)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
        mask = cv2.GaussianBlur(mask, (0, 0), 0.9)
        ref = np.percentile(gray[body], 92) if body.sum() > 50 else 240
        shade = np.clip(gray / ref, 0.45, 1.05)
        outim = np.zeros((ch, cw, 4), np.uint8)
        outim[..., 0] = outim[..., 1] = outim[..., 2] = (shade * 255 / 1.05).astype(np.uint8)
        outim[..., 3] = (mask * 255).astype(np.uint8)
        im2 = Image.fromarray(outim, 'RGBA').resize((cw // 2, ch // 2), Image.LANCZOS)
        im2.save(f'{d}/{f:02d}.png', optimize=True)
    out[m] = {}
    for name, fr in regs.items():
        ks = sorted(int(k) for k in fr)
        kf = None
        # largura de referência = maior largura do quadro
        def wid(q): return (np.linalg.norm(np.array(q[1]) - np.array(q[0])) + np.linalg.norm(np.array(q[2]) - np.array(q[3]))) / 2
        w0 = max(wid(fr[str(k)]) for k in ks)
        res = {}
        for k in ks:
            q = fr[str(k)]
            r = wid(q) / w0
            fade = float(np.clip((r - 0.3) / 0.25, 0, 1))
            if fade <= 0.02: continue
            res[k] = {'q': [[round(p[0] - cx, 1), round(p[1] - cy, 1)] for p in q], 'a': round(fade, 2)}
        out[m][name] = res
js = 'window.FIAT_STK=' + json.dumps(out, separators=(',', ':')) + ';\n'
open('D:/sites/fiat/js/stk.js', 'w').write(js)
print(len(js))
for m in out:
    for n in out[m]: print(m, n, sorted(out[m][n].keys()))
