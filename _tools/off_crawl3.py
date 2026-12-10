import json, time, urllib.request
UA='IfoodConceptDemo/1.0 (marsdesigngrafico01@gmail.com)'
OUT='D:/sites/_tools/out/off/cands.json'
res=json.load(open(OUT,encoding='utf-8'))
F='code,product_name,brands,quantity,image_front_url,categories_tags'
for sv in ['br.openbeautyfacts.org','br.openproductsfacts.org']:
    for pg in range(1,7):
        try: d=json.load(urllib.request.urlopen(urllib.request.Request(f'https://{sv}/api/v2/search?page_size=100&page={pg}&fields={F}',headers={'User-Agent':UA}),timeout=60))
        except Exception as e: print('err',sv,pg); continue
        for p in d.get('products',[]):
            c=p.get('code','')
            if not p.get('image_front_url') or not p.get('product_name'): continue
            p['aisle']='higiene' if 'beauty' in sv else 'limpeza'; p['brandq']=sv
            res.setdefault(c,p)
        time.sleep(0.5)
    print(sv,len(res))
json.dump(res,open(OUT,'w',encoding='utf-8'),ensure_ascii=False)
