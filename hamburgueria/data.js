/* Chama Burger: dados do simulador.
   Adicionar ingrediente = 1 objeto em INGREDIENTES + 1 imagem em img/ (e opcional em img/t/).
   Unidades: a pilha tem 1000 unidades de largura (largura do pao).
   w     largura da camada (unidades)
   th    altura que a camada soma na pilha
   base  fracao da altura da imagem (de cima p/ baixo) que fica na base da camada (1 = rente embaixo)
   sink  quanto a imagem afunda na camada de baixo (unidades)
   rot   rotacao aleatoria maxima (graus)  jx  deslocamento horizontal aleatorio maximo (unidades) */
window.CHAMA = {
  PAES: [
    { id: 'brioche',     nome: 'Brioche',    preco: 18, kcal: 290, topo: 'pao-brioche-topo',     basePic: 'pao-brioche-base' },
    { id: 'australiano', nome: 'Australiano', preco: 20, kcal: 300, topo: 'pao-australiano-topo', basePic: 'pao-australiano-base' },
    { id: 'batata',      nome: 'Batata',     preco: 19, kcal: 285, topo: 'pao-batata-topo',      basePic: 'pao-batata-base' },
    { id: 'parmesao',    nome: 'Parmesão',   preco: 21, kcal: 320, topo: 'pao-parmesao-topo',    basePic: 'pao-parmesao-base' }
  ],
  GRUPOS: [
    { id: 'carnes',  nome: 'Carnes' },
    { id: 'queijos', nome: 'Queijos' },
    { id: 'extras',  nome: 'Extras' },
    { id: 'molhos',  nome: 'Molhos' }
  ],
  INGREDIENTES: [
    { id: 'carne',   nome: 'Carne',   grupo: 'carnes', preco: 10, kcal: 250, img: 'carne',   w: 880, th: 215, sink: 22, rot: 1.0, jx: 10 },
    { id: 'smash',   nome: 'Smash',   grupo: 'carnes', preco: 9,  kcal: 190, img: 'smash',   w: 900, th: 135, sink: 18, rot: 1.0, jx: 12 },
    { id: 'frango',  nome: 'Frango',  grupo: 'carnes', preco: 9,  kcal: 270, img: 'frango',  w: 880, th: 150, sink: 20, rot: 1.0, jx: 10 },
    { id: 'bacon',   nome: 'Bacon',   grupo: 'carnes', preco: 5,  kcal: 130, img: 'bacon',   w: 860, th: 70,  sink: 150, rot: 1.5, jx: 14 },
    { id: 'ovo',     nome: 'Ovo',     grupo: 'carnes', preco: 3,  kcal: 90,  img: 'ovo',     w: 800, th: 80,  sink: 120, rot: 1.0, jx: 12 },

    { id: 'cheddar', nome: 'Cheddar', grupo: 'queijos', preco: 4, kcal: 110, img: 'cheddar', w: 900, th: 40, base: 0.34, sink: 0, rot: 0.6, jx: 8 },
    { id: 'prato',   nome: 'Prato',   grupo: 'queijos', preco: 4, kcal: 100, img: 'prato',   w: 790, th: 36, base: 0.42, sink: 0, rot: 0.6, jx: 8 },

    { id: 'cebola_caram', nome: 'Cebola caramelizada', curto: 'Cebola caram.', grupo: 'extras', preco: 4, kcal: 60, img: 'cebola_caram', w: 800, th: 62, sink: 40, rot: 1.0, jx: 12 },
    { id: 'onion_rings',  nome: 'Onion rings', grupo: 'extras', preco: 5, kcal: 150, img: 'onion_rings', w: 780, th: 105, sink: 25, rot: 1.0, jx: 14 },
    { id: 'cebola_roxa',  nome: 'Cebola roxa', grupo: 'extras', preco: 2, kcal: 15, img: 'cebola_roxa', w: 820, th: 30, sink: 40, rot: 1.0, jx: 12 },
    { id: 'picles',       nome: 'Picles', grupo: 'extras', preco: 2, kcal: 10, img: 'picles', w: 800, th: 52, sink: 70, rot: 1.0, jx: 12 },
    { id: 'jalapeno',     nome: 'Jalapeño', grupo: 'extras', preco: 3, kcal: 12, img: 'jalapeno', w: 760, th: 58, sink: 60, rot: 1.0, jx: 12 },
    { id: 'tomate',       nome: 'Tomate', grupo: 'extras', preco: 3, kcal: 20, img: 'tomate', w: 880, th: 40, sink: 20, rot: 1.0, jx: 10 },
    { id: 'alface',       nome: 'Alface', grupo: 'extras', preco: 2, kcal: 8, img: 'alface', w: 1040, th: 85, base: 0.9, sink: 0, rot: 1.5, jx: 10 },

    { id: 'barbecue',    nome: 'Barbecue', grupo: 'molhos', preco: 3, kcal: 70, img: 'barbecue',    w: 820, th: 34, base: 0.82, sink: 0, rot: 0.8, jx: 10 },
    { id: 'molho_verde', nome: 'Molho verde', grupo: 'molhos', preco: 3, kcal: 80, img: 'molho_verde', w: 780, th: 34, base: 0.6, sink: 0, rot: 0.8, jx: 10 },
    { id: 'maionese',    nome: 'Maionese', grupo: 'molhos', preco: 2, kcal: 90, img: 'maionese',    w: 740, th: 40, base: 1, sink: 60, rot: 0.8, jx: 10 }
  ],
  PRONTOS: [
    { id: 'classico', nome: 'Clássico', frase: 'Carne, cheddar, tomate, alface e maionese. O que nunca erra.',
      pao: 'brioche', camadas: ['carne', 'cheddar', 'tomate', 'alface', 'maionese'] },
    { id: 'duplo-bacon', nome: 'Duplo Bacon', frase: 'Duas carnes, duas vezes cheddar, bacon crocante e barbecue.',
      pao: 'australiano', camadas: ['carne', 'cheddar', 'carne', 'cheddar', 'bacon', 'barbecue'] },
    { id: 'verde', nome: 'Verde da Casa', frase: 'Smash, queijo prato, picles e o molho verde que a casa não conta a receita.',
      pao: 'batata', camadas: ['smash', 'prato', 'picles', 'cebola_roxa', 'molho_verde', 'alface'] },
    { id: 'crocante', nome: 'Crocante', frase: 'Frango empanado, onion rings, jalapeño e parmesão derretendo no pão.',
      pao: 'parmesao', camadas: ['frango', 'cheddar', 'onion_rings', 'jalapeno', 'maionese'] }
  ]
};
