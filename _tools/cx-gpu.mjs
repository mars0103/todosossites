import { chromium } from 'playwright';
// uso: node cx-gpu.mjs <w> <h> <throttle> [dur]
const [W,H,TH,DUR]=[+(process.argv[2]||1440),+(process.argv[3]||900),+(process.argv[4]||1),+(process.argv[5]||12)];
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--disable-frame-rate-limit-never'].slice(0,3) });
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DSF||1)})).newPage();
await p.goto('http://localhost:5174/caixa/'); await p.bringToFront(); await p.waitForTimeout(6500);
const gl = await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)});
const cdp = await p.context().newCDPSession(p); if(TH>1) await cdp.send('Emulation.setCPUThrottlingRate',{rate:TH});
await p.evaluate((dur)=>{ window.__ft=[]; let l=performance.now(); const f=t=>{window.__ft.push(t-l); l=t; requestAnimationFrame(f)}; requestAnimationFrame(f);
  const Hh=document.documentElement.scrollHeight-innerHeight; window.__cx.lenis.scrollTo(Hh,{duration:dur,easing:t=>t,lock:false}); }, DUR);
await p.waitForTimeout(DUR*1000+800);
const ft = await p.evaluate(()=>window.__ft.slice(10)); const pr=await p.evaluate(()=>[window.__cx.stage.renderer.getPixelRatio(),window.__cx.PERF.renders,window.__cx.PERF.ticks]);
const a=[...ft].sort((x,y)=>x-y), q=f=>a[Math.min(a.length-1,Math.floor(a.length*f))].toFixed(1), avg=ft.reduce((x,y)=>x+y,0)/ft.length;
console.log(`${W}x${H} cpu${TH}x GL="${gl}" frames=${ft.length} fps=${(1000/avg).toFixed(1)} p50=${q(.5)} p95=${q(.95)} p99=${q(.99)} max=${a[a.length-1].toFixed(1)} >16.7ms=${(100*ft.filter(x=>x>17.5).length/ft.length).toFixed(1)}% >50ms=${ft.filter(x=>x>50).length} pr=${pr[0]} renders=${pr[1]}/${pr[2]}`);
await b.close();
