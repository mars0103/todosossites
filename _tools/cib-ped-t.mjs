import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
for (let i = 0; i < 3; i++) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
  console.log(await p.evaluate(() => [window.__warm, window.__loaderDone, performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd]));
  await p.context().close();
}
await b.close();
