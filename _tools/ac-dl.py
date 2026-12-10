import json, os, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'ac')
O = os.path.join('D:' + os.sep, 'sites', 'anacastela', 'img', 'p')
os.makedirs(O, exist_ok=True)
P = json.load(open(os.path.join(W, 'all.json'), encoding='utf-8'))
KEY = re.compile(r'Chap|Boneca|Pel', re.I)
jobs = []; out = []
for p in P:
    n = 5 if KEY.search(p['title']) else 2
    imgs = p['images'][:n]
    files = []
    for k, im in enumerate(imgs):
        src = im['src'].split('?')[0] + '?width=1000'
        fn = f"{p['id']}_{k}.jpg"; files.append('img/p/' + fn); jobs.append((src, os.path.join(O, fn)))
    price = float(p['variants'][0]['price']); cmp = p['variants'][0].get('compare_at_price')
    out.append({'id': p['id'], 'handle': p['handle'], 'titulo': p['title'], 'tipo': p['product_type'], 'preco': price, 'de': float(cmp) if cmp else None,
                'imgs': files, 'tags': p.get('tags', []), 'desc': re.sub(r'<[^>]+>', ' ', p.get('body_html') or '')[:400].strip(),
                'opcoes': [{'nome': o['name'], 'valores': o['values']} for o in p.get('options', [])]})
def dl(j):
    src, fn = j
    if os.path.exists(fn): return
    try: open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(src, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read())
    except Exception as e: print('ERRO', src, e)
with ThreadPoolExecutor(8) as ex: list(ex.map(dl, jobs))
json.dump(out, open(os.path.join(W, 'catalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), len(jobs), sum(os.path.getsize(os.path.join(O, f)) for f in os.listdir(O)) // 1024, 'KB')
