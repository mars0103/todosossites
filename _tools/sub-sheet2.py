from PIL import Image, ImageDraw
import glob,os
fs=sorted(glob.glob('D:/sites/subway/assets/layer/*.webp')+glob.glob('D:/sites/subway/assets/cut/*.webp'))
cell=300; cols=6; rows=(len(fs)+cols-1)//cols
sh=Image.new('RGB',(cols*cell,rows*(cell+14)),(90,140,100)); d=ImageDraw.Draw(sh)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA'); t=im.copy(); t.thumbnail((cell-6,cell-6)); x=(i%cols)*cell; y=(i//cols)*(cell+14)
    sh.paste(t,(x+3,y+3),t); d.text((x+3,y+cell),os.path.basename(f)+' '+str(im.size),fill=(255,255,0))
sh.save('D:/sites/_tools/out/sub/sheet2.png')
