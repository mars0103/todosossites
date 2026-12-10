import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'})).newPage();
const urls=['https://www.gillette.com.br/pt-br/produtos/aparelhos-de-barbear/aparelho-de-barbear-fusion5','https://www.gillette.com.br/pt-br/produtos/aparelhos-de-barbear/mach3-carbono','https://www.gillette.com.br/pt-br/produtos/aparelhos-descartaveis','https://www.gillette.com.br/pt-br/produtos/styler/aparador-multifuncional-gillette-styler','https://www.gillette.com.br/pt-br/produtos/geis-e-espumas-de-barbear','https://www.gillette.com.br/pt-br/produtos/aparelhos-de-barbear/aparelho-de-barbear-mach3'];
for(const u of urls){ try{ await p.goto(u,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(3500); await p.mouse.wheel(0,1500); await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>({t:document.title,h:[...document.querySelectorAll('h1,h2,h3')].map(x=>x.textContent.trim()).slice(0,14),imgs:[...document.images].map(i=>i.currentSrc||i.src).filter(s=>/ctfassets/.test(s)).slice(0,25),txt:document.body.innerText.slice(0,1500)}));
 console.log('==',u);console.log(JSON.stringify(r,null,1)); await p.screenshot({path:'out/gil-ref-'+urls.indexOf(u)+'p.png'});}catch(e){console.log('ERR',u,e.message.slice(0,100))}}
await b.close();
