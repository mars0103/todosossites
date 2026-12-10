import { chromium } from 'playwright';
const [W,H]=(process.argv[2]||'1440x900').split('x').map(Number);
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu',...(process.env.NOVSYNC?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])] });
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DPR||1)})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/globoplay/',{waitUntil:'networkidle'}); await p.waitForTimeout(4200);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}), `${W}x${H} dpr${process.env.DPR||1}`);
async function measure(name, fn, ms){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(ms);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)});
  ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(16),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('tv-off', async()=>{ for(let i=0;i<60;i++){ await p.mouse.move(300+i*10, 400+Math.sin(i/6)*120); await p.waitForTimeout(30);} },0);
await p.evaluate(()=>window.__gp.handle('power')); await p.waitForTimeout(300);
await measure('boot', async()=>{},2600);
await measure('browse-mouse', async()=>{ for(let i=0;i<150;i++){ await p.mouse.move(300+i*6, 300+Math.sin(i/9)*220); await p.waitForTimeout(25);} },0);
await measure('nav-keys', async()=>{ for(let i=0;i<14;i++){ await p.keyboard.press(i%5===4?'ArrowDown':'ArrowRight'); await p.waitForTimeout(260);} },600);
await measure('remote-press', async()=>{ for(const k of ['ArrowRight','ArrowLeft','5','Escape']) {await p.keyboard.press(k); await p.waitForTimeout(220);} },300);
await measure('enter-play', async()=>{ await p.keyboard.press('Enter'); },3200);
await measure('playing', async()=>{ for(let i=0;i<60;i++){ await p.mouse.move(500+i*5, 450+Math.sin(i/6)*80); await p.waitForTimeout(30);} },1500);
await measure('zap', async()=>{ for(let i=0;i<6;i++){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(450);} },300);
await measure('leave', async()=>{ await p.keyboard.press('Escape'); },2800);
console.log('PR', await p.evaluate(()=>window.__gp.S.state+' stats '+JSON.stringify(window.__gp.stats)), 'calls', await p.evaluate(()=>window.__gp.renderer.info.render.calls+' tris '+window.__gp.renderer.info.render.triangles), errs);
await b.close();
