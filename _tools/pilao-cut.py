import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src='D:/sites/pilao/_raw/'; dst='D:/sites/pilao/assets/'
def cut(name, out, maxw=None, side=None):
    im0=Image.open(src+name).convert('RGBA'); w=Image.new('RGBA',im0.size,(255,255,255,255)); w.alpha_composite(im0); im=w; a=np.array(im).astype(np.int16)
    rgb=a[...,:3]; dist=np.abs(255-rgb).max(axis=2)
    bgish = dist<14
    lab,n=ndi.label(bgish)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(edge))
    fg=~bg
    # largest fg component(s): remove tiny specks
    l2,n2=ndi.label(fg); sizes=ndi.sum(fg,l2,range(1,n2+1))
    order=np.argsort(sizes)[::-1]
    keep=np.zeros_like(fg)
    keep|= (l2==order[0]+1)
    if side=='left': pass
    # fill holes
    keep=ndi.binary_fill_holes(keep)
    # soften edge
    alpha=ndi.gaussian_filter(keep.astype(float),0.8)
    alpha=np.clip((alpha-0.35)/0.5,0,1)
    ys,xs=np.where(keep); box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    o=np.dstack([a[...,:3].astype(np.uint8),(alpha*255).astype(np.uint8)])
    img=Image.fromarray(o,'RGBA').crop(box)
    if maxw and img.width>maxw: img=img.resize((maxw,int(img.height*maxw/img.width)),Image.LANCZOS)
    img.save(dst+out,optimize=True); print(out,img.size)
for n,o in [('tradicional-250.png','pack-tradicional.png'),('extraforte-500.png','pack-extraforte.png'),('descafeinado-250.png','pack-descafeinado.png'),('cafeteria-espresso.png','pack-cafeteria.png'),('graos-espresso.png','pack-graos.png'),('cap-extraforte.png','pack-capsulas.png'),('origens-india.png','pack-origens.png'),('tradicional-vacuo-250.png','pack-vacuo.png')]:
    cut(n,o)
