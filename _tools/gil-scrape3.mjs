import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'})).newPage();
for(const u of ['https://www.gillette.com.br/pt-br/produtos/aparelhos-descartaveis','https://www.gillette.com.br/pt-br/produtos/aparelhos-de-barbear/mach3-carbono','https://www.gillette.com.br/pt-br/produtos/geis-e-espumas-de-barbear']){
 await p.goto(u,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(3000); for(let i=0;i<8;i++){await p.mouse.wheel(0,700);await p.waitForTimeout(500)}
 const r=await p.evaluate(()=>[...document.images].filter(i=>/ctfassets/.test(i.currentSrc)&&i.naturalWidth>200).map(i=>i.alt.slice(0,50)+' | '+i.naturalWidth+'x'+i.naturalHeight+' | '+i.currentSrc.split('/').slice(-3).join('/')));
 console.log('==',u);console.log(r.join('\n'));}
await b.close();
