// Conceito sem vínculo oficial com a Gillette. Nomes e características baseados em gillette.com.br.
const SITE = 'https://www.gillette.com.br/pt-br/produtos/';

export const STYLES = [
  { id: 'cheia', nome: 'Barba cheia', desc: 'Bochechas, queixo e pescoço', n: 21000 },
  { id: 'cavanhaque', nome: 'Cavanhaque', desc: 'Queixo e bigode', n: 8500 },
  { id: 'bigode', nome: 'Bigode', desc: 'Só acima do lábio', n: 5200 },
  { id: 'costeletas', nome: 'Costeletas', desc: 'Pontudas e longas', n: 6200 },
  { id: 'sombra', nome: 'Sombra de 3 dias', desc: 'Curtinha, por toda parte', n: 26000 }
];

// eff: quanto cada passada reduz o comprimento restante; floor: o mais rente que chega (1 = 10 cm no modelo, 0.01 = 1 mm)
// irr: fator de irritação (menor = mais gentil); w: largura do cabeçote no modelo
export const RAZORS = [
  {
    id: 'mach3', nome: 'Gillette MACH3', linha: 'MACH3', lam: 3, rente: 3, conforto: 3, eff: 0.72, floor: 0.0050, irr: 1.0, w: 0.36,
    resumo: 'Três lâminas afiadas, fita lubrificante e dez microtensores que protegem a pele.',
    pontos: ['Três lâminas, mais fortes que aço', 'Dez microtensores esticam a pele antes da lâmina', 'Cabo premium equilibrado'],
    img: 'img/mach3.png', url: SITE + 'aparelhos-de-barbear/aparelho-de-barbear-mach3'
  },
  {
    id: 'carbono', nome: 'Gillette MACH3 Carbono', linha: 'MACH3 Carbono', lam: 3, rente: 3, conforto: 3, eff: 0.74, floor: 0.0050, irr: 0.92, w: 0.36,
    resumo: 'Fita lubrificante com carvão ativado, para um barbear que remove impurezas da pele.',
    pontos: ['Carvão ativado na fita lubrificante', 'A melhor fita lubrificante de MACH3', 'Refis compatíveis com os cabos MACH3'],
    img: 'img/carbono-b.png', url: SITE + 'aparelhos-de-barbear/mach3-carbono'
  },
  {
    id: 'fusion5', nome: 'Gillette Fusion5', linha: 'Fusion5', lam: 5, rente: 5, conforto: 4, eff: 0.9, floor: 0.0, irr: 0.78, w: 0.38,
    resumo: 'Cinco lâminas com espaçamento menor, para reduzir a pressão e deixar o barbear mais rente.',
    pontos: ['Tecnologia de 5 lâminas', 'Protetor com microtensores', 'Aparador de precisão para costeletas e bigode'],
    img: 'img/fusion5.png', url: SITE + 'aparelhos-de-barbear/aparelho-de-barbear-fusion5'
  },
  {
    id: 'presto', nome: 'Gillette Prestobarba3', linha: 'Prestobarba3', lam: 3, rente: 2, conforto: 3, eff: 0.52, floor: 0.0095, irr: 1.08, w: 0.33,
    resumo: 'Descartável de 3 lâminas, confortável até a 10ª barba, com fita lubrificante que se ativa com a água.',
    pontos: ['3 lâminas alinhadas progressivamente', 'Fita lubrificante ativada pela água', 'Desenho aberto para enxágue mais fácil'],
    img: 'img/presto-a.png', url: SITE + 'aparelhos-descartaveis'
  }
];

export const STYLER = {
  id: 'styler', nome: 'Gillette Styler 3 em 1', img: 'img/styler.png', url: SITE + 'styler/aparador-multifuncional-gillette-styler',
  resumo: 'Aparador multifuncional com três pentes (2, 4 e 6 mm), lâmina de precisão e refis Fusion5 ProGlide.',
  pontos: ['Quatro níveis de corte', 'Lâmina de precisão para linhas definidas', 'À prova d’água, seguro no chuveiro']
};

