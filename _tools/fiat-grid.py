import sys
from PIL import Image, ImageDraw
m,v,c=sys.argv[1:4]; frames=[int(x) for x in sys.argv[4].split(',')]; out=sys.argv[5]
box=[int(x) for x in sys.argv[6].split(',')] if len(sys.argv)>6 else [0,0,1182,665]
R='D:/sites/fiat/assets/cars/'
tiles=[]
for f in frames:
    im=Image.open(f'{R}{m}/{v}/{c}/{f:02d}.webp').convert('RGBA'); bg=Image.new('RGBA',im.size,(205,205,198,255)); bg.alpha_composite(im)
    d=ImageDraw.Draw(bg)
    for x in range(0,1182,50):
        d.line([(x,0),(x,665)],fill=(255,0,100) if x%100==0 else (255,150,190),width=1)
        if x%100==0: d.text((x+2,box[1]+2),str(x),fill=(200,0,60))
    for y in range(0,665,50):
        d.line([(0,y),(1182,y)],fill=(0,100,255) if y%100==0 else (140,190,255),width=1)
        if y%100==0: d.text((box[0]+2,y+2),str(y),fill=(0,60,200))
    d.text((box[0]+30,box[1]+14),'f%d'%f,fill=(0,0,0))
    tiles.append(bg.crop(box).convert('RGB'))
w,h=tiles[0].size
cols=1 if len(tiles)==1 else 2
sh=Image.new('RGB',(w*cols,h*((len(tiles)+cols-1)//cols)))
for i,t in enumerate(tiles): sh.paste(t,((i%cols)*w,(i//cols)*h))
sh.save(out,quality=88)
