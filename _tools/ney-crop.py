from PIL import Image, ImageOps
import os
d=os.path.join('D:'+os.sep,'sites','neymar','assets','photos')
boxes={'selecao':(230,500,830,1300),'psg':(0,0,1578,2104),'barca':(300,150,1400,1617),'crop':(0,0,1280,1707),'hilal':(0,0,369,492)}
for k,b in boxes.items():
    im=Image.open(os.path.join(d,k+'.jpg')).convert('RGB').crop(b).resize((600,800),Image.LANCZOS)
    im.save(os.path.join(d,'card-'+k+'.jpg'),quality=86)
for f in ['santos','n5','extra']:
    try: os.remove(os.path.join(d,f+'.jpg'))
    except: pass
