import { chromium } from 'playwright';
const jobs = [
  ['strada','blp',[['bed','7095179'],['wheel','51960432'],['rear','50928965'],['side','50290152']]],
  ['pulse','anp',[['front','50290245'],['side','7095165'],['rear','7095016'],['roof','50290146']]],
  ['mobi','agw',[['front','52005918'],['side','52052927'],['rear','7095016'],['roof','50928090']]],
];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs=[]; p.on('pageerror', e => errs.push(e.message));
for (const [m, v, zs] of jobs) {
  await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(1000);
  await p.evaluate(m => __fiat.pickModel(m), m); await p.waitForTimeout(3500);
  await p.evaluate(v => __fiat.changeVersion(v), v); await p.waitForTimeout(1800);
  await p.evaluate(() => __fiat.goStep(5)); await p.waitForTimeout(1200);
  for (const [z, pn] of zs) {
    await p.evaluate(pn => { const e = document.querySelector(`[data-a="${pn}"]`); if (!e) throw new Error('no '+pn); e.click(); }, pn).catch(e => errs.push(m+' '+pn+' '+e.message.slice(0,60)));
    await p.waitForTimeout(3000);
    await p.screenshot({ path: `D:/sites/_tools/out/fiat-zone-${m}-${z}.png`, clip: { x: 0, y: 60, width: 952, height: 812 } });
    await p.evaluate(pn => document.querySelector(`[data-a="${pn}"]`)?.click(), pn); await p.waitForTimeout(1200);
  }
}
console.log(errs);
await b.close();
