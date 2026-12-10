import { chromium } from 'playwright';
const [W, H, tag] = [+process.argv[2], +process.argv[3], process.argv[4]];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:5174/anacastela/?v=' + Date.now());
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(2500);
const shot = async n => { await p.waitForTimeout(2200); await p.screenshot({ path: `out/anacastela-bq-${tag}-${n}.png` }); };
const to = async y => p.evaluate(v => window.scrollTo(0, v), Math.round(y));
const mobile = W < 761;
if (!mobile) {
  const st = await p.evaluate(() => { const s = ScrollTrigger.getAll().filter(x => x.pin).find(x => x.trigger.id === 'gal'); return [s.start, s.end]; });
  const L = st[1] - st[0];
  await to(st[0] - 400); await shot('a-entrada');
  for (const [n, pr] of [['b1', 0.02], ['b2', 0.1], ['b3', 0.25], ['b4', 0.4], ['b5', 0.6], ['b6', 0.8], ['b7', 0.99]]) { await to(st[0] + L * pr); await shot(n); }
  await to(st[1] + 100); await shot('c-grade0');
} else {
  const y = await p.evaluate(() => document.querySelector('#gal').getBoundingClientRect().top + scrollY);
  for (const [n, d] of [['b1', 0], ['b2', .9], ['b3', 1.8], ['b4', 3.6], ['b5', 8]]) { await to(y + H * d); await shot(n); }
}
const g = await p.evaluate(() => document.querySelector('#bqGrid').getBoundingClientRect().top + scrollY);
await to(g + 60); await shot('d-grade'); await to(g + H * 1.2); await shot('d-grade2');
await p.click('.pc >> nth=1'); await shot('e-modal'); await p.keyboard.press('Escape');
const pa = await p.evaluate(() => document.querySelector('#papelaria').getBoundingClientRect().top + scrollY);
await to(pa - H * .5); await shot('f-trans');
console.log('hscroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), errs); await b.close();
