import json, os, re, urllib.request, urllib.parse
O = os.path.join('D:' + os.sep, 'sites', 'anacastela', 'img', 'ana')
W = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'ac')
j = json.load(open(os.path.join(W, 'commons.json'), encoding='utf-8'))
WANT = ['Verão Maior Paraná 2026.jpg', 'Verão Maior Paraná 2026 (cropped).jpg', 'Verão Maior Paraná 2026 (cropped) 2.jpg', 'Lady Night 2024 (20241029 194409).png', 'at Lady Night in 2024 1.jpg', 'at Lady Night in 2024 2.jpg', 'at Lady Night in 2024.jpg', 'Prêmio Multishow 2022.png', 'Ana Castela 2022.png', 'Ana Castela 2023.jpg', 'Ana Castela 2023 1.jpg', 'Matinhos 2026.png']
out = []
for p in j['query']['pages'].values():
    if 'imageinfo' not in p: continue
    t = p['title'].replace('File:', '')
    if not t.startswith('Ana Castela') or not any(w.replace('Ana Castela - ', '') in t or w in t for w in WANT) or 'Zé Felipe' in t or 'Gustavo' in t or 'logo' in t or 'signature' in t: continue
    ii = p['imageinfo'][0]; m = ii['extmetadata']
    url = ii.get('thumburl') if ii['width'] > 2000 else ii['url']
    if ii['width'] > 2000: url = ii['url'].replace('/commons/', '/commons/thumb/') + '/1800px-' + os.path.basename(ii['url']) if False else ii['thumburl']
    ext = os.path.splitext(t)[1].lower(); slug = re.sub(r'[^a-z0-9]+', '-', t.lower().rsplit('.', 1)[0]).strip('-'); fn = slug + ext
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (concept research)'}), timeout=60).read(); open(os.path.join(O, fn), 'wb').write(data)
    except Exception as e: print('ERRO', t, e); continue
    out.append({'arquivo': 'img/ana/' + fn, 'titulo': t, 'w': ii['width'], 'h': ii['height'], 'licenca': m.get('LicenseShortName', {}).get('value'), 'autor': re.sub('<[^>]+>', '', m.get('Artist', {}).get('value', '')).strip(), 'pagina': 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(p['title'].replace(' ', '_'))})
    print(fn, ii['width'], ii['height'], m.get('LicenseShortName', {}).get('value'), len(data) // 1024, 'KB')
json.dump(out, open(os.path.join('D:' + os.sep, 'sites', 'anacastela', 'img', 'ana', 'creditos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
