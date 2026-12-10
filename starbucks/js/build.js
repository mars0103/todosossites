// Montagem livre: ingrediente por ingrediente. Preços de referência vêm do cardápio oficial (starbucks.com.br).
import { MENU } from './menu.js';

export const SIZES = [{ k: 'tall', nome: 'Tall', ml: 300 }, { k: 'grande', nome: 'Grande', ml: 400 }, { k: 'venti', nome: 'Venti', ml: 500 }];
export const SZ_T = { tall: 0, grande: .5, venti: 1 };
export const TEMPS = [
  { id: 'gelado', nome: 'Gelado', sub: 'Copo transparente com gelo' },
  { id: 'quente', nome: 'Quente', sub: 'Copo de papel com manga' },
  { id: 'batido', nome: 'Batido', sub: 'Estilo Frappuccino' }
];
export const BASES = [
  { id: 'espresso', nome: 'Espresso', sub: 'Dose de café', t: ['quente', 'gelado'], col: '#2E170C', milk: true },
  { id: 'coldbrew', nome: 'Cold Brew', sub: 'Infusão de 20h', t: ['gelado'], col: '#241209', milk: true },
  { id: 'cafe', nome: 'Base café', sub: 'Frappuccino Roast', t: ['batido'], col: '#B98A5E', milk: true },
  { id: 'creme', nome: 'Base creme', sub: 'Sem café', t: ['batido'], col: '#F1E6CF', milk: true },
  { id: 'cha-preto', nome: 'Chá preto', sub: 'Clássico', t: ['quente', 'gelado'], col: '#B96A2C', milk: false },
  { id: 'cha-verde', nome: 'Chá verde', sub: 'Leve', t: ['quente', 'gelado'], col: '#C7D27E', milk: false },
  { id: 'chai', nome: 'Chai', sub: 'Especiarias', t: ['quente', 'gelado', 'batido'], col: '#C4915A', milk: true },
  { id: 'matcha', nome: 'Matcha', sub: 'Chá verde em pó', t: ['quente', 'gelado', 'batido'], col: '#A5BE6A', milk: true, needMilk: true },
  { id: 'chocolate', nome: 'Chocolate', sub: 'Calda de chocolate', t: ['quente', 'gelado', 'batido'], col: '#5B3322', milk: true, needMilk: true },
  { id: 'ref-morango', nome: 'Refresher de Morango', sub: 'Extrato de café verde', t: ['gelado'], col: '#F2566E', milk: false, ref: true },
  { id: 'ref-pitaya', nome: 'Refresher de Pitaya', sub: 'Extrato de café verde', t: ['gelado'], col: '#E8478F', milk: false, ref: true },
  { id: 'ref-frutas', nome: 'Refresher de Frutas Vermelhas', sub: 'Extrato de café verde', t: ['gelado'], col: '#C2315A', milk: false, ref: true }
];
export const MILKS = [
  { n: 'Leite Integral', p: 0, c: '#F6EEDE' }, { n: 'Leite Desnatado', p: 0, c: '#F8F2E6' }, { n: 'Leite Zero Lactose', p: 0, c: '#F6EEDE' },
  { n: 'Leite de Aveia', p: 2.9, c: '#EADBB9' }, { n: 'Leite Vegetal de Amêndoas', p: 5.5, c: '#EFE1C6' },
  { n: 'Leite Vegetal de Coco com Castanha', p: 5.5, c: '#F4EBD9' }, { n: 'Leite Proteico (19g de proteína)', p: 9.9, c: '#F3EADA' }
];
export const SYRUPS = [
  { id: 'baunilha', n: 'Essência de Baunilha', c: '#EBD9AE', p: 4.9 }, { id: 'baunilha0', n: 'Baunilha sem Açúcar', c: '#EBDDB4', p: 4.9 },
  { id: 'caramelo', n: 'Essência de Caramelo', c: '#C47A1E', p: 4.9 }, { id: 'avela', n: 'Essência de Avelã', c: '#9A6A3A', p: 4.9 },
  { id: 'mocha', n: 'Xarope de Mocha', c: '#3A1C0F', p: 4.9 }, { id: 'mochabranco', n: 'Xarope de Mocha Branco', c: '#F0E2C4', p: 4.9 },
  { id: 'canela', n: 'Xarope de Canela', c: '#B5703A', p: 4.9 }, { id: 'morango', n: 'Xarope de Morango', c: '#D8264D', p: 4.9 },
  { id: 'doceleite', n: 'Base de Doce de leite', c: '#B9722D', p: 4.9 }
];
export const WALLS = [{ id: 'caramelo', n: 'Cobertura de Caramelo', c: '#C8761A', p: 4.9 }, { id: 'chocolate', n: 'Cobertura de Chocolate', c: '#3A1C0F', p: 4.9 }];
export const TOPS = [{ id: 'granulado', n: 'Granulado de Chocolate', p: 4.9 }, { id: 'chip', n: 'Choco chip', p: 4.9 }, { id: 'biscoito', n: 'Biscoito esfarelado por cima', p: null }, { id: 'biscoitoFundo', n: 'Biscoito no fundo do copo', p: null }];
export const FOAMS = [{ id: 'creme', n: 'Creme', col: '#EFE3C8', col2: '#FBF3E0' }, { id: 'caramelo', n: 'Caramelo', col: '#C98848', col2: '#DFA462' }, { id: 'cacau', n: 'Cacau', col: '#6B4631', col2: '#86593F' }];
export const SHOT_P = 4.9;

