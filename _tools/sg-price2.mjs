import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const terms=['Forno Elétrico 44 litros','Forno Elétrico 54 litros','Forno Elétrico 60 litros','Depurador Exaustor Slim Touch','Depurador de ar Slim','Fogão Master Grill','Fogão Max Glass','Fogão Neo Glass','Tanquinho Lavamax Eco 10kg'];
const all={};
for(const t of terms){
  await p.goto('https://www.suggar.com.br/busca?busca='+encodeURIComponent(t),{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForTimeout(5000);
  for(let i=0;i<4;i++){await p.mouse.wheel(0,1500);await p.waitForTimeout(700);}
  const items = await p.evaluate(()=>{
    const out=[];
    document.querySelectorAll('a[href]').forEach(a=>{
      const card=a.closest('[class*=product], [class*=Product], li, article'); if(!card) return;
      const txt=card.innerText.trim(); if(!/R\$|esgotado/i.test(txt)) return;
      out.push({href:a.href,txt:txt.replace(/\n+/g,' | ').slice(0,200)});
    });
    const seen=new Set(); return out.filter(o=>!seen.has(o.href)&&seen.add(o.href));
  });
  all[t]=items; console.log('##',t); items.forEach(i=>console.log(i.txt,' -> ',i.href));
}
fs.writeFileSync('out/sg/prices.json',JSON.stringify(all,null,1));
await b.close();
