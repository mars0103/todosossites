import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const M=mode==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/oakley/?m=radar-ev-path&face=1',{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(200);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(14),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
const g=await p.evaluate(()=>{const c=window.__fit.gcenter();const r=document.querySelector('#stage').getBoundingClientRect();return {x:c.x+r.left,y:c.y+r.top,r}});
const cx=g.x, cy=g.y;
await measure('drag-glasses', async()=>{ await p.mouse.move(cx,cy); await p.mouse.down(); for(let i=0;i<180;i++){ await p.mouse.move(cx+Math.sin(i/12)*70, cy+Math.cos(i/9)*40); await p.waitForTimeout(8);} await p.mouse.up(); });
await measure('wheel-zoom', async()=>{ await p.mouse.move(cx,cy); for(let i=0;i<60;i++){ await p.mouse.wheel(0,-60); await p.waitForTimeout(16);} for(let i=0;i<60;i++){ await p.mouse.wheel(0,60); await p.waitForTimeout(16);} });
await measure('wheel-rotate', async()=>{ await p.keyboard.down('Shift'); for(let i=0;i<60;i++){ await p.mouse.wheel(0,(i%20<10?1:-1)*40); await p.waitForTimeout(16);} await p.keyboard.up('Shift'); });
await p.evaluate(()=>window.__fit.zoomAt(3,window.__fit.W()/2,window.__fit.H()/2)); await p.waitForTimeout(300);
await measure('pan-zoomed', async()=>{ await p.mouse.move(120,500); await p.mouse.down(); for(let i=0;i<150;i++){ await p.mouse.move(120+i*2, 500+Math.sin(i/10)*60); await p.waitForTimeout(8);} await p.mouse.up(); });
await measure('cmp-divider', async()=>{ await p.evaluate(()=>{window.__fit.zoomAt(1,100,100);window.__fit.setCmp(true)}); await p.waitForTimeout(100); const gr=await p.evaluate(()=>{const r=document.querySelector('#grip').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}); await p.mouse.move(gr.x,gr.y); await p.mouse.down(); for(let i=0;i<120;i++){ await p.mouse.move(gr.x+Math.sin(i/12)*180, gr.y); await p.waitForTimeout(8);} await p.mouse.up(); });
await measure('slider', async()=>{ await p.evaluate(()=>window.__fit.goTab('ajuste')); const s=await p.$('#sScale'); const bb=await s.boundingBox(); await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await p.mouse.down(); for(let i=0;i<100;i++){ await p.mouse.move(bb.x+bb.width/2+Math.sin(i/10)*80, bb.y+bb.height/2); await p.waitForTimeout(10);} await p.mouse.up(); });
await measure('tint-switch', async()=>{ for(const l of ['ruby','24k','silver','sapphire']){ await p.evaluate(()=>window.__fit.goTab('cor')); await p.click(`[data-l="${l}"]`); await p.waitForTimeout(250);} });
console.log(errs); await b.close();
