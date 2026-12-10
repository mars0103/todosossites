import cv2, numpy as np
from PIL import Image
from rembg import remove, new_session
S='D:/sites/chinainbox/_src/yakisoba/'; O='D:/sites/chinainbox/assets/img/'; R='D:/sites/_tools/cib-raw/'
files={'a':'22525_fotos_produzidas_yakissoba_classico_1080x1080px.png','b':'22525_fotos_produzidas_yakissoba_classico_1080x1080px3.png','c':'22525_fotos_produzidas_yakissoba_classico_1080x1080px6 (1).png'}
for k,f in files.items():
    im=cv2.imread(S+f, cv2.IMREAD_COLOR); h,w=im.shape[:2]
    # detect light text: bright, low-saturation pixels in the lettering zones
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    bright=((hsv[...,2]>170)&(hsv[...,1]<70)).astype(np.uint8)*255
    zone=np.zeros_like(bright)
    if k=='c': zone[0:240, 680:1080]=255
    else: zone[0:240, 0:440]=255
    zone[700:1080, 0:90]=255   # vertical 'Imagem ilustrativa'
    m=cv2.bitwise_and(bright,zone)
    m=cv2.dilate(m,np.ones((7,7),np.uint8),iterations=2)
    out=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
    cv2.imwrite(R+f'yaki-{k}-mask.png',m); cv2.imwrite(R+f'yaki-{k}-clean.png',out)
    Image.open(R+f'yaki-{k}-clean.png').save(O+f'yaki-{k}.webp',quality=92,method=6)
# circular cutout of top-down bowl (clean edge, no holes)
c=Image.open(S+files['c']).convert('RGB')
cx,cy,r=(172+919)/2,(231+977)/2,min(919-172,977-231)/2-3
W=1080; ss=4
yy,xx=np.mgrid[0:W*ss,0:W*ss]/ss
d=np.sqrt((xx-cx)**2+(yy-cy)**2)
a=np.clip((r-d)*1.0+0.5,0,1)
a=a.reshape(W,ss,W,ss).mean(axis=(1,3))
rgba=np.dstack([np.array(c),(a*255).astype(np.uint8)])
o=Image.fromarray(rgba,'RGBA').crop((int(cx-r-2),int(cy-r-2),int(cx+r+3),int(cy+r+3)))
o.save(R+'yaki-bowl.png'); o.save(O+'yaki-bowl.webp',quality=92,method=6); print(o.size)
