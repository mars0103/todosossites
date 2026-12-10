import { chromium } from 'playwright';
const W = +(process.argv[2] || 1280), H = +(process.argv[3] || 720), tag = process.argv[4] || '';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: !!tag.includes('m'), isMobile: !!tag.includes('m') });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('requestfailed', r => errs.push('RF ' + r.url())); p.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
const shot = async (n, ms = 2500) => { await p.waitForTimeout(ms); await p.screenshot({ path: `out/neymar-${tag}${n}.png` }); };
const st = () => p.evaluate(() => window.__game.state);
const until = async (s, to = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < to) { if ((await st()) === s) return true; await p.waitForTimeout(150); } console.log('timeout waiting', s, await st()); return false; };
await p.goto('http://localhost:5174/neymar/?q=2&lock=1&dtmax=0.25'); await p.waitForTimeout(5000);
await shot('01-splash', 500);
await p.click('#btn-enter'); await shot('02-menu', 3500);
await p.click('#m-play'); await shot('03-ney', 4500);
await p.click('.ncard[data-id="barca13"]'); await shot('03b-ney-barca', 2500);
await p.click('#ney-next'); await shot('04-team', 4000);
if (!tag.includes('m')) await p.hover('.tcard[data-id="furia"]'); else await p.click('.tcard[data-id="furia"]');
await shot('04b-team-furia', 2500);
await p.click('#team-go'); await shot('05-countdown', 1800);
await until('aim'); await p.mouse.move(W * 0.62, H * 0.5); await shot('06-aim', 2500);
// carga + chute
await p.evaluate(() => window.__game.game.beginCharge()); await p.waitForTimeout(500); await shot('07-charge', 100);
await p.evaluate(() => { const g = window.__game.game; g.power = 0.82; g.release(); });
await shot('08-runup', 350); await shot('09-flight', 450); await until('result'); await shot('10-result1', 600);
const out = [];
for (const k of ['save', 'goal', 'post', 'out']) {
  await until('aim', 60000); await p.waitForTimeout(400);
  await p.evaluate(kk => window.__game.forceShot(kk), k);
  if (k === 'goal') { await until('result'); await shot('11-goal-a', 500); await shot('11-goal-b', 1400); await until('replay'); await shot('12-replay-a', 900); await shot('12-replay-b', 1200); }
  else if (k === 'save') { await until('result'); await shot('13-save', 700); }
  else if (k === 'post') { await until('result'); await shot('14-post', 600); }
  else { await until('result'); await shot('15-out', 500); }
  out.push(k + ':' + (await p.evaluate(() => window.__game.session.shots.join(','))));
}
await until('summary', 90000); await shot('16-summary', 2500);
console.log(out); console.log(await p.evaluate(() => ({ h: document.documentElement.scrollWidth - innerWidth })));
console.log([...new Set(errs)].filter(e => !e.includes('GL Driver')).slice(0, 15)); await b.close();
