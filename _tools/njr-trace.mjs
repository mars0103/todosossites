import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--window-size=1460,1040'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/neymar/',{waitUntil:'load'}); await p.waitForTimeout(4200);
await p.mouse.move(700,450);
await b.startTracing(p,{path:'D:/sites/_tools/njr-trace.json',categories:['devtools.timeline','disabled-by-default-devtools.timeline','v8','blink','cc','gpu']});
const target=+process.argv[2]||1300, from=+process.argv[3]||0;
if(from) { await p.evaluate(y=>__njr.lenis.scrollTo(y,{immediate:true}),from); await p.waitForTimeout(1500);} 
while ((await p.evaluate(()=>__njr.lenis.scroll)) < target) { await p.mouse.wheel(0,110); await p.waitForTimeout(90); }
await p.waitForTimeout(600);
await b.stopTracing(); await b.close();
const ev = JSON.parse(fs.readFileSync('D:/sites/_tools/njr-trace.json')).traceEvents;
const long = ev.filter(e=>e.dur>25000 && e.ph==='X').sort((a,b)=>b.dur-a.dur).slice(0,25);
for(const e of long) console.log((e.dur/1000).toFixed(1)+'ms', e.name, e.cat, JSON.stringify(e.args).slice(0,200));
