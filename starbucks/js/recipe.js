// Converte a escolha do cliente em "spec" visual (camadas) e em pedido (preço, linhas da comanda).
// Preços: só os que aparecem no cardápio oficial (starbucks.com.br). O que não tem preço oficial vira "a consultar".

export const SIZE_LABEL = { short: 'Short', tall: 'Tall', grande: 'Grande', venti: 'Venti' };
export const SIZE_T = { short: 0, tall: 0.0, grande: 0.5, venti: 1 };

export const TYPES = [
  { id: 'frappuccino', nome: 'Frappuccino', sub: 'Gelado e batido' },
  { id: 'quente', nome: 'Café quente', sub: 'Espresso e leite' },
  { id: 'gelado', nome: 'Café gelado', sub: 'Com gelo' },
  { id: 'coldbrew', nome: 'Cold Brew', sub: '20h de infusão' },
  { id: 'cha', nome: 'Chá e Matcha', sub: 'Quente ou gelado' },
  { id: 'refresher', nome: 'Refresher', sub: 'Frutas e limonada' }
];

// Extras padrão da loja (todos R$ 4,90 no cardápio) usados quando a bebida não lista modificadores próprios.
export const FALLBACK_MODS = [
  { n: 'Dose Extra de Café (Espresso Roast)', p: 4.9 },
  { n: 'Essência de Baunilha Extra', p: 4.9 },
  { n: 'Essência de Caramelo Extra', p: 4.9 },
  { n: 'Xarope de Mocha Extra', p: 4.9 },
  { n: 'Cobertura de Caramelo Extra', p: 4.9 },
  { n: 'Cobertura de Chocolate Extra', p: 4.9 }
];

const MILK_COL = [
  [/aveia/i, '#EADBB9'], [/am[eê]ndoa/i, '#EFE1C6'], [/coco/i, '#F4EBD9'], [/proteic/i, '#F3EADA'], [/./, '#F6EEDE']
];
export function milkColor(name) { for (const [r, c] of MILK_COL) if (r.test(name || '')) return c; return '#F6EEDE'; }

// classifica um modificador oficial em um efeito visual
export function modEffect(n) {
  const s = n.toLowerCase();
  if (s.includes('dose extra de café') || s.includes('dose extra de caf')) return { t: 'shot' };
  if (s.includes('cobertura de caramelo')) return { t: 'drz', id: 'caramelo', col: '#C8761A' };
  if (s.includes('cobertura de chocolate')) return { t: 'drz', id: 'chocolate', col: '#3A1C0F' };
  if (s.includes('granulado')) return { t: 'top', id: 'granulado' };
  if (s.includes('choco chip')) return { t: 'top', id: 'chip' };
  const syr = [
    ['mocha branco', '#EFE2C4'], ['baunilha sem', '#EBDDB4'], ['baunilha', '#EBD9AE'], ['caramelo', '#C47A1E'],
    ['mocha', '#3A1C0F'], ['avel', '#9A6A3A'], ['canela', '#B5703A'], ['morango', '#D8264D'],
    ['doce de leite', '#B9722D'], ['chai', '#A8743E'], ['pitaya', '#E8478F'], ['frutas vermelhas', '#C2315A']
  ];
  for (const [k, c] of syr) if (s.includes(k)) return { t: 'syrup', id: k, col: c };
  return { t: 'syrup', id: s, col: '#B98A5E' };
}

export function shortMod(n) {
  return n.replace(/ Extra$/i, '').replace(/^Dose Extra de Café \((.*)\)$/i, 'Shot $1').replace(/^Essência de /i, 'Essência ').replace(/^Xarope de /i, 'Xarope ');
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((x, i) => Math.round(x * (1 - t) + pb[i] * t).toString(16).padStart(2, '0')).join('');
}

export function currentBase(sel) { const d = sel.drink; return d.bases.find(b => b.id === sel.baseId) || d.bases[0]; }
export function sizeObj(sel) { const b = currentBase(sel); return b.sizes.find(s => s.k === sel.sizeK) || b.sizes[0]; }
export function modsOf(d) { return d.mods && d.mods.length ? d.mods : FALLBACK_MODS; }
export function defaultMilk(d) { const m = d.milks.find(x => x.def) || d.milks[0]; return m ? m.n : null; }

