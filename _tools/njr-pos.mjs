import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/neymar/',{waitUntil:'load'}); await p.waitForTimeout(3500);
console.log(await p.evaluate(()=>({career:[__njr.careerST.start,__njr.careerST.end], secs:[...document.querySelectorAll('main>section,main>div,main>footer')].map(s=>s.className.split(' ')[0]+':'+Math.round(s.getBoundingClientRect().top+scrollY)), ranges:__njr.scene.ranges.map(r=>r.n+':'+Math.round(r.a)+'..'+Math.round(r.b))})));
await b.close();
