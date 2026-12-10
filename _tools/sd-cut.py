import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
from rembg import new_session, remove
S = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
C = os.path.join(S, 'cut'); os.makedirs(C, exist_ok=True)
sess = new_session('birefnet-portrait')
cloth = new_session('u2net_cloth_seg')
jobs = sys.argv[1:] or ['15469430767860_0', '15469430767860_1', '15469334528244_0', '15469334528244_1', '15469288882420_1', '15469288882420_2', '9406956306676_1', '9406956306676_2']


def largest(b):
    lab, n = ndi.label(b)
    if n < 2: return b
    sz = ndi.sum(b, lab, range(1, n + 1))
    return lab == (1 + int(np.argmax(sz)))


for j in jobs:
    im = Image.open(os.path.join(S, 'hi', j + '.jpg')).convert('RGB')
    W, H = im.size
    cm = cloth.predict(im)[0].convert('L').resize((W, H), Image.BILINEAR)
    cm = np.array(cm.filter(ImageFilter.GaussianBlur(3))) > 128
    cm = largest(cm)
    cmd = ndi.binary_dilation(cm, iterations=int(W * 0.005))
    yy = np.arange(H)[:, None]
    colb = np.where(cm.any(axis=0), H - 1 - np.argmax(cm[::-1], axis=0), -1)[None, :]
    cmd &= (yy <= colb + 2)
    pa = np.array(remove(im, session=sess, only_mask=True)).astype(float) / 255
    a = pa * cmd
    b = a > 0.5
    b = ndi.binary_opening(b, iterations=2)
    b = largest(b)
    b = ndi.binary_fill_holes(b)
    b = ndi.binary_closing(b, iterations=2)
    b = ndi.binary_fill_holes(b)
    # alpha: erode 1px then blur ~1px
    b = ndi.binary_erosion(b, iterations=3)
    al = Image.fromarray((b * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
    # defringe: borda recebe a cor do interior
    inner = ndi.binary_erosion(b, iterations=4)
    idx = ndi.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    arr = np.array(im)
    fixed = arr[idx[0], idx[1]]
    band = ndi.binary_dilation(b, iterations=3) & ~inner
    arr[band] = fixed[band]
    out = Image.fromarray(arr).convert('RGBA'); out.putalpha(al)
    bb = al.point(lambda v: 255 if v > 20 else 0).getbbox()
    out = out.crop(bb)
    out.save(os.path.join(C, j + '.png'))
    print(j, out.size, flush=True)
