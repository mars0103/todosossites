import json, os
import numpy as np
from PIL import Image
from rembg import remove, new_session

W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'hv')
O = os.path.join('D:' + os.sep, 'sites', 'havaianas', 'img')
sess = new_session('isnet-general-use')
E = json.load(open(os.path.join(W, 'est.json'), encoding='utf-8'))
C = [c for c in json.load(open(os.path.join(O, 'chinelos.json'), encoding='utf-8')) if c['linha'] != 'Estampadas']
nid = max(c['id'] for c in C) + 1
PICK = {0: 'Tropical Vermelho', 1: 'Margaridas', 2: 'Tropical Laranja', 4: 'Zebra', 5: 'Onça', 7: 'Náutico Listrado', 10: 'Tucano e Onça',
        11: 'Flores Azul', 13: 'Aloha Branco', 14: 'Aloha Palmeiras', 21: 'Náutico Breeze', 31: 'Gatinhos', 33: 'Pastel Tie Dye', 36: 'Pôr do Sol', 39: 'Orgânico Floral'}
for i, nome in PICK.items():
    src = os.path.join(W, 'est', f'{i:02d}.jpg'); im = Image.open(src)
    rgba = im.convert('RGBA'); a = np.array(rgba)
    transp = (a[:, :, 3] < 20).mean()
    if transp > 0.08:
        r = rgba
    else:
        r = remove(im.convert('RGB'), session=sess)
    bb = r.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); r = r.crop(bb); r.thumbnail((1100, 1100), Image.LANCZOS)
    out = f'chinelos/e{nid:02d}.webp'; r.save(os.path.join(O, out), quality=90, method=6)
    e = E[i]
    C.append({'id': nid, 'linha': 'Estampadas', 'cor': nome, 'preco': float(e['price']), 'img': 'img/' + out, 'h': e['h'], 'w': r.size[0], 'ht': r.size[1]})
    print(nid, nome, r.size, 'alpha' if transp > 0.08 else 'rembg', e['price'])
    nid += 1
json.dump(C, open(os.path.join(O, 'chinelos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# folha de conferência
from PIL import ImageDraw
est = [c for c in C if c['linha'] == 'Estampadas']
sh = Image.new('RGB', (200 * 8, 260 * 2), (230, 230, 230)); d = ImageDraw.Draw(sh)
for k, c in enumerate(est):
    im = Image.open(os.path.join(O, c['img'].replace('img/', ''))).convert('RGBA'); im.thumbnail((190, 230)); x, y = (k % 8) * 200, (k // 8) * 260; sh.paste(im, (x + 5, y + 5), im); d.text((x + 5, y + 238), c['cor'], fill='black')
sh.save(os.path.join(W, 'est-cut.png'))
