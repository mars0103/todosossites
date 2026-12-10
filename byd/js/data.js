/* Dados BR: só o que está na ficha técnica oficial (byd.com/br, fichas 13/07/2026) e na página de ofertas (28/11/2026).
   Preço = tabela "De" do ano-modelo 2027 (sem promoções). Tons dos hex são aproximações de tela dos nomes oficiais. */
export const ASOF = '28/11/2026';
export const FICHA = {
  mini: 'https://www.byd.com/material/__CN/byd-site/br/fichas-tecnicas-2026/update-13-07-2026/07-13-2026---ficha-txiunica/BYD_DolphinMini_V2.pdf',
  king: 'https://www.byd.com/material/__CN/byd-site/br/fichas-tecnicas-2026/update-13-07-2026/07-13-2026---ficha-txiunica/BYD_King_V2.pdf',
  ofertas: 'https://www.byd.com/br/ofertas'
};

export const WHEEL_FINISHES = [
  { id: 'orig', name: 'Original do modelo', hex: null, note: 'Como vem no modelo 3D' },
  { id: 'graf', name: 'Grafite', hex: '#3a3d42', note: 'Acabamento conceito' },
  { id: 'fosc', name: 'Preto fosco', hex: '#121316', note: 'Acabamento conceito' },
  { id: 'prat', name: 'Prata escovada', hex: '#b9bcc2', note: 'Acabamento conceito' }
];

export const MODELS = [
  {
    id: 'seal5', model3d: '2025 BYD Seal 5 DM-i (Chazor / King Destroyer 05)', name: 'BYD Seal 5 DM-i', body: 'Sedã híbrido plug-in',
    tag: 'O sedã super-híbrido.',
    br: { name: 'BYD King DM-i', note: 'O Seal 5 DM-i (Destroyer 05 na China) não é vendido com esse nome no Brasil. O equivalente na linha BR é o BYD King DM-i, e as versões, cores e preços abaixo são dele.' },
    ficha: FICHA.king, drive: { vmax: 185, kind: 'hybrid' },
    dims: { L: 4.78, W: 1.84, H: 1.50, wb: 2.72 }, accent: '#1d4fd8',
    versions: [
      { id: 'gl', name: 'GL', price: 172990, specs: [['Potência combinada', '209 cv'], ['Torque combinado', '316 N.m'], ['0 a 100 km/h', '7,9 s'], ['Bateria Blade', '8,3 kWh'], ['Autonomia elétrica PBEV', 'até 35 km'], ['Autonomia combinada NEDC', 'até 1.175 km']] },
      { id: 'gs', name: 'GS', price: 175990, specs: [['Potência combinada', '235 cv'], ['Torque combinado', '325 N.m'], ['0 a 100 km/h', '7,3 s'], ['Bateria Blade', '18,3 kWh'], ['Autonomia elétrica PBEV', 'até 78 km'], ['Autonomia combinada NEDC', 'até 1.200 km']] }
    ],
    common: [['Comprimento', '4,78 m'], ['Porta-malas', '450 L'], ['Pneus', '215/55 R17'], ['Velocidade máxima', '185 km/h']],
    colors: [
      { id: 'cosmos', name: 'Cosmos Black', hex: '#0f1115', type: 'metal' },
      { id: 'time', name: 'Time Grey', hex: '#82878e', type: 'metal' },
      { id: 'snow', name: 'Snow White', hex: '#e4e3de', type: 'pearl' },
      { id: 'ink', name: 'Inkstone Blue', hex: '#1d3552', type: 'metal' }
    ]
  },
  {
    id: 'seagull', model3d: '2024 BYD Seagull', name: 'BYD Seagull', body: 'Hatch elétrico compacto',
    tag: 'O elétrico urbano.',
    br: { name: 'BYD Dolphin Mini', note: 'O Seagull é vendido no Brasil como BYD Dolphin Mini. As versões, cores e preços abaixo são os do Dolphin Mini.' },
    ficha: FICHA.mini, drive: { vmax: 130, kind: 'ev' },
    dims: { L: 3.78, W: 1.72, H: 1.58, wb: 2.50 }, accent: '#8fd400',
    versions: [
      { id: 'gl', name: 'GL', price: 118990, specs: [['Potência', '75 cv'], ['Torque', '135 N.m'], ['0 a 100 km/h', '14,9 s'], ['Bateria Blade', '30,08 kWh'], ['Autonomia PBEV', '224 km'], ['Carregamento DC', '30 kW']] },
      { id: 'gs', name: 'GS', price: 119990, specs: [['Potência', '75 cv'], ['Torque', '135 N.m'], ['0 a 100 km/h', '14,9 s'], ['Bateria Blade', '38,88 kWh'], ['Autonomia PBEV', '280 km'], ['Carregamento DC', '40 kW']] }
    ],
    common: [['Comprimento', '3,78 m'], ['Porta-malas', '230 L'], ['Pneus', '175/55 R16'], ['Velocidade máxima', '130 km/h']],
    colors: [
      { id: 'obsidian', name: 'Obsidian Black', hex: '#121417', type: 'metal' },
      { id: 'sprout', name: 'Sprout Green', hex: '#a6dc1c', type: 'pearl' },
      { id: 'glacier', name: 'Glacier Blue', hex: '#8db9d6', type: 'metal' },
      { id: 'apricity', name: 'Apricity White', hex: '#e3e1da', type: 'pearl' }
    ]
  },
  {
    id: 'seal06gt', model3d: '2024 BYD Seal 06 GT', name: 'BYD Seal 06 GT', body: 'Hatch elétrico esportivo',
    tag: 'O hatch esportivo.',
    br: null, ficha: null, drive: { vmax: 150, kind: 'ev' },
    noBR: 'O Seal 06 GT ainda não está no catálogo do Brasil (byd.com/br). Por isso não mostramos versões, ficha técnica nem preço. As cores abaixo são as divulgadas para o mercado da China (fonte secundária, sem confirmação da BYD Brasil).',
    dims: { L: 4.80, W: 1.88, H: 1.50, wb: 2.79 }, accent: '#6b7a46',
    versions: [],
    common: [['Comprimento aprox.', '4,8 m (escala do modelo 3D)']],
    colors: [
      { id: 'oliva', name: 'Verde-oliva (modelo 3D)', hex: '#5f6d3c', type: 'metal' },
      { id: 'preto', name: 'Preto', hex: '#121417', type: 'metal' },
      { id: 'cinza', name: 'Cinza', hex: '#767b82', type: 'metal' },
      { id: 'rosa', name: 'Rosa', hex: '#d9a5b2', type: 'pearl' }
    ]
  }
];
export const byId = id => MODELS.find(m => m.id === id);
