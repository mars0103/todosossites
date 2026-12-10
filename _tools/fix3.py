p='D:/sites/gillette/js/head.js'
h=open(p,encoding='utf8',newline='').read().replace('\r\n','\n')
blk=open('D:/sites/gillette/js/skin_block.txt',encoding='utf8').read().replace('\r\n','\n')
a=h.index("    skin.onBeforeCompile = sh => {"); b=h.index("    this.skinMat = skin;")
h=h[:a]+blk+h[b:]
open(p,'w',encoding='utf8',newline='').write(h)
