import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
await p.waitForTimeout(2500);
console.log(await p.evaluate(() => { const e = document.querySelector('.bag__empty'); const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width/2, r.top + 10); return [cs.opacity, cs.visibility, cs.color, r.top, r.left, r.width, r.height, e.style.cssText, top && top.className, e.parentElement.className]; }));
await b.close();
