import sys, os, glob
from PIL import Image
import numpy as np
ids = sys.argv[1:]
rows = []
for i in ids:
    d = rf'D:\sites\oakley\img\g\{i}'
    m = Image.open(d + r'\mask.webp').convert('L')
    f = sorted(x for x in glob.glob(d + r'\*.webp') if not x.endswith('-t.webp') and not x.endswith('mask.webp'))[0]
    im = Image.open(f).convert('RGBA')
    bg = Image.new('RGBA', im.size, (120, 120, 120, 255)); bg.alpha_composite(im)
    ov = Image.new('RGBA', im.size, (255, 0, 255, 255)); a = (np.asarray(m) * .55).astype(np.uint8)
    ov.putalpha(Image.fromarray(a)); bg.alpha_composite(ov)
    rows.append(bg.convert('RGB').resize((800, int(800 * im.size[1] / im.size[0]))))
H = sum(r.size[1] for r in rows)
s = Image.new('RGB', (800, H)); y = 0
for r in rows:
    s.paste(r, (0, y)); y += r.size[1]
s.save(r'D:\sites\_tools\oak2\ov.jpg')
