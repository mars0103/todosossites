import { chromium } from 'playwright';
// node njr-hero.mjs W H  -> hero at rest, mid-burst, zoomed + burst
const [W = 1440, H = 900] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
p.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
await p.goto('http://localhost:5174/neymar/');
await p.waitForFunction(() => window.__njr && window.__njr.ready && window.__njr.loaderEnd && window.__njr.iris, null, { timeout: 60000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: `D:/sites/_tools/njr-tmp/hero-${W}-a.png` });
const shots = [['b', 0, 2.4 + .15 * 3 + .07], ['c', .45, 2.4 + .15 * 6 + .07], ['d', .45, 2.4 + .15 * 10 + .07], ['e', .3, 1]];
for (const [n, sc, t] of shots) {
  await p.evaluate(([sc, t]) => { __njr.lenis.scrollTo(innerHeight * sc, { immediate: true, force: true }); __njr.ST.update(); }, [sc, t]);
  await p.waitForTimeout(400);
  await p.evaluate(t => __njr.iris.freeze(t), t);
  await p.waitForTimeout(200);
  await p.screenshot({ path: `D:/sites/_tools/njr-tmp/hero-${W}-${n}.png` });
}
console.log(errs.join('\n') || 'no errors');
await b.close();
