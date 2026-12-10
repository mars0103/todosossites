import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
S = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
C = os.path.join(S, 'cut')
G = os.path.join('D:' + os.sep, 'sites', '_src', 'somdr', 'public', 'g')
os.makedirs(G, exist_ok=True)
CW, CH = 600, 930

# produto: (id curto, arquivo frente, arquivo costas, referencia 'w' ou 'h')
PROD = {
    'fosseis': ('15469430767860_0', '15469430767860_1', 'h'),
    'sdrpfc': ('15469334528244_0', '15469334528244_1', 'w'),
    'pfc': ('PFC_FRONT', '15469288882420_2', 'w'),
    'caramelo': ('9406956306676_1', '9406956306676_2', 'w'),
}
# pele a remover (retangulos normalizados x0,y0,x1,y1 do recorte) e cortes diretos
SKIN = {
    '15469334528244_1': [(0.78, 0.40, 1.0, 1.0), (0.0, 0.55, 0.14, 1.0)],
    '15469334528244_0': [(0.0, 0.8, 0.1, 1.0), (0.85, 0.85, 1.0, 1.0)],
    '15469288882420_2': [(0.80, 0.45, 1.0, 1.0)],
}
CUT = {
    '15469430767860_0': [(0.0, 0.915, 1.0, 1.0), (0.6, 0.87, 1.0, 1.0)],
    '15469430767860_1': [(0.0, 0.925, 1.0, 1.0)],
    '15469334528244_1': [(0.80, 0.45, 1.0, 1.0), (0.0, 0.54, 0.17, 1.0)],
}
for k in ('15469334528244_0', '15469334528244_1', '9406956306676_1', '9406956306676_2', '15469288882420_2'):
    SKIN.setdefault(k, []).append((0.18, 0.0, 0.82, 0.07))


def load(name):
    p = os.path.join(C, name + '.png')
    im = Image.open(p).convert('RGBA')
    a = np.array(im)
    W, H = im.size
    al = a[..., 3] > 20
    for (x0, y0, x1, y1) in CUT.get(name, []):
        al[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    hsv = np.array(im.convert('RGB').convert('HSV')).astype(int)
    sk = (hsv[..., 0] <= 22) & (hsv[..., 1] >= 60) & (hsv[..., 1] <= 205) & (hsv[..., 2] > 55)
    for (x0, y0, x1, y1) in SKIN.get(name, []):
        z = np.zeros_like(al); z[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True
        al &= ~(sk & z)
    if name.startswith('15469430767860'):
        rgbi = np.array(im.convert('RGB')).astype(int)
        blue = ((rgbi[..., 2] - rgbi[..., 0]) > 18) & (rgbi.max(axis=2) > 90)
        yy = np.arange(H)[:, None] / H
        white = (rgbi.min(axis=2) > 150) & (yy > 0.86)
        al &= ~ndi.binary_dilation(blue | white, iterations=2)
    if name.startswith('15469334528244'):
        rgbi = np.array(im.convert('RGB')).astype(int)
        lum = rgbi.mean(axis=2)
        dist = ndi.distance_transform_edt(al)
        al &= ~((dist < 22) & (lum > 55))
        al = ndi.binary_opening(al, iterations=5)
    al = ndi.binary_opening(al, iterations=3)
    lab, n = ndi.label(al)
    if n > 1:
        sz = ndi.sum(al, lab, range(1, n + 1)); al = lab == (1 + int(np.argmax(sz)))
    al = ndi.binary_fill_holes(al)
    al = ndi.binary_erosion(al, iterations=1)
    a[..., 3] = np.array(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)))
    im = Image.fromarray(a)
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    return im.crop(bb)


def ref(im, mode):
    a = np.array(im.getchannel('A')) > 128
    H, W = a.shape
    if mode == 'h': return H
    rows = a[int(H * 0.04):int(H * 0.40)]
    return float(rows.sum(axis=1).max())


def place(im, s, gx):
    w, h = int(im.width * s), int(im.height * s)
    r = im.resize((w, h), Image.LANCZOS)
    cv = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    x = int(CW / 2 - w / 2)
    cv.alpha_composite(r, (x, int(CH * 0.09)))
    return cv


for pid, (fn, bn, mode) in PROD.items():
    if len(sys.argv) > 1 and pid not in sys.argv[1:]: continue
    f = load(fn); b = load(bn)
    rf, rb = ref(f, mode), ref(b, mode)
    # escala relativa: back = front * rf/rb
    sf = 1.0; sb = rf / rb
    k = min(0.92 * CW / max(f.width * sf, b.width * sb), 0.80 * CH / max(f.height * sf, b.height * sb))
    sf *= k; sb *= k
    for im, s, nm in ((f, sf, 'front'), (b, sb, 'back')):
        cv = place(im, s, 0)
        cv.save(os.path.join(G, f'{pid}-{nm}.webp'), quality=88, method=6)
    print(pid, 'scales', round(sf, 3), round(sb, 3), 'sizes', f.size, b.size)
