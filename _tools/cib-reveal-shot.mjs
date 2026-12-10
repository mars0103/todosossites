import { chromium } from 'playwright';
const [W, H] = [+process.argv[2] || 1440, +process.argv[3] || 900];
const OUT = 'D:/sites/chinainbox/prints/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errors = [];
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', e => errors.push(String(e)));
const wait = ms => p.waitForTimeout(ms);
for (const id of ['dragao', 'tigre', 'passaro']) {
  await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
  await wait(500);
  await p.evaluate(() => window.__pedido.addToCart('yakisoba')); await wait(1200);
  await p.evaluate(() => window.__pedido.go('upsell')); await wait(1600);
  await p.click('#upYes'); await wait(1800);
  for (let k = 0; k < 20 && (await p.evaluate(() => window.__pedido.state().step)) !== 'reveal'; k++) { await p.evaluate(() => window.__pedido.go('reveal')); await wait(400); }
  await wait(2200);
  const idx = await p.evaluate(id => CIB.guardioes.findIndex(g => g.id === id), id).catch(() => -1);
  await p.evaluate(i => { const r = Math.random; Math.random = () => (i + .5) / 3; setTimeout(() => { Math.random = r; }, 30); }, idx);
  console.log(await p.evaluate(() => JSON.stringify(window.__pedido.state())), errors);
  await p.click('#obox');
  await wait(1050); await p.screenshot({ path: `${OUT}reveal-${W}-${id}-a-burst.png` });
  await wait(2800); await p.screenshot({ path: `${OUT}reveal-${W}-${id}.png` });
  await p.mouse.move(W * .9, H * .85); await wait(1300); await p.screenshot({ path: `${OUT}reveal-${W}-${id}-c-parallax.png` });
  console.log(id, idx, await p.evaluate(() => document.querySelector('#rvName').textContent));
}
console.log('errors', errors.length, errors.slice(0, 5));
await b.close();
