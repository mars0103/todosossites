import json
from PIL import Image
d = json.load(open('D:/sites/bauducco/raw2/products.json', encoding='utf-8'))
L = [
('panettone', 'Panettone', 'A receita de fermentação natural, em todos os tamanhos.', [
 ('1147', 'Panettone Frutas', 'Frutas', '400 g', 1.0, 'Massa macia com frutas, na caixa clássica de Natal.'),
 ('1024', 'Panettone Frutas', 'Frutas', '908 g', 1.18, 'O tamanho família, para a mesa cheia.'),
 ('1086', 'Mini Panettone Frutas', 'Frutas', '80 g', .52, 'Individual, para presentear ou beliscar.'),
 ('1148', 'Mini Panettone Flowpack', 'Frutas', '80 g', .5, 'O mini em embalagem flowpack.'),
 ('1144', 'Panettone na Lata', 'Frutas', '750 g', .92, 'Lata para guardar depois da ceia.'),
 ('1089', 'Panettone Zero', 'Zero', '400 g', 1.0, 'Versão sem adição de açúcares.'),
 ('1142', 'Visconti Panettone Frutas', 'Visconti', '400 g', .95, 'Linha Visconti, com frutas.'),
 ('1143', 'Tommy Panettone', 'Tommy', '400 g', .95, 'Linha Tommy, na caixa marrom.')]),
('chocottone', 'Chocottone', 'Massa com gotas e recheios de chocolate.', [
 ('1155', 'Chocottone', 'Gotas de chocolate', '400 g', 1.0, 'O clássico com gotas de chocolate.'),
 ('1156', 'Chocottone Gotas e Cobertura', 'Cobertura', '450 g', 1.0, 'Gotas de chocolate e cobertura.'),
 ('997', 'Chocottone Gotas e Pedaços', 'Pedaços', '450 g', 1.0, 'Gotas e pedaços de chocolate.'),
 ('1033', 'Chocottone Mousse', 'Mousse', '450 g', 1.0, 'Recheio sabor mousse, cobertura e gotas.'),
 ('1153', 'Chocottone Trufa', 'Trufa', '450 g', 1.0, 'Recheio e cobertura sabor trufa.'),
 ('1034', 'Chocottone Chocolate e Avelã', 'Avelã', '450 g', 1.0, 'Recheio de chocolate e avelã.'),
 ('1094', 'Chocottone Pistache', 'Pistache', '450 g', 1.0, 'Recheio sabor pistache.'),
 ('1093', 'Chocottone Maxi Paçoquita', 'Paçoquita', '450 g', 1.0, 'Edição com sabor de paçoquita.'),
 ('1152', "Mini Chocottone M&M's", "M&M's", '80 g', .52, "Mini com confeitos M&M's."),
 ('1092', 'Mini Chocottone', 'Gotas de chocolate', '80 g', .52, 'O clássico em tamanho mini.'),
 ('1028', 'Mini Chocottone Disney', 'Edição Disney', '80 g', .52, 'Edição de Natal com personagens.'),
 ('1091', 'Chocottone Zero', 'Zero', '400 g', 1.0, 'Versão sem adição de açúcares.'),
 ('1151', 'Visconti Panettone Gotas', 'Visconti', '400 g', .95, 'Linha Visconti, gotas sabor chocolate.'),
 ('1027', 'Tommy Panettone Gotas', 'Tommy', '400 g', .95, 'Linha Tommy, com gotas de chocolate.')]),
('presentes', 'Natal e presentes', 'Pandoro, latas e cestas para dar de presente.', [
 ('1025', 'Pandoro Tradicional', 'Pandoro', '400 g', 1.0, 'A massa em formato de estrela.'),
 ('1083', 'Pandoro Gotas de Chocolate', 'Pandoro', '500 g', 1.0, 'Pandoro com gotas de chocolate.'),
 ('1031', 'Mini Papai Noel', 'Lata', '80 g', .8, 'Lata colecionável do Papai Noel.'),
 ('1146', 'Papai Noel com Mini Panettone', 'Lata', '80 g', .8, 'Lata do Papai Noel com mini panettone.'),
 ('1095', 'Chocottone na Lata', 'Lata', '750 g', .92, 'Chocottone na lata de Natal.'),
 ('1076', 'Pão de Mel Ginger Star', 'Lata', '360 g', .85, 'Pão de mel especial em lata.'),
 ('1008', 'Choco Biscuit ao Leite', 'Lata', '162 g', .58, 'Biscoito com chocolate ao leite, em lata.'),
 ('1096', 'Cesta Bauducco 3 Itens', 'Cesta', '', 1.12, 'Panettone, chocottone e caixa de pão de mel.'),
 ('1037', 'Cesta Bauducco 15 Itens', 'Cesta', '', 1.22, 'A cesta de Natal com 15 itens.'),
 ('998', 'Cesta Bauducco 20 Itens', 'Cesta', '', 1.3, 'A cesta de Natal com 20 itens.')]),
('wafer', 'Wafer', 'Crocante, recheado e cheio de sabor.', [
 ('1098', 'Wafer Maxi Chocolate', 'Chocolate', '104 g', .7, 'Maxi, com mais recheio.'),
 ('1101', 'Wafer Maxi Pistache', 'Pistache', '104 g', .7, 'Maxi sabor pistache.'),
 ('1040', 'Wafer Maxi Choco & Cream', 'Choco & Cream', '104 g', .7, 'Maxi com chocolate e creme.'),
 ('999', 'Wafer Morango', 'Morango', '140 g', .3, 'Recheio sabor morango.'),
 ('1106', 'Wafer Chocolate com Avelã', 'Avelã', '140 g', .3, 'Chocolate com avelã.'),
 ('1041', 'Wafer Triplo Chocolate', 'Triplo chocolate', '140 g', .3, 'Três camadas de chocolate.'),
 ('1161', 'Wafer Limão', 'Limão', '70 g', .22, 'Recheio sabor limão.'),
 ('1102', 'Wafer Brigadeiro', 'Brigadeiro', '70 g', .22, 'Recheio sabor brigadeiro.'),
 ('1042', 'Wafer Morango', 'Morango', '70 g', .22, 'Pacote individual de morango.'),
 ('1158', 'Wafer Deli', 'Deli', '100 g', .22, 'Wafer com pedaços e cobertura.'),
 ('1105', 'Wafer Snack Avelã e Creme', 'Avelã e creme', '20 g', .42, 'Snack individual de avelã e creme.')]),
('biscoitos', 'Biscoitos e cookies', 'Do amanteigado ao cookie recheado.', [
 ('1051', 'Cookies Original', 'Original', '100 g', .2, 'Cookies com gotas de chocolate.'),
 ('1049', 'Cookies Chocolate', 'Chocolate', '60 g', .2, 'Cookies sabor chocolate.'),
 ('1115', 'Cookies Maxi Chocolate', 'Chocolate', '96 g', .2, 'Maxi, com mais chocolate.'),
 ('1050', 'Cookies Maxi Caramelo Salgado', 'Caramelo salgado', '96 g', .2, 'Maxi com caramelo salgado.'),
 ('1118', 'Cookies Maxi Chocolate Branco', 'Chocolate branco', '96 g', .2, 'Maxi com chocolate branco.'),
 ('974', 'Cookies Fini Dentaduras', 'Fini', '96 g', .2, 'Edição com Fini Dentaduras.'),
 ('1120', 'Choco Biscuit ao Leite', 'Ao leite', '80 g', .17, 'Biscoito com chocolate ao leite.'),
 ('978', 'Choco Biscuit Meio Amargo', 'Meio amargo', '80 g', .17, 'Biscoito com chocolate meio amargo.'),
 ('1114', 'Biscoito Champanhe', 'Champanhe', '150 g', .55, 'Para tiramisu e sobremesas.'),
 ('1116', 'Biscoito Maizena', 'Maizena', '170 g', .24, 'O clássico maizena.'),
 ('1011', 'Biscoito Leite com Gotas', 'Gotas', '335 g', .82, 'Amanteigado de leite com gotas.'),
 ('979', 'Biscoito Chocolate Amanteigado', 'Chocolate', '335 g', .82, 'Amanteigado de chocolate.'),
 ('1135', 'Biscoito Banana e Canela', 'Banana e canela', '354 g', .82, 'Amanteigado de banana e canela.'),
 ('1119', 'Biscoito Buon Grano', 'Leite e ovos', '320 g', .9, 'Biscoito de leite e ovos.')]),
('padaria', 'Bolinhos e padaria', 'Bolinhos, bolos, rolls e torradas.', [
 ('1021', 'Bolinho Baunilha com Chocolate', 'Baunilha', '40 g', .46, 'Recheio sabor chocolate.'),
 ('1020', 'Bolinho Chocolate', 'Chocolate', '40 g', .46, 'Bolinho sabor chocolate.'),
 ('1074', 'Bolinho Laranja', 'Laranja', '40 g', .46, 'Bolinho sabor laranja.'),
 ('1078', 'Bolinho Morango', 'Morango', '40 g', .46, 'Recheio de morango.'),
 ('1071', 'Bolo Laranja com Chocolate', 'Laranja', '200 g', .62, 'Bolo com pedaços de chocolate.'),
 ('1073', 'Bolo Duplo Chocolate', 'Duplo chocolate', '200 g', .62, 'Bolo com pedaços de chocolate.'),
 ('1138', 'Bolo Cenoura com Chocolate', 'Cenoura', '200 g', .62, 'Bolo de cenoura com chocolate.'),
 ('1057', 'Roll Morango', 'Morango', '34 g', .5, 'Bolinho enrolado de morango.'),
 ('1067', 'Roll Chocolate', 'Chocolate', '34 g', .5, 'Bolinho enrolado de chocolate.'),
 ('1015', 'Bolinho Duo Fini Marshmallow', 'Fini', '30 g', .5, 'Duo com marshmallow.'),
 ('1140', 'Bolinho Duo Chocolate', 'Chocolate', '27 g', .5, 'Duo de chocolate.'),
 ('1137', 'Bisnaguinha', 'Tradicional', '260 g', .7, 'Pãezinhos macios.'),
 ('1134', 'Torrada Integral', '45% integral', '284 g', .55, 'Muito crocante.'),
 ('986', 'Torrada Tradicional', 'Tradicional', '284 g', .55, 'Fermentação natural.'),
 ('988', 'Torrada Multigrãos', 'Multigrãos', '284 g', .55, 'Com grãos.'),
 ('1017', 'Pão de Forma Tradicional', 'Tradicional', '390 g', .85, 'Fermentação natural.')]),
]
out = []; lines = []
for lid, name, blurb, items in L:
    lines.append({'id': lid, 'name': name, 'blurb': blurb, 'ids': [i[0] for i in items]})
    for sku, n, tag, w, s, desc in items:
        im = Image.open(f'D:/sites/bauducco/raw2/cut/{sku}.png')
        im.thumbnail((760, 760)); im.save(f'D:/sites/bauducco/img/{sku}.webp', quality=86, method=6)
        out.append({'id': sku, 'line': lid, 'name': n, 'tag': tag, 'w': w, 'p': d[sku]['price'], 's': s, 'd': desc, 'ar': round(im.width / im.height, 3)})
js = 'window.BZDATA=' + json.dumps({'lines': lines, 'items': out}, ensure_ascii=False) + ';\n'
open('D:/sites/bauducco/data.js', 'w', encoding='utf-8').write(js)
print(len(out))
