import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5173/ifood/',{waitUntil:'networkidle'});
await p.waitForFunction(()=>window.__ifood&&window.__ifood.isReady(),null,{timeout:120000});
await p.click('.h-foot .credits-link'); await p.waitForTimeout(1500);
await p.screenshot({path:'out/ifood-credits.png'});
console.log(JSON.stringify(errs)); await b.close();
