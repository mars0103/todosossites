import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch();
const p = await b.newPage({ viewport:{width:1440,height:900}, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', locale:'pt-BR' });
const urls=[];
p.on('response',r=>{const u=r.url(); if(/caixa\.gov\.br/.test(u)&&/\.(css|woff2?|ttf|svg|webp|png|jpg)(\?|$)/i.test(u)) urls.push(u)});
await p.goto('https://www.caixa.gov.br/Paginas/home-caixa.aspx',{waitUntil:'networkidle',timeout:90000}).catch(e=>console.log('goto',e.message));
await p.waitForTimeout(3000);
for(let y=0;y<9000;y+=600){await p.evaluate(v=>scrollTo(0,v),y);await p.waitForTimeout(400)}
fs.writeFileSync('C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/urls.txt',[...new Set(urls)].join('\n'));
fs.writeFileSync('C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/home.html',await p.content());
const imgs = await p.evaluate(()=>[...document.querySelectorAll('img,source')].map(i=>i.currentSrc||i.src||i.srcset).filter(Boolean));
console.log([...new Set(imgs)].join('\n'));
await b.close();
