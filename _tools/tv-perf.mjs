import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
for (const M of [false,true]) {
  const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M})).newPage();
  await p.goto('http://localhost:5174/thiagoventura/',{waitUntil:'networkidle'}); await p.waitForTimeout(3500);
  const run=async(name,fn)=>{
    await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
    await fn();
    const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b);
    const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
    console.log((M?'mobile ':'desktop ')+name.padEnd(8),`fps~${(1000/avg).toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)}ms p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} frames=${ft.length}`);
  };
  await run('idle',()=>p.waitForTimeout(2500));
  if(!M) await run('pointer',async()=>{for(let i=0;i<150;i++){await p.mouse.move(500+Math.sin(i/12)*300,300+Math.cos(i/9)*150);await p.waitForTimeout(12)}});
  await run('scroll',async()=>{const H=await p.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<H;y+=M?40:60){ if(M) await p.evaluate(v=>window.scrollTo(0,v),y); else await p.mouse.wheel(0,60); await p.waitForTimeout(14)}});
  console.log(M?'':'');
}
await b.close();
