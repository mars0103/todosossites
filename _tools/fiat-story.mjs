import { chromium } from 'playwright';
const M = process.argv[2] === 'm';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: M ? 2 : 1, hasTouch: M, isMobile: M })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://127.0.0.1:5191/fiat/', { waitUntil: 'load' });
await p.waitForFunction(() => !document.body.classList.contains('is-loading'));
await p.waitForTimeout(2200);
const s = (n) => p.screenshot({ path: `D:/sites/_tools/out/fiat-${n}-${M ? 'm' : 'd'}.png` });
if (!M) {
  await p.mouse.move(1000, 500); await p.waitForTimeout(1200); await s('story-hover');
  await p.mouse.move(250, 500); await p.waitForTimeout(1200);
  await p.click('.card[data-m=strada]'); await p.waitForTimeout(450); await s('story-t1');
  await p.waitForTimeout(500); await s('story-t2');
  await p.waitForTimeout(700); await s('story-t3');
  await p.waitForTimeout(1500); await s('story-t4');
  await p.mouse.move(450, 450); await p.waitForTimeout(500); await s('story-cursor');
  // cor com wipe
  await p.evaluate(() => __fiat.goStep(1)); await p.waitForTimeout(1500);
  await p.evaluate(() => __fiat.changeColor('249')); await p.waitForTimeout(430); await s('story-wipe1');
  await p.waitForTimeout(250); await s('story-wipe2');
  // arrastar
  await p.mouse.move(450, 450); await p.mouse.down(); await p.mouse.move(650, 450, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(1600); await s('story-drag');
} else {
  await p.click('.card[data-m=pulse]'); await p.waitForTimeout(1800); await s('story-t3');
  await p.waitForTimeout(2000); await s('story-t4');
  await p.evaluate(() => __fiat.goStep(2)); await p.waitForTimeout(2500); await s('story-rod');
  await p.evaluate(() => __fiat.goStep(3)); await p.waitForTimeout(2500); await s('story-int');
  await p.evaluate(() => __fiat.goStep(4)); await p.waitForTimeout(2000); await s('story-opc');
  await p.evaluate(() => __fiat.goStep(6)); await p.waitForTimeout(3000); await s('story-sum');
}
console.log(errs);
await b.close();
