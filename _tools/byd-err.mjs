import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' }); const p = await (await b.newContext()).newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message)); p.on('console',m=>console.log(m.type(),m.text())); 
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForTimeout(6000); await b.close();
