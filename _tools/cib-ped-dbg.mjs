import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
p.on('console', m => console.log('console', m.type(), m.text()));
p.on('pageerror', e => console.log('pageerror', String(e)));
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
console.log(await p.evaluate(() => { const e = document.querySelector('.bag__empty'); const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return [cs.opacity, cs.visibility, r.top, r.height, e.style.cssText]; }));
await p.evaluate(() => window.__pedido.addToCart('coreia'));
await p.waitForTimeout(1200);
await p.evaluate(() => window.__pedido.go('upsell'));
await p.waitForTimeout(1500); console.log(await p.evaluate(() => getComputedStyle(document.querySelector('.bag__empty')).opacity + ' ' + document.querySelector('.bag__empty').style.cssText));
for (let i = 0; i < 6; i++) { await p.waitForTimeout(400); console.log(await p.evaluate(() => [gsap.getProperty('#wipe', 'yPercent'), getComputedStyle(document.querySelector('#wipe')).transform, JSON.stringify(window.__pedido.state())])); }
await b.close();
