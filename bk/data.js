/* Conceito Burger King: dados do montador e do cardapio.
   Unidades: a pilha usa a mesma escala dos nos do Figma (coluna de 487).
   w, h    tamanho do recorte da camada nessa escala
   adv     quanto a camada soma na altura da pilha
   sink    quanto a base da imagem afunda abaixo do topo atual da pilha
   rot, jx rotacao (graus) e deslocamento horizontal aleatorios maximos
   Precos e calorias sao ESTIMATIVAS ficticias para o conceito. */
window.BK = {
  PAO: { id: 'pao', nome: 'Pão com gergelim', preco: 10, kcal: 190,
    base: { img: 'l/paobase', w: 378.6, h: 87.3, adv: 74 },
    topo: { img: 'l/paosup', w: 368.5, h: 129.6, sink: 30, adv: 100 } },
  ING: [
    { id: 'carne',  nome: 'Carne grelhada', curto: 'Carne',  preco: 9,   kcal: 250, img: 'l/carne',  w: 387.4, h: 56.5,  adv: 34, sink: 14, rot: 1,   jx: 6 },
    { id: 'queijo', nome: 'Queijo',         curto: 'Queijo', preco: 3,   kcal: 70,  img: 'l/queijo', w: 412.6, h: 84.6,  adv: 8,  sink: 48, rot: .8,  jx: 6 },
    { id: 'bacon',  nome: 'Bacon',          curto: 'Bacon',  preco: 4,   kcal: 80,  img: 'l/bacon',  w: 451.2, h: 63.4,  adv: 16, sink: 26, rot: 1.5, jx: 8 },
    { id: 'cebola', nome: 'Cebola',         curto: 'Cebola', preco: 1.5, kcal: 10,  img: 'l/cebola', w: 397.9, h: 57.9,  adv: 14, sink: 22, rot: 1,   jx: 8 },
    { id: 'picles', nome: 'Picles',         curto: 'Picles', preco: 1.5, kcal: 5,   img: 'l/picles', w: 402.5, h: 55.1,  adv: 14, sink: 22, rot: 1,   jx: 8 },
    { id: 'tomate', nome: 'Tomate',         curto: 'Tomate', preco: 1.5, kcal: 8,   img: 'l/tomate', w: 385,   h: 72.6,  adv: 18, sink: 26, rot: 1,   jx: 6 },
    { id: 'alface', nome: 'Alface',         curto: 'Alface', preco: 1.5, kcal: 5,   img: 'l/alface', w: 451.2, h: 104.8, adv: 28, sink: 34, rot: 1.5, jx: 8 }
  ],
  MAX: 12,
  PRONTOS: [
    { id: 'rei',    nome: 'Tipo Whopper', frase: 'Duas carnes, queijo, bacon, picles, cebola, tomate e alface.',
      camadas: ['carne', 'carne', 'queijo', 'bacon', 'picles', 'cebola', 'tomate', 'alface'] },
    { id: 'duplo',  nome: 'Duplo Bacon', frase: 'Carne, queijo, carne, queijo e bacon em dobro.',
      camadas: ['carne', 'queijo', 'carne', 'queijo', 'bacon', 'bacon'] },
    { id: 'classico', nome: 'Clássico', frase: 'Carne, queijo, picles e cebola. Sem erro.',
      camadas: ['carne', 'queijo', 'picles', 'cebola'] },
    { id: 'horta',  nome: 'Rei da Horta', frase: 'Muito tomate, alface, cebola e picles. A carne vai no meio.',
      camadas: ['carne', 'cebola', 'picles', 'tomate', 'tomate', 'alface'] }
  ],
  MENU: [
    { id: 'whopper', nome: 'Whopper', img: 'whopper', frase: 'Carne no fogo, queijo, bacon, picles, tomate e alface. O rei não precisa de apresentação.' },
    { id: 'duplobacon', nome: 'King Duplo Bacon', img: 'duplobacon', frase: 'Duas carnes, queijo e bacon em camadas. Pesado como uma coroa.' },
    { id: 'cheddarduplo', nome: 'Cheddar Duplo', img: 'cheddarduplo', frase: 'Duas carnes, queijo derretendo e crocância por cima.' },
    { id: 'rodeio', nome: 'Rodeio', img: 'rodeio', frase: 'Anéis de cebola, carne e queijo. Aqui se come com a mão.' },
    { id: 'chicken', nome: 'Chicken Duplo', img: 'chicken', frase: 'Dois frangos empanados, alface e queijo.' },
    { id: 'fraldinha', nome: 'King Fraldinha', img: 'fraldinha', frase: 'Carne, queijo, molho escuro e anéis crocantes.' }
  ]
};
