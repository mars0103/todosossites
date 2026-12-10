import json, os, re, sys, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = r'D:\sites\_tools\oak2'
OUT = r'D:\sites\oakley\img\g'
RAW = os.path.join(ROOT, 'raw')
os.makedirs(RAW, exist_ok=True)
fr = json.load(open(os.path.join(ROOT, 'fr.json'), encoding='utf-8'))
SPR_W = 1600


def dl(upc, url):
    p = os.path.join(RAW, upc + '.png')
    if os.path.exists(p) and os.path.getsize(p) > 50000:
        return p
    import subprocess
    subprocess.run(['curl', '-s', '-L', '-o', p, url], check=True, timeout=120)
    if os.path.getsize(p) < 50000:
        os.remove(p); raise RuntimeError('download pequeno')
    return p


def parse_title(og):
    og = og or ''
    m = re.search(r'Arma..o (.+?) e Lentes? (.+?)(?: \||$)', og)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return '', ''


def clean_alpha(a):
    """a: float 0..1. Remove reflexo/sombra do chão mantendo bordas suaves."""
    sil = a > .55
    lab, n = ndi.label(sil)
    if n > 1:
        sizes = ndi.sum(sil, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > sizes.max() * .02])
    else:
        keep = sil
    keep = ndi.binary_fill_holes(keep)
    near = ndi.binary_dilation(keep, iterations=3)
    out = a * near
    # reflexo remanescente colado: zera alfa fraco fora do núcleo
    out = np.where(keep | (out > .35), out, 0)
    return out, keep


def load(upc):
    im = Image.open(dl(upc, fr[upc]['fr'])).convert('RGBA')
    return np.asarray(im).astype(np.float32)



import itertools, unicodedata

def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

def title_case(t):
    w = []
    for p in t.split():
        w.append(p.upper() if p.lower() in ('uv400', 'g40', '24k', 'rx') else p.capitalize())
    return ' '.join(w).replace('Prizm', 'Prizm')

def over_gray(a):
    rgb = a[..., :3]; al = a[..., 3:4] / 255
    return rgb * al + 127 * (1 - al)

def build_mask(arrs, keeps, groups):
    """arrs: upc->float RGBA (full res). groups: list de listas de upcs com mesma armação."""
    h, w = next(iter(arrs.values())).shape[:2]
    best = None
    cand = np.zeros((h, w), bool)
    used = 0
    for g in groups:
        for a, b in itertools.combinations(g, 2):
            d = np.abs(over_gray(arrs[a]) - over_gray(arrs[b])).max(axis=2)
            both = (arrs[a][..., 3] > 40) | (arrs[b][..., 3] > 40)
            cand |= (d > 22) & both
            used += 1
    return cand, used

def finalize_mask(cand, keep, er=2):
    m = ndi.binary_closing(cand, iterations=9)
    m = ndi.binary_fill_holes(m) & keep
    m = ndi.binary_opening(m, iterations=3)
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > m.sum() * .05])
    m = ndi.binary_erosion(m, iterations=er)
    return m
