import sys
def sub(f, a, b, cnt=1):
    s=open(f,encoding='utf-8').read()
    if a not in s: print('MISSING in',f,':',a[:70]); return
    s=s.replace(a,b,cnt); open(f,'w',encoding='utf-8',newline='').write(s)
