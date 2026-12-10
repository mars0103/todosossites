import json, sys, numpy as np, cv2
from scipy.optimize import least_squares
from PIL import Image
P = json.load(open('D:/sites/_tools/fiat-raw/plates.json'))
R = 'D:/sites/fiat/assets/cars/'
PW, PH = 0.38, 0.38 * 0.325
FRONT = list(range(23, 30)) + list(range(0, 6)); REAR = list(range(11, 20))
DIM = {'pulse': (4.17, 1.78, 1.58, 2.53, 0.33), 'mobi': (3.57, 1.66, 1.5, 2.305, 0.29), 'strada': (4.47, 1.73, 1.6, 2.74, 0.34)}
VER0 = {'pulse': 'anp', 'mobi': 'agw', 'strada': 'ajp'}

def rot(theta, pts):
    c, s = np.cos(theta), np.sin(theta)
    x, y, z = pts[:, 0], pts[:, 1], pts[:, 2]
    return np.stack([c * x + s * z, y, -s * x + c * z], 1)

def proj(pts, theta, cam):
    D, H, al, fpx, cx, cy = cam
    p = rot(theta, np.asarray(pts, float))
    vx = p[:, 0]; vy = p[:, 1] - H; vz = p[:, 2] + D
    depth = -vy * np.sin(al) + vz * np.cos(al)
    yu = vy * np.cos(al) + vz * np.sin(al)
    return np.stack([cx + fpx * vx / depth, cy - fpx * yu / depth], 1)

def silhouette(m, v, f):
    a = np.array(Image.open(f'{R}{m}/{v}/806/{f:02d}.webp'))[..., 3] > 40
    ys, xs = np.nonzero(a)
    return xs.min(), xs.max(), ys.min(), ys.max()

def box_pts(m):
    L, W, Hh, WB, hub = DIM[m]
    pts = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            for yy in (0.15, Hh):
                pts.append((sx * W / 2, yy, sz * L / 2))
    return np.array(pts)

def plate_pts(m, front):
    L = DIM[m][0]; hw, hh = PW / 2, PH / 2
    yf = 0.52; yr = 0.80 if m != 'strada' else 0.62
    zf = L / 2 - 0.03; zr = -L / 2 + 0.03
    if front: return np.array([(hw, yf + hh, zf), (-hw, yf + hh, zf), (-hw, yf - hh, zf), (hw, yf - hh, zf)])
    return np.array([(-hw, yr + hh, zr), (hw, yr + hh, zr), (hw, yr - hh, zr), (-hw, yr - hh, zr)])

def fit(m):
    v = VER0[m]; arr = P[m][v]
    sil = [silhouette(m, v, f) for f in range(30)]
    bp = box_pts(m)
    cam0 = [8.0, 1.2, 0.1, 2000, 591, 332]
    def unpack(x): return x[:6], x[6:]
    def res(x):
        cam, th = unpack(x)
        out = []
        for f in range(30):
            pp = proj(bp, th[f], cam)
            x0, x1, y0, y1 = sil[f]
            # a caixa é maior que a silhueta arredondada: pesa menos
            out += [(pp[:, 0].min() - x0) * 0.35, (pp[:, 0].max() - x1) * 0.35, (pp[:, 1].min() - y0) * 0.35, (pp[:, 1].max() - y1) * 0.35]
            e = arr[f]
            if e and not e.get('interp') and (f in FRONT or f in REAR):
                q = proj(plate_pts(m, f in FRONT), th[f], cam)
                out += list((q - np.array(e['q'])).ravel())
        # suavidade do yaw (passo ~12 graus)
        d = np.diff(np.concatenate([th, [th[0] + sgn * 2 * np.pi]]))
        out += list((d - sgn * 2 * np.pi / 30) * 40)
        return np.array(out)
    best = None
    for sgn_ in (1, -1):
        for th0 in np.linspace(0, 2 * np.pi, 12, endpoint=False):
            globals()['sgn'] = sgn_
            x0 = np.array(cam0 + [th0 + sgn_ * 2 * np.pi * f / 30 for f in range(30)])
            lo = [3, 0.3, -0.1, 800, 520, 250] + [-20] * 30; hi = [30, 3, 0.6, 6000, 660, 420] + [20] * 30
            r = least_squares(res, x0, bounds=(lo, hi), loss='soft_l1', f_scale=4, max_nfev=120)
            if best is None or r.cost < best[0]: best = (r.cost, sgn_, r.x)
    return best

if __name__ == '__main__':
    out = {}
    for m in ['pulse', 'mobi', 'strada']:
        c, sgn_, x = fit(m)
        print(m, sgn_, round(c, 1), [round(float(a), 2) for a in x[:6]])
        out[m] = {'cam': [float(a) for a in x[:6]], 'th': [float(a) for a in x[6:]]}
    json.dump(out, open('D:/sites/_tools/fiat-raw/camfit2.json', 'w'))
