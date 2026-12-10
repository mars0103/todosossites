import json, os, time, urllib.request, urllib.parse, re
UA = 'NeymarPenaltiesFanGame/1.0 (fan project; local dev) python-urllib'
OUT = os.path.join('D:' + os.sep, 'sites', 'neymar', 'assets', 'photos')
def get(url):
    for i in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()
        except Exception as e:
            print('retry', ascii(str(e))); time.sleep(5 + 5 * i)
for key, t in [('crop','File:Neymar (cropped).jpg'),('n5','File:Neymar 5 (35876598453).jpg')]:
    q = urllib.parse.urlencode({'action':'query','titles':t,'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':1200,'format':'json'})
    page = list(json.loads(get('https://commons.wikimedia.org/w/api.php?'+q))['query']['pages'].values())[0]
    ii = page['imageinfo'][0]; md = ii['extmetadata']
    time.sleep(2.5)
    open(os.path.join(OUT,key+'.jpg'),'wb').write(get(ii.get('thumburl') or ii['url']))
    print(key, ascii(re.sub('<[^>]+>','',md['Artist']['value'])), md['LicenseShortName']['value'], ii['descriptionurl'])
    time.sleep(3)
