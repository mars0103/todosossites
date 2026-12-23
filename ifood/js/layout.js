/* =========================================================
   iFood conceito | LAYOUT compartilhado (decoração, multidão e piso)
   Todas as medidas em metros. Eixo -Z aponta para o fundo da loja.
   ========================================================= */
export const L = {
  lanesX: [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5],   // corredores entre gôndolas
  ZF: -7.2, ZB: -38.8, ZR: 4.6, ZI: 0.5,           // linhas de circulação (frente das gôndolas, fundo, frente da loja, atrás das ilhas)
  LZ: [-7.2, -12, -16, -20, -24, -28, -32, -35, -38.8],
  conn: [-12.5, -4.5, 4.5, 12.5],                   // conectores verticais livres de ilhas
  // caixas: 3 faixas ao longo de X, fila crescendo para -X
  checkout: { zs: [6.3, 8.8, 11.3], custX: 12.5, step: 1.6, belt: [13.9, 16.9], cab: [16.9, 17.5], cashierX: 17.95, exitX: 19.9, exitZ: 4.3 },
  entry: { z: 6.5, half: 1.3 },                     // porta de entrada na parede esquerda
  exit: { z: 4.3, half: 1.3 },                      // porta de saída na parede direita
  pickup: { x0: -16.3, x1: -11.3, z: 10.4 },        // balcão Retirada iFood
  produce: { x: -15, z: -2.0, w: 3.6, d: 1.5 },     // hortifruti
  bakery: { x: 15, z: -2.0, w: 3.6, d: 1.5 },       // padaria
  fridgeZ: -41.4,                                   // geladeiras na parede do fundo
  depot: { x: -19.4, z: -38.2 },                    // reposição (paletes)
};
