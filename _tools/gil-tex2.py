import numpy as np
from PIL import Image
from scipy import ndimage as ndi
pos=np.load('out/gil-posmap.npy'); cov=np.load('out/gil-covmap.npy')
tex=np.asarray(Image.open('out/gil-orig-tex.png').convert('RGB')).astype(np.float64)/255
x,y,z=pos[...,0],pos[...,1],pos[...,2]; ax=np.abs(x)
def sm(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def ell(x,y,cx,cy,rx,ry): return 1-sm(0.62,1.0,np.hypot((x-cx)/rx,(y-cy)/ry))
cheekTop=-0.32+0.34*sm(0.28,0.72,ax)
cheek=1-sm(cheekTop-0.05,cheekTop+0.03,y)
nk=sm(-1.5,-0.98,y); fz=sm(-0.4,-0.1,z)
lips=ell(x,y,0,-0.455,0.255,0.105); must=ell(x,y,0,-0.285,0.36,0.07); mustH=ell(ax,y,0.34,-0.42,0.11,0.15)
dd=np.maximum(np.maximum(cheek*nk*fz*(1-lips),must*fz),mustH*fz)*(1-sm(0.70,0.76,ax)*sm(-0.42,-0.3,y)); dd[~cov]=0
Lum=lambda c: c@np.array([0.299,0.587,0.114])
L=Lum(tex)
ref_m=cov&(dd<0.01)&(np.abs(x)<0.5)&(y>-0.2)&(y<0.1)&(z>0.45)
cols=tex[ref_m]; Lc=Lum(cols); sel=(Lc>np.percentile(Lc,25))&(Lc<np.percentile(Lc,85))
ref=np.median(cols[sel],0); Lref=Lum(ref); print('ref skin',ref,Lref)
# beard-like: darker than skin
dark=np.clip((Lref*0.98-L)/0.07,0,1)
dark=ndi.gaussian_filter(dark,1.0)
dark=np.maximum(dark,sm(-0.98,-1.1,y)*(dd>0.02))
neckzone=cov&(y<-0.55)&(y>-1.55)&(z>-0.5)&(ax<0.85)
bm=(dd>0.03)|neckzone
dk=np.maximum(dark,ndi.grey_dilation(dark,size=(9,9))*0.9)
cand=np.clip(dd*1.5,0,1)*np.where(bm,dk,0)
neckc=ndi.gaussian_filter(ndi.grey_dilation(dark*neckzone*(dd<0.9),size=(31,31)),6)*neckzone
cand=np.maximum(cand,neckc)
cand=ndi.grey_dilation(cand,size=(15,15)); cand=ndi.gaussian_filter(cand,13)*cov
cand=np.clip(cand*1.25,0,1)
lips2=ell(x,y,0,-0.455,0.245,0.095); cand=cand*(1-sm(0.15,0.75,lips2))
# alvo: continuacao suave da pele limpa vizinha (convolucao normalizada) + grao fino
rng=np.random.default_rng(3)
hp=tex-ndi.gaussian_filter(tex,(2,2,0)); grain_std=np.std(hp[ref_m])
known=(cov&(cand<0.02)&(dd<0.05)&(y<0.12)&(y>-1.7)&(z>-0.45)&(lips<0.01)&(must<0.01)&(ax<0.9)).astype(np.float64)
# exclui olhos/sobrancelhas (acima de y=0.0 perto da linha dos olhos) e pelos escuros
known*= (L>Lref*0.88)
num=np.stack([ndi.gaussian_filter(tex[...,c]*known,26) for c in range(3)],2); den=ndi.gaussian_filter(known,26)[...,None]
num2=np.stack([ndi.gaussian_filter(tex[...,c]*known,120) for c in range(3)],2); den2=ndi.gaussian_filter(known,120)[...,None]
from scipy.spatial import cKDTree
kn=known>0.5
kp0=pos[kn]; kc0=tex[kn]
vox=np.floor(kp0/0.012).astype(np.int64); _,ui=np.unique(vox[:,0]*1000003+vox[:,1]*1009+vox[:,2],return_index=True)
kp=kp0[ui]; kc=kc0[ui]
tree=cKDTree(kp)
qi=np.argwhere(cand>0.004)
qp=pos[qi[:,0],qi[:,1]]
dist,ind=tree.query(qp,k=30)
w=np.exp(-(dist**2)/(2*0.13**2))+1e-6
col=(kc[ind]*w[...,None]).sum(1)/w.sum(1)[:,None]
fill=np.tile(ref,(2048,2048,1)).astype(np.float64)
fill[qi[:,0],qi[:,1]]=col
cm=(cand>0.004).astype(np.float64)
fb=np.stack([ndi.gaussian_filter(fill[...,c]*cm,14) for c in range(3)],2)/np.maximum(ndi.gaussian_filter(cm,14),1e-4)[...,None]
fill=np.where(cm[...,None]>0,fb,fill)
fine=ndi.gaussian_filter(rng.standard_normal((2048,2048)),0.8); fine/=fine.std()
shade=1.0-0.03*sm(0.3,0.75,ax)-0.06*sm(-0.9,-1.35,y)
mot1=ndi.gaussian_filter(rng.standard_normal((2048,2048)),9); mot1/=mot1.std()
mot2=ndi.gaussian_filter(rng.standard_normal((2048,2048)),28); mot2/=mot2.std()
mot=(0.010*mot1+0.012*mot2)
red=ndi.gaussian_filter(rng.standard_normal((2048,2048)),14); red/=red.std()
tgt=fill*shade[...,None]*(1+mot)[...,None]
tgt[...,0]+=0.008*red; tgt[...,2]-=0.006*red
tgt=np.clip(tgt+(fine*grain_std*0.75)[...,None],0,1)
out=tex*(1-cand[...,None])+tgt*cand[...,None]
# dilatacao do preenchimento para fora das ilhas (evita linhas nas costuras por filtragem bilinear)
dist,(iy,ix)=ndi.distance_transform_edt(~cov,return_indices=True)
near=(~cov)&(dist<12)&(ndi.maximum_filter(cand,size=41)>0.05)
out[near]=out[iy[near],ix[near]]
Image.fromarray((np.clip(out,0,1)*255+0.5).astype(np.uint8)).save('D:/sites/gillette/assets/face_albedo_clean.png',optimize=False)
Image.fromarray((cand*255).astype(np.uint8)).save('out/gil-tex-mask.png')
a=Image.open('out/gil-orig-tex.png').crop((620,420,1380,1300)); b=Image.open('D:/sites/gillette/assets/face_albedo_clean.png').crop((620,420,1380,1300))
W=Image.new('RGB',(1520,880)); W.paste(a,(0,0)); W.paste(b,(760,0)); W.save('out/gil-tex-cmp.png')
