import os, subprocess, cv2, numpy as np
from PIL import Image
from rembg import remove, new_session

W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'dom', 'baked'); os.makedirs(W, exist_ok=True)
O = os.path.join('D:' + os.sep, 'sites', 'dominos', 'img'); I = os.path.join(O, 'ing')
IDS = {
 'massa-assada': '5d66cadb-cb18-4c46-926d-7b561c1082e0', 'mussarela-ralada': '0e81982d-51bb-4f97-bbed-40ca14cbfd2c',
 'mussarela-b': '33b27954-03ee-473c-a884-e509b25e331f', 'pepperoni-b': 'fd0c523e-af8d-4807-8f70-e2ca347cae39',
 'tomate-b': '388e6a60-2097-462a-8ea0-c73c08214140', 'cebola-b': '98ee8e83-5df9-4922-a531-4bb215eeed39',
 'pimentao-b': '6c877f32-3955-453f-91d0-191de7e96880', 'cogumelo-b': '02d82700-5227-4acb-af7b-1940df26397a',
 'bacon-b': '80fc008f-d8f5-4618-b3d5-bde778ddc88b', 'azeitona-b': '0a87b4f5-9bed-4cb9-aee0-0acde6ae9212',
 'manjericao-b': '0fe0abcc-ad34-4782-8e15-279a26a2997a'}
for n, u in IDS.items():
    fp = os.path.join(W, n + '.png')
    if not os.path.exists(fp):
        subprocess.run(['curl', '-s', '-f', '-L', '-o', fp, 'https://www.figma.com/api/mcp/asset/' + u + '.png'], check=True)
sess = new_session('isnet-general-use')

# massa assada
r = remove(Image.open(os.path.join(W, 'massa-assada.png')).convert('RGB'), session=sess)
bb = r.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); r = r.crop(bb); r.thumbnail((820, 820))
r.save(os.path.join(O, 'massa-assada.webp'), quality=88, method=6); print('massa-assada', r.size)

def pieces(src, dst):
    r = np.array(remove(Image.open(os.path.join(W, src + '.png')).convert('RGB'), session=sess))
    m = (r[:, :, 3] > 40).astype(np.uint8)
    num, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    comps = []
    for i in range(1, num):
        x, y, w, h, ar = st[i]
        if ar < 1500 or w > 600: continue
        comps.append((y // 120, x, i))   # ordem por linha, depois coluna
    comps.sort(); k = 0
    for _, _, i in comps[:9]:
        x, y, w, h, ar = st[i]; pad = 4; y0, x0 = max(0, y - pad), max(0, x - pad)
        crop = r[y0:y + h + pad, x0:x + w + pad].copy(); keep = (lab[y0:y + h + pad, x0:x + w + pad] == i); crop[~keep, 3] = 0
        p = Image.fromarray(crop, 'RGBA'); p.thumbnail((240, 240)); k += 1
        p.save(os.path.join(I, dst + '-' + str(k) + '.png'), optimize=True)
    print(dst, k)

for n in ['mussarela', 'pepperoni', 'tomate', 'cebola', 'pimentao', 'cogumelo', 'bacon', 'azeitona', 'manjericao']:
    pieces(n + '-b', n + '-b')
# muçarela crua agora e ralada: substitui os pedaços antigos
for k in range(1, 10):
    fp = os.path.join(I, 'mussarela-' + str(k) + '.png')
    if os.path.exists(fp): os.remove(fp)
pieces('mussarela-ralada', 'mussarela')

# fundo azul Domino's a partir da bancada de aco (textura mantida)
b = Image.open(os.path.join(O, 'bancada.webp')).convert('L'); a = np.array(b).astype(np.float32) / 255
a = np.clip((a - .25) * 1.25, 0, 1)
lo = np.array([0, 38, 70], np.float32); mid = np.array([0, 100, 145], np.float32); hi = np.array([150, 205, 235], np.float32)
img = np.where(a[..., None] < .5, lo + (mid - lo) * (a[..., None] / .5), mid + (hi - mid) * ((a[..., None] - .5) / .5))
Image.fromarray(img.astype(np.uint8)).save(os.path.join(O, 'bancada-azul.webp'), quality=84, method=6)
print('ok')
