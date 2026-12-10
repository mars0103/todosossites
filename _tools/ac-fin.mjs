import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [W, H] of [[1880, 850], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const bad = [];
  p.on('pageerror', e => bad.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text()); }); p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.goto('http://localhost:5174/anacastela/?v=' + Date.now()); await p.waitForFunction(() => window.__ready); await p.waitForTimeout(2000);
  let Hh = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 0; i <= 40; i++) { await p.evaluate(v => window.scrollTo(0, v), Hh * i / 40); await p.waitForTimeout(250); }
  await p.evaluate(() => window.scrollTo(0, 1e7)); await p.waitForTimeout(800);
  await p.waitForTimeout(1500); await p.screenshot({ path: `out/anacastela-z-${W}-end.png` });
  console.log(W, 'hscroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), bad.filter(x => !/GL Driver/.test(x)).slice(0, 8)); await p.close();
}
await b.close();
