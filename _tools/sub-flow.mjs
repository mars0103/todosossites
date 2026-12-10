import { chromium } from 'playwright';
const M = process.argv[2]==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M});
const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/subway/',{waitUntil:'networkidle'}); await p.evaluate(()=>{localStorage.clear()}); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2500);
const pre=`D:/sites/_tools/out/sub-${M?'m':'d'}-`;
const shot=async(n)=>{await p.waitForTimeout(600);await p.screenshot({path:pre+n+'.png'})};
await shot('0-formato');
await p.evaluate(()=>__sw.fast(3));
const seq=[['sub30','1-pao'],['italiano','2-recheio'],['teriyaki','3-queijo'],['queijo','4-saladas']];
for(const [id,n] of seq){ await p.evaluate(i=>__sw.choose(i),id); await p.waitForTimeout(900); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200); await shot(n); }
for(const id of ['alface','tomate']) { await p.evaluate(i=>__sw.choose(i),id); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200); }
await p.evaluate(()=>{ /* tab legumes */ document.querySelectorAll('#c-tabs button')[1].click(); }); await p.waitForTimeout(800);
for(const id of ['pepino','cebola']) { await p.evaluate(i=>__sw.choose(i),id); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200); }
await shot('4b-saladas-feitas');
await p.evaluate(()=>__sw.next()); await p.waitForTimeout(1200); await shot('5-molhos');
await p.evaluate(()=>__sw.choose('maionese')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelectorAll('#c-tabs button')[1].click()); await p.waitForTimeout(800);
await p.evaluate(()=>__sw.choose('barbecue')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await shot('5b-molhos-feitos');
await p.evaluate(()=>__sw.next()); await p.waitForTimeout(1200);
await p.evaluate(()=>__sw.choose('oregano')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await p.evaluate(()=>__sw.choose('pimenta')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await shot('6-temperos');
await p.evaluate(()=>__sw.next()); await p.waitForTimeout(1200);
await p.evaluate(()=>__sw.choose('bacon')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await shot('7-adicionais');
await p.evaluate(()=>__sw.next()); await p.waitForTimeout(1200);
await p.evaluate(()=>__sw.choose('gotas')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelectorAll('#c-tabs button')[2].click()); await p.waitForTimeout(800);
await p.evaluate(()=>__sw.choose('suco')); while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(200);
await shot('8-combo');
await p.evaluate(()=>__sw.finalize()); await p.waitForTimeout(3500); await shot('9-final');
console.log(JSON.stringify(errs));
await b.close();
