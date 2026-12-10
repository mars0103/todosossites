import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const all=[];
for (let i=1;i<=33;i++){
  const url = i==1?'https://www.vonixx.com.br/produtos/':`https://www.vonixx.com.br/produtos/page/${i}/`;
  try{ await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(1500);
  await p.evaluate(async()=>{for(let y=0;y<4000;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,150))}});
  const items = await p.evaluate(()=>[...document.querySelectorAll('a[href*="/produto/"]')].map(a=>{const c=a.closest('div,li,article')||a; return {href:a.href, txt:a.innerText.trim().replace(/\n+/g,' | ').slice(0,200), img:(a.querySelector('img:not([src^=data])')||{}).src}}));
  all.push(...items); console.log(i, items.length);}catch(e){console.log('err',i)}
}
fs.writeFileSync('D:/sites/out/vx/list.json', JSON.stringify(all,null,1));
await b.close();
