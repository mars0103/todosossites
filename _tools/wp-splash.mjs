import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
for (let i = 0; i < 3; i++) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
    document.addEventListener('splash:lift', () => window.__lift = performance.now()); document.addEventListener('splash:done', () => window.__done = performance.now()); });
  await p.goto('http://localhost:5174/wepink/'); await p.waitForFunction(() => window.__done, null, { timeout: 20000 }); await p.waitForTimeout(500);
  console.log(JSON.stringify(await p.evaluate(() => ({ lift: Math.round(window.__lift), done: Math.round(window.__done), ready: Math.round(window.__wp.TM.compiled), lt: window.__lt }))));
  await p.context().close();
}
await b.close();
