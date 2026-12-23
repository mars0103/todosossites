// Nomes e valores retirados das páginas de cor do site oficial (coral.com.br), atributos data-name e data-hex.
export const COLORS = [
  { n: 'Explosão Cítrica', h: '#D9C15B' },
  { n: 'Salgueiro Jovem', h: '#DED29C' },
  { n: 'Folhas Secas', h: '#AC833F' },
  { n: 'Pé de Moleque', h: '#AA7E54' },
  { n: 'Pote de Argila', h: '#AD6C55' },
  { n: 'Peça de Teatro', h: '#AF7F6B' },
  { n: 'Rosa Empoeirada', h: '#CEB2AF' },
  { n: 'Brigadeiro', h: '#453432' },
  { n: 'Pedra Natural', h: '#A3A793', note: 'Cor do Ano 2027' },
  { n: 'Jaspe Precioso', h: '#A3AC74' },
  { n: 'Piquenique no Parque', h: '#AFBE9B' },
  { n: 'Mensagem Secreta', h: '#91A392' },
  { n: 'Azul Puro', h: '#024A7F', note: 'Cor do Ano 2026' },
  { n: 'Azul Astral', h: '#5E717B' },
  { n: 'Trilha de Pedras', h: '#95A7B4' },
  { n: 'Profundeza do Oceano', h: '#2C3241' },
  { n: 'Horizonte', h: '#D7DDE1' },
  { n: 'Bala de Coco', h: '#F1F0E8' },
];

export const colorByHex = h => COLORS.find(c => c.h === h);
