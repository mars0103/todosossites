import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome', headless:false });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const ids=process.argv.slice(2);
for (const id of ids){
  await p.goto('https://www.subway.com.br/cardapio/'+id,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(3500);
  try{await p.click('text=Rejeitar Todos',{timeout:1500})}catch{}
  const t=await p.evaluate(()=>document.querySelector('main')?.innerText||document.body.innerText);
  console.log('=== '+id+'\n'+t.slice(0,1500));
  if(id===ids[0]) await p.screenshot({path:'out/sub/det.jpg',type:'jpeg',quality:70});
}
await b.close();
