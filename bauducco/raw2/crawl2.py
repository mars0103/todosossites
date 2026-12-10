import re,json,time,urllib.request
import sys
out=json.load(open('products.json',encoding='utf-8'))
cats='chocottone wafer busca?q=panettone busca?q=chocottone busca?q=wafer busca?q=biscoito busca?q=bolinho busca?q=cookies busca?q=bisnaguinha busca?q=torrada busca?q=pao busca?q=cesta busca?q=recheado busca?q=maxi busca?q=gotas busca?q=chocolate busca?q=pandoro busca?q=kit busca?q=roll busca?q=natal'.split()
UA={'User-Agent':'Mozilla/5.0'}
def get(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read().decode('utf-8','replace')
        except Exception as e: print('err',u,e); time.sleep(2)
for c in cats:
    pg=1
    while True:
        h=get(f'https://www.bauducco.com.br/{c}'+((('&' if '?' in c else '?')+f'page={pg}') if pg>1 else ''))
        time.sleep(1)
        m=re.search(r'<script type="application/ld\+json"[^>]*>(\{"@context":"https://schema.org","@type":"ProductListingPage".*?)</script>',h or '',re.S)
        if not m: print(c,pg,'no ld'); break
        d=json.loads(m.group(1)); ps=d['products']
        for p in ps:
            o=p.get('offers',{}); pr=o.get('lowPrice')
            imgs=[i['url'] for i in p.get('image',[])]
            out[p['sku']]={'sku':p['sku'],'name':p['name'],'desc':p.get('description',''),'price':pr,'imgs':imgs,'cat':p.get('category'),'url':p.get('url'),'gtin':p.get('gtin'),'listing':c,
               'props':[(x['name'],x['value']) for x in p.get('additionalProperty',[]) if x['name'] in('Embalagem','Peso','Sabor','Linha')]}
        pi=d.get('pageInfo',{}); print(c,pg,len(ps),pi.get('records'),pi.get('recordsPerPage'))
        tot=pi.get('records') or 0
        if pg*20>=tot or len(ps)==0: break
        pg+=1
        if pg>8: break
json.dump(out,open('products.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(out))
