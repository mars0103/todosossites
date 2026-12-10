import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,200))});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(3200); await p.waitForFunction(()=>window.__vx&&__vx.S.ready,{timeout:30000}); await p.waitForTimeout(800);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(150);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(18),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
const drag=async()=>{await p.mouse.move(W*.2,H*.6);await p.mouse.down();for(let i=0;i<200;i++){await p.mouse.move(W*.2+Math.sin(i/14)*300,H*.6+Math.cos(i/20)*40);await p.waitForTimeout(8)}await p.mouse.up();await p.waitForTimeout(600)};
await measure('choose-orbit',drag);
await p.click('#btnEnter'); await p.waitForTimeout(1200);
await measure('wash-orbit-dirty',drag);
await measure('tap-foam',async()=>{await p.evaluate(()=>__vx.tap('vfloc'));await p.waitForFunction(()=>!__vx.auto);await p.waitForTimeout(300)});
await measure('orbit-foam',drag);
await measure('all-jet-spin',async()=>{await p.evaluate(()=>__vx.tap('jet',true));await p.waitForFunction(()=>!__vx.auto);await p.waitForTimeout(300)});
for(const id of ['izer']) {await p.evaluate(i=>__vx.tap(i),id); await p.waitForFunction(()=>!__vx.auto);}
await measure('orbit-izer',drag);
for(const id of ['jet','vmol','jet','towel','native','glazy','delet','shiny','jet']) {await p.evaluate(i=>__vx.tap(i),id); await p.waitForFunction(()=>!__vx.auto);}
await p.evaluate(()=>__vx.drop());
await measure('orbit-beading',drag);
await p.click('#btnFinish'); await p.waitForTimeout(1500);
await measure('result-autorot',async()=>{await p.waitForTimeout(3000)});
await measure('compare-drag',async()=>{const r=await p.locator('#compare .handle i').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();for(let i=0;i<120;i++){await p.mouse.move(W/2+Math.sin(i/10)*250,r.y+20);await p.waitForTimeout(8)}await p.mouse.up()});
console.log('errors',errs); await b.close();
