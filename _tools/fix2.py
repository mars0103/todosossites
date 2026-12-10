p='D:/sites/gillette/js/head.js'
L=open(p,encoding='utf8',newline='').read().split('\n')
out=[];i=0;n=0
while i<len(L):
    s=L[i]
    if i+1<len(L) and s.endswith("'#include <common>', '#include <common>") and L[i+1].startswith("attribute vec3 aDens"):
        out.append(s+'\n'+L[i+1]); i+=2; n+=1; continue
    if i+1<len(L) and s.endswith("'#include <begin_vertex>', '#include <begin_vertex>") and L[i+1].startswith("vDens = aDens"):
        out.append(s+'\n'+L[i+1]); i+=2; n+=1; continue
    out.append(s); i+=1
print('merged',n)
open(p,'w',encoding='utf8',newline='').write('\n'.join(out))
