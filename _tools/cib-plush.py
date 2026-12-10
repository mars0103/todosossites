import cv2, numpy as np
from PIL import Image
O='D:/sites/chinainbox/assets/img/'
for n in ['tigre','passaro','dragao']:
    a=np.array(Image.open('cib-cut/'+n+'_y.png').convert('RGBA')).astype(np.float32)
    al=a[...,3]
    bin_=(al>128).astype(np.uint8)
    k,lab,st,_=cv2.connectedComponentsWithStats(bin_)
    big=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); keep=(lab==big).astype(np.uint8)
    keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    # fill holes
    ff=keep.copy(); h,w=ff.shape; m=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(ff,m,(0,0),1); keep=keep|(1-ff)
    keep=cv2.erode(keep,np.ones((3,3),np.uint8),iterations=1)
    soft=cv2.GaussianBlur(keep.astype(np.float32),(0,0),0.9)
    newa=np.minimum(soft*255, np.maximum(al,soft*255*0.0+0))  # constrain to original-ish
    newa=soft*255
    # edge color decontamination: replace rgb in the outer 4px band with eroded-interior colors
    inner=cv2.erode(keep,np.ones((3,3),np.uint8),iterations=3)
    rgb=a[...,:3].astype(np.uint8)
    band=((keep>0)&(inner==0)).astype(np.uint8)*255
    fixed=cv2.inpaint(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),band,3,cv2.INPAINT_TELEA)
    fixed=cv2.cvtColor(fixed,cv2.COLOR_BGR2RGB).astype(np.float32)
    bw=(band>0)[...,None]
    rgbf=np.where(bw, fixed*0.65+a[...,:3]*0.35, a[...,:3])
    out=np.dstack([rgbf,newa]).clip(0,255).astype(np.uint8)
    im=Image.fromarray(out,'RGBA'); im=im.crop(im.getbbox()); im.save(O+'plush-'+n+'.webp',quality=94,method=6); print(n,im.size)
W=Image.new('RGB',(800,270),(30,40,90)); W2=Image.new('RGB',(800,270),(225,50,42)); x=10
for n in ['passaro','tigre','dragao']:
    p=Image.open(O+'plush-'+n+'.webp'); W.paste(p,(x,10),p); W2.paste(p,(x,10),p); x+=262
c=Image.new('RGB',(800,540)); c.paste(W,(0,0)); c.paste(W2,(0,270)); c.resize((1600,1080)).save('cib-raw/plush-check.png')
