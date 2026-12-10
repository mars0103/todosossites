// Dados coletados de wepink.com.br (API pública de catálogo VTEX) em 05/12/2026.
// Notas olfativas: somente o que a descrição oficial de cada body splash cita.
//  - kind 'pyramid': a descrição oficial separa saída / coração / fundo.
//  - kind 'path': a descrição narra um caminho; mostramos na ordem do texto, sem inventar camadas.
//  - kind 'list': a descrição só lista as notas.
//  - kind 'none': a página oficial não lista notas.
export const PRICE_DATE = '05/12/2026';
const B = 'https://www.wepink.com.br';

export const SPLASHES = [
  {
    id: 'fatal-pink', name: 'Fatal Pink', price: 31.9, list: 115, ean: '7908981508436',
    url: B + '/body-splash-fatal-pink200ml---wepink-573/p',
    tagline: 'um desejo doce e irresistível',
    familia: ['oriental', 'gourmand'], sensacao: ['cremoso', 'doce'], ocasiao: ['encontros', 'noturno'],
    notes: { kind: 'pyramid', top: ['bergamota', 'figo cremoso', 'toranja', 'coco'], heart: ['jasmim', 'açúcar'], base: ['creme de leite', 'âmbar', 'baunilha', 'musk'] },
    quote: 'uma fragrância gourmand oriental, criada para a mulher que encontra prazer no conforto e poder no desejo.',
    mood: ['#ff3aa6', '#a3005a', '#3c0021'], mist: '#ffd1ea'
  },
  {
    id: 'bomb-one', name: 'Bomb One', price: 31.9, list: 115, ean: '7908981507040',
    url: B + '/body-splash-bomb-one-200ml---wepink-525/p',
    tagline: 'uma fragrância que não espera ocasião',
    familia: ['oriental'], sensacao: ['marcante'], ocasiao: ['eventos especiais'],
    notes: { kind: 'pyramid', top: ['maracujá', 'bergamota', 'pimenta rosa', 'limão'], heart: ['jasmim-manga', 'tuberosa', 'notas solares'], base: ['acorde de caramelo', 'baunilha de madagascar', 'benjoim'] },
    quote: 'uma fragrância tropical, floral e gourmand, feita de contrastes que se encontram.',
    mood: ['#ff4fb0', '#b3106e', '#41022a'], mist: '#ffe0b8'
  },
  {
    id: 'ruby-rhodolite', name: 'Ruby Rhodolite', price: 31.9, list: 115, ean: '7908981505862',
    url: B + '/body-splash-ruby-rhodolite-desodorante-colonia-200ml---wepink/p',
    tagline: 'uma fragrância floral oriental, lapidada para impactar.',
    familia: ['floral', 'floriental', 'oriental'], sensacao: ['doce'], ocasiao: ['festa', 'encontros', 'viagem', 'noturno', 'noite & dia'],
    notes: { kind: 'path', steps: [['pitaya'], ['cereja'], ['patchouli']] },
    quote: 'combina o frescor iluminado da pitaya com o toque suculento da cereja e o magnetismo marcante do patchouli.',
    mood: ['#c8238f', '#6d0748', '#22011a'], mist: '#ffc6e6'
  },
  {
    id: 'vf', name: 'VF', full: 'VF Virginia Fonseca', price: 31.9, list: 115, ean: '7898371538313',
    url: B + '/body-splash-vf-desodorante-colonia-200ml---wepink/p',
    tagline: 'prolonga a sensação de bem-estar do banho e deixa a pele perfumada',
    familia: ['floral', 'âmbar'], sensacao: ['marcante'], ocasiao: ['encontros', 'noite & dia'],
    notes: { kind: 'path', steps: [['frutas amarelas'], ['jasmim'], ['âmbar', 'patchouli']], baseLast: true },
    quote: 'aroma marcante e delicado das frutas amarelas, associado ao jasmim, com o fundo adocicado e chique do âmbar e patchouli.',
    mood: ['#ffae4a', '#e2413f', '#5a0718'], mist: '#ffe1bf'
  },
  {
    id: 'vf-golden', name: 'VF Golden', full: 'VF Virginia Fonseca Golden', price: 34.9, list: 115, ean: '7908647603147',
    url: B + '/body-splash-vf-golden-desodorante-colonia-200ml---wepink/p',
    tagline: 'uma fragrância preciosa como ouro, que torna cada momento inesquecível',
    familia: ['floral', 'oriental'], sensacao: ['marcante'], ocasiao: ['festa', 'encontros', 'noturno'],
    notes: { kind: 'path', steps: [['pimenta rosa', 'mandarina'], ['jasmim sambac'], ['praline', 'âmbar']], baseLast: true },
    quote: 'notas vibrantes de pimenta rosa e mandarina, aliadas ao jasmim sambac. finaliza no doce do praline e no amadeirado do âmbar.',
    mood: ['#ffd27a', '#c98a1e', '#3b2203'], mist: '#fff0c8'
  },
  {
    id: 'obsessed', name: 'Obsessed', price: 31.9, list: 115, ean: '7908647600047',
    url: B + '/body-splash-obsessed-desodorante-colonia-200ml---wepink/p',
    tagline: 'revele a ousadia de uma pele bem perfumada',
    familia: ['floral', 'amadeirado', 'chypre'], sensacao: ['marcante', 'cremoso', 'sensual'], ocasiao: ['encontros', 'noturno'],
    notes: { kind: 'path', steps: [['cereja', 'notas cítricas'], ['gardênia'], ['mel', 'caramelo']] },
    quote: 'um toque de cereja entrelaçado em notas cítricas, seguindo para a nobreza da gardênia, junto à doçura do mel e do caramelo.',
    mood: ['#c2343c', '#5a1216', '#0c0505'], mist: '#ffc9c9'
  },
  {
    id: 'heaven-v', name: 'Heaven V', price: 34.9, list: 115, ean: '7908981509778',
    url: B + '/body-splash-heaven-v-200ml---wepink-621/p',
    tagline: 'a arte de transcender os sentidos',
    familia: ['aromático', 'cítrico'], sensacao: ['sofisticado'], ocasiao: ['encontros', 'noite & dia', 'eventos especiais'],
    notes: { kind: 'none' },
    quote: '',
    mood: ['#1aa494', '#07594f', '#021c19'], mist: '#d8fff6'
  },
  {
    id: 'fatal-black', name: 'Fatal Black For Her', short: 'Fatal Black', price: 34.9, list: 115, ean: '7908981505282',
    url: B + '/body-splash-fatal-black-for-her-desodorante-colonia-200ml---wepink/p',
    tagline: 'para mulheres memoráveis',
    familia: ['floral', 'oriental', 'frutado'], sensacao: ['poderoso', 'sensual'], ocasiao: ['festa', 'encontros', 'noturno'],
    notes: { kind: 'none', hint: 'a descrição oficial fala em "um aroma moldado na beleza das flores, que liberam uma doce aura de sedução", sem nomear notas.' },
    quote: 'um aroma moldado na beleza das flores, que liberam uma doce aura de sedução no ar.',
    mood: ['#8a45c8', '#3e1670', '#12041f'], mist: '#eadcff'
  },
  {
    id: 'infinity', name: 'Infinity', price: 31.9, list: 115, ean: '7898371538474',
    url: B + '/body-splash-infinity-desodorante-colonia-200ml---wepink/p',
    tagline: 'transmita determinação da melhor forma',
    familia: ['floral', 'amadeirado'], sensacao: ['doce', 'delicado'], ocasiao: ['festa', 'encontros', 'viagem', 'noite & dia'],
    notes: { kind: 'list', items: ['flores de amora', 'laranja doce', 'limão', 'jasmim', 'frésia', 'lírio do vale', 'âmbar', 'musgo', 'cedro', 'patchouli', 'baunilha'] },
    quote: 'a essência de uma mulher que corre atrás dos seus sonhos, num caminho floral amadeirado ambarado.',
    mood: ['#ff3db4', '#e0148f', '#5b0738'], mist: '#ffe3f3'
  },
  {
    id: 'haylas-vanille', name: 'Haylas Vanille', price: 31.9, list: 115, ean: '7908981508399',
    url: B + '/body-splash-haylas-vanille200ml---wepink-571/p',
    tagline: 'a suavidade que permanece na memória',
    familia: ['floral', 'oriental', 'âmbar'], sensacao: ['cremoso', 'doce', 'sofisticado'], ocasiao: ['encontros', 'eventos especiais'],
    notes: { kind: 'pyramid', top: ['bergamota', 'limão', 'pera', 'lichia'], heart: ['rosa', 'peônia', 'magnólia', 'baunilha'], base: ['musk branco', 'cedro', 'âmbar', 'sândalo', 'ethyl maltol', 'fava de baunilha'] },
    quote: 'uma fragrância floral oriental ambarada, criada para quem transforma suavidade em assinatura.',
    mood: ['#ff5aa8', '#b51f66', '#3d0420'], mist: '#fff1dc'
  }
];

