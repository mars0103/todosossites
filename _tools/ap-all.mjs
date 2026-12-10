import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:5174/aperol/'); await p.waitForTimeout(9000);
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
console.log('H', H);
const N = 16;
for (let i = 0; i < N; i++) { const y = Math.round(H * i / (N - 1)); await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(3500); await p.screenshot({ path: `out/apall-${String(i).padStart(2, '0')}.png` }); }
console.log(errs); await b.close();
