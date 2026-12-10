import { chromium } from 'playwright';
import fs from 'fs';
const OUT='D:/sites/wepink/_src/site';
const b = await chromium.launch({ channel: 'chrome' });
const ctx=await b.newContext({ viewport:{width:430,height:932}, deviceScaleFactor:3, isMobile:true, hasTouch:true, locale:'pt-BR', userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const p=await ctx.newPage();
const res=new Set(); p.on('response', r=>{ const u=r.url(); if(/file-manager/.test(u)) res.add(u); });
await p.goto('https://www.wepink.com.br/',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
for(let i=0;i<8;i++){ await p.evaluate(()=>{const a=document.querySelector('[class*=sliderRightArrow]'); a&&a.click();}); await p.waitForTimeout(1200);}
const imgs=await p.evaluate(()=>[...document.images].map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight})).filter(i=>/file-manager/.test(i.src)&&i.w>500));
fs.writeFileSync(`${OUT}/mob.json`,JSON.stringify({imgs,res:[...res]},null,1)); console.log(imgs);
await b.close();
