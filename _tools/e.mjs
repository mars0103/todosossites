import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>console.log('ERR',e.stack)); p.on('console',m=>console.log(m.type(),m.text()));
await p.goto('http://localhost:5173/moda/',{waitUntil:'networkidle'}); await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>[getComputedStyle(document.querySelector('#pre')).display, document.querySelector('#pre').getBoundingClientRect().top, scrollY]));
await p.evaluate(()=>document.querySelector('#destaque').scrollIntoView()); await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>[getComputedStyle(document.querySelector('#pre')).display, document.querySelector('#pre').getBoundingClientRect().top, scrollY]));
await b.close();
