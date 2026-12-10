import { chromium } from 'playwright';
const mode = process.argv[2] || 'd'; const M = mode === 'm';
const URL = process.argv[3] || 'http://127.0.0.1:5191/fiat/';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: M ? 2 : 1, hasTouch: M })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(URL, { waitUntil: 'load' });
await p.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 60000 });
await p.waitForTimeout(2500);
console.log('gl', await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl'); const e = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
async function measure(name, fn) {
  await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = t => { window.__ft.push(t - l); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
  await fn(); await p.waitForTimeout(200);
  const ft = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__ft.slice(3); });
  ft.sort((a, b) => a - b); const avg = ft.reduce((a, b) => a + b, 0) / ft.length;
  console.log(name.padEnd(16), `frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length >> 1].toFixed(1)} p95=${ft[Math.floor(ft.length * .95)].toFixed(1)} p99=${ft[Math.floor(ft.length * .99)].toFixed(1)} max=${ft[ft.length - 1].toFixed(1)} >16.7=${ft.filter(x => x > 16.7).length}`);
}
const vw = M ? 390 : 1440;
await measure('hero-idle', async () => { await p.waitForTimeout(2500); });
await measure('hero-scrub', async () => { for (let i = 0; i < 120; i++) { await p.mouse.move(vw * 0.1 + (i / 120) * vw * 0.8, 450 + Math.sin(i / 9) * 50); await p.waitForTimeout(12); } });
await p.evaluate(() => __fiat.pickModel('strada')); await p.waitForTimeout(5500);
const sx = M ? 195 : 450, sy = M ? 250 : 450;
await measure('builder-intro', async () => { await p.evaluate(() => __fiat.backToHero && 0); await p.waitForTimeout(300); });
await measure('drag-rotate', async () => { await p.mouse.move(sx, sy); await p.mouse.down(); for (let i = 0; i < 160; i++) { await p.mouse.move(sx + Math.sin(i / 14) * 160, sy + 5); await p.waitForTimeout(8); } await p.mouse.up(); await p.waitForTimeout(1200); });
await measure('spin-360', async () => { await p.click('#views .spin'); await p.waitForTimeout(2900); });
await p.evaluate(() => __fiat.goStep(1)); await p.waitForTimeout(1500);
await measure('color-wipe', async () => { for (const c of ['249', '979', '806', '978']) { await p.evaluate(c => __fiat.changeColor(c), c); await p.waitForTimeout(1600); } });
await p.evaluate(() => __fiat.goStep(0)); await p.waitForTimeout(1200);
await measure('version-wipe', async () => { for (const v of ['bkp', 'bmy', 'blp']) { await p.evaluate(v => __fiat.changeVersion(v), v); await p.waitForTimeout(1900); } });
await measure('step-wheel-zoom', async () => { await p.evaluate(() => __fiat.goStep(2)); await p.waitForTimeout(2200); await p.evaluate(() => __fiat.goStep(3)); await p.waitForTimeout(2200); await p.evaluate(() => __fiat.goStep(4)); await p.waitForTimeout(2000); });
await measure('accessory-zoom', async () => {
  await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1200);
  for (const pn of ['7095179', '50290171', '50928965']) { await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`)?.click(), pn); await p.waitForTimeout(2600); }
});
await measure('summary', async () => { await p.evaluate(() => __fiat.goStep(6)); await p.waitForTimeout(3000); });
console.log(errs);
await b.close();
