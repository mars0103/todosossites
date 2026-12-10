import { chromium } from 'playwright';
const W = +process.argv[2] || 1880, Hh = +process.argv[3] || 850, tag = process.argv[4] || 'd';
const only = process.argv[5] ? process.argv[5].split(',') : null;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: Hh } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
await p.goto('http://localhost:5174/anacastela/?v=' + Date.now());
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }).catch(() => errs.push('NOT READY'));
await p.waitForTimeout(3500);
const shot = async (n) => { if (only && !only.includes(n)) return; await p.waitForTimeout(3800); await p.screenshot({ path: `out/anacastela-${tag}-${n}.png` }); };
const to = async y => { await p.evaluate(v => window.scrollTo(0, v), Math.round(y)); };
const top = sel => p.evaluate(s => { const e = document.querySelector(s); return e.getBoundingClientRect().top + scrollY; }, sel);
await shot('hero');
// desmontável
const pin = await p.evaluate(() => { const s = ScrollTrigger.getAll().find(x => x.pin); return [s.start, s.end]; });
const L = pin[1] - pin[0];
for (const [n, pr] of [['an0', 0.02], ['an1', 0.15], ['an2', 0.3], ['an3', 0.5], ['an4', 0.75], ['an5', 0.95]]) { await to(pin[0] + L * pr); await shot(n); }
// config + 3 modelos
await to(pin[1] + 50); await p.evaluate(() => window.scrollTo(0, document.querySelector('#config').getBoundingClientRect().top + scrollY));
await shot('cf-preto');
if (!only || only.includes('cf-marrom')) { await p.click('[data-m=marrom]'); await shot('cf-marrom'); await p.click('[data-r=rosa]'); await shot('cf-rosa'); }
if (!only || only.includes('cf-palha')) { await p.click('[data-m=palha]'); await shot('cf-palha'); }
await to(await top('#marq')); await shot('marq');
await to(await top('#mural')); await shot('mural');
await to(await top('.p-boot')); await shot('boot');
await to(await top('.p-doll')); await p.mouse.move(W * .3, Hh * .5); await shot('doll');
await to(await top('#wear')); await shot('wear');
await to(await top('#boutique')); await shot('boutique');
await to((await top('#grid')) - 100); await shot('grid');
if (!only || only.includes('filtro')) { await p.click('[data-cat=chapeus]'); await p.waitForTimeout(500); await shot('filtro'); await p.click('[data-cat=todos]'); }
await p.click('.pc >> nth=2'); await shot('modal');
await p.click('#mAdd'); await p.waitForTimeout(700);
await shot('cart');
await p.click('#cGo'); await shot('checkout');
await p.click('#kForm button[type=submit]', { force: true }).catch(() => { });
await p.fill('#kForm input >> nth=0', 'Teste').catch(() => { });
await p.keyboard.press('Escape'); await p.waitForTimeout(400);
await to(await top('#turma')); await shot('turma');
await to((await top('#turma')) + Hh * .8); await shot('turma2');
await to(await top('#papelaria')); await shot('papel');
await to(await top('#contato')); await shot('final');
await to(1e6); await shot('footer');
await p.click('#credBtn').catch(() => { }); await shot('creditos'); await p.keyboard.press('Escape');
await p.evaluate(() => { document.getElementById('credits').classList.remove('open'); document.body.classList.remove('lock'); });
await to(0); await p.click('#burger'); await shot('menu');
const sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
console.log('hscroll', sw); console.log(errs.slice(0, 15));
await b.close();
