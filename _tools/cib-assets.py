import cv2, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
P='D:/sites/chinainbox/_src/festival/pratos/3. Fotos PDV/'; O='D:/sites/chinainbox/assets/img/'; D='D:/sites/_tools/cib-dl/'
def save(im,name,w=None,q=90):
    im=im.convert('RGBA' if im.mode=='RGBA' else 'RGB')
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(O+name+'.webp',quality=q,method=6); print(name,im.size)
def load(f):
    im=Image.open(P+f); im.draft('RGB',(im.width//2,im.height//2)); return im.convert('RGB')
fest={'fest-china':'DSC08860-3.jpg','fest-japao':'DSC09117-11.jpg','fest-coreia':'DSC08918-6.jpg','fest-tailandia':'Frango-Curry_DSC09012-8.jpg','fest-box-g':'DSC09133-13.jpg'}
for n,f in fest.items():
    im=load(f); W,H=im.size; im=im.crop((0,int(H*0.06),W,int(H*0.06)+int(W*4/3))); save(im,n,960)
im=load('DSC09151-14.jpg'); W,H=im.size; save(im.crop((int(W*0.04),int(H*0.06),int(W*0.5),int(H*0.06)+int(W*0.46*4/3))),'fest-box-p',960)
im=load('DSC09194.jpg'); save(im,'fest-grupo',1200)
im=load('DSC09209-1.jpg'); save(im,'fest-grupo2',1200)
im=load('DSC09152-15.jpg'); save(im,'fest-wide',1800)
im=load('DSC09225-1.jpg'); W,H=im.size; save(im.crop((int(W*0.2),int(H*0.08),int(W*0.8),int(H*0.08)+int(W*0.6*0.8))),'del-orange',800)
# delicias from official site
for n in ['taiwan','xian','camarao','carnelegumes','carnebrocolis','carnebatata','agridoce','tare','xadrez','yakiclassico']:
    import glob; f=glob.glob(D+n+'.*')[0]; im=Image.open(f).convert('RGB')
    if im.width>800: im=im.resize((800,round(im.height*800/im.width)),Image.LANCZOS)
    im.save(O+'del-'+n+'.webp',quality=92,method=6); print(n,im.size)
im=Image.open(D+'yaki-pelucia.webp').convert('RGB'); im.save(O+'combo-pelucia.webp',quality=92,method=6)
# plush trimmed
for n in ['tigre','passaro','dragao']:
    im=Image.open('D:/sites/_tools/cib-cut/'+n+'_y.png'); a=np.array(im)
    a[...,3]=np.where(a[...,3]<12,0,a[...,3]); im=Image.fromarray(a); im=im.crop(im.getbbox()); save(im,'plush-'+n,q=94)
# emblems
for n in ['tigre','passaro','dragao']:
    im=Image.open(D+n+'.webp').convert('RGB'); g=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY)
    c=cv2.HoughCircles(cv2.medianBlur(g,5),cv2.HOUGH_GRADIENT,1.2,300,param1=120,param2=60,minRadius=120,maxRadius=260)
    x,y,r=c[0][0]; print(n,'circle',x,y,r); r=r-2
    ss=4; S=int(2*r)+4; x0,y0=int(x-r)-2,int(y-r)-2
    crop=im.crop((x0,y0,x0+S,y0+S))
    yy,xx=np.mgrid[0:S*ss,0:S*ss]/ss; d=np.sqrt((xx-(x-x0))**2+(yy-(y-y0))**2)
    a=np.clip(r-d+0.5,0,1).reshape(S,ss,S,ss).mean(axis=(1,3))
    out=Image.fromarray(np.dstack([np.array(crop),(a*255).astype(np.uint8)]),'RGBA'); save(out,'emblem-'+n,q=92)
