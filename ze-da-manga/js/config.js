// Configuração do conceito: preços, ingredientes, combos. Valores conceito (ver NICHO.md).
export const CONFIG = {
  // Número com DDI+DDD (ex.: "5511999999999"). Vazio: o link abre o WhatsApp para o cliente escolher o contato.
  whatsappNumber: '',
  moeda: 'R$'
};

export const SIZES = {
  P: { id: 'P', nome: 'Pequeno', ml: 300, g: '180 g', preco: 18.9, mult: 0.8, strips: 28, altura: 2.25, rBase: 0.86, rTopo: 1.12 },
  M: { id: 'M', nome: 'Médio', ml: 500, g: '300 g', preco: 27.9, mult: 1, strips: 40, altura: 2.7, rBase: 1.0, rTopo: 1.38 },
  G: { id: 'G', nome: 'Grande', ml: 700, g: '420 g', preco: 36.9, mult: 1.2, strips: 54, altura: 3.1, rBase: 1.14, rTopo: 1.6 }
};

// skin: gradiente da casca (haste, corpo, ponta); flesh: polpa
export const MANGAS = [
  {
    id: 'verde', hue: [0.88, 0.8, 0, 1], nome: 'Verde crocante', extra: 0,
    skin: { a: '#8DB43A', b: '#6E9A2A', c: '#A3BF45', blush: null, dots: '#D8E08A' },
    flesh: { a: '#F4E465', b: '#E6C93A' },
    sabor: 'Azedinha e refrescante', textura: 'Bem crocante, estala na mordida', ponto: 'De vez, bem firme',
    dica: 'A queridinha para temperar com sal, limão e pimenta.'
  },
  {
    id: 'palmer', hue: [0, 0.9, 0, 1], nome: 'Palmer', extra: 3,
    skin: { a: '#C9B53A', b: '#B23B3A', c: '#7C2A48', blush: '#A82E45', dots: '#F2E7A6' },
    flesh: { a: '#FFC430', b: '#F7A01A' },
    sabor: 'Doce e suave', textura: 'Firme e quase sem fibra', ponto: 'Meio de vez',
    dica: 'Polpa grande e lisa, boa para tirinhas bonitas.'
  },
  {
    id: 'tommy', hue: [0, 1, 0, 1], nome: 'Tommy', extra: 1,
    skin: { a: '#C8B53C', b: '#D9582E', c: '#9A2E34', blush: '#D2442C', dots: '#F6E9A8' },
    flesh: { a: '#FFB62A', b: '#F58E16' },
    sabor: 'Equilibrada, doce com um toque ácido', textura: 'Firme, com pouca fibra', ponto: 'Meio de vez',
    dica: 'Aguenta bem calda e tempero sem desmanchar.'
  },
  {
    id: 'espada', hue: [0.45, 1.0, 0, 1], nome: 'Espada', extra: 2,
    skin: { a: '#A8BE3C', b: '#C9C83E', c: '#D9A83A', blush: null, dots: '#EDEFA2' },
    flesh: { a: '#FFBE2E', b: '#F7981A' },
    sabor: 'Doce, perfumada e marcante', textura: 'Macia, com mais fibra', ponto: 'De vez para madura',
    dica: 'Sabor de manga de quintal, a mais perfumada.'
  }
];

// Caldas: color = cor da calda; op = opacidade; preco base (M)
export const CALDAS = [
  { id: 'ze', nome: 'Calda do Zé', desc: 'A laranjinha da casa', cor: '#F28A1E', op: 0.74, preco: 3.5 },
  { id: 'condensado', nome: 'Leite condensado', desc: 'Cremoso e doce', cor: '#FFF1CC', op: 0.9, preco: 5 },
  { id: 'chamoy', nome: 'Chamoy', desc: 'Azedinho e picante', cor: '#C23A2C', op: 0.8, preco: 5 },
  { id: 'mel', nome: 'Mel', desc: 'Dourado e fino', cor: '#EDA21B', op: 0.72, preco: 4 },
  { id: 'doceleite', nome: 'Doce de leite', desc: 'Caramelo cremoso', cor: '#B5702A', op: 0.9, preco: 5.5 },
  { id: 'limao', nome: 'Limão espremido', desc: 'Incluso, bem fresquinho', cor: '#DCEB6A', op: 0.42, preco: 0 },
  { id: 'pimenta', nome: 'Molho de pimenta', desc: 'Pede um lencinho', cor: '#D2281C', op: 0.84, preco: 4.5 }
];

// Temperos em pó: cor principal + cor secundária das partículas
export const TEMPEROS = [
  { id: 'mangaTemp', nome: 'Tempero de manga', desc: 'Sal, limão e pimenta', cor: '#E85A2C', cor2: '#F2B63A', preco: 1.5 },
  { id: 'tajin', nome: 'Tajín', desc: 'Clássico mexicano', cor: '#D8421E', cor2: '#7FA52C', preco: 1.5 },
  { id: 'sal', nome: 'Sal', desc: 'Incluso', cor: '#FFFFFF', cor2: '#EDEFF2', preco: 0 },
  { id: 'lemon', nome: 'Lemon pepper', desc: 'Limão com pimenta', cor: '#F0D23A', cor2: '#3A2A1A', preco: 1.5 },
  { id: 'paprica', nome: 'Páprica picante', desc: 'Defumada, vermelha', cor: '#C7341C', cor2: '#E0551F', preco: 1.5 },
  { id: 'calabresa', nome: 'Pimenta calabresa', desc: 'Flocos de fogo', cor: '#C41E18', cor2: '#E8741E', preco: 1.5 },
  { id: 'salgrosso', nome: 'Sal grosso', desc: 'Cristais crocantes', cor: '#F4F4F2', cor2: '#D9DEE4', preco: 1.5 },
  { id: 'acucar', nome: 'Açúcar', desc: 'Incluso, brilhante', cor: '#FFF8EA', cor2: '#FFFFFF', preco: 0 },
  { id: 'pretinha', nome: 'Pimenta preta', desc: 'Moída na hora', cor: '#2B1E16', cor2: '#4A3A2C', preco: 1.5 }
];

