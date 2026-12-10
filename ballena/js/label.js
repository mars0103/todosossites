// Rótulos das garrafas: arte extraída dos PDFs oficiais de rótulo (doce de leite e morango), rasterizada em assets/label-*.png
// com fundo transparente (a tinta rosa é a própria garrafa). Coco e chocolate NÃO têm PDF: derivados do layout do morango/doce de leite
// (troca da linha do sabor; chocolate com mancha marrom e textos rosa, como nas fotos de varejo). São dedução.
export const LABEL_W = 2816, LABEL_H = 3422;
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
export const loadLabel = flavor => loadImg(`assets/label-${flavor}.png`);
