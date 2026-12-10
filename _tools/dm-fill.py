import os
from PIL import Image
O = os.path.join('D:' + os.sep, 'sites', 'dona-maria', 'assets')
os.makedirs(os.path.join(O, 'fill'), exist_ok=True)
SP = ['arroz-branco', 'arroz-integral', 'arroz-grega', 'baiao', 'feijao-carioca', 'feijao-preto', 'tropeiro', 'feijoada', 'farofa', 'pure', 'macarrao', 'vinagrete', 'strogonoff', 'couve']
for n in SP:
    im = Image.open(os.path.join(O, 'food', n + '.webp')).convert('RGBA')
    w, h = im.size; s = int(min(w, h) * 0.56)
    cx, cy = w // 2, h // 2
    c = im.crop((cx - s // 2, cy - s // 2, cx + s // 2, cy + s // 2)).convert('RGB')
    t = Image.new('RGB', (s * 2, s * 2))
    t.paste(c, (0, 0)); t.paste(c.transpose(Image.FLIP_LEFT_RIGHT), (s, 0))
    t.paste(c.transpose(Image.FLIP_TOP_BOTTOM), (0, s)); t.paste(c.transpose(Image.ROTATE_180), (s, s))
    t.save(os.path.join(O, 'fill', n + '.webp'), quality=88, method=6)
    print(n, t.size)
