import json, os
import numpy as np
from PIL import Image
from rembg import remove, new_session
R = os.path.join('D:'+os.sep,'sites','anacastela')
cat = json.load(open(os.path.join(R,'catalog.json'),encoding='utf-8'))
sess = new_session('isnet-general-use')
n=0
for p in cat:
    for k,rel in enumerate(p['imgs']):
        src=os.path.join(R,rel.replace('/',os.sep))
        dst=os.path.join(R,'img','w',f"{p['id']}_{k}.webp")
        if os.path.exists(dst): continue
        im=Image.open(src).convert('RGB'); im.thumbnail((900,900),Image.LANCZOS); im.save(dst,'WEBP',quality=82,method=6); n+=1
print('webp',n,flush=True)
hero={'Chapéu','Bonés','Boné','Boneca','Pelúcia','Caneca','Moletons','Copo','Naninha','Chaveiro'}
for p in cat:
    if p['tipo'] not in hero or not p['imgs']: continue
    dst=os.path.join(R,'img','cut',f"{p['id']}.webp")
    if os.path.exists(dst): continue
    try:
        im=Image.open(os.path.join(R,p['imgs'][0].replace('/',os.sep))).convert('RGB')
        r=remove(im,session=sess)
        bb=r.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); r=r.crop(bb); r.thumbnail((800,800),Image.LANCZOS)
        r.save(dst,'WEBP',quality=88,method=6); print('cut',p['id'],r.size,flush=True)
    except Exception as e: print('ERR',p['id'],e,flush=True)
print('done')
