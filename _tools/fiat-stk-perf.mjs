import { chromium } from 'playwright';
const M = process.argv[2] === 'm';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: M ? 2 : 1, hasTouch: M })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(2000);
async function measure(name, fn) {
  await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = t => { window.__ft.push(t - l); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
  await fn(); await p.waitForTimeout(200);
  const ft = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__ft.slice(3); });
  ft.sort((a, b) => a - b); const avg = ft.reduce((a, b) => a + b, 0) / ft.length;
  console.log(name.padEnd(18), `frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length >> 1].toFixed(1)} p95=${ft[Math.floor(ft.length * .95)].toFixed(1)} p99=${ft[Math.floor(ft.length * .99)].toFixed(1)} max=${ft[ft.length - 1].toFixed(1)} >16.7=${ft.filter(x => x > 16.7).length}`);
}
await p.evaluate(() => __fiat.pickModel('pulse')); await p.waitForTimeout(4500);
await p.evaluate(() => __fiat.changeVersion('asz')); await p.waitForTimeout(1500);
await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1000);
await measure('add-3-stickers', async () => { for (const pn of ['7094860', '7094858', '7094857']) { await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`).click(), pn); await p.waitForTimeout(2200); } });
await measure('spin-360+stk', async () => { await p.click('#views .spin'); await p.waitForTimeout(2900); });
await measure('spin-again(cache)', async () => { await p.click('#views .spin'); await p.waitForTimeout(2900); });
const sx = M ? 195 : 450, sy = M ? 250 : 450;
await measure('drag+stk', async () => { await p.mouse.move(sx, sy); await p.mouse.down(); for (let i = 0; i < 160; i++) { await p.mouse.move(sx + Math.sin(i / 14) * 150, sy + 5); await p.waitForTimeout(8); } await p.mouse.up(); await p.waitForTimeout(1000); });
await measure('plate-typing', async () => { await p.click('#plate-in'); await p.waitForTimeout(1500); await p.keyboard.type('MATHEUS', { delay: 150 }); await p.waitForTimeout(1500); await p.keyboard.press('Enter'); await p.waitForTimeout(1800); });
await measure('remove-stickers', async () => { for (const pn of ['7094860', '7094858']) { await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`)?.click(), pn); await p.waitForTimeout(1500); } });
console.log(errs); await b.close();
