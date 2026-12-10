import numpy as np, glob, os, sys
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
SK='1147 1024 1086 1148 1144 1089 1142 1143 1155 1156 997 1033 1153 1034 1094 1093 1152 1092 1028 1091 1151 1027 1025 1083 1031 1146 1095 1076 1008 1096 1037 998 1098 1101 1040 999 1106 1041 1161 1102 1042 1158 1105 1051 1049 1115 1050 1118 974 1120 978 1004 1005 1114 1116 1011 979 1135 1119 1021 1020 1074 1078 1071 1073 1138 1057 1067 1015 1140 1137 1134 986 988 1017'.split()
rep=[]
for sku in SK:
    fn=f'img/{sku}.jpg'
    im=Image.open(fn)
    if im.mode in('P','LA'): im=im.convert('RGBA')
    hasA = im.mode=='RGBA' and np.array(im.getchannel('A')).min()<250
    if hasA:
        out=im.convert('RGBA')
    else:
        rgb=im.convert('RGB'); a=np.array(rgb).astype(int)
        near=a.min(axis=2)>=244
        lab,_=ndi.label(near)
        border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        bg=np.isin(lab,list(border))
        fg=~bg
        fg=ndi.binary_opening(fg,iterations=1)
        lab2,m=ndi.label(fg); sizes=ndi.sum(fg,lab2,range(1,m+1)); fg=lab2==(1+int(np.argmax(sizes)))
        fg=ndi.binary_fill_holes(fg)
        fg=ndi.binary_erosion(fg,iterations=1)
        al=Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.9))
        out=rgb.copy(); out.putalpha(al)
    bb=out.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
    out=out.crop(bb)
    out.thumbnail((820,820),Image.LANCZOS)
    out.save(f'cut/{sku}.png'); rep.append((sku,hasA,out.size))
for r in rep: print(r)
