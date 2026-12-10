import { chromium } from 'playwright';
const url=process.argv[2]; const out=process.argv[3];
const b=await chromium.launch({channel:'chrome',headless:true});
const p=await (await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'})).newPage();
const nets=[]; p.on('response',r=>{const u=r.url(); if(/json|api|price|color|version/i.test(u)&&!/\.(png|jpg|webp|svg|woff)/.test(u)) nets.push(r.status()+' '+u)});
await p.goto(url,{waitUntil:'networkidle',timeout:60000}).catch(e=>console.log('goto',e.message));
await p.waitForTimeout(3000);
for(let i=0;i<8;i++){await p.mouse.wheel(0,900);await p.waitForTimeout(500)}
const t=await p.evaluate(()=>document.body.innerText);
const links=await p.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.href+' | '+a.innerText.trim().slice(0,40)));
const imgs=await p.evaluate(()=>[...document.querySelectorAll('img')].map(i=>i.currentSrc||i.src).filter(s=>/color|cor|wheel|roda|acess/i.test(s)));
import fs from 'fs'; fs.writeFileSync(out,JSON.stringify({text:t,links,imgs,nets},null,1));
console.log(t.slice(0,3000)); await b.close();
