import json,os,sys,urllib.request,concurrent.futures as cf,re
UA={'User-Agent':'Mozilla/5.0'}
codes={'strada':('281','1',['ajp','akp','bkp','blp','blu','bmy','bny']),'pulse':('363','1',['ann','anp','ap0','asz']),'mobi':('341','0',['agw','atw'])}
R='D:/sites/fiat/assets/'
jobs=[]
for m,(mc,var,vers) in codes.items():
    d=json.load(open(f'fiat-raw/data-{m}.json',encoding='utf8'))
    for vi,v in enumerate(d['versions']):
        vc=vers[vi]
        for c in v['colors']:
            for i in range(30):
                jobs.append((f'https://{m}.fiat.com.br/content/dam/fiat/products/{mc}/{vc}/{var}/2027/page/360/{c["code"]}/{i:02d}.webp',f'{R}cars/{m}/{vc}/{c["code"]}/{i:02d}.webp'))
            jobs.append((f'https://{m}.fiat.com.br/content/dam/fiat/products/{mc}/{vc}/{var}/2027/page/color/{c["code"]}.webp',f'{R}cars/{m}/{vc}/{c["code"]}/swatch.webp'))
        for k in v.get('kitCards',[]):
            if k.get('img'): jobs.append((f'https://{m}.fiat.com.br'+k['img'],R+'kits/'+m+'/'+os.path.basename(k['img'])))
        pns=re.findall(r'PN (\w+)',v['accRaw'])
        for pn in pns: jobs.append((f'https://{m}.fiat.com.br/content/dam/fiat/mopar/accessories/{mc}/{pn}-01.jpg',f'{R}acc/{m}/{pn}.jpg'))
seen=set(); J=[]
for u,f in jobs:
    if f in seen: continue
    seen.add(f); J.append((u,f))
print(len(J),'files')
def go(j):
    u,f=j
    if os.path.exists(f) and os.path.getsize(f)>500: return 0
    os.makedirs(os.path.dirname(f),exist_ok=True)
    for t in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
            open(f,'wb').write(r); return 0
        except Exception as e: err=str(e)
    print('FAIL',u,err); return 1
with cf.ThreadPoolExecutor(16) as ex: fails=sum(ex.map(go,J))
print('fails',fails)
