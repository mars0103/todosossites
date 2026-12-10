import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
const URL = 'http://localhost:5174/dona-maria/';
const mode = process.argv[2] || 'all';
for (const [W, H, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: tag === 'm' ? 2 : 1, hasTouch: tag === 'm', isMobile: tag === 'm' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ' PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(tag + ' CE ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errs.push(tag + ' ' + r.status() + ' ' + r.url()); });
  const S = (n) => p.screenshot({ path: `out/dm-${tag}-${n}.png` });
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.waitForTimeout(2200); await S('01-inicio');
  // clique real + mao no meio do movimento
  await p.click('.bowl[data-id="arroz-grega"]');
  await p.waitForTimeout(1050); await S('02-mao');
  await p.waitForTimeout(2400); await S('03-passo2');
  // restante via API
  await p.evaluate(() => window.__dm.fast(6));
  const plan = [['feijao-preto'], ['bife'], ['brocolis'], ['farofa', 'ovo']];
  for (let i = 0; i < plan.length; i++) {
    for (const id of plan[i]) { await p.evaluate((id) => window.__dm.choose(id), id); await p.waitForTimeout(200); }
    await p.waitForTimeout(900);
    await S('04-passo' + (i + 3));
  }
  await p.evaluate(() => window.__dm.choose('size-G'));
  await p.evaluate(() => window.__dm.choose('drink-guarana'));
  await p.waitForTimeout(900); await S('05-passo6-recibo');
  if (tag === 'm') { await p.click('#r-handle'); await p.waitForTimeout(700); await S('05b-drawer'); await p.click('#r-handle'); await p.waitForTimeout(500); }
  await p.evaluate(() => window.__dm.finalize());
  await p.waitForTimeout(900); await S('06-final-confete');
  await p.waitForTimeout(2800); await S('07-final');
  console.log(tag, 'state', JSON.stringify(await p.evaluate(() => window.__dm.state)), 'total', await p.evaluate(() => window.__dm.total()));
  console.log(tag, 'hscroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth));
  // persistencia
  await p.reload(); await p.waitForTimeout(1500);
  console.log(tag, 'persist final visible', await p.evaluate(() => !document.getElementById('final').hidden));
  await p.click('#f-again'); await p.waitForTimeout(1200); await S('08-reset');
  // surpreenda-me
  await p.evaluate(() => window.__dm.fast(6));
  await p.click('#b-surprise'); await p.waitForTimeout(9000); await S('09-surpresa');
  console.log(tag, 'surprise state', JSON.stringify(await p.evaluate(() => window.__dm.state)));
  await ctx.close();
}
console.log('ERRS', errs); await b.close();
