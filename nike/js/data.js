export const PARTS = [
  { id:'cabedal',    n:'Cabedal',    d:'O corpo do tênis. Define a primeira impressão.',        mats:['mesh','couro','camurca'] },
  { id:'overlay',    n:'Overlay',    d:'Painéis laterais que dão estrutura e contraste.',        mats:['couro','camurca','patente','mesh'] },
  { id:'swoosh',     n:'Swoosh',     d:'A assinatura lateral, aplicada nos dois lados.',         mats:['estampado','metal'] },
  { id:'forro',      n:'Forro',      d:'Interior, colarinho e língua.',                          mats:['tecido','couro'] },
  { id:'cadarco',    n:'Cadarço',    d:'Fecha o tênis e muda toda a leitura do cabedal.',        mats:[] },
  { id:'entressola', n:'Entressola', d:'A espuma de amortecimento.',                             mats:[] },
  { id:'sola',       n:'Sola',       d:'A borracha que toca o chão.',                            mats:[] },
  { id:'detalhes',   n:'Detalhes',   d:'Ilhós, alça do calcanhar e reforço traseiro.',           mats:['fosco','metal'] }
];

// a: [rugosidade, normal, detalhe, grão grosso]  b: [sheen, verniz, metal, grão fino]
export const MATS = {
  mesh:      { n:'Mesh',        d:'Respirável, textura aberta', a:[-1, 1.0, 1.0, 0.0], b:[0,0,0,0] },
  tecido:    { n:'Tecido',      d:'Macio e discreto',           a:[.9, .8, .3, 0.0],   b:[0,0,0,.15] },
  couro:     { n:'Couro',       d:'Liso, com leve brilho',      a:[.48, .10, .25, .35], b:[0,.45,0,0] },
  patente:   { n:'Envernizado', d:'Brilho de espelho',          a:[.16, .05, .10, 0.0], b:[0,1,0,0] },
  camurca:   { n:'Camurça',     d:'Fosca, toque aveludado',     a:[1.0, .15, .6, 0.0],  b:[.9,0,0,.7] },
  estampado: { n:'Estampado',   d:'Aplicação fosca',            a:[-1,1,1,0],            b:[0,0,0,0] },
  fosco:     { n:'Fosco',       d:'Acabamento plástico',        a:[.72, 1.0, .5, 0.0],  b:[0,0,0,0] },
  metal:     { n:'Metálico',    d:'Brilho de metal polido',     a:[.26, 1.0, .35, 0.0], b:[0,0,.95,0] },
  base:      { n:'Base',        d:'',                           a:[-1,1,1,0],            b:[0,0,0,0] }
};

export const COLORS = [
  ['Preto',            '#121212'],
  ['Cinza Carvão',     '#3b3e43'],
  ['Cinza Lobo',       '#8b8e93'],
  ['Branco Summit',    '#f3f1ec'],
  ['Areia',            '#e4d6b8'],
  ['Caramelo',         '#b5702c'],
  ['Marrom Café',      '#4a2d1c'],
  ['Vermelho Univ.',   '#d3121c'],
  ['Laranja Total',    '#ff5a12'],
  ['Amarelo Opti',     '#ffd20a'],
  ['Verde Volt',       '#d2f200'],
  ['Verde Pine',       '#0d5a42'],
  ['Azul Glacier',     '#86d3ea'],
  ['Azul Royal',       '#1f4fd8'],
  ['Azul Marinho',     '#0f2140'],
  ['Roxo Court',       '#5a2ca0'],
  ['Rosa Hyper',       '#ff3e8c'],
  ['Rosa Pálido',      '#f3b8c6']
];

export const STAGES = [
  { id:'laranja', n:'Laranja',  bg:'#ff5a12', ink:'#0b0b0b', word:'#e84d08', dark:false },
  { id:'preto',   n:'Preto',    bg:'#0d0d0d', ink:'#f5f5f2', word:'#191919', dark:true },
  { id:'branco',  n:'Concreto', bg:'#e7e5e0', ink:'#0b0b0b', word:'#dbd8d1', dark:false },
  { id:'volt',    n:'Volt',     bg:'#d2f200', ink:'#0b0b0b', word:'#bfdc00', dark:false }
];

