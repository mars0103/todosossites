import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text().slice(0,200)); });
await p.goto('http://localhost:5174/aperol/?noadapt=1');
await p.waitForFunction(() => getComputedStyle(document.getElementById('pre')).display === 'none', null, { timeout: 120000 });
await p.waitForTimeout(1500);
// scroll real via wheel
for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(300); }
await p.waitForTimeout(2500);
console.log('p after wheel', await p.evaluate(() => window.__s.p.toFixed(3)));
await p.evaluate(() => window.__go(0.2)); await p.waitForTimeout(1500);
// drag para girar
await p.mouse.move(640, 360); await p.mouse.down(); await p.mouse.move(760, 360, { steps: 8 }); await p.mouse.up();
console.log('yaw user', await p.evaluate(() => window.__s.yawUser.toFixed(2)));
await p.evaluate(() => window.__go(0.56)); await p.waitForTimeout(2500);
// hover real na garrafa
await p.mouse.move(610, 400, { steps: 4 }); await p.waitForTimeout(1200);
console.log('hover', await p.evaluate(() => window.__s.hover));
await p.screenshot({ path: 'out/aperol-hoverreal.png' });
await p.mouse.click(610, 400); await p.waitForTimeout(3500);
console.log('focus', await p.evaluate(() => window.__s.focus));
await p.screenshot({ path: 'out/aperol-focus.png' });
await p.click('#unfocus'); await p.waitForTimeout(500);
await p.click('#asm'); await p.waitForTimeout(3500);
console.log('assemble', await p.evaluate(() => window.__s.assemble));
await p.screenshot({ path: 'out/aperol-assembled.png' });
await p.click('#asm'); 
// servir segurando
await p.evaluate(() => window.__go(0.87)); await p.waitForTimeout(1500);
const box = await p.locator('#pour').boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
await p.waitForTimeout(2500); await p.screenshot({ path: 'out/aperol-pouring.png' });
console.log('pour', await p.evaluate(() => window.__s.pour.toFixed(2)));
await p.mouse.up();
// som
await p.click('#snd'); await p.waitForTimeout(500); console.log('snd', await p.evaluate(() => document.getElementById('snd-t').textContent));
console.log('scrollW', await p.evaluate(() => document.documentElement.scrollWidth + '/' + innerWidth));
console.log('ERRS', JSON.stringify(errs));
await b.close();
