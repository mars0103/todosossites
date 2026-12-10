import json, sys, numpy as np
from PIL import Image, ImageDraw
import importlib.util
spec = importlib.util.spec_from_file_location('cf', 'D:/sites/_tools/fiat-camfit2.py'); cf = importlib.util.module_from_spec(spec); spec.loader.exec_module(cf)
C = json.load(open('D:/sites/_tools/fiat-raw/camfit2.json')); REG = json.load(open('D:/sites/_tools/fiat-regions.json'))
m = sys.argv[1]; frames = [int(a) for a in sys.argv[2].split(',')]
R = 'D:/sites/fiat/assets/cars/'; v = cf.VER0[m]; c = C[m]
w, h = 590, 332
sh = Image.new('RGB', (w * 3, h * ((len(frames) + 2) // 3)))
for k, f in enumerate(frames):
    im = Image.open(f'{R}{m}/{v}/806/{f:02d}.webp').convert('RGBA'); bg = Image.new('RGBA', im.size, (215, 215, 208, 255)); bg.alpha_composite(im)
    d = ImageDraw.Draw(bg)
    for name, r in REG[m].items():
        pp = cf.proj(np.array(r['pts'], float), c['th'][f], c['cam'])
        col = {'hood': (255, 0, 120), 'roof': (0, 160, 255), 'door': (0, 220, 0), 'rear': (255, 160, 0), 'wheels': (255, 255, 0)}.get(name.split('_')[0], (255, 0, 255))
        if name.startswith('wheels'):
            for p in pp: d.ellipse([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6], outline=col, width=3)
        else: d.polygon([tuple(p) for p in pp], outline=col)
    sh.paste(bg.convert('RGB').resize((w, h)), ((k % 3) * w, (k // 3) * h))
    ImageDraw.Draw(sh).text(((k % 3) * w + 4, (k // 3) * h + 4), f'f{f}', fill=(0, 0, 0))
sh.save(f'D:/sites/_tools/out/fiat-adesivo-dbg-{m}.jpg', quality=88)