export function newB() { return { temp: 'gelado', base: null, size: 'grande', milk: null, limonada: false, ice: true, shots: 1, syr: {}, wall: null, cream: 0, creamTouched: false, foam: null, drz: {}, tops: {}, canela: false, cacau: false, lid: false }; }

export const RECIPES = [
  { id: 'macg', nome: 'Caramelo Macchiato Gelado', b: { temp: 'gelado', base: 'espresso', milk: 'Leite Integral', shots: 1, syr: { baunilha: 2 }, drz: { caramelo: 1 } } },
  { id: 'cfrap', nome: 'Caramelo Frappuccino', b: { temp: 'batido', base: 'cafe', milk: 'Leite Integral', shots: 0, syr: { caramelo: 2 }, cream: 1, drz: { caramelo: 1 }, wall: 'caramelo' } },
  { id: 'brig', nome: 'Choco Chip Frappuccino', b: { temp: 'batido', base: 'cafe', milk: 'Leite Integral', shots: 0, syr: { mocha: 2 }, cream: 1, drz: { chocolate: 1 }, tops: { chip: 1 }, wall: 'chocolate' } },
  { id: 'cb', nome: 'Cold Brew Baunilha', b: { temp: 'gelado', base: 'coldbrew', milk: null, shots: 0, syr: { baunilha: 2 }, foam: 'creme' } },
  { id: 'cookie', nome: 'Cookies com cold foam de caramelo', b: { temp: 'batido', base: 'creme', milk: 'Leite Integral', shots: 0, cream: 0, foam: 'caramelo', tops: { biscoito: 1, biscoitoFundo: 1 } } },
  { id: 'mocha', nome: 'Café Mocha', b: { temp: 'quente', base: 'espresso', milk: 'Leite Integral', shots: 1, syr: { mocha: 2 }, cream: 1 } },
  { id: 'mg', nome: 'Matcha Latte Gelado', b: { temp: 'gelado', base: 'matcha', milk: 'Leite Integral', shots: 0 } },
  { id: 'pink', nome: 'Refresher de Pitaya com Limonada', b: { temp: 'gelado', base: 'ref-pitaya', limonada: true, shots: 0 } },
  { id: 'chai', nome: 'Chai Latte Quente', b: { temp: 'quente', base: 'chai', milk: 'Leite Integral', shots: 0 } }
];

