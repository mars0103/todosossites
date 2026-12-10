import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome', headless:false });
const ctx = await b.newContext({viewport:{width:1440,height:900}});
const p = await ctx.newPage();
const imgs=new Set();
p.on('response',r=>{const u=r.url(); if(/\.(png|jpe?g|webp|svg|gif)(\?|$)/i.test(u)) imgs.add(u)});
for (const [name,url] of [['cardapio','https://www.subway.com.br/cardapio'],['home','https://www.subway.com.br/']]) {
  await p.goto(url,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(4000);
  try{await p.click('text=Rejeitar Todos',{timeout:2000})}catch{}
  for(let i=0;i<14;i++){await p.mouse.wheel(0,600);await p.waitForTimeout(500)}
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(800);
  await p.screenshot({path:`out/sub/${name}-d-full.jpg`,type:'jpeg',quality:70,fullPage:true});
  fs.writeFileSync(`out/sub/${name}.txt`, await p.evaluate(()=>document.body.innerText));
  const links=await p.evaluate(()=>[...new Set([...document.querySelectorAll('a')].map(a=>a.href))]);
  fs.writeFileSync(`out/sub/${name}-links.txt`, links.join('\n'));
  fs.writeFileSync(`out/sub/${name}.html`, await p.content());
}
fs.writeFileSync('out/sub/imgs2.txt',[...imgs].join('\n'));
await b.close();
