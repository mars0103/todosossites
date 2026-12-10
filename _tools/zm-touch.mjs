// teste de toque real (CDP) para descascar e cortar no celular
import { open } from './zm-lib.mjs';
const { b, p, errs } = await open({ w: 390, h: 844, mobile: true });
const cdp = await p.context().newCDPSession(p);
const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
const proj = (x, y, z, local) => p.evaluate(([x, y, z, local]) => { const s = __zm.stage, v = new s.camera.position.constructor(x, y, z); if (local) s.mango.pivot.localToWorld(v); const c = v.project(s.camera), r = s.canvas.getBoundingClientRect(); return [r.left + (c.x + 1) / 2 * r.width, r.top + (1 - c.y) / 2 * r.height]; }, [x, y, z, local]);
await p.tap('#btn-start'); await p.waitForTimeout(2800);
await p.tap('#btn-next'); await p.waitForTimeout(1500);
const mp = await p.evaluate(() => { const v = __zm.stage.mango.group.getWorldPosition(new __zm.stage.camera.position.constructor()); return [v.x, v.y, v.z]; });
let [cx, cy] = await proj(...mp, false);
const t0 = Date.now(); let k = 0;
while (Date.now() - t0 < 40000 && !(await p.evaluate(() => __zm.S.peelDone))) {
  const y0 = cy - 80 + (k % 8) * 20; await touch('touchStart', cx - 70, y0);
  for (let i = 1; i <= 14; i++) { await touch('touchMove', cx - 70 + i * 10, y0 + Math.sin(i) * 6); await p.waitForTimeout(16); }
  await touch('touchEnd'); k++;
}
console.log('toque descascar ok:', await p.evaluate(() => __zm.S.peelDone), 'arrastes', k, 'progresso', await p.evaluate(() => Math.round(__zm.stage.mango.progress * 100)));
await p.screenshot({ path: 'out/zm-touch-peeled-m.png' });
await p.waitForTimeout(800); await p.tap('#btn-next'); await p.waitForTimeout(2600);
for (let n = 0; n < 5; n++) {
  const zc = [-0.64, -0.32, 0, 0.32, 0.64][n];
  const off = await p.evaluate(n => (__zm.stage.mango.offs[n].v + __zm.stage.mango.offs[n + 1].v) / 2, n);
  const a = await proj(0.4, 2.6 - 1.58 + 1.58 - 1.58, zc + off, true), a2 = await proj(0.4, 1.0, zc + off, true), a1 = await proj(0.4, 1.2, zc + off, true);
  if (n % 2 === 0) { // arraste de cima a baixo
    await touch('touchStart', a1[0], a1[1] - 120); for (let i = 1; i <= 10; i++) { await touch('touchMove', a1[0], a1[1] - 120 + i * 24); await p.waitForTimeout(16); } await touch('touchEnd');
  } else { // toque simples na linha
    const m = await proj(0.4, 0.2, zc + off, true); await touch('touchStart', m[0], m[1]); await p.waitForTimeout(60); await touch('touchEnd');
  }
  await p.waitForTimeout(500);
}
await p.waitForTimeout(3500);
console.log('toque cortar ok:', await p.evaluate(() => __zm.S.cutDone), 'cortes', await p.evaluate(() => __zm.stage.mango.cutCount));
await p.screenshot({ path: 'out/zm-touch-cut-m.png' });
console.log(errs.join('\n') || 'sem erros'); await b.close();
