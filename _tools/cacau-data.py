import json,re
R=r'D:\sites\_tools\cacau-raw'
c=json.load(open(R+r'\candies.json',encoding='utf-8'))
g=json.load(open(R+r'\giftsel.json',encoding='utf-8'))
def short(s,line):
    if line=='Bless Zero':
        s=s.replace('Bless Zero ','')
        m=re.match(r'Açúcar e Zero Lactose de Chocolate (.*)',s)
        if m: s='Zero Açúcar e Lactose, '+m.group(1)
        m=re.match(r'Adição de Açúcar (.*)',s)
        if m: s='Zero Adição de Açúcar, '+m.group(1)
    s=re.sub(r'(?i)^de chocolate ao leite e ','Ao Leite e ',s)
    s=re.sub(r'(?i)^de chocolate lacreme ','',s)
    s=re.sub(r'(?i)^de chocolate ','',s)
    s=re.sub(r'^laCreme ','',s,flags=re.I) if line=='laCreme' and not s.lower().startswith('lanut') else s
    s=re.sub(r'(?i)^ao leite cerveja amanteigada harry potter','Cerveja Amanteigada, Harry Potter',s)
    s=s.replace('Cerveja Amanteigada Harry Potter','Cerveja Amanteigada, Harry Potter') if 0 else s
    s=re.sub(r'^Bendito Cacao de Chocolate ','',s) if line=='Bendito Cacao' else s
    s=re.sub(r'^Dreams Sabor ','Dreams ',s)
    if line=='Bendito Cacao': s='Bendito '+s
    if s.startswith('De '): s=s[3:]
    s=s.strip()
    return s[0].upper()+s[1:]
out=[]
for x in c:
    n=x['name']; m=re.search(r'(\d+(?:,\d+)?g)$',n); w=m.group(1) if m else ''
    s=re.sub(r'^Trufa( Artesanal)?\s+','',n); s=re.sub(r'\s*\d+(?:,\d+)?g$','',s).strip()
    s=short(s,x['line'])
    out.append(dict(id=x['id'],pid=x['pid'],name=n,short=s,w=w,price=x['price'],line=x['line'],ar=x['ar'],col=x['col']))
lines={}
for o in out: lines.setdefault(o['line'],0); lines[o['line']]+=1
print(lines)
js='window.CS_CANDIES='+json.dumps(out,ensure_ascii=False,indent=0)+';\nwindow.CS_GIFTS='+json.dumps({k:v for k,v in g.items() if not k.startswith('box')},ensure_ascii=False)+';\n'
open(r'D:\sites\cacaushow\js\candies.js','w',encoding='utf-8').write(js)
for o in out: print(o['id'],'|',o['short'],'|',o['w'],o['price'],o['line'])
