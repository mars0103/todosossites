// Catalogo do conceito. Modelos, tamanhos, acabamentos e precos "a partir de" conforme apple.com/br
// (watch/ e shop/buy-watch/apple-watch). Cores de pulseira alem das listadas la sao sugestoes do conceito.
export const CASE_DIM = {            // w x h da caixa em mm, largura da pulseira, espessura
  40: { w: 34, h: 40, strap: 20, t: 9.7 },
  42: { w: 36, h: 42, strap: 21, t: 9.7 },
  44: { w: 38, h: 44, strap: 22, t: 9.7 },
  46: { w: 39, h: 46, strap: 23, t: 9.7 },
  49: { w: 44, h: 49, strap: 26, t: 14.4 }
};

export const MATERIALS = {
  al: { id: 'al', nome: 'Alumínio', metal: 1, rough: 0.36 },
  ti: { id: 'ti', nome: 'Titânio', metal: 1, rough: 0.27 },
  ce: { id: 'ce', nome: 'Cerâmica', metal: 0, rough: 0.14, clear: 1 }
};

const F = (id, nome, hex, mat, sizes) => ({ id, nome, hex, mat, sizes });

export const MODELS = [
  {
    id: 's12', nome: 'Apple Watch Series 12', curto: 'Series 12', tag: 'Novo', from: 'R$ 5.499',
    desc: 'O mais versátil. Caixa fina, tela grande e três materiais.',
    sizes: [42, 46], ultra: false,
    finishes: [
      F('bronze', 'Bronze-escuro', '#5e4538', 'al', [42, 46]),
      F('preto', 'Preto', '#1d1e21', 'al', [42, 46]),
      F('ouro-claro', 'Ouro-claro', '#d9c9a4', 'al', [46]),
      F('cinza-esp', 'Cinza-espacial', '#4b4c52', 'al', [46]),
      F('ouro-vib', 'Ouro-vibrante', '#c8a04a', 'ti', [42, 46]),
      F('natural', 'Natural', '#a49e95', 'ti', [42, 46]),
      F('azul-ce', 'Azul-meia-noite', '#202d4b', 'ce', [42]),
      F('perola', 'Branco-pérola', '#eae7e0', 'ce', [42])
    ],
    bands: ['sport', 'loop', 'milan', 'modern', 'link'],
    face: 'metro', band: 'sport'
  },
  {
    id: 'ultra4', nome: 'Apple Watch Ultra 4', curto: 'Ultra 4', tag: 'Novo', from: 'R$ 10.499',
    desc: 'Titânio de 49 mm, botão de ação e visual de aventura.',
    sizes: [49], ultra: true,
    finishes: [
      F('u-natural', 'Natural', '#a8a39b', 'ti', [49]),
      F('u-preto', 'Preto', '#1f2022', 'ti', [49])
    ],
    bands: ['ocean', 'trail', 'alpine', 'loop', 'milan', 'link'],
    face: 'explorer', band: 'ocean'
  },
  {
    id: 'se3', nome: 'Apple Watch SE 3', curto: 'SE 3', tag: '', from: 'R$ 3.299',
    desc: 'O essencial do Apple Watch com ótimo custo-benefício.',
    sizes: [40, 44], ultra: false,
    finishes: [
      F('meia-noite', 'Meia-noite', '#242932', 'al', [40, 44]),
      F('estelar', 'Estelar', '#e4ddd0', 'al', [40, 44])
    ],
    bands: ['sport', 'loop', 'modern'],
    face: 'modular', band: 'sport'
  }
];

const P = (id, nome, hex, hex2) => ({ id, nome, hex, hex2: hex2 || hex });

