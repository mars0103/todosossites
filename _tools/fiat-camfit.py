import json, sys, numpy as np
from scipy.optimize import least_squares
P = json.load(open('D:/sites/_tools/fiat-raw/plates.json'))
PW, PH = 0.38, 0.38 * 0.325
FRONT = list(range(23, 30)) + list(range(0, 6))
REAR = list(range(11, 20))

def project(pts, theta, prm):
    th0, dl, D, H, al, fpx, cx, cy, tx, yf, zf, yr, zr = prm
    pts = np.asarray(pts, float)
    x = pts[:, 0] - tx; y = pts[:, 1]; z = pts[:, 2]
    c, s = np.cos(theta), np.sin(theta)
    Xw = c * x + s * z; Zw = -s * x + c * z
    vx = Xw; vy = y - H; vz = Zw + D
    depth = -vy * np.sin(al) + vz * np.cos(al)
    yu = vy * np.cos(al) + vz * np.sin(al)
    return np.stack([cx + fpx * vx / depth, cy - fpx * yu / depth], 1), depth

def plate3d(front, prm):
    th0, dl, D, H, al, fpx, cx, cy, tx, yf, zf, yr, zr = prm
    hw = PW / 2; hh = PH / 2
    if front:
        return [(hw, yf + hh, zf), (-hw, yf + hh, zf), (-hw, yf - hh, zf), (hw, yf - hh, zf)]
    return [(-hw, yr + hh, zr), (hw, yr + hh, zr), (hw, yr - hh, zr), (-hw, yr - hh, zr)]

def residuals(prm, dets, sgn, m=None):
    th0, dl = prm[0], prm[1]
    res = []
    zc = prm[13]
    prm = prm[:13]
    for f, q in dets:
        front = f in FRONT
        th = th0 + sgn * dl * f
        pr, dep = project(plate3d(front, prm), th, prm)
        res.extend((pr - np.array(q)).ravel())
    res.extend(wheel_res(prm, m, sgn, zc))
    return np.array(res)

WHEEL = {  # wheelbase, hub height, half-track, side frame, front hub px, rear hub px
 'pulse': (2.53, 0.33, 0.76, 7, (924, 455), (198, 455)),
 'mobi': (2.305, 0.29, 0.72, 8, (977, 481), (222, 484)),
 'strada': (2.74, 0.34, 0.77, 9, (961, 471), (239, 468)),
}
def wheel_res(prm, m, sgn, zc):
    WB, hub, tr, fs, pf, pr_ = WHEEL[m]
    th = prm[0] + sgn * prm[1] * fs
    out = []
    best = None
    for side in (1, -1):
        pts = [(side * tr, hub, zc + WB / 2), (side * tr, hub, zc - WB / 2)]
        pp, dep = project(pts, th, prm)
        d = dep.mean()
        if best is None or d < best[0]: best = (d, pp)
    pp = best[1]
    out.extend((pp[0] - np.array(pf)) * 1.0); out.extend((pp[1] - np.array(pr_)) * 1.0)
    return out
def fit(m, v):
    arr = P[m][v]
    dets = [(f, e['q']) for f, e in enumerate(arr) if e and not e.get('interp') and (f in FRONT or f in REAR)]
    best = None
    for sgn in (1, -1):
        for th_init in np.linspace(0, 2 * np.pi, 6, endpoint=False):
            L = 2.0 if m == 'mobi' else (2.2 if m == 'strada' else 2.1)
            x0 = [th_init, np.radians(12), 8, 1.1, 0.12, 2200, 591, 332, 0.0, 0.5, L, 0.7, -L, 0.0]
            lo = [-10, np.radians(10), 3, 0.2, -0.2, 800, 500, 250, -0.4, 0.3, 1.2, 0.3, -3.2, -0.6]
            hi = [10, np.radians(14), 25, 3.0, 0.6, 6000, 680, 420, 0.4, 0.9, 3.2, 1.2, -1.2, 0.6]
            try:
                r = least_squares(residuals, x0, args=(dets, sgn, m), bounds=(lo, hi), loss='soft_l1', f_scale=3, max_nfev=400)
            except Exception as e:
                continue
            c = r.cost
            if best is None or c < best[0]: best = (c, sgn, r.x, len(dets))
    return best

if __name__ == '__main__':
    out = {}
    for m, v in [('pulse', 'anp'), ('mobi', 'agw'), ('strada', 'ajp'), ('strada', 'bkp'), ('strada', 'blp')]:
        b = fit(m, v)
        c, sgn, x, n = b
        rms = np.sqrt(2 * c / (n * 8 + 4))
        print(m, v, 'sgn', sgn, 'rms~', round(rms, 2), 'n', n)
        print('  ', [round(float(a), 3) for a in x])
        out[m + '/' + v] = {'sgn': sgn, 'prm': [float(a) for a in x]}
    json.dump(out, open('D:/sites/_tools/fiat-raw/camfit.json', 'w'))
