import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.stack||e.message)); p.on('console',m=>console.log(m.type(),m.text().slice(0,400)));
await p.goto('http://localhost:5174/pilao/'); await p.waitForTimeout(5000); await b.close();
