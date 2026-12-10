import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const V = { none: '', addFirst: 'ADD', addFirstNoSpin: 'ADDSPIN', addFirstNoSteam: 'ADDSTEAM' };
for (const [k, css] of Object.entries(V)) {
  const r = [];
  for (let i = 0; i < 2; i++) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
    if (css === 'ADDSPIN') await p.evaluate(() => gsap.getTweensOf('#chefeBowl').forEach(t => t.kill()));
    if (css === 'ADDSTEAM') await p.addStyleTag({ content: '.tb__steam{display:none}' });
    if (css.startsWith('ADD')) { await p.waitForTimeout(800); await p.click('#chefe .js-add'); }
    await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__long = []; let l = performance.now(), t0 = l; const f = t => { if (t - l > 17) window.__long.push([Math.round(t - l), Math.round(t - t0)]); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
    await p.click('.rail__btn[data-go=festival]'); await p.waitForTimeout(1500);
    r.push(JSON.stringify(await p.evaluate(() => window.__long)));
    await p.context().close();
  }
  console.log(k, r.join(' | '));
}
await b.close();
