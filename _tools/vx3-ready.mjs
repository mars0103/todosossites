import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
for(let k=0;k<2;k++){ const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage(); const T=Date.now();
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForFunction(()=>window.__vx&&__vx.S.ready,{timeout:60000}); console.log('ready',Date.now()-T); await p.close(); }
await b.close();
