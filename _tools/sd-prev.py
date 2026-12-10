import os, sys, glob
from PIL import Image
src = sys.argv[1]; dst = sys.argv[2]
fs = sorted(glob.glob(os.path.join(src, '*.webp')))
h = 600
ims = []
for f in fs:
    im = Image.open(f).convert('RGBA')
    im = im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, (150, 120, 90, 255)); bg.alpha_composite(im); ims.append(bg.convert('RGB'))
rows = []; cur = []; w = 0
for im in ims:
    if w + im.width > 1900: rows.append(cur); cur = []; w = 0
    cur.append(im); w += im.width
rows.append(cur)
sh = Image.new('RGB', (1900, h * len(rows)), 'white')
for r, row in enumerate(rows):
    x = 0
    for im in row: sh.paste(im, (x, r * h)); x += im.width
sh.save(dst, quality=85); print([os.path.basename(f) for f in fs])
