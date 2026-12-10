import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
p.on('pageerror', e => console.log('PE', e.message)); p.on('console', m => console.log('C', m.type(), m.text().slice(0,200)));
await p.goto('http://localhost:5174/aperol/test-dae.html'); await p.waitForFunction(() => window.DONE, null, { timeout: 60000 });
await p.waitForTimeout(500); await p.screenshot({ path: 'out/dae-page.png' });
await b.close();
