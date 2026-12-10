import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
for (const [u,n] of [['https://www.flamengo.com.br/','home'],['https://www.flamengo.com.br/futebol/elenco','elenco']]) {
  try { await p.goto(u,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(5000);
    try { await p.click('button:has-text("Aceitar")',{timeout:2500}); } catch(e){}
    await p.screenshot({path:`out/fla/${n}.png`}); console.log(n, await p.title(), await p.evaluate(()=>document.documentElement.scrollHeight));
    if(n==='elenco'){ const t=await p.evaluate(()=>document.body.innerText.slice(0,3500)); console.log(t); }
  } catch(e){ console.log(n,'ERRO',String(e).slice(0,100)); }
}
await b.close();
