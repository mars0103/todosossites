import { chromium } from 'playwright';
const out=process.argv[2];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:90000}); await p.waitForTimeout(1500);
for (const t of [0,6,12,20,28,36,44,52,60,66,72,78,84,90,96,100,104,108,112,116,121]) { await p.evaluate(v=>window.__bl.gotoT(v), t); await p.waitForTimeout(1300); await p.screenshot({path:`${out}/t${String(t).padStart(3,'0')}.png`}); }
await b.close();
