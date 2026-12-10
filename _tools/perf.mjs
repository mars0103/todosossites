import { chromium } from 'playwright';
const sites=['pizzaria','barbearia','fitness','dentista','moda'];
const b = await chromium.launch({ channel:'chrome', args:['--ignore-gpu-blocklist','--enable-gpu-rasterization'] });
for (const s of sites) for (const mode of ['normal','semCanvas']) {
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  await p.goto(`http://localhost:5173/${s}/`, {waitUntil:'networkidle'}).catch(()=>{});
  await p.waitForTimeout(4000);
  if (mode==='semCanvas') await p.addStyleTag({content:'canvas{display:none!important}'});
  const r = await p.evaluate(async()=>{
    const total=document.documentElement.scrollHeight-innerHeight; const d=[]; let last=performance.now(); let y=0;
    return await new Promise(res=>{ function f(t){ d.push(t-last); last=t; y+=22; scrollTo(0,y); if(y<Math.min(total,14000)) requestAnimationFrame(f); else {d.shift(); d.sort((a,b)=>a-b); res({alt:total, frames:d.length, med:d[d.length>>1], p95:d[Math.floor(d.length*.95)], max:d[d.length-1], over33:d.filter(x=>x>33).length}); } } requestAnimationFrame(f); });
  });
  console.log(s.padEnd(10), mode.padEnd(10), JSON.stringify(r));
  await p.close();
}
await b.close();
