import cv2, numpy as np, json, sys
from PIL import Image
R = 'D:/sites/fiat/assets/cars/'
N = 30
_cache = {}
def load(m, v, c, f):
    k = (m, v, c, f % N)
    if k in _cache: return _cache[k]
    im = np.array(Image.open(f'{R}{m}/{v}/{c}/{f % N:02d}.webp').convert('RGBA'))
    alpha = im[..., 3]
    rgb = im[..., :3].astype(np.float32) * (alpha[..., None] / 255.0) + 200 * (1 - alpha[..., None] / 255.0)
    g = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    g = cv2.createCLAHE(3.0, (8, 8)).apply(g)
    _cache[k] = (g, alpha)
    return _cache[k]

sift = cv2.SIFT_create(nfeatures=4000, contrastThreshold=0.01, edgeThreshold=12)

def step(m, v, c, f, nf, quad, expand=3.0):
    g0, a0 = load(m, v, c, f); g1, a1 = load(m, v, c, nf)
    q = np.array(quad, np.float32)
    ctr = q.mean(0)
    qe = (q - ctr) * expand + ctr
    mask0 = np.zeros(g0.shape, np.uint8); cv2.fillConvexPoly(mask0, qe.astype(np.int32), 255); mask0 &= (a0 > 200).astype(np.uint8) * 255
    # máscara destino: região maior (o carro gira ~12 graus)
    mask1 = (a1 > 200).astype(np.uint8) * 255
    k0, d0 = sift.detectAndCompute(g0, mask0)
    k1, d1 = sift.detectAndCompute(g1, mask1)
    if d0 is None or d1 is None or len(k0) < 8 or len(k1) < 8: return None, 0
    bf = cv2.BFMatcher(cv2.NORM_L2)
    ms = bf.knnMatch(d0, d1, k=2)
    good = [a for a, b in (x for x in ms if len(x) == 2) if a.distance < 0.78 * b.distance]
    if len(good) < 8: return None, len(good)
    p0 = np.float32([k0[g.queryIdx].pt for g in good]); p1 = np.float32([k1[g.trainIdx].pt for g in good])
    H, inl = cv2.findHomography(p0, p1, cv2.RANSAC, 3.0)
    if H is None: return None, 0
    n = int(inl.sum())
    nq = cv2.perspectiveTransform(q[None], H)[0]
    return nq, n

def valid(quad, m, v, c, f):
    q = np.array(quad, np.float32)
    g, a = load(m, v, c, f)
    mk = np.zeros(a.shape, np.uint8); cv2.fillConvexPoly(mk, q.astype(np.int32), 1)
    area = mk.sum()
    if area < 30: return False
    cov = (a[mk > 0] > 200).mean()
    return cov > 0.92

def propagate(m, v, c, kf, quad, maxsteps=7, min_inl=14):
    out = {kf: [list(map(float, p)) for p in quad]}
    for d in (1, -1):
        cur = quad; f = kf
        for s in range(maxsteps):
            nf = (f + d) % N
            nq, n = step(m, v, c, f, nf, cur)
            if nq is None or n < min_inl: break
            # distorção sensata: área e razão
            a0 = cv2.contourArea(np.array(cur, np.float32)); a1 = cv2.contourArea(nq.astype(np.float32))
            wq = np.linalg.norm(np.array(cur[1]) - np.array(cur[0])) + 1
            sh = np.linalg.norm(nq.mean(0) - np.array(cur, np.float32).mean(0))
            if a1 < 0.5 * a0 or a1 > 1.9 * a0 or sh > 0.45 * wq + 40 or not cv2.isContourConvex(nq.astype(np.float32)): break
            if not valid(nq, m, v, c, nf): break
            out[nf] = [[float(x), float(y)] for x, y in nq]
            cur = nq; f = nf
    return out

if __name__ == '__main__':
    m, v, c, kf = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
    quad = json.loads(sys.argv[5])
    res = propagate(m, v, c, kf, quad)
    print(sorted(res.keys()))
    json.dump(res, open('D:/sites/_tools/fiat-raw/track-test.json', 'w'))
