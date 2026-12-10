import json, time, urllib.request, urllib.parse
UA = 'IfoodConceptDemo/1.0 (marsdesigngrafico01@gmail.com)'
OUT = 'D:/sites/_tools/out/off/cands.json'
res = json.load(open(OUT, encoding='utf-8'))
Q = {
 'bebidas': ['Skol lata','Brahma lata','Antarctica Pilsen','Guaraná Antarctica','Guaraná Antarctica 2L','Heineken','Itaipava','Coca-Cola 2 litros','Coca-Cola lata','Coca-Cola Zero','Pepsi 2L','Fanta Laranja','Sprite','Kuat','Água mineral Crystal','Água mineral Bonafont','Água mineral Minalba','Suco Del Valle','Suco Tang','Mate Leão','Dolly guaraná','H2OH','Schweppes','Café Pilão','Sukita','Budweiser','Stella Artois','Amstel','Original cerveja','Eisenbahn','Corona','Gatorade','Red Bull','Monster','Suco Maguary','Leite Piracanjuba','Leite Italac','Leite Parmalat','Leite Ninho','Leite Camponesa','Água de coco'],
 'mercearia': ['Arroz Tio João','Arroz Camil','Arroz Prato Fino','Feijão Camil','Feijão Kicaldo','Feijão Tio João','Café Pilão','Café 3 Corações','Café Melitta','Café Pelé','Café Santa Clara','Macarrão Renata','Macarrão Adria','Macarrão Barilla','Macarrão Galo','Óleo de soja Liza','Óleo de soja Soya','Óleo Cocamar','Açúcar União','Açúcar Caravelas','Sal Cisne','Farinha de trigo Dona Benta','Molho de tomate Quero','Molho de tomate Heinz','Ketchup Heinz','Maionese Hellmanns','Sardinha Gomes da Costa','Atum Gomes da Costa','Milho verde Quero','Leite condensado Moça','Creme de leite Nestlé','Miojo Nissin Lámen','Farofa Yoki','Achocolatado Nescau','Aveia Quaker','Azeite Gallo','Margarina Qualy','Fubá','Extrato de tomate Elefante'],
 'snacks': ['Bauducco wafer','Bauducco Cream Cracker','Bauducco Gran Biscotti','Bauducco panettone','Trakinas','Oreo','Club Social','Passatempo','Lacta ao leite','Lacta Laka','Lacta Diamante Negro','Bis Lacta','Sonho de Valsa','Garoto Baton','Garoto Talento','Nestlé Kit Kat','Nestlé Classic','Nestlé Alpino','Nescau cereal','Chocolate Hershey','Doritos','Cheetos','Ruffles','Pringles','Elma Chips','Fandangos','Bombom Ferrero','Biscoito Maizena Piraquê','Biscoito Recheado Bono','Negresco','Tostines','Mabel','Biscoito Marilan','Amendoim Dori','Paçoca','Halls','Trident','Chiclete Bubbaloo','Pipoca Yoki','Batata Lays','Chocolate Bis Xtra','Toddy'],
 'limpeza': ['Detergente Ypê','Sabão em pó Omo','Sabão em pó Brilhante','Sabão líquido Omo','Amaciante Comfort','Amaciante Downy','Desinfetante Pinho Sol','Água sanitária Qboa','Veja multiuso','Sapólio','Limpador Ajax','Detergente Limpol','Esponja Scotch-Brite','Sabão em barra Ypê','Lava louças Minuano','Sabão Tixan Ypê','Cloro Super Candida','Lysol','Bombril','Ariel sabão'],
 'higiene': ['Papel higiênico Neve','Papel higiênico Personal','Papel higiênico Scott','Shampoo Seda','Shampoo Pantene','Shampoo Head Shoulders','Shampoo Elseve','Condicionador Dove','Sabonete Dove','Sabonete Lux','Sabonete Protex','Sabonete Palmolive','Creme dental Colgate','Creme dental Oral-B','Creme dental Sorriso','Desodorante Rexona','Desodorante Dove','Desodorante Nivea','Enxaguante Listerine','Absorvente Always','Fralda Pampers','Fralda Huggies','Hidratante Nivea','Escova dental Oral-B','Algodão','Cotonete','Barbeador Gillette','Shampoo Johnson baby','Shampoo Clear','Sabonete Nivea'],
}
FIELDS = 'code,product_name,brands,quantity,image_front_url,image_front_small_url,categories_tags,countries_tags'
def get(u):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=40))
        except Exception: time.sleep(2)
for aisle, qs in Q.items():
    for q in qs:
        u = 'https://search.openfoodfacts.org/search?' + urllib.parse.urlencode({'q': q + ' countries_tags:"en:brazil"', 'page_size': 15, 'fields': FIELDS})
        d = get(u); time.sleep(0.4)
        if not d: continue
        for p in d.get('hits', []):
            c = p.get('code', '')
            if not (c.startswith('789') or c.startswith('790')): continue
            if not p.get('image_front_url') or not p.get('product_name'): continue
            if isinstance(p.get('brands'), list): p['brands'] = ', '.join(p['brands'])
            p['aisle'] = aisle; p['brandq'] = q
            if c not in res: res[c] = p
    print(aisle, len(res), flush=True)
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
