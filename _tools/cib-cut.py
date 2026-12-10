from rembg import remove, new_session
from PIL import Image
s=new_session('isnet-general-use')
b=Image.open('cib-dl/banner-guardioes.webp').convert('RGB')
yp=Image.open('cib-dl/yaki-pelucia.webp').convert('RGB')
crops={'tigre_b':(b,(180,0,660,500)),'passaro_b':(b,(0,380,450,900)),'dragao_b':(b,(470,260,960,900)),
'passaro_y':(yp,(150,150,420,420)),'tigre_y':(yp,(380,140,640,420)),'dragao_y':(yp,(600,150,860,420))}
for k,(im,box) in crops.items():
    c=im.crop(box); o=remove(c,session=s); o.save(f'cib-cut/{k}.png')
    bg=Image.new('RGB',o.size,(225,50,42)); bg.paste(o,(0,0),o); bg.save(f'cib-cut/{k}_prev.jpg')
