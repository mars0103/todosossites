import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const W = +process.argv[2] || 1440, H = +process.argv[3] || 900, tag = process.argv[4] || 'h';
const p = await b.newPage({ viewport: { width: W, height: H } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CE ' + m.text()); });
await p.goto('http://localhost:5174/mercadolivre/'); await p.waitForTimeout(3600);
const total = await p.evaluate(() => document.documentElement.scrollHeight); console.log('H', total);
let i = 0;
for (const y of [0, 700, 1500, 2300, 3000, 3800, 4600, 5600, 6600, 7600]) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(1300); await p.screenshot({ path: `out/ml-${tag}-${i++}.png` }); }
console.log(errs); await b.close();
