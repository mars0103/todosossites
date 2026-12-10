import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://www.havaianas.com.br/',{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000);
const links=await p.evaluate(()=>[...new Set([...document.querySelectorAll('a')].map(a=>a.href+' | '+(a.innerText||'').trim().slice(0,40)))].filter(s=>/havaianas/.test(s)).slice(0,120)); console.log(links.join('\n'));
await b.close();
