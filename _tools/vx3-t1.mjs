import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+': '+m.text())});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
const o='D:/sites/out/vx/3d-dev/';
await p.screenshot({path:o+'01-choose.png'});
await p.click('#btnEnter'); await p.waitForTimeout(1500);
await p.screenshot({path:o+'02-wash.png'});
for(const [id,n] of [['vfloc','03-foam'],['jet','04-rinse'],['izer','05-izer']]){ await p.evaluate(i=>__vx.tap(i),id); await p.waitForTimeout(2200); await p.screenshot({path:o+n+'.png'}); }
console.log(JSON.stringify(await p.evaluate(()=>__vx.M)));
console.log('errors',errs); await b.close();
