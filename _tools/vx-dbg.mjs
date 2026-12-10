import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.evaluate(()=>{__vx.enterWash(); __vx.goKeyIdx(1);});
const seq=process.argv.slice(2);
for(const id of seq){ await p.evaluate(id=>__vx.sweep(id,{gain:1.8}),id); const m=await p.evaluate(()=>__vx.M.ironR); console.log(id,'ironR(mirror,avg6)',m.toFixed(3)); await p.waitForTimeout(200); await p.screenshot({path:`D:/sites/out/vx/dbg-${id}.png`,clip:{x:330,y:330,width:800,height:330}}); }
await b.close();
