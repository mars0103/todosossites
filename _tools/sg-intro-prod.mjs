// node sg-intro.mjs 1440 900 [tag]
import { chromium } from 'playwright';
import fs from 'node:fs';
const W = +process.argv[2] || 1440, H = +process.argv[3] || 900, tag = process.argv[4] || `${W}`;
const OUT = 'D:/sites/_tools/out/sgprod';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('requestfailed', r => errs.push('reqfail: ' + r.url()));
p.on('response', r => { if (r.status() >= 400) errs.push('http ' + r.status() + ' ' + r.url()); });
const wait = ms => p.waitForTimeout(ms);
const shot = async n => { await p.screenshot({ path: `${OUT}/intro-${tag}-${n}.png` }); console.log('shot', n); };
const ev = s => p.evaluate(s);
const fps = async (label, obj = '__show') => console.log('FPS', label, JSON.stringify(await ev(`${obj}.fpsStats()`)));

const t0 = Date.now();
await p.goto('http://localhost:5174/_deploy/suggar/', { waitUntil: 'domcontentloaded' });
await wait(1400); await shot('00-splash');
// splash termina em 3,0 s exatos; medimos quando a vitrine fica livre
await p.waitForFunction(() => !document.querySelector('#splash'), null, { timeout: 8000 });
console.log('splash removed after', await ev('Math.round(performance.now() - window.__t0)'), 'ms');
await ev('__show.AUTO_S = 9999');
await wait(900); await shot('01-lavamax');
await ev('__show.frameTimes.length = 0');
const names = ['01-lavamax', '02-neo-glass', '03-slim-touch', '04-forno-54', '05-master-grill'];
for (let i = 1; i < 5; i++) {
  await ev(`__show.go(${i})`);
  if (i === 1) { await wait(260); await shot('02a-curtain-wipe'); await wait(1500); }
  else await wait(1800);
  await shot(names[i]);
}
await fps('showcase-slides');
// arrastar com o mouse (de volta ao 04)
await ev('__show.frameTimes.length = 0');
await p.mouse.move(W * 0.75, H * 0.5); await p.mouse.down();
for (let k = 1; k <= 12; k++) { await p.mouse.move(W * 0.75 + k * 30, H * 0.5); await wait(16); }
await shot('06-drag');
await p.mouse.up(); await wait(1500);
await fps('showcase-drag');
// CTA do Lavamax: transição para a cena com o tanquinho já encaixado
await ev('__show.go(0)'); await wait(1600);
await ev('__stage.frameTimes.length = 0; __show.frameTimes.length = 0');
await ev('window.__tc = performance.now()');
await p.click('.sh-slide[data-i="0"] .sh-go');
await wait(450); await shot('07a-transition-window');
await wait(550); await shot('07b-transition-window');
await wait(800); await shot('07c-window-lands-on-slot');
await wait(1600); await shot('07d-product-placed-in-scene');
await fps('transition-scene', '__stage');
console.log('long frames', await ev(`(() => { const t = __stage.frameTimes, o = []; for (let i = 1; i < t.length; i++) if (t[i] - t[i-1] > 25) o.push([Math.round(t[i-1] - __tc), Math.round(t[i] - t[i-1])]); return JSON.stringify(o); })()`));
await wait(1500); await shot('07e-tanq-panel-timer');
await ev('__app.closeTimer(false)'); await wait(1300); await shot('08-tanq-panel');
// volta à vitrine pelo cabeçalho e entra por outro produto
await p.click('#btnShow'); await wait(1300); await shot('09-reopen-showcase');
await ev('__show.go(1)'); await wait(1600);
await ev('__stage.frameTimes.length = 0; window.__tc = performance.now()');
await p.click('.sh-slide[data-i="1"] .sh-go'); await wait(3300);
await fps('transition-scene-clean (no screenshots)', '__stage');
console.log('long frames', await ev(`(() => { const t = __stage.frameTimes, o = []; for (let i = 1; i < t.length; i++) if (t[i] - t[i-1] > 25) o.push([Math.round(t[i-1] - __tc), Math.round(t[i] - t[i-1])]); return JSON.stringify(o); })()`));
await shot('10-neo-glass-in-scene');
// pular introdução
await p.click('#btnShow'); await wait(1300);
await p.click('#shSkip'); await wait(500); await shot('11a-skip-curtain');
await wait(2400); await shot('11b-overview-after-skip');
console.log('ERRORS', errs.length); errs.forEach(e => console.log('  ', e));
await b.close();