export const CREAMS = [
  { id: 'bc-fatal-pink', of: 'fatal-pink', name: 'Body Cream Fatal Pink', price: 35.9, list: 115, url: B + '/body-cream-fatal-pink-200ml---wepink-612/p',
    lines: ['Extratos de Amora,', 'Baunilha e Rosa Mosqueta', '+ Nano Vitamina E e', 'Óleos de Algodão e Linhaça'] },
  { id: 'bc-obsessed', of: 'obsessed', name: 'Body Cream Obsessed', price: 35.9, list: 115, url: B + '/body-cream-obsessed-desodorante-hidratante-200ml---wepink/p',
    lines: ['Extratos de Amora,', 'Cereja e Maçã.', '+ Óleos de Groselha Negra,', 'Jaborandi e Morango'] },
  { id: 'bc-vf-golden', of: 'vf-golden', name: 'Body Cream VF Golden', price: 35.9, list: 115, url: B + '/body-cream-vf-golden-desodorante-hidratante-200ml---wepink/p',
    lines: ['Extrato de Jasmim,', 'Romã e Lavanda', '+ Nano Vitamina E', 'e Óleo de Macadâmia'] },
  { id: 'bc-fatal-black', of: 'fatal-black', name: 'Body Cream Fatal Black For Her', price: 35.9, list: 115, url: B + '/body-cream-fatal-black-for-her-desodorante-hidratante-200ml---wepink/p',
    lines: ['Extratos de Pimenta Rosa,', 'Flor de Amora e Rosa', '+ Nano Vitamina E', 'e Óleo de Amêndoas'] },
  { id: 'bc-bomb-one', of: 'bomb-one', name: 'Body Cream Bomb One', price: 35.9, list: 115, url: B + '/body-cream-bomb-one-200ml---wepink-611/p',
    lines: ['Extratos de Amora, Cereja', 'e Rosa Mosqueta', '+ Nano Vitamina E', 'e Óleo de Groselha Negra'] },
  { id: 'bc-ruby-rhodolite', of: 'ruby-rhodolite', name: 'Body Cream Ruby Rhodolite', price: 35.9, list: 115, url: B + '/body-cream-ruby-rhodolite-200ml---wepink-466/p',
    lines: ['Extratos de Baunilha,', 'Pera e Cereja', '+ Nano Vitamina E', 'e Óleo de Sândalo'] }
];

export const PERFUMES = [
  { id: 'pf-fatal-pink', of: 'fatal-pink', name: 'Fatal Pink 100ml', price: 87.9, list: 329, shape: 'flacon', url: B + '/desod-col-fatal-pink-100-ml---wepink--572/p' },
  { id: 'pf-fatal-black', of: 'fatal-black', name: 'Fatal Black For Her 100ml', price: 92.9, list: 329, shape: 'flacon', url: B + '/fatal-black-for-her-desodorante-colonia-100ml---wepink/p' },
  { id: 'pf-bomb-one', of: 'bomb-one', name: 'Bomb One 100ml', price: 87.9, list: 329, shape: 'sphere', url: B + '/desod-col-bomb-one-100ml---wepink-524/p' }
];

export const byId = id => SPLASHES.find(s => s.id === id);
export const brl = v => 'R$ ' + v.toFixed(2).replace('.', ',');
