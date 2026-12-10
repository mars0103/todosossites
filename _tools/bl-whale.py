import cv2, numpy as np
d='C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/images/'
im=cv2.imread(d+'98.png')
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
x0,y0,x1,y1=40,400,1060,1260
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)[y0:y1,x0:x1]
roi=g[y0:y1,x0:x1].copy()
roi[(hsv[...,1]>120)&(hsv[...,2]>75)]=255
roi=cv2.GaussianBlur(roi,(0,0),1.6)
m=(roi<95).astype(np.uint8)*255
# remove small specks (droplet highlights inside black / dark noise outside)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
n,lab,st,_=cv2.connectedComponentsWithStats(m)
keep=np.zeros_like(m)
for i in range(1,n):
    if st[i,4]>600: keep[lab==i]=255
m=keep
# fill small holes
inv=255-m; n,lab,st,_=cv2.connectedComponentsWithStats(inv)
for i in range(1,n):
    if st[i,4]<120: m[lab==i]=255
gh=cv2.GaussianBlur(g[y0:y1,x0:x1],(0,0),0.9)
hm=(gh<112).astype(np.uint8)*255
hm=cv2.morphologyEx(hm,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
poly=np.array([(60,25),(400,25),(400,100),(40,290),(25,200)])+np.array([380-x0,480-y0])
pm=np.zeros_like(hm); cv2.fillPoly(pm,[poly.astype(np.int32)],255); hm=cv2.bitwise_and(hm,pm)
ys_,xs_=slice(505-y0,780-y0),slice(430-x0,790-x0)
sub=hm[ys_,xs_]; n2,l2,s2,_=cv2.connectedComponentsWithStats(sub)
for i in range(1,n2):
    if s2[i,4]<60: sub[l2==i]=0
m[ys_,xs_]=np.maximum(m[ys_,xs_],sub)
hs=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)[y0:y1,x0:x1]
pk=((hs[...,0]>140)|(hs[...,0]<6)).astype(np.uint8)*255
hb=np.zeros_like(pk); cv2.fillPoly(hb,[(np.array([(60,25),(400,25),(400,100),(40,290),(25,200)])+np.array([380-x0,480-y0])).astype(np.int32)],255)
extra=cv2.bitwise_and(pk,hb)
extra=cv2.morphologyEx(extra,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
extra=cv2.morphologyEx(extra,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
S=4
extra=cv2.GaussianBlur(cv2.resize(extra,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),3)
extra=(extra>127).astype(np.uint8)*255
big=cv2.resize(m,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
big=cv2.GaussianBlur(big,(0,0),3.2); black=(big>127).astype(np.uint8)*255
# outer silhouette
cs,_=cv2.findContours(black,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
cl=cv2.bitwise_or(black,extra)
cl=cv2.morphologyEx(cl,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))
cs,_=cv2.findContours(cl,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
sil=np.zeros_like(black); cv2.drawContours(sil,cs,-1,255,-1)
H,W=black.shape
out=np.zeros((H,W,4),np.uint8)
pink=(0xBB,0x8B,0xF0)  # BGR for F08BBB
out[sil>0]=(*pink,255)
out[black>0]=(0x10,0x0C,0x0C,255)
# soft alpha edges
a=cv2.GaussianBlur(sil,(0,0),1.2); out[...,3]=a
col=cv2.GaussianBlur(black,(0,0),1.2)/255.0
for c,(p,k) in enumerate(zip(pink,(0x10,0x0C,0x0C))): out[...,c]=(p*(1-col)+k*col).astype(np.uint8)
ys,xs=np.where(sil>0); bb=(xs.min(),ys.min(),xs.max(),ys.max())
print(W,H,bb)
out=out[bb[1]:bb[3]+1,bb[0]:bb[2]+1]
cv2.imwrite('bl-raw/whale.png',out); print(out.shape)
# preview on yellow
prev=np.full((out.shape[0],out.shape[1],3),(5,183,242),np.uint8)
al=out[...,3:4]/255.0; prev=(prev*(1-al)+out[...,:3]*al).astype(np.uint8)
cv2.imwrite('bl-raw/whale_prev.png',cv2.resize(prev,None,fx=0.35,fy=0.35,interpolation=cv2.INTER_AREA))
