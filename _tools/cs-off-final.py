import os, cv2, numpy as np
from PIL import Image
W='D:/sites/_tools/out/cs-off'; O='D:/sites/coca-site/img'
def trim(r):
    bb=r.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); return r.crop(bb)
def save(k,r):
    r=trim(r); r.thumbnail((560,780)); r.save(f'{O}/lata-{k}.webp',quality=92,method=6); print(k,r.size)
for k in ['coca','laranja','sprite']:
    save(k,Image.open(f'{W}/cut-{k}.png').convert('RGBA'))
# uva: tira a lata vizinha na esquerda
u=Image.open(f'{W}/cut-uva.png').convert('RGBA'); u=u.crop((int(u.width*.16),0,u.width,u.height)); save('uva',u)
# zero: corrige o rosa estourado para o vermelho da lata
z=Image.open(f'{W}/cut-zero.png').convert('RGBA'); a=z.getchannel('A'); hsv=np.array(z.convert('RGB').convert('HSV')).astype(np.float32)
h=hsv[:,:,0]*360/255; h=np.where(h>300,h-360,h); h=h+8; h=(h%360)*255/360
hsv[:,:,0]=h; hsv[:,:,1]=np.clip(hsv[:,:,1]*1.1,0,255); hsv[:,:,2]=np.clip(hsv[:,:,2]*.74,0,255)
rgb=Image.fromarray(hsv.astype(np.uint8),'HSV').convert('RGB'); z=Image.merge('RGBA',(*rgb.split(),a)); save('zero',z)
# kuat: lata inteira, fundo branco removido por flood fill
k=Image.open(f'{W}/7894900910391.jpg').convert('RGB'); k=k.crop((int(k.width*.41),0,int(k.width*.99),k.height))
im=np.array(k); bg=(im.min(axis=2)>232).astype(np.uint8)
n,lab=cv2.connectedComponents(bg,connectivity=4)
border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
m=np.isin(lab,list(border)); fg=(~m).astype(np.uint8)
fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
al=cv2.GaussianBlur(cv2.erode(fg,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.2)
save('kuat',Image.fromarray(np.dstack([im,(al*255).astype(np.uint8)]),'RGBA'))
ims=[Image.open(f'{O}/lata-{k}.webp').convert('RGBA') for k in ['coca','zero','laranja','uva','sprite','kuat']]
H=420; ims=[i.resize((round(i.width*H/i.height),H)) for i in ims]
S=Image.new('RGB',(sum(i.width for i in ims)+10*len(ims),H),(40,40,40)); x=0
for i in ims: S.paste(i,(x,0),i); x+=i.width+10
S.save(f'{W}/final.png')
