import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome' });
const out='D:/sites/_tools/out/';
const imgs=new Set();
for (const [name,url] of [['home','https://www.milkymoo.com.br/'],['cardapio','https://www.milkymoo.com.br/cardapio']]) {
  for (const [tag,w,h,dsf] of [['d',1440,900,1],['m',390,844,2]]) {
    const ctx = await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf}); const p = await ctx.newPage();
    p.on('response',r=>{const u=r.url(); if(/\.(png|jpg|jpeg|webp|svg|gif|woff2?)(\?|$)/i.test(u)||u.includes('_next/image')) imgs.add(u)});
    await p.goto(url,{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
    const total = await p.evaluate(()=>document.documentElement.scrollHeight);
    for (let y=0;y<total;y+=h*0.9){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(500);}
    await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(800);
    await p.screenshot({path:`${out}mmref-${name}-${tag}-full.png`,fullPage:true});
    if(tag==='d'){
      fs.writeFileSync(`${out}mmref-${name}.txt`, await p.evaluate(()=>document.body.innerText));
      fs.writeFileSync(`${out}mmref-${name}.html`, await p.content());
      const css = await p.evaluate(()=>{const s=new Set();const r=[];document.querySelectorAll('*').forEach(e=>{const c=getComputedStyle(e);r.push(c.color,c.backgroundColor,c.fontFamily)});return [...new Set(r)].slice(0,200)});
      fs.writeFileSync(`${out}mmref-${name}-styles.json`, JSON.stringify(css,null,1));
    }
    await ctx.close();
  }
}
fs.writeFileSync(out+'mmref-imgs.txt',[...imgs].join('\n'));
await b.close();
