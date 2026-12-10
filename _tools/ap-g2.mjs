import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:5174/aperol/'); await p.waitForTimeout(10000);
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.evaluate(v => window.scrollTo(0, v), Math.round(H * 0.16)); await p.waitForTimeout(5000); await p.screenshot({ path: 'out/apg-close.png' });
await b.close();
