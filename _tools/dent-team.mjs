import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
for (const [w,h,o] of [[1440,900,'out/dn-team-d.png'],[390,844,'out/dn-team-m.png']]) {
const p = await b.newPage({ viewport:{ width:w, height:h } });
await p.goto('http://localhost:5173/dentista/', { waitUntil:'networkidle' });
await p.waitForTimeout(4500);
await p.evaluate(()=>{const y=document.querySelector('.team-grid').getBoundingClientRect().top+scrollY;scrollTo(0,y-120)});
await p.waitForTimeout(3500);
await p.screenshot({ path:o }); await p.close(); }
await b.close();
