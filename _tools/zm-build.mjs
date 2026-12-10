import { open } from './zm-lib.mjs';
const [w, h, pre] = process.argv[2] === 'm' ? [390, 844, 'm'] : [1440, 900, 'd'];
const { b, p, errs } = await open({ w, h, mobile: pre === 'm' });
await p.evaluate(() => { const s = __zm; s.stage.setMango(s.S && { id:'palmer', nome:'Palmer', skin:{a:'#C9B53A',b:'#B23B3A',c:'#7C2A48',blush:'#A82E45',dots:'#F2E7A6'}, flesh:{a:'#FFC83A',b:'#F5A31E'} }); });
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.stage.setStep('manga'); });
// atalho: pula para o montar com strips demo
await p.evaluate(async () => { const s = __zm.stage; __zm.go('pot', { instant: true }); });
await p.waitForTimeout(500);
await p.evaluate(() => { const s = __zm.stage; s.fillDemo(); s.pot.setSyrups([],{pour:false}); });
await p.waitForTimeout(800);
await p.screenshot({ path: `out/zm-pote-vazio-${pre}.png` });
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); });
await p.waitForTimeout(1500);
const ids = process.argv[3] || 'classico';
await p.evaluate(id => __zm.applyCombo(__zm.COMBOS.find(c => c.id === id)), ids);
await p.waitForTimeout(3000);
await p.screenshot({ path: `out/zm-pote-${ids}-${pre}.png` });
console.log(errs.join('\n') || 'sem erros');
await b.close();
