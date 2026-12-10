import cv2, numpy as np
from PIL import Image
S='D:/sites/chinainbox/_src/yakisoba/'; O='D:/sites/chinainbox/assets/img/'; R='D:/sites/_tools/cib-raw/'
files={'a':'22525_fotos_produzidas_yakissoba_classico_1080x1080px.png','b':'22525_fotos_produzidas_yakissoba_classico_1080x1080px3.png','c':'22525_fotos_produzidas_yakissoba_classico_1080x1080px6 (1).png'}
def patch2(im,x0,y0,x1,y1,dx,feather=14):
    h,w=im.shape[:2]
    rm=np.zeros((h,w),np.uint8); rm[y0:y1,x0:x1]=255
    base=cv2.inpaint(im,rm,15,cv2.INPAINT_TELEA).astype(np.float32)
    M=np.float32([[1,0,-dx],[0,1,0]]); sh=cv2.warpAffine(im,M,(w,h),borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    sig=18
    out_lin=cv2.GaussianBlur(base,(0,0),sig)+(sh-cv2.GaussianBlur(sh,(0,0),sig))
    m=np.zeros((h,w),np.float32); m[y0:y1,x0:x1]=1; m=np.clip(cv2.GaussianBlur(m,(0,0),feather/2.5)*1.6,0,1)[...,None]
    return np.clip(im*(1-m)+out_lin*m,0,255).astype(np.uint8)
def telea(im,x0,y0,x1,y1):
    rm=np.zeros(im.shape[:2],np.uint8); rm[y0:y1,x0:x1]=255; return cv2.inpaint(im,rm,6,cv2.INPAINT_TELEA)
def patch(im, x0,y0,x1,y1, dx, dy=0, feather=10):
    h,w=im.shape[:2]
    m=np.zeros((h,w),np.float32); m[y0:y1,x0:x1]=1
    m=cv2.GaussianBlur(m,(0,0),feather/2.5)
    m=np.clip(m*1.6,0,1)[...,None]
    M=np.float32([[1,0,-dx],[0,1,-dy]])  # shifted[y,x]=im[y+dy,x+dx]
    sh=cv2.warpAffine(im,M,(w,h),borderMode=cv2.BORDER_REFLECT)
    return (im*(1-m)+sh*m).astype(np.uint8)
for k,f in files.items():
    im=cv2.imread(S+f)
    if k=='c': im=patch2(im,722,58,1046,196,-340)
    else: im=patch2(im,62,58,372,196,330)
    im=patch2(im,28,912,64,1062,-36,feather=8)
    cv2.imwrite(R+f'yaki-{k}-clean.png',im)
    Image.open(R+f'yaki-{k}-clean.png').save(O+f'yaki-{k}.webp',quality=92,method=6)
W=Image.new('RGB',(1320,460))
W.paste(Image.open(R+'yaki-a-clean.png').crop((0,0,440,240)),(0,0))
W.paste(Image.open(R+'yaki-b-clean.png').crop((0,0,440,240)),(440,0))
W.paste(Image.open(R+'yaki-c-clean.png').crop((640,0,1080,240)),(880,0))
for i,k in enumerate('abc'): W.paste(Image.open(R+'yaki-%s-clean.png'%k).crop((0,860,440,1080)),(i*440,240))
W.save(R+'yaki-zoom.png')
