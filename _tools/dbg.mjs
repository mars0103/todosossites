import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto('http://localhost:5173/pizzaria/',{waitUntil:'networkidle'});
await p.waitForTimeout(3000);
await b.close();
