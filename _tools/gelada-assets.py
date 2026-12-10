import os, subprocess, shutil
from PIL import Image
from rembg import remove, new_session
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'gelada'); os.makedirs(W, exist_ok=True)
O = os.path.join('D:' + os.sep, 'sites', 'gelada', 'img'); os.makedirs(O, exist_ok=True)
C = os.path.join('D:' + os.sep, 'sites', 'cocacola', 'img')
IDS = {'quente': '940890c2-cc0e-4ecf-89b1-4bd17d14ca95', 'gelado': 'c633cbf2-53fd-4fdd-8766-f16995e0586a', 'copo': '8f1468e4-a770-4ed9-89aa-1f4ee5e0d732'}
for n, u in IDS.items():
    fp = os.path.join(W, n + '.png')
    if not os.path.exists(fp):
        subprocess.run(['curl', '-s', '-f', '-L', '-o', fp, 'https://www.figma.com/api/mcp/asset/' + u + '.png'], check=True)
for n in ['quente', 'gelado']:
    im = Image.open(os.path.join(W, n + '.png')).convert('RGB'); im.thumbnail((1100, 1900)); im.save(os.path.join(O, n + '.webp'), quality=84, method=6); print(n, im.size)
r = remove(Image.open(os.path.join(W, 'copo.png')).convert('RGB'), session=new_session('isnet-general-use'))
bb = r.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); r = r.crop(bb); r.thumbnail((900, 1300))
r.save(os.path.join(O, 'copo.webp'), quality=90, method=6); print('copo', r.size)
for f in ['garrafa.webp', 'garrafa-aberta.webp', 'logo-coca.svg']:
    shutil.copy(os.path.join(C, f), os.path.join(O, f))
os.makedirs(os.path.join(O, '..', 'vendor'), exist_ok=True)
shutil.copy(os.path.join('D:' + os.sep, 'sites', 'cocacola', 'vendor', 'gsap.min.js'), os.path.join(O, '..', 'vendor', 'gsap.min.js'))
