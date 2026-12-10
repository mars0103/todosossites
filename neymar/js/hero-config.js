/* =========================================================
   HERO — troque a foto aqui (um caminho só).
   src: imagem recortada (PNG/WebP com fundo transparente, ou com fundo neutro).
   w/h: tamanho em pixels da imagem (define a proporção; nada é cortado).
   irises: centro (x, y) e raio (r) de cada íris, normalizados pela LARGURA (r)
           e por largura/altura (x/y) da imagem; lidTop/lidBottom = y das pálpebras
           (normalizado pela altura) para o efeito não passar por cima delas.
   focus: ponto (normalizado) para onde o zoom de rolagem converge (entre os olhos).
   ========================================================= */
export const HERO = {
  src: 'img/hero.webp',
  w: 798, h: 1002,
  alt: 'Retrato de Neymar Jr. com a camisa da Seleção Brasileira, olhando para o lado',
  focus: { x: .532, y: .43 },
  irises: [
    { x: .4120, y: .4304, r: .0190, lidTop: .4195, lidBottom: .4430 },
    { x: .6532, y: .4291, r: .0162, lidTop: .4210, lidBottom: .4416 }
  ]
};
