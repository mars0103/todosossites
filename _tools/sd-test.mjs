import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
for (const [W, H, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => errs.push(tag + ' PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(tag + ' CE ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errs.push(tag + ' ' + r.status() + ' ' + r.url()); });
  await p.goto('http://localhost:5174/somdr/'); await p.waitForTimeout(2500); await p.screenshot({ path: `out/somdr-${tag}-1.png` });
  await p.waitForTimeout(4500); await p.screenshot({ path: `out/somdr-${tag}-2.png` });
  if (tag === 'd') {
    await p.mouse.move(700, 350); await p.mouse.move(520, 340, { steps: 8 }); await p.waitForTimeout(1500); await p.screenshot({ path: `out/somdr-${tag}-3.png` });
    await p.click('[data-garment="0"]', { force: true }); await p.waitForTimeout(1800); await p.screenshot({ path: `out/somdr-${tag}-4.png` });
  } else {
    await p.click('[data-garment="2"]', { force: true }).catch(() => {}); await p.waitForTimeout(1500); await p.screenshot({ path: `out/somdr-${tag}-3.png` });
  }
  console.log(tag, 'hscroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
}
console.log(errs); await b.close();
