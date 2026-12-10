import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/mercadopago-ref/'); await p.waitForTimeout(4000);
const H = await p.evaluate(()=>document.documentElement.scrollHeight); console.log('H',H);
for (let i=0;i<5;i++){ await p.evaluate((y)=>window.scrollTo(0,y), i*Math.min(900,H/5)*1.6); await p.waitForTimeout(1400); await p.screenshot({path:`out/mp-${i}.png`}); }
console.log(errs); await b.close();
