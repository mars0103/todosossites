import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
for (const [W, H, tag] of [[390, 844, 'p'], [844, 390, 'l']]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:5174/neymar/?q=1&lock=1&skip=1&dtmax=0.25'); await p.waitForFunction(() => window.__game, null, { timeout: 90000 });
  await p.evaluate(() => window.__game.go('menu')); await p.waitForTimeout(2500); await p.screenshot({ path: `out/neymar-m${tag}-menu.png` });
  await p.evaluate(() => window.__game.go('s-team')); await p.waitForTimeout(3000); await p.screenshot({ path: `out/neymar-m${tag}-team.png` });
  await p.evaluate(() => window.__game.start({ team: 'furia', ney: 'barca' }));
  await p.waitForFunction(() => window.__game.state === 'aim', null, { timeout: 120000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `out/neymar-m${tag}-aim.png` });
  await p.evaluate(() => { const g = window.__game.game; g.session.shots = ['goal', 'save', 'goal', 'post', 'goal']; g.session.goals = 3; g.session.best = 2; g.endMatch(); });
  await p.waitForTimeout(3500); await p.screenshot({ path: `out/neymar-m${tag}-summary.png` });
  console.log(tag, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await ctx.close();
}
console.log(errs.filter(e => !e.includes('GL Driver'))); await b.close();
