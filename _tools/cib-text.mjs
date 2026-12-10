import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({locale:'pt-BR'})).newPage();
await p.goto('https://chinainbox.com.br/cardapio',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
const t=await p.evaluate(()=>document.body.innerText);
const i=t.indexOf('China Bowl Carne com Batata'); console.log(t.slice(i,i+2600));
const j=t.indexOf('Bowls Colecionáveis',t.indexOf('Delivery')+10); console.log('=====',t.slice(t.lastIndexOf('Bowl Tigre')-200,t.lastIndexOf('Bowl Tigre')+900));
const k=t.indexOf('Pelúcia Surpresa'); console.log('=====',t.slice(k-50,k+600));
await b.close();
