// Linhas e tamanhos (nomes e volumes do site stanley1913.com.br; medidas em cm são aproximações de modelagem, não dimensões oficiais).
export const LINES = [
  { id:'quencher', name:'Quencher H2.0 FlowState', short:'Quencher H2.0', sub:'Tumbler com alça, tampa FlowState de 3 posições e canudo.', lid:'flowstate', handle:true,
    sizes:[
      { id:'591',  label:'591 ml',  oz:'20 oz', H:19.4, rb:3.55, rt:4.55 },
      { id:'887',  label:'887 ml',  oz:'30 oz', H:22.8, rb:3.80, rt:5.00 },
      { id:'1180', label:'1,18 L',  oz:'40 oz', H:26.4, rb:4.05, rt:5.30 } ] },
  { id:'protour', name:'Quencher ProTour Flip Straw', short:'Quencher ProTour', sub:'Antivazamento, tampa flip com canudo que sobe, e alça.', lid:'flip', handle:true,
    sizes:[
      { id:'591',  label:'591 ml',  oz:'20 oz', H:19.4, rb:3.55, rt:4.55 },
      { id:'887',  label:'887 ml',  oz:'30 oz', H:22.8, rb:3.80, rt:5.00 },
      { id:'1180', label:'1,18 L',  oz:'40 oz', H:26.4, rb:4.05, rt:5.30 } ] },
  { id:'iceflow', name:'IceFlow Aerolight Flip Straw', short:'IceFlow Aerolight', sub:'Garrafa leve com tampa flip, canudo e alça de transporte.', lid:'iceflow', handle:false,
    sizes:[
      { id:'473',  label:'473 ml',  oz:'16 oz', H:19.0, rb:3.30, rt:3.45, neck:0.28 },
      { id:'710',  label:'710 ml',  oz:'24 oz', H:24.2, rb:3.50, rt:3.62, neck:0.30 },
      { id:'1100', label:'1,1 L',   oz:'37 oz', H:29.6, rb:3.95, rt:4.05, neck:0.32 } ] },
  { id:'copo', name:'Copo Térmico com Tampa', short:'Copo Térmico', sub:'Copo clássico de mesa com tampa deslizante.', lid:'slide', handle:false,
    sizes:[
      { id:'354',  label:'354 ml',  oz:'12 oz', H:11.2, rb:3.05, rt:4.20 },
      { id:'473',  label:'473 ml',  oz:'16 oz', H:13.4, rb:3.30, rt:4.55 } ] }
];
export function getLine(id){ return LINES.find(l=>l.id===id) || LINES[0]; }
export function getSpec(lineId,sizeId){
  const l=getLine(lineId); const s=l.sizes.find(x=>x.id===sizeId)||l.sizes[Math.min(1,l.sizes.length-1)];
  return { line:l, size:s, ...s, lid:l.lid, handle:l.handle };
}
