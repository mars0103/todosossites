import os
from PIL import Image
from rembg import remove, new_session
W='D:/sites/_tools/out/cs-off'; sess=new_session('isnet-general-use')
jobs={'coca':'7894900011159','zero':'7894900700398','laranja':'7894900031157','uva':'2860900050011','sprite':'7894900681024','kuat':'7894900910391'}
for k,c in jobs.items():
    im=Image.open(f'{W}/{c}.jpg').convert('RGB')
    if k=='kuat': im=im.crop((int(im.width*.40),0,im.width,im.height))
    im.thumbnail((1200,1600))
    r=remove(im,session=sess)
    bb=r.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); r=r.crop(bb)
    r.save(f'{W}/cut-{k}.png'); print(k,r.size)
ims=[Image.open(f'{W}/cut-{k}.png') for k in jobs]
H=420; ims=[i.resize((round(i.width*H/i.height),H)) for i in ims]
S=Image.new('RGB',(sum(i.width for i in ims)+10*len(ims),H),(120,40,40)); x=0
for i in ims: S.paste(i,(x,0),i); x+=i.width+10
S.save(f'{W}/cuts.png')
