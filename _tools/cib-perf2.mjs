import { chromium } from 'playwright';
const W=+(process.argv[2]||1440), H=+(process.argv[3]||900);
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--window-position=0,0'] });
const ctx = await b.newContext({viewport:{width:W,height:H}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(4200);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
const all=[];
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);if(t-l>17)(window.__long=window.__long||[]).push([Math.round(t-l),Math.round(scrollY),document.querySelectorAll('img').length]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(200);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  all.push(...ft);
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(16),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
const to=async sel=>{ await p.evaluate(s=>{const e=document.querySelector(s);window.__lenis.scrollTo(e.getBoundingClientRect().top+scrollY,{immediate:true,force:true})},sel); await p.waitForTimeout(900); };


await measure('scroll-full', async()=>{ await p.mouse.move(W/2,H/2); for(let i=0;i<260;i++){ await p.mouse.wheel(0,120); await p.waitForTimeout(16);} await p.waitForTimeout(800); });
await to('.meet');
await measure('meet-horizontal', async()=>{ for(let i=0;i<90;i++){ await p.mouse.wheel(0,60); await p.waitForTimeout(16);} await p.waitForTimeout(600); });
await to('#caixa');
await measure('box-open', async()=>{ await p.click('#box'); await p.waitForTimeout(2400); });
await to('#trip');
await measure('festival-trip', async()=>{ for(let i=0;i<110;i++){ await p.mouse.wheel(0,60); await p.waitForTimeout(16);} await p.waitForTimeout(800); });
await to('#delGrid');
await measure('delicias-hover', async()=>{ for(let i=0;i<120;i++){ await p.mouse.move(120+ (i*11)%(W-240), 300+Math.sin(i/6)*200); await p.waitForTimeout(14);} });
await to('#yakisoba');
await measure('yakisoba', async()=>{ for(let i=0;i<80;i++){ await p.mouse.wheel(0,50); await p.waitForTimeout(16);} await p.waitForTimeout(500); });
await to('#historia');
await measure('story-idle', async()=>{ await p.waitForTimeout(2500); });
all.sort((a,b)=>a-b);
console.log('ALL', `frames=${all.length} p50=${all[all.length>>1].toFixed(2)} p95=${all[Math.floor(all.length*.95)].toFixed(2)} p99=${all[Math.floor(all.length*.99)].toFixed(2)}`);
console.log('long', JSON.stringify(await p.evaluate(()=>window.__long)));console.log('errors', errs);
await b.close();
