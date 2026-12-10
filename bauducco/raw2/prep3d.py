import cv2, numpy as np, os, json
R = 'D:/sites/bauducco/raw2/'
O = 'D:/sites/bauducco/tex/'
os.makedirs(O, exist_ok=True)

def load(p):
    im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 4:
        a = im[..., 3:4] / 255.0
        im = (im[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
    return im

def mirror_tile(img, size=512):
    img = cv2.resize(img, (size // 2, size // 2), interpolation=cv2.INTER_AREA if img.shape[0] > size // 2 else cv2.INTER_CUBIC)
    top = np.hstack([img, img[:, ::-1]])
    return np.vstack([top, top[::-1]])

def synth(src, size=1024, patch=170, cover=2.4, seed=1, rot=True):
    rng = np.random.default_rng(seed)
    src = src.astype(np.float32)
    H, W = src.shape[:2]
    out = cv2.resize(src, (size, size), interpolation=cv2.INTER_CUBIC)
    yy, xx = np.mgrid[0:patch, 0:patch]
    r = np.sqrt(((yy - patch / 2) / (patch / 2)) ** 2 + ((xx - patch / 2) / (patch / 2)) ** 2)
    mask = np.clip((1 - r) / .3, 0, 1)[..., None]
    n = int(cover * (size / patch) ** 2)
    for _ in range(n):
        y = rng.integers(0, H - patch); x = rng.integers(0, W - patch)
        p = src[y:y + patch, x:x + patch]
        if rot:
            p = np.rot90(p, rng.integers(0, 4))
            if rng.random() < .5: p = p[:, ::-1]
        cy, cx = rng.integers(0, size), rng.integers(0, size)
        ys = (np.arange(patch) + cy) % size; xs = (np.arange(patch) + cx) % size
        ix = np.ix_(ys, xs)
        out[ix] = out[ix] * (1 - mask) + p * mask
    return np.clip(out, 0, 255).astype(np.uint8)

def inpaint_dark(img, thr=95, grow=9):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    m = (g < thr).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((grow, grow), np.uint8))
    return cv2.inpaint(img, m, 5, cv2.INPAINT_TELEA)

p2 = load(R + 'ref/p2.png')
a1155 = load(R + 'alt/1155_1.jpg')
a1147 = load(R + 'alt/1147_1.jpg')

def stamp_fill(img, mask, seed=0, grow=0):
    rng = np.random.default_rng(seed)
    out = img.astype(np.float32).copy()
    msk = cv2.dilate(mask, np.ones((grow, grow), np.uint8)) if grow else mask
    n, lab, st, _ = cv2.connectedComponentsWithStats(msk)
    H, W = msk.shape
    for i in range(1, n):
        x, y, w, h, area = st[i]
        if area < 30: continue
        pad = 8
        pw, ph = w + 2 * pad, h + 2 * pad
        if pw >= W - 4 or ph >= H - 4: continue
        for t in range(200):
            sx = rng.integers(0, W - pw); sy = rng.integers(0, H - ph)
            if msk[sy:sy + ph, sx:sx + pw].any(): continue
            break
        else:
            continue
        x0, y0 = max(0, x - pad), max(0, y - pad)
        pw, ph = min(pw, W - x0), min(ph, H - y0)
        patch = img[sy:sy + ph, sx:sx + pw].astype(np.float32)
        m = (lab[y0:y0 + ph, x0:x0 + pw] == i).astype(np.float32)
        m = cv2.dilate(m, np.ones((7, 7), np.uint8))
        m = cv2.GaussianBlur(m, (0, 0), 4)[..., None]
        out[y0:y0 + ph, x0:x0 + pw] = out[y0:y0 + ph, x0:x0 + pw] * (1 - m) + patch * m
    return np.clip(out, 0, 255).astype(np.uint8)

def flatten(img, sigma):
    f = img.astype(np.float32)
    bl = cv2.GaussianBlur(f, (0, 0), sigma)
    out = f / np.maximum(bl, 8) * bl.mean(axis=(0, 1), keepdims=True)
    return np.clip(out, 0, 255).astype(np.uint8)

# coroa da casca (foto real, topo): remove uvas-passas e luz embutida
crown = p2[165:775, 230:1060].copy()
crown = cv2.resize(crown, (830, 830), interpolation=cv2.INTER_CUBIC)
g = cv2.cvtColor(crown, cv2.COLOR_BGR2GRAY)
m = (g < 46).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
crown = stamp_fill(crown, m, 3, 25)
crown = flatten(crown, 140)
cv2.imwrite(O + 'crown.jpg', cv2.resize(crown, (1024, 1024), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 90])

# papel-forma (foto real, faixa frontal) espelhada para dar a volta
paper = p2[790:1040, 170:1080].copy()
paper = flatten(paper, 110)
strip = np.hstack([paper, paper[:, ::-1]])
cv2.imwrite(O + 'paper.jpg', cv2.resize(strip, (2048, 640), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 90])

# miolo limpo: detalhe de poros da foto real (janelas sem chocolate) + tom base
crumb = a1155[310:700, 340:800].copy().astype(np.float32)
g = cv2.cvtColor(crumb.astype(np.uint8), cv2.COLOR_BGR2GRAY)
mk = cv2.dilate((g < 185).astype(np.uint8), np.ones((13, 13), np.uint8))
valid = (1 - mk).astype(np.float32)
num = cv2.GaussianBlur(crumb * valid[..., None], (0, 0), 28); den = cv2.GaussianBlur(valid, (0, 0), 28)[..., None]
bl = num / np.maximum(den, 1e-3)
detail = np.clip(crumb / np.maximum(bl, 10), .8, 1.22)
tone = (crumb * valid[..., None]).sum(axis=(0, 1)) / valid.sum()
P = 44
rng = np.random.default_rng(11)
ok = cv2.erode(valid, np.ones((P, P), np.uint8))
pos = np.argwhere(ok[:crumb.shape[0] - P, :crumb.shape[1] - P] > 0)
print('positions', len(pos))
size = 1024
out = np.ones((size, size, 3), np.float32)
yy, xx = np.mgrid[0:P, 0:P]
r = np.sqrt(((yy - P / 2) / (P / 2)) ** 2 + ((xx - P / 2) / (P / 2)) ** 2)
mask = np.clip((1 - r) / .35, 0, 1)[..., None]
cnt = 0
for _ in range(3200):
    y, x = pos[rng.integers(0, len(pos))]
    p = detail[y:y + P, x:x + P]
    p = np.rot90(p, rng.integers(0, 4))
    cy, cx = rng.integers(0, size), rng.integers(0, size)
    ix = np.ix_((np.arange(P) + cy) % size, (np.arange(P) + cx) % size)
    out[ix] = out[ix] * (1 - mask) + p * mask
    cnt += 1
print('patches', cnt)
lowf = cv2.resize(rng.normal(1, .035, (8, 8)).astype(np.float32), (size, size), interpolation=cv2.INTER_CUBIC)[..., None]
res = np.clip(out * tone * lowf * 1.02, 0, 255).astype(np.uint8)
cv2.imwrite(O + 'crumb.jpg', res, [cv2.IMWRITE_JPEG_QUALITY, 90])

# sprites
def sprite(img, cx, cy, r=34, k=14, soft=1.0, dark=False):
    h, w = img.shape[:2]
    x0, y0 = max(0, cx - r), max(0, cy - r)
    c = img[y0:y0 + 2 * r, x0:x0 + 2 * r].copy()
    if c.shape[0] != 2 * r or c.shape[1] != 2 * r:
        return None
    lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32)
    border = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    med = np.median(border, axis=0)
    d = np.sqrt(((lab - med) ** 2).sum(axis=2))
    a = np.clip((d - k) / 16.0, 0, 1)
    yy, xx = np.mgrid[0:2 * r, 0:2 * r]
    rad = np.sqrt((yy - r) ** 2 + (xx - r) ** 2)
    a *= np.clip((r - 2 - rad) / 6.0, 0, 1)
    a = cv2.morphologyEx((a * 255).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    a = cv2.GaussianBlur(a, (0, 0), soft)
    out = np.dstack([c, a])
    return out

chips = [(375, 385), (520, 380), (775, 360), (655, 415), (808, 452), (462, 503), (357, 525), (578, 543), (715, 520), (805, 630), (445, 683), (620, 685)]
raisins = [(460, 402), (405, 325), (593, 347), (667, 236), (758, 512), (680, 648), (574, 602), (330, 664), (241, 500), (428, 725)]
orange = [(528, 352), (553, 262), (735, 454), (437, 543), (755, 667), (557, 503)]
green = [(452, 273), (672, 293), (718, 308), (625, 507), (722, 527), (420, 634), (578, 695)]
groups = [('chip', a1155, chips, 40, 30), ('raisin', a1147, raisins, 30, 40), ('orange', a1147, orange, 28, 30), ('green', a1147, green, 28, 26)]
S = 72
atlas = np.zeros((S * 4, S * 12, 4), np.uint8)
meta = {}
for gi, (name, src, pts, r, k) in enumerate(groups):
    n = 0
    for (cx, cy) in pts:
        sp = sprite(src, cx, cy, r, k)
        if sp is None: continue
        sp = cv2.resize(sp, (S, S), interpolation=cv2.INTER_AREA)
        atlas[gi * S:(gi + 1) * S, n * S:(n + 1) * S] = sp
        n += 1
    meta[name] = {'row': gi, 'n': n}
cv2.imwrite(O + 'sprites.png', atlas)
json.dump({'S': S, 'groups': meta}, open(O + 'sprites.json', 'w'))
print(meta)

# frentes de caixa (embalagem real)
fronts = {'1147': 'Panettone Frutas', '1155': 'Chocottone', '1033': 'Mousse', '1153': 'Trufa', '1034': 'Avelã', '1094': 'Pistache', '997': 'Gotas e Pedaços', '1024': 'Panettone 908'}
for sku in fronts:
    im = load(R + f'alt/{sku}_2.jpg')
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    ys, xs = np.where(g < 240)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    print(sku, x0, x1, y0, y1)
