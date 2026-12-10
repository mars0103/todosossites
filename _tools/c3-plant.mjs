import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 } })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/coca3d/',{waitUntil:'domcontentloaded'});
await p.waitForFunction('window.__c3',{timeout:60000}); await p.waitForTimeout(3600); await p.screenshot({path:'out/c3-p-hero.png'});
await p.evaluate(()=>document.querySelector('#como').scrollIntoView({behavior:'instant'})); await p.waitForTimeout(2600); await p.screenshot({path:'out/c3-p-como.png'});
console.log(JSON.stringify(errs)); await b.close();
