import json, os, time, urllib.request, urllib.parse, re
UA = 'NeymarPenaltiesFanGame/1.0 (fan project; local dev) python-urllib'
OUT = os.path.join('D:' + os.sep, 'sites', 'neymar', 'assets', 'photos')
def get(url):
    for i in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()
        except Exception as e: print('retry', ascii(str(e))); time.sleep(5 + 5*i)
for key,t in [('s2011','File:Neymar Santos 2011.jpg'),('spen','File:Neymar vs Peñarol (cropped).jpg'),('sbw','File:Neymar - Santos b&w.jpg'),('sfor','File:Santos x Fortaleza - 02-11-2025 24 - Neymar.jpg')]:
    q = urllib.parse.urlencode({'action':'query','titles':t,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1200,'format':'json'})
    pg = list(json.loads(get('https://commons.wikimedia.org/w/api.php?'+q))['query']['pages'].values())[0]; ii = pg['imageinfo'][0]
    time.sleep(2.5); open(os.path.join(OUT,key+'.jpg'),'wb').write(get(ii.get('thumburl') or ii['url']))
    print(key, ascii(re.sub('<[^>]+>','',ii['extmetadata']['Artist']['value'])), ii['descriptionurl']); time.sleep(3)
