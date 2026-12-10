import { chromium } from 'playwright';
const [W,H,TH]=[+(process.argv[2]||1440),+(process.argv[3]||900),+(process.argv[4]||1)];
const b=await chromium.launch({channel:'chrome',headless:false,args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist']});
for(const r of ['','loja','livro/conversa-de-doido']){
 const p=await (await b.newContext({viewport:{width:W,height:H}})).newPage();
 await p.goto('http://localhost:5174/miguelvaz-loja/#/'+r); await p.reload(); await p.bringToFront(); await p.waitForTimeout(3500);
 const cdp=await p.context().newCDPSession(p); if(TH>1) await cdp.send('Emulation.setCPUThrottlingRate',{rate:TH});
 const DUR=10;
 await p.evaluate(d=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);
  const Hh=document.documentElement.scrollHeight-innerHeight; window.__mv.lenis.scrollTo(Hh,{duration:d,easing:t=>t,lock:false});},DUR);
 await p.waitForTimeout(DUR*1000+800);
 const ft=await p.evaluate(()=>window.__ft.slice(10)); const a=[...ft].sort((x,y)=>x-y),q=f=>a[Math.min(a.length-1,Math.floor(a.length*f))].toFixed(1),avg=ft.reduce((x,y)=>x+y,0)/ft.length;
 console.log(`#/${r} ${W}x${H} cpu${TH}x frames=${ft.length} fps=${(1000/avg).toFixed(1)} p50=${q(.5)} p95=${q(.95)} p99=${q(.99)} max=${a[a.length-1].toFixed(1)} >17.5ms=${(100*ft.filter(x=>x>17.5).length/ft.length).toFixed(1)}%`);
 await p.close();
}
await b.close();
