import { chromium } from 'playwright';
import fs from 'node:fs';
const from=+(process.argv[2]||3900), steps=+(process.argv[3]||12);
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(6000);
await p.evaluate(y=>window.__lenis.scrollTo(y,{immediate:true,force:true}),from); await p.waitForTimeout(800);
await b.startTracing(p,{path:'D:/sites/_tools/cib-raw/trace.json',categories:['devtools.timeline','disabled-by-default-devtools.timeline','blink','cc','gpu','v8']});
await p.mouse.move(720,450);
for(let i=0;i<steps;i++){ await p.mouse.wheel(0,120); await p.waitForTimeout(16);} await p.waitForTimeout(800);
await b.stopTracing();
await b.close();
const t=JSON.parse(fs.readFileSync('D:/sites/_tools/cib-raw/trace.json','utf8'));
const ev=(t.traceEvents||t).filter(e=>e.ph==='X'&&e.dur>8000);
const agg={};
for(const e of ev){ const k=e.name+(e.args&&e.args.data&&e.args.data.url?' '+e.args.data.url.split('/').pop():''); agg[k]=agg[k]||{n:0,max:0,tot:0}; agg[k].n++; agg[k].tot+=e.dur/1000; agg[k].max=Math.max(agg[k].max,e.dur/1000); }
console.log(Object.entries(agg).sort((a,b)=>b[1].tot-a[1].tot).slice(0,30).map(([k,v])=>`${v.tot.toFixed(0)}ms n=${v.n} max=${v.max.toFixed(0)} ${k}`).join('\n'));
