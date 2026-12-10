import { chromium } from 'playwright';
const [W, H] = [+process.argv[2] || 1440, +process.argv[3] || 900];
const tag = process.argv[4] || 'pedido';
const OUT = 'D:/sites/chinainbox/prints/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errors = [];
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', e => errors.push(String(e)));
const shot = async n => { await p.screenshot({ path: `${OUT}${tag}-${W}-${n}.png` }); console.log('shot', n); };
const wait = ms => p.waitForTimeout(ms);
await p.goto('http://localhost:5174/chinainbox/pedido/', { waitUntil: 'load' });
await wait(900); await shot('00-splash');
await p.waitForFunction(() => window.__loaderDone, null, { timeout: 8000 });
console.log('loaderDone', await p.evaluate(() => window.__loaderDone));
await wait(1600); await shot('01-cardapio');
// detalhe de um prato do festival
await p.click('.dish[data-id="coreia"] .dish__name'); await wait(1100); await shot('02-detalhe');
await p.click('#shPlus'); await wait(200);
await p.click('#shAdd'); await wait(380); await shot('03-voando');
await wait(1200);
// adicionar carro-chefe e uma delícia
await p.click('#chefe .js-add'); await wait(1300);
await p.evaluate(() => { const m = document.querySelector('#menu'); m.style.scrollBehavior = 'auto'; m.scrollTop = document.querySelector('#m-festival').offsetTop - 20; });
await wait(700);
await p.hover('.dish[data-id="japao"]'); await wait(700); await shot('04-festival-sacola');
await p.evaluate(() => { const m = document.querySelector('#menu'); m.scrollTop = document.querySelector('#m-delicias').offsetTop - 20; });
await wait(600);
await p.click('.dish[data-id="del-orange"] .dish__add'); await wait(1400); await shot('05-delicias');
// upsell
await p.click('#toUpsell'); await wait(2300);
await p.hover('.myst[data-i="1"]'); await wait(700); await shot('06-guardiao');
await p.click('#upYes'); await wait(2600); await shot('07-maquininha');
await p.click('#btnCharge'); await wait(900); await shot('08-aproxime');
// arrastar o cartão
const c = await (await p.$('#dragcard')).boundingBox(), m = await (await p.$('#pt')).boundingBox();
await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down();
for (let i = 1; i <= 20; i++) { await p.mouse.move(c.x + c.width / 2 + (m.x + m.width / 2 - c.x - c.width / 2) * i / 20, c.y + c.height / 2 + (m.y + m.height * .4 - c.y - c.height / 2) * i / 20); await wait(16); }
await wait(250); await shot('09-arrastando');
await wait(900); await shot('10-senha');
await p.mouse.up();
await wait(4300); await shot('11-aprovado-comprovante');
await p.click('#toReveal'); await wait(2400); await shot('12-pedido-chegou');
await p.click('#obox'); await wait(2400); await shot('13-guardiao-revelado');
// segundo pedido sem guardião
await p.click('#again'); await wait(1600);
await p.click('.dish[data-id="del-xian"] .dish__add').catch(async () => { await p.evaluate(() => { const m = document.querySelector('#menu'); m.style.scrollBehavior = 'auto'; m.scrollTop = document.querySelector('#m-delicias').offsetTop; }); await wait(300); await p.click('.dish[data-id="del-xian"] .dish__add'); });
await wait(1300); await p.click('#toUpsell'); await wait(2300); await p.click('#upNo'); await wait(2000);
await p.click('#btnCharge'); await wait(600); await p.focus('#dragcard'); await p.keyboard.press('Enter'); await wait(5600);
await p.click('#toReveal'); await wait(2400); await p.click('#obox'); await wait(2400); await shot('14-sem-guardiao');
console.log('errors', JSON.stringify(errors));
await b.close();
