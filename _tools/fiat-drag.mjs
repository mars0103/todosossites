import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(1500);
await p.evaluate(() => __fiat.pickModel('pulse')); await p.waitForTimeout(4500);
await p.mouse.move(450, 450); await p.mouse.down();
for (let i = 0; i < 20; i++) { await p.mouse.move(450 + i * 2.4, 450); await p.waitForTimeout(16); }
await p.screenshot({ path: 'D:/sites/_tools/out/fiat-dragmid-d.png', clip: { x: 0, y: 200, width: 952, height: 560 } });
console.log(await p.evaluate(() => __fiat.tt.pos));
await p.mouse.up(); await b.close();
