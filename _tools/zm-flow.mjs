import { open } from './zm-lib.mjs';
const mobile = process.argv[2] === 'm', pre = mobile ? 'm' : 'd';
const { b, p, errs } = await open(mobile ? { w: 390, h: 844, mobile: true } : {});
const shot = n => p.screenshot({ path: `out/zm-${n}-${pre}.png` });
const scr = (x, y, z) => p.evaluate(([x, y, z]) => { const s = __zm.stage, v = new s.camera.position.constructor(x, y, z).project(s.camera), r = s.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, [x, y, z]);
const wait = ms => p.waitForTimeout(ms);
await shot('0-intro');
await p.click('#btn-start'); await wait(2800); await shot('1-manga-inteira');
await p.click('#mcards .mc >> nth=1'); await wait(900); await shot('1b-manga-palmer');
await p.click('#mcards .mc >> nth=0'); await wait(600);
await p.click('#btn-next'); await wait(1500);
// descascar: arrastes reais
const mp = await p.evaluate(() => { const s = __zm.stage, v = s.mango.group.getWorldPosition(new s.camera.position.constructor()); return [v.x, v.y, v.z]; });
const [cx, cy] = await scr(...mp);
console.log('mango at', cx, cy);
let k = 0;
const t0 = Date.now();
if (process.env.FAST) { await p.click('#btn-peel-fast'); await wait(1500); }
while (Date.now() - t0 < 30000) {
  const done = await p.evaluate(() => __zm.S.peelDone); if (done) break;
  await p.mouse.move(cx - 90, cy - 220 + (k % 9) * 50); await p.mouse.down();
  for (let i = 0; i <= 12; i++) await p.mouse.move(cx - 90 + i * 15, cy - 220 + (k % 9) * 50 + Math.sin(i) * 10, { steps: 2 });
  await p.mouse.up(); k++;
  if (k === 3) { await shot('2-descascando'); }
}
await wait(1500); await shot('3-descascada'); console.log('peel done', await p.evaluate(() => __zm.S.peelDone), 'strokes', k, 'prog', await p.evaluate(() => __zm.stage.mango.progress));
await p.click('#btn-next'); await wait(2500); await shot('4-cortar-guias');
// cortes: arrastar de cima a baixo nas linhas
for (let n = 0; n < 5; n++) {
  const zc = [-0.64, -0.32, 0, 0.32, 0.64][n];
  const pt = await p.evaluate(([zc, n0]) => { const s = __zm.stage, m = s.mango; const off = (m.offs[n0].v + m.offs[n0+1].v) / 2; const v = new s.camera.position.constructor(0.4, 0, zc + off); m.pivot.localToWorld(v); const w = v.clone(); w.y = 2.9; const w2 = v.clone(); w2.y = 0.9; const proj = q => { const c = q.clone().project(s.camera), r = s.canvas.getBoundingClientRect(); return [r.left + (c.x + 1) / 2 * r.width, r.top + (1 - c.y) / 2 * r.height]; }; return [proj(w), proj(w2)]; }, [zc, n]);
  await p.mouse.move(pt[0][0], pt[0][1]); await p.mouse.down(); await p.mouse.move(pt[1][0], pt[1][1], { steps: 12 }); await p.mouse.up(); await wait(450);
  if (n === 1) await shot('5-cortando');
}
await wait(3500); await shot('6-cortada'); console.log('cut done', await p.evaluate(() => __zm.S.cutDone));
await p.click('#btn-next'); await wait(1500); await shot('7-pote-entrando'); await wait(5000); await shot('8-pote-vazio-cheio');
await p.click('#sizes .sz >> nth=1'); await p.fill('#in-name', 'Matheus'); await p.click('#phrases .chip >> nth=0'); await p.click('#lids .ld >> nth=2'); await wait(900); await shot('9-pote-personalizado');
await p.click('#btn-next'); await wait(2200); await shot('10-montar');
const potS = await p.evaluate(() => { const s = __zm.stage, v = s.pot.group.position.clone(); v.y = s.potTopY(); return s.worldToScreen(v); });
async function pourManual(i, ms) { const r = await p.locator('#ing .bg').nth(i).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height * .4); await p.mouse.down(); await p.mouse.move(potS[0], potS[1] + 5, { steps: 10 }); const t0 = Date.now(), k0 = 0; let k = 0; while (Date.now() - t0 < ms) { await p.mouse.move(potS[0] + Math.sin(k / 9) * 110, potS[1] + 5 + Math.sin(k / 13) * 10, { steps: 2 }); k++; await wait(16); } await p.mouse.up(); await wait(400); }
await pourManual(2, 3500); await wait(2000); await shot('11-caldas');
await p.locator('#ing .bg').nth(3).focus(); await p.keyboard.press('Enter'); await wait(7000);
await p.click('#tabs button >> nth=1'); await wait(300);
await pourManual(1, 3200); await wait(1500);
await p.locator('#ing .bg').nth(4).focus(); await p.keyboard.press('Enter'); await wait(7000); await shot('12-temperos');
await p.click('#tabs button >> nth=2'); await pourManual(1, 2500); await pourManual(2, 2500); await wait(2000); await shot('13-coberturas');
await p.click('#btn-next'); await wait(3000); await shot('14-resumo');
console.log(errs.join('\n') || 'sem erros');
await b.close();
