import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 } })).newPage();
const bad=new Set(); p.on('response',r=>{ if(r.status()>=400) bad.add(r.status()+' '+r.url().slice(-70)); });
await p.goto('http://127.0.0.1:5174/flamengo/',{waitUntil:'domcontentloaded'});
await p.waitForFunction('window.__fla',{timeout:90000}); await p.waitForTimeout(3000);
const H=await p.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<H;y+=900){ await p.evaluate(v=>window.__fla.lenis.scrollTo(v,{immediate:true}),y); await p.waitForTimeout(250); }
console.log([...bad].join('\n')); await b.close();
