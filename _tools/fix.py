import re
p='D:/sites/gillette/js/head.js'
h=open(p,encoding='utf8',newline='').read()
h=h.replace("'#include <common>\nattribute vec3 aDens","'#include <common>\nattribute vec3 aDens")
h=h.replace("'#include <begin_vertex>\nvDens = aDens","'#include <begin_vertex>\nvDens = aDens")
open(p,'w',encoding='utf8',newline='').write(h)
