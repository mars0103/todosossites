import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist',`--window-size=${W+20},${H+140}`] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text().slice(0,300))});
await p.goto('http://localhost:5174/neymar/',{waitUntil:'load'});
if(process.argv[4]) await p.addStyleTag({content:process.argv[4]}); await p.waitForTimeout(4200);
console.log('gpu', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}), 'dpr', await p.evaluate(()=>devicePixelRatio));
// idle refresh-rate probe
const idle = await p.evaluate(()=>new Promise(r=>{const a=[];let l=performance.now();const f=t=>{a.push(t-l);l=t;if(a.length<120)requestAnimationFrame(f);else r(a.slice(5))};requestAnimationFrame(f)}));
idle.sort((a,b)=>a-b); console.log('idle p50', idle[idle.length>>1].toFixed(2));
await p.mouse.move(W*.5,H*.5);
await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);if(t-l>20)(window.__sp=window.__sp||[]).push([Math.round(t-l),Math.round(__njr.lenis.scroll)]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
const total = await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
let guard=0;
while ((await p.evaluate(()=>__njr.lenis.scroll)) < total-5 && guard++<2000) { await p.mouse.wheel(0,110); await p.waitForTimeout(90); }
await p.waitForTimeout(1200);
// and scroll back up fast half the way
for(let i=0;i<40;i++){ await p.mouse.wheel(0,-240); await p.waitForTimeout(60); }
await p.waitForTimeout(800);
const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b);
const q=f=>ft[Math.min(ft.length-1,Math.floor(ft.length*f))].toFixed(2);
const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
console.log(`${W}x${H} frames=${ft.length} avg=${avg.toFixed(2)} p50=${q(.5)} p95=${q(.95)} p99=${q(.99)} max=${ft[ft.length-1].toFixed(1)} >16.7ms=${ft.filter(x=>x>16.7).length} >20ms=${ft.filter(x=>x>20).length}`);
console.log('spikes',JSON.stringify(await p.evaluate(()=>window.__sp)));console.log('errors:', errs.length?errs.join('\n'):'none'); await b.close();
