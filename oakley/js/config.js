// Conceito sem vínculo oficial com a Oakley. Nomes de produtos e especificações baseados em oakley.com/pt-br.
// Fotos dos óculos: imagens oficiais de catálogo recortadas para fins de demonstração; pertencem à Oakley.
import { MODELS as RAW } from './catalog.js';
// largura da armação em unidades de distância interpupilar (ajuste fino por modelo)
const WF = { 'radar-ev-path': 2.3, 'sutro': 2.3, 'sutro-lite': 2.3, 'encoder-strike': 2.3, 'jawbreaker': 2.35, 'eye-jacket-redux': 2.25, 'flak-2-xl': 2.3, 'half-jacket': 2.25, 'holbrook': 2.25, 'frogskins': 2.25, 'gascan': 2.25, 'fuel-cell': 2.3, 'batwolf': 2.3, 'holbrook-metal': 2.2, 'split-time': 2.2, 'wire-tap': 2.2 };
export const MODELS = RAW.map(m => ({ ...m, wf: WF[m.id] || 2.25 }));

export const SITE_URL = 'https://www.oakley.com/pt-br/product/';

export const FILTERS = [
  { id: 'todos', nome: 'Todos' },
  { id: 'espelhados', nome: 'Espelhados' },
  { id: 'esportivos', nome: 'Esportivos' },
  { id: 'casuais', nome: 'Casuais' },
  { id: 'classicos', nome: 'Clássicos' }
];

// Rostos de manequim gerados por IA (Magnific). Pupilas e bordas da cabeça medidas na imagem (px).
export const FACES = [
  { id: 'f1', nome: 'Modelo 01', src: 'img/faces/face1.webp', eyes: [[359, 475], [548, 473]], head: [208, 694] },
  { id: 'f2', nome: 'Modelo 02', src: 'img/faces/face2.webp', eyes: [[361, 452], [538, 452]], head: [243, 663] },
  { id: 'f3', nome: 'Modelo 03', src: 'img/faces/face3.webp', eyes: [[350, 465], [548, 465]], head: [221, 673] },
  { id: 'f4', nome: 'Modelo 04', src: 'img/faces/face4.webp', eyes: [[359, 485], [536, 485]], head: [238, 663] }
];

// Lentes simuladas: topo (céu), meio (horizonte) e base (chão) do reflexo + opacidade
export const LENS_PRESETS = [
  { id: 'sapphire', nome: 'Azul',     c: [[24, 74, 190], [120, 182, 255], [14, 30, 96]],  a: .97 },
  { id: 'ruby',     nome: 'Rubi',     c: [[140, 16, 36], [255, 96, 96], [70, 8, 22]],     a: .97 },
  { id: '24k',      nome: 'Ouro',     c: [[170, 112, 24], [255, 226, 140], [110, 66, 12]], a: .97 },
  { id: 'silver',   nome: 'Prata',    c: [[168, 176, 190], [250, 252, 255], [70, 76, 88]], a: .98 },
  { id: 'jade',     nome: 'Jade',     c: [[26, 128, 94], [134, 236, 192], [10, 58, 44]],  a: .97 },
  { id: 'rose',     nome: 'Rosé',     c: [[200, 98, 122], [255, 196, 206], [104, 40, 60]], a: .96 },
  { id: 'violet',   nome: 'Violeta',  c: [[98, 58, 178], [190, 150, 255], [38, 20, 92]],  a: .96 },
  { id: 'torch',    nome: 'Laranja',  c: [[206, 70, 12], [255, 184, 84], [96, 34, 8]],    a: .96 },
  { id: 'black',    nome: 'Black',    c: [[22, 22, 26], [112, 118, 130], [6, 6, 8]],      a: .98 },
  { id: 'smoke',    nome: 'Fumê',     c: [[40, 40, 44], [92, 92, 98], [20, 20, 22]],      a: .82 },
  { id: 'clear',    nome: 'Incolor',  c: [[190, 200, 214], [240, 246, 255], [150, 160, 176]], a: .22 }
];

export const FRAME_PRESETS = [
  { id: 'black',    nome: 'Preto',     hex: '#16161a' },
  { id: 'graphite', nome: 'Grafite',   hex: '#4a4d55' },
  { id: 'white',    nome: 'Branco',    hex: '#f1f1ee' },
  { id: 'volt',     nome: 'Amarelo',   hex: '#ffe500' },
  { id: 'orange',   nome: 'Laranja',   hex: '#ff6a13' },
  { id: 'red',      nome: 'Vermelho',  hex: '#d3202d' },
  { id: 'blue',     nome: 'Azul',      hex: '#1f55e0' },
  { id: 'green',    nome: 'Verde',     hex: '#1f8a53' }
];
