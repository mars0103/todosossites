import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const errs = [];
for (const [W, H, t] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,160)); });
  await p.goto('http://localhost:5174/somdr/?v=' + Date.now()); await p.waitForTimeout(6000);
  await p.screenshot({ path: `out/somdr-bg-${t}1.png` });
  if (t === 'd') { await p.focus('[data-garment="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(2500); await p.screenshot({ path: `out/somdr-bg-${t}2.png` }); }
}
console.log(errs); await b.close();
