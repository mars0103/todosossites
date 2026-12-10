import os, sys, json
import numpy as np
from PIL import Image
from rembg import remove, new_session
from scipy import ndimage as ndi
R='D:/sites/subway/assets/raw/'; S='D:/sites/subway/assets/site/'; O='D:/sites/subway/assets/'
os.makedirs(O+'cut',exist_ok=True); os.makedirs(O+'layer',exist_ok=True)
sess=new_session('isnet-general-use')
def trim(im,thr=20):
    bb=im.getchannel('A').point(lambda v:255 if v>thr else 0).getbbox(); return im.crop(bb)
def save(im,path,maxd,q=90):
    im=im.copy(); im.thumbnail((maxd,maxd),Image.LANCZOS); im.save(path,quality=q,method=6); return im.size
meta={}
# 1) fotos reais do site -> recorte
real={
 'presunto':'foto_mobile_adicionais_presunto_26b150afa7.png','salame':'foto_mobile_adicionais_salame_fatiado_18527a7a9a.png',
 'pepperoni':'foto_mobile_adicionais_pepperone_de0502399f.png','bacon':'foto_mobile_adicionais_bacon_7ed38a0a8c.png',
 'queijo':'sbw_queijo_a45f0213e0.png','cheddar':'foto_mobile_adicionais_cheddar_cremoso_fa40af177b.png',
 'cream':'foto_mobile_adicionais_cream_cheese_9f3dbdd0e8.png','catupiry':'SZA_0008_26_CX_Molho_Catupiry_626x626_1_06d916a985.png',
 'croutons':'la_SZA_0008_26_Croutons_Montinho_626x626_25f505970f.png',
}
for k,f in real.items():
    im=Image.open(S+f).convert('RGB'); r=trim(remove(im,session=sess))
    meta['cut/'+k]=save(r,O+'cut/'+k+'.webp',600,92)
# 2) folhas geradas
def sheet(name,cells,cols,rows,maxd,dil=18):
    im=Image.open(R+name+'.png').convert('RGB'); W,H=im.size
    r=remove(im,session=sess); a=np.array(r.getchannel('A'))>40
    for key,(ci) in cells.items():
        cx,cy=ci%cols,ci//cols
        x0,x1=int(cx*W/cols),int((cx+1)*W/cols); y0,y1=int(cy*H/rows),int((cy+1)*H/rows)
        m=np.zeros_like(a); m[y0:y1,x0:x1]=a[y0:y1,x0:x1]
        lab,n=ndi.label(ndi.binary_dilation(m,iterations=dil))
        if n==0: print('vazio',key); continue
        sizes=ndi.sum(m,lab,range(1,n+1)); keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>sizes.max()*0.04])
        mm=keep&ndi.binary_dilation(m,iterations=2)
        rr=np.array(r); rr[...,3]=np.where(mm,rr[...,3],0)
        o=trim(Image.fromarray(rr)); meta['layer/'+key]=save(o,O+'layer/'+key+'.webp',maxd,90); print(key,o.size)
sheet('veg1',{'tomate':0,'pepino':1,'cebola':2,'pimentao':3,'picles':4,'azeitona':5},3,2,760)
sheet('veg2',{'jalapeno':0,'alface':1,'espinafre':2,'rucula':3,'pepperoncini':4,'alface2':5},3,2,760)
sheet('pro1',{'desfiado':0,'teriyaki':1,'assado':2,'empanado':3,'steak':4,'defumado':5},3,2,900)
sheet('pro2',{'pernil':0,'carneseca':1},3,2,900)
# 3) paes abertos e tampas
def breads(name,key,maxd):
    im=Image.open(R+name+'.png').convert('RGB'); W,H=im.size
    r=remove(im,session=sess); a=np.array(r.getchannel('A'))>40
    ids=['italiano','integral','aveia','parmesao','queijos','alho']
    for i,b in enumerate(ids):
        cx,cy=i%2,i//2
        x0,x1=int(cx*W/2),int((cx+1)*W/2); y0,y1=int(cy*H/3),int((cy+1)*H/3)
        m=np.zeros_like(a); m[y0:y1,x0:x1]=a[y0:y1,x0:x1]
        lab,n=ndi.label(ndi.binary_dilation(m,iterations=10)); sizes=ndi.sum(m,lab,range(1,n+1)); k=np.argmax(sizes)+1
        mm=(lab==k)&ndi.binary_dilation(m,iterations=2); mm=ndi.binary_fill_holes(mm)
        rr=np.array(r); rr[...,3]=np.where(mm,rr[...,3],0)
        o=trim(Image.fromarray(rr)); meta[key+'/'+b]=save(o,O+'layer/'+key+'-'+b+'.webp',maxd,92); print(key,b,o.size)
breads('bread_open','pao',1500)
breads('bread_lid','lid',1500)
json.dump(meta,open(O+'layer/meta.json','w'))
