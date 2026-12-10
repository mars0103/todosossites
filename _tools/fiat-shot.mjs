import { chromium } from 'playwright';
// uso: node fiat-shot.mjs <d|m> <nome> [js1] [js2] ...   (cada js roda em seguida, com espera; ultimo gera o print)
const [, , mode = 'd', name = 'x', ...acts] = process.argv;
const M = mode === 'm';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: M ? { width: 390, height: 844 } : { width: +(process.env.VW||1440), height: +(process.env.VH||900) }, deviceScaleFactor: M ? 2 : 1, hasTouch: M, isMobile: M });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 200)); });
await p.goto('http://127.0.0.1:5191/fiat/', { waitUntil: 'load' });
await p.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 60000 }).catch(() => errs.push('preload timeout'));
await p.waitForTimeout(1800);
let shot = 0;
for (const a of acts) {
  if (a.startsWith('wait:')) { await p.waitForTimeout(+a.slice(5)); continue; }
  if (a.startsWith('shot:')) { await p.screenshot({ path: `D:/sites/_tools/out/fiat-${a.slice(5)}-${mode}.png` }); continue; }
  if (a.startsWith('click:')) { await p.click(a.slice(6)).catch(e => errs.push('clickerr ' + a)); await p.waitForTimeout(900); continue; }
  try { await p.evaluate(a); } catch (e) { errs.push('evalerr ' + e.message.slice(0, 150)); }
  await p.waitForTimeout(900);
}
if (!acts.some(a => a.startsWith('shot:'))) await p.screenshot({ path: `D:/sites/_tools/out/fiat-${name}-${mode}.png` });
const sh = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
console.log('hscroll', sh, 'errors', JSON.stringify(errs.slice(0, 8)));
await b.close();
