import json, os, urllib.request
from PIL import Image
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
O = os.path.join('D:' + os.sep, 'sites', '_src', 'somdr', 'public', 'p')
os.makedirs(O, exist_ok=True)
j = json.load(open(os.path.join(W, 'p.json'), encoding='utf-8'))
PICK = ['15469430767860', '15469330923764', '15469288882420', '15469121962228', '15469334528244', '15469338329332', '15435726749940', '9406956306676', '9244093350132', '9246331371764']
out = {}
byid = {str(p['id']): p for p in j['products']}
for pid in PICK:
    p = byid[pid]; files = []
    for k, im in enumerate(p['images'][:3]):
        fn = f'{pid}_{k}.webp'; dest = os.path.join(O, fn)
        if not os.path.exists(dest):
            raw = os.path.join(W, 'raw', f'{pid}_{k}.jpg')
            if not os.path.exists(raw) or os.path.getsize(raw) < 20000:
                open(raw, 'wb').write(urllib.request.urlopen(urllib.request.Request(im['src'].split('?')[0] + '?width=700', headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read())
            img = Image.open(raw).convert('RGB'); w, h = img.size
            # corta para 4:5 centralizado
            tw = int(h * 0.8)
            if tw < w: x0 = (w - tw) // 2; img = img.crop((x0, 0, x0 + tw, h))
            img.thumbnail((420, 525)); img.save(dest, quality=82, method=6)
        files.append('p/' + fn)
    out[pid] = {'title': p['title'], 'price': float(p['variants'][0]['price']), 'handle': p['handle'], 'files': files}
json.dump(out, open(os.path.join(W, 'picked.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: (v['title'], v['price'], len(v['files'])) for k, v in out.items()})