const byName = n => MENU.find(d => d.name === n);
export function refDrink(B) {
  const t = B.temp, b = B.base, m = !!B.milk;
  const nm = (() => {
    if (b === 'espresso') return t === 'quente' ? (m ? 'Café Latte' : 'Café Americano') : (m ? 'Café Latte Gelado' : 'Café Americano Gelado');
    if (b === 'coldbrew') return m ? 'Cold Brew com Leite' : 'Cold Brew Tradicional';
    if (b === 'cafe') return 'Café Frappuccino';
    if (b === 'creme') return 'Baunilha Frappuccino';
    if (b === 'chai') return t === 'batido' ? 'Chai Frappuccino' : (m ? (t === 'quente' ? 'Chai Latte Quente' : 'Chai Latte Gelado') : (t === 'quente' ? 'Chá Chai Quente' : (B.limonada ? 'Chá Chai Gelado com Limonada' : 'Chá Chai Gelado')));
    if (b === 'matcha') return t === 'batido' ? 'Matcha Frappuccino' : (t === 'quente' ? 'Matcha Latte Quente' : 'Matcha Latte Gelado');
    if (b === 'chocolate') return t === 'batido' ? 'Chocolate Frappuccino' : (t === 'quente' ? 'Chocolate Quente' : 'Chocolate Gelado');
    if (b === 'cha-preto') return t === 'quente' ? 'Chá Preto Quente' : (B.limonada ? 'Chá Preto Gelado com Limonada' : 'Chá Preto Gelado');
    if (b === 'cha-verde') return t === 'quente' ? 'Chá Verde Quente' : (B.limonada ? 'Chá Verde Gelado com Limonada' : 'Chá Verde Gelado');
    if (b === 'ref-morango') return B.limonada ? 'Refresher de Morango com Limonada' : 'Refresher de Morango';
    if (b === 'ref-pitaya') return B.limonada ? 'Refresher de Pitaya com Limonada' : 'Refresher de Pitaya';
    if (b === 'ref-frutas') return B.limonada ? 'Refresher de Frutas Vermelhas com Limonada' : 'Refresher de Frutas Vermelhas';
    return null;
  })();
  return nm ? byName(nm) : null;
}
export function availSizes(B) { return SIZES; }
export function refPrice(B) {
  const d = refDrink(B); if (!d) return null;
  const sz = d.bases[0].sizes; let s = sz.find(x => x.k === B.size);
  if (!s) { const order = ['tall', 'grande', 'venti']; const i = order.indexOf(B.size); s = [...sz].filter(x => order.indexOf(x.k) <= i).pop() || sz[0]; }
  return { d, s };
}

const mix = (a, b, t) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), Bc = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((x, i) => Math.round(x * (1 - t) + Bc[i] * t).toString(16).padStart(2, '0')).join(''); };
export const milkCol = n => (MILKS.find(m => m.n === n) || MILKS[0]).c;
export const baseOf = B => BASES.find(x => x.id === B.base);

