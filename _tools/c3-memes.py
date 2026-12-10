import os, subprocess
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from rembg import remove, new_session
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'memes'); os.makedirs(W, exist_ok=True)
IM = os.path.join('C:' + os.sep, 'Users', 'Matheus', 'AppData', 'Local', 'Temp', 'claude', '95521e009f915926', '55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5', 'images')
IDS = {'thumbs': '16295915-ec03-4b21-82fc-619e4315da87', 'laugh': '584e9f29-9351-4aff-afd7-a51edefca48f', 'think': 'aa41483d-15cc-4abe-aa85-5f367b3ad448', 'scream': 'f54316ce-a34f-4450-812d-44edf8fc218b'}
for n, u in IDS.items():
    fp = os.path.join(W, n + '.png')
    if not os.path.exists(fp): subprocess.run(['curl', '-s', '-f', '-L', '-o', fp, 'https://www.figma.com/api/mcp/asset/' + u + '.png'], check=True)
sess = new_session('isnet-general-use')

def cut(im):
    r = remove(im.convert('RGB'), session=sess)
    bb = r.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); return r.crop(bb)
def sticker(im, size):
    im = im.copy(); im.thumbnail((size, size), Image.LANCZOS)
    pad = 14; canvas = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0)); canvas.paste(im, (pad, pad), im)
    a = canvas.getchannel('A'); big = a.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.2))
    out = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); white = Image.new('RGBA', canvas.size, (255, 255, 255, 255)); out.paste(white, (0, 0), big); out.alpha_composite(canvas); return out

memes = {
  'sunglasses': cut(Image.open(os.path.join(IM, '35.png'))),
  'bat': Image.open(os.path.join(IM, '34.png')).convert('RGBA'),
  'scream': cut(Image.open(os.path.join(W, 'scream.png'))), 'think': cut(Image.open(os.path.join(W, 'think.png'))),
  'laugh': cut(Image.open(os.path.join(W, 'laugh.png'))), 'thumbs': cut(Image.open(os.path.join(W, 'thumbs.png')))}
bb = memes['bat'].getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
if bb: memes['bat'] = memes['bat'].crop(bb)

tex = Image.open(os.path.join(W, '..', 'glb', 'tex0.png')).convert('RGBA')
pink = tex.getpixel((200, 1700)); print('pink', pink)
d = ImageDraw.Draw(tex)
# tapa os gatos (coordenadas na escala 1024 -> dobra)
for r in [(335, 15, 462, 155), (458, 22, 486, 172), (346, 162, 446, 298), (40, 332, 166, 462), (436, 636, 556, 764), (338, 740, 622, 928)]:
    d.rectangle([r[0] * 2, r[1] * 2, r[2] * 2, r[3] * 2], fill=pink)
place = [('sunglasses', 400, 85, 150), ('bat', 398, 232, 140), ('scream', 108, 396, 150), ('think', 497, 700, 135), ('laugh', 440, 832, 190), ('thumbs', 552, 838, 150)]
for name, cx, cy, size in place:
    s = sticker(memes[name], size * 2); tex.alpha_composite(s, (int(cx * 2 - s.width / 2), int(cy * 2 - s.height / 2)))
out = os.path.join('D:' + os.sep, 'sites', 'coca3d', 'models', 'body.png'); tex.convert('RGB').save(out, optimize=True); print(os.path.getsize(out))
tex.convert('RGB').resize((900, 900)).save(os.path.join(W, 'body-view.png'))
