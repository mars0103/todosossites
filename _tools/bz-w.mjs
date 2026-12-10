import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: 1890, height: 900 } })).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://localhost:5174/bauducco/'); await p.waitForTimeout(4500);
await p.screenshot({ path: 'D:/sites/_tools/out/bz-w-01-hero.png' });
await p.evaluate(()=>window.scrollTo(0,document.querySelector('#sabores').offsetTop)); await p.waitForTimeout(2500);
await p.screenshot({ path: 'D:/sites/_tools/out/bz-w-04-sab.png' });
console.log(errs); await b.close();
