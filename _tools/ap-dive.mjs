import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:5174/aperol/'); await p.waitForTimeout(9000);
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
let i = 0; for (const pr of [0.68, 0.72, 0.76, 0.80]) { await p.evaluate(v => window.scrollTo(0, v), Math.round(H * pr)); await p.waitForTimeout(4500); await p.screenshot({ path: `out/apdive-${i++}.png` }); }
console.log(errs); await b.close();
