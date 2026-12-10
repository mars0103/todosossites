import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/frutograo/?fps=1');
await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push([t-l,performance.now()]);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
await p.waitForTimeout(3400); await p.screenshot({path:'out/fg-1080-auto-start.png'});
for (let i=0;i<5;i++){ await p.waitForTimeout(700); await p.screenshot({path:`out/fg-1080-auto-${i}.png`}); }
await p.waitForTimeout(2500);
const ft=await p.evaluate(()=>window.__ft.map(x=>x[0]).slice(200)); ft.sort((a,b)=>a-b);
console.log('p50',ft[ft.length>>1].toFixed(1),'p95',ft[Math.floor(ft.length*.95)].toFixed(1),'max',ft[ft.length-1].toFixed(1),'n',ft.length);
await p.evaluate(()=>window.__fg.lenis.scrollTo(0,{immediate:true,force:true})); await p.waitForTimeout(1500);
await p.screenshot({path:'out/fg-1080-reverted.png'});
console.log('t after revert',await p.evaluate(()=>window.__fg.tl.time().toFixed(2)), errs);
await b.close();
