import os, subprocess
from PIL import Image
from rembg import remove, new_session

W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'coca'); os.makedirs(W, exist_ok=True)
O = os.path.join('D:' + os.sep, 'sites', 'cocacola', 'img'); os.makedirs(O, exist_ok=True)
IDS = {'geladeira': 'a7a4d5b2-14b7-4f9a-a71b-f4788fae4874', 'garrafa': '01ded307-69e9-4900-aa03-6fbc08291eb1',
       'boteco': '4d39a818-df31-4ada-9ef4-7172bccbf260', 'balcao': 'b0a815ae-36fa-4cff-876a-684a5e0a37fb',
       'balde': 'fc2df997-908f-495e-ae6b-60ec72a8f78f', 'garrafa-aberta': 'b0223ae0-b0cf-442f-bcae-58d8228bf574'}
for n, u in IDS.items():
    fp = os.path.join(W, n + '.png')
    if not os.path.exists(fp):
        subprocess.run(['curl', '-s', '-f', '-L', '-o', fp, 'https://www.figma.com/api/mcp/asset/' + u + '.png'], check=True)
sess = new_session('isnet-general-use')

def trim(im):
    bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); return im.crop(bb)

# fundos (sem recorte)
for n, mx in [('geladeira', 900), ('boteco', 1600), ('balcao', 1800)]:
    im = Image.open(os.path.join(W, n + '.png')).convert('RGB'); im.thumbnail((mx, mx)); im.save(os.path.join(O, n + '.webp'), quality=84, method=6); print(n, im.size)

# recortes
for n, mx in [('garrafa', 1100), ('garrafa-aberta', 1100), ('balde', 520)]:
    r = trim(remove(Image.open(os.path.join(W, n + '.png')).convert('RGB'), session=sess)); r.thumbnail((mx, mx))
    r.save(os.path.join(O, n + '.webp'), quality=90, method=6); print(n, r.size)
