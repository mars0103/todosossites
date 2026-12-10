import { open } from './zm-lib.mjs';
const { b, p, errs } = await open({ w: 390, h: 844, mobile: true });
const cdp = await p.context().newCDPSession(p);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); });
await p.waitForTimeout(1800);
await p.screenshot({ path: 'out/zm-build-shelf-m.png' });
const pot = await p.evaluate(() => { const s = __zm.stage, v = s.pot.group.position.clone(); v.y = s.potTopY(); return s.worldToScreen(v); });
const r = await p.locator('#ing .bg').nth(2).boundingBox();
const sx = r.x + r.width / 2, sy = r.y + r.height / 2;
await touch('touchStart', sx, sy);
for (let i = 1; i <= 10; i++) { await touch('touchMove', sx + (pot[0] - sx) * i / 10, sy + (pot[1] + 48 - sy) * i / 10); await p.waitForTimeout(20); }
for (let k = 0; k < 140; k++) { await touch('touchMove', pot[0] + Math.sin(k / 9) * 70, pot[1] + 48 + Math.sin(k / 13) * 8); await p.waitForTimeout(20); if (k === 70) await p.screenshot({ path: 'out/zm-bisnaga-toque-m.png' }); }
await touch('touchEnd'); await p.waitForTimeout(2500);
console.log('toque bisnaga', JSON.stringify(await p.evaluate(() => __zm.S.caldas)));
await p.screenshot({ path: 'out/zm-bisnaga-toque-fim-m.png' });
console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 800) || 'sem erros'); await b.close();
