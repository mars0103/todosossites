import json, time, os, sys, urllib.request, urllib.parse
UA = 'IfoodConceptDemo/1.0 (marsdesigngrafico01@gmail.com)'
OUT = 'D:/sites/_tools/out/off'
os.makedirs(OUT + '/cand', exist_ok=True)
BRANDS = {
 'bebidas': ['skol','brahma','antarctica','guarana-antarctica','coca-cola','fanta','sprite','pepsi','del-valle','tang','crystal','schweppes','heineken','budweiser','itaipava','kuat','h2oh','sukita','dolly','mate-leao','prats','maguary'],
 'mercearia': ['camil','tio-joao','kicaldo','pilao','3-coracoes','melitta','piracanjuba','italac','ninho','liza','soya','cocamar','adria','renata','barilla','vitarella','quero','heinz','maggi','knorr','hellmann-s','dona-benta','uniao','sazon','nissin','predilecta','fugini','sadia','seara','yoki','broto-legal','santa-amalia','pet-foods'],
 'snacks': ['bauducco','lacta','nestle','garoto','oreo','trakinas','passatempo','cheetos','elma-chips','ruffles','doritos','bis','kit-kat','ovomaltine','nesquik','toddy','tostines','club-social','mabel','piraque','marilan','isabela','fofura','hershey-s','arcor','bombril','pringles','fandangos','torcida','talento'],
 'limpeza': ['ype','omo','brilhante','minuano','veja','ariel','comfort','downy','qboa','bombril','limpol','pinho-sol','lysol','sapolio','tixan-ype','surf','mon-bijou','assolan','scotch-brite','ala','snuggle','vanish','cif','sanol'],
 'higiene': ['dove','seda','rexona','colgate','oral-b','sorriso','protex','lux','nivea','pantene','elseve','johnson-s','huggies','pampers','neve','personal','always','intimus','gillette','aussie','tresemme','garnier','palmolive','monange','close-up','sensodyne','listerine','cremer','sempre-livre','giovanna-baby','granado','phebo','francis','barbie','cadiveu','head-shoulders','clear','eudora','natura'],
}
SERVERS = ['https://br.openfoodfacts.org', 'https://br.openbeautyfacts.org', 'https://world.openproductsfacts.org']
FIELDS = 'code,product_name,brands,quantity,image_front_url,image_front_small_url,categories_tags,countries_tags,images'
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    for i in range(3):
        try:
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception as e:
            time.sleep(2)
    return None
res = {}
for aisle, brands in BRANDS.items():
    for b in brands:
        for sv in SERVERS:
            url = f"{sv}/api/v2/search?brands_tags={urllib.parse.quote(b)}&page_size=40&fields={FIELDS}"
            d = get(url)
            time.sleep(0.6)
            if not d: continue
            for p in d.get('products', []):
                c = p.get('code', '')
                if not (c.startswith('789') or c.startswith('790')): continue
                if not p.get('image_front_url') or not p.get('product_name'): continue
                p['aisle'] = aisle; p['brandq'] = b; p['server'] = sv
                res[c] = p
        print(aisle, b, len(res), flush=True)
json.dump(res, open(OUT + '/cands.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('total', len(res))
