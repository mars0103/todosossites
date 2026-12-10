import json, os, time, urllib.request, urllib.parse
UA = 'NeymarPenaltiesFanGame/1.0 (fan project; local dev) python-urllib'
OUT = os.path.join('D:' + os.sep, 'sites', 'neymar', 'assets', 'photos')
os.makedirs(OUT, exist_ok=True)
titles = [
 ('santos', 'File:Neymar - Santos vs Juventude - 04-08-2025.jpg'),
 ('selecao', 'File:Neymar 6 (35876598323).jpg'),
 ('psg', 'File:Neymar PSG.jpg'),
 ('barca', 'File:Neymar Barcelona presentation 1.jpg'),
 ('hilal', 'File:Neymar Jr. with Al Hilal, 3 October 2023 - 03 (cropped).jpg'),
 ('extra', 'File:Neymar 1 (36290563510).jpg'),
]
def get(url):
    for i in range(5):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            return urllib.request.urlopen(req, timeout=60).read()
        except Exception as e:
            print('retry', e); time.sleep(5 + 5 * i)
    raise SystemExit('fail ' + url)
credits = []
for key, t in titles:
    q = urllib.parse.urlencode({'action': 'query', 'titles': t, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 1200, 'format': 'json'})
    d = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))
    page = list(d['query']['pages'].values())[0]
    if 'imageinfo' not in page:
        print('MISSING', t); continue
    ii = page['imageinfo'][0]; md = ii.get('extmetadata', {})
    strip = lambda s: __import__('re').sub('<[^>]+>', '', s or '').strip()
    url = ii.get('thumburl') or ii['url']
    time.sleep(2.5)
    data = get(url)
    open(os.path.join(OUT, key + '.jpg'), 'wb').write(data)
    credits.append({'key': key, 'title': t[5:], 'author': strip(md.get('Artist', {}).get('value')), 'license': strip(md.get('LicenseShortName', {}).get('value')), 'licenseUrl': md.get('LicenseUrl', {}).get('value', ''), 'page': ii['descriptionurl'], 'size': [ii['width'], ii['height']]})
    print(key, len(data), ascii(credits[-1]['license']), ascii(credits[-1]['author'][:60]))
    time.sleep(3)
json.dump(credits, open(os.path.join(OUT, 'credits.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
