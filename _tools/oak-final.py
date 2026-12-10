import os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
O='../oakberry/img'; os.makedirs(O+'/l',exist_ok=True)
def save(im,p,q=84): im.save(p,'WEBP',quality=q,method=6)
# bases
b=Image.open('oak-cut/base_acai.png').convert('RGBA'); a=np.array(b).astype(float)
h,w=a.shape[:2]; cy,cx=h/2,w/2
yy,xx=np.mgrid[:h,:w]
# inner mask: pixels far from rim: radial < .84 of half-size, soft edge
r=np.sqrt(((xx-cx)/(w/2))**2+((yy-cy)/(h/2))**2)
m=np.clip((0.835-r)/0.035,0,1)[...,None]
L=(0.3*a[...,0]+0.59*a[...,1]+0.11*a[...,2])
inner=(m[...,0]>.99)
mean=L[inner].mean()
rel=(1+(np.clip(L/mean,0.3,2.5)-1)*0.3)[...,None]
def tint(col,gain=1.0,pw=1.0):
    t=np.array(col,float)[None,None,:]
    n=np.clip(t*(rel**pw)*gain,0,255)
    out=a.copy(); out[...,:3]=a[...,:3]*(1-m)+n*m
    return Image.fromarray(out.astype(np.uint8),'RGBA')
b.thumbnail((760,760)); save(b,O+'/l/base_acai.webp')
for k,col,pw in [('cupu',(240,222,168),1.0),('pita',(198,58,112),1.0)]:
    t=tint(col,1,pw); t.thumbnail((760,760)); save(t,O+'/l/base_'+k+'.webp')
# toppings
for k in ['banana','morango','granola','kiwi','manga','blueberry','pacoca','coco','spoon']:
    im=Image.open(f'oak-cut/{k}.png'); save(im,O+f'/l/{k}.webp')
for k in ['h_bowl','h_smoothie','h_sorbet','h_drink','h_togo','berries']:
    im=Image.open(f'oak-cut/{k}.png'); save(im,O+f'/{k}.webp',86)
