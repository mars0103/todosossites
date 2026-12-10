import { chromium } from 'playwright';
const W=+(process.env.W||1440),H=+(process.env.H||900);
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DPR||1)})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/stanley/',{waitUntil:'networkidle'}); await p.waitForTimeout(5000);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn, ms){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(ms);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(14),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('auto-rotate',async()=>{},3000);
await p.evaluate(()=>__st.stage.autoOff());
await measure('orbit-drag',async()=>{ await p.mouse.move(450,450); await p.mouse.down(); for(let i=0;i<150;i++){ await p.mouse.move(450+Math.sin(i/12)*300,450+Math.cos(i/20)*80); await p.waitForTimeout(16);} await p.mouse.up(); },500);
await measure('wheel-zoom',async()=>{ for(let i=0;i<60;i++){ await p.mouse.wheel(0,-90); await p.waitForTimeout(25);} for(let i=0;i<60;i++){ await p.mouse.wheel(0,90); await p.waitForTimeout(25);} },600);
await p.click('#steps [data-tab=gravar]'); await p.click('[data-add=text]'); await p.waitForTimeout(500);
await measure('typing',async()=>{ await p.type('#t-text','Camila Souza',{delay:90}); },600);
await measure('view-anim',async()=>{ await p.evaluate(()=>{__st.stage.view('back');}); await p.waitForTimeout(1300); await p.evaluate(()=>{__st.stage.view('zoom');}); },1500);
await measure('idle-final',async()=>{},2000);
console.log('pr',await p.evaluate(()=>__st.stage.pr),'calls',await p.evaluate(()=>__st.stage.renderer.info.render.calls+' tris '+__st.stage.renderer.info.render.triangles),errs);
await b.close();
