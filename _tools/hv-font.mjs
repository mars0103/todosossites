import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://havaianas.com.br/',{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000);
console.log(JSON.stringify(await p.evaluate(()=>{const o={}; for(const s of ['body','h1','h2','h3','button','a']){const e=document.querySelector(s); if(e){const c=getComputedStyle(e); o[s]=[c.fontFamily.slice(0,70),c.fontSize,c.fontWeight,c.color,c.textTransform]}} const lg=document.querySelector('header img, header svg, a[href="/"] img'); o.logo=lg?(lg.outerHTML.slice(0,200)):null; return o;}),null,1));
await b.close();
