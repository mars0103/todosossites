import os,sys
from PIL import Image
from rembg import remove, new_session
R=os.path.join('D:'+os.sep,'sites','anacastela')
O=os.path.join('D:'+os.sep,'sites','_tools','out')
for mname in ['isnet-general-use','u2net_human_seg','birefnet-portrait']:
    try: s=new_session(mname)
    except Exception as e: print(mname,'fail',str(e)[:80]); continue
    for f in ['cropped','cropped-2']:
        im=Image.open(os.path.join(R,'img','ana',f'ana-castela-ver-o-maior-paran-2026-{f}.jpg')).convert('RGB'); im.thumbnail((700,900))
        r=remove(im,session=s); bg=Image.new('RGB',r.size,(255,46,147)); bg.paste(r,mask=r.getchannel('A')); bg.save(os.path.join(O,f'anacastela-try-{mname}-{f}.png')); print(mname,f,flush=True)
