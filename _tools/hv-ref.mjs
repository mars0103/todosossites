import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
const urls=['https://www.havaianas.com.br/','https://www.havaianas.com.br/pingentes','https://www.havaianas.com.br/personalize','https://www.havaianas.com.br/chinelos/havaianas-top','https://www.havaianas.com.br/chinelos/havaianas-slim'];
for (const [i,u] of urls.entries()) {
  try { const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4500);
    try { await p.click('button:has-text("Aceitar")',{timeout:2000}); } catch(e){}
    console.log('==',u,r&&r.status(),await p.title(), await p.evaluate(()=>document.documentElement.scrollHeight));
    await p.screenshot({path:`out/hv/ref${i}.png`});
    const t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(0,900)); console.log(t);
    const imgs=await p.evaluate(()=>[...document.querySelectorAll('img')].map(i=>(i.currentSrc||i.src)+' ## '+(i.alt||'')).filter(s=>/pingente|charm|pin/i.test(s)).slice(0,30)); if(imgs.length) console.log(imgs.join('\n'));
  } catch(e){ console.log('ERRO',u,String(e).slice(0,80)); }
}
await b.close();
