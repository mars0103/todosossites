import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://www.flamengo.com.br/futebol/proximos-jogos',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
console.log((await p.evaluate(()=>document.body.innerText)).slice(0,2200));
await p.goto('https://www.flamengo.com.br/',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(5000);
console.log('---HOME'); console.log((await p.evaluate(()=>document.body.innerText)).slice(0,900));
await b.close();
