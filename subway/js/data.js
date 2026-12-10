/* Dados do conceito. Nomes e opções vêm do cardápio de www.subway.com.br/cardapio.
   Legumes e temperos seguem o balcão tradicional (o site não lista). Sem preços: "ver no site ou na loja". */
window.SW_DATA = (function () {
  const L = (id) => 'assets/layer/' + id + '.webp';
  const O = (id) => 'assets/opt/' + id + '.webp';
  const C = (id) => 'assets/cut/' + id + '.webp';
  const sp = (img, s, n, cat, extra) => Object.assign({ img, s, n, cat }, extra || {});

  const BASES = [
    { id: 'sub15', name: 'Sub 15 cm', short: 'Sub 15 cm', img: L('lid-italiano'), kind: 'sub', len: 15, badge: '15' },
    { id: 'sub30', name: 'Sub 30 cm', short: 'Sub 30 cm', img: L('lid-italiano'), kind: 'sub', len: 30, badge: '30' },
    { id: 'salada', name: 'Salada', short: 'Salada', img: L('bowl'), kind: 'bowl', badge: '' }
  ];

  const BREADS = [
    { id: 'italiano', name: 'Italiano Branco', short: 'Italiano Branco', img: O('pao-italiano') },
    { id: 'integral', name: 'Integral, fonte de fibras', short: 'Integral', img: O('pao-integral') },
    { id: 'aveia', name: 'Integral Aveia e Mel, fonte de fibras', short: 'Integral Aveia e Mel', img: O('pao-aveia') },
    { id: 'parmesao', name: 'Parmesão e Orégano', short: 'Parmesão e Orégano', img: O('pao-parmesao') },
    { id: 'queijos', name: '3 Queijos', short: '3 Queijos', img: O('pao-queijos') },
    { id: 'alho', name: 'Manteiga e Alho', short: 'Manteiga e Alho', img: O('pao-alho') }
  ].map((b) => Object.assign(b, { open: L('pao-' + b.id), lid: L('lid-' + b.id) }));

  const PROTEINS = {
    frango: [
      { id: 'desfiado', name: 'Frango Desfiado', img: L('desfiado'), sprites: [sp(L('desfiado'), .34, 3, 'prot', {mask:1})] },
      { id: 'teriyaki', name: 'Frango Teriyaki', img: L('teriyaki'), sprites: [sp(L('teriyaki'), .32, 3, 'prot', {mask:1})] },
      { id: 'assado', name: 'Frango Assado', img: L('assado'), sprites: [sp(L('assado'), .32, 3, 'prot', {mask:1})] },
      { id: 'empanado', name: 'Empanado de Frango', short: 'Empanado', img: L('empanado'), sprites: [sp(L('empanado'), .32, 3, 'prot', {mask:1})] },
      { id: 'defumado', name: 'Frango Defumado e Bacon', short: 'Frango Defumado', img: L('defumado'), sprites: [sp(L('defumado'), .33, 3, 'prot', {mask:1})] }
    ],
    carnes: [
      { id: 'steak', name: 'Steak Churrasco', img: L('steak'), sprites: [sp(L('steak'), .32, 3, 'prot', {mask:1})] },
      { id: 'pernil', name: 'Pernil', img: L('pernil'), sprites: [sp(L('pernil'), .27, 3, 'prot', {mask:1})] },
      { id: 'carneseca', name: 'Carne Seca', img: L('carneseca'), sprites: [sp(L('carneseca'), .27, 3, 'prot', {mask:1})] },
      { id: 'presunto', name: 'Presunto', img: C('presunto'), sprites: [sp(C('presunto'), .21, 4, 'prot')] },
      { id: 'bmt', name: 'BMT Italiano', img: C('salame'), sprites: [sp(C('salame'), .21, 3, 'prot'), sp(C('pepperoni'), .13, 4, 'prot'), sp(C('presunto'), .18, 2, 'prot')] },
      { id: 'vegetariano', name: 'Vegetariano (só vegetais)', short: 'Vegetariano', token: 'VEG', sprites: [] }
    ]
  };

  const CHEESES = [
    { id: 'queijo', name: 'Queijo', img: C('queijo'), kind: 'piece', sprites: [sp(C('queijo'), .25, 4, 'cheese')] },
    { id: 'cheddar', name: 'Cheddar Cremoso', img: C('cheddar'), kind: 'spread', color: '#F2A515', gloss: .7 },
    { id: 'cream', name: 'Cream Cheese', img: C('cream'), kind: 'spread', color: '#F4F1E6', gloss: .5 },
    { id: 'catupiry', name: 'Catupiry Original', short: 'Catupiry', img: C('catupiry'), kind: 'spread', color: '#F7F2E0', gloss: .5 },
    { id: 'semqueijo', name: 'Sem queijo', token: 'SEM', kind: 'none' }
  ];

  const VEGS = {
    folhas: [
      { id: 'alface', name: 'Alface', img: L('alface'), sprites: [sp(L('alface'), .22, 5, 'veg', {spin:1})] },
      { id: 'espinafre', name: 'Espinafre', img: L('espinafre'), sprites: [sp(L('espinafre'), .17, 3, 'veg', {spin:1})] },
      { id: 'rucula', name: 'Rúcula', img: L('rucula'), sprites: [sp(L('rucula'), .17, 3, 'veg', {spin:1})] }
    ],
    legumes: [
      { id: 'tomate', name: 'Tomate', img: L('tomate'), sprites: [sp(L('tomate'), .15, 5, 'veg', {spin:1})] },
      { id: 'pepino', name: 'Pepino', img: L('pepino'), sprites: [sp(L('pepino'), .14, 5, 'veg', {spin:1})] },
      { id: 'cebola', name: 'Cebola Roxa', img: L('cebola'), sprites: [sp(L('cebola'), .14, 4, 'veg', {spin:1})] },
      { id: 'pimentao', name: 'Pimentão', img: L('pimentao'), sprites: [sp(L('pimentao'), .14, 4, 'veg', {spin:1})] }
    ],
    conservas: [
      { id: 'picles', name: 'Picles', img: L('picles'), sprites: [sp(L('picles'), .11, 4, 'veg', {spin:1})] },
      { id: 'azeitona', name: 'Azeitona', img: L('azeitona'), sprites: [sp(L('azeitona'), .11, 4, 'veg', {spin:1})] },
      { id: 'jalapeno', name: 'Jalapeño', img: L('jalapeno'), sprites: [sp(L('jalapeno'), .11, 4, 'veg', {spin:1})] }
    ]
  };

  const SAUCES = {
    cremosos: [
      { id: 'maionese', name: 'Molho Maionese', short: 'Maionese', img: O('m-maionese'), color: '#F3ECD8', gloss: .45 },
      { id: 'temperada', name: 'Molho Maionese Temperada', short: 'Maionese Temperada', img: O('m-temperada'), color: '#C3D98F', gloss: .45 },
      { id: 'ranch', name: 'Molho Ranch', short: 'Ranch', img: O('m-ranch'), color: '#E8EADF', gloss: .4 },
      { id: 'alioli', name: 'Molho Aioli', short: 'Aioli', img: O('m-alioli'), color: '#EADFC4', gloss: .45 },
      { id: 'parmesao', name: 'Molho Parmesão', short: 'Parmesão', img: O('m-parmesao'), color: '#F2D3AB', gloss: .5 },
      { id: 'supreme', name: 'Molho Supreme', short: 'Supreme', img: O('m-supreme'), color: '#D89E86', gloss: .55 }
    ],
    picantes: [
      { id: 'barbecue', name: 'Molho Barbecue', short: 'Barbecue', img: O('m-barbecue'), color: '#5E2012', gloss: .9 },
      { id: 'chipotle', name: 'Molho Chipotle (levemente apimentado)', short: 'Chipotle', img: O('m-chipotle'), color: '#EE8A44', gloss: .65 },
      { id: 'mostarda', name: 'Molho Mostarda e Mel', short: 'Mostarda e Mel', img: O('m-mostarda'), color: '#E8B220', gloss: .75 },
      { id: 'cebola', name: 'Molho Cebola Agridoce', short: 'Cebola Agridoce', img: O('m-cebola'), color: '#BC6A22', gloss: .85 },
      { id: 'biquinho', name: 'Molho Pimenta Biquinho', short: 'Pimenta Biquinho', img: O('m-biquinho'), color: '#D5361F', gloss: .8 }
    ]
  };
  Object.values(SAUCES).flat().forEach((s) => { s.kind = 'spread'; });

  const SEASONS = [
    { id: 'sal', name: 'Sal', token: 'sal', color: '#FFFFFF', kind: 'season', style: 'salt' },
    { id: 'pimenta', name: 'Pimenta do reino', short: 'Pimenta', token: 'pim', color: '#2B2420', kind: 'season', style: 'pepper' },
    { id: 'oregano', name: 'Orégano', token: 'ore', color: '#6F8A2E', kind: 'season', style: 'herb' }
  ];

  const EXTRAS = [
    { id: 'bacon', name: 'Bacon', img: C('bacon'), sprites: [sp(C('bacon'), .22, 3, 'extra')] },
    { id: 'salame', name: 'Salame', img: C('salame'), sprites: [sp(C('salame'), .21, 3, 'extra')] },
    { id: 'pepperoni', name: 'Pepperoni', img: C('pepperoni'), sprites: [sp(C('pepperoni'), .13, 5, 'extra')] },
    { id: 'presunto', name: 'Presunto', img: C('presunto'), sprites: [sp(C('presunto'), .2, 3, 'extra')] },
    { id: 'croutons', name: 'Croutons', img: C('croutons'), sprites: [sp(C('croutons'), .1, 7, 'extra')] },
    { id: 'dobroq', name: 'Dobro de Queijo', short: 'Dobro de Queijo', img: C('queijo'), special: 'dobroq' }
  ];

  const COMBO = {
    cookies: [
      { id: 'moca', name: 'Cookie Recheado com Leite Moça', short: 'Cookie Leite Moça', img: O('c-moca'), kind: 'side' },
      { id: 'nutella', name: 'Cookie Recheado com Nutella', short: 'Cookie Nutella', img: O('c-nutella'), kind: 'side' },
      { id: 'brigadeiro', name: 'Cookie Recheado Brigadeiro', short: 'Cookie Brigadeiro', img: O('c-brigadeiro'), kind: 'side' },
      { id: 'macadamia', name: 'Cookie Macadâmia', img: O('c-macadamia'), kind: 'side' },
      { id: 'gotas', name: 'Cookie Tradicional Gotas de Chocolate', short: 'Cookie Gotas', img: O('c-gotas'), kind: 'side' },
      { id: 'chocolate', name: 'Cookie Chocolate', img: O('c-chocolate'), kind: 'side' }
    ],
    salgados: [
      { id: 'batata', name: 'Batata Rústica com Ervas Finas', short: 'Batata Rústica', img: O('a-batata'), kind: 'side' },
      { id: 'chips', name: 'Chips (Doritos e Ruffles)', short: 'Chips', img: O('a-chips'), kind: 'side' }
    ],
    bebidas: [
      { id: 'agua', name: 'Água', img: O('b-agua'), kind: 'drink' },
      { id: 'refri', name: 'Refrigerante', img: O('b-refri'), kind: 'drink' },
      { id: 'cha', name: 'Chá', img: O('b-cha'), kind: 'drink' },
      { id: 'suco', name: 'Suco', img: O('b-suco'), kind: 'drink' },
      { id: 'energetico', name: 'Energético', img: O('b-energetico'), kind: 'drink' }
    ]
  };

  const STEPS = [
    { key: 'base', title: 'O FORMATO', desc: 'Sub de 15 ou 30 cm, ou salada no pote.', type: 'single', items: BASES },
    { key: 'bread', title: 'O PÃO', desc: 'Escolha o pão. Dá para pedir tostado.', type: 'single', items: BREADS, toast: true },
    { key: 'protein', title: 'O RECHEIO', desc: 'Frango ou carne, do jeito que você gosta.', type: 'single',
      groups: [{ id: 'frango', label: 'Frango', items: PROTEINS.frango }, { id: 'carnes', label: 'Carnes e frios', items: PROTEINS.carnes }] },
    { key: 'cheese', title: 'O QUEIJO', desc: 'Fatia, cremoso ou sem queijo. Cremosos você arrasta sobre o sub.', type: 'single', items: CHEESES },
    { key: 'veg', title: 'AS SALADAS', desc: 'Pode ir de tudo. Toque de novo para tirar.', type: 'multi',
      groups: [{ id: 'folhas', label: 'Folhas', items: VEGS.folhas }, { id: 'legumes', label: 'Legumes', items: VEGS.legumes }, { id: 'conservas', label: 'Conservas', items: VEGS.conservas }] },
    { key: 'sauce', title: 'OS MOLHOS', desc: 'Toque no molho ou arraste a bisnaga sobre o sub. Até 3.', type: 'multi', max: 3,
      groups: [{ id: 'cremosos', label: 'Cremosos', items: SAUCES.cremosos }, { id: 'picantes', label: 'Doces e picantes', items: SAUCES.picantes }] },
    { key: 'season', title: 'OS TEMPEROS', desc: 'Um toque no saleiro ou arraste sobre o sub.', type: 'multi', items: SEASONS },
    { key: 'extras', title: 'ADICIONAIS', desc: 'Quer mais alguma coisa no seu sub? Opcional.', type: 'multi', items: EXTRAS },
    { key: 'combo', title: 'COMBINA COM', desc: 'Cookie, batata ou bebida. Opcional, é só fechar o pedido.', type: 'multi', final: true,
      groups: [{ id: 'cookies', label: 'Cookies', items: COMBO.cookies }, { id: 'salgados', label: 'Batata e chips', items: COMBO.salgados }, { id: 'bebidas', label: 'Bebidas', items: COMBO.bebidas }] }
  ];

  const all = [];
  STEPS.forEach((s) => { (s.groups ? s.groups.flatMap((g) => g.items) : s.items).forEach((i) => all.push([s.key, i])); });
  const byId = (key, id) => { const f = all.find((a) => a[0] === key && a[1].id === id); return f ? f[1] : null; };

  return { STEPS, BASES, BREADS, byId };
})();
