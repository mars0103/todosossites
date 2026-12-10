import json,subprocess,os,re
from PIL import Image
import numpy as np
R=r'D:\sites\_tools\cacau-raw'; O=r'D:\sites\cacaushow\assets\gift'; os.makedirs(O,exist_ok=True)
g=json.load(open(R+r'\gifts.json',encoding='utf-8')); c=json.load(open(R+r'\cat.json',encoding='utf-8'))
allp={}
for L in g.values():
    for x in L: allp[x['pid']]=x
for x in c['chocolate_bombons']: allp[x['pid']]=x
want={'2002832':'urso-marrom','2003417':'urso-laco','2005943':'caneca-rosa','2005940':'chaveiro-trufa','2001204':'vaquinha','1003872':'box-gourmet','1003111':'box-sortidos','1003102':'box-minishow','1003290':'box-angel'}
out={}
for pid,s in want.items():
    x=allp[pid]; p=R+rf'\img\g{pid}.png'
    for sz in ('large','medium'):
        u='https://www.cacaushow.com.br'+x['img'].replace('/medium/','/'+sz+'/')
        subprocess.run(['curl','-s','-L','-A','Mozilla/5.0 Chrome/130','-o',p,u])
        if os.path.getsize(p)>5000: break
    im=Image.open(p).convert('RGBA'); a=np.array(im)[:,:,3]; ys,xs=np.where(a>8)
    im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1)); w,h=im.size
    T=900; k=T/max(w,h); im=im.resize((round(w*k),round(h*k)),Image.LANCZOS)
    im.save(O+rf'\{s}.webp','WEBP',quality=92,method=6)
    out[s]=dict(pid=pid,name=x['name'].replace('\ufffd',''),price=x['price'],ar=round(w/h,3)); print(s,im.size,x['price'])
json.dump(out,open(R+r'\giftsel.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
# sheet
S=Image.new('RGB',(5*300,2*300),(60,30,20))
for i,s in enumerate(want.values()):
    im=Image.open(O+rf'\{s}.webp'); im.thumbnail((290,290)); S.paste(im,((i%5)*300,(i//5)*300),im)
S.save(r'D:\sites\_tools\out\cacau-gifts-sheet.png')
