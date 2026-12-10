import glob, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
fs = glob.glob('D:/sites/subway/assets/cut/*.webp') + glob.glob('D:/sites/subway/assets/layer/*.webp')
for f in fs:
    g = f.replace(chr(92), '/')
    im = Image.open(f).convert('RGBA')
    a = np.array(im.getchannel('A')).astype(float)
    m = a > 150
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > sz.max() * 0.03])
    if '/cut/' in g and 'croutons' not in g:
        m = ndi.binary_fill_holes(m)
    al = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.9))
    im.putalpha(al)
    bb = al.point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop(bb)
    im.save(f, quality=92, method=6)
print('ok')
