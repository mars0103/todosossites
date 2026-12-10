import { chromium } from 'playwright';
const M = process.argv[2] === 'm'; const tag = M ? 'm' : 'd';
const model = process.argv[3] || 'pulse'; const name = process.argv[4] || 'MATHEUS';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: M ? 2 : 1, hasTouch: M, isMobile: M })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,120)); });
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(2000);
await p.evaluate(m => __fiat.pickModel(m), model); await p.waitForTimeout(3800);
const s = n => p.screenshot({ path: `D:/sites/_tools/out/fiat-placa-${model}-${n}-${tag}.png` });
await s('0-antes');
await p.click('#plate-in'); await p.waitForTimeout(1600);
await p.keyboard.type(name, { delay: 120 }); await p.waitForTimeout(1600); await s('1-digitando');
await p.keyboard.press('Enter'); await p.waitForTimeout(1800); await s('2-volta');
// ângulos
for (const [n, f] of [['frente', 2], ['34-tras', 13], ['34-frente', 28]]) {
  await p.evaluate(f => __fiat.rotateTo(f, .5), f); await p.waitForTimeout(1300); await s(n);
}
console.log(errs);
await b.close();
