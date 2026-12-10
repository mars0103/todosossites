import json, os, re, urllib.request, io
import numpy as np
from PIL import Image
from rembg import remove, new_session

W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'hv')
O = os.path.join('D:' + os.sep, 'sites', 'havaianas', 'img')
for d in ('chinelos', 'pins'):
    os.makedirs(os.path.join(O, d), exist_ok=True); os.makedirs(os.path.join(W, 'raw-' + d), exist_ok=True)
allp = json.load(open(os.path.join(W, 'all.json'), encoding='utf-8'))
sess = new_session('isnet-general-use')

def fetch(url, fn):
    if os.path.exists(fn): return
    open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())

def corners(im):
    a = np.array(im.convert('RGB').resize((64, 64))).astype(int)
    c = np.concatenate([a[:4, :4].reshape(-1, 3), a[:4, -4:].reshape(-1, 3), a[-4:, :4].reshape(-1, 3), a[-4:, -4:].reshape(-1, 3)])
    return c.mean(axis=0)

def trim(r, mx):
    bb = r.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); r = r.crop(bb); r.thumbnail((mx, mx), Image.LANCZOS); return r

def cut(src, dst, mx):
    im = Image.open(src).convert('RGB')
    r = remove(im, session=sess); r = trim(r, mx); r.save(dst, quality=90, method=6); return r.size

# ------------ chinelos: Top (13), Slim (8), Brasil (5) ------------
def pick(code, name, n):
    ps = [p for p in allp if p['product_type'] == 'Chinelos' and code in p['handle']]
    return [(name, p) for p in ps[:n]]
bases = pick('4000029', 'Top', 13) + pick('4000030', 'Slim', 8) + pick('4000032', 'Brasil', 5)
fix = {'�': 'ú'}
out = []
for k, (linha, p) in enumerate(bases):
    cor = p['variants'][0]['option1']
    for bad in ['�']: cor = cor.replace(bad, '')
    cor = cor.title()
    # procura a foto de cima do par (imagem 0 tem os dois chinelos vistos de cima)
    src = os.path.join(W, 'raw-chinelos', f'{k:02d}.jpg'); fetch(p['images'][0]['src'], src)
    fn = f'chinelos/{k:02d}.webp'
    try:
        sz = cut(src, os.path.join(O, fn), 1100)
        out.append({'id': k, 'linha': linha, 'cor': cor, 'preco': float(p['variants'][0]['price']), 'img': 'img/' + fn, 'h': p['handle'], 'w': sz[0], 'ht': sz[1]})
        print('chinelo', k, linha, cor, sz, flush=True)
    except Exception as e: print('ERRO chinelo', k, e)
json.dump(out, open(os.path.join(O, 'chinelos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ------------ pins e charms ------------
sel = [p for p in allp if p['product_type'] in ('Pins', 'Chaveiros')]
pins = []
for i, p in enumerate(sel):
    best = None
    for k, im in enumerate(p['images'][:4]):
        fn = os.path.join(W, 'raw-pins', f'{i:02d}_{k}.jpg')
        try: fetch(im['src'], fn); img = Image.open(fn).convert('RGB')
        except Exception: continue
        c = corners(img)
        # fundo claro e uniforme, sem embalagem: aceita a primeira imagem clara
        if c.min() > 232 and k < 2: best = (k, fn); break
        if best is None and k == 0: best = (k, fn)
    if not best: continue
    dst = f'pins/{i:02d}.webp'
    try:
        sz = cut(best[1], os.path.join(O, dst), 700)
        pins.append({'id': i, 'tipo': p['product_type'], 'nome': p['title'], 'cor': p['variants'][0]['option1'], 'preco': float(p['variants'][0]['price']), 'img': 'img/' + dst, 'h': p['handle'], 'w': sz[0], 'ht': sz[1], 'src': best[0]})
        print('pin', i, p['title'], p['variants'][0]['option1'], sz, 'img', best[0], flush=True)
    except Exception as e: print('ERRO pin', i, e)
json.dump(pins, open(os.path.join(O, 'pins.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
