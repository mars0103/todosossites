import glob,sys,os
from PIL import Image,ImageDraw
d=sys.argv[1]; fs=sorted(glob.glob(d+'/*.png')+glob.glob(d+'/*.webp'))
W=300;cols=6;rows=(len(fs)+cols-1)//cols
s=Image.new('RGB',(W*cols,W*rows),(74,31,96))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA');im.thumbnail((W-10,W-10));x,y=(i%cols)*W+5,(i//cols)*W+5
    s.paste(im,(x,y),im);ImageDraw.Draw(s).text((x,y),os.path.basename(f),fill=(255,255,0))
s.save(d+'/_sheet.jpg',quality=88)
