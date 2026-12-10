import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1}); const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/nike/index.html'); await p.waitForFunction(()=>window.__nk&&window.__nk.ready); await p.waitForTimeout(4500);
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn();
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(14),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
const cx=W/2-(mode==='m'?0:230), cy=mode==='m'?250:450;
await measure('auto-giro', async()=>{ await p.evaluate(()=>{__nk.shoe.orbit.auto=true}); await p.waitForTimeout(3000); await p.evaluate(()=>{__nk.shoe.orbit.auto=false}); });
await measure('arrastar', async()=>{ await p.mouse.move(cx-200,cy); await p.mouse.down(); for(let i=0;i<=120;i++){ await p.mouse.move(cx-200+i*3.3,cy+Math.sin(i/12)*80); await p.waitForTimeout(16);} await p.mouse.up(); });
await measure('cores', async()=>{ const sw=await p.$$('#swGrid .swb'); for(let i=0;i<14;i++){ await sw[(i*3)%18].click({force:true}); await p.waitForTimeout(150);} });
await measure('giro-360', async()=>{ await p.evaluate(()=>document.querySelector('#btnSpin').click()); await p.waitForTimeout(3000); });
await measure('bordado', async()=>{ await p.evaluate(()=>document.querySelector('.tab[data-tab=nome]').click()); await p.waitForTimeout(100); await p.click('#txtInput',{force:true}); await p.keyboard.type('MATHEUS 10',{delay:80}); await p.waitForTimeout(800); });
console.log('dpr',await p.evaluate(()=>__nk.shoe.renderer.getPixelRatio()),'calls',await p.evaluate(()=>__nk.shoe.renderer.info.render.calls+' tris '+__nk.shoe.renderer.info.render.triangles), 'errs',errs);
await b.close();
