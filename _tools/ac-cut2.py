import os
from PIL import Image
from rembg import remove, new_session
R=os.path.join('D:'+os.sep,'sites','anacastela')
sess=new_session('isnet-general-use')
ids=['10699587584294','10699585421606','10699585487142','10699586142502','10379670389030','10824368292134','10813249126694','10379761680678','10699585782054','10821901746470']
for i in ids:
    dst=os.path.join(R,'img','cut',i+'.webp')
    if os.path.exists(dst): continue
    im=Image.open(os.path.join(R,'img','p',i+'_0.jpg')).convert('RGB')
    r=remove(im,session=sess)
    bb=r.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); r=r.crop(bb); r.thumbnail((900,900),Image.LANCZOS)
    r.save(dst,'WEBP',quality=88,method=6); print(i,r.size,flush=True)
