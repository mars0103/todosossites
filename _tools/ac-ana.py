import os
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
R=os.path.join('D:'+os.sep,'sites','anacastela')
im=Image.open(os.path.join(R,'img','ana','ana-castela-ver-o-maior-paran-2026-cropped.jpg')).convert('RGB')
sess=new_session('isnet-general-use')
r=remove(im,session=sess,alpha_matting=True,alpha_matting_foreground_threshold=240,alpha_matting_background_threshold=15,alpha_matting_erode_size=6)
a=r.getchannel('A')
arr=np.array(a).astype(float)/255
# endurece levemente e suaviza: remove halo
arr=np.clip((arr-0.12)/0.76,0,1)
a2=Image.fromarray((arr*255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))
# erode 1px para tirar franja do fundo rosa
a2=a2.filter(ImageFilter.MinFilter(3))
r.putalpha(a2)
bb=a2.point(lambda v:255 if v>20 else 0).getbbox(); print(bb,im.size)
r=r.crop(bb)
r.save(os.path.join(R,'img','a','ana-cut.webp'),'WEBP',quality=90,method=6)
print(r.size)
bg=Image.new('RGB',r.size,(255,46,147)); bg.paste(r,mask=r.getchannel('A')); bg.save(os.path.join('D:'+os.sep,'sites','_tools','out','anacastela-cutcheck.png'))
