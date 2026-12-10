import { chromium } from 'playwright';
const [W, H] = [+process.argv[2] || 1440, +process.argv[3] || 900];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
if (process.argv[4] === 'warm') { const w = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); await w.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' }); await w.waitForTimeout(4000); await w.context().close(); }
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errors = [];
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', e => errors.push(String(e)));
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
console.log('gl', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
await p.waitForTimeout(1500);
const all = [];
const wait = ms => p.waitForTimeout(ms);
async function run(name, fn) {
  await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = t => { window.__ft.push(t - l); l = t; window.__r = requestAnimationFrame(f); }; window.__r = requestAnimationFrame(f); });
  await fn();
  const ft = await p.evaluate(() => { cancelAnimationFrame(window.__r); return window.__ft.slice(1); });
  all.push(...ft);
  const s = [...ft].sort((a, b) => a - b), q = x => s[Math.min(s.length - 1, Math.floor(s.length * x))];
  console.log(name.padEnd(16), `frames=${s.length} p50=${q(.5).toFixed(1)} p95=${q(.95).toFixed(1)} p99=${q(.99).toFixed(1)} max=${s[s.length - 1].toFixed(1)} >16.7=${s.filter(x => x > 16.7).length}`);
}
await run('menu-scroll', async () => {
  const m = await (await p.$('#menu')).boundingBox(); await p.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
  for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 120); await wait(30); }
  await wait(500);
  for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, -120); await wait(30); }
  await wait(600);
});
await run('chefe-hover', async () => {
  const c = await (await p.$('#chefe')).boundingBox();
  for (let i = 0; i <= 60; i++) { await p.mouse.move(c.x + c.width * (i / 60), c.y + c.height * (.3 + .4 * Math.sin(i / 8))); await wait(16); }
  await wait(400);
});
await run('add-to-bag', async () => {
  await p.click('#chefe .js-add'); await wait(1300);
  await p.evaluate(() => { const m = document.querySelector('#menu'); m.style.scrollBehavior = 'auto'; m.scrollTop = document.querySelector('#m-festival').offsetTop - 20; }); await wait(500);
  for (const id of ['china', 'coreia', 'box-g']) { await p.click(`.dish[data-id="${id}"] .dish__add`); await wait(1200); }
});
await run('sheet', async () => {
  await p.click('.dish[data-id="japao"] .dish__name'); await wait(1300);
  await p.click('#shPlus'); await wait(200); await p.click('#shAdd'); await wait(1500);
});
await run('to-upsell', async () => { await p.click('#toUpsell'); await wait(2600); const m = await (await p.$('.myst[data-i="0"]')).boundingBox(); for (let i = 0; i < 40; i++) { await p.mouse.move(m.x + i * 15, m.y + m.height / 2); await wait(20); } await wait(500); });
await run('to-pay', async () => { await p.click('#upYes'); await wait(2800); });
await run('pay-flow', async () => {
  await p.click('#btnCharge'); await wait(900);
  const c = await (await p.$('#dragcard')).boundingBox(), m = await (await p.$('#pt')).boundingBox();
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down();
  for (let i = 1; i <= 30; i++) { await p.mouse.move(c.x + c.width / 2 + (m.x + m.width / 2 - c.x - c.width / 2) * i / 30, c.y + c.height / 2 + (m.y + m.height * .4 - c.y - c.height / 2) * i / 30); await wait(16); }
  await wait(900); await p.mouse.up(); await wait(5200);
});
await run('reveal', async () => { await p.click('#toReveal'); await wait(2400); await p.click('#obox'); await wait(3000); });
await run('again', async () => { await p.click('#again'); await wait(2000); });
const s = all.sort((a, b) => a - b), q = x => s[Math.floor(s.length * x)];
console.log(`ALL frames=${s.length} p50=${q(.5).toFixed(2)} p95=${q(.95).toFixed(2)} p99=${q(.99).toFixed(2)}`);
console.log('errors', JSON.stringify(errors));
await b.close();
