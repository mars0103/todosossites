import json,struct,numpy as np
from PIL import Image
from scipy import ndimage as ndi
d=open('D:/sites/gillette/face_man.glb','rb').read()
l=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+l]); off=20+l+8
def acc(i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; o=off+bv.get('byteOffset',0)+a.get('byteOffset',0)
    n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]; dt={5126:'<f4',5125:'<u4'}[a['componentType']]
    return np.frombuffer(d,dtype=dt,count=a['count']*n,offset=o).reshape(-1,n)
P=acc(0).astype(np.float64); N=acc(1); UV=acc(2).astype(np.float64); I=acc(3).reshape(-1,3)
S=2.6; P2=np.stack([P[:,0]*S,(P[:,1]-0.152)*S+0.16,P[:,2]*S],1)
bv=j['bufferViews'][3]; img=Image.open(__import__('io').BytesIO(d[off+bv.get('byteOffset',0):off+bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB'); img.save('D:/sites/_tools/out/gil-orig-tex.png')
T=2048; tex=np.asarray(img).astype(np.float64)/255
pos=np.zeros((T,T,3),np.float32); cov=np.zeros((T,T),bool)
for t in I:
    a,b,c=t; ua=UV[[a,b,c]]*T
    x0=int(max(0,np.floor(ua[:,0].min()))); x1=int(min(T-1,np.ceil(ua[:,0].max()))); y0=int(max(0,np.floor(ua[:,1].min()))); y1=int(min(T-1,np.ceil(ua[:,1].max())))
    if x1<x0 or y1<y0 or (x1-x0)>300 or (y1-y0)>300: continue
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5)
    (xa,ya),(xb,yb),(xc,yc)=ua
    den=(yb-yc)*(xa-xc)+(xc-xb)*(ya-yc)
    if abs(den)<1e-9: continue
    w0=((yb-yc)*(xs-xc)+(xc-xb)*(ys-yc))/den; w1=((yc-ya)*(xs-xc)+(xa-xc)*(ys-yc))/den; w2=1-w0-w1
    m=(w0>=-0.02)&(w1>=-0.02)&(w2>=-0.02)
    if not m.any(): continue
    p=w0[...,None]*P2[a]+w1[...,None]*P2[b]+w2[...,None]*P2[c]
    sl=(slice(y0,y1+1),slice(x0,x1+1)); pos[sl][m]=p[m]; cov[sl][m]=True
print('coverage',cov.mean())
x,y,z=pos[...,0],pos[...,1],pos[...,2]
def sm(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def ell(x,y,cx,cy,rx,ry): return 1-sm(0.62,1.0,np.hypot((x-cx)/rx,(y-cy)/ry))
ax=np.abs(x)
cheekTop=-0.32+0.55*sm(0.28,0.72,ax)
cheek=1-sm(cheekTop-0.05,cheekTop+0.03,y)
nk=sm(-1.75,-1.1,y); fz=sm(-0.32,-0.02,z)
lips=ell(x,y,0,-0.455,0.27,0.115); must=ell(x,y,0,-0.285,0.34,0.06); mustH=ell(ax,y,0.34,-0.42,0.10,0.14)
dd=np.maximum(np.maximum(cheek*nk*fz*(1-lips),must),mustH*fz)
dd[~cov]=0
Image.fromarray((np.clip(dd,0,1)*255).astype(np.uint8)).save('D:/sites/_tools/out/gil-tex-mask0.png')
ov=(tex*0.6+np.stack([dd,0*dd,0*dd],2)*0.6).clip(0,1); Image.fromarray((ov*255).astype(np.uint8)).save('D:/sites/_tools/out/gil-tex-overlay.png')
np.save('D:/sites/_tools/out/gil-posmap.npy',pos); np.save('D:/sites/_tools/out/gil-covmap.npy',cov); np.save('D:/sites/_tools/out/gil-dd.npy',dd)
