import os, subprocess, shutil
from PIL import Image
from rembg import remove, new_session
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'cs')
O = os.path.join('D:' + os.sep, 'sites', 'coca-site', 'img'); os.makedirs(O, exist_ok=True)
G = os.path.join('D:' + os.sep, 'sites', 'gelada', 'img')
IDS = {
 'lata-coca': '1ef66f78-7224-41cc-8646-7832bb6f3d88', 'lata-zero': 'd330ee15-00ef-41a3-b684-8f1706b1df3b',
 'lata-laranja': '69842080-2888-4571-9cf8-31b29d884699', 'lata-uva': '4e73cb5a-110a-461d-817d-c1e75b3dddc2',
 'lata-sprite': '6304c8ed-e8ca-4f1b-96d0-d0852893fc86', 'lata-kuat': '2f0e154e-c6e5-46e7-9159-b93ceaa9ce38',
 'copo-laranja': '9a1d9718-62be-4bbc-af4f-ec27dfb36784', 'copo-uva': '9a8d3a94-9b3d-484b-9b84-fb1613e5cd66',
 'copo-sprite': 'ebf3a3a7-ffdf-4844-b191-f0baf4083e16', 'copo-kuat': 'd9e0cdfb-a32a-4daf-81e9-0bb51558d413'}
for n, u in IDS.items():
    fp = os.path.join(W, n + '.png')
    if not os.path.exists(fp):
        subprocess.run(['curl', '-s', '-f', '-L', '-o', fp, 'https://www.figma.com/api/mcp/asset/' + u + '.png'], check=True)
sess = new_session('isnet-general-use')
for n in IDS:
    r = remove(Image.open(os.path.join(W, n + '.png')).convert('RGB'), session=sess)
    bb = r.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); r = r.crop(bb)
    r.thumbnail((560, 760) if n.startswith('lata') else (520, 800)); r.save(os.path.join(O, n + '.webp'), quality=90, method=6); print(n, r.size)
for f in ['copo.webp', 'garrafa.webp', 'garrafa-aberta.webp', 'gelado.webp', 'logo-coca.svg']:
    shutil.copy(os.path.join(G, f), os.path.join(O, f))
shutil.copy(os.path.join(O, 'copo.webp'), os.path.join(O, 'copo-coca.webp'))
shutil.copy(os.path.join(O, 'copo.webp'), os.path.join(O, 'copo-zero.webp'))
for f, d in [('Fanta_logo.svg', 'logo-fanta.svg'), ('Coca-Cola_Zero_logo.svg', 'logo-zero.svg')]:
    shutil.copy(os.path.join(W, f), os.path.join(O, d))
V = os.path.join(O, '..', 'vendor'); os.makedirs(V, exist_ok=True)
S = os.path.join('D:' + os.sep, 'sites', 'bk', 'vendor')
for f in ['gsap.min.js', 'ScrollTrigger.min.js']:
    shutil.copy(os.path.join(S, f), os.path.join(V, f))
