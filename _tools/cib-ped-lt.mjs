import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +process.argv[2]||1440, height: +process.argv[3]||900 } })).newPage();
await p.addInitScript(() => { window.__lt = []; window.__fr = []; let l = 0; const f = t => { if (t - l > 40) window.__fr.push([Math.round(l), Math.round(t - l)]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); const st = window.setTimeout; window.__to = []; window.setTimeout = (fn, ms, ...a) => { const s = performance.now(); return st(() => { window.__to.push([Math.round(s), ms|0, Math.round(performance.now())]); fn(...a); }, ms, ...a); }; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); });
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
await p.waitForTimeout(500);
console.log(await p.evaluate(() => JSON.stringify([window.__loaderDone, window.__lt, window.__fr, window.__to])));
await b.close();
