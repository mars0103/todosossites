import glob, os
from PIL import Image, ImageDraw
fs=sorted(glob.glob(r'D:/sites/chinainbox/_src/festival/pratos/3. Fotos PDV/*.jpg'))
W=400; cols=5; rows=(len(fs)+cols-1)//cols
sheet=Image.new('RGB',(W*cols,330*rows),(30,30,30)); d=ImageDraw.Draw(sheet)
for i,f in enumerate(fs):
    im=Image.open(f); sz=im.size; im.draft('RGB',(W*2,W*2)); im=im.convert('RGB'); im.thumbnail((W,300))
    x=(i%cols)*W; y=(i//cols)*330; sheet.paste(im,(x,y)); d.text((x+4,y+306),f'{i} {os.path.basename(f)} {sz}',fill=(255,255,0))
sheet.save('cib-raw/sheet-pdv.jpg',quality=85)
