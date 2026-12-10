import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const M=mode==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/cacaushow/',{waitUntil:'load'}); await p.waitForTimeout(3800);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(150);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(16),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('hero-idle', async()=>{ await p.mouse.move(700,400); for(let i=0;i<90;i++){ await p.mouse.move(600+Math.sin(i/9)*300,400+Math.cos(i/7)*200); await p.waitForTimeout(16);} });
await p.click('.choice[data-kind=box]'); await p.waitForTimeout(1500);
await measure('shape-switch', async()=>{ for(const s of ['heart','circle','rect']){ await p.click(`[data-act=shape][data-v=${s}]`); await p.waitForTimeout(800);} });
await p.click('[data-act=size][data-v=G]'); await p.waitForTimeout(700);
await p.click('#nxt'); await p.waitForTimeout(800);
const slotXY=(i)=>p.evaluate((i)=>{const g=document.querySelector(`#L-base .sl[data-i="${i}"]`).getBoundingClientRect();return {x:g.x+g.width/2,y:g.y+g.height/2}},i);
await measure('random-fill', async()=>{ await p.click('[data-act=rand]'); await p.waitForTimeout(2800); });
await measure('drag-candy', async()=>{
  const a=await slotXY(2), z=await slotXY(7);
  await p.mouse.move(a.x,a.y); await p.mouse.down();
  for(let i=0;i<120;i++){ await p.mouse.move(a.x+(z.x-a.x)*(0.5-0.5*Math.cos(i/119*Math.PI*2))+Math.sin(i/6)*40, a.y+(z.y-a.y)*(0.5-0.5*Math.cos(i/119*Math.PI*2))); await p.waitForTimeout(8);} 
  await p.mouse.up(); await p.waitForTimeout(800); });
await measure('close-lid+bow', async()=>{ await p.click('#nxt'); await p.waitForTimeout(2600); });
await measure('paper+ribbon', async()=>{ for(const [a,v] of [['paper','vinho'],['rstyle','fino'],['rcolor','vinho'],['paper','onda'],['rstyle','largo']]){ await p.click(`[data-act=${a}][data-v=${v}]`); await p.waitForTimeout(1100);} });
await p.click('#nxt'); await p.waitForTimeout(500);
await measure('type-card', async()=>{ await p.fill('#f-msg',''); await p.type('#f-msg','Feliz aniversario, que seu dia seja doce!',{delay:20}); await p.waitForTimeout(300);});
await measure('nota+confetti', async()=>{ await p.click('#nxt'); await p.waitForTimeout(2800); });
console.log(errs); await b.close();
