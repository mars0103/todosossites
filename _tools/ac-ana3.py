import os
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
R=os.path.join('D:'+os.sep,'sites','anacastela')
im=Image.open(os.path.join(R,'img','ana','ana-castela-ver-o-maior-paran-2026-cropped.jpg')).convert('RGB')
r=remove(im,session=new_session('birefnet-portrait'))
a=r.getchannel('A'); arr=np.array(a).astype(float)/255
arr=np.clip((arr-0.1)/0.8,0,1)
a2=Image.fromarray((arr*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
r.putalpha(a2)
bb=a2.point(lambda v:255 if v>20 else 0).getbbox(); r=r.crop(bb); print(bb,r.size)
r.save(os.path.join(R,'img','a','ana-cut.webp'),'WEBP',quality=90,method=6)
bg=Image.new('RGB',r.size,(229,0,125)); bg.paste(r,mask=r.getchannel('A')); bg.save(os.path.join('D:'+os.sep,'sites','_tools','out','anacastela-cutcheck.png'))