export function compose(B, name, notes) {
  const hot = B.temp === 'quente', frap = B.temp === 'batido';
  const bs = baseOf(B);
  const sp = { key: B.temp + ':' + (B.base || '-'), kind: frap ? 'frappuccino' : 'x', hot, sz: SZ_T[B.size], size: B.size, bands: [], ice: 0, fruit: null, cream: B.cream, drizzles: [], tops: { granulado: B.tops.granulado || 0, chip: B.tops.chip || 0, biscoito: B.tops.biscoito || 0, biscoitoFundo: B.tops.biscoitoFundo || 0, canela: B.canela ? 1 : 0, cacau: B.cacau ? 1 : 0 }, stripes: null, lid: B.lid, straw: !hot && B.lid, name, notes };
  WALLS.forEach(w => { if ((B.drz[w.id] || 0) > 0) sp.drizzles.push({ id: w.id, col: w.c }); });
  if (B.wall && !hot) sp.stripes = WALLS.find(w => w.id === B.wall).c;
  if (!bs) return sp;
  const mk = B.milk ? milkCol(B.milk) : null;
  const syr = SYRUPS.filter(s => (B.syr[s.id] || 0) > 0).map(s => ({ ...s, pumps: B.syr[s.id] }));
  const bands = sp.bands;
  const syrBands = () => syr.forEach(s => bands.push({ id: 'syr-' + s.id, kind: 'syrup', col: s.c, w: 0.03 + 0.025 * s.pumps }));
  const shots = B.shots || 0;
  if (frap) {
    let body = bs.col; if (mk && B.base !== 'creme') body = mix(body, mk, .22); if (B.base === 'creme') body = mix('#F1E6CF', mk || '#F1E6CF', .3);
    if (B.base === 'chocolate') body = '#6B4328'; if (B.base === 'matcha') body = '#A9C26E';
    syr.forEach(s => { body = mix(body, s.c, Math.min(.5, .1 * s.pumps)); });
    if (shots) body = mix(body, '#5a3a22', Math.min(.3, .1 * shots));
    bands.push({ id: 'blend', kind: 'blend', col: mix(body, '#2a170c', .2), col2: mix(body, '#ffffff', .34), w: 1 });
  } else if (B.base === 'espresso') {
    syrBands();
    if (mk) {
      const mixed = hot; const mc = mixed ? mix(mk, '#8a5a36', .34) : mk;
      bands.push({ id: 'milk', kind: 'milk', col: mc, col2: mix(mc, '#fff', .4), w: .56 });
      bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: (mixed ? .05 : .13) + (mixed ? .06 : .09) * shots });
      if (B.foam) { const f = FOAMS.find(x => x.id === B.foam); bands.push({ id: 'foam', kind: 'foam', col: f.col, col2: f.col2, w: .26 }); }
      else if (hot) bands.push({ id: 'foam', kind: 'foam', col: '#F3E6CB', col2: '#FFF8E8', w: .18 });
    } else bands.push({ id: 'coffee', kind: 'espresso', col: '#2B170C', col2: '#6A4226', w: .9 + shots * .1 });
  } else if (B.base === 'coldbrew') {
    syrBands();
    if (mk) bands.push({ id: 'milk', kind: 'milk', col: mk, col2: mix(mk, '#fff', .4), w: .38 });
    bands.push({ id: 'coffee', kind: 'espresso', col: '#241209', col2: '#5a3720', w: .7 + shots * .1 });
  } else if (B.base === 'chocolate') {
    syrBands(); const m = mk || '#F6EEDE';
    bands.push({ id: 'milk', kind: 'milk', col: mix('#5B3322', m, .28), col2: mix('#5B3322', m, .5), w: .8 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: .1 * shots });
  } else if (B.base === 'matcha' || B.base === 'chai') {
    syrBands(); const c = bs.col;
    if (mk) bands.push({ id: 'milk', kind: 'milk', col: mix(c, mk, B.base === 'matcha' ? .3 : .55), col2: mix(c, mk, B.base === 'matcha' ? .5 : .75), w: .9 });
    else bands.push({ id: 'tea', kind: 'tea', col: c, col2: mix(c, '#fff', .25), w: 1 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: .1 * shots });
  } else if (B.base.startsWith('cha-')) {
    syrBands();
    if (B.limonada) bands.push({ id: 'lemon', kind: 'tea', col: '#F0E27A', col2: '#F8F0A8', w: .32 });
    bands.push({ id: 'tea', kind: 'tea', col: bs.col, col2: mix(bs.col, '#fff', .25), w: B.limonada ? .68 : 1 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: .1 * shots });
  } else if (bs.ref) {
    syrBands();
    if (B.limonada) bands.push({ id: 'lemon', kind: 'tea', col: '#F2E58A', col2: '#F9F1B0', w: .28 });
    const coco = B.milk === 'Leite Vegetal de Coco com Castanha';
    bands.push({ id: 'fruit', kind: coco ? 'milk' : 'tea', col: coco ? mix(bs.col, '#F4EBD9', .3) : bs.col, col2: mix(bs.col, '#fff', .3), w: B.limonada ? .72 : 1 });
    sp.fruit = B.base === 'ref-pitaya' ? 'pitaya' : B.base === 'ref-morango' ? 'morango' : 'berry';
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: .1 * shots });
  }
  if (B.foam && B.base !== 'espresso') { const f = FOAMS.find(x => x.id === B.foam); bands.push({ id: 'foam', kind: 'foam', col: f.col, col2: f.col2, w: frap ? .22 : .26 }); }
  sp.ice = (!hot && !frap && B.ice) ? 1 : 0;
  return sp;
}

