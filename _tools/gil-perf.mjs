import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1}); const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/gillette/index.html?fps=1'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready); await p.waitForTimeout(1500);
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn();
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(12),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
const proj=(x,y,z=0.6)=>p.evaluate(([x,y,z])=>{const g=window.__gil;const v=new g.stage.camera.position.constructor(x,y,z).project(g.stage.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y,z]);
await p.click('#btnStart'); await p.waitForTimeout(400);
await measure('espuma', async()=>{ for(let r=0;r<5;r++){ const y=-0.25-r*0.22; const A=await proj(-0.6,y),B=await proj(0.6,y); await p.mouse.move(...A); await p.mouse.down(); for(let i=0;i<=60;i++){ await p.mouse.move(A[0]+(B[0]-A[0])*i/60,A[1]+(B[1]-A[1])*i/60); await p.waitForTimeout(16);} await p.mouse.up(); }});
await p.evaluate(()=>{document.querySelector('#btnToShave').disabled=false}); await p.click('#btnToShave'); await p.waitForTimeout(300);
await measure('barbear', async()=>{ for(let r=0;r<6;r++){ const x=-0.55+r*0.2; const A=await proj(x,-0.2),B=await proj(x,-1.1); await p.mouse.move(...A); await p.mouse.down(); for(let i=0;i<=60;i++){ await p.mouse.move(A[0]+(B[0]-A[0])*i/60,A[1]+(B[1]-A[1])*i/60); await p.waitForTimeout(16);} await p.mouse.up(); }});
await measure('hover-idle', async()=>{ await p.waitForTimeout(1500); });
console.log('dpr',await p.evaluate(()=>window.__gil.stage.dpr),'calls',await p.evaluate(()=>window.__gil.stage.renderer.info.render.calls+' tris '+window.__gil.stage.renderer.info.render.triangles),errs);
await b.close();
