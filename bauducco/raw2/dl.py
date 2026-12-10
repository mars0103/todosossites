import json,time,urllib.request,os,re
d=json.load(open('products.json',encoding='utf-8'))
for sku,v in d.items():
    fn=f'img/{sku}.jpg'
    if os.path.exists(fn) and os.path.getsize(fn)>5000: continue
    u=v['imgs'][0] if v['imgs'] else None
    if not u: print('noimg',sku); continue
    u=u.split('?')[0]
    try:
        data=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read()
        open(fn,'wb').write(data); print(sku,len(data),v['name'][:40])
    except Exception as e: print('ERR',sku,e)
    time.sleep(.35)
