import { chromium } from 'playwright';
// usage: node njr-lab.mjs "<query>" out.png [w h]
const [q, out, W = 900, H = 1000] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
p.on('pageerror', e => console.log('ERR', e.message)); p.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); }); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
await p.goto('http://localhost:5174/neymar/_lab/view.html?' + q);
await p.waitForFunction(() => window.__done, null, { timeout: 240000 });
await p.waitForTimeout(1500);
await p.evaluate(() => new Promise(r => requestAnimationFrame(r)));
console.log(JSON.stringify(await p.evaluate(() => window.__info)).slice(0, 1500));
await p.screenshot({ path: out });
await b.close();
