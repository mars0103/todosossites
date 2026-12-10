import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 } })).newPage();
await p.goto('http://127.0.0.1:5174/coca-site/',{waitUntil:'networkidle'}); await p.waitForTimeout(3300);
const H = await p.evaluate(()=>document.documentElement.scrollHeight); console.log('altura',H);
let n=0; for (let y=0;y<H;y+=860){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1100); await p.screenshot({path:`out/cs-g-${n++}.png`}); }
console.log(n); await b.close();
