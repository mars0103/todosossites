from PIL import Image, ImageDraw
import glob,os
os.chdir('D:/sites/subway/assets/site')
fs=[f for f in sorted(glob.glob('*.png')) if not f.startswith(('Banner','af_','sub_banner'))]
cell=190; cols=8; rows=(len(fs)+cols-1)//cols
sh=Image.new('RGB',(cols*cell,rows*(cell+14)),(120,120,120)); d=ImageDraw.Draw(sh)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA'); a=im.getchannel('A').getextrema()
    t=im.copy(); t.thumbnail((cell-6,cell-6)); x=(i%cols)*cell; y=(i//cols)*(cell+14)
    sh.paste(t,(x+3,y+3),t); d.text((x+3,y+cell),f"{i} {f[:22]} {im.size[0]}x{im.size[1]} a{a[0]}",fill=(255,255,0))
sh.save('D:/sites/_tools/out/sub/sheet.png')
for i,f in enumerate(fs): print(i,f)
