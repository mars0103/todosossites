import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CE ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await p.goto('http://localhost:5174/somdr/'); await p.waitForTimeout(2500);
  await p.screenshot({ path: `out/somdr-r-${tag}-varal.png` });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log(tag, 'hscroll', sw);
  await p.focus('[data-garment="0"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(2200);
  await p.screenshot({ path: `out/somdr-r-${tag}-det-front.png` });
  await p.click('text=Costas'); await p.waitForTimeout(1500);
  await p.screenshot({ path: `out/somdr-r-${tag}-det-back.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(1200);
  for (const i of [1, 2, 3]) {
    await p.focus(`[data-garment="${i}"]`); await p.keyboard.press('Enter'); await p.waitForTimeout(1800);
    await p.screenshot({ path: `out/somdr-r-${tag}-det${i}.png` });
    await p.keyboard.press('Escape'); await p.waitForTimeout(1000);
  }
  await p.close();
}
console.log(errs); await b.close();