export const COMBS = [
  { id: 'c2', nome: '2 mm', len: 0.02, w: 0.30 },
  { id: 'c4', nome: '4 mm', len: 0.04, w: 0.30 },
  { id: 'c6', nome: '6 mm', len: 0.06, w: 0.30 },
  { id: 'pr', nome: 'Precisão', len: 0.003, w: 0.09 }
];

// tint: cor da espuma; body: densidade/volume; slip: deslize (reduz atrito); soothe: conforto
export const FOAMS = [
  {
    id: 'carbono', nome: 'Espuma Gillette Carbono', tipo: 'Espuma', tint: [0.90, 0.92, 0.96], vol: 1.0, comfort: 1.0,
    nota: 'Suaviza os pelos e dá sensação de limpeza profunda.', img: 'img/espuma-carbono.png', can: 'img/can-espuma-carbono.png',
    url: SITE + 'geis-e-espumas-de-barbear'
  },
  {
    id: 'fusion', nome: 'Gel Fusion ProGlide Hidratante', tipo: 'Gel', tint: [0.86, 0.93, 1.0], vol: 0.92, comfort: 1.12,
    nota: 'Gel hidratante para deslizar melhor com o Fusion5.', img: 'img/gel-fusion.png', can: 'img/can-gel-fusion.png',
    url: SITE + 'geis-e-espumas-de-barbear'
  },
  {
    id: 'mach3', nome: 'Gel MACH3 Extra Comfort', tipo: 'Gel', tint: [0.84, 0.94, 0.99], vol: 0.95, comfort: 1.1,
    nota: 'Gel pensado para o conforto do barbear com o MACH3.', img: 'img/gel-mach3.png', can: 'img/can-gel-mach3.png',
    url: SITE + 'geis-e-espumas-de-barbear'
  },
  {
    id: 'sens', nome: 'Espuma Gillette Sensitive', tipo: 'Espuma', tint: [0.97, 0.97, 0.98], vol: 1.05, comfort: 1.18,
    nota: 'Espuma para pele sensível, proteção contra a irritação.', img: 'img/espuma-sens.png', can: 'img/can-espuma-sens.png',
    url: SITE + 'geis-e-espumas-de-barbear'
  }
];

export const TIPS = {
  intro: 'Academia de Barbear: pele limpa e úmida deixa o pelo mais macio para o corte.',
  foamStart: 'Espalhe a espuma por bochechas, queixo e pescoço. Segure e arraste.',
  foamMore: 'Cubra tudo, inclusive embaixo do queixo. Falta um pouco de espuma.',
  foamOk: 'Cobertura boa! Agora é só barbear.',
  dry: 'Sem espuma ou gel a lâmina atrita mais. Aplique antes de barbear.',
  against: 'Contra o pelo fica mais rente, mas pode irritar. Na primeira passada, vá a favor do pelo.',
  with: 'Boa! A favor do pelo, de cima para baixo nas bochechas, é mais confortável.',
  second: 'Mais rente? Faça uma segunda passada, agora de leve contra o pelo.',
  rinse: 'Enxágue a lâmina com frequência para ela deslizar melhor.',
  long: 'Barba longa? Apare com o Styler antes de passar o aparelho.',
  light: 'Sem apertar: deixe o peso do aparelho e as lâminas fazerem o trabalho.',
  fast: 'Devagar e em linhas curtas. Pressa gera falhas e irritação.',
  repeat: 'Muitas passadas no mesmo ponto. Reaplique espuma ou dê uma pausa.',
  clean: 'Pele quase lisa. Hora de enxaguar e finalizar.',
  towel: 'Seque com a toalha em toques leves, sem esfregar.',
  after: 'Pós-barba ajuda a deixar a pele com sensação de conforto.',
  free: 'Modo livre: use os pentes do Styler e a lâmina de precisão para desenhar o contorno.'
};

export const HAIR = { color: [0.058, 0.035, 0.024] };
