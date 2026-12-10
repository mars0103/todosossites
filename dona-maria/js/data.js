/* Dados do cardápio (preços fictícios) */
window.DM_DATA = (function () {
  const F = (id) => 'assets/food/' + id + '.webp';
  const it = (id, name, price, img) => ({ id, name, price, img: F(img || id) });
  const STEPS = [
    { key: 'base', title: 'A BASE', desc: 'Escolha um arroz para a sua marmita', slots: ['base'],
      items: [it('arroz-branco', 'Arroz branco', 3), it('arroz-integral', 'Arroz integral', 4), it('arroz-grega', 'Arroz à grega', 5), it('baiao', 'Baião de dois', 7)] },
    { key: 'feijao', title: 'O FEIJÃO', desc: 'Escolha um feijão para a sua marmita', slots: ['feijao'],
      items: [it('feijao-carioca', 'Feijão carioca', 3), it('feijao-preto', 'Feijão preto', 3), it('tropeiro', 'Tropeiro', 6), it('feijoada', 'Feijoada', 9)] },
    { key: 'fogao', title: 'DO FOGÃO', desc: 'Escolha uma mistura para a sua marmita', slots: ['fogao'],
      items: [it('bife', 'Bife acebolado', 9), it('frango', 'Frango grelhado', 8), it('linguica', 'Linguiça calabresa', 7), it('carne-panela', 'Carne de panela', 9), it('strogonoff', 'Strogonoff', 9)] },
    { key: 'verde', title: 'ALGO VERDE', desc: 'Escolha um verde para a sua marmita', slots: ['verde'],
      items: [it('couve', 'Couve refogada', 3), it('salada', 'Salada de alface e tomate', 3), it('brocolis', 'Brócolis', 4), it('quiabo', 'Quiabo', 4)] },
    { key: 'acomp', title: 'O ACOMPANHAMENTO', desc: 'Escolha até dois acompanhamentos', slots: ['acomp1', 'acomp2'], multi: 2,
      items: [it('farofa', 'Farofa', 3), it('batata', 'Batata frita', 6), it('ovo', 'Ovo frito', 3), it('banana', 'Banana frita', 4), it('pure', 'Purê', 5), it('macarrao', 'Macarrão', 5), it('vinagrete', 'Vinagrete', 3)] },
    { key: 'fechar', title: 'FECHAR', desc: 'Escolha o tamanho e, se quiser, uma bebida', slots: [], final: true, items: [] }
  ];
  const SIZES = [
    { id: 'size-P', code: 'P', name: 'Marmita P', price: 24 },
    { id: 'size-M', code: 'M', name: 'Marmita M', price: 29 },
    { id: 'size-G', code: 'G', name: 'Marmita G', price: 34 }
  ];
  const DRINKS = [
    { id: 'drink-suco', code: 'suco', name: 'Suco de laranja', price: 6, color: '#FF9A1F' },
    { id: 'drink-guarana', code: 'guarana', name: 'Guaraná', price: 7, color: '#C8431C' },
    { id: 'drink-agua', code: 'agua', name: 'Água', price: 4, color: '#9FD8F2' }
  ];
  // posição de cada divisória no tabuleiro (fração da imagem)
  const SLOTS = {
    base:   { cx: .252, cy: .511, w: .412, h: .830, r: 9 },
    feijao: { cx: .720, cy: .222, w: .465, h: .190, r: 12 },
    fogao:  { cx: .611, cy: .778, w: .232, h: .225, r: 10 },
    verde:  { cx: .611, cy: .493, w: .232, h: .195, r: 10 },
    acomp1: { cx: .861, cy: .778, w: .216, h: .225, r: 10 },
    acomp2: { cx: .861, cy: .493, w: .216, h: .195, r: 10 }
  };

  return { STEPS, SIZES, DRINKS, SLOTS };
})();
