import json, re, os
from PIL import Image
R = 'D:/sites/fiat/'
codes = {
 'strada': dict(mc='281', var='1', vers=['ajp','akp','bkp','blp','blu','bmy','bny']),
 'pulse':  dict(mc='363', var='1', vers=['ann','anp','ap0','asz']),
 'mobi':   dict(mc='341', var='0', vers=['agw','atw']),
}
try:
    KD = json.load(open('D:/sites/_tools/fiat-raw/kitdetails.json', encoding='utf8'))
except Exception:
    KD = {}

def money(s):
    s = s.replace('\u00a0', ' ')
    m = re.search(r'([\d.]+),(\d\d)', s)
    return int(m.group(1).replace('.', '')) + int(m.group(2)) / 100

def title(s):
    small = {'com', 'de', 'da', 'do', 'para', 'por', 'no', 'o', 'e'}
    fix = {'Gg': 'GG', 'Jg': 'Jogo', 'Pvc': 'PVC', 'Led': 'LED', 'Suv': 'SUV'}
    ws = [w.lower() if w.lower() in small and i > 0 else w.capitalize() for i, w in enumerate(s.split())]
    return ' '.join(fix.get(w.strip(',()'), w) if w.strip(',()') in fix else w for w in ws)


def tint(path):
    im = Image.open(path).convert('RGB').crop((30, 80, 150, 125)).resize((12, 5))
    px = sorted(im.getdata(), key=lambda p: sum(p))
    mid = px[len(px) // 4: 3 * len(px) // 4]
    r = sum(p[0] for p in mid) // len(mid); g = sum(p[1] for p in mid) // len(mid); b = sum(p[2] for p in mid) // len(mid)
    return '#%02x%02x%02x' % (r, g, b)

def cat(name):
    n = name.upper()
    if re.search(r'ADESIVO|FRISO|CALHA|PARA-BARRO|SOLEIRA|ESTRIBO|PROTETOR DE (PARA-CHOQUE|PORTA)|SPOILER|MOLDURA', n): return 'Exterior'
    if re.search(r'ALTO-FALANTE|ANTENA|MULTIM|FAROL|NEBLINA|CARREGADOR|SUBWOOFER|PROJETOR|LANTERNA', n): return 'Elétrica e iluminação'
    if re.search(r'CA[CÇ]AMBA|CAPOTA|BARRA|SANTO|BIKE|TRANSBIKE|ENGATE|REBOQUE|CHICOTE|EXTENSOR|DIVISOR|REDE|PORTA-OBJETOS|BAGAGEIRO|BOLSA|CAIXA', n): return 'Transporte e praticidade'
    return 'Conforto e segurança'


out = {'asOf': '21/11/2026', 'models': []}
meta = {
 'strada': dict(name='Strada', tag='A picape que trabalha e passeia.', body='Picape'),
 'pulse':  dict(name='Pulse', tag='SUV com atitude e tecnologia.', body='SUV'),
 'mobi':   dict(name='Mobi', tag='Compacto esperto, feito para a cidade.', body='Hatch'),
}
for m, c in codes.items():
    d = json.load(open(f'D:/sites/_tools/fiat-raw/data-{m}.json', encoding='utf8'))
    mo = dict(id=m, name=meta[m]['name'], tag=meta[m]['tag'], body=meta[m]['body'], versions=[])
    for vi, v in enumerate(d['versions']):
        vc = c['vers'][vi]
        full = v['name']
        rest = re.sub(r'^' + m.upper() + r'\s+', '', full)
        rest = re.sub(r'\s+2027$', '', rest)
        trim = rest.split()[0]
        rest2 = rest[len(trim):].strip()
        cab = ''
        mm = re.search(r'CABINE (PLUS|DUPLA)', rest2)
        if mm:
            cab = 'Cabine ' + mm.group(1).capitalize(); rest2 = rest2.replace(mm.group(0), '').strip()
        rest2 = re.sub(r'\b4P\b', '', rest2).strip()
        engine = re.sub(r'\s+', ' ', rest2)
        engine = engine.replace('FLEX', 'Flex').replace('TURBO', 'Turbo').replace('HYBRID', 'Hybrid')
        series = [s for s in v['series'] if s and s not in ('Seu carro',)]
        wheel = next((s for s in series if re.match(r'^(Rodas?|Roda)\b', s, re.I)), '')
        seat = [s for s in series if re.search(r'banco|estofad|revestimento|couro|tecido', s, re.I)]
        colors = []
        for col in v['colors']:
            sw = f'{R}assets/cars/{m}/{vc}/{col["code"]}/swatch.webp'
            colors.append(dict(code=col['code'], name=title(col['name']), type='Sólida' if col['type'].upper().startswith('S') else 'Metálica',
                               price=money(col['price']), hex=tint(sw)))
        kits = []
        for ki, k in enumerate(v.get('kitCards', [])):
            t = k['t']
            nm = t[0]; pr = money(t[1]) if len(t) > 1 and 'R$' in t[1] else 0
            img = os.path.basename(k['img']) if k.get('img') else None
            det = None
            try:
                det = KD[m][vi][ki]['txt']
            except Exception:
                pass
            items=[]
            if det:
                if 'ITENS INCLUSOS' in det:
                    body=det.split('ITENS INCLUSOS',1)[1].split('Recursos Assistivos')[0]
                    raw=[x.strip() for x in body.split(chr(10)) if x.strip() and x.strip() not in ('"',)]
                    for r in raw:
                        for p1 in re.split(r';\s*|\s\+\s(?!Pneus)', r):
                            p1=p1.strip().rstrip('.;').strip()
                            if p1: items.append(p1[0].upper()+p1[1:])
                m3=re.search(r'R\$\s*([\d.]+,\d\d)', det)
                if m3 and not pr: pr=money('R$ '+m3.group(1))
            kits.append(dict(name=title(nm), price=pr, img=img, items=items))
        accs = []
        blocks = re.split(r'\n\s*PN (\w+)\s*\n', v['accRaw'])
        for bi in range(1, len(blocks), 2):
            pn = blocks[bi]; body = [x.strip() for x in blocks[bi + 1].split('\n') if x.strip()]
            if len(body) < 3: continue
            nm = body[0]; pr = money(body[1])
            desc = body[2] if not body[2].startswith('*') else ''
            if not os.path.exists(f'{R}assets/acc/{m}/{pn}.jpg'): continue
            accs.append(dict(pn=pn, name=title(nm).replace('Santoantonio', 'Santo Antônio').replace('Santantônio', 'Santo Antônio').replace('Santantonio', 'Santo Antônio').replace('Protetor de C?rter','Protetor de Cárter'), price=pr, desc=desc, cat=cat(nm)))
        mo['versions'].append(dict(
            id=vc, name=title(trim), full=title(full), cab=cab, engine=engine, price=money(v['price']),
            wheel=wheel, seat=seat, series=series, colors=colors, kits=kits, acc=accs,
            defaultColor=v['colors'][0]['code']))
    out['models'].append(mo)
js = 'window.FIAT_DATA = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
open(R + 'js/data.js', 'w', encoding='utf8').write(js)
print(len(js), 'bytes')
for mo in out['models']:
    for v in mo['versions']:
        print(mo['id'], v['id'], v['name'], '|', v['cab'], '|', v['engine'], v['price'], '| wheel:', v['wheel'], '| seat:', v['seat'][:1], '| colors', len(v['colors']), 'kits', len(v['kits']), 'acc', len(v['acc']))
