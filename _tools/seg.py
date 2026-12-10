import json,struct,numpy as np,colorsys
from PIL import Image
d=open('D:/sites/gillette/face_man.glb','rb').read()
l=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+l]); off=20+l+8
def acc(i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; o=off+bv.get('byteOffset',0)+a.get('byteOffset',0)
    n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]; dt={5126:'<f4',5125:'<u4'}[a['componentType']]
    return np.frombuffer(d,dtype=dt,count=a['count']*n,offset=o).reshape(-1,n)
P=acc(0); UV=acc(2); tex=np.array(Image.open('out/gil-glb-tex.jpg').convert('RGB')).astype(float)/255
u=(UV[:,0]*2047).astype(int); v=((1-UV[:,1])*2047).astype(int)
C=tex[np.clip(v,0,2047),np.clip(u,0,2047)]
hsv=np.array([colorsys.rgb_to_hsv(*c) for c in C])
def view(vals,name):
    W=H=700; img=np.zeros((H,W,3),np.uint8)+30
    for i in np.argsort(P[:,2]):
        x=int((P[i,0]*480)+W/2); y=int(H/2-(P[i,1])*480)
        if 0<=x<W-2 and 0<=y<H-2: img[y:y+2,x:x+2]=vals[i]
    Image.fromarray(img).save(name)
view((C*255).astype(np.uint8),'out/gil-seg0.png')
vis=np.stack([hsv[:,1]*255*2,hsv[:,2]*255,hsv[:,0]*255*3],1).clip(0,255).astype(np.uint8)
view(vis,'out/gil-seg1.png')
