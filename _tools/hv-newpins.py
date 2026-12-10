import json, os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'hv', 'sheets')
O = os.path.join('D:' + os.sep, 'sites', 'havaianas', 'img')
sess = new_session('isnet-general-use')
P = json.load(open(os.path.join(O, 'pins.json'), encoding='utf-8'))
for p in P:
    if 'cat' not in p: p['cat'] = 'pins' if p['tipo'] == 'Pins' else 'charms'
    if 'vini' in p['nome'].lower(): p['cat'] = 'metal'
P = [p for p in P if not p.get('novo')]
nid = max(p['id'] for p in P) + 1
# (arquivo, categoria, preco, nomes na ordem esquerda->direita, cima->baixo)
SHEETS = [
    ('s1.png', 'pins', 19.99, ['abacaxi', 'hibisco', 'tucano', 'sol de óculos', 'melancia', 'concha']),
    ('s2.png', 'metal', 29.99, ['estrela dourada', 'raio prata', 'coração dourado', 'âncora prata', 'coroa prata', 'borboleta dourada']),
    ('s3.png', 'charms', 24.99, ['caju', 'bola de futebol', 'açaí', 'cacto feliz', 'melão feliz', 'coqueiro', 'sorvete']),
    ('s4.png', 'charms', 14.99, ['trevo rosa', 'lua holográfica', 'carinha amarela', 'sapinho', 'estrela lilás', 'cerejas']),
]
os.makedirs(os.path.join(O, 'pins'), exist_ok=True)
for fn, cat, preco, nomes in SHEETS:
    im = Image.open(os.path.join(W, fn)).convert('RGB')
    r = remove(im, session=sess); a = np.array(r)
    m = (a[:, :, 3] > 60).astype(np.uint8)
    md = cv2.dilate(m, np.ones((15, 15), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(md, connectivity=8)
    comps = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.004 * m.size]
    # ordena por linha (y) depois x
    comps.sort(key=lambda i: (round(cen[i][1] / (m.shape[0] / 3)), cen[i][0]))
    print(fn, len(comps), 'peças para', len(nomes))
    comps.sort(key=lambda i: (cen[i][1] // (m.shape[0] * 0.28), cen[i][0]))
    for k, i in enumerate(comps[:len(nomes)]):
        mask = (lab == i) & (m > 0)
        b = a.copy(); b[~(lab == i), 3] = 0
        pil = Image.fromarray(b, 'RGBA'); bb = pil.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); pil = pil.crop(bb)
        pil.thumbnail((700, 700), Image.LANCZOS)
        out = f'pins/n{nid:02d}.webp'; pil.save(os.path.join(O, out), quality=92, method=6)
        nome = nomes[k] if fn!='s2.png' else 'm%d'%k
        P.append({'id': nid, 'tipo': 'Pins' if cat == 'pins' else 'Charms', 'cat': cat, 'nome': nome, 'label': ('pin ' if cat == 'pins' else 'charm ') + nome, 'cor': '', 'preco': preco, 'img': 'img/' + out, 'w': pil.size[0], 'ht': pil.size[1], 'novo': True})
        print(' ', nid, nome, pil.size); nid += 1
json.dump(P, open(os.path.join(O, 'pins.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(P))
