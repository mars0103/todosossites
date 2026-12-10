/* Conceito McDonald's: dados do montador e do cardápio.
   Unidades: a pilha usa uma coluna de 487 (mesma lógica do conceito anterior).
   w      largura da camada nessa escala
   sink   quanto a base da imagem afunda abaixo do topo atual da pilha
   rise   da base da imagem até o novo topo da pilha
   rot, jx  rotação (graus) e deslocamento horizontal aleatórios máximos
   Preços do montador são ILUSTRATIVOS. Descrições e calorias do cardápio vêm do
   site oficial mcdonalds.com.br (páginas de produto registradas em 2025 e 2026). */
window.MC = {
  PAO: { id: 'pao', nome: 'Pão com gergelim', preco: 8,
    base: { img: 'l/paobase', w: 386, rise: 78 },
    topo: { img: 'l/paosup', w: 384, h: 121, sink: 20 } },
  ING: [
    { id: 'carne',   nome: 'Carne 100% bovina',  curto: 'Carne',    preco: 6,   img: 'l/carne',   w: 384, sink: 12, rise: 52, rot: .8,  jx: 5 },
    { id: 'queijo',  nome: 'Queijo cheddar',     curto: 'Queijo',   preco: 2,   img: 'l/queijo',  w: 408, sink: 66, rise: 80, rot: .6,  jx: 4 },
    { id: 'molho',   nome: 'Molho especial',     curto: 'Molho',    preco: 1.5, img: 'l/molho',   w: 378, sink: 30, rise: 55, rot: .6,  jx: 5 },
    { id: 'alface',  nome: 'Alface americana',   curto: 'Alface',   preco: 1,   img: 'l/alface',  w: 414, sink: 44, rise: 76, rot: 1.2, jx: 7 },
    { id: 'picles',  nome: 'Picles',             curto: 'Picles',   preco: 1,   img: 'l/picles',  w: 366, sink: 24, rise: 34, rot: 1,   jx: 7 },
    { id: 'cebola',  nome: 'Cebola',             curto: 'Cebola',   preco: 1,   img: 'l/cebola',  w: 362, sink: 36, rise: 42, rot: 1,   jx: 8 },
    { id: 'paomeio', nome: 'Pão do meio',        curto: 'Pão meio', preco: 2,   img: 'l/paomeio', w: 380, sink: 14, rise: 70, rot: .5,  jx: 3 },
    { id: 'bacon',   nome: 'Bacon',              curto: 'Bacon',    preco: 3.5, img: 'l/bacon',   w: 408, sink: 30, rise: 50, rot: 1.4, jx: 8 },
    { id: 'tomate',  nome: 'Tomate',             curto: 'Tomate',   preco: 1.5, img: 'l/tomate',  w: 378, sink: 22, rise: 42, rot: .8,  jx: 6 },
    { id: 'ketmos',  nome: 'Ketchup e mostarda', curto: 'Ketchup',  preco: .5,  img: 'l/ketmos',  w: 350, sink: 44, rise: 46, rot: 1,   jx: 5 }
  ],
  MAX: 14,
  PRONTOS: [
    { id: 'bigmac', nome: 'Jeito Big Mac', lanche: 'Do jeito Big Mac', frase: 'Duas carnes, alface, queijo, molho especial, cebola, picles e pão com gergelim.',
      camadas: ['molho', 'cebola', 'alface', 'queijo', 'carne', 'paomeio', 'molho', 'cebola', 'alface', 'picles', 'carne'] },
    { id: 'quarterao', nome: 'Jeito Quarterão', lanche: 'Do jeito Quarterão', frase: 'Carne, queijo, picles, cebola, ketchup e mostarda.',
      camadas: ['queijo', 'carne', 'queijo', 'picles', 'cebola', 'ketmos'] },
    { id: 'bacon', nome: 'Bacon e salada', lanche: 'Méqui Bacon e Salada', frase: 'Carne, queijo, bacon, cebola, tomate, alface, ketchup e mostarda.',
      camadas: ['ketmos', 'carne', 'queijo', 'bacon', 'cebola', 'tomate', 'alface'] },
    { id: 'cheese', nome: 'Cheeseburger', lanche: 'Do jeito Cheeseburger', frase: 'Carne, queijo, cebola, picles, ketchup e mostarda.',
      camadas: ['carne', 'queijo', 'cebola', 'picles', 'ketmos'] }
  ],
  MENU: [
    { id: 'bigmac',    nome: 'Big Mac',                 img: 'bigmac',    kcal: 499, frase: 'Dois hambúrgueres (100% carne bovina), alface americana, queijo processado sabor cheddar, molho especial, cebola, picles e pão com gergelim.' },
    { id: 'quarterao', nome: 'Quarterão com Queijo',    img: 'quarterao', kcal: 566, frase: 'Um hambúrguer (100% carne bovina), queijo processado sabor cheddar, picles, cebola, ketchup, mostarda e pão com gergelim.' },
    { id: 'mcchicken', nome: 'McChicken',               img: 'mcchicken', kcal: 403, frase: 'Empanado com frango, maionese, alface americana e pão com gergelim.' },
    { id: 'cheddar',   nome: 'Cheddar McMelt',          img: 'cheddar',   kcal: 509, frase: 'Um hambúrguer (100% carne bovina), molho lácteo com queijo tipo cheddar, cebola ao molho shoyu e pão escuro com gergelim.' },
    { id: 'duploq',    nome: 'Duplo Quarterão',         img: 'duploq',    kcal: 836, frase: 'Dois hambúrgueres (carne 100% bovina), mostarda, ketchup, cebola, queijo processado sabor cheddar e pão com gergelim.' },
    { id: 'mccrispy',  nome: 'McCrispy Chicken Deluxe', img: 'mccrispy',  kcal: 593, frase: 'Pão tipo brioche com batata, carne 100% de peito de frango temperada e empanada, maionese, alface americana e tomate.' }
  ]
};
