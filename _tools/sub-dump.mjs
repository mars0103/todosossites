import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome', headless:false });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const imgs=new Set();
p.on('response',r=>{const u=r.url(); if(/\.(png|jpe?g|webp|svg)(\?|$)/i.test(u)||/image/.test(r.headers()['content-type']||'')) imgs.add(u)});
await p.goto(process.argv[2],{waitUntil:'domcontentloaded'}); await p.waitForTimeout(4000);
try{await p.click('text=Rejeitar Todos',{timeout:3000})}catch{}
await p.waitForTimeout(4000);
for(let i=0;i<8;i++){await p.mouse.wheel(0,700);await p.waitForTimeout(700)}
const links=await p.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.innerText.trim().replace(/\n/g,' ')+' => '+a.href).filter(x=>x.length>6));
console.log(links.join('\n'));
await p.screenshot({path:'out/sub/home.jpg',type:'jpeg',quality:70});
fs.writeFileSync('out/sub/imgs.txt',[...imgs].join('\n'));
console.log(imgs.size,'imgs');
await b.close();
