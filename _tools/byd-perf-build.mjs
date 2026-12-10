import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900; const id=process.argv[3]||'seal5';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForFunction('window.__byd&&window.__byd.ready');
await p.evaluate(id=>window.__byd.select(id),id); await p.waitForTimeout(2500);
for (const sc of ['claro','dia']) {
 await p.evaluate(sc=>{window.__byd.studio.setScenario(sc); window.__byd.studio.setSpin(true); window.__byd.ft.length=0},sc); await p.waitForTimeout(8000);
 const r = await p.evaluate(()=>{const f=window.__byd.ft; const d=[]; for(let i=1;i<f.length;i++)d.push(f[i]-f[i-1]); d.sort((a,b)=>a-b); const q=x=>d[Math.floor(d.length*x)]; return {n:d.length,avg:d.reduce((a,b)=>a+b,0)/d.length,p95:q(.95),p99:q(.99),max:d[d.length-1]}});
 console.log(W,id,sc,JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
 await p.screenshot({path:`out/byd-build-${id}-${sc}-${W}.png`});
}
await b.close();
