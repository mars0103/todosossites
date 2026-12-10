import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const terms=['Forno Elétrico 44','Forno Elétrico 54','Forno Eletrico Suggar 60L','Slim Touch','Depurador Slim','Master Grill','Max Glass','Neo Glass','Lavamax Eco 10kg'];
const links=new Map();
for(const t of terms){
  await p.goto('https://www.suggar.com.br/busca?busca='+encodeURIComponent(t),{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForTimeout(4000);
  for(let i=0;i<4;i++){await p.mouse.wheel(0,1500);await p.waitForTimeout(500);}
  const ls=await p.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>[a.innerText.trim().split('\n')[0],a.href]).filter(x=>/forno|depurador|fog|tanquinho/i.test(x[0])&&x[0].length<120));
  for(const [n,h] of ls) if(!links.has(h)) links.set(h,n);
}
const want=/(Bancada 44|Bancada 54|60L Preto|Depurador de ar Slim (Touch )?[68]0 Cm|Master Grill [45] Queimadores (PRIX|Preto)|Max Glass [45] Queimadores Preto|Neo Glass [45] Queimadores|Lavamax Eco 10kg)/i;
const out=[];
for(const [h,n] of links){
  if(!want.test(n)) continue;
  try{
    await p.goto(h,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(3500);
    const d=await p.evaluate(()=>{
      const imgs=[...new Set([...document.querySelectorAll('img')].map(i=>i.currentSrc||i.src).filter(s=>/fbitsstatic|\/img\/p\//i.test(s)&&!/icon|logo|selo|banner/i.test(s)))];
      const t=document.body.innerText;
      return {title:document.querySelector('h1')?.innerText, imgs, text:t.slice(0,9000)};
    });
    out.push({name:n,href:h,...d}); console.log('OK',n,d.imgs.length);
  }catch(e){console.log('ERR',n,e.message)}
}
fs.writeFileSync('out/sg/store.json',JSON.stringify(out,null,1));
await b.close();
