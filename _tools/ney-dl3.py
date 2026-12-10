import json, os, time, urllib.request, urllib.parse, re
UA = 'NeymarPenaltiesFanGame/1.0 (fan project; local dev) python-urllib'
OUT = os.path.join('D:' + os.sep, 'sites', 'neymar', 'assets', 'photos')
def get(url):
    for i in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()
        except Exception as e: print('retry', ascii(str(e))); time.sleep(5 + 5*i)
q = urllib.parse.urlencode({'action':'query','generator':'search','gsrsearch':'Neymar Santos','gsrnamespace':6,'gsrlimit':25,'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':1200,'format':'json'})
d = json.loads(get('https://commons.wikimedia.org/w/api.php?'+q))
for pg in d['query']['pages'].values():
    ii = pg['imageinfo'][0]; md = ii['extmetadata']
    print(ascii(pg['title']), ii['width'], ii['height'], md.get('LicenseShortName',{}).get('value'))
