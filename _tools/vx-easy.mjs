import { chromium } from 'playwright';
import fs from 'node:fs';
const W = +process.argv[2] || 1440, H = +process.argv[3] || 900; const dir = `D:/sites/out/vx/easy-${W}`; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text()); });
await p.goto('http://localhost:5174/vonixx/', { waitUntil: 'load' }); await p.waitForTimeout(4500);
await p.click('#btnEnter'); await p.waitForTimeout(900); await p.evaluate(() => __vx.goKeyIdx(1)); await p.waitForTimeout(300);
const carX = W * 0.5, carY = H * 0.5;
const coachTxt = () => p.evaluate(() => document.querySelector('#coachTxt').textContent);
const waitAuto = async () => { await p.waitForFunction(() => !__vx.auto, null, { timeout: 15000 }); await p.waitForTimeout(250); };
await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = t => { window.__ft.push(t - l); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
const t0 = Date.now(); let clicks = 0; const log = [];
async function step(id, name, opts = {}) {
  await p.click(`.it[data-id=${id}]`); await p.mouse.move(carX, carY); await p.waitForTimeout(120);
  if (opts.shift) await p.keyboard.down('Shift');
  await p.mouse.click(carX, carY); clicks++;
  if (opts.shift) await p.keyboard.up('Shift');
  await p.waitForTimeout(200);
  const msg = await coachTxt();
  try { await waitAuto(); } catch (e) { }
  await p.waitForTimeout(150);
  const m = await p.evaluate(() => JSON.stringify({ clean: +(__vx.M.clean * 100).toFixed(0), gloss: +(__vx.M.gloss * 100).toFixed(0), used: __vx.M.used, views: __vx.M.views, steps: [...document.querySelectorAll('#stepList li.done')].length }));
  log.push(`${name.padEnd(22)} ${m}  coach="${msg.slice(0, 90)}"`);
  if (name) await p.screenshot({ path: `${dir}/${String(clicks).padStart(2, '0')}-${name}.png` });
}
// ordem fora de ordem: mensagens amigaveis
await step('hydrox', 'msg-hydrox-seco'); clicks--;
await step('shiny', 'msg-shiny-sujo'); clicks--;
await step('izer', 'msg-izer-sem-lavar');
await p.evaluate(() => __vx.reset()); await p.waitForTimeout(300); clicks = 0;
const seq = [['vfloc', 'espuma'], ['jet', 'enxague'], ['strike', 'piche'], ['izer', 'izer-roxo'], ['jet', 'enxague-2'], ['vmol', 'lavagem-vmol'], ['jet', 'enxague-3'], ['vlub', 'argila'], ['towel', 'secagem'], ['vpolish', 'polimento'], ['native', 'cera-nativa'], ['glazy', 'vidros'], ['delet', 'pneus-delet'], ['shiny', 'pneus-shiny'], ['restaurax', 'plasticos']];
const ts = Date.now();
for (const [id, n] of seq) await step(id, n);
const dt = Date.now() - ts;
// hydrox pos-enxague
await step('jet', 'enxague-4'); await step('hydrox', 'hydrox-beading');
await p.click('#btnFinish'); await p.waitForTimeout(2200); await p.screenshot({ path: `${dir}/99-resultado.png` });
console.log(log.join('\n')); console.log('cliques', clicks, 'tempo (s) da sequencia principal', (dt / 1000).toFixed(1));
const ft = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__ft.slice(3); }); ft.sort((a, b) => a - b);
console.log(`fps p50=${ft[ft.length >> 1].toFixed(1)} p95=${ft[Math.floor(ft.length * .95)].toFixed(1)} p99=${ft[Math.floor(ft.length * .99)].toFixed(1)} max=${ft[ft.length - 1].toFixed(1)} >16.7=${ft.filter(x => x > 16.7).length} n=${ft.length}`);
// todas as vistas: shift+clique
await p.click('#btnAgain'); await p.waitForTimeout(600); await p.click('#btnEnter'); await p.waitForTimeout(800);
const t1 = Date.now(); await step('vfloc', 'todas-vistas-espuma', { shift: true }); console.log('shift+clique 6 vistas (s):', ((Date.now() - t1) / 1000).toFixed(1));
console.log(await p.evaluate(() => JSON.stringify({ views: __vx.M.views, covMax: +__vx.M.covMax.vfloc.toFixed(2) })));
console.log('errors', errs); await b.close();
