import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
from scipy import ndimage as ndi
im=Image.open('D:/sites/subway/assets/raw/hand.png').convert('RGB')
r=remove(im,session=new_session('isnet-general-use')).convert('RGBA')
a=np.array(r.getchannel('A')); m=a>20; lab,n=ndi.label(m); sz=ndi.sum(m,lab,range(1,n+1)); k=np.argmax(sz)+1
m=ndi.binary_fill_holes(lab==k); al=np.where(m,np.maximum(a,235),0).astype('uint8')
al=Image.fromarray(al).filter(ImageFilter.GaussianBlur(1.0)); r.putalpha(al)
r=r.crop(al.point(lambda v:255 if v>20 else 0).getbbox()); print(r.size)
r.thumbnail((520,1100),Image.LANCZOS); r.save('D:/sites/subway/assets/ui/hand.webp',quality=90,method=6); print(r.size)
a2=np.array(r.getchannel('A'))>40; ys=np.nonzero(a2.any(1))[0]; print('top',ys[0]/r.size[1]); xs=np.nonzero(a2[ys[0]:ys[0]+8].any(0))[0]; print('x',xs.mean()/r.size[0])
