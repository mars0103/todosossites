import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1880, height: 850 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5174/aperol/?v=' + Date.now()); await p.waitForTimeout(10000);
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
let i = 0; for (const pr of [0.37, 0.42, 0.47, 0.52]) { await p.evaluate(v => window.scrollTo(0, v), Math.round(H * pr)); await p.waitForTimeout(4500); await p.screenshot({ path: `out/apan-${i++}.png` }); }
console.log(errs); await b.close();
