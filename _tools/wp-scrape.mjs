import { chromium } from 'playwright';
import fs from 'fs';
const OUT='D:/sites/wepink/_src/site';
const url=process.argv[2]||'https://www.wepink.com.br/', tag=process.argv[3]||'home';
const b = await chromium.launch({ channel: 'chrome', headless:true });
const ctx=await b.newContext({ viewport:{width:1440,height:900}, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
const p=await ctx.newPage();
const res=[]; p.on('response', r=>{ const u=r.url(); if(/\.(svg|woff2?|ttf|otf|png|jpe?g|webp|avif)(\?|$)/i.test(u)||/font|image/.test(r.headers()['content-type']||'')) res.push(u); });
await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
for(let i=0;i<25;i++){ await p.mouse.wheel(0,900); await p.waitForTimeout(350);} await p.waitForTimeout(2000);
await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(800);
await p.screenshot({path:`${OUT}/${tag}-top.png`});
await p.screenshot({path:`${OUT}/${tag}-full.png`, fullPage:true}).catch(e=>console.log('full fail',e.message));
const info=await p.evaluate(()=>{
 const cnt={}, fonts={}, bg={};
 for(const el of document.querySelectorAll('body *')){ const cs=getComputedStyle(el); if(el.offsetWidth<1) continue; const f=cs.fontFamily+' | '+cs.fontWeight; if(el.childNodes.length && [...el.childNodes].some(n=>n.nodeType==3&&n.textContent.trim())) fonts[f]=(fonts[f]||0)+1; cnt[cs.color]=(cnt[cs.color]||0)+1; bg[cs.backgroundColor]=(bg[cs.backgroundColor]||0)+1; }
 const ff=[...document.fonts].map(f=>f.family+' '+f.weight+' '+f.status);
 const imgs=[...document.images].map(i=>({src:i.currentSrc||i.src,alt:i.alt,w:i.naturalWidth,h:i.naturalHeight}));
 const links=[...document.querySelectorAll('a')].map(a=>a.href).filter((v,i,a)=>a.indexOf(v)==i);
 const svgs=[...document.querySelectorAll('header svg, [class*=logo] svg')].map(s=>s.outerHTML.slice(0,3000));
 return {title:document.title, fonts, color:cnt, bg, ff:[...new Set(ff)], imgs, links, svgs, text:document.body.innerText.slice(0,8000)};
});
info.res=[...new Set(res)];
fs.writeFileSync(`${OUT}/${tag}.json`, JSON.stringify(info,null,1));
console.log(info.title, Object.keys(info.fonts).length, info.imgs.length, info.res.length);
await b.close();