// Coberturas crocantes
export const COBERTURAS = [
  { id: 'coco', nome: 'Coco ralado', desc: 'Branquinho e doce', tipo: 'flake', cores: ['#FFFDF4', '#FBF3DC'], preco: 3 },
  { id: 'granola', nome: 'Granola', desc: 'Aveia e mel', tipo: 'chunk', cores: ['#C98A3C', '#B2722A', '#DDA959'], preco: 3 },
  { id: 'pacoca', nome: 'Paçoca', desc: 'Farelo de amendoim', tipo: 'crumb', cores: ['#C79A62', '#B58450', '#D8B07A'], preco: 3 },
  { id: 'farofa', nome: 'Farofa de amendoim', desc: 'Crocante e salgadinha', tipo: 'crumb', cores: ['#D9B26C', '#C69A52', '#E6C487'], preco: 3 },
  { id: 'granulado', nome: 'Granulado', desc: 'Colorido de festa', tipo: 'sprinkle', cores: ['#E83A4A', '#FFD23F', '#3AA6E8', '#4DC26B', '#fff', '#8C4AD8'], preco: 2.5 },
  { id: 'balinhas', nome: 'Balinhas', desc: 'Azedinhas coloridas', tipo: 'gummy', cores: ['#E8344A', '#F5A31E', '#4DC26B', '#B054E8', '#FFE03A'], preco: 2.5 }
];

export const AMOUNTS = [
  { id: 1, nome: 'Pouco', extra: 0 },
  { id: 2, nome: 'Médio', extra: 0 },
  { id: 3, nome: 'Muito', extra: 1 }
];

// Combos "Zé escolhe"
export const COMBOS = [
  { id: 'classico', nome: 'Clássico do Zé', frase: 'O que fez a fama da barraca', manga: 'verde', size: 'M',
    caldas: { ze: 2, limao: 3 }, temperos: { mangaTemp: 3, lemon: 2, paprica: 2 }, coberturas: {} },
  { id: 'mexicana', nome: 'Mexicana', frase: 'Chamoy e Tajín, sem medo', manga: 'tommy', size: 'M',
    caldas: { chamoy: 3, limao: 2 }, temperos: { tajin: 3, calabresa: 1, salgrosso: 1 }, coberturas: {} },
  { id: 'doceleite', nome: 'Doce de leite com paçoca', frase: 'Pra quem gosta de colher', manga: 'palmer', size: 'M',
    caldas: { doceleite: 3, condensado: 1 }, temperos: { acucar: 2 }, coberturas: { pacoca: 3, coco: 1 } },
  { id: 'forte', nome: 'Pimenta forte', frase: 'Avisa a família', manga: 'verde', size: 'M',
    caldas: { pimenta: 3, limao: 2 }, temperos: { paprica: 3, calabresa: 3, pretinha: 1, salgrosso: 1 }, coberturas: {} },
  { id: 'neve', nome: 'Neve Tropical', frase: 'Condensado, limão e coco', manga: 'espada', size: 'M',
    caldas: { condensado: 3, limao: 2 }, temperos: { sal: 1 }, coberturas: { coco: 3 } },
  { id: 'festa', nome: 'Festa no pote', frase: 'Crocância em dobro', manga: 'palmer', size: 'G',
    caldas: { mel: 2, condensado: 2 }, temperos: { acucar: 2 }, coberturas: { granola: 2, granulado: 3, balinhas: 2 } }
];

export const FALAS = {
  intro: ['Chega mais! Hoje o Zé monta a sua manga do jeito que você quiser.', 'Fruta fresquinha, tempero na mão. Bora?'],
  manga: ['Olha que beleza! Escolhe a manga do dia.', 'A verde é crocante, a Palmer é docinha.'],
  descascar: ['Arrasta o descascador na manga. Pode caprichar!', 'Isso! A casca vai caindo.', 'Só mais um pouquinho.'],
  descascada: ['Pelada e linda! Agora é a faca.'],
  cortar: ['Passa a faca de cima a baixo em cada linha pontilhada.', 'Tchec! Mais uma.', 'Quase lá, mantém o caroço.'],
  cortada: ['Tirinhas perfeitas. Já vou pegar o pote!'],
  pote: ['Escolhe o tamanho e deixa o pote com a sua cara.', 'Escreve um nome bonito no rótulo.'],
  montar: ['Agora vem o melhor: calda, tempero e crocância.', 'Pode pesar a mão, o Zé não julga.', 'Ui, isso vai ficar bom!'],
  resumo: ['Pote fechado! Confere o pedido e manda ver.'],
  pedido: ['Pedido anotado! Obrigado, freguês.']
};
