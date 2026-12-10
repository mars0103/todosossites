import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>console.log('PE',e.message)); p.on('console',m=>console.log(m.type(),m.text()));
p.on('requestfailed',r=>console.log('RF',r.url()));
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForTimeout(8000);
await p.screenshot({path:'out/bl-dbg.png'}); await b.close();
