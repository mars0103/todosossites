import cv2, numpy as np, json, sys, os
from PIL import Image
R = 'D:/sites/fiat/assets/cars/'
vers = {'strada': ['ajp','akp','bkp','blp','blu','bmy','bny'], 'pulse': ['ann','anp','ap0','asz'], 'mobi': ['agw','atw']}
out = {}
def detect(path):
    a = np.array(Image.open(path).convert('RGBA'))
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    blue = ((b > r + 40) & (b > g + 18) & (al > 200) & (b > 70)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(blue, 8)
    best = None
    for i in range(1, n):
        x, y, w, h, area = st[i]
        if area < 40 or w < 14: continue
        if w < 2.0 * h: continue   # faixa fina e larga
        if best is None or area > st[best][4]: best = i
    if best is None: return None
    ys, xs = np.nonzero(lab == best)
    pts = np.stack([xs, ys], 1).astype(np.float32)
    x0, y0, bw, bh = st[best][:4]
    # corpo branco da placa: pixels claros e pouco saturados ligados à faixa azul
    mx = max(r.shape[0], 1)
    mn = np.minimum(np.minimum(r, g), b); mxv = np.maximum(np.maximum(r, g), b)
    white = ((mn > 120) & (mxv - mn < 40) & (al > 200)).astype(np.uint8)
    win = np.zeros_like(white); X0 = max(0, x0 - 6); X1 = x0 + bw + 6; Y0 = max(0, y0 - 6); Y1 = int(y0 + bh + bw * 0.45)
    win[Y0:Y1, X0:X1] = 1
    comb = ((white & win) | blue).astype(np.uint8)
    comb = cv2.morphologyEx(comb, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(comb, 8)
    lid = lab2[ys[0], xs[0]]
    ys2, xs2 = np.nonzero(lab2 == lid)
    cp = np.stack([xs2, ys2], 1).astype(np.int32)
    hull = cv2.convexHull(cp)
    peri = cv2.arcLength(hull, True)
    poly = None
    for eps in np.linspace(0.01, 0.12, 24):
        ap = cv2.approxPolyDP(hull, eps * peri, True)
        if len(ap) == 4: poly = ap[:, 0, :].astype(np.float32); break
    if poly is None:
        poly = cv2.boxPoints(cv2.minAreaRect(hull))
    c = poly.mean(0)
    ang = np.arctan2(poly[:, 1] - c[1], poly[:, 0] - c[0])
    poly = poly[np.argsort(ang)]            # horário a partir de "esquerda"
    sm = poly.sum(1); k = int(np.argmin(sm)); poly = np.roll(poly, -k, axis=0)  # tl, tr, br, bl
    tl, tr, br, bl = poly
    wd = np.linalg.norm(tr - tl); ht = np.linalg.norm(bl - tl)
    if wd < ht:
        tl, tr, br, bl = tr, br, bl, tl
        wd, ht = ht, wd
    if wd < 18 or ht < 5 or wd / ht < 1.6 or wd / ht > 6.5: return None
    q = [tl, tr, br, bl]
    # +0.5 px de folga para cobrir a borda do texto antigo
    cc = np.mean(q, 0); q = [p + (p - cc) * 0.012 for p in q]
    qq = np.array(q, np.float32)
    mk = np.zeros(white.shape, np.uint8); cv2.fillConvexPoly(mk, qq.astype(np.int32), 1)
    sel = (mk > 0) & (white > 0)
    gray = (r + g + b) / 3.0
    lum = float(gray[sel].mean() / 255.0) if sel.sum() > 8 else 0.8
    return {'q': [[round(float(p[0]), 1), round(float(p[1]), 1)] for p in q], 'l': round(lum, 3)}

for m, vs in vers.items():
    out[m] = {}
    for v in vs:
        col = '806'
        p0 = f'{R}{m}/{v}/{col}/'
        res = []
        for i in range(30):
            try:
                res.append(detect(f'{p0}{i:02d}.webp'))
            except Exception as e:
                res.append(None)
        # interpola lacunas curtas (<=2 quadros)
        for i in range(30):
            if res[i] is None:
                for gap in (1, 2):
                    a_ = res[(i - 1) % 30]; 
                    j = (i + gap) % 30
                    if gap == 1 and a_ and res[(i + 1) % 30]:
                        b_ = res[(i + 1) % 30]; t = 0.5
                        res[i] = {'q': [[(a_['q'][k][0] + b_['q'][k][0]) / 2, (a_['q'][k][1] + b_['q'][k][1]) / 2] for k in range(4)], 'l': (a_['l'] + b_['l']) / 2, 'interp': 1}
                        break
        out[m][v] = res
        print(m, v, ''.join('x' if q else '.' for q in res))
        # nota: lacunas de 1 quadro interpoladas
json.dump(out, open('D:/sites/_tools/fiat-raw/plates.json', 'w'))
