import { chromium } from 'playwright';
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const [,, w = '1440', h = '810', tag = 'd', which = 'all'] = process.argv;
const mob = +w < 600;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: mob, isMobile: mob });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push('PAGEERR ' + String(e).slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
await p.goto('http://localhost:5174/agentai/', { waitUntil: 'domcontentloaded' });
const sh = (n) => p.screenshot({ path: `out/agentai-${tag}-${n}.png` });
await p.waitForTimeout(800); await sh('0-pre');
await p.waitForFunction('window.__app && window.__app.app && window.__app.app.state.ready', { timeout: 60000 }).catch(() => errs.push('3D nao ficou pronto'));
await p.waitForTimeout(6500); await sh('1-hero');
const go = async (y) => { await p.evaluate((y) => { const L = window.__app.lenis; L ? L.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); }, y); };
const top = (sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
await go(await top('#about') - 80); await p.waitForTimeout(3500); await sh('2-statement');
// explode
const st = await p.evaluate(() => ({ s: window.__app.exST.start, e: window.__app.exST.end }));
const at = (f) => st.s + (st.e - st.s) * 0.78 * f;
for (const [n, f] of [['3-ex0', 0], ['4-ex05', 0.5], ['5-ex1', 1]]) { await go(at(f)); await p.waitForTimeout(4000); await sh(n); }
// hover numa parte
const part = async (k) => p.evaluate((k) => { const o = {}; window.__app.app.project(k, o); return { x: o.x - 40, y: o.y + 6 }; }, k);
if (!mob) {
  const bp = await p.evaluate(() => { const o = {}; window.__app.app.project('gon', o); return { x: o.x, y: o.y }; });
  await p.mouse.move(bp.x - 60, bp.y); await p.mouse.move(bp.x - 50, bp.y + 4, { steps: 4 }); await p.waitForTimeout(2200); await sh('6-hover');
  console.log('hover=', await p.evaluate(() => window.__app.app.state.hover));
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(3500); await sh('7-selected');
  console.log('sel=', await p.evaluate(() => window.__app.app.state.sel));
  await p.click('#exX').catch(() => {});
  await p.click('#exToggle'); await p.waitForTimeout(3000); await sh('8-assembled');
  console.log('ex after toggle', await p.evaluate(() => window.__app.app.state.ex));
} else {
  await p.evaluate(() => document.querySelectorAll('.ex-lab')[2].click()); await p.waitForTimeout(2500); await sh('6-mob-sel');
}
await go(await top('#works') - 40); await p.waitForTimeout(2500); await sh('9-bento');
await go(await top('#services') - 20); await p.waitForTimeout(1800); await sh('10-services');
await go(await top('.svc:nth-child(3)') - 150); await p.waitForTimeout(1800); await sh('11-services2');
await go(await top('#process') - 60); await p.waitForTimeout(2000); await sh('12-process');
await go(await top('#pricing') + 60); await p.waitForTimeout(2000); await sh('13-pricing');
await go(await top('#faq') + 40); await p.waitForTimeout(2000); await sh('14-faq');
await go(await top('#contact')); await p.waitForTimeout(2200); await sh('15-cta');
await go(99999); await p.waitForTimeout(2200); await sh('16-footer');
console.log('erros', JSON.stringify(errs.slice(0, 8)), 'hscroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await b.close();
