/* =========================================================
   China in Box — conceito · dados centralizados
   Campanha: Bowls Colecionáveis · Mistérios do Zodíaco.
   Para mudar o valor do Bowl Colecionável, altere SÓ PRECO_BOWL.
   (R$ 15,90 é provisório: o cliente ainda não passou preço nem mecânica.)
   ========================================================= */
window.CIB = {
  PRECO_BOWL: 15.90,
  CUPOM: 'MATEUS20',
  COLECAO_KEY: 'cib-bowls',

  /* os textos descrevem só o que está na arte oficial de cada bowl */
  bowls: [
    { id: 'cabra', nome: 'Cabra', img: 'assets/img/bowls/cabra.webp', frase: 'Chifres em espiral entre nuvens e flores.',
      texto: 'A cabra olha de frente, com chifres em espiral e um topete em chamas, cercada por nuvens e pequenas flores.',
      tracos: ['Chifres em espiral', 'Topete em chamas', 'Nuvens', 'Flores'] },
    { id: 'paixao', nome: 'Paixão', img: 'assets/img/bowls/paixao.webp', frase: 'O dragão que surge entre fogo e nuvens.',
      texto: 'Um dragão de frente, com escamas vermelhas e longos bigodes, enrolado entre labaredas e nuvens.',
      tracos: ['Dragão', 'Escamas vermelhas', 'Labaredas', 'Nuvens'] },
    { id: 'prosperidade', nome: 'Prosperidade', img: 'assets/img/bowls/prosperidade.webp', frase: 'A roda do zodíaco no centro do bowl.',
      texto: 'Os doze animais do zodíaco chinês formam uma roda no centro, rodeada de flores e estrelas.',
      tracos: ['Roda do zodíaco', 'Doze animais', 'Flores', 'Estrelas'] },
    { id: 'criatividade', nome: 'Criatividade', img: 'assets/img/bowls/criatividade.webp', frase: 'Uma flor que se abre entre chamas.',
      texto: 'Uma grande flor se abre no centro, com pétalas que viram chamas e pequenas flores ao redor.',
      tracos: ['Flor aberta', 'Folhas', 'Chamas', 'Estrelas'] }
  ],

  festival: [
    { id: 'china', pais: 'China', code: 'CHN', nome: 'Yakisoba Bowl Lombo Suíno', preco: 34.90,
      img: 'assets/img/fest-china.webp',
      desc: 'Macarrão oriental com carne suína marinada, legumes frescos e o clássico molho à base de shoyu.',
      fala: 'Seu passaporte para conhecer um dos grandes clássicos da culinária chinesa.' },
    { id: 'coreia', pais: 'Coreia', code: 'KOR', nome: 'Bowl Frango BBQ', preco: 38.90,
      img: 'assets/img/fest-coreia.webp',
      desc: 'Arroz gohan, sobrecoxa empanada, maionese kewpie e molho BBQ coreano, com notas adocicadas, defumadas e leve picância. Finalizado com gergelim tostado e cebolinha.',
      fala: 'Embarque nessa viagem pelos sabores da Coreia.',
      extras: ['box-g', 'box-p'] },
    { id: 'japao', pais: 'Japão', code: 'JPN', nome: 'Bowl Tóquio de Carne', preco: 40.90,
      img: 'assets/img/fest-japao.webp',
      desc: 'Arroz gohan coberto com maionese kewpie, carne marinada com cenoura e cebola em molho aromático e levemente adocicado. Finalizado com gengibre em conserva, cebolinha e alho frito.',
      fala: 'Desembarque em Tóquio: sabor intenso e levemente adocicado.' },
    { id: 'tailandia', pais: 'Tailândia', code: 'THA', nome: 'Bowl Frango Curry', preco: 38.90,
      img: 'assets/img/fest-tailandia.webp',
      desc: 'Arroz agulhinha coberto com frango marinado e vegetais frescos (brócolis e cenoura) envolvidos em um cremoso molho de curry.',
      fala: 'Última parada: os aromas da Tailândia.' }
  ],

  festivalBoxes: {
    'box-g': { nome: 'Box BBQ Coreano G', preco: 80.90, img: 'assets/img/fest-box-g.webp', pais: 'Coreia', code: 'KOR',
      desc: 'Sobrecoxa empanada coberta com molho BBQ coreano, de sabor adocicado, defumado e levemente picante. Finalizada com gergelim tostado e cebolinha.' },
    'box-p': { nome: 'Box BBQ Coreano P', preco: 52.90, img: 'assets/img/fest-box-p.webp', pais: 'Coreia', code: 'KOR',
      desc: 'Sobrecoxa empanada coberta com molho BBQ coreano, de sabor adocicado, defumado e levemente picante. Finalizada com gergelim tostado e cebolinha.' }
  },

  /* cat: arroz | macarrao ; prot: frango | carne | camarao | lombo */
  delicias: [
    { nome: 'China Bowl Orange Chicken', preco: 34.90, aPartir: true, cat: 'arroz', prot: ['frango'], img: 'assets/img/del-orange.webp', tag: 'Lançamento',
      desc: 'Yakimeshi coberto com pedaços de frango desossados, envoltos em molho de laranja agridoce e gergelim.' },
    { nome: 'Macarrão Oriental Taiwan', preco: 34.90, aPartir: true, cat: 'macarrao', prot: ['lombo', 'frango'], img: 'assets/img/del-taiwan.webp',
      desc: 'Macarrão com molho à base de shoyu, coberto com pedaços de lombo crispy ou frango crispy e cebolinha picada. (400 a 500 g aprox.)' },
    { nome: 'Macarrão Oriental Xian', preco: 30.90, cat: 'macarrao', prot: ['frango'], img: 'assets/img/del-xian.webp',
      desc: 'Macarrão com molho à base de shoyu, cubos de frango e legumes desfiados (cenoura e repolho). (400 g aprox.)' },
    { nome: 'Yakisoba Bowl Clássico', preco: 36.90, cat: 'macarrao', prot: ['carne', 'frango'], img: 'assets/img/del-yakiclassico.webp', tag: 'Carro-chefe',
      desc: 'Nosso macarrão oriental em um novo formato, com carne, frango, legumes frescos (cenoura, brócolis, acelga, repolho) e cogumelos, finalizado com molho à base de shoyu. (370 g aprox.)' },
    { nome: 'China Bowl Camarão Crispy', preco: 36.90, cat: 'arroz', prot: ['camarao'], img: 'assets/img/del-camarao.webp',
      desc: 'Yakimeshi coberto com camarões empanados crocantes, salpicados com cebolinha. O molho é você quem escolhe: tarê ou agridoce. (290 g aprox.)' },
    { nome: 'China Bowl Carne com Legumes', preco: 36.90, cat: 'arroz', prot: ['carne'], img: 'assets/img/del-carnelegumes.webp',
      desc: 'Yakimeshi coberto com fatias de carne, legumes (acelga, brócolis, cebola, cenoura, pimentão, repolho) e champignons, com molho à base de shoyu e alho. (380 g aprox.)' },
    { nome: 'China Bowl Carne com Brócolis', preco: 38.90, cat: 'arroz', prot: ['carne'], img: 'assets/img/del-carnebrocolis.webp',
      desc: 'Yakimeshi coberto com fatias de carne, champignons e brócolis, servido com molho à base de shoyu e alho. (350 g aprox.)' },
    { nome: 'China Bowl Carne com Batata', preco: 38.90, cat: 'arroz', prot: ['carne'], img: 'assets/img/del-carnebatata.webp',
      desc: 'Yakimeshi coberto com fatias de carne, batata palito e cebolinha, com nosso molho exclusivo à base de shoyu, gengibre e alho. (380 g aprox.)' },
    { nome: 'China Bowl Frango Crispy', preco: 36.90, cat: 'arroz', prot: ['frango'], img: 'assets/img/del-frangocrispy.webp', small: true,
      desc: 'Yakimeshi coberto de pedaços de frango empanados com camada crocante, salpicado com cebolinha.' },
    { nome: 'China Bowl Frango Agridoce', preco: 37.90, cat: 'arroz', prot: ['frango'], img: 'assets/img/del-agridoce.webp',
      desc: 'Yakimeshi coberto com pedaços de frango empanados, servidos com abacaxi, cebola, pimentão e molho agridoce. (370 g aprox.)' },
    { nome: 'Bowl Frango Tarê', preco: 36.90, cat: 'arroz', prot: ['frango'], img: 'assets/img/del-tare.webp',
      desc: 'Yakimeshi coberto com pedaços de frango desossado, servido com molho tarê à base de gengibre e cebolinha picada. (370 g aprox.)' },
    { nome: 'Bowl Frango Xadrez', preco: 37.90, cat: 'arroz', prot: ['frango'], img: 'assets/img/del-xadrez.webp',
      desc: 'Yakimeshi coberto com pedaços de frango, cebola, pimentões e amendoim, com nosso molho exclusivo à base de shoyu. (330 g aprox.)' }
  ],

  yakisoba: { nome: 'Yakisoba Bowl Clássico', preco: 36.90, peso: '370 g aprox.',
    ingredientes: ['Macarrão oriental', 'Carne', 'Frango', 'Cenoura', 'Brócolis', 'Acelga', 'Repolho', 'Cogumelos', 'Molho à base de shoyu'] }
};

window.CIB.brl = v => 'R$ ' + v.toFixed(2).replace('.', ',');
