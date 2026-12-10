/* Conceito Oakberry: dados do montador e do cardapio.
   Precos e calorias sao ESTIMATIVAS ficticias para o conceito, nao refletem o cardapio oficial.
   Unidades do bowl: caixa de 600 x 600; a tigela da imagem ocupa a caixa toda (raio interno ~250). */
window.OAK = {
  SIZES: [
    { id: 'one',     nome: 'ONE',     ml: 270, preco: 19.9, kcal: 190, s: .66, max: 5 },
    { id: 'classic', nome: 'CLASSIC', ml: 350, preco: 25.9, kcal: 245, s: .78, max: 7 },
    { id: 'works',   nome: 'WORKS',   ml: 500, preco: 34.9, kcal: 340, s: .9,  max: 9 },
    { id: 'oak',     nome: 'THE OAK', ml: 720, preco: 46.9, kcal: 490, s: 1,   max: 12 }
  ],
  BASES: [
    { id: 'acai', nome: 'Açaí',    img: 'l/base_acai', mult: 1,    extra: 0 },
    { id: 'cupu', nome: 'Cupuaçu', img: 'l/base_cupu', mult: 1.12, extra: 2 },
    { id: 'pita', nome: 'Pitaya',  img: 'l/base_pita', mult: .85,  extra: 2 }
  ],
  /* kind: solid (pedacos, z baixo), crumb (farelos), dust (po/sementes, svg), drizzle (fio, sempre por cima) */
  TOP: [
    { id: 'banana',   nome: 'Banana',            curto: 'Banana',   preco: 0, kcal: 45, kind: 'solid',  img: 'l/banana',    w: 245 },
    { id: 'morango',  nome: 'Morango',           curto: 'Morango',  preco: 3, kcal: 15, kind: 'solid',  img: 'l/morango',   w: 215 },
    { id: 'granola',  nome: 'Granola',           curto: 'Granola',  preco: 0, kcal: 90, kind: 'solid',  img: 'l/granola',   w: 185 },
    { id: 'kiwi',     nome: 'Kiwi',              curto: 'Kiwi',     preco: 3, kcal: 25, kind: 'solid',  img: 'l/kiwi',      w: 210 },
    { id: 'manga',    nome: 'Manga',             curto: 'Manga',    preco: 3, kcal: 35, kind: 'solid',  img: 'l/manga',     w: 180 },
    { id: 'blueberry',nome: 'Blueberry',         curto: 'Blueberry',preco: 0, kcal: 20, kind: 'solid',  img: 'l/blueberry', w: 170 },
    { id: 'coco',     nome: 'Coco ralado',       curto: 'Coco',     preco: 0, kcal: 45, kind: 'crumb',  img: 'l/coco',      w: 255 },
    { id: 'pacoca',   nome: 'Paçoca',            curto: 'Paçoca',   preco: 0, kcal: 90, kind: 'crumb',  img: 'l/pacoca',    w: 220 },
    { id: 'leitepo',  nome: 'Leite em pó',       curto: 'Leite em pó', preco: 0, kcal: 60, kind: 'dust', n: 230, rmin: 1, rmax: 3, fill: '#FFFBF1', hl: '#F1E6CE', icon: 'dots-w' },
    { id: 'chia',     nome: 'Chia',              curto: 'Chia',     preco: 0, kcal: 35, kind: 'dust',   n: 90,  rmin: 1.6, rmax: 3.2, fill: '#D9DEE6', hl: '#2E2A2B', icon: 'dots-d', seed: true },
    { id: 'mel',      nome: 'Mel',               curto: 'Mel',      preco: 0, kcal: 50, kind: 'drizzle', fill: '#F2A516', hl: '#FFE39A', sw: 9,  icon: 'drop-y' },
    { id: 'amendoim', nome: 'Pasta de amendoim', curto: 'Amendoim', preco: 3, kcal: 95, kind: 'drizzle', fill: '#B8793F', hl: '#E5B781', sw: 13, icon: 'drop-b' },
    { id: 'condensado', nome: 'Leite condensado', curto: 'Condensado', preco: 0, kcal: 85, kind: 'drizzle', fill: '#FFF1CF', hl: '#FFFFFF', sw: 10, icon: 'drop-c' }
  ],
  PRONTOS: [
    { id: 'classic',  nome: 'Classic',  frase: 'Banana, morango, granola e mel. O que não tem erro.', size: 'classic', base: 'acai',
      camadas: ['banana', 'morango', 'granola', 'mel'] },
    { id: 'tropical', nome: 'Tropical', frase: 'Manga, kiwi, banana, coco e mel, com base de cupuaçu.', size: 'works', base: 'cupu',
      camadas: ['manga', 'kiwi', 'banana', 'coco', 'mel'] },
    { id: 'proteico', nome: 'Proteico', frase: 'Banana, granola, chia, leite em pó e pasta de amendoim.', size: 'works', base: 'acai',
      camadas: ['banana', 'granola', 'chia', 'leitepo', 'amendoim'] },
    { id: 'doce',     nome: 'Doce',     frase: 'Morango, paçoca, leite em pó e leite condensado em fio.', size: 'classic', base: 'pita',
      camadas: ['morango', 'banana', 'pacoca', 'leitepo', 'condensado'] }
  ],
  MENU: [
    { id: 'bowl', nome: 'Bowls', img: 'h_bowl', frase: 'Toppings ilimitados e milhões de boas escolhas. Do ONE de 270 ml ao THE OAK de 720 ml.' },
    { id: 'smoothie', nome: 'Smoothies', img: 'h_smoothie', frase: 'Açaí e fruta no copo, grosso e bem gelado. Canudo na mão e vai.' },
    { id: 'sorbet', nome: 'Sorbet', img: 'h_sorbet', frase: 'Bolas cremosas de açaí e frutas para a hora da sobremesa.' },
    { id: 'togo', nome: 'To Go', img: 'h_togo', frase: 'O seu OAK para levar. Tampa, canudo e rua.' },
    { id: 'drinks', nome: 'Drinks', img: 'h_drink', frase: 'Açaí batido com gelo e limão. Refresca de verdade.' }
  ]
};
