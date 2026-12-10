import sys, glob, os
from PIL import Image, ImageDraw
files=sys.argv[2:]; out=sys.argv[1]
W=420; cols=4; rows=(len(files)+cols-1)//cols
sheet=Image.new('RGB',(W*cols,(W*3//4+24)*rows),(40,40,40)); d=ImageDraw.Draw(sheet)
for i,f in enumerate(files):
    im=Image.open(f).convert('RGB'); im.thumbnail((W,W*3//4))
    x=(i%cols)*W; y=(i//cols)*(W*3//4+24)
    sheet.paste(im,(x,y)); d.text((x+4,y+W*3//4+4),os.path.basename(f)+f' {Image.open(f).size}',fill=(255,255,0))
sheet.save(out,quality=85)
