import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
for (const [w, h] of [[1880, 850], [1440, 900], [1280, 720], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:5174/anacastela/?v=' + Date.now());
  await p.waitForTimeout(1200); if (w === 1880) await p.screenshot({ path: 'out/anacastela-h-pre.png' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: `out/anacastela-h-${w}.png` });
  console.log(w, 'hscroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), await p.evaluate(() => { const r = document.querySelector('.hero-title span').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }));
  if (w === 1880) {
    const pin = await p.evaluate(() => { const s = ScrollTrigger.getAll().find(x => x.pin); return s.start; });
    const mq = await p.evaluate(() => document.querySelector('#marq').getBoundingClientRect().top + scrollY);
    for (const [n, y] of [['t1', mq + 200], ['t2', pin - 300], ['t3', pin + 20]]) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(n === 't3' ? 900 : 3500); await p.screenshot({ path: `out/anacastela-h-${n}.png` }); }
  }
  await p.close();
}
console.log(errs); await b.close();