export const DEFAULT = {
  c: { cabedal:'#f3f1ec', overlay:'#ff5a12', swoosh:'#121212', forro:'#121212', cadarco:'#f3f1ec', entressola:'#f3f1ec', sola:'#ff5a12', detalhes:'#121212' },
  m: { cabedal:'mesh', overlay:'couro', swoosh:'estampado', forro:'tecido', detalhes:'fosco' },
  t: { txt:'', place:'calcanhar', thread:'#ff5a12', font:'bloco' },
  st: 'laranja'
};

export const PRESETS = [
  { n:'Total Orange', c:{ cabedal:'#f3f1ec', overlay:'#ff5a12', swoosh:'#121212', forro:'#121212', cadarco:'#f3f1ec', entressola:'#f3f1ec', sola:'#ff5a12', detalhes:'#121212' }, m:{ cabedal:'mesh', overlay:'couro', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'laranja' },
  { n:'Triple White', c:{ cabedal:'#f3f1ec', overlay:'#f3f1ec', swoosh:'#f3f1ec', forro:'#f3f1ec', cadarco:'#f3f1ec', entressola:'#f3f1ec', sola:'#f3f1ec', detalhes:'#f3f1ec' }, m:{ cabedal:'couro', overlay:'couro', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'branco' },
  { n:'Noite Preta', c:{ cabedal:'#121212', overlay:'#3b3e43', swoosh:'#ff5a12', forro:'#121212', cadarco:'#121212', entressola:'#121212', sola:'#3b3e43', detalhes:'#ff5a12' }, m:{ cabedal:'mesh', overlay:'patente', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'preto' },
  { n:'Volt Rush', c:{ cabedal:'#121212', overlay:'#d2f200', swoosh:'#d2f200', forro:'#d2f200', cadarco:'#d2f200', entressola:'#f3f1ec', sola:'#121212', detalhes:'#d2f200' }, m:{ cabedal:'mesh', overlay:'couro', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'volt' },
  { n:'Areia & Caramelo', c:{ cabedal:'#e4d6b8', overlay:'#b5702c', swoosh:'#4a2d1c', forro:'#e4d6b8', cadarco:'#4a2d1c', entressola:'#f3f1ec', sola:'#4a2d1c', detalhes:'#b5702c' }, m:{ cabedal:'camurca', overlay:'camurca', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'branco' },
  { n:'Royal Court', c:{ cabedal:'#1f4fd8', overlay:'#f3f1ec', swoosh:'#ffd20a', forro:'#0f2140', cadarco:'#f3f1ec', entressola:'#f3f1ec', sola:'#0f2140', detalhes:'#ffd20a' }, m:{ cabedal:'mesh', overlay:'couro', swoosh:'metal', forro:'tecido', detalhes:'metal' }, st:'preto' },
  { n:'Hyper Rosa', c:{ cabedal:'#f3b8c6', overlay:'#ff3e8c', swoosh:'#f3f1ec', forro:'#f3f1ec', cadarco:'#ff3e8c', entressola:'#f3f1ec', sola:'#ff3e8c', detalhes:'#f3f1ec' }, m:{ cabedal:'mesh', overlay:'patente', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'laranja' },
  { n:'Pine Green', c:{ cabedal:'#0d5a42', overlay:'#e4d6b8', swoosh:'#e4d6b8', forro:'#e4d6b8', cadarco:'#e4d6b8', entressola:'#e4d6b8', sola:'#121212', detalhes:'#e4d6b8' }, m:{ cabedal:'camurca', overlay:'couro', swoosh:'estampado', forro:'tecido', detalhes:'fosco' }, st:'branco' }
];
