import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
p.on('pageerror', e => console.log('PE', e.message));
await p.goto('http://localhost:5174/aperol/test-dae.html'); await p.waitForFunction(() => window.DONE, null, { timeout: 60000 });
let i = 0; for (const [az, el, hp] of [[0, 0, true], [Math.PI / 2, 0, true], [Math.PI, 0, true], [0.6, 0.35, false]]) { await p.evaluate(([a, e, h]) => window.show(a, e, h), [az, el, hp]); await p.waitForTimeout(400); await p.screenshot({ path: `out/dae-${i++}.png`, clip: { x: 300, y: 0, width: 600, height: 700 } }); }
await b.close();
