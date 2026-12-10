import os, numpy as np
from PIL import Image
from rembg import remove, new_session
sess=new_session('isnet-general-use')
O='D:/sites/flamengo/img/players'
for i in range(27):
    src=f'out/fla/players/{i:02d}.png'; dst=f'{O}/c{i:02d}.webp'
    if os.path.exists(dst): continue
    im=Image.open(src).convert('RGB'); im=im.resize((900,900),Image.LANCZOS)
    r=remove(im,session=sess)
    r.save(dst,quality=88,method=6); print(i,flush=True)
