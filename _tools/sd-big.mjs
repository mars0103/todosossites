import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
for (const [W, H, t] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5174/somdr/?v=' + Date.now()); await p.waitForTimeout(2500);
  await p.screenshot({ path: `out/somdr-big-${t}1.png` }); await p.waitForTimeout(3500); await p.screenshot({ path: `out/somdr-big-${t}2.png` });
  console.log(t, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
}
console.log(errs); await b.close();
