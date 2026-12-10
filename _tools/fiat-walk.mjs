import { chromium } from 'playwright';
import fs from 'node:fs';
const [,,url,tag]=process.argv;
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0];
p.setDefaultTimeout(6000);
await p.setViewportSize({width:1440,height:900});
const reqs=[]; p.on('response',r=>{const u=r.url(); if(/content\/dam|fcalatam/.test(u)&&!/offers|location/.test(u)) reqs.push(u)});
await p.goto(url,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(6000);
await p.evaluate(()=>{window.scrollTo(0,0)});
// if in 360 viewer, click voltar
const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
for(let s=0;s<6;s++){
  await p.screenshot({path:`out/fiat-walk-${tag}-${s}.png`});
  fs.writeFileSync(`fiat-raw/walk-${tag}-${s}.txt`,await p.evaluate(()=>document.body.innerText));
  const nb=p.locator('button.next-button').first();
  if(!(await nb.count())){console.log('no next');break}
  console.log(s,(await nb.innerText()).trim());
  await nb.click({force:true}).catch(e=>console.log('clickerr')); await p.waitForTimeout(3500);
}
fs.writeFileSync(`fiat-raw/walk-${tag}-reqs.txt`,[...new Set(reqs)].join('\n'));
process.exit(0);
