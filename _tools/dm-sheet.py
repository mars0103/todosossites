import os, glob
from PIL import Image
O = os.path.join('D:' + os.sep, 'sites', 'dona-maria', 'assets')
fs = sorted(glob.glob(os.path.join(O, 'food', '*.webp')))
W = 6; S = 230
sheet = Image.new('RGB', (W * S, ((len(fs) + W - 1) // W) * S), (43, 75, 234))
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGBA'); im.thumbnail((S - 10, S - 10))
    sheet.paste(im, ((i % W) * S + 5, (i // W) * S + 5), im)
sheet.save(os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'dm-food.png'))
for n in ('tray', 'table', 'bowl', 'hand'):
    im = Image.open(os.path.join(O, n + '.webp')).convert('RGBA'); bg = Image.new('RGB', im.size, (43, 75, 234)); bg.paste(im, (0, 0), im)
    bg.save(os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'dm-' + n + '.png'))
