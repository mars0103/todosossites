import { chromium } from 'playwright';
// usage: node cib-bisect.mjs startY steps "css1" "css2" ...
const startY=+process.argv[2], steps=+process.argv[3], tests=process.argv.slice(4);
const b = await chromium.launch({ channel:'chrome', headless:true, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
for (const css of ['',...tests]) {
  const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
  await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(4000);
  if(css) await p.addStyleTag({content:css});
  await p.evaluate(y=>window.__lenis.scrollTo(y,{immediate:true,force:true}),startY); await p.waitForTimeout(2500);
  await p.evaluate(()=>{window.__long=[];window.__n=0;let l=performance.now();const f=t=>{window.__n++;if(t-l>17)window.__long.push([Math.round(t-l),Math.round(scrollY)]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await p.mouse.move(720,450);
  for(let i=0;i<steps;i++){ await p.mouse.wheel(0,120); await p.waitForTimeout(16);} await p.waitForTimeout(700);
  const r=await p.evaluate(()=>({n:window.__n,long:window.__long}));
  console.log((css||'(base)').slice(0,70).padEnd(72), 'n='+r.n, JSON.stringify(r.long));
  await p.context().close();
}
await b.close();
