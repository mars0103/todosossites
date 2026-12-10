import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
await p.goto('http://localhost:5174/nike/index.html'); await p.waitForFunction(()=>window.__nk&&window.__nk.ready);
console.log(JSON.stringify(await p.evaluate(()=>{const t=__nk.shoe.tongue;return {c:t.c.toArray(),n:t.n.toArray(),h:t.h.toArray(),s:t.s.toArray(), anchors:Object.fromEntries(Object.entries(__nk.shoe.anchors).map(([k,v])=>[k,v.p.toArray().map(x=>+x.toFixed(3))]))}})));
await b.close();
