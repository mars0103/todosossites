from PIL import Image, ImageDraw
import glob,os,json
fs=sorted(glob.glob(r'D:\sites\_tools\cacau-raw\img\*.png'))
im0=Image.open(fs[0]);print(im0.size,im0.mode)
T=200;cols=10;rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*T,rows*(T+14)),(200,190,180));d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA');im.thumbnail((T,T));
    x=(i%cols)*T;y=(i//cols)*(T+14);S.paste(im,(x,y),im);d.text((x+2,y+T),os.path.basename(f)[:7],fill=(0,0,0))
S.save(r'D:\sites\_tools\out\cacau-sheet-raw.png')
