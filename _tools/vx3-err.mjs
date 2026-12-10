import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.message)); p.on('console',m=>console.log(m.type(),m.text().slice(0,400)));
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(9000);
console.log(await p.evaluate(()=>JSON.stringify({s:window.__vx&&__vx.S.screen,r:window.__vx&&__vx.S.ready})));
await b.close();
