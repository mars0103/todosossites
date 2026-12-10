import json,re,os,unicodedata
from PIL import Image
import numpy as np
RAW=r'D:\sites\_tools\cacau-raw'; OUT=r'D:\sites\cacaushow\assets\candy'
d=json.load(open(RAW+r'\cat.json',encoding='utf-8'))
items={}
for k in ('chocolate_trufas','chocolate_bombons'):
    for x in d[k]: items[x['pid']]=x
skip={'1000191','1003453','1003454','1003715','1004046','1004051','1002854','1002189','1002196'}  # verticais/baixa resolução
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
def line(n):
    if 'Bless' in n: return 'Bless Zero'
    if 'laCreme' in n or 'LaNut' in n: return 'laCreme'
    if 'Dreams' in n or 'Artesanal' in n: return 'Dreams e Artesanais'
    if 'Bendito' in n: return 'Bendito Cacao'
    return 'Trufas Cacau Show'
out=[]
for pid,x in items.items():
    p=RAW+rf'\img\{pid}.png'
    if pid in skip or not os.path.exists(p): continue
    n=x['name'].replace('\ufffd','').strip()
    if not re.match(r'Trufa',n): continue
    im=Image.open(p).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.where(a>8)
    box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1); im=im.crop(box)
    w,h=im.size
    if h/w>0.7: print('skip tall',pid,w,h); continue
    T=760; im=im.resize((T,round(T*h/w)),Image.LANCZOS)
    s=slug(n); im.save(OUT+rf'\{s}.webp','WEBP',quality=94,method=6)
    # cor dominante (miolo, saturada)
    arr=np.array(im.resize((60,round(60*h/w))));m=arr[:,:,3]>200
    px=arr[m][:,:3].astype(float); 
    mx=px.max(1);mn=px.min(1);sat=(mx-mn)/(mx+1)
    wgt=sat*mx+.01; col=(px*wgt[:,None]).sum(0)/wgt.sum()
    out.append(dict(id=s,pid=pid,name=n,price=x['price'],line=line(n),ar=round(w/h,3),col='#%02x%02x%02x'%tuple(int(c) for c in col)))
    print(s,w,h,x['price'])
json.dump(out,open(RAW+r'\candies.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(out))
