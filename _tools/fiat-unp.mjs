import { chromium } from 'playwright';
const [, , model, vv, accpn, ...pts] = process.argv;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(1200);
await p.evaluate(m => __fiat.pickModel(m), model); await p.waitForTimeout(3500);
if (vv !== '-') { await p.evaluate(v => __fiat.changeVersion(v), vv); await p.waitForTimeout(2000); }
await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1500);
await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`).click(), accpn); await p.waitForTimeout(3000);
await p.screenshot({ path: `D:/sites/_tools/out/fiat-unp.png` });
for (const pt of pts) { const [x, y] = pt.split(',').map(Number); console.log(pt, JSON.stringify(await p.evaluate(([x, y]) => __fiat.unproject(x, y), [x, y]))); }
await b.close();
