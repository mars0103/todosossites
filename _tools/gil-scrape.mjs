import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'})).newPage();
const urls=['https://www.gillette.com.br/pt-br','https://www.gillette.com.br/pt-br/shaving-products/razors','https://www.gillette.com.br/pt-br/shaving-products/shave-prep'];
const imgs=new Set();
p.on('response',r=>{const u=r.url(); if(/\.(png|jpg|jpeg|webp|svg)(\?|$)/i.test(u)||r.headers()['content-type']?.startsWith('image/')) imgs.add(u)});
for(const u of urls){ try{ await p.goto(u,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000); await p.mouse.wheel(0,3000); await p.waitForTimeout(2000);
 console.log('==',u, await p.title());
 const info=await p.evaluate(()=>{const cs=getComputedStyle(document.body); const h=document.querySelector('h1,h2'); return {font:cs.fontFamily,bg:cs.backgroundColor,color:cs.color,h:h&&getComputedStyle(h).fontFamily, links:[...document.querySelectorAll('a')].map(a=>a.href+' | '+a.textContent.trim().slice(0,50)).filter(x=>/shaving|razor|gel|foam|mach|fusion|prest|styler/i.test(x)).slice(0,60)}});
 console.log(JSON.stringify(info,null,1)); await p.screenshot({path:'out/gil-ref-'+urls.indexOf(u)+'.png'});
}catch(e){console.log('ERR',u,e.message.slice(0,100))}}
console.log([...imgs].filter(u=>/gillette|pgcdn|scene7|assets/i.test(u)).slice(0,120).join('\n'));
await b.close();
