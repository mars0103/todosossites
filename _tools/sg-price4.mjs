import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const terms=['Forno Elétrico 44','Forno Elétrico 54','Forno Elétrico 60','Slim Touch','Depurador Slim','Master Grill','Max Glass','Neo Glass','Lavamax Eco 10kg'];
const all={};
for(const t of terms){
  await p.goto('https://www.suggar.com.br/busca?busca='+encodeURIComponent(t),{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForTimeout(5000);
  for(let i=0;i<5;i++){await p.mouse.wheel(0,1500);await p.waitForTimeout(600);}
  let txt=await p.evaluate(()=>document.body.innerText);
  const s=txt.indexOf('Data Lançamento'), e=txt.indexOf('Siga-nos');
  txt=txt.slice(s+15,e);
  const links=await p.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>[a.innerText.trim(),a.href]).filter(x=>x[0].length>15&&/Suggar|Fog|Forno|Depur|Tanq/i.test(x[0])));
  all[t]={txt,links}; console.log('##',t); console.log(txt.replace(/\n\s*\n/g,'\n'));
}
fs.writeFileSync('out/sg/prices.json',JSON.stringify(all,null,1));
await b.close();
