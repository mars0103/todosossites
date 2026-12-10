import { chromium } from 'playwright';
import fs from 'fs';
const OUT='D:/sites/wepink/_src/site';
const b = await chromium.launch({ channel: 'chrome' });
const p=await (await b.newContext({ viewport:{width:1920,height:1080}, locale:'pt-BR'})).newPage();
const res=new Set(); p.on('response', async r=>{ const u=r.url(); if(/file-manager|cdninstagram|fbcdn/.test(u)) res.add(u); });
await p.goto('https://www.wepink.com.br/',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
for(let i=0;i<8;i++){ await p.screenshot({path:`${OUT}/car-${i}.png`, clip:{x:0,y:180,width:1920,height:640}}); const nx=await p.$('[class*=sliderRightArrow], [class*=arrowRight], .vtex-slider-layout-0-x-sliderRightArrow'); if(nx) await nx.click().catch(()=>{}); await p.waitForTimeout(1500); }
for(let i=0;i<30;i++){ await p.mouse.wheel(0,700); await p.waitForTimeout(300);} await p.waitForTimeout(3000);
const ig=await p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>/cdninstagram|fbcdn/.test(i.currentSrc||i.src)).map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight,alt:i.alt})));
const igl=await p.evaluate(()=>[...document.querySelectorAll('a')].filter(a=>/instagram/.test(a.href)).map(a=>a.href));
fs.writeFileSync(`${OUT}/ig.json`,JSON.stringify({ig,igl,res:[...res]},null,1));
console.log(ig.length, igl.slice(0,20));
await b.close();