export function notesFor(B) {
  const sz = SIZES.find(s => s.k === B.size); const a = [sz.nome + ' ' + sz.ml];
  const b = [];
  if (B.milk && B.milk !== 'Leite Integral') b.push(B.milk.replace('Leite Vegetal de ', '').replace('Leite de ', '').replace('Leite ', '').replace(/ \(.*\)/, '').replace(' com Castanha', ''));
  if ((B.shots || 0) > 1) b.push('+' + (B.shots - 1) + ' shot');
  SYRUPS.forEach(s => { if (B.syr[s.id]) b.push(B.syr[s.id] + 'x ' + s.n.replace(/^Essência de |^Xarope de |^Base de /, '').toLowerCase()); });
  if (B.base && !B.cream && B.temp === 'batido') b.push('s/ chantilly');
  return [a.join(' · '), ...(b.length ? [b.slice(0, 3).join(' · ')] : [])];
}

export function order(B) {
  if (!B.base) return null;
  const sz = SIZES.find(s => s.k === B.size); const rp = refPrice(B); const bs = baseOf(B);
  const lines = []; let total = 0; let consult = false;
  const tn = TEMPS.find(t => t.id === B.temp).nome;
  const title = `${tn} · ${bs.nome}${B.milk ? ' com leite' : ''}${B.limonada ? ' e limonada' : ''}`;
  if (rp) { lines.push({ t: title, d: `${sz.nome} ${sz.ml}ml · preço de referência: ${rp.d.name}`, p: rp.s.price }); total += rp.s.price; }
  else lines.push({ t: title, d: `${sz.nome} ${sz.ml}ml`, p: null });
  if (B.milk) { const m = MILKS.find(x => x.n === B.milk); lines.push({ t: B.milk, d: m.p ? 'troca de leite' : 'leite', p: m.p || null, sub: true }); total += m.p; }
  if ((B.shots || 0) > 1) { const k = (B.shots - 1); lines.push({ t: `${k}x Dose Extra de Café`, d: 'shot', p: SHOT_P * k, sub: true }); total += SHOT_P * k; }
  SYRUPS.forEach(s => { const n = B.syr[s.id] || 0; if (n) { lines.push({ t: s.n, d: `${n} ${n > 1 ? 'bombas' : 'bomba'}`, p: s.p, sub: true }); total += s.p; } });
  if (B.wall && B.temp !== 'quente') { const w = WALLS.find(x => x.id === B.wall); lines.push({ t: w.n.replace('Cobertura', 'Calda no copo'), d: 'no copo', p: w.p, sub: true }); total += w.p; }
  WALLS.forEach(w => { const n = B.drz[w.id] || 0; if (n) { lines.push({ t: (n > 1 ? n + 'x ' : '') + w.n, d: 'por cima', p: w.p * n, sub: true }); total += w.p * n; } });
  TOPS.forEach(t => { const n = B.tops[t.id] || 0; if (n) { lines.push({ t: (n > 1 ? n + 'x ' : '') + t.n, d: t.p ? 'topping' : 'preço na loja', p: t.p ? t.p * n : 'consultar', sub: true }); if (t.p) total += t.p * n; else consult = true; } });
  if (B.cream) { if (B.temp === 'batido') lines.push({ t: B.cream > 1 ? 'Chantilly extra' : 'Chantilly', d: B.cream > 1 ? 'preço na loja' : 'incluso', p: B.cream > 1 ? 'consultar' : null, sub: true }); else lines.push({ t: 'Chantilly', d: 'preço na loja', p: 'consultar', sub: true }); if (B.cream > 1 || B.temp !== 'batido') consult = true; }
  if (B.foam && B.base !== 'espresso') { lines.push({ t: 'Cold foam de ' + FOAMS.find(x => x.id === B.foam).n.toLowerCase(), d: 'preço na loja', p: 'consultar', sub: true }); consult = true; }
  if (B.canela) lines.push({ t: 'Canela em pó', d: 'bar de condimentos', p: null, sub: true });
  if (B.cacau) lines.push({ t: 'Cacau em pó', d: 'bar de condimentos', p: null, sub: true });
  return { lines, total: Math.round(total * 100) / 100, consult, ref: rp ? rp.d.name : null };
}
export const brl = n => 'R$ ' + n.toFixed(2).replace('.', ',');
