import json,sys,re
d=json.load(open('out/off/cands.json',encoding='utf-8'))
for pat in sys.argv[1:]:
    r=re.compile(pat,re.I)
    m=[(c,p) for c,p in d.items() if r.search((p.get('brands') or '')+' '+p['product_name']+' '+str(p.get('quantity','')))]
    print('##',pat,len(m))
    for c,p in m[:9]: print(' ',c,'|',(p.get('brands') or '')[:14],'|',p['product_name'][:46],'|',p.get('quantity',''))
