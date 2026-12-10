import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
O = os.path.join('D:' + os.sep, 'sites', 'dona-maria', 'assets')
p = os.path.join(O, 'food', 'vinagrete.webp')
im = Image.open(p).convert('RGBA'); a = np.array(im)
m = a[..., 3] > 30
m = ndi.binary_closing(m, iterations=6)
m = ndi.binary_fill_holes(m)
m = ndi.binary_erosion(m, iterations=1)
al = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
a[..., 3] = np.array(al)
Image.fromarray(a).save(p, quality=86, method=6)
t = Image.open(os.path.join(O, 'tray.webp'))
t = t.resize((1000, int(t.size[1] * 1000 / t.size[0])), Image.LANCZOS)
t.save(os.path.join(O, 'tray.webp'), quality=90, method=6); print(t.size)
