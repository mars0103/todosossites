import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:700,height:800}})).newPage();
p.on('console',m=>console.log(m.text().slice(0,300))); p.on('pageerror',e=>console.log('ERR',e.message));
for(const a of [0,1.57]){ await p.goto('http://localhost:5174/gillette/g.html?a='+a); await p.waitForFunction(()=>window.__ready); await p.waitForTimeout(300); await p.screenshot({path:`D:/sites/_tools/out/gil-g${a}.png`}); }
await b.close();
