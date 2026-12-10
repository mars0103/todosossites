import os, sys
import numpy as np
from PIL import Image
from rembg import new_session
S = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
M = os.path.join(S, 'mask'); os.makedirs(M, exist_ok=True)
sess = new_session('u2net_cloth_seg')
jobs = ['15469430767860_0', '15469430767860_1', '15469334528244_0', '15469334528244_1', '15469288882420_0', '15469288882420_1', '15469288882420_2', '9406956306676_1', '9406956306676_2']
for j in jobs:
    im = Image.open(os.path.join(S, 'hi', j + '.jpg')).convert('RGB')
    ms = sess.predict(im)
    for k, m in enumerate(ms):
        m.convert('L').resize(im.size).save(os.path.join(M, f'{j}_{k}.png'))
    # preview: image + mask0
    w = 360; h = int(im.height * w / im.width)
    pv = Image.new('RGB', (w * 2, h))
    pv.paste(im.resize((w, h)), (0, 0))
    pv.paste(ms[0].convert('RGB').resize((w, h)), (w, 0))
    pv.save(os.path.join(M, j + '_pv.jpg'))
    print(j, len(ms), im.size)
