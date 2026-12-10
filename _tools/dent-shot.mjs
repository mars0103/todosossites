import { chromium } from 'playwright';
// uso: node dent-shot.mjs <w> <h> <out-prefix> y1 y2 ...
const [,, w, h, out, ...ys] = process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:+w, height:+h } });
p.on('console',m=>{ if(m.type()==='error'||m.type()==='warning') console.log('C:',m.type(),m.text().slice(0,200)) }); p.on('pageerror',e=>console.log('E:',String(e)));
await p.goto('http://localhost:5173/dentista/', { waitUntil:'networkidle' });
await p.waitForTimeout(4500);
for (const y of ys) {
  await p.evaluate(v=>window.scrollTo(0,v), +y);
  await p.waitForTimeout(2200);
  await p.screenshot({ path:`${out}-${y}.png` });
}
console.log('total', await p.evaluate(()=>document.documentElement.scrollHeight), 'hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();
