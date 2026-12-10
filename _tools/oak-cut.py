import sys, os
from PIL import Image
import numpy as np
from rembg import remove, new_session
sess = new_session('isnet-general-use')
RAW='oak-raw'; OUT='oak-cut'; os.makedirs(OUT,exist_ok=True)
jobs = {
 'base_acai':('top_acai1',800),'banana':('banana',520),'morango':('morango',520),'granola':('granola',520),'kiwi':('kiwi',520),
 'manga':('manga',520),'blueberry':('blueberry',520),'pacoca':('pacoca',520),'coco':('coco',520),'spoon':('spoon',900),
 'h_bowl':('h_bowl',1000),'h_smoothie':('h_smoothie',900),'h_sorbet':('h_sorbet',900),'h_drink':('h_drink',900),'h_togo':('h_togo',900),'berries':('berries',600),
}
only = sys.argv[1:]
for k,(src,mx) in jobs.items():
    if only and k not in only: continue
    im = Image.open(f'{RAW}/{src}.png').convert('RGB')
    out = remove(im, session=sess)
    a = np.array(out)[:,:,3]
    ys,xs = np.where(a>20)
    box = (xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    out = out.crop(box)
    out.thumbnail((mx,mx), Image.LANCZOS)
    out.save(f'{OUT}/{k}.png')
    print(k, out.size)
