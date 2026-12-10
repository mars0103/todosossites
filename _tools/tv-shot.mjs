import { chromium } from 'playwright';
const [,, mode='m', scrolls='0'] = process.argv;
const M = mode==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});p.on('requestfailed',r=>errs.push('REQFAIL '+r.url().slice(0,80)));
await p.goto('http://localhost:5174/thiagoventura/',{waitUntil:'networkidle'}); await p.waitForTimeout(3500);
const H=await p.evaluate(()=>document.documentElement.scrollHeight); const vh=M?844:900;
console.log('height',H,'hscroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
let i=0; for(let y=0;y<H;y+=vh*0.9){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1100); await p.screenshot({path:`out/tv-${mode}-${i++}.png`}); }
console.log('shots',i,errs); await b.close();
