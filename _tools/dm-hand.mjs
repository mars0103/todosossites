import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CE ' + m.text()); });
await p.goto('http://localhost:5174/dona-maria/'); await p.evaluate(() => localStorage.clear()); await p.reload();
await p.waitForTimeout(2000);
await p.screenshot({ path: 'out/dm-h0.png' });
await p.click('.bowl[data-id="arroz-branco"]');
for (const [t, n] of [[700, 1], [800, 2], [450, 3], [400, 4]]) { await p.waitForTimeout(t); await p.screenshot({ path: `out/dm-h${n}.png` }); }
await p.waitForTimeout(2000);
// feijao via clique + drag
await p.click('.bowl[data-id="feijao-carioca"]'); await p.waitForTimeout(4500);
const bx = await p.evaluate(() => { const r = document.querySelector('.bowl[data-id="bife"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
await p.mouse.move(bx[0], bx[1]); await p.mouse.down(); await p.mouse.move(bx[0] + 120, bx[1] + 40, { steps: 6 }); await p.mouse.move(900, 560, { steps: 10 });
await p.screenshot({ path: 'out/dm-h5.png' }); await p.mouse.up(); await p.waitForTimeout(2500);
await p.screenshot({ path: 'out/dm-h6.png' });
console.log(JSON.stringify(await p.evaluate(() => window.__dm.state)));
// teclado
await p.keyboard.press('3'); await p.waitForTimeout(4500);
await p.keyboard.press('Backspace'); await p.waitForTimeout(1200);
console.log('step after backspace', await p.evaluate(() => window.__dm.state.step));
await p.screenshot({ path: 'out/dm-h7.png' });
console.log(errs); await b.close();
