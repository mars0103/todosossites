import { open } from './zm-lib.mjs';
const mob = process.argv[2] === 'm';
const { b, p, errs } = await open(mob ? { w: 390, h: 844, mobile: true } : {});
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); });
await p.waitForTimeout(1500);
const pot = await p.evaluate(() => { const s = __zm.stage, v = s.pot.group.position.clone(); v.y = s.potTopY(); return s.worldToScreen(v); });
const bt = async (i) => { const r = await p.locator('#ing .bg').nth(i).boundingBox(); return [r.x + r.width / 2, r.y + r.height * 0.4]; };
async function manual(i, label, ms) {
  const [x, y] = await bt(i);
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(pot[0], pot[1] + 5, { steps: 12 });
  const t0 = Date.now(); let k = 0, shot = false;
  while (Date.now() - t0 < ms) { await p.mouse.move(pot[0] + Math.sin(k / 9) * 110, pot[1] + 5 + Math.sin(k / 13) * 12, { steps: 2 }); k++; await p.waitForTimeout(16); if (!shot && Date.now() - t0 > ms * 0.5) { await p.screenshot({ path: `out/zm-bisnaga-${label}-${mob ? 'm' : 'd'}.png` }); shot = true; } }
  await p.mouse.up(); await p.waitForTimeout(300);
  await p.screenshot({ path: `out/zm-bisnaga-${label}-solto-${mob ? 'm' : 'd'}.png` });
  console.log(label, JSON.stringify(await p.evaluate(() => ({ caldas: __zm.S.caldas, temperos: __zm.S.temperos, acc: __zm.stage.pot.layers.acc }))));
}
await manual(2, 'chamoy', 3000);
await p.waitForTimeout(2500);
await p.click('#tabs button >> nth=1'); await p.waitForTimeout(400);
await manual(1, 'tajin', 2500);
await p.waitForTimeout(1500);
await p.screenshot({ path: `out/zm-bisnaga-final-${mob ? 'm' : 'd'}.png` });
console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 800) || 'sem erros');
await b.close();
