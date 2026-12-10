import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
const URL = 'http://localhost:5174/bauducco/';
for (const [W, H, tag] of [[1440, 900, 'd'], [390, 844, 'm']].filter(x => !process.argv[2] || x[2] === process.argv[2])) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: tag === 'm', isMobile: tag === 'm' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ' PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(tag + ' CE ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errs.push(tag + ' ' + r.status() + ' ' + r.url()); });
  const S = n => p.screenshot({ path: `D:/sites/_tools/out/bz2-${tag}-${n}.png` });
  const go = async (sel, off = 0, w = 1400) => { await p.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY + o); }, [sel, off]); await p.waitForTimeout(w); };
  const pick = async (k, id) => { await p.locator(`label.opt:has(input[name="o-${k}"][value="${id}"])`).click(); await p.waitForTimeout(900); };
  await p.goto(URL); await p.waitForTimeout(4200); await S('01-hero');
  await go('#montar', -70); await S('02-passo1');
  const shotSeq = async (k, ids, n) => { for (const id of ids) { await pick(k, id); await S(`${n}-${k}-${id}`); } };
  if (process.argv[3] === 'all') {
    await shotSeq('dough', ['choco', 'trufa', 'ninho', 'trad'], '10');
    await p.click('#b-next'); await p.waitForTimeout(800);
    await shotSeq('fill', ['gotas', 'dulce', 'avela', 'nozes', 'goiaba', 'frutas'], '11');
    await p.click('#b-next'); await p.waitForTimeout(800);
    await shotSeq('coat', ['leite', 'branco', 'crocante', 'nenhuma', 'glace'], '12');
    await p.click('#b-next'); await p.waitForTimeout(800);
    await shotSeq('top', ['confeitos', 'amendoas', 'secas', 'ouro', 'nenhum'], '13');
    await p.click('#b-next'); await p.waitForTimeout(1200);
    await shotSeq('pack', ['lata', 'cesta', 'caixa'], '14');
  } else {
    await pick('dough', 'choco'); await S('03-massa-choco');
    await p.click('#b-next'); await p.waitForTimeout(900);
    await pick('fill', 'gotas'); await S('04-recheio-gotas');
    await p.click('#b-next'); await p.waitForTimeout(900);
    await pick('coat', 'leite'); await S('05-cobertura');
    await p.click('#b-next'); await p.waitForTimeout(900);
    await pick('top', 'ouro'); await p.waitForTimeout(900); await S('06-toque');
    await p.click('#b-next'); await p.waitForTimeout(1500); await S('07-embalagem');
    await pick('pack', 'cesta');
  }
  await p.fill('#in-name', 'Matheus'); await p.waitForTimeout(900); await S('08-nome');
  await p.click('#b-next'); await p.waitForTimeout(1400); await S('09-resumo');
  await p.click('#btn-inside'); await p.waitForTimeout(1500); await S('09b-por-dentro');
  await p.click('#s-add'); await p.waitForTimeout(1500); await S('10-adicionado');
  console.log(tag, 'bag', await p.textContent('#bag-n'));
  await p.click('#s-again'); await p.waitForTimeout(1500);
  await p.click('#btn-surprise'); await p.waitForTimeout(6500); await S('11-surpresa');
  console.log(tag, 'surprise step', await p.evaluate(() => [window.__bz.build.step, !!document.querySelector('#s-add')]));
  await go('#classicos', -60); await S('12-classicos');
  await p.click('[data-add="frutas"]'); await p.click('[data-add="chocottone"]'); await p.waitForTimeout(500);
  await go('#cesta', -60); await p.waitForTimeout(800); await S('13-cesta');
  await p.click('#seal'); await p.waitForTimeout(1600); await S('14-cesta-fechada');
  console.log(tag, 'total', await p.textContent('#tot'), 'bag', await p.textContent('#bag-n'));
  await go('#historia', -40); await S('15-historia');
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(1200); await S('16-footer');
  await p.click('#cred-b'); await p.waitForTimeout(700); await S('17-creditos'); await p.keyboard.press('Escape');
  console.log(tag, 'hscroll', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  await ctx.close();
}
console.log('ERRS', errs); await b.close();
