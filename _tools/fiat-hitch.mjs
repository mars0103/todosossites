import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(2500);
await p.evaluate(() => __fiat.pickModel('strada')); await p.waitForTimeout(5500);
await p.evaluate(() => { window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); });
await p.evaluate(() => __fiat.goStep(1)); await p.waitForTimeout(1500);
for (const c of ['249','979','806']) {
  const t0 = await p.evaluate(() => performance.now());
  await p.evaluate(c => __fiat.changeColor(c), c); await p.waitForTimeout(1800);
  console.log('color', c, 't0', Math.round(t0), JSON.stringify(await p.evaluate(() => window.__lt.splice(0))));
}
await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1500);
for (const pn of ['7095179','50290171','50928965']) {
  const t0 = await p.evaluate(() => performance.now());
  await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`)?.click(), pn); await p.waitForTimeout(2500);
  console.log('acc', pn, 't0', Math.round(t0), JSON.stringify(await p.evaluate(() => window.__lt.splice(0))));
}
await b.close();
