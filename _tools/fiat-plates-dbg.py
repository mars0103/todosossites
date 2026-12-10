import json,sys
from PIL import Image,ImageDraw
m,v=sys.argv[1],sys.argv[2]
P=json.load(open('fiat-raw/plates.json'))[m][v]
R='D:/sites/fiat/assets/cars/'
tiles=[]
for i,q in enumerate(P):
    if not q: continue
    im=Image.open(f'{R}{m}/{v}/806/{i:02d}.webp').convert('RGBA'); bg=Image.new('RGBA',im.size,(210,210,205,255)); bg.alpha_composite(im)
    d=ImageDraw.Draw(bg); d.polygon([tuple(p) for p in q],outline=(255,0,255))
    cx=sum(p[0] for p in q)/4; cy=sum(p[1] for p in q)/4
    t=bg.crop((int(cx-90),int(cy-45),int(cx+90),int(cy+45))).resize((360,180),Image.LANCZOS).convert('RGB')
    ImageDraw.Draw(t).text((4,4),str(i),fill=(255,255,0)); tiles.append(t)
cols=5; rows=(len(tiles)+cols-1)//cols
sh=Image.new('RGB',(360*cols,180*rows))
for k,t in enumerate(tiles): sh.paste(t,((k%cols)*360,(k//cols)*180))
sh.save(f'out/fiat-placa-dbg-{m}.jpg',quality=85)
