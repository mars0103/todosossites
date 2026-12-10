import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+': '+m.text().slice(0,600))});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
console.log(await p.evaluate(()=>{const s=__vx.car.samples; const z=s.zone; const sum=a=>a.reduce((x,y)=>x+y,0)/a.length; return JSON.stringify({N:s.N,glass:sum(z.glass),rub:sum(z.rub),paint:sum(z.paint),zimg:__vx.car.zoneImg.map(q=>[q.w,q.h,q.d[0],q.d[1],q.d[2],q.d[3]]), box:__vx.car.box})}));
console.log('errors',errs.slice(0,5)); await b.close();
