// Suggar · Monte seu cenário — catálogo (fonte: suggar.com.br e files.suggar.com.br, consultado em 03/12/2026)
export const PRICE_DATE = '03/12/2026';

// cena renderizada (Blender/Cycles) em 4800 x 2700 px; âncoras projetadas da câmera real
export const SCENE = {
  W: 4800, H: 2700,
  slots: {
    cooker: { anchor: [1597.1, 2126.7], ppm: 729.9, base: 'bottom', focus: [1130, 1290, 2070, 2235] },
    hood:   { anchor: [1613.6, 919.5],  ppm: 714.9, base: 'top',    focus: [1170, 700, 2060, 1560] },
    oven:   { anchor: [2414.4, 1464.9], ppm: 719.4, base: 'bottom', focus: [2040, 1030, 2800, 1560] },
    tanq:   { anchor: [3808.1, 2116.0], ppm: 722.1, base: 'bottom', focus: [3370, 1120, 4260, 2230] },
  },
  proxy: {
    cooker4: [1416.5, 1430.9, 1824.8, 2126.7],
    cooker5: [1321.6, 1430.9, 1912.6, 2126.7],
    hood60: [1399.2, 919.5, 1860.4, 989.0],
    hood80: [1327.7, 919.5, 1927.8, 989.0],
    oven44: [2229.2, 1224.4, 2599.6, 1464.9],
    oven54: [2213.0, 1205.7, 2615.8, 1464.9],
    oven60: [2199.7, 1192.4, 2629.1, 1464.9],
    tanq: [3550.0, 1403.8, 3987.9, 2116.0],
  },
  shadows: {
    cooker4: [1131, 1043, 2109, 2282],
    cooker5: [926, 1043, 2307, 2282],
    hood60: [1197, 522, 2061, 2183],
    hood80: [1077, 522, 2177, 2183],
    oven44: [1966, 1065, 2861, 1530],
    oven54: [1931, 1037, 2897, 1533],
    oven60: [1901, 1017, 2926, 1536],
    tanq: [3247, 1008, 4290, 2275],
  },
};

