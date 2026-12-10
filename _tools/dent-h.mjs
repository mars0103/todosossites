import { chromium } from 'playwright';
const w=process.argv[2]||'1440';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport:{ width:+w, height:900 } });
await p.goto('http://localhost:5173/dentista/', { waitUntil:'networkidle' });
await p.waitForTimeout(4500);
console.log(await p.evaluate(()=>{const W=innerWidth;const r=[];document.querySelectorAll('body *').forEach(e=>{const b=e.getBoundingClientRect();if(b.right>W+2&&b.width>0){r.push(e.tagName+'.'+(e.className&&e.className.baseVal===undefined?e.className:'')+' '+Math.round(b.right))}});return r.slice(0,25).join('\n')+'\nsw '+document.documentElement.scrollWidth+' bw '+document.body.scrollWidth}));
await b.close();
