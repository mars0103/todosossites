import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
await p.waitForTimeout(1500);
const wait = ms => p.waitForTimeout(ms);
async function m(name, fn, ms) {
  await p.evaluate(() => { window.__long = []; let l = performance.now(), t0 = l; const f = t => { if (t - l > 17) window.__long.push([Math.round(t - l), Math.round(t - t0)]); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
  await fn(); await wait(ms);
  console.log(name, JSON.stringify(await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__long; })));
}
await m('chefe-add', () => p.click('#chefe .js-add'), 1500);
await m('rail-fest', () => p.click('.rail__btn[data-go=festival]'), 1500);
await m('add-china', () => p.click('.dish[data-id="china"] .dish__add'), 1400);
await m('add-coreia', () => p.click('.dish[data-id="coreia"] .dish__add'), 1400);
await m('upsell', () => p.click('#toUpsell'), 2600);
await m('yes', () => p.click('#upYes'), 3000);
await m('charge', () => p.click('#btnCharge'), 1000);
await m('pay', async () => { await p.focus('#dragcard'); await p.keyboard.press('Enter'); }, 5500);
await b.close();
