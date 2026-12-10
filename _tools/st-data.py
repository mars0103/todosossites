import json,re,urllib.request,os,statistics
from PIL import Image
al=json.load(open('st-raw/all.json',encoding='utf8'))
COL=['cream-moon','rose-quartz','cherry-blossom','dew-drop','sea-foam','pistachio','hydrangea','purple-dust','peach-rose','tropical-teal','coastal-teal','golden-rod','orange-sherbet','almond-rose','vivid-violet','dark-navy','cream-gloss','heat-wave-black','cream','ash','black','frost','pomelo','camel','bloom','fuchsia','polar','azure','chili','cobalt','toast','charcoal','lilac','sage','mint','iris','plum','jade','pool','peony','citron','nectarine','bright-lime','stainless-steel','shale']
SIZ=[('0-59','591'),('591','591'),('0-88','887'),('0-89','887'),('887','887'),('1-18','1180'),('0-47','473'),('473','473'),('0-35','354'),('354','354'),('710','710'),('1-1l','1100'),('1-1','1100')]
def line_of(h):
    if h.startswith('iceflow') or 'iceflow' in h: return 'iceflow'
    if 'protour' in h: return 'protour'
    if re.match(r'(copo-quencher|quencher|stan-adv)',h): return 'quencher'
    if re.match(r'copo-termico-stanley-rose|the-everyday',h): return 'copo'
    return None
rows={}
for p in al:
    h=p['handle'];v=p['variants'][0]
    ln=line_of(h)
    if not ln or 'farm' in h or 'barbie' in h or 'kit' in h.split('-')[:1]:continue
    sz=next((s for k,s in SIZ if re.search(r'(^|-)'+k+r'(l|ml)?(-|$)',h)),None)
    col=next((c for c in COL if c in h),None)
    if not sz or not col: continue
    if col=='heat-wave-black': col='black'
    fade='fade' in h
    key=(ln,sz,col,fade)
    price=float(v['price']); 
    rec=dict(line=ln,size=sz,color=col,fade=fade,price=price,handle=h,avail=bool(v['available']),img=p['images'][0]['src'].split('?')[0])
    if key not in rows or (rec['avail'] and not rows[key]['avail']): rows[key]=rec
print(len(rows))
# sample hex
os.makedirs('st-raw/img2',exist_ok=True)
def hexof(rec):
    f='st-raw/img2/'+rec['handle']+'.png'
    if not os.path.exists(f): urllib.request.urlretrieve(rec['img']+'?width=500',f)
    im=Image.open(f).convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);im=bg.convert('RGB')
    px=im.load();W,H=im.size
    xs=[x for x in range(W) for y in range(0,H,8) if sum(px[x,y])<720]
    ys=[y for y in range(H) for x in range(0,W,8) if sum(px[x,y])<720]
    x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    bw,bh=x1-x0,y1-y0
    pts=[px[x,y] for x in range(int(x0+bw*.12),int(x0+bw*.45),3) for y in range(int(y0+bh*.66),int(y0+bh*.86),3)]
    return '#%02x%02x%02x'%tuple(int(sorted(c[i] for c in pts)[int(len(pts)*.7)]) for i in range(3)), '#%02x%02x%02x'%tuple(int(statistics.median(c[i] for c in [px[x,y] for x in range(int(x0+bw*.12),int(x0+bw*.45),3) for y in range(int(y0+bh*.35),int(y0+bh*.50),3)]) ) for i in range(3))
hexes={}
for k,r in rows.items():
    if (r['color'],r['fade']) in hexes: continue
    try: hexes[(r['color'],r['fade'])]=hexof(r)
    except Exception as e: print('err',k,e)
cat={}
for k,r in rows.items():
    cat.setdefault(r['line'],{}).setdefault(r['size'],{})[r['color']+('~fade' if r['fade'] else '')]=dict(p=r['price'],h=r['handle'],a=r['avail'])
cols={}
for (c,f),(lo,up) in hexes.items():
    cols[c+('~fade' if f else '')]=dict(lo=lo,up=up)
json.dump(dict(cat=cat,cols=cols),open('st-raw/data.json','w'),indent=1)
for ln in cat:
    for s in cat[ln]: print(ln,s,len(cat[ln][s]),sorted(cat[ln][s])[:30])
print({k:v for k,v in cols.items()})
