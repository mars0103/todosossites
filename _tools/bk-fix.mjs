import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:5174/bk/',{waitUntil:'networkidle'}); await p.waitForTimeout(5000);
await p.evaluate(()=>document.querySelector('#m-go').scrollIntoView({block:'center'})); await p.waitForTimeout(1500);
await p.click('#m-go',{force:true}); await p.waitForTimeout(5000);
const ings = await p.$$('.ing'); 
for (const i of ings.slice(0,6)) { await i.click({force:true}).catch(()=>{}); await p.waitForTimeout(900); }
await p.click('#b-close',{force:true}); await p.waitForTimeout(2500);
await p.locator('#b-stage').screenshot({path:'out/bk-fix.png'}).catch(async()=>{ await p.screenshot({path:'out/bk-fix.png'}); });
console.log('ings', ings.length, 'erros', JSON.stringify(errs));
await b.close();
