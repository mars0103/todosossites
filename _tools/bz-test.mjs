import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const errs = [];
const URL = 'http://localhost:5174/bauducco/';
for (const [W, H, tag] of [[1440, 900, 'd'], [390, 844, 'm']].filter(x => !process.argv[2] || x[2] === process.argv[2])) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: tag === 'm', isMobile: tag === 'm' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ' PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(tag + ' CE ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errs.push(tag + ' ' + r.status() + ' ' + r.url()); });
  const S = n => p.screenshot({ path: `D:/sites/_tools/out/bz-${tag}-${n}.png` });
  const go = async (sel, off = 0) => { await p.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY + o); }, [sel, off]); await p.waitForTimeout(1500); };
  await p.goto(URL); await p.waitForTimeout(600); await S('00-pre'); await p.waitForTimeout(3800); await S('01-hero');
  if (tag === 'd') { await p.mouse.move(300, 300); await p.mouse.move(1100, 600, { steps: 10 }); await p.waitForTimeout(800); await S('01b-hero-mouse'); }
  await go('#abrir', -60); await S('02-abrir-fechado');
  const stage = await p.locator('#stage').boundingBox();
  await p.mouse.move(stage.x + stage.width / 2 - 20, stage.y + stage.height / 2);
  await p.mouse.down(); await p.mouse.move(stage.x + stage.width / 2 + 60, stage.y + stage.height / 2, { steps: 8 }); await S('02b-abrindo');
  await p.mouse.move(stage.x + stage.width / 2 + stage.width * .5, stage.y + stage.height / 2, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(1500); await S('03-abrir-aberto');
  console.log(tag, 'pull', await p.evaluate(() => window.__bz.st.p));
  await go('#sabores', 0); await S('04-sab-1');
  const sh = await p.evaluate(() => document.querySelector('#sab-pin').getBoundingClientRect().height);
  for (let i = 1; i < 6; i++) {
    if (tag === 'd') { await p.evaluate(([i]) => { const e = document.querySelector('#sabores'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY + i * innerHeight * .95); }, [i]); await p.waitForTimeout(2200); }
    else { await p.evaluate(i => { const t = document.querySelector('#sab-track'); t.scrollTo({ left: i * t.clientWidth * .86 + i*10 }); }, i); await p.waitForTimeout(700); }
    await S('04-sab-' + (i + 1));
  }
  await go('#cesta', -40); await S('05-cesta-vazia');
  for (const id of ['chocottone', 'frutas', 'wafer', 'paodemel']) { await p.click(`.it[data-id="${id}"] [data-a="+"]`); await p.waitForTimeout(250); }
  await p.click('.it[data-id="chocottone"] [data-a="+"]'); await p.waitForTimeout(1200); await S('06-cesta-itens');
  await p.click('#seal'); await p.waitForTimeout(1600); await S('07-cesta-fechada');
  await p.locator('#gift').screenshot({path:'D:/sites/_tools/out/bz-'+tag+'-07b-gift.png'}); console.log(tag, 'total', await p.textContent('#tot'), 'bag', await p.textContent('#bag-n'));
  await go('#historia', -40); await S('08-historia');
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(1500); await S('09-footer');
  await p.click('#cred-b'); await p.waitForTimeout(800); await S('10-creditos'); await p.keyboard.press('Escape');
  console.log(tag, 'hscroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  await ctx.close();
}
console.log('ERRS', errs); await b.close();
