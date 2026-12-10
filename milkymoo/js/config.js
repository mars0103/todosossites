// Configuração do conceito Milky Moo (sem vínculo oficial).
export const CONFIG = {
  // WhatsApp: DDI + DDD + número (ex.: "5562999999999"). Vazio abre o WhatsApp para a pessoa escolher o contato.
  whatsappNumber: '',
  // Texto no lugar de preço. Troque para um valor ou deixe "a consultar".
  precoTexto: 'a consultar na loja',
  // Link do site oficial (usado em "Encontrar loja")
  siteOficial: 'https://www.milkymoo.com.br/',
  lojasUrl: 'https://www.milkymoo.com.br/'
};

export const CATS = [
  { id: 'queridinhos', nome: 'Queridinhos' },
  { id: 'frutudos', nome: 'Frutudos' },
  { id: 'cafezin', nome: 'De Cafezin' },
  { id: 'chocolatudos', nome: 'Chocolatudos' },
  { id: 'kids', nome: 'Kids' },
  { id: 'alcoolicos', nome: 'Alcoólicos' },
  { id: 'premium', nome: 'Premium' }
];

// Tamanhos: medidas reais variam por loja, por isso sem ml inventado.
export const SIZES = [
  { id: 'P', nome: 'Pequeno', mult: 0.86 },
  { id: 'M', nome: 'Médio', mult: 1 },
  { id: 'G', nome: 'Grande', mult: 1.12 }
];

// Caldas (bisnagas). visc: 1 grossa e lenta, 2 fina e rápida
export const CALDAS = [
  { id: 'chocolate', nome: 'Chocolate', cor: '#3B1B0E', visc: 1 },
  { id: 'caramelo', nome: 'Caramelo', cor: '#C4761B', visc: 1.4 },
  { id: 'doceleite', nome: 'Doce de leite', cor: '#A8652A', visc: 1 },
  { id: 'morango', nome: 'Morango', cor: '#D0213F', visc: 1.7 },
  { id: 'amora', nome: 'Frutas roxas', cor: '#5B1F55', visc: 1.6 },
  { id: 'maracuja', nome: 'Maracujá', cor: '#EDAE16', visc: 1.8 },
  { id: 'menta', nome: 'Menta', cor: '#5FBF52', visc: 1.8 },
  { id: 'condensado', nome: 'Leite condensado', cor: '#FFF3D4', visc: 1.1 }
];

// Coberturas. kind interpretado em scene.js
export const TOPPINGS = [
  { id: 'chantilly', nome: 'Chantilly', desc: 'Em bico de confeiteiro', max: 3 },
  { id: 'granulado', nome: 'Granulado de chocolate', desc: 'Crocante, amargo e doce', max: 3 },
  { id: 'coco', nome: 'Coco ralado', desc: 'Lascas brancas', max: 3 },
  { id: 'farelo', nome: 'Farelo de biscoito de chocolate', desc: 'Cookies and cream', max: 3 },
  { id: 'amanteigado', nome: 'Biscoito amanteigado', desc: 'Pedaços dourados', max: 3 },
  { id: 'pacoca', nome: 'Paçoca', desc: 'Farofa de amendoim', max: 3 },
  { id: 'cornflakes', nome: 'Flocos de milho', desc: 'Caramelizados e crocantes', max: 3 },
  { id: 'castanha', nome: 'Castanha caramelizada', desc: 'Pedaços dourados', max: 3 },
  { id: 'suspiro', nome: 'Suspiros', desc: 'Merengue branquinho', max: 3 },
  { id: 'bolinhas', nome: 'Bolinhas crocantes', desc: 'Chocolate ao leite e branco', max: 3 },
  { id: 'wafer', nome: 'Wafer enrolado', desc: 'Canudinho de chocolate', max: 3 },
  { id: 'cacaupo', nome: 'Cacau em pó', desc: 'Peneirado por cima', max: 3 },
  { id: 'leitepo', nome: 'Leite em pó', desc: 'Nevadinho', max: 3 },
  { id: 'cereja', nome: 'Cereja', desc: 'Uma por nível', max: 3 }
];

