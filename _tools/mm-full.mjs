import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1,hasTouch:mode==='m'})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/milkymoo/',{waitUntil:'networkidle'}); await p.waitForTimeout(4500);
const total=await p.evaluate(()=>document.documentElement.scrollHeight); let n=0;
for(let y=0;y<total;y+=H*0.9){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1100); await p.screenshot({path:`D:/sites/_tools/out/mm-${mode}-pg${String(n++).padStart(2,'0')}.png`}); }
console.log(total,n,await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),JSON.stringify(errs));
await b.close();
