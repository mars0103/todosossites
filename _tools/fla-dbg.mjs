import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 } })).newPage();
const bad=new Set(); p.on('response',r=>{ if(r.status()>=400) bad.add(r.status()+' '+r.url().slice(-70)); });
p.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300))); p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
await p.goto('http://127.0.0.1:5174/flamengo/',{waitUntil:'domcontentloaded'});
await p.waitForTimeout(15000);
console.log('fla?',await p.evaluate(()=>!!window.__fla), [...bad].join(' | ')); await b.close();
