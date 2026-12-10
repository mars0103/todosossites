import numpy as np, cv2
from PIL import Image
R='tv-raw/'; A='D:/sites/thiagoventura/assets/'
import os; os.makedirs(A,exist_ok=True)
# objects
for n in []:
    o=Image.open(R+f'obj/cut-{n}.png'); o.thumbnail((560,560),Image.LANCZOS); o.save(A+f'{n}.png',optimize=True); o.save(A+f'{n}.webp',quality=90)
# portrait
im=Image.open(R+'cut-u2net_human_seg.png').convert('RGBA')
a=np.array(im).astype(np.int16)
H,W=a.shape[:2]
al=a[...,3].copy()
r,g,b=a[...,0],a[...,1],a[...,2]
green=(g>r+8)&(g>b+4)
yy,xx=np.mgrid[0:H,0:W]
kill=(yy>800)&(xx>600)&green
al[kill]=0
al[(yy>858)&(yy<=938)&(xx>716)]=0
al[(yy>938)&(xx>716+(yy-938)*1.52)]=0
_r=np.random.default_rng(3)
_n=cv2.GaussianBlur(_r.random((1,W)).astype(np.float32),(0,0),7)[0]; _n=(_n-_n.mean())/_n.std()
_bot=1030+_n[xx[0]]*7
al[yy>_bot[None,:]]=0
_xc=62+(1080-yy)*1.17+_n[xx[0]][None,:].T.T[:H] if False else 62+(1080-yy)*1.17
al[(yy>=955)&(xx<_xc)]=0
al=cv2.erode(al,np.ones((3,3),np.uint8))
# keep only largest component
m=(al>20).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(m)
big=1+np.argmax(st[1:,4]); al[lab!=big]=0
al=cv2.GaussianBlur(al.astype(np.uint8),(0,0),0.8)
a[...,3]=al
# crop top: bbox
ys,xs=np.where(al>20); y0=max(ys.min()-0,0)
rgb=a[...,:3].astype(np.uint8); 
P=70
rgb_p=cv2.copyMakeBorder(rgb,P,P,P,P,cv2.BORDER_REPLICATE)
al_p=np.pad(al,((P,P),(P,P)),mode='constant')
Hp,Wp=al_p.shape
bin_=(al_p>127).astype(np.uint8)
dist=cv2.distanceTransform(1-bin_,cv2.DIST_L2,5)
rng=np.random.default_rng(7)
nz=rng.random((Hp//6+1,Wp//6+1)).astype(np.float32)
nz=cv2.resize(nz,(Wp,Hp),interpolation=cv2.INTER_CUBIC); nz=cv2.GaussianBlur(nz,(0,0),3)
nz2=cv2.GaussianBlur(rng.random((Hp,Wp)).astype(np.float32),(0,0),1.6)
nz=(nz-nz.mean())/nz.std(); nz2=(nz2-nz2.mean())/nz2.std()
border_w=30+nz*3.2+nz2*1.0
sticker=(dist<border_w).astype(np.uint8)
sticker=cv2.GaussianBlur(sticker.astype(np.float32),(0,0),1.3)
sticker=np.clip((sticker-0.5)*5+0.5,0,1)
sticker=np.maximum(sticker,al_p/255.)
# paper white with subtle gradient, subject on top
out=np.zeros((Hp,Wp,4),np.float32)
paper=np.zeros((Hp,Wp,3),np.float32)+np.array([250,248,242],np.float32)
paper+= ((cv2.GaussianBlur(rng.random((Hp,Wp)).astype(np.float32),(0,0),0.7)-0.5)*5)[...,None]
sa=(al_p/255.)[...,None]
col=paper*(1-sa)+rgb_p.astype(np.float32)*sa
out[...,:3]=col; out[...,3]=sticker*255
out=out.astype(np.uint8)
# crop bottom/left/right pad
ys,xs=np.where(out[...,3]>10); out=out[ys.min():ys.max()+1, xs.min():xs.max()+1]
img=Image.fromarray(out,'RGBA'); img.save(A+'thiago.png',optimize=True); print(img.size)
img.save(A+'thiago.webp',quality=92)
# cut-only (for inside head?) skip
# background crop
bg=Image.open(R+'84451e61-64bd-498d-ba05-72fa04c9b772_TV-FUNDO-LINKTREE.jpeg').convert('RGB').crop((0,380,960,1500))
bg.save(A+'sunset.webp',quality=82); print(bg.size)
