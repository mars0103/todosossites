import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{width:1440,height:900} })).newPage();
await p.goto('http://localhost:5174/suggar/?x='+Date.now(),{waitUntil:'domcontentloaded'}); const t=Date.now();
for (const ms of [600,1800,6000]) { await p.waitForTimeout(ms-(Date.now()-t)); await p.screenshot({path:`D:/sites/_tools/out/sg-s${ms}.png`}); }
await b.close();
