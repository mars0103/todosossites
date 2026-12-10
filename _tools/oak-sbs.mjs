import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/oakley/?m=holbrook&face=1&tab=comparar',{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
for (const m of ['holbrook','sutro','gascan']) { await p.evaluate(m=>{window.__fit.selectModel(m);},m); await p.waitForTimeout(900); await p.evaluate(()=>document.querySelector('#bTray').click()); }
await p.evaluate(()=>window.__fit.goTab('comparar')); await p.waitForTimeout(400);
await p.screenshot({path:'D:/sites/_tools/out/oak-tray-d.png'});
await p.click('#bCompare'); await p.waitForTimeout(2500);
await p.screenshot({path:'D:/sites/_tools/out/oak-sbs-d.png'});
await b.close();
