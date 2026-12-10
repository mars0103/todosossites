import cv2,numpy as np,sys,glob
pre=sys.argv[1]; per=int(sys.argv[2]); sc=float(sys.argv[3]); cols=int(sys.argv[4])
fs=sorted(glob.glob(pre+'-*.png')); 
ims=[cv2.resize(cv2.imread(f),None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA) for f in fs]
for k in range(0,len(ims),per):
    g=ims[k:k+per]
    while len(g)%cols: g.append(np.zeros_like(g[0]))
    rows=[np.hstack(g[i:i+cols]) for i in range(0,len(g),cols)]
    cv2.imwrite('%s-sheet%d.jpg'%(pre,k//per),np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,80])
print(len(fs))