export function compose(sel) {
  const d = sel.drink, b = currentBase(sel), v = b.vis || d.vis, kind = d.type;
  const hot = kind === 'quente' || (kind === 'cha' && /quente/i.test(d.name)) || /quente/i.test(d.name);
  const mk = milkColor(sel.milk);
  const mods = sel.mods || {};
  const eff = Object.entries(mods).filter(([, c]) => c > 0).map(([n, c]) => ({ n, c, e: modEffect(n) }));
  const shots = eff.filter(x => x.e.t === 'shot').reduce((a, x) => a + x.c, 0);
  const syr = eff.filter(x => x.e.t === 'syrup');
  const drz = []; const tops = { granulado: 0, chip: 0, canela: sel.canela ? 1 : 0, cacau: sel.cacau ? 1 : 0 };
  eff.filter(x => x.e.t === 'drz').forEach(x => drz.push({ id: x.e.id, col: x.e.col }));
  eff.filter(x => x.e.t === 'top').forEach(x => tops[x.e.id] += x.c);
  const noCream = sel.noCream;
  // ---- camadas (peso, de baixo para cima)
  const bands = [];
  const espresso = (w) => bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w });
  const syrupBand = (col, w, id) => bands.push({ id: 'syr-' + id, kind: 'syrup', col, w });
  const flavorSyrup = v.drz && kind !== 'frappuccino' && kind !== 'refresher' && kind !== 'cha' ? v.drz : null;
  if (kind === 'frappuccino') {
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    const body = mix(v.c, mk, 0.18);
    bands.push({ id: 'blend', kind: 'blend', col: mix(body, '#2a170c', .2), col2: mix(body, '#ffffff', .34), w: 1 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#4a2a17', col2: '#7a4a2b', w: 0.08 * shots });
  } else if (kind === 'coldbrew') {
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (v.milky) bands.push({ id: 'milk', kind: 'milk', col: mk, col2: mix(mk, '#ffffff', .4), w: 0.42 });
    bands.push({ id: 'coffee', kind: 'espresso', col: '#241209', col2: '#5a3720', w: 0.7 + shots * 0.1 });
    if (v.foam) bands.push({ id: 'foam', kind: 'foam', col: '#F1E3C6', col2: '#FFF7E4', w: 0.16 });
  } else if (kind === 'cha') {
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (v.lemon) bands.push({ id: 'lemon', kind: 'tea', col: '#F0E27A', col2: '#F8F0A8', w: 0.32 });
    if (v.milky) {
      const mt = /matcha/i.test(d.name) ? 0.3 : 0.55;
      bands.push({ id: 'milk', kind: 'milk', col: mix(v.c, mk, mt), col2: mix(v.c, mk, mt + .2), w: 0.9 });
    } else bands.push({ id: 'tea', kind: 'tea', col: v.c, col2: mix(v.c, '#ffffff', .25), w: v.lemon ? 0.68 : 1 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: 0.1 * shots });
  } else if (kind === 'refresher') {
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (v.lemon) bands.push({ id: 'lemon', kind: 'tea', col: '#F2E58A', col2: '#F9F1B0', w: 0.28 });
    bands.push({ id: 'fruit', kind: v.milky ? 'milk' : 'tea', col: v.c, col2: mix(v.c, '#ffffff', .3), w: v.lemon ? 0.72 : 1 });
    if (shots) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: 0.1 * shots });
  } else if (v.black) { // americano, coado, pingado, média
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (/pingado|média|media/i.test(d.name)) bands.push({ id: 'milk', kind: 'milk', col: mk, col2: mix(mk, '#fff', .4), w: /pingado/i.test(d.name) ? 0.14 : 0.5 });
    bands.push({ id: 'coffee', kind: 'espresso', col: '#2B170C', col2: '#6A4226', w: 0.9 + shots * 0.1 });
  } else if (v.shaken) {
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (flavorSyrup) syrupBand(flavorSyrup, 0.07, 'flav');
    bands.push({ id: 'shaken', kind: 'espresso', col: '#7C4F2D', col2: '#A97A4F', w: 0.78 + shots * 0.12 });
    bands.push({ id: 'foam', kind: 'foam', col: '#EBD8B4', col2: '#FFF6E0', w: 0.2 });
  } else { // latte, mocha, macchiato, chocolate...
    syr.forEach(x => syrupBand(x.e.col, 0.05, x.e.id));
    if (flavorSyrup) syrupBand(flavorSyrup, v.nocoffee ? 0.1 : 0.09, 'flav');
    if (v.nocoffee) {
      bands.push({ id: 'milk', kind: 'milk', col: mix(v.c, mk, .28), col2: mix(v.c, mk, .5), w: 0.8 });
    } else {
      const mixed = hot && !/macchiato/i.test(d.name);
      const mc = mixed ? mix(mk, '#8a5a36', /mocha|chocolate|brigadeiro/i.test(d.name) ? .5 : .34) : mk;
      bands.push({ id: 'milk', kind: 'milk', col: mc, col2: mix(mc, '#ffffff', .4), w: hot ? 0.56 : 0.52 });
      espresso(mixed ? 0.05 + 0.08 * shots : 0.15 + 0.1 * shots);
    }
    if (v.foam && !v.nocoffee) bands.push({ id: 'foam', kind: 'foam', col: '#F3E6CB', col2: '#FFF8E8', w: hot ? 0.2 : 0.1 });
    if (shots && v.nocoffee) bands.push({ id: 'espresso', kind: 'espresso', col: '#2E170C', col2: '#6B4125', w: 0.12 * shots });
  }
  const defaultCream = !!v.cream || !!(kind === 'frappuccino');
  let cream = noCream ? 0 : (defaultCream ? 1 : 0);
  if (sel.creamExtra) cream = Math.min(2, (cream || 0) + (cream ? 1 : 1));
  if (sel.creamExtra && !defaultCream) cream = 1 + (sel.creamExtra > 1 ? 1 : 0);
  if (sel.creamExtra && defaultCream && !noCream) cream = 2;
  // caldas padrão da bebida (aparecem na foto oficial)
  const baseDrz = (defaultCream && !noCream && v.drz && kind !== 'refresher' && kind !== 'cha') || (/macchiato/i.test(d.name)) ? v.drz : null;
  if (baseDrz) drz.unshift({ id: 'base', col: baseDrz });
  if (/choco chip/i.test(d.name)) tops.chip = Math.max(tops.chip, 1);
  const ice = kind === 'frappuccino' ? 0 : (hot ? 0 : (kind === 'quente' ? 0 : 1));
  return {
    key: d.id + '|' + b.id, kind, hot, size: sel.sizeK, sz: SIZE_T[sel.sizeK] ?? 0.5,
    bands, ice, fruit: kind === 'refresher' ? v.fruit : null, cream, drizzles: drz, tops,
    stripes: kind === 'frappuccino' && drz.length ? drz[drz.length - 1].col : null,
    lid: !!sel.lid, straw: !hot && !!sel.lid,
    name: sel.name, notes: sel.notes || [], tintBlack: !!v.black
  };
}

