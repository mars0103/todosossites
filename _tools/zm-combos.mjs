import { open } from './zm-lib.mjs';
const { b, p, errs } = await open({ w: 1440, h: 900 });
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); });
await p.waitForTimeout(1500);
// 1) uma combinação com a animação real da bisnaga
await p.evaluate(() => __zm.applyCombo(__zm.COMBOS[0]));
await p.waitForTimeout(3500);
await p.screenshot({ path: 'out/zm-combo-anim-meio.png' });
await p.waitForTimeout(11000);
await p.screenshot({ path: 'out/zm-combo-anim.png', clip: { x: 180, y: 190, width: 640, height: 600 } });
// 2) todas as combinações e casos extremos, aplicados na hora
const sets = [
  ...['classico', 'mexicana', 'doceleite', 'forte', 'neve', 'festa'].map(id => ({ fn: id })),
  { S: { caldas: { mel: 3 }, temperos: { acucar: 3 }, coberturas: { coco: 3, granola: 3, pacoca: 3, granulado: 3 } } },
  { S: { caldas: { condensado: 3 }, temperos: { mangaTemp: 3, tajin: 3, lemon: 3, paprica: 3, calabresa: 3, pretinha: 3 }, coberturas: {} } },
  { S: { caldas: { chamoy: 3, limao: 3, ze: 3, doceleite: 3 }, temperos: { salgrosso: 3 }, coberturas: { balinhas: 3, farofa: 3 } } },
];
let i = 0;
for (const s of sets) {
  await p.evaluate(async s => {
    const st = __zm.stage; let o = s.S;
    if (s.fn) { const c = __zm.COMBOS.find(c => c.id === s.fn); o = { caldas: c.caldas, temperos: c.temperos, coberturas: c.coberturas }; }
    st.autoCancel = true; await new Promise(r => setTimeout(r, 150));
    __zm.set(o); st.autoCancel = true; await new Promise(r => setTimeout(r, 150));
    st.pot.layers.clearAll();
    const cfg = await import('./js/config.js');
    for (const [id, a] of Object.entries(o.caldas)) st.instantPour('sauce', cfg.CALDAS.find(x => x.id === id), a);
    for (const [id, a] of Object.entries(o.temperos)) st.instantPour('powder', cfg.TEMPEROS.find(x => x.id === id), a);
    st.autoCancel = false; st.invalidate();
  }, s);
  await p.waitForTimeout(2300);
  await p.screenshot({ path: `out/zm-combo-${i++}.png`, clip: { x: 180, y: 190, width: 640, height: 600 } });
}
console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 800) || 'sem erros');
await b.close();
