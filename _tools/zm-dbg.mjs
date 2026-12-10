import { open } from './zm-lib.mjs';
const { b, p, errs } = await open({});
await p.evaluate(() => { __zm.S.stripsIn = true; __zm.go('build', { instant: true }); });
await p.waitForTimeout(1500);
const r = await p.locator('#shelf .bt').nth(2).boundingBox();
await p.mouse.move(r.x + 20, r.y + 40); await p.mouse.down(); await p.mouse.move(470, 250, { steps: 10 });
for (let k = 0; k < 40; k++) { await p.mouse.move(430 + k * 3, 240, { steps: 2 }); await p.waitForTimeout(30); }
console.log(await p.evaluate(() => JSON.stringify({ acc: __zm.stage.pot.layers.acc, ev: __zm.stage.pot.layers.events.length, held: !document.querySelector('#held').hidden, sq: document.querySelector('#held').className })));
await p.mouse.up();
console.log([...new Set(errs)].join('\n').slice(0, 500));
await b.close();