export const BANDS = {
  sport: { id: 'sport', nome: 'Esportiva', nota: 'Fluoroelastômero macio e leve.', colors: [
    P('azul', 'Azul-marinho', '#1f2b49'), P('areia', 'Areia', '#d6c3a3'), P('preto', 'Preto', '#17181a'),
    P('bordo', 'Bordô', '#6d2030'), P('oliva', 'Oliva', '#5f6642') ] },
  loop: { id: 'loop', nome: 'Loop Esportiva', nota: 'Tecido respirável de trama fina.', colors: [
    P('meia', 'Azul-meia-noite', '#2b3b5e'), P('cinza', 'Cinza-claro', '#c9cacd'), P('laranja', 'Laranja', '#e5702f'),
    P('verde', 'Verde-sálvia', '#587d68'), P('rosa', 'Rosa-claro', '#e8aab6'), P('preto', 'Preto', '#212225') ] },
  milan: { id: 'milan', nome: 'Milanesa', nota: 'Malha de aço com fecho magnético.', colors: [
    P('ouro', 'Ouro-vibrante', '#d4b05e'), P('bronze', 'Bronze-escuro', '#8a6650'), P('natural', 'Natural', '#bcb7ae') ] },
  modern: { id: 'modern', nome: 'Fivela Moderna', nota: 'Acabamento texturizado e fivela magnética.', colors: [
    P('preto', 'Preto', '#1b1c1e'), P('marrom', 'Marrom', '#6b4630'), P('vinho', 'Vinho', '#582330'), P('cinza', 'Cinza-pedra', '#8d8f93') ] },
  link: { id: 'link', nome: 'Elos de metal', nota: 'Elos articulados com fecho borboleta.', colors: [
    P('natural', 'Natural', '#b8b3aa'), P('preto', 'Preto', '#2a2b2e'), P('ouro', 'Ouro', '#cfae60') ] },
  ocean: { id: 'ocean', nome: 'Oceano', nota: 'Borracha texturizada para mergulho.', colors: [
    P('cinza', 'Cinza-translúcido', '#a9adb3'), P('laranja', 'Laranja', '#ee6a2a'), P('azul', 'Azul', '#2e5cd2'),
    P('amarelo', 'Amarelo', '#e5d02c'), P('preto', 'Preto', '#1a1b1d') ] },
  trail: { id: 'trail', nome: 'Loop Trail', nota: 'Leve, flexível, com tira de fixação.', colors: [
    P('preto-cinza', 'Preto e cinza', '#23242a', '#74777d'), P('laranja-bege', 'Laranja e bege', '#e76a2e', '#ddd2bb'),
    P('azul-preto', 'Azul e preto', '#2a53c2', '#1d1f26'), P('verde-cinza', 'Verde e cinza', '#496b4e', '#b7bcb4') ] },
  alpine: { id: 'alpine', nome: 'Loop Alpina', nota: 'Trama dupla e gancho de titânio.', colors: [
    P('verde', 'Verde', '#3f5c3d', '#d3dcc6'), P('meia', 'Azul-meia-noite', '#25365c', '#b4c0d8'),
    P('laranja', 'Laranja', '#e0622a', '#f1d3b8'), P('natural', 'Natural e preto', '#c9c3b6', '#2a2b2e') ] }
};

export const FACES = {
  metro:    { id: 'metro', nome: 'Metropolitan', nota: 'Números grandes e expressivos.', slots: 2 },
  explorer: { id: 'explorer', nome: 'Explorador', nota: 'Painéis para trilhas e altitude.', slots: 3 },
  modular:  { id: 'modular', nome: 'Modular', nota: 'Hora digital e informação na tela.', slots: 3 },
  activity: { id: 'activity', nome: 'Atividade', nota: 'Anéis em volta do relógio analógico.', slots: 2 },
  numerals: { id: 'numerals', nome: 'Numerais', nota: 'Hora digital em tipo enorme.', slots: 2 }
};

export const FACE_COLORS = [
  { id: 'laranja', nome: 'Laranja', hex: '#ff7a1a' },
  { id: 'azul', nome: 'Azul', hex: '#3d8bff' },
  { id: 'verde', nome: 'Verde', hex: '#32d466' },
  { id: 'rosa', nome: 'Rosa', hex: '#ff5f93' },
  { id: 'amarelo', nome: 'Amarelo', hex: '#ffd60a' },
  { id: 'branco', nome: 'Branco', hex: '#f2f2f7' }
];

export const COMPS = [
  { id: 'act', nome: 'Atividade' },
  { id: 'wx', nome: 'Clima' },
  { id: 'hr', nome: 'Frequência' },
  { id: 'bat', nome: 'Bateria' },
  { id: 'cmp', nome: 'Bússola' }
];
