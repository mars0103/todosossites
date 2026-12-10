import json, os, urllib.request
S = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
H = os.path.join(S, 'hi'); os.makedirs(H, exist_ok=True)
d = json.load(open(os.path.join(S, 'p.json'), encoding='utf-8'))
ps = d['products'] if isinstance(d, dict) else d
ids = '15469430767860 15469330923764 15469288882420 15469121962228 15469334528244 15469338329332 15435726749940 9406956306676 9244093350132 9246331371764 15469444432116 15469446463732'.split()
for p in ps:
    if str(p['id']) in ids:
        for k, im in enumerate(p['images'][:4]):
            fn = os.path.join(H, f"{p['id']}_{k}.jpg")
            if os.path.exists(fn): continue
            u = im['src'] + ('&' if '?' in im['src'] else '?') + 'width=1400'
            open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())
            print(fn)
