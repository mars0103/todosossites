import numpy as np, cv2
from PIL import Image
rng=np.random.default_rng(7)
def blur(a,s):
    p=int(s*3)+2; q=np.pad(a,p,mode='wrap'); q=cv2.GaussianBlur(q,(0,0),s); return q[p:-p,p:-p]
# concreto claro 1024
N=1024
base=np.full((N,N),0.0,np.float32)
for s,w in [(90,.5),(40,.7),(16,.8),(6,.8),(2,.6)]:
    n=blur(rng.standard_normal((N,N)).astype(np.float32),s); n/=n.std()+1e-6; base+=n*w
base=(base-base.min())/(base.max()-base.min())
img=232+ (base-.5)*34
# poros escuros e granulado
pores=(rng.random((N,N))>.9975).astype(np.float32); pores=blur(pores,1.1)*18; img-=pores*9
grain=rng.standard_normal((N,N)).astype(np.float32)*3.2; img+=grain
# riscos
for _ in range(26):
    x0,y0=rng.integers(0,N,2); ang=rng.random()*6.28; L=rng.integers(60,260)
    x1,y1=int(x0+np.cos(ang)*L),int(y0+np.sin(ang)*L)
    ov=np.zeros((N,N),np.float32); cv2.line(ov,(x0,y0),(x1,y1),1.0,1,cv2.LINE_AA); ov=blur(ov,.6); img-=ov*10
img=np.clip(img,0,255).astype(np.uint8)
rgb=np.dstack([img-1,img,img-2]); Image.fromarray(rgb).save('D:/sites/flamengo/img/concrete.jpg',quality=86)
# redemoinho vermelho (estilo Gabigol)
W,H=800,1000
y,x=np.mgrid[0:H,0:W].astype(np.float32); x/=W; y/=H
low=blur(rng.standard_normal((H,W)).astype(np.float32),90); low/=low.std()
mid=blur(rng.standard_normal((H,W)).astype(np.float32),38); mid/=mid.std()
r=np.hypot(x-.5,y-.55)
f=r*13+low*1.1+mid*.35
line=np.abs(np.sin(f*np.pi))
band=np.clip((.22-line)/.07,0,1)
red=np.array([212,0,6],np.float32); lt=np.array([255,236,232],np.float32)
out=red[None,None,:]*(1-band[...,None])+lt[None,None,:]*band[...,None]
vig=np.clip(1-(r-.45)*.5,.7,1)[...,None]; out=out*vig
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save('D:/sites/flamengo/img/swirl.webp',quality=88)
print('ok')
