import { open } from './zm-lib.mjs';
const [w, h, pre] = process.argv[2] === 'm' ? [390, 844, 'm'] : process.argv[2] === 'w' ? [1890, 950, 'w'] : [1440, 900, 'd'];
const { b, p, errs } = await open({ w, h, mobile: pre === 'm' });
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); __zm.S.name = 'Matheus'; __zm.stage.setLabel('Matheus', 'sem dó, com limão'); });
await p.waitForTimeout(1500);
await p.evaluate(() => __zm.applyCombo(__zm.COMBOS[5])); await p.waitForTimeout(16000);
for (let i = 0; i < 3; i++) { await p.click(`#tabs button >> nth=${i}`); await p.waitForTimeout(500); await p.screenshot({ path: `out/zm-montar-aba${i + 1}-${pre}.png` }); }
console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 800) || 'sem erros'); await b.close();
