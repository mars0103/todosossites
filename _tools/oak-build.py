import json, os, sys, itertools
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import importlib.util
spec = importlib.util.spec_from_file_location('op', r'D:\sites\_tools\oak-process.py'); op = importlib.util.module_from_spec(spec); spec.loader.exec_module(op)

SPEC = json.load(open(r'D:\sites\_tools\oak-spec.json', encoding='utf-8'))
fr = op.fr
MIRROR = ('sapphire', 'ruby', '24k', 'jade', 'rose gold', 'iridium', 'violet', 'torch', 'peach', 'deep water', 'shallow water', 'road', 'bronze', 'tungsten', 'daily', 'golf', 'snow')


def build(sp):
    st = sp['st']
    ups = [u for u, x in fr.items() if x['style'] == st and x.get('fr')]
    if not ups:
        print('sem dados', st); return None
    arrs, info = {}, {}
    for u in ups:
        try:
            arrs[u] = op.load(u)
        except Exception as e:
            print('falha', u, e); continue
        fr_, ln = op.parse_title(fr[u].get('og'))
        info[u] = dict(frame=fr_, lens=ln)
    ups = list(arrs)
    cleaned, keeps = {}, {}
    for u in ups:
        al, keep = op.clean_alpha(arrs[u][..., 3] / 255)
        cleaned[u] = al; keeps[u] = keep
    union = np.zeros_like(keeps[ups[0]])
    for u in ups:
        union |= keeps[u]
    ys, xs = np.where(union)
    pad = 10
    x0, x1, y0, y1 = max(0, xs.min() - pad), xs.max() + pad, max(0, ys.min() - pad), ys.max() + pad
    Hh = y1 - y0
    inner = ndi.binary_erosion(union, iterations=max(4, int(.03 * Hh)))
    ring = union & ~ndi.binary_erosion(union, iterations=max(6, int(.05 * Hh)))
    rc = {}
    for u in ups:
        sel = ring & (arrs[u][..., 3] > 240)
        rc[u] = arrs[u][..., :3][sel].mean(axis=0) if sel.sum() > 100 else np.array([0, 0, 0])
    pairs = sorted(itertools.combinations(ups, 2), key=lambda p: np.abs(rc[p[0]] - rc[p[1]]).sum())
    good = [p for p in pairs if np.abs(rc[p[0]] - rc[p[1]]).sum() < 34][:8]
    if len(good) < 2:
        good = pairs[:3]
    cand = np.zeros_like(union)
    for a_, b_ in good:
        d = np.abs(op.over_gray(arrs[a_]) - op.over_gray(arrs[b_])).max(axis=2)
        cand |= (d > 22) & inner
    print('  pares', len(good), 'dist', [int(np.abs(rc[p[0]] - rc[p[1]]).sum()) for p in good][:4])
    mask = op.finalize_mask(cand, union, er=max(3, int(.02 * Hh)))
    print('  lens area frac', round(mask.sum() / union.sum(), 3))
    W0, H0 = x1 - x0, y1 - y0
    sc = op.SPR_W / W0
    w, h = op.SPR_W, int(round(H0 * sc))
    outdir = os.path.join(op.OUT, sp['id']); os.makedirs(outdir, exist_ok=True)
    mimg = Image.fromarray((ndi.gaussian_filter(mask.astype(np.float32), 1.3) * 255).astype(np.uint8)[y0:y1, x0:x1], 'L').resize((w, h), Image.LANCZOS)
    mimg.save(os.path.join(outdir, 'mask.webp'), quality=95)
    ma = np.asarray(mimg) > 127
    lab, n = ndi.label(ma)
    cents = []
    if n >= 2:
        sizes = ndi.sum(ma, lab, range(1, n + 1)); idx = np.argsort(sizes)[::-1][:2]
        cents = sorted([ndi.center_of_mass(ma, lab, int(i) + 1) for i in idx], key=lambda c: c[1])
    yy, xx = np.where(ma)
    lb = [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())]
    if len(cents) == 2:
        ld = cents[1][1] - cents[0][1]; ay = (cents[0][0] + cents[1][0]) / 2; ax = (cents[0][1] + cents[1][1]) / 2
        single = False
    else:
        ld = (lb[2] - lb[0]) * .5; ay = (lb[1] + lb[3]) / 2; ax = (lb[0] + lb[2]) / 2; single = True
    ax = w / 2 if abs(ax - w / 2) < w * .03 else ax
    hy = (lb[1] + .2 * (lb[3] - lb[1])) / h
    cws = []
    for u in ups:
        rgba = arrs[u].copy(); rgba[..., 3] = cleaned[u] * 255
        im = Image.fromarray(rgba.clip(0, 255).astype(np.uint8), 'RGBA').crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS)
        lens = op.title_case(info[u]['lens'] or 'Original'); frame = op.title_case(info[u]['frame'] or 'Original')
        pol = 'polarized' in lens.lower()
        lens_clean = lens.replace(' Polarized', '')
        cid = op.slug(lens_clean + '-' + frame) + ('-p' if pol else '')
        base = cid; k = 2
        while any(c['id'] == cid for c in cws):
            cid = f'{base}-{k}'; k += 1
        fn = f'{cid}.webp'
        im.save(os.path.join(outdir, fn), 'WEBP', quality=93, method=5, alpha_quality=100)
        th = im.resize((480, int(480 * h / w)), Image.LANCZOS); th.save(os.path.join(outdir, f'{cid}-t.webp'), 'WEBP', quality=88, method=4)
        low = lens.lower()
        mir = any(k in low for k in MIRROR) or 'iridium' in low
        if low.startswith('prizm grey') or low.startswith('prizm black') or low.startswith('prizm slate') or low == 'grey':
            mir = False
        cws.append(dict(id=cid, upc=u, frame=frame, lens=lens_clean, pol=pol, mirror=bool(mir),
                        img=f'img/g/{sp["id"]}/{fn}', th=f'img/g/{sp["id"]}/{cid}-t.webp',
                        tech=('Prizm™' if 'prizm' in low else 'Lente Oakley') + (' · Polarizada' if pol else '')))

    def score(c):
        l = (c['lens'] + ' ' + c['frame']).lower()
        for i, k in enumerate(sp.get('pref', [])):
            if k in l:
                return i
        return 99
    cws.sort(key=lambda c: (score(c), not c['mirror']))
    cats = list(sp['cats'])
    if cws[0]['mirror'] and 'espelhados' not in cats:
        cats.insert(0, 'espelhados')
    model = dict(id=sp['id'], nome=sp['nome'], code=sp['code'], pdp=sp['pdp'], cats=cats, tipo=sp['tipo'], desc=sp['desc'],
                 tech=[], k=sp.get('k', 1.08), armW=sp.get('armW', .1), w=w, h=h, ax=round(ax / w, 4), ay=round(ay / h, 4), ld=round(ld, 1), hy=round(hy, 4),
                 lb=lb, mask=f'img/g/{sp["id"]}/mask.webp', single=single, cw=cws)
    print(sp['id'], f'{w}x{h}', 'lens comps', n, 'ld', round(ld), 'cw', len(cws), [c['lens'] + '/' + c['frame'] for c in cws][:4])
    return model


if __name__ == '__main__':
    only = sys.argv[1:]
    models = []
    for sp in SPEC:
        if only and sp['id'] not in only:
            continue
        m = build(sp)
        if m:
            models.append(m)
    if not only:
        TECH = [dict(n='Prizm™', d='Realça cores e contraste para cada ambiente'), dict(n='Plutonite®', d='Lente nítida, leve e resistente a impacto'), dict(n='UV400', d='Bloqueia 100% dos raios UVA, UVB e UVC')]
        for m in models:
            m['tech'] = TECH
        open(r'D:\sites\oakley\js\catalog.js', 'w', encoding='utf-8').write('// Gerado por _tools/oak-build.py\nexport const MODELS = ' + json.dumps(models, ensure_ascii=False, indent=1) + ';\n')
        print('catalog.js', len(models))
