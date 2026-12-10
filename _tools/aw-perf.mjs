import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1}); const p=await ctx.newPage();
await p.goto('http://localhost:5174/applewatch/'); await p.waitForFunction(()=>window.__aw&&window.__aw.ready); await p.waitForTimeout(2500);
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn();
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(14),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('idle', ()=>p.waitForTimeout(4000));
await measure('drag', async()=>{ await p.mouse.move(W*0.3,H*0.5); await p.mouse.down(); for(let i=0;i<90;i++){ await p.mouse.move(W*0.3+Math.sin(i/10)*120,H*0.5+Math.cos(i/12)*30); await p.waitForTimeout(16);} await p.mouse.up(); });
await p.evaluate(()=>window.__aw.go(2)); await p.waitForTimeout(800);
await measure('troca-pulseira', async()=>{ for (const [t,c] of [['milan','natural'],['loop','laranja'],['modern','marrom'],['sport','oliva']]) { await p.evaluate(([t,c])=>{const a=window.__aw;a.S.band=t;a.S.bandColor=c;a.push();a.render();},[t,c]); await p.waitForTimeout(1900);} });
await measure('troca-face', async()=>{ for (const f of ['explorer','modular','activity','numerals','metro']) { await p.evaluate(f=>{const a=window.__aw;a.S.face=f;a.push();a.render();},f); await p.waitForTimeout(1000);} });
await measure('troca-modelo', async()=>{ for (const m of ['ultra4','se3','s12']) { await p.evaluate(m=>{window.__aw.setModel(m)},m); await p.waitForTimeout(2200);} });
const info = await p.evaluate(()=>{const r=window.__aw.stage.renderer.info; return {calls:r.render.calls,tris:r.render.triangles,tex:r.memory.textures,geo:r.memory.geometries}});
console.log(info); await b.close();