export const STRAWS = [
  { id: 'rosa', nome: 'Rosa', cor: '#EE8FAA' },
  { id: 'preto', nome: 'Preto', cor: '#1D1D1B' },
  { id: 'listrado', nome: 'Listrado', cor: '#EE8FAA' },
  { id: 'malhado', nome: 'Malhado', cor: '#FFFFFF' },
  { id: 'nenhum', nome: 'Sem canudo', cor: '#FFFFFF' }
];

// Leitura da foto de cada sabor no cardápio oficial. c = creme; calda e tops = receita como aparece na foto.
const F = (id, nome, cat, c, desc, calda, tops, alc = false) => ({ id, nome, cat, creme: c, desc, calda, tops: tops || {}, alc, foto: `img/sabores/${id}.webp` });
export const FLAVORS = [
  F('pintadinha', 'Pintadinha', 'queridinhos', '#EEDDB8', 'Creme de baunilha com farelo de biscoito de chocolate por cima.', null, { farelo: 2 }),
  F('mimosa', 'Mimosa', 'queridinhos', '#F2E6C8', 'Creme claro com calda de frutas vermelhas e coco ralado.', 'amora', { coco: 1 }),
  F('malhada', 'Malhada', 'queridinhos', '#EEE2C2', 'Creme de baunilha com pedaços de biscoito de chocolate e leite em pó. Malhadinha por fora e por dentro.', null, { farelo: 2, leitepo: 1 }),
  F('pandora', 'Pandora', 'queridinhos', '#F1E6C6', 'Creme de baunilha com leite em pó e um toque de calda de chocolate na borda.', 'chocolate', { leitepo: 2 }),
  F('holandesa', 'Holandesa', 'queridinhos', '#D9BE9E', 'Calda de chocolate nas bordas, creme no meio e farofa crocante por cima.', 'chocolate', { pacoca: 2 }),
  F('dori', 'Dori', 'queridinhos', '#D9D0C2', 'Cookies and cream: creme com muito pedaço de biscoito de chocolate.', null, { farelo: 3 }),
  F('cacau', 'Cacau', 'queridinhos', '#E4CCA9', 'Calda de chocolate com granulado crocante de chocolate.', 'chocolate', { granulado: 2 }),
  F('lolita', 'Lolita', 'queridinhos', '#F3D6D9', 'Creme rosado com calda de frutas vermelhas.', 'morango', {}),
  F('filo', 'Filó', 'queridinhos', '#EBDBB0', 'Calda de chocolate, creme e farelo de biscoito claro.', 'chocolate', { amanteigado: 1, leitepo: 1 }),
  F('americana', 'Americana', 'queridinhos', '#F2D89C', 'Creme dourado com farofa crocante e calda de frutas escuras.', 'amora', { pacoca: 1 }),

  F('judite', 'Judite', 'frutudos', '#F6E7A4', 'Creme amarelinho com farofa crocante e fio de calda.', 'caramelo', { pacoca: 1 }),
  F('manhosa', 'Manhosa', 'frutudos', '#F3E4AC', 'Creme de baunilha com leite em pó e calda de maracujá.', 'maracuja', { leitepo: 2 }),
  F('emilia', 'Emília', 'frutudos', '#ECD7DB', 'Creme claro com calda de frutas roxas e pedaços de biscoito.', 'amora', { amanteigado: 1 }),
  F('flocos-de-neve', 'Flocos de Neve', 'frutudos', '#F7EBCA', 'Creme de baunilha coberto de coco ralado.', null, { coco: 2 }),
  F('graciosa', 'Graciosa', 'frutudos', '#F7E2B8', 'Creme com calda de morango e suspiros.', 'morango', { suspiro: 2 }),
  F('cheirosa', 'Cheirosa', 'frutudos', '#E8D4B2', 'Calda de chocolate com biscoitos amanteigados.', 'chocolate', { amanteigado: 2 }),
  F('dengosa', 'Dengosa', 'frutudos', '#E4C398', 'Doce de leite com pedaços de biscoito.', 'doceleite', { amanteigado: 2 }),
  F('missy', 'Missy', 'frutudos', '#F3E7AA', 'Creme com calda verde e suspiros.', 'menta', { suspiro: 2 }),
  F('xonada', 'Xonada', 'frutudos', '#F0DEE2', 'Creme com calda escura de frutas roxas.', 'amora', {}),
  F('moo', 'Moo', 'frutudos', '#F3D8DA', 'Creme rosado com calda de frutas vermelhas e granulado de chocolate.', 'morango', { granulado: 2 }),

  F('mineira', 'Mineira', 'cafezin', '#DABF9C', 'Creme de café com farelo de chocolate.', null, { cacaupo: 2 }),
  F('preta', 'Preta', 'cafezin', '#C89F7A', 'Creme de café com calda de chocolate.', 'chocolate', {}),
  F('bisa', 'Bisa', 'cafezin', '#E1C18F', 'Creme de café com doce de leite.', 'doceleite', {}),

  F('diva', 'Diva', 'chocolatudos', '#D8BA98', 'Chocolate e creme marmorizados.', 'chocolate', {}),
  F('domino', 'Dominó', 'chocolatudos', '#E1CAA9', 'Chocolate com coco ralado por cima.', 'chocolate', { coco: 2 }),
  F('preciosa', 'Preciosa', 'chocolatudos', '#D9B997', 'Chocolate e creme marmorizados, bem intenso.', 'chocolate', { cacaupo: 1 }),
  F('tempestade', 'Tempestade', 'chocolatudos', '#D9B999', 'Chocolate com pedaços de brownie.', 'chocolate', { farelo: 2 }),
  F('poderosa', 'Poderosa', 'chocolatudos', '#D3B18E', 'Chocolate com farelo escuro e cacau.', 'chocolate', { farelo: 1, cacaupo: 1 }),

  F('bolinha', 'Bolinha', 'kids', '#DAC09E', 'Chocolate com bolinhas crocantes de chocolate ao leite e branco.', 'chocolate', { bolinhas: 3 }),
  F('chicletin', 'Chicletin', 'kids', '#F6EBC2', 'Creme de baunilha com gomas de mascar coloridas (as gomas não estão no montador).', null, {}),
  F('branca', 'Branca', 'kids', '#F7EFD1', 'Creme branco com coco.', null, { coco: 1 }),

  F('esmeralda', 'Esmeralda', 'alcoolicos', '#EEF0BA', 'Creme com licor verde.', 'menta', {}, true),
  F('joia-rara', 'Joia Rara', 'alcoolicos', '#E2C5A5', 'Chocolate com creme e licor.', 'chocolate', {}, true),
  F('rubi', 'Rubi', 'alcoolicos', '#F3D4D7', 'Creme com calda de frutas vermelhas e licor.', 'morango', {}, true),
  F('gina', 'Gina', 'alcoolicos', '#F6E9B2', 'Creme amarelo com toque cítrico e licor.', null, {}, true),

  F('estrela', 'Estrela', 'premium', '#F5E8B2', 'Creme de baunilha com castanhas caramelizadas.', null, { castanha: 2 }),
  F('carmela', 'Carmela', 'premium', '#E9B576', 'Caramelo com flocos de milho caramelizados.', 'caramelo', { cornflakes: 2 })
];

export const FALAS = {
  hero: ['Muuu! Vem montar o seu.'],
  copo: ['Escolhe o tamanho e o sabor. A base chega geladinha!', 'Esse sabor é dos bons, hein?'],
  calda: ['Pega a bisnaga e arrasta sobre a boca do copo. Pode fazer espiral!', 'Isso! Deixa assentar no sorvete.'],
  cobertura: ['Agora a parte crocante. Cada clique joga mais um pouco.', 'Capricha no chantilly!'],
  canudo: ['Um canudo pra ficar completo. Pode ser malhado!'],
  pedido: ['Pronto, malhadinho! Confere e manda no WhatsApp.']
};
