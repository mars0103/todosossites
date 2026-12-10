import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('console',m=>console.log('console',m.type(),m.text().slice(0,200)));
await p.goto('http://localhost:5174/neymar/',{waitUntil:'load'});
await p.waitForTimeout(3800);
console.log(await p.evaluate(()=>{const st=__njr.careerST;return {start:st.start,end:st.end,spacer:!!document.querySelector('.pin-spacer'),h:document.documentElement.scrollHeight,secs:[...document.querySelectorAll('main>section,main>div,main>footer')].map(s=>s.className+':'+Math.round(s.getBoundingClientRect().top+scrollY)+'/'+Math.round(s.offsetHeight)), all:__njr.ST.getAll().length}}));
await b.close();
