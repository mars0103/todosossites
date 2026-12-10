import json,sys
from PIL import Image,ImageDraw
m,v,c=sys.argv[1:4]; res=json.load(open(sys.argv[4])); out=sys.argv[5]
R='D:/sites/fiat/assets/cars/'
ks=sorted(int(k) for k in res)
tiles=[]
for f in ks:
    im=Image.open(f'{R}{m}/{v}/{c}/{f%30:02d}.webp').convert('RGBA'); bg=Image.new('RGBA',im.size,(205,205,198,255)); bg.alpha_composite(im)
    d=ImageDraw.Draw(bg); q=res[str(f)]; d.polygon([tuple(p) for p in q],outline=(255,0,100)); d.line([tuple(q[0]),tuple(q[1])],fill=(0,200,0),width=2)
    d.text((10,10),'f%d'%f,fill=(0,0,0)); tiles.append(bg.convert('RGB').resize((591,332)))
cols=3; sh=Image.new('RGB',(591*cols,332*((len(tiles)+2)//3)))
for i,t in enumerate(tiles): sh.paste(t,((i%cols)*591,(i//cols)*332))
sh.save(out,quality=85)
