import { chromium } from 'playwright';
const [,, name='main', url='', mode='d', ...acts] = process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const M = mode==='m';
const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/oakley/'+url,{waitUntil:'networkidle'}); await p.waitForTimeout(1800);
for(const a of acts){ await p.evaluate(a); await p.waitForTimeout(700); }
await p.screenshot({path:`D:/sites/_tools/out/oak-${name}-${mode}.png`});
console.log(errs.slice(0,5));
await b.close();
