import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const V = { none: '', none2: '', noNfc: '.v-nfc i{animation:none!important;opacity:0!important}', noRing: '.dragcard.is-ready::before{display:none!important}', noLed: '.pt-led{animation:none!important}', noPulse: '.v-charge{animation:none!important}' };
for (const [k, css] of Object.entries(V)) {
  const r = [];
  for (let i = 0; i < 2; i++) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
    if (css) await p.addStyleTag({ content: css });
    await p.evaluate(() => window.__pedido.addToCart('yakisoba')); await p.waitForTimeout(1200);
    await p.evaluate(() => window.__pedido.go('pay')); await p.waitForTimeout(2600);
    await p.evaluate(() => { window.__long = []; let l = performance.now(), t0 = l; const f = t => { if (t - l > 17) window.__long.push([Math.round(t - l), Math.round(t - t0)]); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
    await p.click('#btnCharge'); await p.waitForTimeout(1500);
    r.push(JSON.stringify(await p.evaluate(() => window.__long)));
    await p.context().close();
  }
  console.log(k, r.join(' | '));
}
await b.close();
