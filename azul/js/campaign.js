// Camada de campanha: fotos geradas por IA (ver README) para destino, abertura e chegada.
const I = n => `img/${n}.webp`;
const NE = ['REC', 'SSA', 'FOR', 'NAT', 'MCZ', 'AJU', 'JPA', 'SLZ', 'THE', 'BPS', 'FEN', 'JJD', 'PMW', 'MCP', 'BVB'];
const MAP = { GIG: ['rio', '#1f8fd0'], IGU: ['foz', '#2aa0b8'], FLL: ['orlando', '#1e9bd7'], MCO: ['orlando', '#1e9bd7'], LIS: ['lisboa', '#2f7fc1'], OPO: ['porto', '#2b6cb0'], MAD: ['madri', '#3a86d4'], EZE: ['buenos-aires', '#3d7fc4'], BRC: ['buenos-aires', '#3d7fc4'], MDZ: ['buenos-aires', '#3d7fc4'], CUR: ['curacao', '#19b3c6'] };
export function campaignFor(p) {
  const m = MAP[p.code] || (NE.includes(p.code) ? ['praia-nordeste', '#12b5c9'] : ['mar-turquesa', '#1fa6c4']);
  return { img: I(m[0]), hex: m[1] };
}
export const HERO = [I('hero-casal'), I('hero-familia')];
export const END = [I('reencontro-abraco'), I('reencontro-familia')];
export const SEA = I('mar-turquesa'), CABIN = I('cabine-espaco-azul'), SKY = I('ceu-cauda');
export function preload(list) { list.forEach(s => { const i = new Image(); i.src = s; }); }
