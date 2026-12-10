import json, re, os
import numpy as np, cv2
from PIL import Image
O = os.path.join('D:' + os.sep, 'sites', 'havaianas', 'img')
FIX = [(r'Cora�+o', 'Coração'), (r'A�o', 'Aço'), (r'P�tria', 'Pátria'), (r'P�ssego', 'Pêssego'), (r'Lil�s', 'Lilás'), (r'Macei�', 'Maceió'),
       (r'Met�lico', 'Metálico'), (r'Cora��o', 'Coração'), (r'�', '')]
def fx(s):
    for a, b in FIX: s = re.sub(a, b, s)
    return s
C = json.load(open(os.path.join(O, 'chinelos.json'), encoding='utf-8'))
P = json.load(open(os.path.join(O, 'pins.json'), encoding='utf-8'))
for c in C: c['cor'] = fx(c['cor'])
for p in P: p['nome'] = fx(p['nome']); p['cor'] = fx(p['cor'])
C = [c for c in C if c['id'] not in (17, 19, 20)]
# pins com frente e verso na mesma foto: fica o componente mais colorido
for p in P:
    if p['tipo'] != 'Pins': continue
    fp = os.path.join(O, p['img'].replace('img/', '')); im = Image.open(fp).convert('RGBA'); a = np.array(im)
    m = (a[:, :, 3] > 40).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    comps = [(i, st[i, cv2.CC_STAT_AREA]) for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.06 * m.sum()]
    if len(comps) > 1:
        hsv = cv2.cvtColor(a[:, :, :3], cv2.COLOR_RGB2HSV)
        best = max(comps, key=lambda c: hsv[:, :, 1][lab == c[0]].mean())
        keep = (lab == best[0]); a[~keep, 3] = 0; im = Image.fromarray(a, 'RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); im = im.crop(bb); im.save(fp, quality=90, method=6)
        p['w'], p['ht'] = im.size; print('limpou', p['nome'], im.size)
json.dump(C, open(os.path.join(O, 'chinelos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(P, open(os.path.join(O, 'pins.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(C), len(P), [c['cor'] for c in C if 'a' in c['cor']][:4], [p['nome'] for p in P][:3])