export const VARIANTS = {
  'neo4-pt': { sku: 'FGVNG410PT', price: 999.0, de: null, pix: 899.1, href: 'https://www.suggar.com.br/fogao-neo-glass-4-queimadores-preto-bivolt-fgvng410pt-suggar-64402', esgotado: false, w: 0.495, h: 0.92 },
  'neo4-prix': { sku: 'FGVNG410PRIX', price: 999.0, de: null, pix: 899.1, href: 'https://www.suggar.com.br/fogao-neo-glass-4-queimadores-prix-bivolt-fgvng410prix-suggar-64438', esgotado: false, w: 0.495, h: 0.92 },
  'neo4-br': { sku: 'FGVNG410BR', price: 999.0, de: null, pix: 899.1, href: 'https://www.suggar.com.br/fogao-neo-glass-4-queimadores-branco-bivolt-fgvng410br-suggar-64426', esgotado: false, w: 0.495, h: 0.92 },
  'neo5-pt': { sku: 'FGVNG510PT', price: 1299.0, de: null, pix: 1169.1, href: 'https://www.suggar.com.br/fogao-neo-glass-5-queimadores-preto-bivolt-fgvng510pt-suggar-64404', esgotado: false, w: 0.755, h: 0.92 },
  'neo5-prix': { sku: 'FGVNG510PRIX', price: 1299.0, de: null, pix: 1169.1, href: 'https://www.suggar.com.br/fogao-neo-glass-5-queimadores-prix-bivolt-fgvng510prix-suggar-64403', esgotado: false, w: 0.755, h: 0.92 },
  'neo5-br': { sku: 'FGVNG510BR', price: 1299.0, de: null, pix: 1169.1, href: 'https://www.suggar.com.br/fogao-neo-glass-5-queimadores-branco-bivolt-fgvng510br-suggar-64427', esgotado: true, w: 0.765, h: 0.92 },
  'max4-pt': { sku: 'FGVMG410PT', price: 1079.0, de: 1259.0, pix: 971.1, href: 'https://www.suggar.com.br/fogao-max-glass-4-queimadores-preto-bivolt-fgvmg410pt-64398', esgotado: false, w: 0.494, h: 0.92 },
  'max5-pt': { sku: 'FGVMG510PT', price: 1399.0, de: 1499.0, pix: 1259.1, href: 'https://www.suggar.com.br/fogao-max-glass-5-queimadores-preto-bivolt-fgvmg510pt-suggar-64400', esgotado: false, w: 0.755, h: 0.92 },
  'mg4-pt': { sku: 'FGVMTG411PT', price: 1799.0, de: null, pix: 1619.1, href: 'https://www.suggar.com.br/fogao-master-grill-4-queimadores-preto-suggar-64418', esgotado: false, w: 0.494, h: 0.92 },
  'mg4-prix': { sku: 'FGVMTG412PRIX', price: 1799.0, de: null, pix: 1619.1, href: 'https://www.suggar.com.br/fogao-master-grill-4-queimadores-prix-suggar-64416', esgotado: false, w: 0.494, h: 0.92 },
  'mg5-pt': { sku: 'FGVMTG512PT', price: 2209.0, de: null, pix: 1988.1, href: 'https://www.suggar.com.br/fogao-master-grill-5-queimadores-preto-suggar-64424', esgotado: false, w: 0.755, h: 0.92 },
  'mg5-prix': { sku: 'FGVMTG512PRIX', price: 2221.11, de: null, pix: 1999.0, href: 'https://www.suggar.com.br/fogao-master-grill-5-queimadores-prix-suggar-64422', esgotado: false, w: 0.755, h: 0.92 },
  'dth60-pt': { sku: 'DTH61PT', price: 609.0, de: null, pix: 548.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-touch-60-cm-preto-suggar-64343', esgotado: false, w: 0.6, h: 0.085 },
  'dth60-ix': { sku: 'DTH61IX', price: 659.0, de: null, pix: 593.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-touch-60-cm-inox-suggar-64344', esgotado: false, w: 0.6, h: 0.085 },
  'dth80-pt': { sku: 'DTH82PT', price: 659.0, de: null, pix: 593.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-touch-80-cm-preto-suggar-64341', esgotado: false, w: 0.8, h: 0.085 },
  'dth80-ix': { sku: 'DTH82IX', price: 719.0, de: null, pix: 647.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-touch-80-cm-inox-suggar-64342', esgotado: false, w: 0.8, h: 0.085 },
  'dps60-br': { sku: 'DPS162BR', price: 419.0, de: null, pix: 377.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-60-cm-branco-suggar-64227', esgotado: false, w: 0.6, h: 0.085 },
  'dps60-ix': { sku: 'DPS162IX', price: 519.0, de: null, pix: 467.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-60-cm-inox-suggar-64281', esgotado: false, w: 0.6, h: 0.085 },
  'dps60-pr': { sku: 'DPS162PR', price: 419.0, de: 449.0, pix: 377.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-60-cm-prata-suggar-64282', esgotado: false, w: 0.6, h: 0.085 },
  'dps60-pt': { sku: 'DPS161PT', price: 419.0, de: null, pix: 377.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-60-cm-preto-suggar-64228', esgotado: false, w: 0.6, h: 0.085 },
  'dps80-br': { sku: 'DPS182BR', price: 469.0, de: null, pix: 422.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-80-cm-branco-suggar-64231', esgotado: false, w: 0.8, h: 0.085 },
  'dps80-ix': { sku: 'DPS181IX', price: 589.0, de: null, pix: 530.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-80-cm-inox-suggar-64288', esgotado: false, w: 0.8, h: 0.085 },
  'dps80-pr': { sku: 'DPS182PR', price: 469.0, de: null, pix: 422.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-80-cm-prata-suggar-64289', esgotado: false, w: 0.8, h: 0.085 },
  'dps80-pt': { sku: 'DPS181PT', price: 469.0, de: null, pix: 422.1, href: 'https://www.suggar.com.br/depurador-de-ar-slim-80-cm-preto-suggar-64230', esgotado: false, w: 0.8, h: 0.085 },
  'fe44': { sku: 'FE4402PT', price: 499.0, de: null, pix: 449.1, href: 'https://www.suggar.com.br/forno-eletrico-de-bancada-44-litros-preto-suggar-64485', esgotado: false, w: 0.515, h: 0.328 },
  'fe54': { sku: 'FE5402PT', price: 559.0, de: null, pix: 503.1, href: 'https://www.suggar.com.br/forno-eletrico-de-bancada-54-litros-preto-suggar-64484', esgotado: false, w: 0.56, h: 0.355 },
  'fe60': { sku: 'FE6011PT', price: 439.0, de: 869.0, pix: 395.1, href: 'https://www.suggar.com.br/forno-eletrico-suggar-60l-preto-64461', esgotado: false, w: 0.597, h: 0.374 },
  'le10-br': { sku: 'LE1022BR', price: 529.0, de: 549.0, pix: 476.1, href: 'https://www.suggar.com.br/tanquinho-suggar-lavamax-eco-10kg-branco-64430', esgotado: false, w: 0.498, h: 0.961 },
  'le10-pt': { sku: 'LE1022PT', price: 529.0, de: 549.0, pix: 476.1, href: 'https://www.suggar.com.br/tanquinho-suggar-lavamax-eco-10kg-preto-64429', esgotado: false, w: 0.498, h: 0.961 },
  'le10-pr': { sku: 'LE1021PR', price: 529.0, de: 549.0, pix: 476.1, href: 'https://www.suggar.com.br/tanquinho-suggar-lavamax-eco-10kg-prata-64390', esgotado: false, w: 0.498, h: 0.961 },
};

const C = {
  pt:   { label: 'Preto',  sw: '#17181b' },
  prix: { label: 'Prix',   sw: 'linear-gradient(135deg,#e9ecef,#9aa1a8 55%,#d5d9dd)' },
  ix:   { label: 'Inox',   sw: 'linear-gradient(135deg,#f1f3f5,#a7adb3 55%,#dfe2e5)' },
  pr:   { label: 'Prata',  sw: 'linear-gradient(135deg,#d9dcdf,#8d9399 60%,#c4c8cc)' },
  br:   { label: 'Branco', sw: '#f4f2ee' },
};

// slot -> famílias. id da variante = code + size + '-' + cor (ou code + size quando não há cor)
export const SLOTS = [
  {
    id: 'cooker', n: '01', label: 'Fogão', where: 'no vão entre os armários',
    title: 'Escolha o fogão', shadow: s => 'cooker' + s,
    families: [
      {
        id: 'neo', code: 'neo', name: 'Neo Glass', full: 'Fogão Neo Glass',
        line: 'Mesa de vidro temperado e acendimento automático total.',
        sizes: [{ k: '4', label: '4 bocas' }, { k: '5', label: '5 bocas' }],
        colors: ['pt', 'prix', 'br'],
        facts: {
          '4': ['Mesa de vidro temperado', '2 queimadores Família', 'Forno de 56 litros, 180 a 280 °C', 'Botões top control'],
          '5': ['Mesa de vidro temperado', 'Queimador Mega Chama e 2 queimadores Família', 'Forno de 90 litros, 180 a 280 °C', 'Acendimento automático total'],
        },
      },
      {
        id: 'max', code: 'max', name: 'Max Glass', full: 'Fogão Max Glass',
        line: 'Vidro temperado curvo e Queimador Ultra Chama.',
        sizes: [{ k: '4', label: '4 bocas' }, { k: '5', label: '5 bocas' }],
        colors: ['pt'],
        facts: {
          '4': ['Mesa de vidro temperado curvo', 'Queimador Ultra Chama', 'Forno de 56 litros, 180 a 280 °C', 'Trempes esmaltadas com 8 apoios'],
          '5': ['Mesa de vidro temperado', 'Forno de 90 litros, 180 a 280 °C', 'Acendimento automático na mesa e no forno', 'Trempes individuais com 6 apoios'],
        },
      },
      {
        id: 'mg', code: 'mg', name: 'Master Grill', full: 'Fogão Master Grill',
        line: 'Porta de vidro espelhada e grill no forno.',
        sizes: [{ k: '4', label: '4 bocas' }, { k: '5', label: '5 bocas' }],
        colors: ['pt', 'prix'],
        facts: {
          '4': ['Porta de vidro espelhada', '2 queimadores Ultra Chama', 'Trempes em ferro fundido', 'Forno de 56 litros com grill'],
          '5': ['Queimadores Tripla Chama e Ultra Chama', 'Forno de 90 litros com grill', 'Mesa de vidro temperado curvo', 'Porta de vidro espelhada'],
        },
      },
    ],
  },
  {
    id: 'hood', n: '02', label: 'Depurador', where: 'embaixo do armário, sobre o fogão',
    title: 'Escolha o depurador', shadow: s => 'hood' + s,
    families: [
      {
        id: 'dth', code: 'dth', name: 'Slim Touch', full: 'Depurador e Exaustor Slim Touch', badge: 'Novo',
        line: 'Painel touch com relógio digital. Depura ou exaure.',
        sizes: [{ k: '60', label: '60 cm' }, { k: '80', label: '80 cm' }],
        colors: ['pt', 'ix'],
        facts: { all: ['Painel touch com relógio digital', 'Sucção de 430 m³/h e 3 velocidades', 'Timer com desligamento automático', 'Dupla filtragem e iluminação LED'] },
      },
      {
        id: 'dps', code: 'dps', name: 'Slim', full: 'Depurador de Ar Slim',
        line: 'O modelo tradicional. Compacto, discreto, eficiente.',
        sizes: [{ k: '60', label: '60 cm' }, { k: '80', label: '80 cm' }],
        colors: ['br', 'ix', 'pr', 'pt'],
        facts: { all: ['Sucção de 430 m³/h', 'Tela de alumínio lavável e filtro de carvão ativado', '3 velocidades e iluminação LED', 'Consumo de 0,12 kWh'] },
      },
    ],
  },
  {
    id: 'oven', n: '03', label: 'Forno', where: 'sobre a bancada',
    title: 'Escolha o forno elétrico', shadow: s => 'oven' + s,
    families: [
      {
        id: 'fe', code: 'fe', name: 'Forno Elétrico', full: 'Forno Elétrico de Bancada',
        line: 'Três tamanhos para a mesma bancada.',
        sizes: [{ k: '44', label: '44 litros' }, { k: '54', label: '54 litros' }, { k: '60', label: '60 litros' }],
        colors: [],
        facts: {
          '44': ['Função Grill', 'Resistências superior e inferior', 'Até 250 °C', 'Timer de 60 min com alarme'],
          '54': ['Função Grill', 'De 100 a 250 °C', 'Grade deslizante com 3 níveis', 'Bandeja antiaderente'],
          '60': ['Maior espaço interno da categoria', 'Resistências independentes', 'De 100 a 250 °C', 'Timer com desligamento automático'],
        },
      },
    ],
  },
  {
    id: 'tanq', n: '04', label: 'Tanquinho', where: 'na área de serviço',
    title: 'Escolha o tanquinho', shadow: () => 'tanq',
    families: [
      {
        id: 'le', code: 'le', name: 'Lavamax Eco 10kg', full: 'Tanquinho Lavamax Eco 10kg', badge: 'Lançamento',
        line: 'O único do Brasil com Timer de Dupla Função.',
        sizes: [{ k: '10', label: '10 kg' }],
        colors: ['br', 'pr', 'pt'],
        facts: { all: ['Timer de Dupla Função: com ou sem molho', '3 níveis de água', 'Dispenser para sabão e filtro cata-fiapos', '0,08 kWh por ciclo, Nota A no Inmetro'] },
      },
    ],
  },
];
export const COLORS = C;

export function variantId(fam, size, color) {
  return fam.code + size + (color ? '-' + color : '');
}
export function variantName(fam, size, color) {
  const s = fam.sizes.find(x => x.k === size);
  return fam.full + (fam.sizes.length > 1 ? ' ' + s.label : '') + (color ? ' ' + C[color].label : '');
}
export const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
