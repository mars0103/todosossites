import { chromium } from 'playwright';
import fs from 'node:fs';
const slugs = process.argv.slice(2);
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const out={};
for (const s of slugs){
  const url='https://www.vonixx.com.br/produto/'+s+'/';
  try{ await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(2500);
   out[s]=await p.evaluate(()=>({title:document.title, text:document.querySelector('main')?.innerText||document.body.innerText, imgs:[...document.images].map(i=>i.currentSrc||i.src).filter(x=>x.includes('/uploads/')), og:(document.querySelector('meta[property="og:image"]')||{}).content}));
   console.log('ok',s)}catch(e){console.log('err',s)}
}
fs.writeFileSync('D:/sites/out/vx/prods.json',JSON.stringify(out,null,1));
await b.close();