export function buildOrder(sel) {
  const d = sel.drink, b = currentBase(sel), sz = sizeObj(sel);
  const lines = []; let total = sz.price; let consult = false;
  lines.push({ t: `${d.name}${d.bases.length > 1 ? ' (base ' + (b.id === 'cafe' ? 'café' : 'creme') + ')' : ''}`, d: `${SIZE_LABEL[sz.k]} ${sz.ml}ml`, p: sz.price });
  if (sel.milk && sel.milk !== defaultMilk(d)) {
    const m = d.milks.find(x => x.n === sel.milk); const p = m ? m.p : 0;
    lines.push({ t: sel.milk, d: 'troca de leite', p, sub: true }); total += p;
  } else if (sel.milk) lines.push({ t: sel.milk, d: 'leite', p: null, sub: true });
  if (sel.roast) lines.push({ t: sel.roast, d: 'café', p: null, sub: true });
  Object.entries(sel.mods || {}).forEach(([n, c]) => {
    if (!c) return; const m = modsOf(d).find(x => x.n === n); const p = (m ? m.p : 4.9) * c;
    lines.push({ t: (c > 1 ? c + 'x ' : '') + shortMod(n), d: 'extra', p, sub: true }); total += p;
  });
  if (sel.noCream) lines.push({ t: 'Sem chantilly', d: '', p: null, sub: true });
  if (sel.creamExtra) { lines.push({ t: 'Chantilly extra', d: 'preço na loja', p: 'consultar', sub: true }); consult = true; }
  if (sel.canela) lines.push({ t: 'Canela em pó', d: 'bar de condimentos', p: null, sub: true });
  if (sel.cacau) lines.push({ t: 'Cacau em pó', d: 'bar de condimentos', p: null, sub: true });
  return { lines, total: Math.round(total * 100) / 100, consult };
}

export const brl = n => 'R$ ' + n.toFixed(2).replace('.', ',');
