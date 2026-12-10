import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900, pre=process.argv[4]||'D:/sites/out/vx/3d-light-x-';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,200))});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(3200); await p.waitForFunction(()=>window.__vx&&__vx.S.ready,{timeout:30000}); await p.waitForTimeout(300);
await p.click('#btnEnter'); await p.waitForTimeout(1300);
await p.screenshot({path:pre+'1-sujo.png'});
for(const id of ['vfloc','jet','strike','izer','jet','vmol','jet','vlub','towel','native','glazy','delet','shiny']){ await p.evaluate(i=>__vx.tap(i),id); await p.waitForFunction(()=>!__vx.auto); }
await p.evaluate(()=>__vx.drop()); await p.waitForTimeout(400);
await p.screenshot({path:pre+'2-limpo.png'});
await p.evaluate(()=>__vx.view(1)); await p.waitForTimeout(300); await p.screenshot({path:pre+'3-lateral.png'});
await p.evaluate(()=>{__vx.setColor('pret');__vx.view(0)}); await p.waitForTimeout(300); await p.screenshot({path:pre+'4-preto.png'});
await p.evaluate(()=>{__vx.setColor('bran');__vx.view(3)}); await p.waitForTimeout(300); await p.screenshot({path:pre+'5-branco.png'});
console.log('errors',errs); await b.close();
