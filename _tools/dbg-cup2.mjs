import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
await p.goto('http://127.0.0.1:5174/oakberry/',{waitUntil:'networkidle'});
await p.waitForTimeout(3000);
await p.evaluate(()=>{const m=document.querySelector('#monte'); window.scrollTo(0,m.getBoundingClientRect().top+scrollY)});
await p.waitForTimeout(800);
await p.click('#m-go'); await p.waitForTimeout(5500);
await p.evaluate(()=>{const m=document.querySelector('#builder'); window.scrollTo(0,m.getBoundingClientRect().top+scrollY-80)});
await p.waitForTimeout(1200);
for (const id of ['banana','morango','granola']) { await p.click(`.ing[data-id=${id}]`,{force:true}); await p.waitForTimeout(900); }
await p.waitForTimeout(1500);
await p.locator('#b-stage').screenshot({path:'out/dbg-a.png'});
console.log(await p.evaluate(()=>getComputedStyle(document.querySelector('.cup-in')).clipPath.slice(0,80)));
await p.evaluate(()=>{document.querySelector('.cup-in').style.clipPath='none'});
await p.locator('#b-stage').screenshot({path:'out/dbg-b.png'});
await b.close();
