import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text().slice(0,300))});
p.on('requestfailed',r=>errs.push('REQFAIL '+r.url()));
await p.goto('http://localhost:5174/neymar/',{waitUntil:'load'});
await p.waitForTimeout(1200); await p.screenshot({path:'D:/sites/_tools/njr-ref/my-loader.png'});
await p.waitForTimeout(2600);
console.log(await p.evaluate(()=>({ready:__njr.ready, loaderEnd:__njr.loaderEnd, h:document.documentElement.scrollHeight})));
await p.screenshot({path:'D:/sites/_tools/njr-ref/my-hero.png'});
const H2 = await p.evaluate(()=>document.documentElement.scrollHeight);
const n=14;
for(let i=1;i<=n;i++){ const y=Math.round((H2-H)*i/n); await p.evaluate(y=>__njr.lenis.scrollTo(y,{immediate:true}),y); await p.waitForTimeout(700); await p.screenshot({path:`D:/sites/_tools/njr-ref/my-${String(i).padStart(2,'0')}.png`}); }
console.log(errs.join('\n')); await b.close();
