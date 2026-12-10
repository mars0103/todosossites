"""Lê selection.json, baixa fotos do Open Food Facts, remove fundo (rembg), recorta e salva WebP com alfa.
Gera D:/sites/ifood/img/p/*.webp e D:/sites/ifood/js/products.js"""
import json, os, io, urllib.request, sys
from PIL import Image
import numpy as np
from rembg import remove, new_session

OUT = 'D:/sites/_tools/out/off'
SITE = 'D:/sites/ifood'
os.makedirs(SITE + '/img/p', exist_ok=True)
os.makedirs(OUT + '/raw', exist_ok=True)
cands = json.load(open(OUT + '/cands.json', encoding='utf-8'))
sel = json.load(open(OUT + '/selection.json', encoding='utf-8'))
session = new_session('isnet-general-use')
UA = {'User-Agent': 'IfoodConceptDemo/1.0 (marsdesigngrafico01@gmail.com)'}

def fetch(url, dest):
    if os.path.exists(dest): return True
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        open(dest, 'wb').write(data); return True
    except Exception as e:
        return False

from scipy import ndimage
def flood_cut(im, thr=34):
    a = np.array(im).astype(float); h, w = a.shape[:2]
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    spread = border.std(axis=0).mean()
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    cand = dist < thr
    lab, n = ndimage.label(cand)
    edge_labels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(edge_labels))
    alpha = (~bgm).astype(np.uint8) * 255
    alpha = ndimage.binary_opening(alpha > 0, iterations=1)
    alpha = ndimage.binary_fill_holes(alpha)
    af = ndimage.gaussian_filter(alpha.astype(float), 0.8)
    out = np.dstack([np.array(im), (af * 255).astype(np.uint8)])
    return Image.fromarray(out, 'RGBA'), spread, bg
def smart_cut(im, it):
    mode = it.get('cut')
    if mode != 'rembg':
        cut, spread, bg = flood_cut(im)
        cov = (np.array(cut)[:, :, 3] > 128).mean()
        if mode == 'flood' or (spread < 14 and bg.mean() > 200 and 0.12 < cov < 0.98):
            return cut, 'flood'
    return remove(im, session=session), 'rembg'
out_list = []
for it in sel:
    c = it['code']; p = cands[c]; pid = it['id']
    url = p['image_front_url']
    raw = f"{OUT}/raw/{c}.jpg"
    full = url.replace('.400.jpg', '.full.jpg')
    if not (fetch(full, raw) or fetch(url, raw)):
        print('FAIL download', c); continue
    im = Image.open(raw).convert('RGB')
    if it.get('crop'):
        m = int(min(im.size) * it['crop']); im = im.crop((m, m, im.width - m, im.height - m))
    if im.width < 300:
        print('small', c, im.size)
    cut, how = smart_cut(im, it)
    a = np.array(cut)
    alpha = a[:, :, 3]
    ys, xs = np.where(alpha > 20)
    if len(xs) == 0: print('empty', c); continue
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cut = cut.crop((x0, y0, x1 + 1, y1 + 1))
    a = np.array(cut); alpha = a[:, :, 3]
    cover = float((alpha > 128).mean())
    # fecha buracos pequenos do alfa para caixas retangulares
    rect = bool(it.get('rect', cover > 0.93))
    if rect:
        a[:, :, 3] = 255; cut = Image.fromarray(a)
    scale = 512 / max(cut.size)
    if scale < 1: cut = cut.resize((max(1, round(cut.width * scale)), max(1, round(cut.height * scale))), Image.LANCZOS)
    a = np.array(cut)
    # ponto de cor dominante (para os lados das caixas)
    op = a[:, :, 3] > 200
    rgb = a[:, :, :3].astype(float)
    mean = rgb[op].mean(axis=0) if op.any() else rgb.reshape(-1, 3).mean(axis=0)
    d = ((rgb - mean) ** 2).sum(axis=2); d[~op] = 1e12
    yy, xx = np.unravel_index(np.argmin(d), d.shape)
    side = [round((xx + 0.5) / cut.width, 4), round(1 - (yy + 0.5) / cut.height, 4)]
    cut.save(f"{SITE}/img/p/{pid}.webp", 'WEBP', quality=84, method=6)
    aspect = cut.width / cut.height
    h = it['h']
    dep = it.get('d') or (min(0.5 * h * aspect, 0.12) if rect else min(0.55 * h * aspect, 0.08))
    name = it.get('name') or p['product_name'].strip()
    brand = it.get('brand') or (p.get('brands', '').split(',')[0].strip().title() if p.get('brands') else '')
    weight = it.get('weight') or (p.get('quantity') or '').strip()
    out_list.append(dict(id=pid, code=c, aisle=it['aisle'], name=name, brand=brand, weight=weight, price=it['price'],
                         **({'old': it['old'], 'offer': True} if it.get('old') else {}), **({'isl': it['isl']} if 'isl' in it else {}),
                         h=h, aspect=round(aspect, 4), d=round(dep, 4), rect=rect, sideUV=side, img=f'img/p/{pid}.webp'))
    print('ok', pid, how, f'{cut.width}x{cut.height}', 'rect' if rect else 'slab', round(cover, 2), flush=True)

js = '/* Gerado por _tools/off_process.py. Fotos: Open Food Facts (CC BY-SA 4.0). Preços ilustrativos. */\nexport const PRODUCTS = ' + json.dumps(out_list, ensure_ascii=False, indent=1) + ';\n'
open(SITE + '/js/products.js', 'w', encoding='utf-8').write(js)
print('total', len(out_list))
