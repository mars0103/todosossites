import { chromium } from 'playwright';
const [, , mode = 'd', model = 'pulse', ver = 'asz', color = '249', ...rest] = process.argv;
const M = mode === 'm'; const pns = (rest[0] || '').split(',').filter(Boolean); const frames = (rest[1] || '29,1,7,9,24,21').split(',').map(Number); const tag = rest[2] || 'x';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: M ? 2 : 1, hasTouch: M, isMobile: M })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,150)); });
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(2000);
await p.evaluate(m => __fiat.pickModel(m), model); await p.waitForTimeout(3800);
await p.evaluate(v => __fiat.changeVersion(v), ver); await p.waitForTimeout(1500);
await p.evaluate(c => __fiat.changeColor(c), color); await p.waitForTimeout(1500);
await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1200);
for (const pn of pns) { await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`)?.click(), pn); await p.waitForTimeout(1500); }
await p.waitForTimeout(2500);
for (const f of frames) {
  await p.evaluate(f => { const t = __fiat.tt; t.pos = f; t.poke(); }, f); await p.waitForTimeout(500);
  await p.screenshot({ path: `D:/sites/_tools/out/fiat-adesivo-${model}-${tag}-f${f}-${mode}.png`, clip: M ? undefined : { x: 0, y: 60, width: 952, height: 812 } });
}
console.log(errs);
await b.close();
