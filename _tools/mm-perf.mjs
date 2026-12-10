import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1,hasTouch:mode==='m'})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/milkymoo/?fps=1',{waitUntil:'networkidle'}); await p.waitForTimeout(4500);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn, ms){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(ms);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(14),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('hero-mouse', async()=>{ for(let i=0;i<120;i++){ await p.mouse.move(300+i*8, 300+Math.sin(i/10)*200); await p.waitForTimeout(40);} },0);
await measure('scroll', async()=>{ for(let i=0;i<150;i++){ await p.mouse.wheel(0,60); await p.waitForTimeout(35);} },300);
await p.evaluate(()=>{ window.__mm.lenis?.scrollTo(document.querySelector('#montar'),{immediate:true,offset:-72}); window.scrollTo(0,document.querySelector('#montar').offsetTop-72)}); await p.waitForTimeout(800);
await p.evaluate(()=>window.__mm.pickFlavor('cacau',false)); await p.waitForTimeout(2000);
await measure('idle-build', async()=>{},2500);
await p.evaluate(()=>{window.__mm.setStep(1);window.__mm.armCalda('chocolate')}); await p.waitForTimeout(300);
const r = await p.evaluate(()=>{const a=document.querySelector('#anchor-build').getBoundingClientRect(); const [x,y]=window.__mm.domeXY(); return {x,y,w:a.width}});
await measure('squeeze', async()=>{ await p.mouse.move(r.x-r.w*0.3,r.y); await p.mouse.down(); for(let i=0;i<=200;i++){const t=i/200,a=t*Math.PI*8,rad=r.w*(0.36-0.26*t); await p.mouse.move(r.x+Math.cos(a)*rad,r.y+Math.sin(a)*rad*0.5); await p.waitForTimeout(16);} await p.mouse.up(); },2500);
await p.evaluate(()=>{window.__mm.setStep(2)});
await measure('toppings', async()=>{ await p.evaluate(()=>{const m=window.__mm; m.setTop('chantilly',3); setTimeout(()=>{['granulado','coco','farelo','cornflakes','suspiro','pacoca','bolinhas'].forEach(k=>m.setTop(k,3)); m.setTop('cereja',2); m.setTop('wafer',2)},600)}); },4500);
await measure('idle-full', async()=>{},2500);
const dpr = await p.evaluate(()=>window.__mm.stage.dpr);
console.log('dpr',dpr,'calls', await p.evaluate(()=>window.__mm.stage.renderer.info.render.calls+' tris '+window.__mm.stage.renderer.info.render.triangles), errs);
await b.close();
