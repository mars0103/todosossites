import json,sys
from PIL import Image,ImageDraw
m=sys.argv[1]; regs=json.load(open('fiat-raw/regions-tracked.json'))[m]; out=sys.argv[2]; names=sys.argv[3].split(',')
R='D:/sites/fiat/assets/cars/'
frames=sorted({int(f) for n in names for f in regs[n]})
tiles=[]
cols={'hood':(255,0,100),'doorR':(0,180,0),'doorL':(0,180,0),'quartR':(255,140,0),'quartL':(255,140,0)}
for f in frames:
    im=Image.open(f'{R}{m}/anp/249/{f%30:02d}.webp').convert('RGBA'); bg=Image.new('RGBA',im.size,(205,205,198,255)); bg.alpha_composite(im)
    d=ImageDraw.Draw(bg)
    for n in names:
        q=regs[n].get(str(f))
        if q: d.polygon([tuple(p) for p in q],outline=cols.get(n,(255,0,255)),width=3)
    d.text((10,10),'f%d'%f,fill=(0,0,0)); tiles.append(bg.convert('RGB').resize((472,266)))
c=4; sh=Image.new('RGB',(472*c,266*((len(tiles)+c-1)//c)))
for i,t in enumerate(tiles): sh.paste(t,((i%c)*472,(i//c)*266))
sh.save(out,quality=85)
