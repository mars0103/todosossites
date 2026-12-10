import os
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
R=os.path.join('D:'+os.sep,'sites','anacastela')
im=Image.open(os.path.join(R,'img','ana','hero-fornecida.png')).convert('RGB')
r=remove(im,session=new_session('birefnet-portrait'))
a=r.getchannel('A'); arr=np.array(a).astype(float)/255
arr=np.clip((arr-0.08)/0.84,0,1)
a2=Image.fromarray((arr*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
r.putalpha(a2)
bb=a2.point(lambda v:255 if v>20 else 0).getbbox(); print(bb)
r=r.crop(bb); r.save(os.path.join(R,'img','a','hero-cut.png'))
r.save(os.path.join(R,'img','a','hero-cut.webp'),'WEBP',quality=92,method=6)
bg=Image.new('RGB',r.size,(229,0,125)); bg.paste(r,mask=r.getchannel('A')); bg.save(os.path.join('D:'+os.sep,'sites','_tools','out','anacastela-cutcheck2.png'))
im.save(os.path.join(R,'img','a','hero-fornecida.webp'),'WEBP',quality=88)
print(r.size)
