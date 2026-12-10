import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
for (const [W, H, tag] of [[1440, 900, 'd'], [1890, 900, 'w'], [390, 844, 'm']]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: tag === 'm' ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:5174/dona-maria/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__dm.fast(8));
  for (const id of ['arroz-branco', 'feijao-carioca', 'bife', 'couve', 'farofa', 'ovo']) { await p.evaluate((i) => window.__dm.choose(i), id); await p.waitForTimeout(450); }
  await p.waitForTimeout(800);
  const box = await p.evaluate(() => { const r = document.getElementById('tray').getBoundingClientRect(); return { x: r.x - 10, y: r.y - 10, width: r.width + 20, height: r.height + 20 }; });
  await p.screenshot({ path: `out/dm-fill-${tag}.png`, clip: box });
  if (tag === 'd') {
    await p.evaluate(() => window.__dm.choose('size-M')); await p.evaluate(() => window.__dm.finalize()); await p.waitForTimeout(1500);
    await p.screenshot({ path: 'out/dm-fill-final.png' });
  }
  await ctx.close();
}
console.log(errs); await b.close();
