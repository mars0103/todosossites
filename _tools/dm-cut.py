import os, json
import numpy as np
from PIL import Image
from rembg import remove, new_session
from scipy import ndimage as ndi

R = os.path.join('D:' + os.sep, 'sites', 'dona-maria', 'assets', 'raw')
O = os.path.join('D:' + os.sep, 'sites', 'dona-maria', 'assets')
os.makedirs(os.path.join(O, 'food'), exist_ok=True)
sess = new_session('isnet-general-use')

def trim(r):
    bb = r.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return r.crop(bb)

sheets = {
 's1': {'arroz-branco': (180, 390), 'arroz-integral': (1050, 390), 'arroz-grega': (630, 145), 'baiao': (470, 385), 'feijao-carioca': (775, 385), 'feijao-preto': (470, 650)},
 's2': {'tropeiro': (190, 270), 'feijoada': (485, 265), 'bife': (780, 265), 'frango': (1080, 265), 'linguica': (480, 550), 'carne-panela': (780, 545)},
 's3': {'strogonoff': (220, 215), 'couve': (625, 210), 'salada': (1030, 205), 'brocolis': (225, 620), 'quiabo': (625, 610), 'farofa': (1035, 615)},
 's4': {'batata': (230, 235), 'ovo': (640, 215), 'banana': (1035, 225), 'macarrao': (220, 615), 'pure': (650, 560), 'vinagrete': (1040, 615)},
}
meta = {}
for s, items in sheets.items():
    im = Image.open(os.path.join(R, s + '.png')).convert('RGB')
    r = remove(im, session=sess)
    a = np.array(r.getchannel('A')) > 40
    d = ndi.binary_dilation(a, iterations=14)
    lab, n = ndi.label(d)
    print(s, 'components', n)
    for name, (x, y) in items.items():
        l = lab[y, x]
        if l == 0:
            # nearest labelled pixel
            ys, xs = np.nonzero(lab)
            k = np.argmin((xs - x) ** 2 + (ys - y) ** 2); l = lab[ys[k], xs[k]]
        mask = (lab == l) & ndi.binary_dilation(a, iterations=3)
        rr = np.array(r)
        rr[..., 3] = np.where(mask, rr[..., 3], 0)
        o = trim(Image.fromarray(rr))
        o.thumbnail((460, 460), Image.LANCZOS)
        o.save(os.path.join(O, 'food', name + '.webp'), quality=86, method=6)
        meta[name] = o.size
        print(name, o.size)

# tray
im = Image.open(os.path.join(R, 'tray.png')).convert('RGB')
r = trim(remove(im, session=sess)); r.thumbnail((1000, 1000), Image.LANCZOS)
r.save(os.path.join(O, 'tray.webp'), quality=88, method=6); print('tray', r.size)
# table: circle mask
im = Image.open(os.path.join(R, 'table.png')).convert('RGB')
r = remove(im, session=sess); r = trim(r); print('table cut', r.size)
r.thumbnail((1000, 1000), Image.LANCZOS); r.save(os.path.join(O, 'table.webp'), quality=82, method=6)
# bowl
im = Image.open(os.path.join(R, 'bowl.png')).convert('RGB')
r = trim(remove(im, session=sess)); r.thumbnail((420, 420), Image.LANCZOS)
r.save(os.path.join(O, 'bowl.webp'), quality=88, method=6); print('bowl', r.size)
# hand
im = Image.open(os.path.join(R, 'hand.png')).convert('RGB')
r = trim(remove(im, session=sess)); r.thumbnail((700, 1100), Image.LANCZOS)
r.save(os.path.join(O, 'hand.webp'), quality=88, method=6); print('hand', r.size)
json.dump(meta, open(os.path.join(O, 'food', 'meta.json'), 'w'))
